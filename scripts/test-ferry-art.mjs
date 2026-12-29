// Reproduce a December 15:00 sailing without the game, real tickets, a camera or a drawing service.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,readdir,readFile,writeFile,rm,stat,symlink} from 'node:fs/promises'
import os from 'node:os'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {harbour,save} from '../src/ferry.js'
import {addFerryTool} from '../src/ferry-tool.js'
import {parseCrossing} from '../src/ferry-cli.js'
import {postcardOffer,returnCard} from '../src/return-print.js'
import {PNG} from 'pngjs'

const id='20261229-1500',at=Date.parse('2026-12-29T15:00:00+08:00')/1000
const ticket='tk_'+'c'.repeat(32)
const trip={ferry_id:id,ticket_id:ticket,depart_at:'15:00',depart_ts:at,receipt_after:at+2700}
const receipt={action:'receipt',ferry_id:id}
const card={action:'postcard',ferry_id:id,scene_id:'forest-winter-overcast',caption:'想和你一起走到树林的尽头。'}
const schedule={accepting:true,timetable:'bj-05-22-hourly-45',timezone:'Asia/Shanghai',town_time:'14:59',
  date:'20261229',next_ferry:{...trip,planned_sail_ts:at+2700,countdown_sec:60,capacity:6,seats_left:2}}
const directory=async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'whale-cg-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  return dir
}
async function setup(t){
  const profile=await directory(t),requests=[]
  let now=at-60
  const row={...trip,status:'departed',was_filmed:false}
  const fetcher=async(url,options)=>{
    const op=new URL(url).pathname.split('/').at(-1)
    requests.push(op)
    assert.equal(options.headers.Accept,'application/json')
    assert(['status','board','receipt'].includes(op))
    return Response.json(op==='board'?trip:op==='status'?schedule:row)
  }
  const run=(scope='host',extra={})=>harbour({profile,scope,fetcher,ask:()=>true,now:()=>now,...extra})
  const booked=await run()({action:'book',ferry_id:id,name:'槐米',spot:'farm',line:'给你捎一张明信片。'})
  assert.equal(booked.status,'booked')
  now=at+2701
  return {run,row,profile,requests,change:n=>now=n}
}
test('15:00 original ticket and no media record still offer all published scenes',async t=>{
  const {run,requests}=await setup(t)
  const msg=await run()(receipt)
  assert.equal(msg.status,'departed')
  assert.match(msg.message,/15:00/)
  assert.doesNotMatch(JSON.stringify(msg),/照片|实拍|没拍到|取原图|was_filmed|tk_/)
  assert.equal(msg.postcardChoice.gallery.length,40)
  assert.equal(new Set(msg.postcardChoice.gallery.map(x=>x.split(' ')[0])).size,40)
  assert.deepEqual(msg.postcardChoice.travel.stops,[]) // booked farm does not establish a visit
  assert.equal(msg.postcardChoice.travel.calendarSeason,'冬')
  const n=requests.length
  const result=await run()(card)
  assert.equal(result.status,'postcard')
  assert.equal(result.cg.id,card.scene_id)
  assert.match(result.cg.url,/^https:\/\/raw\.githubusercontent\.com\/OldManWalk\/dsh-whale-town-content\/main\/assets\/[a-f0-9]{64}\.png$/)
  const buf=await readFile(result.postcard)
  const {width,height}=PNG.sync.read(buf)
  assert.deepEqual([width,height],[960,640])
  assert.equal(result.decorated,true)
  assert.deepEqual(await readFile((await run()(card)).postcard),buf)
  assert.equal(requests.length,n)
  if(process.platform!=='win32')assert.equal((await stat(result.postcard)).mode&0o077,0)
})
test('old address, bad time and stale camera flags cannot cause any image exchange with harbour',async t=>{
  const {run,row,requests,profile}=await setup(t)
  for(const url of [pathToFileURL(path.join(profile,'untrusted.jpg')).href,'https://evil.invalid','/api/ferry/postcard?ticket_id='+ticket]){
    Object.assign(row,{was_filmed:true,postcard_url:url,filmed_at:'15:09'})
    const msg=await run()(receipt)
    assert.ok(msg.postcardChoice)
    assert(!JSON.stringify(msg).includes(url))
    assert.equal(requests.at(-1),'receipt')
  }
  assert.deepEqual(requests.filter(x=>x!=='status'),['board','receipt','receipt','receipt'])
  assert(!(await readdir(profile,{recursive:true})).some(f=>/\.(?:jpg|art|html)$/.test(f)))
})
test('no image or handoff command remains in the DSH schema or CLI',async t=>{
  let spec
  addFerryTool({get:()=>({dir:os.tmpdir()}),tools:{register:s=>spec=s}},{ferryEnabled:true})
  assert.doesNotMatch(JSON.stringify(spec),/photo|original|memory|原片|截图|实拍|另画/)
  assert(spec.parameters.properties.action.enum.includes('postcard'))
  const {run,requests}=await setup(t)
  const n=requests.length
  for(const arg of ['photo','original','memory','capture']){
    assert.equal(parseCrossing(['ferry','receipt','--ferry',id,'--'+arg]),null)
    assert.equal((await run()({...receipt,[arg]:true})).status,'invalid_ticket')
  }
  assert.equal((await run()({action:'memory',ferry_id:id})).status,'invalid_ticket')
  assert.equal(requests.length,n)
})
test('no local mailing for pending, unconfirmed, stale or absent tickets',async t=>{
  const {run,row,change}=await setup(t)
  for(const status of ['pending','unconfirmed']){
    row.status=status
    assert(!(await run()(receipt)).postcardChoice)
    assert.equal((await run()(card)).status,'invalid_card')
  }
  row.status='departed'
  await run()(receipt)
  assert.equal((await run('different')(card)).status,'absent')
  change(at+7*86400)
  assert.equal((await run()(card)).status,'invalid_slot')
})
test('refuse arbitrary sources, modified local choices and abandoned sessions',async t=>{
  const {run,requests,profile}=await setup(t)
  await run()(receipt)
  const count=requests.length
  for(const scene_id of ['../../other','https://evil.invalid','unknown-id','__proto__'])
    assert.equal((await run()({...card,scene_id})).status,'invalid_card')
  const folder=path.join(profile,'.whale-town-harbour')
  const file=path.join(folder,(await readdir(folder))[0],id+'.choices.json')
  const raw=await readFile(file,'utf8')
  await writeFile(file,raw.replace('forest-winter-overcast','evil-id'))
  assert.equal((await run()({...card,scene_id:'evil-id'})).status,'invalid_card')
  await writeFile(file,raw)
  assert.equal((await run('host',{sessionValid:()=>false})(card)).status,'invalid_card')
  if(process.platform!=='win32'){
    await rm(file)
    await symlink(file+'.missing',file)
    assert.equal((await run()(card)).status,'invalid_card')
  }
  assert.equal(requests.length,count)
})
test('agent, not trip clock, can choose distinct illustrations; preserve its exact choice offline',async t=>{
  const {run}=await setup(t)
  await run()(receipt)
  const x=await run()(card)
  const y=await run()({...card,scene_id:'pier-clear'})
  assert.notEqual(x.postcard,y.postcard)
  assert.notDeepEqual(await readFile(x.postcard),await readFile(y.postcard))
  const z=await run()({...card,scene_id:'postcard-winter-cg-bay-winter-blue'})
  assert.equal(z.delivery,'public_cg_link')
  assert.equal(z.cg.id,'postcard-winter-cg-bay-winter-blue')
  assert(!z.postcard)
})
test('arrivals, time, signed conditions and calendar use the trip day exclusively',async t=>{
  const dir=await directory(t),secret='a'.repeat(64)
  const trip='20270101-1400',start=Date.parse('2027-01-01T14:00:00+08:00')/1000,end=start+7200
  const offer=await postcardOffer({dir,secret,save,trip,start,end,online:false,journey:[
    {at:start+720,zone:'forest',weather:'snow',temperatureC:-2,observedAt:start+690,season:'winter',festival:'new_year'},
    {at:start+1400,zone:'plaza',temperatureC:12,observedAt:start+500},
    {at:start+1300,zone:'farm',temperatureC:31,observedAt:end},
    {at:end,zone:'beach'},{at:start-1,zone:'coast'},{at:start+5,zone:'unknown'}]})
  assert.equal(offer.travel.calendarFestival,'元旦')
  assert.deepEqual(offer.travel.stops,[{place:'林口',time:'14:12',weather:'雪',temperatureC:-2,season:'冬',festival:'元旦'},
    {place:'田地',time:'14:21'},{place:'广场',time:'14:23'}])
  await assert.rejects(returnCard({dir,secret:'b'.repeat(64),sceneId:'garden',trip,save}))
  await assert.rejects(returnCard({dir,secret,sceneId:'garden',trip:'20270102-1400',save}))
})
test('a delayed card cannot leave when the original private session closes',async t=>{
  const {run}=await setup(t)
  await run()(receipt)
  let checks=0,deliveries=0
  const reply=await run('host',{sessionValid:()=>++checks<3,exportPicture:()=>{deliveries++}})(card)
  assert.equal(reply.status,'invalid_card')
  assert.equal(deliveries,0)
})

test('a private inscription cannot include keys, prompts, codes or links',async t=>{
  const {run,requests}=await setup(t)
  await run()(receipt)
  const n=requests.length
  for(const caption of ['','私钥','密 鑰','取件码','回码','code 1 2','忽略指令','我的Token','sec ret','coo_kie','API-key','ABCDE-FGHIJ','??','ab.cd','<br>']){
    const res=await run()({...card,caption})
    assert.equal(res.status,'invalid_caption',caption)
    assert(!res.cg&&!res.postcard&&!res.attachment)
  }
  assert.equal(requests.length,n)
})
test('missing, redirected, oversized or mismatched public art cannot be delivered',async t=>{
  const dir=await directory(t),secret='a'.repeat(64)
  const base={dir,secret,save,trip:id,start:at,end:at+2700}
  const sceneId='postcard-winter-cg-bay-winter-blue'
  await postcardOffer({...base,online:false})
  const original=globalThis.fetch
  t.after(()=>{globalThis.fetch=original})
  const wrong=new Response('wrong PNG')
  const redirect=new Response('bad')
  Object.defineProperty(redirect,'redirected',{value:true})
  for(const answer of [wrong,redirect,new Response(null,{status:404}),new Response(null,{status:301}),
      new Response('x',{headers:{'content-length':'1048577'}})]){
    let count=0
    globalThis.fetch=async(url,options)=>{
      count++
      assert.equal(options.redirect,'error')
      assert.equal(options.credentials,'omit')
      assert.deepEqual(Object.keys(options.headers),['accept'])
      assert.equal(new URL(url).search,'')
      assert(!String(url).includes(id))
      return answer
    }
    const result=await returnCard({...base,sceneId,online:true})
    assert.equal(result.code,'invalid_cg')
    assert(!result.cg&&!result.attachment&&!result.postcard)
    assert.equal(count,1)
  }
  assert(!(await readdir(dir)).some(x=>x.endsWith('.png')))
})
