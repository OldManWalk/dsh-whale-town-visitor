import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile as call} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir,mkdtemp,readFile,rm,writeFile,readdir} from 'node:fs/promises'
import {promisify} from 'node:util'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {PNG} from 'pngjs'
import {apply} from '../src/index.js'
import {harbour,publicCopy} from '../src/ferry.js'
import {parseCrossing} from '../src/ferry-cli.js'

const exec=promisify(call)
const src=path.join(fileURLToPath(new URL('..',import.meta.url)),'src/skill-cli.js')
const pack=path.join(path.dirname(src),'../examples/day-pack.json')
const valid=['--pack',pack]
const digest=data=>createHash('sha256').update(data).digest('hex')
const tick=Date.parse('2026-12-17T05:00:00+08:00')/1000
const trip='20261217-0500'
const book={action:'book',ferry_id:trip,name:'橘子灯',line:'今天的小路很暖。',mood:'🌊',spot:'flowerbed'}

async function fixture(t) {
  const dir=await mkdtemp(path.join(os.tmpdir(),'whale-together-'))
  t.after(()=>rm(dir,{force:true,recursive:true}))
  const tools={}
  const profile={dir:path.join(dir,'dsh')}
  await mkdir(profile.dir,{mode:0o700})
  const context={tools:{register:tool=>{tools[tool.name]=tool}},get:key=>key==='profileContext'?profile:null}
  const config={packUrl:pack,customCharacterPath:null,ferryEnabled:true}
  apply(context,config)
  const api=(name,input,scope='one')=>tools['whale_travel_'+name].execute(input,{agent:{session:{id:scope}}})
  async function cli(...args) {
    const other=args[0]==='other'
    if(other) args.shift()
    const result=await exec(process.execPath,[src,...args],{
      cwd:dir,encoding:'utf8',env:{...process.env,HOME:dir,USERPROFILE:dir,WHALE_TOWN_PACK_URL:'',
        WHALE_TRAVEL_PROFILE:other?'two':'one'},maxBuffer:4*1024*1024})
    return JSON.parse(result.stdout)
  }
  return {dir,api,cli,config}
}

test('the CLI distinguishes a closed pier, a rejected booking and a lost connection',async t=>{
  const {dir}=await fixture(t)
  const response={accepting:false,timetable:'bj-05-22-hourly-45',timezone:'Asia/Shanghai',
    date:'20261217',town_time:'04:59',next_ferry:{ferry_id:trip,depart_ts:tick,
      planned_sail_ts:tick+2700,countdown_sec:60,depart_at:'05:00',capacity:6,seats_left:0}}
  const mock=path.join(dir,'closed.mjs')
  await writeFile(mock,`
    Date.now=()=>${(tick-60)*1000}
    globalThis.fetch=async (url,options)=>{
      if (!url.endsWith('/api/ferry/status') || options.method!=='GET') process.exit(71)
      if (process.env.TEST_OFFLINE==='yes') throw new Error('offline')
      return Response.json(${JSON.stringify(response)})
    }
  `)
  async function check(args,offline,code,status) {
    let r
    try {
      r=await exec(process.execPath,['--import',pathToFileURL(mock).href,fileURLToPath(new URL('./test-v1-cli.mjs',import.meta.url)),'ferry',...args],{
        cwd:dir,encoding:'utf8',env:{...process.env,HOME:dir,USERPROFILE:dir,
          WHALE_TOWN_PACK_URL:'',TEST_OFFLINE:offline?'yes':'no'}})
    } catch (e) {r=e}
    assert.equal(r.code??0,code)
    const output=JSON.parse(r.stdout)
    assert.equal(output.status,status)
    assert.equal(output.seats_left,undefined)
    assert.equal(output.ticket_id,undefined)
    assert.equal(output.together,undefined)
  }
  await check(['status'],false,0,'not_accepting')
  await check(['book','--ferry',trip,'--name',book.name,'--line',book.line,
    '--spot',book.spot,'--mood',book.mood,'--confirm-public'],false,2,'not_accepting')
  await check(['status'],true,2,'unavailable')
})

test('same scenes, stories, filters, characters, NPC and option-only tour on both entries',async t=>{
  const {api,cli}=await fixture(t)
  const a=await api('scenes',{})
  const b=await cli('scenes',...valid)
  for(const field of ['scenes','characters','npcs','stories','recommendation','cgGeneratedAt'])
    assert.deepEqual(b[field],JSON.parse(JSON.stringify(a[field])))
  assert.equal(b.characters.length,20)
  assert.equal(b.npcs.length,9)
  assert.equal(b.scenes.length,18)
  const flowers=await cli('scenes',...valid,'--available','--location','花圃')
  assert.ok(flowers.scenes.length>0 && flowers.scenes.every(s=>s.location==='花圃'&&s.matchesEnvironment))
  const x=await cli('tour',...valid)
  assert.equal(x.requiresChoice,true)
  assert.deepEqual(x.options,JSON.parse(JSON.stringify((await api('tour',{})).options)))
})

test('all three canvases produce the same pixels and vector source in DSH and Skill',async t=>{
  const {api,cli,dir}=await fixture(t)
  for(const style of ['scenic','postmark','midnight']) {
    const qr=style==='postmark'
    const note='小路尽头，还有一盏灯。'
    const a=await api('postcard',{characterName:'小洄',characterId:'V108',routeId:'garden-stage',cardStyle:style,
      npcId:'claude',includeQRCodes:qr,sceneFocus:'xMinYMid',characterFoot:[.32,.88],characterScale:4.25,
      accentColor:'#ed9765',npcScale:.91,npcFoot:[.69,.91],memoryLine:note,keepsakeName:'花瓣夹'})
    const b=await cli('postcard',...valid,'--name','小洄','--character','V108','--route','garden-stage','--style',style,
      '--qr',qr?'on':'off','--npc','claude','--focus','xMinYMid','--foot','0.32,0.88','--scale','4.25',
      '--accent','#ed9765','--npc-scale','0.91','--npc-foot','0.69,0.91','--caption',note,'--keepsake','花瓣夹',
      '--out-dir',path.join(dir,'media'))
    for(const key of ['sceneId','npcId','fusion','caption','includeQRCodes','cardStyle','keepsakeName'])
      assert.deepEqual(a[key],b[key])
    for(const key of ['pngPath','svgPath']) assert.equal(digest(await readFile(a[key])),digest(await readFile(b[key])))
    const svg=await readFile(b.svgPath,'utf8')
    assert.ok(svg.includes(note)&& !svg.includes('花瓣夹') && !svg.includes('采集'))
    assert.equal(svg.includes('二维码'),qr)
  }
})

test('a single .svg is a picture, never a journal; CLI preferences are private and scoped', async t=>{
  const {cli,dir}=await fixture(t)
  const image=new PNG({width:24,height:26})
  for(let y=3;y<25;y++)for(let x=6;x<18;x++)image.data.writeUInt32BE(0xa1613aff,(24*y+x)*4)
  const data=Buffer.concat([PNG.sync.write(image),Buffer.from('NOT_PART_OF_THE_PICTURE')])
  await writeFile(path.join(dir,'orange.png'),data)
  const current=await cli('settings','set','--custom','orange.png','--qr','on','--character','V112','--style','midnight')
  assert.equal(current.customCharacter,true)
  assert.ok(!JSON.stringify(current).includes('base64'))
  assert.equal((await cli('other','settings','show')).characterId,'V046')
  assert.equal((await cli('other','settings','show')).customCharacter,false)
  await rm(path.join(dir,'orange.png'))
  const receipt=await cli('tour',...valid,'--location','花圃','--out','media/旅行 图.svg')
  assert.equal(receipt.pngPath,undefined)
  assert.equal(receipt.characterId,'V112')
  assert.equal(receipt.customCharacter,true)
  assert.equal(receipt.includeQRCodes,true)
  assert.equal(receipt.cardStyle,'midnight')
  const text=await readFile(receipt.svgPath,'utf8')
  assert.match(text,/<svg\b/)
  assert.doesNotMatch(text,/<!doctype html|旅行 图|采集于|公开环境|Agent/i)
  for(const [,src] of text.matchAll(/data:image\/png;base64,([\w+/=]+)/g))
    assert.equal(Buffer.from(src,'base64').includes('NOT_PART_OF_THE_PICTURE'),false)
  assert.deepEqual(await readdir(path.dirname(receipt.svgPath)),['旅行 图.svg'])
  const other=await cli('postcard',...valid,'--location','花圃','--out','other.png','--custom','none','--qr','off','--style','scenic')
  assert.equal(other.customCharacter,false)
  assert.equal(other.includeQRCodes,false)
  assert.equal((await cli('settings','show')).customCharacter,true)
  assert.equal((await cli('settings','set','--custom','none')).customCharacter,false)
  assert.notEqual((await cli('settings','set','--change-character')).characterId,'V112')
  assert.equal((await cli('settings','reset')).characterId,'V046')
})

test('invalid selections cannot overwrite preferences, create a false card, or imply consent',async t=>{
  const {cli,dir}=await fixture(t)
  const before=await cli('settings','show')
  for(const invalid of [['--qr','true'],['--character','R001'],['--custom','missing.png'],['--style','bad'],
    ['--ambient','bad'],['--probability','2'],['--ferry','yes'],['--qr','on','--qr','off']])
    await assert.rejects(cli('settings','set',...invalid))
  for(const args of [['--npc','nobody'],['--out','pic.htm'],['--foot','0,2'],['--foot','1,'],['--scale','0.5'],['--accent','red']])
    await assert.rejects(cli('postcard',...valid,'--location','花圃','--character','V033',...args))
  assert.deepEqual(await cli('settings','show'),before)
  assert.ok(!(await readdir(dir)).includes('pic.htm'))
  assert.equal(parseCrossing(['ferry','owner','--stdin','--confirm-public']),null)
  assert.equal(parseCrossing(['ferry','owner','--status']).values.action,'owner_status')
  assert.equal(parseCrossing(['ferry','owner','--uid','99']),null)
})

test('optional host hint uses only the current turn; no follow-up, no ticket, once per local profile',async t=>{
  const {cli}=await fixture(t)
  await cli('settings','set','--probability','1','--ambient','off')
  assert.equal((await cli('invitation')).offered,false)
  await cli('settings','set','--ambient','on')
  const both=await Promise.all([cli('invitation'),cli('invitation')])
  assert.equal(both.filter(x=>x.offered).length,1)
  assert.ok(!JSON.stringify(both).includes('whale_travel_'))
  assert.equal((await cli('invitation')).offered,false)
})

test('private DSH action needs a session; no UID in receipts or local file; clear and change',async t=>{
  const {api,dir}=await fixture(t)
  const uid='867519726381624'
  const result=await api('ferry',{action:'owner_set',owner_uid:uid})
  assert.equal(result.status,'owner_saved')
  assert.ok(!JSON.stringify(result).includes(uid))
  assert.equal((await api('ferry',{action:'owner_status'})).configured,true)
  assert.equal((await api('ferry',{action:'owner_status'},'other')).configured,false)
  const [sub]=await readdir(path.join(dir,'dsh','.whale-town-harbour'))
  const file=path.join(dir,'dsh','.whale-town-harbour',sub,'travel-owner.json')
  const body=await readFile(file,'utf8')
  assert.ok(!body.includes(uid))
  assert.equal(JSON.parse(body).actor,'bili-'+digest('1886949686\0web-uid:'+uid).slice(0,32))
  assert.equal((await api('ferry',{action:'owner_set',owner_uid:uid})).status,'owner_saved')
  assert.equal(await readFile(file,'utf8'),body)
  for(const value of ['','不认昵称',99,'099','1.2','9223372036854775808','123\n'])
    assert.equal((await api('ferry',{action:'owner_set',owner_uid:value})).status,'invalid_owner')
  assert.equal((await api('ferry',{action:'owner_set',owner_uid:'987650009111'})).status,'owner_saved')
  assert.notEqual(JSON.parse(await readFile(file,'utf8')).badge,JSON.parse(body).badge)
  assert.equal((await api('ferry',{action:'owner_clear'})).status,'owner_cleared')
  assert.equal((await api('ferry',{action:'owner_status'})).configured,false)
})

test('a confirmed booking carries a sailing-specific selector only to a capable harbour; retry is identical',async t=>{
  const {dir}=await fixture(t)
  const seen=[]
  const prompts=[]
  let ready=false
  let fail=false
  let listed=0
  const uid='998552097118765'
  const mock=async (url,request)=>{
    if (url.endsWith('/status')) {
      listed++
      return Response.json({accepting:true,together:ready?1:undefined,timetable:'bj-05-22-hourly-45',
        timezone:'Asia/Shanghai',town_time:'04:59',date:'20261217',
        next_ferry:{planned_sail_ts:tick+2700,depart_ts:tick,ferry_id:trip,countdown_sec:60,depart_at:'05:00',capacity:6,seats_left:2}})
    }
    assert.ok(url.endsWith('/board'))
    seen.push(JSON.parse(request.body))
    if (fail) throw new Error('lost')
    return Response.json({ferry_id:trip,ticket_id:'tk_'+'c'.repeat(32),depart_at:'05:00',
      depart_ts:tick,receipt_after:tick+2700})
  }
  for(const capable of [false,true]) {
    ready=capable
    const go=harbour({profile:dir,scope:String(capable),fetcher:mock,now:()=>tick-60,
      ask:async(copy,pair)=>{prompts.push(pair);assert.deepEqual(copy,publicCopy(book));return true}})
    await go({action:'owner_set',owner_uid:uid})
    if (ready) {
      fail=true
      await go(book)
      await go({action:'owner_clear'})
      fail=false
    }
    const booked=await go(book)
    assert.equal(booked.status,'booked')
    assert.doesNotMatch(JSON.stringify(booked),/badge|visit|owner_uid|together/)
  }
  assert.deepEqual(seen[0],publicCopy(book))
  assert.deepEqual(prompts,[false,true,true])
  assert.equal(listed,2)
  assert.deepEqual(seen[1],seen[2])
  assert.ok(!JSON.stringify(seen).includes(uid))
  assert.match(seen[1].together.badge,/^[0-9a-f]{64}$/)
  const actor='bili-'+digest('1886949686\0web-uid:'+uid).slice(0,32)
  assert.equal(seen[1].together.visit,digest('whale-town-ferry/1\0'+trip+'\0'+actor))
})
