import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PNG} from 'pngjs'
import {sceneCatalogue,selectPostcardScene,postcardSceneChoices,recommendPostcardScene} from '../src/postcard-choices.js'
import {travelTile} from '../src/traveller-light.js'

const tour={experience:{stops:[]}}
const sites={garden:'花圃',forest:'林口',farm:'田地'}
const raw=(id)=>sceneCatalogue.find(v=>v.id===id)
const at=Date.parse('2026-12-20T15:00:00+08:00')
const weather={season:'winter',sky:'clear',phase:'day',observationStatus:'fresh',observedAtMs:at}
const remote=r=>({id:r.id,url:'https://mirror.example.invalid/'+r.pngSha256+'.png',sha256:r.pngSha256,
  mime:'image/png',location:sites[r.site],neutral:false,season:'any',period:'any',sky:'any',weight:99,storyIds:[]})

test('unchanged public PNGs keep their growing and ground conditions across selection paths',()=>{
  for(const r of sceneCatalogue.filter(x=>x.fact)){
    const scene=remote(r)
    const environment={...weather,sky:r.sky,season:r.season,phase:r.period==='noon'?'day':r.period}
    const pack={environment,scenes:[scene]}
    const location=scene.location
    const request={location,sceneId:r.id}
    assert.equal(postcardSceneChoices(pack).find(x=>x.id===r.id).matchesEnvironment,false)
    assert.notEqual(recommendPostcardScene(pack,{location})?.sceneId,r.id)
    for(const view of [tour,{experience:{publicStory:{location,sceneIds:[r.id]}}}]) {
      for(const args of [request,{location}])assert.notEqual(selectPostcardScene(pack,view,args).scene.id,r.id)
    }
    const renamed={...scene,id:'postcard-preview-renamed',neutral:true}
    const other={...pack,scenes:[renamed]}
    assert.equal(postcardSceneChoices(other).find(x=>x.id===renamed.id).matchesEnvironment,false)
    assert.notEqual(selectPostcardScene(other,tour,{location,sceneId:renamed.id}).scene.id,renamed.id)
    const newArtwork={...scene,sha256:'a'.repeat(64),url:'https://mirror.example.invalid/next.png'}
    assert.equal(selectPostcardScene({...pack,scenes:[newArtwork]},tour,request).scene.sha256,newArtwork.sha256)
  }
})

test('ripening requires an affirmative, matching shot and observed stage',()=>{
  const id='farm-visit-tomato-front'
  const scene={...remote(raw('tomato-ripening')),id,requiredFacts:['front:tomato:ripening']}
  const environment={...weather,sceneryObservedAtMs:at,sceneryCapturedAtMs:at+150,
    sceneryAttestedIds:[id],sceneryFacts:scene.requiredFacts}
  const choose=env=>selectPostcardScene({environment:env,scenes:[scene]},tour,{location:'米妮农场'}).scene.id
  assert.equal(choose(environment),id)
  for(const other of [{sky:'snow'},{sceneryObservedAtMs:at-1},{sceneryAttestedIds:[]},{observationStatus:'stale'},
      {sceneryFacts:[]},{sceneryFacts:['front:tomato:sprout']}])assert.notEqual(choose({...environment,...other}),id)
})

test('all 20 open travellers keep both boots and never bring the grass shadow indoors',async()=>{
  const chars=JSON.parse(await readFile(new URL('../content/characters.json',import.meta.url)))
  const atlas=PNG.sync.read(await readFile(new URL('../assets/characters/open_visitors.png',import.meta.url)))
  assert.equal(chars.length,20)
  for (const row of chars) {
    for(const id of ['farm-path-quiet','postcard-garden-cosmos-cat','postcard-garden-basket',
        'postcard-pier-a-flying-fish','postcard-farm-visitor','postcard-forest-cone-mail']) {
      const layer=travelTile(atlas,row.tile,{id,season:'winter'})
      assert.equal(layer.length,52)
      assert.ok(!layer.slice(48).flat().some(Boolean))
      assert.ok(layer[47].slice(5,23).some(Boolean)&&layer[47].slice(24,43).some(Boolean))
      assert.ok(!layer.slice(44).flat().some(p=>p && p.slice(0,3).join(',')==='123,131,103'))
      for(const a of layer)for(const c of a)if(c)assert.ok(c.length===4&&c.every(v=>Number.isInteger(v)&&v>=0&&v<=255))
    }
  }
})
