// Public synthetic exercise only. Never contact a live ferry, a cabin or Bilibili.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,readdir,readFile,stat} from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {harbour} from '../src/ferry.js'
import {returnLetter,linkReference} from '../src/visit-gifts.js'
import {localLetter} from '../src/return-note.js'
import {parseCrossing,mediaWriter} from '../src/ferry-cli.js'
import {addFerryTool} from '../src/ferry-tool.js'
import {paperFor} from '../src/postcard-public.js'

const at=Date.parse('2026-12-21T10:00:00+08:00')/1000
const id='20261221-1000'
const trip={ferry_id:id,depart_at:'10:00',depart_ts:at,receipt_after:at+2700}
const book={action:'book',ferry_id:id,name:'小柑',line:'你也听到海了吗？'}
const ticket='tk_'+'c'.repeat(32)
const ref='b'.repeat(32)
const get={action:'receipt',ferry_id:id}
const keyFor=args=>({status:'departed',ferry_id:id,message:'我从旧港回来了。',...args})
const report={status:'departed',...trip,ticket_id:ticket,was_filmed:false}
const api='https://toy.oldmanwalk.top/api/ferry/'
const schedule={accepting:true,together:1,visit_packs:1,timetable:'bj-05-22-hourly-45',timezone:'Asia/Shanghai',town_time:'09:59',date:'20261221',
  next_ferry:{ferry_id:id,depart_at:'10:00',depart_ts:at,planned_sail_ts:at+2700,countdown_sec:60,capacity:6,seats_left:2}}

async function setup(t){
  const profile=await mkdtemp(path.join(os.tmpdir(),'whale-visit-'))
  t.after(()=>rm(profile,{recursive:true,force:true}))
  const state={time:at-60,schedule,body:[],report,secret:'',approved:true,bind:false,asked:0}
  const fetcher=async(url,options)=>{
    assert.equal(options.credentials,'omit')
    assert.equal(options.redirect,'error')
    assert.equal(options.referrerPolicy,'no-referrer')
    assert.ok(url.startsWith(api))
    const name=url.slice(api.length)
    if(name==='status')return Response.json(state.schedule)
    const bearer=options.headers.Authorization?.slice(7)
    assert.match(bearer,/^[a-f0-9]{64}$/)
    const data=JSON.parse(options.body||'{}')
    if(name==='pair'){
      state.secret ||= bearer
      assert.equal(state.secret,bearer)
      assert(!url.includes(bearer)&&!options.body.includes(bearer))
      if(data.action==='revoke'){state.bind=false;return Response.json({status:'revoked'})}
      if(data.action==='start')return Response.json({status:'pending',code:'ABCDE-23456',expiresIn:180,...state.window})
      if(data.action==='confirm'&&data.answer==='006472')state.bind=true
      return Response.json({status:state.bind?'linked':'absent'})
    }
    assert.notEqual(bearer,state.secret)
    if(name==='board'){
      state.body.push(options.body)
      state.ticket ||= bearer
      assert.equal(state.ticket,bearer)
      if(state.drop){state.drop=false;throw Error('reply dropped')}
      return Response.json({...trip,ticket_id:ticket})
    }
    assert.equal(name,'receipt?ticket_id='+ticket)
    assert.equal(bearer,state.ticket)
    return Response.json(state.report)
  }
  const run=(scope='one')=>harbour({profile,scope,fetcher,now:()=>state.time,ask:async(copy,together,pack,ordinaryOnly)=>{
    state.ordinaryOnly=ordinaryOnly
    state.asked++;state.companion=together;state.pack=pack;return state.approved
  }})
  const pair=async()=>{
    const p=await run()({action:'pair_start'})
    assert.equal(p.status,'pair_wait')
    assert(!p.url.includes(p.code)&&!p.url.includes(state.secret))
    assert.equal((await run()({action:'pair_confirm',answer:'006472'})).status,'pair_ready')
  }
  return {run,pair,state,profile}
}

test('private return route has a single allowlisted origin and no identity or authority',()=>{
  for(const status of ['ready','started','opened','check']){
    const res=returnLetter(keyFor(),{state:status,ref})
    const url=new URL(res.cards.url)
    assert.equal(url.origin,'https://www.bilibili.com')
    assert.equal(url.pathname,'/toy/whale-town-cards/index.html')
    assert.deepEqual([...url.searchParams],[['wtFrom','visit'],['wtTrip',ref]])
    assert(res.markdown.includes(res.cards.url))
    assert.equal(res.message.includes('1 包'),status==='ready')
    const saved=localLetter(res)
    assert(saved.includes('wtTrip='+ref)&&!saved.includes('<script'))
    assert.equal(saved.match(/href=/g).length,1)
    assert(!saved.includes(ticket))
  }
  for(const entry of [null,undefined,true,{ref,state:'bonus'},{ref,state:'ready',quantity:900},
    {ref:ticket,state:'ready'},{ref:ref+'&uid=2',state:'ready'}, {ref:ref+'\n',state:'ready'},
    {ref:ref.toUpperCase(),state:'ready'},{ref,state:'ready',url:'https://example.invalid/'},[ref]]){
    const res=returnLetter(keyFor(),entry)
    assert(!res.cards&&!res.markdown.includes('wtTrip'))
  }
  assert.throws(()=>localLetter(keyFor({cards:{state:'ready',url:'https://example.invalid/'}})))
})
test('a numbered crossing keeps one owner proof across a lost board reply, with no UID required',async t=>{
  const {run,state,pair,profile}=await setup(t)
  await pair()
  assert.equal((await run('two')({action:'pair_status'})).status,'pair_absent')
  assert.equal((await run()({action:'owner_clear'})).status,'pair_active')
  state.approved=false
  assert.equal((await run()(book)).status,'declined')
  assert.equal(state.body.length,0)
  state.approved=state.drop=true
  assert.equal((await run()(book)).status,'unavailable')
  assert.equal((await run()(book)).status,'booked')
  assert.equal(state.body.length,2)
  assert.equal(state.body[0],state.body[1])
  const sent=JSON.parse(state.body[0])
  assert.equal(sent.visit_ref,linkReference({key:state.secret}))
  assert.equal(sent.visit_linked,1)
  assert(!sent.together&&!state.body[0].includes(state.secret))
  assert(state.pack&&state.companion)
  const root=path.join(profile,'.whale-town-harbour')
  const scope=path.join(root,(await readdir(root))[0])
  for(const name of ['travel-link.json',id+'.json']){
    const file=path.join(scope,name)
    if(process.platform!=='win32')assert.equal((await stat(file)).mode&0o077,0)
    assert(!(await readFile(file,'utf8')).includes('006472'))
  }
  assert(!(await readFile(path.join(scope,id+'.json'),'utf8')).includes(sent.visit_ref))
  state.time=at+2701
  state.report={...report,cards:{state:'ready',ref}}
  const first=await run()({...get,photo:true})
  assert(!first.photo&&first.letter&&first.cards&&first.markdown.includes('这趟带回的 1 包'))
  const text=await readFile(first.letter,'utf8')
  for(const item of [state.secret,state.ticket,ticket,sent.visit_ref])assert(!JSON.stringify(first).includes(item)&&!text.includes(item))
  assert.equal((await run('two')(get)).cards,undefined)
  state.report={...state.report,status:'unconfirmed'}
  const late=await run()(get)
  assert.equal(late.status,'unconfirmed')
  assert.equal(late.cards.state,'ready')
  state.report={...state.report,status:'pending'}
  assert(!(await run()(get)).cards)
  state.report={...state.report,status:'departed',ticket_id:'tk_'+'0'.repeat(32)}
  assert.equal((await run()(get)).status,'unverified')
})
test('offer an ordinary ticket without promising a visit pack when no identity is available',async t=>{
  const {run,state}=await setup(t)
  const timetable=await run()({action:'status'})
  assert.match(timetable.message,/关联我的小屋.*10:42/)
  const result=await run()(book)
  assert(state.ordinaryOnly&&!state.pack)
  assert.equal(result.status,'booked')
  assert(!result.cards&&!result.message.includes('1 包')&&!state.body[0].includes('visit_ref'))
})

test('silence from a legacy harbour never creates an award, including after a new pairing',async t=>{
  const {run,pair,state}=await setup(t)
  await pair()
  const {visit_packs,...legacy}=schedule
  state.schedule=legacy
  assert.equal((await run()(book)).status,'booked')
  assert(!state.body[0].includes('visit_'))
  assert(!state.pack)
  state.time=at+2700
  const result=await run()({...get,photo:true})
  assert(!result.cards&&!result.letter)
  assert.equal(result.album.url,'https://www.bilibili.com/toy/whale-town-cards/index.html')
  assert(!result.markdown.includes('wtTrip')&&!result.markdown.includes('1 包'))
})
test('an unverified hint can hold a private route but cannot announce or spend any pack',async t=>{
  const {run,state}=await setup(t)
  assert.equal((await run()({action:'owner_set',owner_uid:'572034'})).status,'owner_saved')
  const booking=await run()(book)
  assert.equal(booking.status,'booked')
  assert.match(booking.markdown,/10:42.*关联本人的小屋/s)
  assert(booking.markdown.includes('https://live.bilibili.com/1886949686'))
  const body=JSON.parse(state.body[0])
  assert(body.together.visit&&body.visit_ref&&!body.visit_linked)
  assert(!state.body[0].includes('572034'))
  state.report={...report,cards:{ref,state:'check'}}
  state.time=at+2700
  const r=await run()(get)
  assert(r.markdown.includes('核对')&&!r.markdown.includes('1 包'))
})
test('pair confirmation travels privately and explicitly, revoke clears local pass',async t=>{
  const {run,state,pair}=await setup(t)
  assert.equal((await run()({action:'pair_confirm',answer:'invalid'})).status,'pair_absent')
  assert(!state.secret)
  await pair()
  assert.equal((await run()({action:'pair_status'})).status,'pair_ready')
  assert.equal((await run()({action:'pair_revoke'})).status,'pair_revoked')
  assert.equal((await run()({action:'pair_status'})).status,'pair_absent')
  assert.equal(parseCrossing(['ferry','pair','confirm','006472']),null)
  assert.deepEqual(parseCrossing(['ferry','pair','confirm','--stdin']).values,{action:'pair_confirm'})
  for(const a of [['pair','approve'],['pair','status','--photo'],['receipt','--caption','一句话']])
    assert.equal(parseCrossing(['ferry',...a]),null)
})
test('a local photo caption can never be sent upstream as a booking, link, credential or instruction',async t=>{
  const {run,state}=await setup(t)
  for(const caption of ['a'.repeat(25),'#口令','<b>私信</b>','https://example.invalid','UID 293','我的回码','我的绑定码','abcdef 123456','ABCDE-23456','x\nx']){
    const answer=await run()({...get,photo:true,caption})
    assert(['invalid_caption','invalid_ticket'].includes(answer.status))
  }
  assert.equal(state.body.length,0)
  assert(!state.ticket)
})
test('DSH cannot revoke a traveller with absent, custom, or declined consent',async t=>{
  const {profile}=await setup(t)
  let tool,answer
  const ctx={tools:{register:spec=>tool=spec},get:k=>k==='profileContext'?{dir:profile}:k==='userQuestions'?{ask:()=>answer}:null}
  addFerryTool(ctx,{ferryEnabled:true})
  const exec={callId:'isolated',signal:new AbortController().signal,agent:{session:{id:'a'}}}
  for(answer of [undefined,{answers:[{id:'whale_revoke',selected:['保留关联']}]},{answers:[{id:'whale_revoke',custom:true,selected:['解除这位旅伴的关联']}]}]){
    assert.equal((await tool.execute({action:'pair_revoke'},exec)).status,'declined')
  }
})
test('story and light choose the automatic paper. A daytime village stays light',()=>{
  assert.equal(paperFor({id:'woods-winter-night'}),'midnight')
  assert.equal(paperFor({id:'postcard-winter-cg-garden-thaw-sunset'}),'postmark')
  assert.equal(paperFor({id:'winter-garden'}),'scenic')
})


test('a share directory receives only the selected image, never a receipt or a secret',async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'whale-send-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  assert.equal(parseCrossing(['ferry','receipt','--out-dir',dir]),null)
  const parsed=parseCrossing(['ferry','receipt','--ferry',id,'--photo','--out-dir',dir])
  assert.deepEqual(parsed.values,{...get,photo:true})
  assert.equal(parsed.out,dir)
  const write=mediaWriter(parsed.out)
  const png=await readFile(new URL('../examples/postcard.png',import.meta.url))
  const a=await write(png,id,true),b=await write(png,id,true)
  assert.notEqual(a,b)
  assert.deepEqual(await readFile(a),png)
  assert(a.endsWith('.png'))
  await assert.rejects(write(png,'../ticket',true))
  assert.equal((await readdir(dir)).length,2)
  if(process.platform!=='win32')assert.equal((await stat(a)).mode&0o077,0)
  const reply=returnLetter(keyFor({attachment:a,postcard:'/private/test.png'}))
  assert.equal(reply.album.url,'https://www.bilibili.com/toy/whale-town-cards/index.html')
  assert(!reply.markdown.includes('/private/')&&!reply.markdown.includes('wtTrip'))
  assert(!returnLetter(keyFor({status:'unconfirmed'})).album)
})

test('a port that has not enabled pairing offers a clear next step without a code',async t=>{
  const profile=await mkdtemp(path.join(os.tmpdir(),'whale-pair-'))
  t.after(()=>rm(profile,{recursive:true,force:true}))
  const run=harbour({profile,scope:'private',fetcher:async()=>new Response('',{status:404})})
  const result=await run({action:'pair_start'})
  assert.equal(result.status,'pair_closed')
  assert(!result.code&&!result.url)
})

test('one cabin link opens the current request without exposing either code or a device secret',async t=>{
  const {state,run}=await setup(t)
  state.window={ref,answer:'006472',url:'https://example.invalid',uid:12345678}
  const row=await run()({action:'pair_start'})
  assert.equal(row.status,'pair_wait')
  assert.equal(row.url,'https://www.bilibili.com/toy/whale-town-pomodoro/index.html?wtFrom=visit&wtPage=companion&wtPair='+ref)
  assert(row.message.includes(row.url)&&row.markdown.includes(']('+row.url+')'))
  assert.match(row.markdown,/自动弹出六位旅伴绑定码/)
  assert.match(row.markdown,/3 分钟/)
  for(const part of [state.secret,'ABCDE-23456','006472','example.invalid','12345678','卡册与旅伴'])
    assert(!JSON.stringify(row).includes(part))
  assert.equal(state.body.length,0)
  assert.equal((await run()({action:'pair_confirm',answer:'006472'})).status,'pair_ready')
  assert.equal(state.body.length,0)
})

test('malformed request links cannot downgrade to manual approval or send a user to another host',async t=>{
  const {run,state}=await setup(t)
  for(const payload of [{ref:null},{ref:ref+'&name=aa'},{ref:ref.toUpperCase()},{ref:0},
      {ref:ref+'\n'},{ref:'https://example.invalid'},{ref,expiresIn:181},{ref,expiresIn:0},{ref,expiresIn:'180'}]){
    state.window=payload
    const row=await run()({action:'pair_start'})
    assert.equal(row.status,'pair_unconfirmed')
    assert(!row.url&&!row.code&&!row.markdown)
  }
  delete state.window
  const old=await run()({action:'pair_start'})
  assert.equal(old.code,'ABCDE-23456')
  assert(old.message.includes(old.url)&&old.markdown.includes(old.code))
  assert(!old.url.includes('wtPair='))
})
