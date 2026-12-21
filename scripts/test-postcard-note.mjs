import assert from 'node:assert/strict'
import test from 'node:test'
import {execFile, spawnSync} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {PNG} from 'pngjs'
import {createPostcard, postcardSceneChoices, selectPostcardScene, chineseGlyphsVisible} from '../src/postcard.js'
import {postcardCharacter} from '../src/identity.js'
import {createTour,createTourOptions,renderTourHtml} from '../src/tour.js'
import {shortLine} from '../src/postcard-words.js'
import {reception} from '../src/welcome.js'
import {apply} from '../src/index.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const archive=JSON.parse(await readFile(path.join(root,'examples/day-pack.json')))
const at=s=>Date.parse('2026-12-20T'+s+':00+08:00')
const schedule={id:'calendar:star-20261220',kind:'event',sourceId:'calendar:christmas-star-20261220',
  text:'圣诞特别节目 · 树下感谢祭《这颗星，是大家一起点亮的》。12 月 20 日，北京时间 17:30 在会馆前的圣诞树下集合，18:00 跟鲸鲸一起装饰圣诞树。十分钟的故事里，弹幕化成星光，点赞飘起雪花，礼物化成金色光带。小麦今晚休演。'}
const pack={...archive,date:'2026-12-20',generatedAt:new Date(at('12:01')).toISOString(),validUntil:'2026-12-21T00:00:00+08:00',
  facts:[schedule,{id:'test:stage',kind:'project',sourceId:'example',text:'晚风舞台正在安装串灯。'},{id:'weather:current',kind:'weather',sourceId:'example',text:'当前天气晴。'}],
  environment:{season:'winter',phase:'day',sky:'clear',observationStatus:'fresh',observedAtMs:at('12:01')},
  stories:[],npcMoments:[],routes:[],scenes:[]}
const tour=createTour(pack,{character:postcardCharacter('V046'),characterName:'小洄',routeId:'garden-stage',now:at('12:02')})
const run=promisify(execFile)
const work=async t=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'whale-postcard-note-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=path.join(dir,'pack.json')
  await writeFile(file,JSON.stringify(pack))
  return {dir,file}
}
const forbidden=/采集|公开环境|公开天气|世界修订|由主人|主人自己|Agent\b|DSH\b|[0-9]+(\.[0-9]+)?[%％]|已结算|诚邀|数据来源|本地旅行叙事/iu
const pngMagic=Buffer.from('89504e470d0a1a0a','hex')
const session={agent:{session:{id:'fictional'}}}

test('the packaged CJK font renders even with no system fonts',()=>{
  assert.ok(chineseGlyphsVisible({loadSystemFonts:false,defaultFontFamily:'Noto Serif SC',
    fontFiles:[path.join(root,'assets/fonts/NotoSerifSC-Regular.otf')]}))
})

test('holiday questions use a same-day editorial event even next to stage construction',async t=>{
  const {dir,file}=await work(t)
  t.mock.method(Date,'now',()=>at('13:00'))
  const tools={}
  apply({tools:{register:tool=>tools[tool.name]=tool}},{packUrl:file,ambient:false,contentCacheDir:path.join(dir,'cache'),identityStorePath:path.join(dir,'id.json')})
  const tool=tools.whale_travel_today
  const answer=async visitorWords=>{
    const value=await tool.execute({visitorWords},session)
    return {value,line:tool.output.render({visitorWords},value)[0].text}
  }
  for(const q of ['小镇有没有正在过圣诞？','想看看圣诞树','今天有什么活动？','今晚几点集合？','第一次来，圣诞有节目吗？']){
    const {value,line}=await answer(q)
    assert.deepEqual(value.welcome.factIds,[schedule.id])
    assert.match(line,/17:30.*圣诞树.*18:00.*树下感谢祭/u)
    assert.doesNotMatch(line,/串灯|已结算|采集|已入场|已播放|已报名/u)
    assert.equal(line.match(/17:30/g).length,1)
  }
  assert.match((await answer('小麦今晚唱歌吗？')).line,/小麦今晚休演/u)
  assert.match((await answer('今晚节目点赞有什么？')).line,/点赞飘起雪花/u)
  assert.match((await answer('圣诞星几点亮？')).line,/没写/u)
  assert.match((await answer('晚风舞台装串灯了吗？')).line,/串灯/u)
  for (const q of ['明天过圣诞吗？','不说圣诞啦','想安静一会儿','别聊圣诞了，想看看舞台','我很难过']){
    assert.doesNotMatch((await answer(q)).line,/17:30|感谢祭|亮星|一起装饰/u)
  }
  assert.match((await answer('')).line,/当前天气晴。/u)
  assert.equal(createTourOptions(pack).options[0].id,schedule.id)
})

test('settlement or past dates cannot stand in for an upcoming invitation',t=>{
  let current=at('12:05')
  t.mock.method(Date,'now',()=>current)
  const ask=(facts,words='小镇过圣诞吗？')=>reception().welcome(session,words,{...pack,facts},'public-index')
  for(const wrong of [
    {...schedule,id:'calendar:star-20261219'},
    {...schedule,id:'event:1',text:'小麦18点演唱已结算。'},pack.facts[1],
  ]) {
    const answer=ask([wrong])
    assert.deepEqual(answer.factIds,[])
    assert.doesNotMatch(answer.message,/17:30|唱歌|串灯|开演/u)
  }
  assert.match(ask([{...schedule,text:'今天的圣诞节目延期。'}]).message,/延期/u)
  current=at('18:00')
  assert.doesNotMatch(ask([schedule]).message,/我们一起|已开演|刚刚播|快来/u)
  current=at('18:17')
  assert.doesNotMatch(ask([schedule]).message,/已经结束|已完播|快来/u)
  current=Date.parse(pack.validUntil)
  assert.deepEqual(ask([schedule]).factIds,[])
})

test('an OpenClaw image request returns the selected PNG, with no renamed HTML or sidecar',async t=>{
  const {dir,file}=await work(t)
  const output=path.join(dir,'media','冬日 小信.png')
  const args=[path.join(root,'src/skill-cli.js'),'tour','--pack',file,'--route','garden-stage','--out',output,'--caption','还想和你再来一次。']
  if(!chineseGlyphsVisible()){
    const result=spawnSync(process.execPath,args,{cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir},encoding:'utf8'})
    assert.notEqual(result.status,0)
    assert.match(result.stderr,/中文字体/u)
    return
  }
  const {stdout}=await run(process.execPath,args,{cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir}})
  const reply=JSON.parse(stdout)
  assert.equal(reply.pngOutput,output)
  assert.equal(reply.sceneId,'garden-path-quiet')
  assert.equal(reply.caption,'还想和你再来一次。')
  assert.ok(!reply.htmlOutput && !reply.experience && !reply.townFacts)
  const raw=await readFile(output)
  assert.deepEqual(raw.subarray(0,8),pngMagic)
  const image=PNG.sync.read(raw)
  assert.deepEqual([image.width,image.height],[960,640])
  assert.deepEqual(await readdir(path.dirname(output)),[path.basename(output)])
  const next=path.join(dir,'other.PNG')
  const {stdout:other}=await run(process.execPath,[args[0],'tour','--pack',file,'--location','林口','--out',next,'--character','V108'],{cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir}})
  assert.equal(JSON.parse(other).sceneId,'forest-track-quiet')
  assert.deepEqual((await readFile(next)).subarray(0,8),pngMagic)
  const old=path.join(dir,'old.png')
  await run(process.execPath,[path.join(root,'src/cli.js'),'--pack',file,'--route','garden-stage','--out',old],{cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir}})
  assert.deepEqual((await readFile(old)).subarray(0,8),pngMagic)
})

test('invalid output requests cannot leave a misleading new attachment',async t=>{
  const {dir,file}=await work(t)
  const cli=path.join(root,'src/skill-cli.js')
  for (const [i,options] of [['--character','V999'],['--scene','missing'],['--style','bad'],['--skip-travel'],['--extension']].entries()) {
    const output=path.join(dir,i===4?'not-an-image.jpg':'invalid.png')
    const result=spawnSync(process.execPath,[cli,'tour','--pack',file,...(i===3?[]:['--route','quiet-day']),...options,'--out',output],{cwd:dir,env:{...process.env,HOME:dir,USERPROFILE:dir},encoding:'utf8'})
    assert.notEqual(result.status,0)
    assert.ok(!result.stdout.includes('pngOutput'))
    await assert.rejects(readFile(output),{code:'ENOENT'})
  }
})

test('three paper finishes keep one caption and no footer in every rendered image',async t=>{
  const {dir}=await work(t)
  for (const cardStyle of ['scenic','postmark','midnight']) for (const includeQRCodes of [false,true]){
    const memoryLine='想和你走过这个冬天的小小花圃再走到那一片海的尽头'
    const result=await createPostcard(pack,tour,{outDir:dir,memoryLine,cardStyle,includeQRCodes,
      keepsakeName:'纸船&贝壳',accentColor:'#cb916a',storyText:'[不应打印]'})
    const svg=await readFile(result.svgPath,'utf8')
    assert.equal(result.keepsakeName,'纸船&贝壳')
    assert.ok(svg.includes('#cb916a'))
    assert.deepEqual([...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(x=>x[1]),[result.caption])
    assert.doesNotMatch(svg,/纸船|不应打印|小洄|POSTCARD|2026-12-20/u)
    assert.equal(svg.includes('二维码'),includeQRCodes)
    assert.doesNotMatch(result.caption,forbidden)
    const image=PNG.sync.read(await readFile(result.pngPath))
    assert.deepEqual([image.width,image.height],[960,640])
    assert.match(svg,/aria-label="鲸鲸小镇"/u)
    assert.match(svg,/stroke-width="1\.55"/)
    assert.ok(svg.includes('<path transform="translate('))
    const paper=image.data.readUInt32BE(4*(image.width*639+5))
    const content=[]
    // Check the writing lane separately. The new stamp intentionally overlaps
    // the photograph on the left when two public QR codes reserve the right.
    for(let y=550;y<632;y++)for(let x=includeQRCodes?168:0;x<(includeQRCodes?763:700);x++){
      if(image.data.readUInt32BE(4*(image.width*y+x))!==paper) content.push([x,y])
    }
    if(chineseGlyphsVisible()) assert.ok(content.length>360)
    assert.ok(content.every(([x,y])=>x>=(includeQRCodes?179:30) && y>=558 && y<=624 && x<(includeQRCodes?758:690)))
    const sealX=includeQRCodes?92:855
    let print=0
    for(let y=552;y<626;y++)for(let x=sealX-65;x<sealX+65;x++)
      print+=image.data.readUInt32BE(4*(image.width*y+x))!==paper
    assert.ok(print>1000)
  }
})

test('an optional journal preserves the travel story and keeps numbers off the card',()=>{
  const text='我用树叶夹住了今天这页。'
  const view=createTour(pack,{storyText:text,routeId:'garden-stage',now:at('14:00')})
  const journal=renderTourHtml(pack,view)
  for(const item of [view.story,view.markdown,journal]){
    assert.ok(item.includes(text))
    assert.doesNotMatch(item,forbidden)
    assert.doesNotMatch(item,/https?:|舞台正在|18:00|17:30|<footer/u)
  }
  assert.ok(journal.includes('花圃叶签'))
  assert.ok(view.experience.townFacts.some(fact=>fact.id===schedule.id))
  const escaped=renderTourHtml(pack,createTour(pack,{storyText:'<script>void(0)</script>',routeId:'garden-stage'}))
  assert.ok(escaped.includes('&lt;script&gt;')&&!escaped.includes('<script>'))
  for(const bad of ['采集于 2026','公开环境','当前天气晴朗','本人由主人自己的 Agent 代理','总进度 41.97%','已结算','2026-12-20','a'.repeat(25),'🌊','\u202E\u2060']){
    const line=shortLine(bad,{id:'garden-path-quiet'},'花圃',pack.date)
    assert.notEqual(line,bad)
    assert.doesNotMatch(line,forbidden)
  }
  assert.equal(shortLine('夜风 & 你',{id:'garden'},'花圃',pack.date),'夜风 & 你')
})

test('a legacy preview cannot turn autumn flowers into a winter photograph',()=>{
  const oldPack={...archive,environment:pack.environment}
  const selected=selectPostcardScene(oldPack,tour,{sceneId:'garden'})
  assert.equal(selected.scene.id,'garden-path-quiet')
  assert.equal(postcardSceneChoices(oldPack).find(c=>c.id==='garden').matchesEnvironment,false)
  const remote=structuredClone(oldPack)
  const changed=remote.scenes.find(s=>s.id==='garden')
  Object.assign(changed,{url:'https://example.invalid/new.png',mime:'image/png',sha256:'f'.repeat(64),neutral:true})
  delete changed.file
  assert.equal(selectPostcardScene(remote,tour,{sceneId:'garden'}).scene.sha256,changed.sha256)
})


test('repeat prints reuse their paths, different notes survive side by side and cancellation is safe',async t=>{
  const {dir}=await work(t)
  const make=(memoryLine,options={})=>createPostcard(pack,tour,{outDir:dir,memoryLine,...options})
  const first=await make('花儿慢慢开。')
  const one=await readFile(first.pngPath)
  assert.equal((await make('花儿慢慢开。')).pngPath,first.pngPath)
  const second=await make('我在等小路上的第一朵花。')
  assert.notEqual(first.pngPath,second.pngPath)
  assert.notEqual(first.svgPath,second.svgPath)
  const control=new AbortController()
  control.abort()
  await assert.rejects(make('我会再来。',{signal:control.signal,pngFile:first.pngPath}),{name:'AbortError'})
  assert.deepEqual(await readFile(first.pngPath),one)
  assert.equal((await readdir(dir)).filter(n=>n.endsWith('.part')).length,0)
})
