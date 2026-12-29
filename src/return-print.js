// The host agent chooses a public illustration after the round trip. Only
// the Content catalogue and (on demand) its exact PNG may cross this boundary.
import {createHash,createHmac,timingSafeEqual} from 'node:crypto'
import {readFile,lstat} from 'node:fs/promises'
import path from 'node:path'
import {DEFAULT_CG_MANIFEST_URL} from './public-sources.js'
import {readCgManifest} from './cg-library.js'
import {published,readBounded} from './publication.js'
import {postcardLink} from './visit-gifts.js'

const zones={pier:'旧港码头',flowerbed:'花圃',farm:'田地',cat_spot:'喂猫点',ruins:'海边废墟',
  forest:'林口',beach:'沙滩',plaza:'广场',coast:'海边'}
const places=new Set([...Object.values(zones),'钓鱼台','晚风舞台','工地小路','图书馆','米妮农场','旧港','猫咪角','小镇'])
const seasons={spring:'春',summer:'夏',autumn:'秋',winter:'冬',any:'四季'}
const periods={any:'全天',morning:'早晨',dawn:'清晨',noon:'正午',day:'白天',afternoon:'午后',
  late_day:'傍晚',dusk:'黄昏',blue_hour:'蓝调时刻',night:'夜晚'}
const skies={any:'不限',clear:'晴',sunny:'晴',partly_cloudy:'少云',cloudy:'多云',overcast:'阴',light_rain:'小雨',
  drizzle:'细雨',rain:'雨',storm:'暴雨',snow:'雪',fog:'雾',wind:'风',after_rain:'雨后'}
const festivals={new_year:'元旦',new_year_eve:'跨年夜',spring_festival:'春节',lantern:'元宵',
  qingming:'清明',dragon_boat:'端午',qixi:'七夕',mid_autumn:'中秋',national_day:'国庆',
  winter_solstice:'冬至',christmas:'圣诞节',christmas_eve:'平安夜'}
const illustrations={
  'farm-path-quiet':'田间小路','forest-track-quiet':'林间小路','garden-path-quiet':'花圃小径',
  'shore-walk-quiet':'海岸步道','stage-west-dusk-rain':'舞台暮雨','stage-west-quiet':'舞台西侧',
  'stage-west-winter-night':'冬夜舞台','worksite-path-quiet':'工地小路',
  'bay-winter-blue':'暮色海湾','east-shore-low-tide':'潮汐湿沙','farm-cabbage-frost':'结霜的菜叶',
  'farm-radish-thaw':'化霜的萝卜田','farm-sign-snow':'雪中木牌','forest-hoarfrost':'雾凇',
  'garden-snow-borders':'花圃积雪','garden-thaw-sunset':'融雪夕照','library-quiet-snow':'雪中书馆',
  'library-winter-drizzle':'冬雨书馆','pier-windy-overcast':'临风栈桥','pier-winter-sun':'暖阳木桥',
  'plaza-clear-night':'广场夜色','plaza-snow-lamps':'雪中灯火','swing-winter-sun':'秋千冬阳',
  'timber-snow-sun':'雪后木场','timber-track-rainbreak':'雨歇林道','woodland-snowbank':'林间雪堤',
  'bay-morning-fog':'雾中海湾','fountain-stone-drizzle':'雨中喷泉','garden-winter-drizzle':'冬雨花圃',
  'woodpile-drizzle':'细雨柴堆','beach-clear':'浅滩金光','forest-cloud':'红叶林道','forest-noon':'艳阳枫林',
  'forest-winter-overcast':'冬林远山',garden:'喷泉与长椅','garden-rain':'雨润花畦','pier-clear':'霞光栈桥',
  'shore-wind':'海风木栈道','tomato-ripening':'番茄田','woods-winter-night':'月下林间小路'}
const tripKey=/^[0-9]{8}-[0-9]{4}$/
const table=(map,key)=>typeof key==='string'&&Object.hasOwn(map,key)?map[key]:null
const digest=b=>createHash('sha256').update(b).digest('hex')
const urlOf=h=>new URL('assets/'+h+'.png',DEFAULT_CG_MANIFEST_URL).href
const catalogFile=new URL('../content/postcard-gallery.json',import.meta.url)
const clock=t=>new Date((t+28800)*1000).toISOString().slice(11,16)
const identity=(session,trip,body)=>createHmac('sha256',session).update('return/1\n'+trip+'\n'+body).digest()

function travel(trip,start,end,journey){
  const date=trip.slice(0,4)+'-'+trip.slice(4,6)+'-'+trip.slice(6,8)
  const calendarSeason=['冬','春','夏','秋'][Math.floor((+trip.slice(4,6)%12)/3)]
  const calendarFestival=({'0101':'元旦','1231':'跨年夜','1001':'国庆节','1224':'平安夜','1225':'圣诞节'})[trip.slice(4,8)]||null
  const stops=[]
  for(const s of Array.isArray(journey)?journey.slice(0,9).sort((a,b)=>(a?.at??0)-(b?.at??0)):[]){
    if(!table(zones,s?.zone)||!Number.isSafeInteger(s.at)||s.at<start||s.at>=end||
      stops.some(k=>k.place===zones[s.zone]))continue
    const place={place:zones[s.zone],time:clock(s.at)}
    if(Number.isSafeInteger(s.observedAt)&&s.observedAt>=start&&s.at>=s.observedAt&&s.at-s.observedAt<900){
      if(table(skies,s.weather))place.weather=skies[s.weather]
      if(Number.isFinite(s.temperatureC)&&s.temperatureC>=-90&&s.temperatureC<=65)place.temperatureC=s.temperatureC
      if(table(seasons,s.season)&&s.season!=='any')place.season=seasons[s.season]
      if(table(festivals,s.festival))place.festival=festivals[s.festival]
    }
    stops.push(place)
  }
  return {date,timezone:'Asia/Shanghai',start:clock(start),end:clock(end),calendarSeason,calendarFestival,stops}
}

async function gallery(dir,online,signal){
  const fallback=JSON.parse(await readFile(catalogFile,'utf8'))
  if(!online)return fallback
  try {
    const timeout=AbortSignal.timeout(2300)
    const {manifest}=await readCgManifest(DEFAULT_CG_MANIFEST_URL,{cacheDir:dir,
      signal:signal?AbortSignal.any([signal,timeout]):timeout})
    const all=[...manifest.scenes,...(manifest.conditionedScenes||[])]
    const checked=all.filter(s=>s.license==='L1 project original'&&s.width===480&&s.height===270&&
      s.url===urlOf(s.sha256)&&/^[a-z0-9-]{1,112}$/.test(s.id)&&
      table(seasons,s.season)&&table(periods,s.period)&&table(skies,s.sky))
    if(checked.length && checked.length<=256)
      return checked.map(({id,sha256,location,season,period,sky,requiredFacts,neutral})=>
        ({id,sha256,location,season,period,sky,requiredFacts,neutral}))
  } catch {signal?.throwIfAborted()}
  return fallback
}

function describe(s){
  const name=table(illustrations,s.id.replace(/^postcard-winter-cg-/,''))||(s.neutral?'小径近景':'风景')
  return [s.id,places.has(s.location)?s.location:'小镇',name,table(seasons,s.season),table(periods,s.period),table(skies,s.sky)].join(' · ')
}

// The local signed choice list is not part of the ticket, not sent to the
// harbour, and contains neither audience data nor a copy of the receipt.
export async function postcardOffer({trip,start,end,journey,dir,save,secret,online,signal,sessionValid=()=>true}){
  if(!tripKey.test(trip)||!sessionValid())throw Error('closed')
  const scenes=await gallery(dir,online,signal)
  signal?.throwIfAborted()
  if(!sessionValid())throw Error('closed')
  const body=JSON.stringify(scenes.map(s=>[s.id,s.sha256]))
  await save(path.join(dir,trip+'.choices.json'),JSON.stringify({body,proof:identity(secret,trip,body).toString('hex')}))
  return {trip,travel:travel(trip,start,end,journey),gallery:scenes.map(describe),
    next:'由你挑一张最贴近旅程的画，结合实际到访、时段、气温、季节和节日。未知留空，画中景物不作见闻。用 postcard 传原班次、scene_id 和你写的短笺，直接送给主人。'}
}

async function selection(dir,secret,trip,id){
  if(!tripKey.test(trip)||typeof id!=='string'||!/^[a-z0-9-]{1,112}$/.test(id))throw Error('bad_input')
  const file=path.join(dir,trip+'.choices.json')
  const info=await lstat(file)
  if(!info.isFile()||info.nlink!==1||info.size>65536||(process.platform!=='win32'&&(info.mode&0o077)))throw Error('bad_input')
  const {body,proof}=JSON.parse(await readFile(file,'utf8'))
  if(typeof body!=='string'||!/^[a-f0-9]{64}$/.test(proof)||
     !timingSafeEqual(Buffer.from(proof,'hex'),identity(secret,trip,body)))throw Error('bad_input')
  const sha=JSON.parse(body).find(row=>row[0]===id)?.[1]
  if(!/^[a-f0-9]{64}$/.test(sha))throw Error('bad_input')
  return {id,sha256:sha,url:urlOf(sha)}
}

async function pixels(cg,dir,signal,online){
  const {scenes}=JSON.parse(await readFile(new URL('../content/share-scenes.json',import.meta.url),'utf8'))
  const item=scenes.find(s=>s.pngSha256===cg.sha256&&/^[a-z0-9-]+\.[a-f0-9]{10}\.png$/.test(s.pngFile))
  const local=item?new URL('../assets/scenes/'+item.pngFile,import.meta.url):null
  const valid=b=>b?.length>32&&b.length<=1048576&&digest(b)===cg.sha256&&
    b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.readUInt32BE(16)===480&&b.readUInt32BE(20)===270
  const info=local&&await lstat(local).catch(()=>null)
  const bytes=info?.isFile()&&info.size<=1048576?await readFile(local).catch(()=>null):null
  if(valid(bytes))return bytes
  if(!online)return local?false:undefined
  const deadline=AbortSignal.timeout(7200)
  const response=await published(cg.url,{headers:{accept:'image/png'},credentials:'omit',
    redirect:'error',referrerPolicy:'no-referrer',signal:signal?AbortSignal.any([signal,deadline]):deadline},{dir})
  if(response.status!==200||response.redirected){
    // An asset which has been removed, redirected or refused is not a postcard.
    await response.body?.cancel().catch(()=>{})
    return false
  }
  const fetched=await readBounded(response,1048576).catch(()=>null)
  return valid(fetched)?fetched:false
}

async function stationery(bytes,trip,style,caption,qr){
  const [{Resvg},{xml,publicCodes},{renderPostcardLayout}]=await Promise.all([
    import('@resvg/resvg-js'),import('./postcard-public.js'),import('./postcard-layouts.js')])
  const hour=+trip.slice(9,11),minute=+trip.slice(11)
  const letters=['从旧港寄来一点海风。','把这一刻折好，捎给你。','这张小小的风景，送给你。','船靠岸的时候，我想起了你。','旧港的风，刚好装得下一封信。']
  const paper=['midnight','scenic','postmark'].includes(style)?style:hour>=18||hour<7?'midnight':'postmark'
  const svg=renderPostcardLayout(paper,{
    place:'旧港',line:xml(caption||letters[(hour*60+minute)%letters.length],24),stationery:'harbour',sceneFocus:'xMidYMid',
    ...await publicCodes(qr===true),background:'data:image/png;base64,'+bytes.toString('base64')})
  const page=new Resvg(svg,{font:{loadSystemFonts:false}})
  if(!page.toString().includes('data:image/png'))throw Error('empty card')
  return Buffer.from(page.render().asPng())
}

export async function returnCard({trip,sceneId,dir,secret,save,exportPicture,style,caption,qr,signal,online,sessionValid=()=>true}){
  const check=()=>{signal?.throwIfAborted();if(!sessionValid())throw Error('private session closed')}
  check()
  const cg=await selection(dir,secret,trip,sceneId)
  check()
  const bytes=await pixels(cg,dir,signal,online).catch(()=>null)
  check()
  if(bytes===false)return {status:'unavailable',code:'invalid_cg',message:'这张画未通过校验，保留原信，请从同一套图库另选一张。'}
  const result={status:'postcard',cg}
  if(bytes){
    const decorated=await stationery(bytes,trip,style,caption,qr).catch(()=>null)
    const image=decorated||bytes
    check()
    const postcard=path.join(dir,trip+'-'+cg.sha256.slice(0,12)+'.png')
    try {
      await save(postcard,image)
      result.postcard=postcard
      result.decorated=!!decorated
    } catch {check()}
    check()
    if(exportPicture){
      try {result.attachment=await exportPicture(image,trip,true)}
      catch {result.attachmentNotice='未能复制到附件目录。'}
    }
  }
  check()
  result.markdown=[caption,postcardLink(result)].filter(Boolean).join('\n\n')
  if(!result.postcard&&!result.attachment)result.delivery='public_cg_link'
  return result
}
