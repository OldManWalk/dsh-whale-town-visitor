import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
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
