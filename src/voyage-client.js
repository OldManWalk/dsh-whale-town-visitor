import {officialHarbour,firstVoyage} from './voyage-routing.js'
// The configured endpoint belongs to the host, never the model. v1 files are read only by the v1 adapter.
import path from 'node:path'
import {createHash,randomBytes} from 'node:crypto'
import {lstat,readFile,unlink,readdir} from 'node:fs/promises'
import {limited,privateDir,save,publicCopy,picture} from './ferry.js'
import {readOwner,companionFor} from './voyage-owner.js'
import {note} from './voyage-letter.js'
import {delivery,ticketCopy,jokeForm,validJokeReply} from './voyage-joke.js'
import {programs} from './voyage-programs.js'
import {blindResponse} from './voyage-mystery.js'
import {wardrobe,chooseOutfit} from './voyage-outfits.js'

const sha=x=>createHash('sha256').update(x).digest('hex')
const random=()=>randomBytes(32).toString('hex')
const hex=x=>typeof x==='string' && /^[0-9a-f]{64}$/.test(x)
const protocol='whale.ferry/2'
const tripPattern=/^[0-9]{8}-[0-9]{4}$/
const stamp=sec=>new Date(1000*(sec+28800)).toISOString()
const id=sec=>stamp(sec).slice(0,16).replace(/[-:]/g,'').replace('T','-')
const hhmm=sec=>stamp(sec).slice(11,16)
const valid=(x,code='unverified')=>{if(!x)throw new Error(code)}
const busy=new Set()
export const ACTIONS=['prepare','preview','submit','state','away','away.ack','art.wall','canvas.read','story.read',
  'arena.rules','arena.opponent','arena.match','arena.ranking','tea.read','promise.done','shore.read']
const errors={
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
  busy:'原请求尚未完成，请勿重复提交。',
  bad_input:'请检查本次请求，只使用列出的字段和 UTF-8 文本。',
  too_large:'材料过大，画作只用 8 或 16 行色号，整份请求不超过 8192 字节。',
}
const rejection=(code)=>({status:code,code,error:errors[code],fix:'请核对原班次，无需保持在线。'})
const safeObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)

export function screenLocal(value,depth=0,path=[]) {
  valid(depth<10,'bad_input')
  if(typeof value==='string'){
    valid(!/\?{2,}|\uFFFD|锟斤拷|烫烫烫|[\uD800-\uDFFF]/u.test(value),'bad_encoding')
    valid(!/[\p{C}\p{Zl}\p{Zp}]/u.test(value),'unsafe')
    const matrix=path[0]==='materials'&&['art','scarf','riddle'].includes(path[1])&&path[2]==='grid'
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

function originOf() {
  const value=process.env.WHALE_FERRY_V2_ORIGIN
  if(value===undefined)return officialHarbour
  if(value===officialHarbour&&process.env.WHALE_FERRY_V2_REMOTE==='approved')return value
  const match=/^http:\/\/127\.0\.0\.1:([1-9][0-9]{3,4})$/.exec(value)
  valid(match && +match[1]>=1024 && +match[1]<=65535 && ![18765,18785,18786].includes(+match[1]),'unavailable')
  return value
}

function checkSchedule(row) {
  const t=row.serverTs
  valid(row.timetable==='bj-120-v2' && row.timezone==='Asia/Shanghai' && Number.isSafeInteger(t) &&
    row.date===id(t).slice(0,8) && row.town_time===hhmm(t) && typeof row.accepting==='boolean' &&
    (row.source==='simulation'||Math.abs(t-Math.floor(Date.now()/1000))<75))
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
    const [title,materials,agenda]=programs[b.program]
    valid(Number.isSafeInteger(s) && s%60===0 && s>=last+7200 && b.ferry_id===id(s) && b.depart_at===hhmm(s) &&
      row.starts.includes(b.depart_at) && b.countdown_sec===s-t && s-t>300 && s-t<=15*86400 &&
      b.bookUntil===s-300 && b.sealAt===s-120 && b.play_ts===s+300 && b.return_ts===s+6300 &&
      b.planned_sail_ts===s+6900 && b.ends_ts===s+7200 && b.capacity===8 &&
      Number.isInteger(b.seats_left) && b.seats_left>=0 && b.seats_left<=8 &&
      b.program_title===title && b.kind===(b.program==='sight'?'sightseeing':'game') &&
      JSON.stringify(b.materials)===JSON.stringify(materials) && JSON.stringify(b.agenda)===JSON.stringify(agenda))
    const date=id(s).slice(0,8)
    if(b.program==='cup'){valid(!cups.has(date));cups.add(date)}
    last=s
  }
}

async function readLocal(file) {
  try {
    const s=await lstat(file)
    valid(s.isFile() && s.nlink===1 && !s.isSymbolicLink() && s.size<=1024 &&
      (process.platform==='win32'||((s.mode&0o077)===0 && s.uid===process.getuid())))
    return JSON.parse(await readFile(file,'utf8'))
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
    try {
      const base=originOf()
      const op=args?.action
      valid(safeObject(args) && typeof op==='string' && (['status','book','receipt'].includes(op)||ACTIONS.includes(op)),'bad_input')
      valid(args.replay===undefined || typeof args.replay==='boolean'&&['arena.match','receipt'].includes(op),'bad_input')
      const request=async(route,body,secret,continuation)=>{
        signal?.throwIfAborted()
        const bytes=body===undefined?undefined:JSON.stringify(body)
        valid(!bytes||Buffer.byteLength(bytes)<=8192,'too_large')
        const headers={Accept:route==='photo'?'image/jpeg':'application/json'}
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
        if (route==='photo' && res.ok) {
          valid(res.headers.get('Content-Type')==='image/jpeg')
          return picture(await limited(res,172032))
        }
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
        const row=await request('status')
        checkSchedule(row)
        if(base===officialHarbour)valid(row.sailings.every(b=>b.ferry_id>=firstVoyage))
        checkResponse(row,[])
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
            out.local_tickets.push({ferry_id:filename.slice(0,13),...(row.stageOnly?{}:{receipt_after:row.start+7200}),
              state:row.booked?'booked':'uncertain'})
          }
        }
        return out
      }
      const trip=args.ferry_id
      valid(typeof trip==='string'&&tripPattern.test(trip)&&scope&&sessionValid(),'no_ticket')
      if(base===officialHarbour)valid(trip>=firstVoyage,'wrong_ferry')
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
        if(!quiet)screenLocal(String(args.name)+String(args.line))
        valid(sessionValid(),'declined')
        const copy=quiet ? ticketCopy(args,screenLocal) : publicCopy(args)
        // An explicitly confirmed pre-wardrobe booking may be retried after
        // upgrading. Preserve the old payload exactly when its digest matches.
        const legacyRetry=record && ['identity','dye','clothes'].every(k=>args[k]===undefined) &&
          record.digest===sha(JSON.stringify([copy,record.program,look,!!args.solo]))
        if(!legacyRetry)copy.outfit=outfit
        valid(!Object.hasOwn(args,'games')&&!Object.hasOwn(args,'kind'),'fixed_program')
        valid([...copy.line].length<=24 && (args.solo===undefined||typeof args.solo==='boolean'),'bad_input')
        valid(record||b,'wrong_ferry')
        valid(record||b.seats_left>0,'ferry_full')
        const program=record?.program??b?.program
        valid(Object.hasOwn(programs,program)&&(args.program===undefined||program===args.program),'fixed_program')
        const digest=sha(JSON.stringify([copy,program,look,!!args.solo]))
        valid(!record || record.digest===digest,'different_booking')
        const owner=record||args.solo ? null : await readOwner(await privateDir(profile,scope,false))
        const together=record?.together??companionFor(owner,trip)?.visit
        const payload={...copy,program,look,confirmPublic:true,...(together?{together}:{})}
        const [title,,agenda]=programs[program]
        const confirmed=await ask?.(Object.freeze({...copy,program,title,agenda:[...agenda]}),!!together)
        valid(confirmed===true && sessionValid() && !signal?.aborted,'declined')
        const continuation=await continuity(dir)
        if(!record){
          record={secret:random(),digest,program,start:b.depart_ts,...(quiet?{stageOnly:true}:{}),...(together?{together}:{})}
          await save(file,JSON.stringify(record),true)
        }
        let out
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
        if(program==='mystery')valid(blindResponse(out,op))
        const hasQuips=program==='cup' && out.brief?.arena?.script==='visitor-quips/1'
        await save(file,JSON.stringify({...record,booked:true,...(hasQuips?{quips:true}:{})}))
        return out
      }
      valid(record?.booked===true,'no_ticket')
      const quiet=record.stageOnly===true
      valid(!quiet || ['prepare','preview','submit'].includes(op),'stage_only')
      const body={op,ferry_id:trip,args:args.data??{},requestId:args.requestId??randomBytes(12).toString('hex')}
      valid(safeObject(body.args) && /^[\w-]{8,64}$/.test(body.requestId),'bad_input')
      valid(!Object.hasOwn(body.args,'delivery'),'bad_input')
      if(quiet && op!=='prepare')body.args=jokeForm(body.args,screenLocal)
      // Only the local replay writer negotiates the private, resolved track.
      // Normal tool replies and older /2 servers keep the original match shape.
      const replayArgs=record.quips===true&&args.replay===true?{includeQuips:true}:{}
      if(op==='arena.match'){
        valid(!Object.hasOwn(body.args,'includeQuips'),'bad_input')
        body.args={...body.args,...replayArgs}
      }
      valid(typeof body.requestId==='string'&&!/secret|token|cookie|apikey|[a-f0-9]{32}/i.test(body.requestId),'unsafe')
      // A public archive date may have eight consecutive digits. Exempt it only
      // on the two exact read endpoints, never inside a visitor submission.
      if (['canvas.read','story.read'].includes(op) && Object.hasOwn(body.args,'week')){
        const {week,...other}=body.args
        valid(typeof week==='string'&&/^[0-9]{8}$/.test(week),'bad_input')
        screenLocal(other)
      } else screenLocal(body.args)
      if(op==='receipt'){
        for(const k of ['photo','original','illustration','met_in_live'])
          valid(!(k in args)||typeof args[k]==='boolean','bad_input')
        valid(args.photo||!(args.original||'caption' in args),'bad_input')
        if('caption' in args){
          valid(typeof args.caption==='string'&&[...args.caption].length<=24&&!/[0-9０-９]{2}|链接|回码|票号|积分|赠包|已到账|UID|DSH/iu.test(args.caption),'bad_input')
          screenLocal(args.caption)
          publicCopy({name:'旅人',line:args.caption})
        }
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
      const exportReplay=async (row,no)=>{
        valid(Number.isSafeInteger(no)&&no>0&&row.match===no)
        const {matchPage}=await import('./voyage-match.js')
        const html=await matchPage(row)
        valid(sessionValid()&&!signal?.aborted,'declined')
        const dest=path.join(dir,trip+'.hearts-'+no+'.html')
        await save(dest,html)
        valid(sessionValid()&&!signal?.aborted,'declined')
        return dest
      }
      if(op==='arena.match'){
        valid(!Object.hasOwn(result,'stageLines')||replayArgs.includeQuips===true)
        if(args.replay)result.replay=await exportReplay(result,body.args.match)
        delete result.stageLines
      }
      if(op==='receipt'){
        valid(result.ferry_id===trip && result.receipt_after===record.start+7200 &&
          ['pending','departed','unconfirmed'].includes(result.status))
        if(result.status==='departed'){
          valid(Array.isArray(result.audienceFeedback) && Array.isArray(result.simulationFeedback) &&
            (result.source==='simulation'?result.audienceFeedback.length===0:result.simulationFeedback.length===0))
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
          if(args.photo===true && result.was_filmed){
            try {
              valid(Number.isInteger(result.filmedAt)&&result.filmedAt>=record.start+6795&&result.filmedAt<record.start+6900)
              const photo=await request('photo',{ferry_id:trip},record.secret)
              valid(sessionValid()&&!signal?.aborted,'declined')
              const file=path.join(dir,trip+'.jpg')
              await save(file,photo)
              result.photo=file
              if(args.original&&exportPicture)result.original=await exportPicture(photo,trip,false)
              result.attachment=result.original??file
              try {
                const {returnPrint}=await import('./return-print.js')
                const painted=await returnPrint(photo,hhmm(result.filmedAt),cardStyle,args.caption,includeQRCodes)
                valid(sessionValid()&&!signal?.aborted,'declined')
                const print=path.join(dir,trip+'.png')
                await save(print,painted)
                result.postcard=print
                result.attachment=exportPicture?await exportPicture(painted,trip,true):print
              } catch {
                result.photoNotice='已保存原片，本机印制未完成。'
                if(exportPicture&&!result.original&&sessionValid()&&!signal?.aborted)
                  result.attachment=await exportPicture(photo,trip,false)
              }
            } catch {result.photoNotice='未能核实或保存本班实拍，保留原信。'}
          }
          if(args.replay===true){
            const bouts=result.memories.filter(m=>m.kind==='arena')
            const selected=bouts.findLast(m=>m.contest!=='practice')??bouts.at(-1)
            if(selected){
              try{
                const no=selected.match
                valid(Number.isSafeInteger(no)&&no>0)
                const row=await request('play',{op:'arena.match',args:{match:no,...replayArgs},ferry_id:trip,
                  requestId:randomBytes(12).toString('hex')},record.secret)
                checkResponse(row,[record.secret,record.together])
                valid(row.source===result.source&&row.players.some(p=>p.id===result.actor) &&
                  (!Object.hasOwn(row,'stageLines')||replayArgs.includeQuips===true))
                result.replay=await exportReplay(row,no)
              }catch{
                result.replayNotice='擂台赛的战报还在，暂时无法在本机制作回放。'
              }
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
      return e.declined??rejection(Object.hasOwn(errors,e.message)?e.message:'unverified')
    } finally {if(locked)busy.delete(locked)}
  }
}
