import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, readFile, writeFile, readdir, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {PNG} from 'pngjs'
import {createPostcard} from '../src/postcard.js'
import {apply, Config, DEFAULT_PACK_URL, DEFAULT_CG_MANIFEST_URL, DEFAULT_PUBLIC_STATE_URL} from '../src/index.js'
import {readDayPackWithCache,readPublicDayPack,dayPackFreshness,latestPointer} from '../src/day-pack.js'
import {readCgManifest} from '../src/cg-library.js'
import {registerVisitInvitations} from '../src/ambient.js'
import {chineseGlyphsVisible} from '../src/postcard.js'
import {visitorPack} from '../src/visitor-bulletin.js'
import {createTour,createTourOptions,townLetter} from '../src/tour.js'
const read=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),'utf8'))
const example=await read('../examples/day-pack.json')
const stamp=Date.parse('2026-12-16T23:56:00+08:00')
const bjday=ms=>new Date(ms+28800000).toISOString().slice(0,10)
const fresh=(at=stamp)=>({...structuredClone(example),date:bjday(at),generatedAt:new Date(at).toISOString(),
  validUntil:new Date((Math.floor((at+28800000)/86400000)+1)*86400000-28800000).toISOString(),
  stories:[],npcMoments:[],facts:[{kind:'project',id:'project:1',text:'晚风舞台正在安装串灯。',sourceId:'test'},
    {kind:'scenery',id:'scenery:1',text:'长椅公开景观显示「海风长椅」。',sourceId:'scene'}]})
const mock=async(t)=>{
  const dir=await mkdtemp(path.join(os.tmpdir(),'travel-welcome-'))
  const saved={fetch:globalThis.fetch,now:Date.now}
  let now=stamp
  Date.now=()=>now
  const packUrl=path.join(dir,'today.json')
  await writeFile(packUrl,JSON.stringify(fresh()))
  const tools={}
  let requests=0
  globalThis.fetch=async()=>{requests++;throw Error('offline')}
  const init=(cfg={})=>apply({get:k=>k==='profileContext'?{dir}:null,
    tools:{register:(tool,options)=>{tools[tool.name]={...tool,options}}}},
    {ambient:false,packUrl,...cfg})
  init()
  t.after(async()=>{globalThis.fetch=saved.fetch;Date.now=saved.now;await rm(dir,{force:true,recursive:true})})
  return {dir,packUrl,tools,init,set:v=>{now=v},count:()=>requests}
}
const session=id=>({agent:{session:{id}},signal:new AbortController().signal})
const say=(tools,who,visitorWords)=>tools.whale_travel_today.execute({visitorWords},who)

test('a local welcome follows a verified selection only in this session; daily roll, new topics, quiet, restarts',async t=>{
 const {tools,init,set,packUrl,count,dir}=await mock(t)
 const a=session('fictional-a'), b=session('fictional-b')
 const first=await say(tools,a,'你好呀，我第一次来')
 assert.equal(first.welcome.mode,'first')
 assert.match(first.welcome.message,/头一回|初次/)
 assert.equal(first.welcome.factIds[0],'project:1')
 const quiet=await say(tools,b,'只想安静待一会儿')
 assert.equal(quiet.welcome.mode,'quiet')
 const plain=tools.whale_travel_today.output.render({visitorWords:'安静'},quiet)[0].text
 assert.doesNotMatch(plain,/扫码|听说|直播|手记|邀请|路线|出发|[？?]|http/)
 assert.equal(quiet.welcome.factIds.length,0)
 assert.equal((await say(tools,a,'你还记得我吗')).welcome.usedChoice,false)
 await tools.whale_travel_tour.execute({characterName:'同一个昵称'},a)
 assert.equal((await say(tools,a,'继续上次吧')).welcome.usedChoice,false)
 const choose={characterName:'同一个昵称',routeId:'garden-stage'}
 const tour=await tools.whale_travel_tour.execute({...choose,characterId:'V108'},a)
 assert.equal(tour.experience.stops[0].location,'花圃')
 assert.equal((await tools.whale_travel_tour.execute(choose,b)).experience.character.id,'V046')
 const other=await tools.whale_travel_tour.execute({...choose,changeCharacter:true},b)
 assert.notEqual(other.experience.character.id,'V046')
 assert.equal((await tools.whale_travel_tour.execute(choose,a)).experience.character.id,'V108')
 const next=stamp+6*60000
 set(next)
 const stale=await say(tools,a,'今天舞台怎么样了')
 assert.equal(stale.freshness,'stale')
 assert.equal(stale.welcome.factIds.length,0)
 assert.match(stale.welcome.message,/没核实/)
 await writeFile(packUrl,JSON.stringify(fresh(next)))
 const back=await say(tools,a,'昨天选的那条路，你还记得吗')
 assert.equal(back.welcome.usedChoice,true)
 assert.match(back.welcome.message,/选了花圃/)
 assert.equal((await say(tools,session('fictional-a'),'接着昨天聊')).welcome.usedChoice,false)
 assert.equal((await say(tools,{},'还记得吗')).welcome.usedChoice,false)
 const away=await say(tools,a,'换个话题，今天聊点别的吧')
 assert.equal(away.welcome.usedChoice,false)
 assert.doesNotMatch(away.welcome.message,/上回|花圃/)
 const tired=await say(tools,a,'忙了一整天，刚下班')
 assert.match(tired.welcome.message,/歇|放松|松一松/)
 const noClaim=await say(tools,a,'我上岛拿过积分吗，报名成功了吗')
 assert.equal(noClaim.welcome.mode,'confirmation')
 assert.doesNotMatch(noClaim.welcome.message,/已报名|到了|已加|到账|参加过|赢了/)
 assert.match(noClaim.welcome.message,/核对|没拿到/)
 assert.equal((await say(tools,a,'我想哭')).welcome.mode,'sad')
 assert.equal((await say(tools,a,'我终于考过了')).welcome.mode,'glad')
 assert.equal((await say(tools,a,'我想去看海边')).welcome.factIds[0],'scenery:1')
 assert.equal((await say(tools,a,'想看小屋')).welcome.factIds.length,0)
 assert.equal((await say(tools,a,'我做了个古怪的梦')).welcome.mode,'listen')
 init()
 assert.equal((await say(tools,a,'继续昨天')).welcome.usedChoice,false)
 assert.equal(count(),0)
 assert.equal((await readdir(path.join(dir,'.whale-town-visit','visits'))).length,2)
 assert.equal(new Set([first,quiet,back,away,tired,noClaim].map(it=>it.welcome.message)).size,6)
})

test('Beijing rollover, old ECS snapshot and future clocks do not turn into current facts', async t=>{
 const {set}=await mock(t)
 const midnight=Date.parse('2026-12-17T00:00:00+08:00')
 const pre=fresh()
 assert.equal(dayPackFreshness(pre,midnight-1),'current-day')
 assert.equal(dayPackFreshness(pre,midnight),'stale')
 const late={...pre,validUntil:'2026-12-18T00:00:00+08:00'}
 assert.equal(dayPackFreshness(late,midnight),'stale')
 assert.equal(dayPackFreshness(late,stamp-1),'stale')
 assert.equal(dayPackFreshness({...pre,date:'2026-12-15'},stamp),'stale')
 assert.match(createTourOptions(late,{now:midnight}).markdown,/回看/)
 assert.equal(createTour(late,{routeId:'quiet-day',now:midnight}).experience.freshness,'stale')
 set(midnight+8000)
 let age=20
 globalThis.fetch=async()=>Response.json({revision:9,serverTime:Date.now(),snapshotAgeSeconds:age,
    town:{weather:{label:'晴朗'}},leaderboard:[{name:'NEVER_SEND_THIS'}]})
 const snapshot=await readPublicDayPack(DEFAULT_PUBLIC_STATE_URL)
 assert.equal(snapshot.date,'2026-12-16')
 assert.equal(dayPackFreshness(snapshot),'stale')
 assert(!JSON.stringify(snapshot).includes('NEVER_SEND_THIS'))
 age=2
 assert.equal(dayPackFreshness(await readPublicDayPack(DEFAULT_PUBLIC_STATE_URL)),'current-day')
 set(stamp)
 age=45
 assert.equal(dayPackFreshness(await readPublicDayPack(DEFAULT_PUBLIC_STATE_URL)),'stale')
 age=-5
 await assert.rejects(readPublicDayPack(DEFAULT_PUBLIC_STATE_URL))
})

test('a known newer verified document beats a stale response; aborted reads never use a fallback',async t=>{
 const {dir,tools,init}=await mock(t)
 let next=fresh()
 const src='https://content.example/latest.json'
 globalThis.fetch=async (url)=>new Response(JSON.stringify(String(url)===src?latestPointer(next,JSON.stringify(next)):next))
 await readDayPackWithCache(src,{cacheDir:dir})
 next=fresh(stamp-120000)
 const cached=await readDayPackWithCache(src,{cacheDir:dir})
 assert.equal(cached.cacheUsed,true)
 assert.equal(cached.pack.generatedAt,fresh().generatedAt)
 const controller=new AbortController()
 init({packUrl:src,contentCacheDir:dir})
 controller.abort()
 await assert.rejects(say(tools,{signal:controller.signal},'我想去看海边'),{name:'AbortError'})
 const mirror={signal:controller.signal,cacheDir:dir}
 await assert.rejects(readDayPackWithCache(src,mirror),{name:'AbortError'})
 await assert.rejects(readDayPackWithCache(DEFAULT_PACK_URL,mirror),{name:'AbortError'})
})

test('an index cannot redirect to a sibling repo or mix two release versions',async t=>{
 const {dir}=await mock(t)
 const body=JSON.stringify(fresh())
 const oldBody=JSON.stringify(fresh(stamp-90_000))
 const pointer=latestPointer(fresh(),body)
 const api='https://api.github.com/repos/OldManWalk/dsh-whale-town-content'
 const ref='8'.repeat(40)
 const responses=new Map([[api+'/commits/main',JSON.stringify({sha:ref})],[DEFAULT_PACK_URL,JSON.stringify(pointer)],
  [DEFAULT_PACK_URL.replace('latest','today'),oldBody],
  [DEFAULT_PACK_URL.replace('/main/','/'+ref+'/'),JSON.stringify({...pointer,path:'/another/repo/today.json'})]])
 const seen=[]
 globalThis.fetch=async url=>{
   seen.push(String(url))
   return new Response(responses.get(String(url)),{status:responses.has(String(url))?200:404})
 }
 await assert.rejects(readDayPackWithCache(DEFAULT_PACK_URL,{cacheDir:dir}),/文件路径/)
 assert.equal(seen.length,4)
 responses.set(DEFAULT_PACK_URL.replace('/main/','/'+ref+'/'),JSON.stringify(pointer))
 responses.set(DEFAULT_PACK_URL.replace('/main/','/'+ref+'/').replace('latest','today'),body)
 const page=await readDayPackWithCache(DEFAULT_PACK_URL,{cacheDir:dir})
 assert.equal(page.publication.ref,ref)
 await assert.rejects(readCgManifest(DEFAULT_CG_MANIFEST_URL,{publication:page.publication}))
 assert.equal(seen.at(-1),DEFAULT_CG_MANIFEST_URL.replace('/main/','/'+ref+'/'))
})

test('image ETags stay with their author and a different host cannot borrow an old cache',async t=>{
 const {dir}=await mock(t)
 const meta={schemaVersion:'whale-travel-cg-manifest.v1',generatedAt:fresh().generatedAt,worldRevision:2,scenes:[{
  id:'safe-scene',url:'https://a.example/day.png',sha256:'a'.repeat(64),mime:'image/png',width:480,height:270,
  location:'海边',neutral:true,season:'any',period:'any',sky:'any',ownerFoot:[.5,.8],npcFoot:[.7,.8],storyIds:[],foregroundSafeRect:[.12,.4,.84,.92]}]}
 const attempts=[]
 globalThis.fetch=async(input,init)=>{
   attempts.push(new Headers(init.headers).get('if-none-match'))
   if (attempts.length===1) return Response.json(meta,{headers:{etag:'"test1"'}})
   return new Response(null,{status:304})
 }
 await readCgManifest('https://a.example/cg-manifest.json',{cacheDir:dir})
 await readCgManifest('https://a.example/cg-manifest.json',{cacheDir:dir})
 await assert.rejects(readCgManifest('https://b.example/cg-manifest.json',{cacheDir:dir}))
 assert.deepEqual(attempts,[null,'"test1"',null])
})
test('existing turns get at most one optional invitation, even at saturation or midnight',async t=>{
 const {set}=await mock(t)
 let fire,offers=0
 registerVisitInvitations({on:(_,fn)=>{fire=id=>fn({id},{type:'turn/start'})},
    agents:{get:()=>({inject:async()=>{offers++}})}},{visitProbability:1})
 for(let i=0;i<600;i++){fire('visitor-'+i);fire('visitor-'+i)}
 await new Promise(resolve=>setImmediate(resolve))
 fire('visitor-0')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(offers,512)
 set(stamp+86400000)
 fire('visitor-0')
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(offers,513)
})

test('the invitation switch takes effect again without injecting an already disabled turn', async t=>{
  await mock(t)
  let begin,offers=0
  const cfg={ambient:false,visitProbability:1}
  apply({on:(_,fn)=>{begin=id=>fn({id},{type:'turn/start'})},
    agents:{get:()=>({inject:async()=>{offers++}})},tools:{register:()=>{}}},cfg)
  begin('first')
  cfg.ambient=true
  begin('first')
  cfg.ambient=false
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(offers,0)
  cfg.ambient=true
  begin('first')
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(offers,1)
})

test('rest and personal questions need no connection, cached facts, instructions, or stored visitor text',async t=>{
 const {tools,init,count,dir}=await mock(t)
 init({packUrl:'https://example.invalid/missing.json'})
 const a=session('sea-air')
 const greet=async (text,expected)=>{
   const result=await say(tools,a,text)
   assert.equal(result.welcome.mode,expected)
   assert.deepEqual(result.welcome.factIds,[])
   const spoken=tools.whale_travel_today.output.render({visitorWords:text},result)[0].text
   assert.equal(spoken,result.welcome.message)
   assert.doesNotMatch(spoken,/上次|今天有|报名成功|已经|积分到账|http|打卡|看直播|扫码|讲讲小镇/)
   assert.equal(count(),0)
   return result.welcome.message
 }
 const q1=await greet('别说话啦，想静静','quiet')
 const q2=await greet('陪我坐一会儿','quiet')
 assert.notEqual(q1,q2)
 assert.match(await greet('我的积分加上了吗','confirmation'),/积分|核对/)
 assert.match(await greet('我报名成功了吗','confirmation'),/报名|核对/)
 assert.match(await greet('今天加班到现在，好委屈','sad'),/听|委屈|难过/)
 assert.equal((await readdir(dir)).length,1)
 const abort=AbortSignal.abort()
 await assert.rejects(say(tools,{...a,signal:abort},'静静'),{name:'AbortError'})
})

test('do not congratulate a wish, an uncertain result, or a negation',async t=>{
 const {tools}=await mock(t)
 for(const words of ['我今天不太开心','一点也不高兴','没考过，有点难过','要是这次能考过就好了','你今天开心吗','我还没做好呢','如果我通过了呢']){
   const w=(await say(tools,session(words),words)).welcome
   assert.notEqual(w.mode,'glad',words)
   assert.doesNotMatch(w.message,/也跟着开心|替你高兴|考过啦|真好呀/)
 }
 const passed=await say(tools,session('passed'),'今天终于考过了！')
 assert.equal(passed.welcome.mode,'glad')
 assert.match(passed.welcome.message,/考过|通过|这一关/)
})

test('follow the subject being asked about, avoid changing the subject of a returning visitor',async t=>{
 const {tools}=await mock(t)
 const a=session('gulls')
 const ask=async words=>(await say(tools,a,words)).welcome
 const tired=await ask('刚下班，好累，想听听舞台那边的事')
 assert.equal(tired.mode,'tired')
 assert.match(tired.message,/下班|辛苦/)
 assert.deepEqual(tired.factIds,['project:1'])
 const next=await ask('不想聊上次的舞台了，想去海边')
 assert.equal(next.mode,'new')
 assert.match(next.message,/海边|长椅/)
 assert.doesNotMatch(next.message,/舞台|串灯/)
 assert.deepEqual(next.factIds,['scenery:1'])
 const relax=await ask('我不累，我想听小镇的事')
 assert.notEqual(relax.mode,'tired')
 const speak=await ask('我不想安静，想听海边的事')
 assert.equal(speak.mode,'look')
 assert.match(speak.message,/海边|长椅/)
 const home=await ask('第一次来，海边有长椅吗')
 assert.match(home.message,/海边|长椅/)
 await tools.whale_travel_tour.execute({characterName:'雪团',routeId:'garden-stage'},a)
 const ret=await ask('还记得我选过哪条路吗')
 assert.equal(ret.usedChoice,true)
 assert.match(ret.message,/选了花圃/)
 assert.doesNotMatch(ret.message,/舞台|长椅|去过|上岛/)
 const fresh=await ask('换个话题吧')
 assert.equal(fresh.usedChoice,false)
 assert.equal(fresh.factIds.length,0)
})

test('a planned project is not a current task and negative scenery is not a sighting',async t=>{
 const {tools,packUrl}=await mock(t)
 const no=fresh()
 no.facts[0].text='晚风舞台计划安装串灯，目前还没开始。'
 no.facts[1].text='今天花圃里没有雏菊。'
 await writeFile(packUrl,JSON.stringify(no))
 for(const words of ['舞台怎么样了','想看花圃']){
   const {welcome}=await say(tools,session('late-snow'),words)
   assert.equal(welcome.factIds.length,0)
   assert.doesNotMatch(welcome.message,/正在装|有雏菊/)
 }
})

test('a documented coastal light answers the request without guessing whether it is lit',async t=>{
 const {tools,packUrl}=await mock(t)
 const pack=fresh()
 pack.facts[1].text='海边公开景观显示「海色小航灯」。'
 await writeFile(packUrl,JSON.stringify(pack))
 const a=session('evening')
 const ask=async words=>(await say(tools,a,words)).welcome
 const first=await ask('第一次来，刚下班，想去海边坐坐')
 assert.match(first.message,/下班.*海色小航灯/)
 assert.deepEqual(first.factIds,['scenery:1'])
 const arrive=(await say(tools,session('fresh-coast'),'我是第一次来，想去海边看看')).welcome
 assert.equal(arrive.mode,'first')
 assert.match(arrive.message,/欢迎|初次见面/)
 assert.deepEqual(arrive.factIds,['scenery:1'])
 for(const text of ['我不是第一次来啦','我第一次来吗？']){
   const again=(await say(tools,session('return-coast'),text)).welcome
   assert.notEqual(again.mode,'first')
   assert.doesNotMatch(again.message,/头一回|初次见面/)
 }
 const light=await ask('海色小航灯亮了吗？')
 assert.match(light.message,/海色小航灯.*没说|海色小航灯.*不清楚/)
 assert.doesNotMatch(light.message,/亮着|已经亮|还没亮|点亮了/)
 assert.deepEqual(light.factIds,['scenery:1'])
 const bench=await ask('今天海边有长椅吗？')
 assert.deepEqual(bench.factIds,[])
 assert.doesNotMatch(bench.message,/有.*椅|航灯/)
 const sea=await ask('能说说海边吗？')
 assert.deepEqual(sea.factIds,['scenery:1'])
 assert.match(sea.message,/海色小航灯/)
 const quiet=await ask('我只想在海边安静待着')
 assert.equal(quiet.mode,'quiet')
 assert.doesNotMatch(quiet.message,/灯|手记|海边/)
 assert.deepEqual(quiet.factIds,[])
})

test('follow the place the visitor wants now, in either order, without replaying an old choice',async t=>{
 const {tools,packUrl,count}=await mock(t)
 const pack=fresh()
 pack.facts[1].text='海边公开景观显示「海色小航灯」。'
 await writeFile(packUrl,JSON.stringify(pack))
 const a=session('new-topic')
 await tools.whale_travel_tour.execute({characterName:'虚构旅人',routeId:'garden-stage'},a)
 for (const text of ['换个话题，海边有什么？','不去舞台了，想看海边','不聊上次的舞台了，想去海边。',
    '不想聊舞台，聊聊海边吧','别提舞台了想听听海边','想去海边，不看舞台','别说上次的花圃了，说说海边']){
   const w=(await say(tools,a,text)).welcome
   assert.equal(w.usedChoice,false,text)
   assert.deepEqual(w.factIds,['scenery:1'],text)
   assert.match(w.message,/海色小航灯/,text)
   assert.doesNotMatch(w.message,/舞台|串灯|花圃|上次|上回|到访|上岛/,text)
 }
 const back=(await say(tools,a,'不聊海边了，舞台怎么样了？')).welcome
 assert.deepEqual(back.factIds,['project:1'])
 assert.match(back.message,/串灯/)
 for(const text of ['不想去舞台','别聊海边了','换个话题吧']){
   const x=(await say(tools,a,text)).welcome
   assert.deepEqual(x.factIds,[],text)
   assert.doesNotMatch(x.message,/舞台|海边|串灯|航灯/)
 }
 assert.equal(count(),0)
})

test('specific coast features never substitute for one another or come from a stale entry',async t=>{
 const {tools,packUrl,set}=await mock(t)
 const a=session('conditions')
 const bench=await say(tools,a,'我想听听海色小航灯的事')
 assert.deepEqual(bench.welcome.factIds,[])
 assert.doesNotMatch(bench.welcome.message,/长椅/)
 for (const text of ['海边计划增设「海色小航灯」。','海边公开景观并未显示「海色小航灯」。',
   '海边公开景观显示「海色小航灯」。今天没开放。','手记原文里提到海色小航灯。']){
   const near=fresh()
   near.facts[1].text=text
   await writeFile(packUrl,JSON.stringify(near))
   const w=(await say(tools,a,'想去海边看看')).welcome
   assert.deepEqual(w.factIds,[],text)
   assert.doesNotMatch(w.message,/海色小航灯/)
 }
 const yes=fresh()
 yes.facts[1].text='海边公开景观显示「海色小航灯」。'
 await writeFile(packUrl,JSON.stringify(yes))
 set(stamp+5*60000)
 const old=(await say(tools,a,'想去海边看看')).welcome
 assert.deepEqual(old.factIds,[])
 assert.doesNotMatch(old.message,/海色小航灯/)
})

test('read DSH parsed preferences, including zero and false values',async t=>{
 const {tools,init}=await mock(t)
 const conf=Config({characterId:'V108',ferryEnabled:true,ambient:false,
   includeQRCodes:true,visitProbability:0,cardStyle:'postmark'})
 assert.equal(conf.ferryEnabled.get(),true)
 assert.equal(conf.characterId.get(),'V108')
 init(conf)
 assert.equal(tools.whale_travel_ferry.options.when(),true)
 const exec=session('local-pack')
 const tour=await tools.whale_travel_tour.execute({routeId:'garden-stage'},exec)
 assert.equal(tour.experience.character.id,'V108')
 const prefs=Config({})
 init(prefs)
 assert.equal(tools.whale_travel_ferry.options.when(),false)
 assert.equal((await tools.whale_travel_ferry.execute({action:'status'},exec)).status,'off')
})

test('live preferences are read again on confirmation and again at each invitation',async t=>{
 const {tools,init,count,dir}=await mock(t)
 let enabled=false, ambient=false, rate=1, sent=0, begin
 const state={ferryEnabled:{get:()=>enabled},ambient:{get:()=>ambient},visitProbability:{get:()=>rate}}
 init(state)
 assert.equal(tools.whale_travel_ferry.options.when(),false)
 enabled=true
 assert.equal(tools.whale_travel_ferry.options.when(),true)
 enabled=false
 assert.equal((await tools.whale_travel_ferry.execute({action:'status'},session('q'))).status,'off')
 assert.equal(count(),0)
 apply({on:(_,fn)=>{begin=id=>fn({id},{type:'turn/start'})},get:k=>k==='profileContext'?{dir}:null,
   agents:{get:()=>({inject:async()=>{sent++}})},tools:{register:()=>{}}},state)
 const tick=()=>new Promise(resolve=>setImmediate(resolve))
 begin('coast')
 await tick()
 assert.equal(sent,0)
 ambient=true
 rate=0
 begin('coast')
 await tick()
 assert.equal(sent,0)
 rate=1
 begin('coast')
 ambient=false
 await tick()
 assert.equal(sent,0)
 ambient=true
 begin('coast')
 await tick()
 assert.equal(sent,1)
 begin('coast')
 await tick()
 assert.equal(sent,1)
})

test('slow official headers leave time for a version-pinned response and do not race writes',async t=>{
 const {published}=await import('../src/publication.js')
 const raw=globalThis.fetch
 const head='7'.repeat(40)
 const calls=[]
 let cancelled=0
 const dir=await mkdtemp(path.join(os.tmpdir(),'public-header-'))
 t.after(async()=>{globalThis.fetch=raw;await rm(dir,{force:true,recursive:true})})
 globalThis.fetch=async (target,init)=>{
  calls.push(String(target))
  assert.equal(init.redirect,'error')
  assert.equal(new Headers(init.headers).get('authorization'),null)
  if(String(target)===DEFAULT_PACK_URL) {
   return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>{
    cancelled++
    reject(init.signal.reason)
   },{once:true}))
  }
  if(String(target).endsWith('/commits/main'))return Response.json({sha:head})
  assert.equal(new URL(target).search,'?ref='+head)
  return Response.json({pinned:head})
 }
 const info={dir}
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),4300)
 try {
  const one=await published(DEFAULT_PACK_URL,{redirect:'error',signal:controller.signal},info)
  assert.equal((await one.json()).pinned,head)
  assert.equal(info.ref,head)
  assert.equal(cancelled,1)
  assert.ok(!controller.signal.aborted)
  const two=await published(DEFAULT_CG_MANIFEST_URL,{redirect:'error',signal:controller.signal},info)
  assert.equal((await two.json()).pinned,head)
  assert.equal(calls.length,4)
  assert.equal(calls.filter(url=>url.includes('raw.githubusercontent.com')).length,1)
 } finally {clearTimeout(timer)}
})

test('cancelling during first contact never starts a second request',async t=>{
 const {published}=await import('../src/publication.js')
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 let hosts=[]
 const c=new AbortController()
 globalThis.fetch=async (source,{signal})=>{
  hosts.push(new URL(source).hostname)
  const pending=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
  c.abort()
  return pending
 }
 await assert.rejects(published(DEFAULT_PACK_URL,{signal:c.signal,redirect:'error'}),{name:'AbortError'})
 assert.deepEqual(hosts,['raw.githubusercontent.com'])
})

test('a recovered official route avoids repeated slow probes only in this cache and this Beijing day',async t=>{
 const {published}=await import('../src/publication.js')
 const raw=globalThis.fetch, realNow=Date.now
 const dir=await mkdtemp(path.join(os.tmpdir(),'warm-route-'))
 t.after(async()=>{globalThis.fetch=raw;Date.now=realNow;await rm(dir,{force:true,recursive:true})})
 let time=Date.parse('2026-12-16T23:59:56+08:00')
 const head='5'.repeat(40)
 const calls=[]
 Date.now=()=>time
 globalThis.fetch=async (target,init)=>{
  const url=new URL(target)
  calls.push(url.hostname)
  assert.equal(new Headers(init?.headers).get('authorization'),null)
  if(url.hostname==='raw.githubusercontent.com')throw Object.assign(new Error('miss'),{cause:{code:'ECONNREFUSED'}})
  if(url.hostname==='custom.invalid')return Response.json({custom:true})
  assert.equal(url.hostname,'api.github.com')
  if(url.pathname.endsWith('/commits/main'))return Response.json({sha:head})
  assert.equal(url.search,'?ref='+head)
  return Response.json({pinned:head})
 }
 const read=async (key=dir)=>{
  const response=await published(DEFAULT_PACK_URL,{redirect:'error'},{dir:key})
  assert.equal((await response.json()).pinned,head)
 }
 const probes=()=>calls.filter(x=>x==='raw.githubusercontent.com').length
 await read()
 const cold=calls.length
 await read()
 assert.equal(calls.length,cold)
 assert.equal(probes(),1)
 assert.equal((await (await published('https://custom.invalid/view.json',{redirect:'error'},{dir})).json()).custom,true)
 assert.equal(probes(),1)
 time+=5000
 await read()
 assert.equal(probes(),2)
 time+=30000
 await read()
 assert.equal(probes(),3)
 await read(path.join(dir,'other'))
 assert.equal(probes(),4)
})

test('no preset routes: DSH recommendation and the rendered card follow the same stop', async t=>{
 const {tools,init,dir,packUrl,count}=await mock(t)
 const fixture=fresh()
 fixture.routes=[]
 fixture.scenes=[]
 await writeFile(packUrl,JSON.stringify(fixture))
 init({includeQRCodes:false,identityStorePath:path.join(dir,'identity.json'),postcardDir:path.join(dir,'cards'),
   contentCacheDir:path.join(dir,'cache'),customCharacterPath:path.join(dir,'none.png')})
 const seen=new Set()
 for (const [routeId,location,gift] of [
   ['garden-stage','花圃','花圃叶签'],['woods-farm','林口','松针书签'],['quiet-day','海边','海风小贝壳'],
 ]) {
   const viewer=session('fixture-'+routeId)
   const args={routeId,characterName:'纸上旅人'}
   const {experience:v}=await tools.whale_travel_tour.execute(args,viewer)
   assert.equal(v.route.id,'quiet-day')
   assert.equal(v.stops[0].location,location)
   assert.equal(v.keepsake.name,gift)
   assert.equal(v.sceneRecommendation?.location,location)
   const selected=v.sceneRecommendation.sceneId
   assert.ok(v.stops[0].sceneCandidates.some(c=>c.id===selected && c.matchesEnvironment))
   seen.add(selected)
   const card=await tools.whale_travel_postcard.execute(args,viewer)
   assert.equal(card.sceneId,selected)
   assert.equal(card.recommendation?.sceneId,selected)
   assert.equal(card.npcId,'none')
   if (chineseGlyphsVisible()) {
     assert.ok(card.markdown.includes(card.pngUrl))
   } else {
     assert.ok(card.markdown.includes(card.url))
     assert.ok(!card.markdown.includes(card.pngUrl))
     assert.ok(card.notices.some(n=>n.includes('中文字体')))
   }
   const svg=await readFile(card.svgPath,'utf8')
   assert.equal(card.keepsakeName,gift)
   assert.ok(!svg.includes(gift),gift)
   assert.equal(svg.match(/<text\b/g).length,1)
   assert.ok(svg.includes(card.caption))
   assert.deepEqual([...(await readFile(card.pngPath)).subarray(0,4)],[137,80,78,71])
 }
 assert.equal(seen.size,3)
 const custom=await tools.whale_travel_postcard.execute({routeId:'garden-stage',sceneId:'shore-walk-quiet',
   storyText:'在海边翻开一本书。',keepsakeName:'半页诗'},session('other-stop'))
 assert.equal(custom.sceneId,'shore-walk-quiet')
 assert.equal(custom.story,'在海边翻开一本书。')
 assert.equal(custom.keepsakeName,'半页诗')
 assert.ok(!(await readFile(custom.svgPath,'utf8')).includes('半页诗'))
 assert.equal(count(),0)
})

test('do not recommend sharing a PNG if the renderer lacks Chinese glyphs', () => {
  assert.equal(chineseGlyphsVisible({loadSystemFonts:false}), false)
})

test('custom pixel art stays sharp in the exported postcard PNG',async t=>{
  const outDir=await mkdtemp(path.join(os.tmpdir(),'travel-pixel-'))
  t.after(()=>rm(outDir,{recursive:true,force:true}))
  const sprite=new PNG({width:24,height:26})
  const ink=0xff00faff
  // Six one-pixel stripes of each colour leave no flat interior after smoothing.
  for(let y=7;y<19;y++)for(let x=6;x<18;x++)
    sprite.data.writeUInt32BE(x%2?ink:0x00ffe5ff,4*(y*24+x))
  const [character]=await read('../content/characters.json')
  const tour=createTour(example,{character,location:'花圃',routeId:'garden-stage'})
  const card=await createPostcard(example,tour,{
    sceneId:'garden',characterScale:6,characterFoot:[0.5,0.75],outDir,
    customCharacterData:'data:image/png;base64,'+PNG.sync.write(sprite).toString('base64'),
  })
  const {data}=PNG.sync.read(await readFile(card.pngPath))
  let exact=0
  for(let i=0;i<data.length;i+=4)if(data.readUInt32BE(i)===ink)exact++
  assert.ok(exact>=6*12*6*6,'Expected all six stripes in the original colour, without interpolation')
})

const atYearEnd=Date.parse('2026-12-29T14:05:03+08:00')
const bulletinFixture=()=>({...fresh(atYearEnd),facts:[
  {kind:'weather',id:'weather:current',sourceId:'toy:weather',text:'当前天气晴。'},
  {kind:'event',id:'event:status',sourceId:'toy:event',text:'《临时任务》正在进行。'},
  {kind:'project',id:'project:breeze_stage',sourceId:'toy:project:breeze_stage',
    text:'小麦的晚风舞台仍在建设，当前工序为安装串灯，第2阶段，本阶段 48.76%，总进度 50.97%。'},
  {kind:'project',id:'completion:1',sourceId:'toy:completion:1',text:'最近登记的完工建筑为林间小屋。'},
  {kind:'update',id:'mainline:current',sourceId:'toy:city-story',text:'当前公开主线阶段为「旧章节」。'},
]})

test('today and both tour modes share a short visitor bulletin after digest verification',async t=>{
  const {tools,init,set,dir}=await mock(t)
  set(atYearEnd)
  const raw=bulletinFixture()
  const bytes=JSON.stringify(raw)
  const pointer=latestPointer(raw,bytes)
  const responses=new Map([[DEFAULT_PACK_URL,JSON.stringify(pointer)],[new URL('today.json',DEFAULT_PACK_URL).href,bytes]])
  globalThis.fetch=async url=>new Response(responses.get(String(url))||'',{status:responses.has(String(url))?200:404})
  init({packUrl:DEFAULT_PACK_URL,contentCacheDir:dir})
  const who=session('test-a')
  const ask=async words=>(await say(tools,who,words)).welcome
  const today=await say(tools,who,'')
  const letter=tools.whale_travel_today.output.render({},today)[0].text
  const choices=await tools.whale_travel_tour.execute({},who)
  const visit=await tools.whale_travel_tour.execute({routeId:'garden-stage'},who)
  assert.match(letter,/搭建小麦的晚风舞台.*安装串灯。[\s\S]*筹备跨年倒计时。/u)
  assert.deepEqual(today.facts,visit.experience.townFacts)
  for(const result of [today,choices,visit])assert.doesNotMatch(JSON.stringify(result),/临时任务|旧章节|总进度|%|完工建筑|回放/u)
  for (const text of ['现在的主线是什么？','在建设什么？','今天在搭建什么？']) {
    const w=await ask(text)
    assert.match(w.message,/搭建小麦的晚风舞台.*安装串灯/u)
    assert.deepEqual(w.factIds,['project:breeze_stage'])
  }
  assert.equal((await ask('今天有什么活动？')).message,'小镇正在筹备跨年倒计时。')
  assert.match((await ask('跨年几点开始？')).message,/还没有具体安排/u)
  assert.equal((await ask('今日新鲜事')).factIds.length,2)
  assert.deepEqual((await ask('明天跨年吗？')).factIds,[])
  assert.deepEqual(JSON.parse(await readFile(path.join(dir,'day-pack.json'))).pack,raw)
  set(Date.parse(raw.validUntil))
  assert.doesNotMatch(JSON.stringify(await say(tools,who,'')),/筹备跨年|临时任务/u)
})

test('year-end preparation is dated and subordinate to an actual schedule or a correction',()=>{
  const outline=(pack,now=atYearEnd,official=true)=>visitorPack(pack,{now,official})
  const pack=bulletinFixture()
  const copy=structuredClone(pack)
  const view=outline(pack)
  assert.deepEqual(pack,copy)
  assert.deepEqual(outline(view),view)
  assert.doesNotMatch(townLetter(outline(pack,atYearEnd,false)),/跨年/)
  for(const [day,show] of [['2026-12-28',false],['2026-12-29',true],['2026-12-31',true],['2027-01-01',false]]){
    const now=Date.parse(day+'T23:59:59.999+08:00')
    const raw={...fresh(now),facts:pack.facts}
    assert.equal(townLetter(outline(raw,now)).includes('筹备跨年'),show)
    assert.equal(townLetter(outline(raw,now+1),true).includes('筹备跨年'),false)
  }
  const moved={kind:'event',id:'calendar:year-end-20261229',sourceId:'calendar:show',text:'跨年倒计时延期。'}
  const postponed=outline({...pack,facts:[...pack.facts,moved]})
  assert.match(townLetter(postponed),/延期/)
  assert.doesNotMatch(townLetter(postponed),/筹备/)
  assert.doesNotMatch(townLetter(outline({...pack,facts:[{...pack.facts[1],text:'跨年倒计时取消。'}]})),/筹备/)
  const final=outline({...pack,facts:[{...pack.facts[2],text:'小麦的晚风舞台已完工。'}]})
  assert.doesNotMatch(townLetter(final),/搭建|安装串灯/)
})

test('the public-state fallback follows the current work step and omits one-off tasks',()=>{
  const base=bulletinFixture()
  const view=visitorPack({...base,facts:[
    {kind:'project',id:'project:12',sourceId:'breeze_stage',text:'小麦的晚风舞台正在“调整灯光”，第 3 阶段完成 10%。'},
    {kind:'event',id:'event:12',sourceId:'event:12',text:'临时任务。'},
  ]},{now:atYearEnd,official:true})
  assert.match(townLetter(view),/调整灯光/)
  assert.doesNotMatch(JSON.stringify(view),/临时任务|安装串灯|10%/)
  const quiet=visitorPack({...base,facts:[base.facts[1]]},{now:atYearEnd})
  assert.doesNotMatch(createTourOptions(quiet,{now:atYearEnd}).markdown,/临时任务|跨年/)
})
