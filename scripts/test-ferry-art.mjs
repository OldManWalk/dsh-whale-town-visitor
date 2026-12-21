// Synthetic harbour, mocked human approval, no network or image provider.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {mkdtemp, readdir, readFile, rm, writeFile, unlink, symlink, stat} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {harbour,publicCopy} from '../src/ferry.js'
import {parseCrossing} from '../src/ferry-cli.js'
import {addFerryTool} from '../src/ferry-tool.js'

// 960x540 baseline JFIF. All blocks use the same two one-bit Huffman codes.
const bytes = hex => Buffer.from(hex,'hex')
const jpeg=Buffer.concat([
  bytes('ffd8ffe000104a46494600010100000100010000ffdb004300'),Buffer.alloc(64,1),
  bytes('ffc0001108021c03c003011100021100031100'),
  bytes('ffc400140001'),Buffer.alloc(16),bytes('ffc400141001'),Buffer.alloc(16),
  bytes('ffda000c03010002000300003f00'),Buffer.alloc(6120),bytes('ffd9'),
])
const at=Date.parse('2026-12-17T05:00:00+08:00')/1000
const id='20261217-0500'
const ticket='tk_'+'c'.repeat(32)
const ref='b'.repeat(32)
const book={action:'book',name:'测试杏子',line:'此句不进画稿',spot:'ruins',ferry_id:id}
const receipt={action:'receipt',ferry_id:id,photo:true,original:true,caption:'这句也不能外传'}
const offer={action:'memory',ferry_id:id}
const agree={action:'memory_confirm',ferry_id:id}
const skip={action:'memory_skip',ferry_id:id}
const trip={ferry_id:id,ticket_id:ticket,depart_at:'05:00',depart_ts:at,receipt_after:at+2700}
const report={...trip,status:'departed',was_filmed:true,filmed_at:'05:08',
  postcard_url:'/api/ferry/postcard?ticket_id='+ticket,cards:{ref,state:'ready'}}
const schedule={accepting:true,timetable:'bj-05-22-hourly-45',timezone:'Asia/Shanghai',town_time:'04:59',date:'20261217',
  next_ferry:{planned_sail_ts:at+2700,depart_ts:at,ferry_id:id,countdown_sec:60,depart_at:'05:00',capacity:6,seats_left:2}}
const session='opaque_private_session'
const other='different_private_session'
const cliHost={session:'private:'+session}
const scope='local-cli'

async function setup(t){
  const profile=await mkdtemp(path.join(os.tmpdir(),'whale-art-'))
  t.after(()=>rm(profile,{recursive:true,force:true}))
  const state={time:at-60,report,jpeg,schedule,calls:[],body:[]}
  const fetcher=async(url,options)=>{
    const name=url.split('?')[0].split('/').at(-1)
    state.calls.push(name)
    if (options.body) state.body.push(JSON.parse(options.body))
    if(name==='board')return Response.json(trip)
    if(name==='status')return Response.json(state.schedule)
    if(name==='receipt')return Response.json(state.report)
    if(name==='postcard')return new Response(state.jpeg,{headers:{'Content-Type':'image/jpeg'}})
    throw Error('unexpected request')
  }
  const run=(extra={})=>harbour({profile,scope,fetcher,ask:()=>true,now:()=>state.time,artHost:cliHost,...extra})
  const start=async(extra={},booking=book)=>{
    state.time=at-60
    assert.equal((await run(extra)(booking)).status,'booked')
    state.time=at+2701
  }
  return {profile,state,fetcher,run,start}
}
function clean(value) {
  const text=JSON.stringify(value)
  for (const part of [session,other,id,ticket,ref,book.line,book.name,receipt.caption,'http','file:','wtTrip',
    'UID','owner_uid','jpg','png','回执','卡包','同行','同玩','赠包','躲猫猫'])assert(!text.includes(part),part)
}
const original=r=>{assert.equal(r.status,'original_only');assert(!r.prompt&&!r.label)}
const snapshot=async mail=>Promise.all([mail.photo,mail.postcard,mail.letter].map(file=>readFile(file)))
test('original mail first, one isolated invitation and handoff even across concurrent retries',async t=>{
  const {run,state,start}=await setup(t)
  await start()
  assert.deepEqual(state.body,[publicCopy(book)])
  original(await run()(offer))
  const mail=await run()(receipt)
  assert.equal(mail.status,'departed')
  assert.equal(mail.cards.state,'ready')
  assert(mail.markdown.includes(mail.cards.url) && !mail.markdown.includes('绘图'))
  const files=await snapshot(mail)
  assert.deepEqual(files[0],jpeg)
  assert.equal(files[1].subarray(1,4).toString(),'PNG')
  assert(files[2].toString().includes('wtTrip='+ref))
  original(await run()(agree))
  const requests=state.calls.length
  const offers=await Promise.all(Array.from({length:10},()=>run()(offer)))
  assert.equal(offers.filter(r=>r.status==='art_offer').length,1)
  const question=offers.find(r=>r.status==='art_offer')
  clean(question)
  assert.match(question.message,/海边漫步.*不传照片和聊天.*额度/)
  assert(!question.prompt)
  original(await run({artHost:{session:'private:'+other}})(agree))
  const decisions=await Promise.all(Array.from({length:10},()=>run()(agree)))
  assert.equal(decisions.filter(r=>r.status==='art_prompt').length,1)
  const answer=decisions.find(r=>r.prompt)
  clean(answer)
  assert.match(answer.prompt,/石阶/)
  assert.match(answer.label,/AI 创作纪念图（非实拍）/)
  assert.equal(state.calls.length,requests)
  original(await run()(agree))
  assert.deepEqual(await snapshot(mail),files)
  const again=await run()(receipt)
  assert.equal(again.markdown,mail.markdown)
  original(await run()(offer))
  original(await run()(agree))
  assert.deepEqual(state.calls,['status','board','receipt','postcard','receipt','postcard'])
})
test('only an actual, verified and saved photo qualifies. A card state cannot substitute for one',async t=>{
  const {run,state,start}=await setup(t)
  await start()
  for (const row of [{status:'pending'},{status:'unconfirmed'},{was_filmed:false},{filmed_at:'05:45'},
        {postcard_url:'https://other.invalid/'},{ticket_id:'tk_'+'a'.repeat(32)}]){
    state.report={...report,...row}
    const mail=await run()(receipt)
    assert(!mail.photo && !mail.prompt)
    if (row.was_filmed===false) assert(mail.markdown.includes('没拍到照片')&&mail.cards.state==='ready')
    original(await run()(offer))
  }
  state.report={...report,cards:undefined}
  const noPhoto=await run()({action:'receipt',ferry_id:id})
  assert(noPhoto.album&&!noPhoto.cards)
  original(await run()(offer))
  state.jpeg=Buffer.from('not a photo')
  assert(!(await run()(receipt)).photo)
  original(await run()(offer))
  state.jpeg=jpeg
  const failed=await run({exportPicture:async()=>{throw Error()}})(receipt)
  assert(failed.photo&&failed.postcard&&!failed.attachment&&failed.album)
  original(await run()(offer))
})
test('CLI needs original booking session, including after upgrade. Scope cannot be supplied through tool arguments',async t=>{
  const {run,start}=await setup(t)
  await start({artHost:undefined})
  const legacy=await run()(receipt)
  assert(legacy.photo&&legacy.cards)
  original(await run()(offer))
  await start({scope:'new'},{...book,spot:'farm'})
  const runAs=artHost=>run({artHost,scope:'new'})
  const stranger={session:'private:'+other}
  assert((await runAs(stranger)(receipt)).photo)
  original(await runAs(stranger)(offer))
  assert((await runAs(cliHost)(receipt)).photo)
  original(await runAs(stranger)(offer))
  for (const extra of [{session},{art_scope:session},{owner_uid:'123456'},{prompt:'秘密'},{caption:book.line},{approved:true}]){
    assert.equal((await runAs(cliHost)({...offer,...extra})).status,'invalid_ticket')
  }
  assert.equal((await runAs(cliHost)({...offer,spot:'ruins'})).status,'invalid_ticket')
  const invitation=await runAs(cliHost)(offer)
  assert.equal(invitation.status,'art_offer')
  assert.match(invitation.message,/田埂上的晚风.*风景插画/)
  assert(!invitation.message.includes('海边'))
  original(await runAs(stranger)(agree))
  assert.match((await runAs(cliHost)(agree)).prompt,/麦浪/)
})
test('a receipt marker cannot be transplanted to a different sailing',async t=>{
  const {run,start,state}=await setup(t)
  await start()
  const mail=await run()(receipt)
  state.time=at+7000
  const otherId='20261217-0600'
  for(const ext of ['.jpg','.json','.art']){
    const first=mail.photo.slice(0,-4)+ext
    await writeFile(first.replace(id,otherId),await readFile(first),{mode:0o600,flag:'wx'})
  }
  original(await run()({...offer,ferry_id:otherId}))
  assert.equal((await run()(offer)).status,'art_offer')
})
test('unspecified destinations use a neutral town scene and never claim a coastal visit',async t=>{
  const {run,start}=await setup(t)
  const {spot,...noSpot}=book
  await start({},noSpot)
  await run()(receipt)
  const invite=await run()(offer)
  assert.match(invite.message,/小镇一角.*风景插画.*可能消耗/)
  const art=await run()(agree)
  assert.equal(art.status,'art_prompt')
  assert(!art.prompt.includes('海'))
  clean(art)
})
test('silence, decline, expiration, dropped replies and removed local originals are final',async t=>{
  const {state,run,start}=await setup(t)
  for(const mode of ['silence','skip','expired','missing','refuse-missing','damaged','replaced','timeout']){
    await start({scope:mode})
    const call=args=>run({scope:mode})(args)
    const mail=await call(receipt)
    const old=await snapshot(mail)
    assert.equal((await call(offer)).status,'art_offer')
    original(await call(offer))
    if(mode==='skip') original(await call(skip))
    if(mode==='silence')state.time+=300
    if(mode==='expired')state.time=at+604800
    if(mode==='missing')await unlink(mail.photo)
    if(mode==='refuse-missing'){
      await unlink(mail.photo)
      original(await call(skip))
      await writeFile(mail.photo,old[0],{mode:0o600})
    }
    if(mode==='replaced'){
      const modified=Buffer.from(jpeg)
      modified[256]=15
      await writeFile(mail.photo,modified)
    }
    if(mode==='damaged')await writeFile(mail.photo.replace('.jpg','.invite'),'{"spot":"https://invalid"}')
    if(mode==='timeout')assert.equal((await call(agree)).status,'art_prompt')
    original(await call(agree))
    if(!['missing','replaced'].includes(mode))assert.deepEqual(await snapshot(mail),old)
    original(await call(offer))
  }
})
test('private markers are scoped, create-only and expire with the ticket',async t=>{
  const {state,run,start}=await setup(t)
  await start()
  const mail=await run()(receipt)
  const file=mail.photo.slice(0,-4)
  const dir=path.dirname(file)
  if(process.platform!=='win32'){
    await symlink(mail.letter,file+'.invite')
    original(await run()(offer))
    original(await run()(agree))
    assert((await readFile(mail.letter,'utf8')).startsWith('<!doctype html>'))
    await unlink(file+'.invite')
  }
  assert.equal((await run()(offer)).status,'art_offer')
  original(await run()(skip))
  for(const ext of ['.art','.invite','.closed']){
    clean(await readFile(file+ext,'utf8'))
    if(process.platform!=='win32')assert.equal((await stat(file+ext)).mode&0o077,0)
  }
  state.time=at+604800
  const next=await run()({action:'receipt',ferry_id:'20261224-0500'})
  assert.equal(next.status,'absent')
  assert.deepEqual(await readdir(dir),[])
})
test('DSH asks only the live original owner once, with a compatible tool and one exact human answer',async t=>{
  const {start,state,profile,fetcher}=await setup(t)
  const savedClock=Date.now, savedFetch=globalThis.fetch
  t.after(()=>{Date.now=savedClock;globalThis.fetch=savedFetch})
  Date.now=()=>state.time*1000
  globalThis.fetch=fetcher
  for(const mode of ['yes','no','missing','other','custom','duplicate','cancel','closed','removed','error',
                      'absent','group','fork','delegated','headless','no-prompt','other-call','replaced','inactive','no-step']){
    await start({scope:mode})
    const config={ferryEnabled:true}
    let tool, called=0, active=mode!=='absent'
    const abort=new AbortController()
    const header={id:mode,isSeeded:mode==='fork',origin:mode==='delegated'?'subagent':undefined}
    const exec={callId:'test',toolSet:mode==='no-step'?undefined:{},signal:abort.signal,agent:{session:{id:mode,header,isGroup:mode==='group'}}}
    const answers={ask:request=>{
      called++
      const {questions:[q]}=request
      assert.equal(request.wait.callId,exec.callId)
      assert.equal(request.agent,exec.agent)
      clean(q)
      assert.deepEqual(q.options.map(o=>o.label),['留原版就好','画一张'])
      if(mode==='error')throw Error('canceled')
      if(mode==='cancel')abort.abort()
      if(mode==='closed')config.ferryEnabled=false
      if(mode==='removed'||mode==='inactive')active=false
      if(mode==='replaced')active='replacement'
      if(mode==='other-call')exec.agent.session={id:'another'}
      if(mode==='missing')return
      const a={id:mode==='other'?'whale_board':q.id,selected:[q.options[mode==='no'?0:1].label]}
      if(mode==='custom')a.custom='真的是我'
      return {answers:mode==='duplicate'?[a,a]:[a]}
    }}
    const draw={name:'generate_image',parameters:{properties:{prompt:{type:'string'}}}}
    const tools={
      register:s=>tool=s,
      get:()=>active==='replacement'?{...draw}:active?draw:undefined,
      definitions:()=>!active&&mode!=='inactive'?[]:mode==='no-prompt'?[{name:'image_gen'}]:[draw],
    }
    addFerryTool({tools,get:key=>key==='profileContext'?{dir:profile}:key==='userQuestions'&&mode!=='headless'?answers:null},config)
    assert(!tool.parameters.properties.action.enum.includes('memory_confirm'))
    const mail=await tool.execute(receipt,exec)
    assert(mail.postcard&&mail.letter)
    const files=await snapshot(mail)
    const calls=state.calls.length
    assert.equal(called,0)
    original(await tool.execute(agree,exec))
    const result=await tool.execute(offer,exec)
    assert.equal(called,['absent','group','fork','delegated','headless','no-prompt','no-step'].includes(mode)?0:1,mode)
    if(mode==='yes'){
      clean(result)
      assert.equal(result.status,'art_prompt')
      assert.match(result.label,/非实拍/)
    }else original(result)
    config.ferryEnabled=true
    active=true
    const previous=called
    const again=await tool.execute(offer,{...exec,signal:new AbortController().signal,callId:'second'})
    original(again)
    assert.equal(called,previous)
    assert.equal(state.calls.length,calls)
    assert.deepEqual(await snapshot(mail),files)
  }
})
test('CLI isolates conversations, refuses ambiguous syntax, and consumes a host handoff once across fresh processes',async t=>{
  for(const argv of [
    ['offer','--ferry',id,'--prompt','private'],['--confirm-once','--ferry',id,'--spot','farm'],
    ['--confirm-once','--ferry',id,'--confirm-once'],['--confirm-public','--ferry',id],
    ['offer','--ferry',id,'--spot','__proto__'],['offer','--ferry',id,'--session',session],['yes','--ferry',id],
  ])assert.equal(parseCrossing(['ferry','memory',...argv]),null)
  const {profile}=await setup(t)
  const fixture=path.join(profile,'transport.mjs')
  const script=fileURLToPath(new URL('../src/skill-cli.js',import.meta.url))
  await writeFile(fixture,`
    Date.now=()=>Number(process.env.TEST_NOW)*1000
    globalThis.fetch=async (url,options)=>{
      if (process.argv.includes('memory')) process.exit(83)
      const route=url.split('?')[0].split('/').at(-1)
      if(route==='board' && JSON.stringify(${JSON.stringify(publicCopy(book))})===options.body) return Response.json(${JSON.stringify(trip)})
      if(route==='status')return Response.json(${JSON.stringify(schedule)})
      if(route==='receipt')return Response.json(${JSON.stringify(report)})
      if(route==='postcard')return new Response(Buffer.from('${jpeg.toString('base64')}','base64'),{headers:{'content-type':'image/jpeg'}})
      process.exit(84)
    }
  `)
  async function call(args,chat=session){
    const {stdout}=await promisify(execFile)(process.execPath,['--import',pathToFileURL(fixture).href,script,'ferry',...args],{
      cwd:profile,env:{...process.env,HOME:profile,USERPROFILE:profile,WHALE_TRAVEL_PROFILE:'local-cli',
        WHALE_TRAVEL_PRIVATE_SESSION:chat,TEST_NOW:String(args[0]==='book'?at-60:at+3000)}})
    return JSON.parse(stdout)
  }
  assert.equal((await call(['book','--ferry',id,'--name',book.name,'--line',book.line,'--spot','ruins','--confirm-public'])).status,'booked')
  assert.equal(parseCrossing(['ferry','receipt','--ferry',id,'--original']),null)
  const localOnly=await call(['receipt','--ferry',id,'--photo','--original'])
  assert(localOnly.photo&&!localOnly.attachment)
  original(await call(['memory','offer','--ferry',id]))
  const printed=await call(['receipt','--ferry',id,'--photo','--out-dir','prints'])
  assert.match(printed.attachment,/\.png$/)
  assert.deepEqual(await readFile(printed.attachment),await readFile(printed.postcard))
  original(await call(['memory','offer','--ferry',id]))
  const mail=await call(['receipt','--ferry',id,'--photo','--original','--out-dir','media'])
  assert.match(mail.attachment,/\.jpg$/)
  assert.match(mail.markdown,/看拍到的照片/)
  assert.equal(mail.cards.state,'ready')
  assert.equal(mail.postcard,printed.postcard)
  assert.equal(mail.photo,printed.photo)
  const files=await snapshot(mail)
  assert.deepEqual(await readFile(mail.attachment),files[0])
  assert.deepEqual(await readdir(path.join(profile,'media')),[path.basename(mail.attachment)])
  const ask=['memory','offer','--ferry',id]
  const confirm=['memory','--confirm-once','--ferry',id]
  for(const context of [other,'','invalid']) original(await call(ask,context))
  original(await call(confirm))
  const invitation=await call(ask)
  assert.equal(invitation.status,'art_offer')
  clean(invitation)
  original(await call(ask))
  original(await call(confirm,other))
  const answers=await Promise.all([call(confirm),call(confirm),call(confirm)])
  assert.equal(answers.filter(a=>a.status==='art_prompt').length,1)
  for (const result of answers)clean(result)
  assert.deepEqual(await snapshot(mail),files)
})


test('keep the printed postcard and cabin note separate from an optional original-first handoff',async t=>{
  const {run,state,start}=await setup(t)
  state.schedule={...schedule,together:1}
  state.report={...report,cards:undefined}
  const exported=[]
  for(const mode of ['photo','regular','no-tool','no-photo']){
    const options={scope:mode,artHost:mode==='no-tool'?undefined:cliHost,exportPicture:async(data,_,printed)=>{
      exported.push({data,printed})
      return path.join(os.tmpdir(),printed?'print.png':'photo.jpg')
    }}
    const visit=run(options)
    assert.equal((await visit({action:'owner_set',owner_uid:'UID ００３'})).status,'invalid_owner')
    assert.equal((await visit({action:'owner_set',owner_uid:'UID ３'})).status,'owner_saved')
    await start(options)
    const requests=state.calls.length
    state.report={...report,cards:undefined,was_filmed:mode!=='no-photo'}
    const mail=await visit({...receipt,met_in_live:true,original:mode!=='regular'})
    assert(mail.album&&!mail.cards)
    assert.equal(!!mail.cabin,mode!=='photo')
    assert.equal(!!mail.photo,mode!=='no-photo')
    if(mail.photo){
      const [raw,printed,letter]=await snapshot(mail)
      assert.deepEqual(raw,jpeg)
      assert.equal(printed.toString('ascii',1,4),'PNG')
      assert(letter.toString().includes('data:image/png;base64,'))
      assert(!letter.toString().includes('whale-town-pomodoro'))
      assert.equal(exported.at(-1).printed,mode==='regular')
      assert.deepEqual(exported.at(-1).data,mode==='regular'?printed:raw)
    }else assert(!mail.attachment&&!mail.postcard)
    assert.equal((await visit(offer)).status,mode==='photo'?'art_offer':'original_only')
    assert.deepEqual(state.calls.slice(requests),mode==='no-photo'?['receipt']:['receipt','postcard'])
    assert(!JSON.stringify(state.body).includes('original'))
  }
})
