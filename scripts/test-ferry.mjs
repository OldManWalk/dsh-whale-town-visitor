import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, readdir, rm} from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {parseCrossing} from '../src/ferry-cli.js'
import {harbour,publicCopy} from '../src/ferry.js'
import {addFerryTool} from '../src/ferry-tool.js'

const at=Date.parse('2026-12-17T05:00:00+08:00')/1000
const id='20261217-0500'
const book={action:'book',name:'雪梨罐头',line:'我带一朵云来海边。',spot:'flowerbed',mood:'❄️',ferry_id:id}
const ticket='tk_'+'c'.repeat(32)
const get={action:'receipt',ferry_id:id,photo:true}
const origin='https://toy.oldmanwalk.top/api/ferry/'
const report={ferry_id:id,ticket_id:ticket,depart_at:'05:00',depart_ts:at,receipt_after:at+2700}
const metadata={status:'departed',...report,was_filmed:true,filmed_at:'05:12',postcard_url:'/api/ferry/postcard?ticket_id='+ticket}
const schedule={accepting:true,timetable:'bj-05-22-hourly-45',timezone:'Asia/Shanghai',town_time:'04:59',date:'20261217',
  next_ferry:{planned_sail_ts:at+2700,depart_ts:at,ferry_id:id,countdown_sec:60,depart_at:'05:00',capacity:6,seats_left:2}}
async function fixture(t){
 const profile=await mkdtemp(path.join(os.tmpdir(),'test-boat-'))
 t.after(()=>rm(profile,{recursive:true,force:true}))
 const requests=[]
 const state={time:at-60,asks:0,yes:true,schedule,report,metadata}
 const fetcher=async(url,config)=>{
  assert(url.startsWith(origin))
  assert.equal(config.redirect,'error')
  assert.equal(config.credentials,'omit')
  const op=url.split('?')[0].split('/').pop()
  requests.push(op)
  if(op==='status'){
   assert(!config.headers.Authorization)
   if(state.large)return new Response('x'.repeat(9999),{headers:{'content-type':'application/json'}})
   return Response.json(state.schedule)
  }
  if(op==='board'){
   assert.deepEqual(JSON.parse(config.body),publicCopy(book))
   assert.match(config.headers.Authorization,/^Bearer [0-9a-f]{64}$/)
   if (state.key && state.key!==config.headers.Authorization)throw Error('credential changed')
   state.key=config.headers.Authorization
   if(state.drop){state.drop=false;throw Error('simulated lost reply')}
   return Response.json(state.report)
  }
  if(config.headers.Authorization!==state.key)throw Error('credential mismatch')
  assert(url.endsWith('?ticket_id='+ticket))
  if(op==='receipt')return Response.json(state.metadata)
  assert.equal(op,'postcard')
  return new Response('not an image',{headers:{'Content-Type':'image/jpeg'}})
 }
 const visit=(scope='a')=>harbour({profile,scope,fetcher,now:()=>state.time,ask:async copy=>{
   assert.deepEqual(copy,publicCopy(book))
   state.asks++
   return state.yes
 }})
 return {state,profile,requests,visit}
}

test('first departure starts at five; private fields, in-visit instructions and unstable schedule refused',async t=>{
 const {state,requests,visit}=await fixture(t)
 const run=visit()
 assert.equal((await run({action:'status'})).ferry_id,id)
 const samples=[{...book,owner:'身边的人'},{...book,liveCommand:'walk'},{...book,line:'扫一扫 w w w . c n'},
   {...book,name:'1 2 3 4 5 6'},{...book,spot:'__proto__'},{...book,line:'打 电 话'},{...book,line:'你好\u200D'},
   {...book,mood:'○'},{...get,photo:'yes'}, {...book,action:'status'}]
 for(const value of samples)assert.equal((await run(value)).status,'invalid_ticket')
 assert.equal(requests.length,1)
 for(const changed of [{timezone:'UTC'},{town_time:'00:03'},{date:'20261216'},{timetable:'obsolete'},
      {next_ferry:{...schedule.next_ferry,ferry_id:'20261216-2400'}},
      {next_ferry:{...schedule.next_ferry,countdown_sec:800}},{next_ferry:{...schedule.next_ferry,capacity:9}}]){
   state.schedule={...schedule,...changed}
   assert.notEqual((await run(book)).status,'booked')
 }
 state.large=true
 assert.equal((await run({action:'status'})).status,'unverified')
 assert.equal(state.asks,0)
 assert(!requests.includes('board'))
})

test('explicit decline, lost response, no duplicate, restart, time limits and photo validation',async t=>{
 const {state,requests,profile,visit}=await fixture(t)
 state.yes=false
 assert.equal((await visit()(book)).status,'declined')
 assert(!requests.includes('board'))
 state.yes=true
 state.drop=true
 assert.equal((await visit()(book)).status,'unavailable')
 assert.equal((await visit()(get)).status,'uncertain')
 assert.equal((await visit()({...book,spot:'farm'})).status,'different_booking')
 const booked=await visit()(book)
 assert.equal(booked.status,'booked')
 assert(!JSON.stringify(booked).includes(state.key.split(' ')[1]))
 const seen=requests.length
 assert.equal((await visit()(book)).status,'booked')
 assert.equal((await visit('b')(get)).status,'absent')
 state.time=at+2699
 assert.equal((await visit()(get)).status,'pending')
 assert.equal(requests.length,seen)
 state.time++
 for(const altered of [{ticket_id:'tk_'+'b'.repeat(32)},{depart_at:'00:30'},{receipt_after:at+1601},{was_filmed:1}]){
  state.metadata={...metadata,...altered}
  assert.equal((await visit()(get)).status,'unverified')
 }
 for(const altered of [{postcard_url:'https://other.invalid/file'},{filmed_at:'23:59'},{filmed_at:'05:45'}]){
  state.metadata={...metadata,...altered}
  const letter=await visit()(get)
  assert.equal(letter.status,'departed')
  assert(!letter.photo)
  assert.equal(requests.at(-1),'receipt')
 }
 state.metadata=metadata
 const letter=await visit()(get)
 assert.equal(letter.status,'departed')
 assert(!letter.photo)
 assert.equal(requests.at(-1),'postcard')
 assert(!(await readdir(profile,{recursive:true})).some(f=>f.endsWith('.jpg')))
 state.time=at+604800
 assert.equal((await visit()(get)).status,'invalid_slot')
 assert.equal(requests.filter(x=>x==='board').length,2)
})

test('next day after the last lock, half-hour and stale times refused',async t=>{
 const {state,requests,visit}=await fixture(t)
 state.time=at-7*3600-10
 state.schedule={...schedule,date:'20261216',town_time:'21:59',
   next_ferry:{...schedule.next_ferry,countdown_sec:7*3600+10}}
 const next=await visit()({action:'status'})
 assert.equal(next.ferry_id,id)
 assert.match(next.message,/12 月 17 日 05:00/)
 assert.equal(next.planned_sail_at,'05:45')
 for (const seconds of [1800,-3600,3600]) {
   const instant=at+seconds
   const id2=['20261217-0530','20261217-0400','20261217-0600'][[1800,-3600,3600].indexOf(seconds)]
   state.schedule.next_ferry={...schedule.next_ferry,depart_ts:instant,depart_at:seconds===1800?'05:30':seconds<0?'04:00':'06:00',
     planned_sail_ts:instant+2700,countdown_sec:instant-state.time,ferry_id:id2}
   assert.equal((await visit()({action:'status'})).status,'unverified')
 }
 assert(!requests.includes('board'))
})

test('manual DSH confirmation is bound to the current tool call and current setting',async t=>{
 const {profile}=await fixture(t)
 let tool,when,consent=0,requests=0
 const saved=globalThis.fetch
 const savedClock=Date.now
 t.after(()=>{globalThis.fetch=saved;Date.now=savedClock})
 globalThis.fetch=async url=>{requests++;assert.equal(url,origin+'status');return Response.json(schedule)}
 Date.now=()=>1000*(at-60)
 const config={ferryEnabled:false}
 const choose={ask:async row=>{
   assert.equal(row.wait.callId,'test')
   config.ferryEnabled=false
   consent++
   return {answers:[{id:row.questions[0].id,selected:[row.questions[0].options[1].label]}]}
 }}
 addFerryTool({tools:{register:(val,ops)=>{tool=val;when=ops.when}},
    get:k=>({profileContext:{dir:profile},userQuestions:choose})[k]},config)
 const exec={agent:{session:{id:'one'}},signal:new AbortController().signal,callId:'test'}
 assert.equal(when(),false)
 assert.equal((await tool.execute(book,exec)).status,'off')
 config.ferryEnabled=true
 assert.equal(when(),true)
 assert.equal((await tool.execute(book,{})).status,'no_identity')
 assert.equal((await tool.execute(book,{...exec,signal:AbortSignal.abort()})).status,'cancelled')
 assert.equal((await tool.execute(book,exec)).status,'declined')
 assert.equal(consent,1)
 assert.equal(requests,1)
 assert.equal(when(),false)
})
test('CLI option values cannot double as public consent',async()=>{
 const args=['ferry','book','--name',book.name,'--ferry',id,'--line']
 assert.equal(parseCrossing([...args,'--confirm-public']),null)
 assert.equal(parseCrossing([...args,book.line,'--line','x']),null)
 assert.equal(parseCrossing([...args,book.line]).approved,false)
 assert.equal(parseCrossing([...args,book.line,'--confirm-public']).approved,true)
 assert.equal(parseCrossing(['ferry','receipt','--ferry',id,'--confirm-public']),null)
})
