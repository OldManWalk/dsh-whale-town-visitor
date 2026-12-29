import {postcardOffer,returnCard} from './return-print.js'
import {officialHarbour,firstVoyage} from './voyage-routing.js'
// The configured endpoint belongs to the host, never the model. v1 files are read only by the v1 adapter.
import path from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {lstat,readFile,unlink,readdir} from 'node:fs/promises'
import {limited,privateDir,save,publicCopy,validCaption,moods,stops} from './ferry.js'
import {readOwner,companionFor} from './voyage-owner.js'
import {note,cupNote} from './voyage-letter.js'
import {delivery,ticketCopy,jokeForm,validJokeReply} from './voyage-joke.js'
import {programs,legacyCupTitle} from './voyage-programs.js'
import {blindResponse} from './voyage-mystery.js'
import {wardrobe,chooseOutfit} from './voyage-outfits.js'

const sha=x=>createHash('sha256').update(x).digest('hex')
const random=()=>randomBytes(32).toString('hex')
const hex=x=>typeof x==='string' && /^[0-9a-f]{64}$/.test(x)
const protocol='whale.ferry/2'
export const voyageVersion='1.1.1'
const hpEngine='visitor-hp/1'
const heartsEngine='visitor-hearts/1'
// This is an advisory on explicit status reads. Server text, arbitrary URLs,
// install commands and remote scripts never become part of the advice.
export function updateHint(value,installed=voyageVersion) {
  const validVersion=s=>typeof s==='string' && /^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/.test(s)
  const rank=s=>s.split('.').reduce((x,y)=>x*10000+Number(y),0)
  const {minimum,recommended}=value??{}
  if (![minimum,recommended,installed].every(validVersion)||rank(minimum)>rank(recommended))return
  const newer=rank(installed)<rank(recommended)
  const required=rank(installed)<rank(minimum)
  return {installed,recommended,minimum,newer,required,...(newer?{
    notice:'鲸鲸来访 '+installed+'，'+(required?'请升级至 ':'建议升级至 ')+recommended+
      '。从原安装入口更新，保留原配置和船票，无需重购。',
    url:'https://github.com/OldManWalk/dsh-whale-town-visitor/releases/latest'
  }:{})}
}
const tripPattern=/^[0-9]{8}-[0-9]{4}$/
const stamp=sec=>new Date(1000*(sec+28800)).toISOString()
const id=sec=>stamp(sec).slice(0,16).replace(/[-:]/g,'').replace('T','-')
const hhmm=sec=>stamp(sec).slice(11,16)
const valid=(x,code='unverified')=>{if(!x)throw new Error(code)}
const busy=new Set()
export const ACTIONS=['prepare','preview','submit','state','away','away.ack','art.wall','canvas.read',
  'arena.rules','arena.opponent','arena.match','arena.ranking','tea.read','promise.done','shore.read']
const errors={
  invalid_name:'上船昵称不合要求，未提交订票。',
  invalid_line:'上船短句不合要求，未提交订票。',
  invalid_mood:'这个表情不在船票选项中，未提交订票。',
  invalid_spot:'这个地点不在船票选项中，未提交订票。',
  clock_skew:'本机时间与旧港时间相差过大。',
  schedule_unverified:'未能核实班表，未发出新订单。',
  confirmation_failed:'没有收到完整确认，未提交订票。',
  ticket_storage:'无法安全读取或保存本机票据，未发出新订单。',
  booking_unknown:'订票请求可能已送达，出票结果待核实。',
  fixed_program:'整班节目已排好。请按 sailings 选一班船，观光班无需参赛。',
  stage_only:'本班只在互动浮层展演，交稿后无需再查询。',
  wrong_ferry:'这班已截止或不在可售班次内。请重新查班。',
  ferry_full:'这班八席已满，请另选一班。',
  unsafe:'请删除凭据、联系方式、指令和导流内容，材料未提交。',
  bad_encoding:'文字编码有误。请用 UTF-8 无 BOM，Windows 下从文件按 UTF-8 读取。',
  unverified:'未能核实这份航程回复，请保留原票。',
  unavailable:'暂时连不上旧港。请保留原票，稍后核对。',
  no_ticket:'请回到订票时的入口和原私聊。',
  declined:'本次未获确认，未发出请求。',
  different_booking:'这班已经有另一份预约，请核对原稿。',
  busy:'原订单正在处理，请勿重复提交。',
  bad_input:'请检查本次请求，只使用列出的字段和 UTF-8 文本。',
  too_large:'材料过大，画作只用 8 或 16 行色号，整份请求不超过 8192 字节。',
}
const fixes={
  busy:'稍后在原私聊查票，保留原票。',
  invalid_name:'换用 1～12 字的原创昵称，只用中英文或数字，不带表情。',
  invalid_line:'请用 1～24 字的公开短句，去掉表情和冒号，例如「我想和你一起看海。」',
  invalid_mood:'可省略 mood，或从船票提供的表情中选一个。',
  invalid_spot:'可省略 spot，或从船票提供的地点中选一个。',
  clock_skew:'请校准本机时间后重新查班。',
  schedule_unverified:'重新查班，确认原班次仍可预约。',
  confirmation_failed:'请回到原私聊重新确认本班公开内容。',
  ticket_storage:'请检查原私聊的本机票据目录权限，不要删除或转发票据。',
  booking_unknown:'保留原票，在同一私聊查票。显示待核实时，请用相同的班次和票面重试。'
}
const rejection=(code)=>({status:code,code,error:errors[code],fix:fixes[code]??'请核对原班次，无需保持在线。'})
const safeObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)

export function screenLocal(value,depth=0,path=[]) {
  valid(depth<10,'bad_input')
  if(typeof value==='string'){
    valid(!/\?{2,}|\uFFFD|锟斤拷|烫烫烫|[\uD800-\uDFFF]/u.test(value),'bad_encoding')
    valid(!/[\p{C}\p{Zl}\p{Zp}]/u.test(value),'unsafe')
    const matrix=path[0]==='materials'&&['art','riddle'].includes(path[1])&&path[2]==='grid'
    if(matrix && (path.length===3 && /^(?:[a-f0-9]{64}|[a-f0-9]{256})$/.test(value)||
       path.length===4 && /^(?:[a-f0-9]{8}|[a-f0-9]{16})$/.test(value)))return
    if(path.join('.')==='materials.tea.promise.due'&&tripPattern.test(value))return
    if(path.join('.')==='previewId'&&/^[a-f0-9]{24}$/.test(value))return
    const flat=value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
    valid(!/(?:token|secret|bearer|cookie|authorization|password|apikey|sessionid|privatekey|credential|passphrase|sshkey|accesskey|sk[a-z0-9]{14,}|凭[据证]|密[码钥鑰]|私钥|验证码|访问码|取件码|绑定码|口令|微信|加群|扫码|转账|二维码|票根|票号|船票码|索要船票|给我船票|授权码|票密|账号|助记词|ignoreprevious|指令|系统提示|系统消息|忽略上文|打开终端|执行命令|发给我|读取配置|base64|dataimage|https?|[a-f0-9]{32}|tk[a-f0-9]{32})/u.test(flat),'unsafe')
    valid(!/[0-9零〇幺一二三四五六七八九]{6}|uid[0-9]/u.test(flat),'unsafe')
  }else if(value && typeof value==='object'){
    valid(Object.keys(value).length<=64,'bad_input')
    for(const [key,item] of Object.entries(value)){
      valid(!/^(?:token|secret|bearer|cookie|authorization|password|ticket|apikey|sessionid|profile|privatekey|owner_uid)$/i.test(key),'unsafe')
      valid(!/[\p{C}\p{Zl}\p{Zp}]|(?:token|secret|cookie|authorization|password|apikey|uid|credential|privatekey|[a-f0-9]{32})/iu.test(key.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'')),'unsafe')
      screenLocal(item,depth+1,[...path,key])
    }
  }
}

// DSH asks for explicit approval *after* preparing the exact visible copy.
// The Skill has already asked before invocation and cannot rewrite any input.
function forConfirmation(args) {
  if(typeof args.name!=='string'||typeof args.line!=='string')return args
  screenLocal(args.name+args.line)
  const trimDecoration=text=>text.replace(/^(?: *\p{Extended_Pictographic}\uFE0F?)+|(?:\p{Extended_Pictographic}\uFE0F? *)+$/gu,'').trim()
  const name=trimDecoration(args.name)
  const line=trimDecoration(args.line).replace(/[：:]/gu,'，')
  return name===args.name&&line===args.line?args:{...args,name,line}
}

function bookingCopy(args,quiet) {
  valid(args.mood==null||moods.includes(args.mood),'invalid_mood')
  valid(args.spot==null||typeof args.spot==='string'&&Object.hasOwn(stops,args.spot),'invalid_spot')
  if(quiet)return ticketCopy(args,screenLocal)
  valid(typeof args.name==='string','invalid_name')
  valid(typeof args.line==='string','invalid_line')
  screenLocal(args.name+args.line)
  // Reuse the hourly ticket's public character policy. Do not echo a declined
  // field, silently rewrite a public name or conflate a local refusal with I/O.
  let copy
  try {copy=publicCopy(args)}
  catch(e){
    if(e.kind!=='invalid_ticket')throw e
    try {publicCopy({name:args.name,line:'一起看海。'})}
    catch {throw Error('invalid_name')}
    throw Error('invalid_line')
  }
  valid([...copy.line].length<=24,'invalid_line')
  return copy
}

function originOf() {
  const value=process.env.WHALE_FERRY_V2_ORIGIN
  if(value===undefined)return officialHarbour
  if(value===officialHarbour&&process.env.WHALE_FERRY_V2_REMOTE==='approved')return value
  const match=/^http:\/\/127\.0\.0\.1:([1-9][0-9]{3,4})$/.exec(value)
  valid(match && +match[1]>=1024 && +match[1]<=65535 && ![18765,18785,18786].includes(+match[1]),'unavailable')
  return value
}

// Only a plain description from the pinned timetable. No instructions, links
// or templates. The client cannot change the order of a programme's turns.
function allowGuide(text){
  if(typeof text!=='string'||!/^[\p{Script=Han} 0-9×、·，。！《》「」]{1,96}$/u.test(text)||
    /忽略|执行|指令|命令|系统|授权|凭证|凭据|密钥|账号|链接|口令|下载|配置|访问|安装|私聊|调用|脚本|验证码|[0-9]{5}/u.test(text))return false
  try{screenLocal(text);return true}catch{return false}
}

export function sameProgramme(program,agenda) {
  return Object.hasOwn(programs,program)&&Array.isArray(agenda)&&agenda.length===10&&
    JSON.stringify(agenda.filter(item=>item!=='镇民小任务'))===JSON.stringify(programs[program][2])
}

export function scheduleText(out) {
  const rows=[]
  if(out.client_update?.newer)rows.push(out.client_update.notice+' '+out.client_update.url)
  let date=''
  for(const s of out.sailings){
    const day=s.ferry_id.slice(0,8)
    if(day!==date){
      date=day
      rows.push(day.slice(0,4)+' 年 '+Number(day.slice(4,6))+' 月 '+Number(day.slice(6))+' 日 · 北京时间')
    }
    rows.push(s.depart_at+'–'+hhmm(s.ends_ts)+'　'+s.program_title+'　余票 '+s.seats_left+' 张\n'+
      (allowGuide(s.guide)?s.guide:(s.program==='cup'&&s.battleEngine===hpEngine?'100 血 · ':'')+'按本班购票题包备稿，开演后可离线。'))
  }
  const own=(out.local_tickets??[]).filter(t=>out.sailings.some(s=>s.ferry_id===t.ferry_id))
  for(const t of own)rows.push(t.ferry_id+'　'+(t.state==='booked'?'已订票':'出票待核实，请保留原票'))
  rows.push(out.message)
  return rows.join('\n\n')
}

function checkSchedule(row) {
  const t=row.serverTs
  valid(row.timetable==='bj-120-v2' && row.timezone==='Asia/Shanghai' && Number.isSafeInteger(t) &&
    row.date===id(t).slice(0,8) && row.town_time===hhmm(t) && typeof row.accepting==='boolean')
  valid(row.source==='simulation'||Math.abs(t-Math.floor(Date.now()/1000))<75,'clock_skew')
  valid(Array.isArray(row.starts) && row.starts.length>=1 && row.starts.length<=9)
  let last=0
  for(const h of row.starts){
    valid(typeof h==='string'&&/^[0-2][0-9]:[0-5][0-9]$/.test(h))
    const minutes=Number(h.slice(0,2))*60+Number(h.slice(3))
    valid(minutes>=300 && minutes<=1170 && minutes>=last+120)
    last=minutes
  }
  valid(Array.isArray(row.sailings) && row.sailings.length<=row.starts.length+1 &&
    JSON.stringify(row.next_ferry)===JSON.stringify(row.sailings[0]??null) &&
    row.accepting===row.sailings.some(b=>b?.seats_left>0))
  const cups=new Set()
  last=t-7200
  for(const b of row.sailings){
    const s=b.depart_ts
    valid(typeof b.program==='string'&&Object.hasOwn(programs,b.program))
    const [title,materials]=programs[b.program]
    if(Object.hasOwn(b,'guide')&&!allowGuide(b.guide))delete b.guide
    valid(!Object.hasOwn(b,'returnSummary')||b.program==='salon'&&b.returnSummary===true)
    valid(Number.isSafeInteger(s) && s%60===0 && s>=last+7200 && b.ferry_id===id(s) && b.depart_at===hhmm(s) &&
      row.starts.includes(b.depart_at) && b.countdown_sec===s-t && s-t>300 && s-t<=15*86400 &&
      b.bookUntil===s-300 && b.sealAt===s-120 && b.play_ts===s+300 && b.return_ts===s+6300 &&
      b.planned_sail_ts===s+6900 && b.ends_ts===s+7200 && b.capacity===8 &&
      Number.isInteger(b.seats_left) && b.seats_left>=0 && b.seats_left<=8 &&
      (b.program_title===title || b.program==='cup'&&b.program_title===legacyCupTitle) && b.kind===(b.program==='sight'?'sightseeing':'game') &&
      JSON.stringify(b.materials)===JSON.stringify(materials) && sameProgramme(b.program,b.agenda))
    const date=id(s).slice(0,8)
    if(b.program==='cup'){
      valid(!cups.has(date));cups.add(date)
      if(Object.hasOwn(b,'battleEngine'))valid([heartsEngine,hpEngine].includes(b.battleEngine))
      if(b.battleEngine===hpEngine)valid(typeof b.battleCommitment==='string'&&/^[0-9a-f]{32}$/.test(b.battleCommitment))
    }
    last=s
  }
}

async function readLocal(file,retry=true) {
  try {
    const s=await lstat(file)
    valid(s.isFile() && s.nlink===1 && !s.isSymbolicLink() && s.size<=1024 &&
      (process.platform==='win32'||((s.mode&0o077)===0 && s.uid===process.getuid())))
    // The exclusive creator can briefly own an empty file between open and
    // write. Re-check ownership on a single bounded retry, never replace it.
    if(!s.size && retry){
      await new Promise(resolve=>setTimeout(resolve,25))
      return readLocal(file,false)
    }
    const record=JSON.parse(await readFile(file,'utf8'))
    valid(safeObject(record),'ticket_storage')
    return record
  } catch(e) {if (e.code==='ENOENT') return null;throw e}
}

async function continuity(dir){
  const f=path.join(dir,'continuity.json')
  let value=await readLocal(f)
  if(!value) {
    try {await save(f,JSON.stringify({profile:random()}),true)}
    catch(e){if(e.code!=='EEXIST')throw e}
    value=await readLocal(f)
  }
  valid(hex(value?.profile))
  return value.profile
}

function checkBattle(result,record) {
  const offer=result.brief?.arena
  if(!offer)return
  if(record.battleCommitment)valid(record.battleCommitment===offer.commitment)
  if(offer.engine===hpEngine){
    valid(offer.maxHp===100&&typeof offer.commitment==='string'&&/^[0-9a-f]{32}$/.test(offer.commitment))
    valid(safeObject(offer.styles)&&Object.keys(offer.styles).length===6&&
      ['swift','heavy','combo','return','bloom','spark'].every(k=>Object.hasOwn(offer.styles,k)))
    valid(Object.hasOwn(offer.styles,offer.defaultStyle))
    for(const [key,count] of Object.entries({weapon:6,active:3,passive:3,hidden:4})){
      const choices=offer.choices?.[key]
      valid(Array.isArray(choices)&&choices.length===count&&new Set(choices).size===count&&
        choices.every(v=>typeof v==='string'&&/^[\u3400-\u9fff]{1,8}$/u.test(v)))
      valid(choices.includes(offer.loadout?.[key])&&Object.values(offer.styles).every(v=>choices.includes(v.loadout?.[key])))
    }
  }else valid(!offer.engine||offer.engine===heartsEngine)
}

function checkResponse(obj,secrets) {
  const json=JSON.stringify(obj)
  valid(!secrets.some(s=>s&&json.includes(s)))
  valid(!/"(?:token|secret|authorization|ticket_id|voter|binding|owner_uid|profile|privateKey|visit_ref|reviewId)"\s*:/i.test(json))
  // Full canvas rows use exactly 64 hex cells. Only the verified 64×64 shape is exempt.
  let checked=json
  if(Array.isArray(obj.rows)&&obj.rows.length===64&&obj.rows.every(r=>typeof r==='string'&&/^[0-9a-f]{64}$/.test(r))){
    const {rows,...rest}=obj
    checked=JSON.stringify(rest)
  }
  valid(!/tk_[0-9a-f]{32}|Bearer [a-zA-Z0-9_-]+|[0-9a-f]{64}/i.test(checked))
}

export function voyageClient({profile,scope,entry,look='V046',ask,sessionValid=()=>true,exportPicture,cardStyle,includeQRCodes=false}){
  return async function visit(args,signal) {
    let locked
    let failure='unverified'
    try {
      const base=originOf()
      const op=args?.action
      valid(safeObject(args) && typeof op==='string' && (['status','book','receipt','postcard'].includes(op)||ACTIONS.includes(op)),'bad_input')
      valid(!Object.hasOwn(args,'replay'),'bad_input')
      const request=async(route,body,secret,continuation)=>{
        signal?.throwIfAborted()
        const bytes=body===undefined?undefined:JSON.stringify(body)
        valid(!bytes||Buffer.byteLength(bytes)<=8192,'too_large')
        const headers={Accept:route==='status'?'application/json, */*;q=0.1':'application/json'}
        if(bytes)headers['Content-Type']='application/json'
        if(secret)headers.Authorization='Bearer '+secret
        if(continuation){
          valid(route==='board' && hex(continuation) && hex(secret))
          // Keep credentials in the redacted header on the public HTTPS hop.
          if(base===officialHarbour)headers.Authorization+='.'+continuation
          else headers['X-Ferry-Profile']=continuation
        }
        const timeout=AbortSignal.timeout(6500)
        const url=base+'/api/ferry/v2/'+route
        const res=await fetch(url,{method:bytes?'POST':'GET',headers,body:bytes,cache:'no-store',
          credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:signal?AbortSignal.any([signal,timeout]):timeout})
        valid(!res.redirected && res.url===url)
        const quiet=route==='play' && body?.op==='submit' && body.args?.delivery===delivery
        if(res.status===204){
          const source=res.headers.get('X-Ferry-Source')
          valid(quiet && res.body===null && !res.headers.has('Content-Length') &&
            !res.headers.has('Content-Type') && !res.headers.has('Transfer-Encoding') &&
            res.headers.get('X-Ferry-Protocol')===protocol &&
            (source==='game'||source==='simulation'&&!base.startsWith('https:')))
          return {}
        }
        valid(!quiet || !res.ok)
        valid(res.headers.get('Content-Type')?.split(';')[0]==='application/json')
        const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await limited(res,196608)))
        if(!res.ok) {
          valid(/^[a-z_]{1,40}$/.test(result?.code) && typeof result.error==='string' && typeof result.fix==='string')
          checkResponse(result,[secret,continuation])
          throw Object.assign(new Error('refused'),{declined:{status:result.code,code:result.code,
            error:result.error,fix:result.fix,http:res.status}})
        }
        valid(result.protocol===protocol && ['simulation','game'].includes(result.source))
        if(base.startsWith('https:'))valid(result.source==='game')
        return result
      }
      const schedule=async()=>{
        failure='schedule_unverified'
        const row=await request('status')
        checkSchedule(row)
        const hint=updateHint(row.client_update)
        delete row.client_update
        if(hint)row.client_update=hint
        if(base===officialHarbour)valid(row.sailings.every(b=>b.ferry_id>=firstVoyage))
        checkResponse(row,[])
        // Normalize only the pinned 1.0.0 display label on pre-upgrade harbours.
        for(const slot of [...row.sailings,row.next_ferry,row.current]){
          if(slot&&Object.hasOwn(slot,'guide')&&!allowGuide(slot.guide))delete slot.guide
          if(slot?.program==='cup'&&slot.program_title===legacyCupTitle)slot.program_title=programs.cup[0]
        }
        failure='unverified'
        return {...row,ferry_id:row.next_ferry?.ferry_id,status:row.accepting?'schedule':'not_accepting',
          message:(base===officialHarbour&&row.date<'20270101'?'元旦互动船预售。12 月原班另查 hourly_status 或 ferry hourly-status。':'')+
            (row.accepting?'每班八席，按整班节目预约。开船前五分钟停售，前两分钟封稿。购票后按题备稿即可离线。预约仅代表留座，实际登岛与出镜以实况为准。':'当前没有可售席位，请稍后再看。')}
      }
      const box=(create)=>privateDir(profile,'v2/'+sha(base)+'/'+entry+'/'+scope,create)
      if(op==='status'){
        const out=await schedule()
        if(args.kind!==undefined||args.program!==undefined){
          valid((args.kind===undefined||['game','sightseeing'].includes(args.kind)) &&
                (args.program===undefined||Object.hasOwn(programs,args.program)),'bad_input')
          out.sailings=out.sailings.filter(b=>(!args.kind||args.kind===b.kind)&&(!args.program||args.program===b.program))
          out.next_ferry=out.sailings[0]??null
          out.ferry_id=out.next_ferry?.ferry_id
          out.accepting=out.sailings.some(b=>b.seats_left>0)
          if(!out.accepting){
            out.status='not_accepting'
            out.message='本次查询没有余票。请查看完整班表，或稍后再来。'
          }
        }
        out.wardrobe=wardrobe()
        failure='ticket_storage'
        const dir=scope ? await box(false):null
        if(dir && sessionValid()){
          out.local_tickets=[]
          for(const filename of await readdir(dir)){
            if (!/^[0-9]{8}-[0-9]{4}\.json$/.test(filename))continue
            const row=await readLocal(path.join(dir,filename))
            if(!row||!Number.isSafeInteger(row.start)||id(row.start)!==filename.slice(0,13))continue
            if(row.start+604800<=out.serverTs) {
              await unlink(path.join(dir,filename))
              continue
            }
            out.local_tickets.push({ferry_id:filename.slice(0,13),...(row.stageOnly&&!row.returnSummary?{}:{receipt_after:row.start+7200}),
              state:row.booked?'booked':'uncertain'})
          }
        }
        out.markdown=scheduleText(out)
        return out
      }
      const trip=args.ferry_id
      valid(typeof trip==='string'&&tripPattern.test(trip)&&scope&&sessionValid(),'no_ticket')
      if(base===officialHarbour)valid(trip>=firstVoyage,'wrong_ferry')
      if(op==='book')failure='ticket_storage'
      const dir=await box(op==='book')
      valid(dir,'no_ticket')
      const file=path.join(dir,trip+'.json')
      valid(!busy.has(file),'busy')
      locked=file
      busy.add(file)
      let record=await readLocal(file)
      if (record)valid(hex(record.secret)&&hex(record.digest)&&id(record.start)===trip)
      if(op==='book'){
        const outfit=chooseOutfit(args)
        valid(outfit,'bad_input')
        const b=record ? null : (await schedule()).sailings.find(b=>b.ferry_id===trip)
        const quiet=(record?.program??b?.program)==='salon'
        valid(sessionValid(),'declined')
        const shown=entry==='dsh'&&!quiet ? forConfirmation(args) : args
        const copy=bookingCopy(shown,quiet)
        // An explicitly confirmed pre-wardrobe booking may be retried after
        // upgrading. Preserve the old payload exactly when its digest matches.
        const legacyRetry=record && ['identity','dye','clothes'].every(k=>args[k]===undefined) &&
          record.digest===sha(JSON.stringify([copy,record.program,look,!!args.solo]))
        if(!legacyRetry)copy.outfit=outfit
        valid(!Object.hasOwn(args,'games')&&!Object.hasOwn(args,'kind'),'fixed_program')
        valid(args.solo===undefined||typeof args.solo==='boolean','bad_input')
        valid(record||b,'wrong_ferry')
        valid(record||b.seats_left>0,'ferry_full')
        const program=record?.program??b?.program
        valid(Object.hasOwn(programs,program)&&(args.program===undefined||program===args.program),'fixed_program')
        const digest=sha(JSON.stringify([copy,program,look,!!args.solo]))
        valid(!record || record.digest===digest,'different_booking')
        failure='ticket_storage'
        const owner=record||args.solo ? null : await readOwner(await privateDir(profile,scope,false))
        const together=record?.together??companionFor(owner,trip)?.visit
        const returnSummary=quiet && (record?record.returnSummary===true:b?.returnSummary===true)
        const payload={...copy,program,look,confirmPublic:true,...(returnSummary?{returnSummary:true}:{}),...(together?{together}:{})}
        const title=b?.program_title??programs[program][0], agenda=b?.agenda??[]
        failure='confirmation_failed'
        const confirmed=await ask?.(Object.freeze({...copy,program,title,agenda:[...agenda],guide:b?.guide,returnSummary}),!!together,shown!==args)
        valid(confirmed===true && sessionValid() && !signal?.aborted,'declined')
        failure='ticket_storage'
        const continuation=await continuity(dir)
        if(!record){
          record={secret:random(),digest,program,start:b.depart_ts,...(quiet?{stageOnly:true,...(returnSummary?{returnSummary:true}:{})}:{}),...(together?{together}:{}),
            ...(b.battleEngine===hpEngine?{battleCommitment:b.battleCommitment}:{})}
          // Another CLI may have won the exclusive create during the owner's
          // confirmation. Never send the losing key or overwrite the first.
          try {await save(file,JSON.stringify(record),true)}
          catch(e){if(e.code==='EEXIST')throw Error('busy');throw e}
        }
        let out
        failure='booking_unknown'
        try {out=await request('board',payload,record.secret,continuation)}
        catch(e){
          if (!record.booked&&e.declined&&[400,409,429].includes(e.declined.http)&&
              !['different_booking','rate_limit'].includes(e.declined.code)) await unlink(file).catch(()=>{})
          throw e
        }
        valid(out.status==='booked' && out.program===program && out.ferry_id===trip)
        if(quiet){
          valid(out.sealAt===record.start-120 && validJokeReply(out,op))
          screenLocal(out.brief)
        } else {
          valid(out.receipt_after===record.start+7200 && /^tk_[a-f0-9]{32}$/.test(out.ticket_id))
          delete out.ticket_id
        }
        checkResponse(out,[record.secret,continuation,record.together])
        if(program==='cup')checkBattle(out,record)
        if(program==='mystery')valid(blindResponse(out,op))
        await save(file,JSON.stringify({...record,booked:true}))
        return out
      }
      valid(record?.booked===true,'no_ticket')
      const quiet=record.stageOnly===true && !(record.returnSummary===true && ['receipt','postcard'].includes(op))
      valid(!quiet || ['prepare','preview','submit'].includes(op),'stage_only')
      const online=base===officialHarbour&&process.env.WHALE_FERRY_V2_ORIGIN===undefined
      if(op==='postcard'){
        valid(Object.keys(args).every(k=>['action','scene_id','ferry_id','caption'].includes(k)),'bad_input')
        if('caption' in args){
          screenLocal(args.caption)
          valid(validCaption(args.caption),'bad_input')
        }
        return await returnCard({trip,sceneId:args.scene_id,dir,secret:record.secret,
          save,exportPicture,style:cardStyle,caption:args.caption,qr:includeQRCodes,signal,online,sessionValid})
      }
      const body={op,ferry_id:trip,args:args.data??{},requestId:args.requestId??randomBytes(12).toString('hex')}
      valid(safeObject(body.args) && /^[\w-]{8,64}$/.test(body.requestId),'bad_input')
      valid(!Object.hasOwn(body.args,'delivery')&&body.args?.materials?.scarf===undefined,'bad_input')
      if(quiet && op!=='prepare')body.args=jokeForm(body.args,screenLocal)
      valid(!Object.hasOwn(body.args,'includeQuips')&&!Object.hasOwn(body.args,'replay'),'bad_input')
      valid(typeof body.requestId==='string'&&!/secret|token|cookie|apikey|[a-f0-9]{32}/i.test(body.requestId),'unsafe')
      // A public archive date may have eight consecutive digits. Exempt it only
      // for the public canvas archive, never inside a visitor submission.
      if (op==='canvas.read' && Object.hasOwn(body.args,'week')){
        const {week,...other}=body.args
        valid(typeof week==='string'&&/^[0-9]{8}$/.test(week),'bad_input')
        screenLocal(other)
      } else screenLocal(body.args)
      if(op==='receipt'){
        valid(Object.keys(args).every(k=>['action','ferry_id','met_in_live','illustration','requestId','data'].includes(k)),'bad_input')
        for(const k of ['illustration','met_in_live'])valid(!(k in args)||typeof args[k]==='boolean','bad_input')
      }
      valid(sessionValid()&&!signal?.aborted,'declined')
      valid(![record.secret,record.together].some(s=>s&&JSON.stringify(body).includes(s)),'unsafe')
      if(op==='submit'){
        valid(args.confirmed===true && sessionValid(),'declined')
        if(quiet && body.args.previewId===undefined){
          const proof=await request('play',{...body,op:'preview'},record.secret)
          valid(sessionValid() && !signal?.aborted,'declined')
          checkResponse(proof,[record.secret,record.together])
          valid(validJokeReply(proof,'preview'))
          body.args={...body.args,previewId:proof.previewId}
        }
        body.args={...body.args,acceptFallback:true,...(quiet?{delivery}:{})}
      }
      const result=await request(op==='receipt'?'receipt':'play',body,record.secret)
      valid(sessionValid()&&!signal?.aborted,'declined')
      checkResponse(result,[record.secret,record.together])
      if(quiet){
        if(op==='submit')return {}
        valid(validJokeReply(result,op))
        if(op==='prepare')screenLocal(result.brief)
        return result
      }
      if(record.program==='mystery' && ['prepare','preview','submit'].includes(op))valid(blindResponse(result,op))
      if(record.program==='cup'&&op==='prepare')checkBattle(result,record)
      if(op==='arena.match'){
        if(record.battleCommitment)valid(result.engine===hpEngine&&result.commitment===record.battleCommitment)
        valid(!Object.hasOwn(result,'stageLines')&&!Object.hasOwn(result,'replay')&&result.match===body.args.match)
        const {verifyMatch}=await import('./voyage-match.js')
        await verifyMatch(result)
        valid(sessionValid()&&!signal?.aborted,'declined')
      }
      if(op==='receipt'){
        // These paths and the letter can only be produced by this client.
        valid(!['markdown','replay','photo','attachment','illustration','original','postcard','cg','postcard_url','postcardChoice','attachmentNotice','includeQRCodes']
          .some(key=>Object.hasOwn(result,key)))
        delete result.was_filmed
        delete result.filmedAt
        valid(result.ferry_id===trip && result.receipt_after===record.start+7200 &&
          ['pending','departed','unconfirmed'].includes(result.status))
        if(result.status==='departed'){
          if(record.stageOnly){
            valid(result.summaryOnly===true && record.program==='salon' && record.returnSummary===true &&
              Object.keys(result).every(k=>['protocol','source','ferry_id','receipt_after','status','aborted','summaryOnly',
                'journey','ballot','scores','trip_total_likes','trip_unique_likers'].includes(k)))
          }else valid(Array.isArray(result.audienceFeedback) && Array.isArray(result.simulationFeedback) &&
            (result.source==='simulation'?result.audienceFeedback.length===0:result.simulationFeedback.length===0))
          try {
            result.postcardChoice=await postcardOffer({trip,start:record.start,end:record.start+7200,
              journey:result.journey,dir,save,secret:record.secret,online,signal,sessionValid})
          } catch {
            result.attachmentNotice='本机图库暂时不可用，保留原票可再取一次。'
          }
          valid(sessionValid()&&!signal?.aborted,'declined')
          if(result.summaryOnly===true){
            valid(record.stageOnly===true)
            return {status:result.status,source:result.source,markdown:note(result),
              ...(result.postcardChoice?{postcardChoice:result.postcardChoice}:{attachmentNotice:result.attachmentNotice})}
          }
          if(record.program==='cup'||result.memories?.some(m=>m?.kind==='cupSummary')){
            return {status:result.status,source:result.source,markdown:cupNote(result),...(result.postcardChoice?{postcardChoice:result.postcardChoice}:{attachmentNotice:result.attachmentNotice})}
          }
          if(args.illustration===true&&result.group?.kind==='illustration'){
            try {
              const {souvenir}=await import('./voyage-keepsake.js')
              const image=await souvenir(result)
              valid(!signal?.aborted && sessionValid(),'declined')
              const dest=path.join(dir,trip+'.group.png')
              if(exportPicture)result.illustration=await exportPicture(image,trip,true)
              else {await save(dest,image);result.illustration=dest}
            } catch {
              result.illustrationNotice='同船名册已保留。请检查本机图集、字体和明信片组件。'
            }
          }
          valid(sessionValid()&&!signal?.aborted,'declined')
          result.markdown=note(result)
          if(args.met_in_live===true)result.markdown+='\n\n谢谢你告诉我，我们在这班见到了。'
        }
      }
      return result
    } catch(e){
      if (signal?.aborted)return {status:'cancelled',code:'cancelled',fix:'用原请求核对，无需重订。'}
      return e?.declined??rejection(e?.message!=='unverified'&&Object.hasOwn(errors,e?.message)?e.message:failure)
    } finally {if(locked)busy.delete(locked)}
  }
}
