import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {cacheRemoteAsset, readCachedAsset} from '../src/cg-library.js';
import {createTour} from '../src/tour.js';
import {createPostcard} from '../src/postcard.js';
import test from 'node:test';
import {readDayPack} from '../src/day-pack.js';
import {DEFAULT_PACK_URL} from '../src/public-sources.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/town-day-pack-v2.json', import.meta.url)));
const commit = '7'.repeat(40);
const mainPack = new URL('today.json', DEFAULT_PACK_URL).href;
const pinned = DEFAULT_PACK_URL.replace('/main/latest.json', '/' + commit + '/latest.json');
const pinnedPack = new URL('today.json', pinned).href;
const branch = 'https://api.github.com/repos/OldManWalk/dsh-whale-town-content/commits/main';
const json = data => JSON.stringify(data);
const digest = data => createHash('sha256').update(data).digest('hex');
const pointer = (pack, bytes) => json({schemaVersion:'town-day-latest.v1', path:'today.json', sha256:digest(bytes),
  date:pack.date, generatedAt:pack.generatedAt, validUntil:pack.validUntil});
const pack = {...fixture, worldRevision:fixture.worldRevision + 1};
const old = json(fixture);
const current = json(pack);
const currentIndex = pointer(pack, current);
const priorIndex = pointer(fixture, old);

function fake(testContext, definitions) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async url => {
    url=String(url);
    calls.push(url);
    assert(definitions.has(url), 'Unexpected network request: ' + url);
    return new Response(definitions.get(url), {status:200});
  };
  testContext.after(() => { globalThis.fetch = original; });
  return calls;
}

test('the official reader recovers from new index and old pack by checking one commit', async t => {
  const calls = fake(t, new Map([[DEFAULT_PACK_URL,currentIndex],[mainPack,old],[branch,json({sha:commit})],
    [pinned,currentIndex],[pinnedPack,current]]));
  assert.equal((await readDayPack(DEFAULT_PACK_URL)).worldRevision,pack.worldRevision);
  assert.deepEqual(calls,[DEFAULT_PACK_URL,mainPack,branch,pinned,pinnedPack]);
});

test('the pinned body must still match its index', async t => {
  fake(t,new Map([[DEFAULT_PACK_URL,currentIndex],[mainPack,old],[branch,json({sha:commit})],
    [pinned,currentIndex],[pinnedPack,old]]));
  await assert.rejects(readDayPack(DEFAULT_PACK_URL),/哈希不匹配/u);
});

test('a custom content host cannot trigger requests to the official Git repository', async t => {
  const custom = 'https://example.invalid/content/latest.json';
  const body = new URL('today.json', custom).href;
  const calls = fake(t,new Map([[custom,currentIndex],[body,old]]));
  await assert.rejects(readDayPack(custom),/哈希不匹配/u);
  assert.deepEqual(calls,[custom,body]);
});

test('a coherent previous day can recover the current Git release', async t => {
  const calls = fake(t, new Map([[DEFAULT_PACK_URL,priorIndex],[mainPack,old],[branch,json({sha:commit})],
    [pinned,currentIndex],[pinnedPack,current]]));
  const actual = await readDayPack(DEFAULT_PACK_URL);
  assert.equal(actual.worldRevision,pack.worldRevision);
  assert.deepEqual(calls,[DEFAULT_PACK_URL,mainPack,branch,pinned,pinnedPack]);
});

async function pictureFixture(t) {
  const dir=await mkdtemp(path.join(tmpdir(),'whale-public-scene-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  await mkdir(path.join(dir,'assets'));
  const bytes=readFileSync(new URL('../assets/scenes/stage-west-winter-night.76798dd814.png', import.meta.url));
  const hash=digest(bytes);
  const file=path.join(dir,'assets',hash+'.png');
  const url='https://cdn.example/'+hash+'.png';
  return {dir,file,bytes,hash,url};
}

test('a truncated picture can recover without changing a verified hash', async t => {
  const {dir,file,bytes,hash,url}=await pictureFixture(t);
  await writeFile(file,bytes.subarray(0,37));
  const calls=fake(t,new Map([[url,bytes]]));
  const card=await cacheRemoteAsset(url,hash,{cacheDir:dir});
  assert.equal(card,'data:image/png;base64,'+bytes.toString('base64'));
  assert.equal(await readCachedAsset(hash,dir,{useMemory:false}),card);
  assert.equal(await cacheRemoteAsset(url,hash,{cacheDir:dir}),card);
  assert.deepEqual(calls,[url]);
});

test('a bad replacement is never used even if a different profile has a good copy in memory', async t => {
  const {dir,file,bytes,hash,url}=await pictureFixture(t);
  const old=bytes.subarray(0,29);
  await writeFile(file,old);
  const calls=fake(t,new Map([[url,bytes.subarray(0,65)]]));
  await assert.rejects(cacheRemoteAsset(url,hash,{cacheDir:dir}),/哈希不匹配/u);
  assert.deepEqual(readFileSync(file),old);
  assert.deepEqual(calls,[url]);
});

test('an aborted read never downloads a replacement', async t => {
  const {dir,file,bytes,hash,url}=await pictureFixture(t);
  const calls=fake(t,new Map());
  await writeFile(file,bytes.subarray(0,100));
  await assert.rejects(cacheRemoteAsset(url,hash,{cacheDir:dir,signal:AbortSignal.abort()}),{name:'AbortError'});
  assert.equal(calls.length,0);
});

test('a verified local scene renders without a first network fetch, and a changed hash never reuses it', async t => {
  const {dir,hash,url}=await pictureFixture(t);
  const calls=fake(t,new Map());
  const day=structuredClone(fixture);
  day.environment={season:'winter',phase:'night',sky:'clear',observationStatus:'fresh',observedAtMs:1};
  const local=JSON.parse(readFileSync(new URL('../content/share-scenes.json',import.meta.url))).scenes;
  const orig=local.find(s=>s.id==='stage-west-winter-night');
  assert.equal(orig.pngSha256,hash);
  const scene={...day.scenes[0],id:orig.id,file:undefined,url,sha256:hash,mime:'image/png',storyIds:[],
    season:'winter',period:'night',sky:'clear',neutral:false};
  day.scenes.push(scene);
  const tour=createTour(day,{characterName:'小洄',routeId:'quiet-day'});
  const options={outDir:dir,customCharacterPath:path.join(dir,'none.png'),cacheDir:dir,sceneId:scene.id};
  const original=await createPostcard(day,tour,options);
  assert.equal(original.sceneId,scene.id);
  const image=readFileSync(original.pngPath);
  assert.equal(image.readUInt32BE(16),960);
  assert.equal(image.readUInt32BE(20),960);
  assert.equal(calls.length,0);
  scene.url='https://invalid@example.invalid/scene.png';
  await assert.rejects(createPostcard(day,tour,options), /无凭据/u);
  assert.equal(calls.length,0);
  scene.url=url;
  scene.sha256='d'.repeat(64);
  await assert.rejects(createPostcard(day,tour,options),/Unexpected network request/u);
  assert.deepEqual(calls,[url]);
  globalThis.fetch=async()=>{throw new TypeError('fetch failed')};
  await assert.rejects(createPostcard(day,tour,options),/网络恢复后/u);
  assert.deepEqual(readFileSync(original.pngPath),image);
});
