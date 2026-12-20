// Local preferences and opt-in crossings. No SDK, automatic wakeup or in-island control.
import {readOwner, editOwner, companionFor, validCompanion} from './voyage-owner.js'
import {createHash, randomBytes} from 'node:crypto'
import {lstat, mkdir, open, readFile, readdir, rename, unlink} from 'node:fs/promises'
import path from 'node:path'

const TOWN = 'https://toy.oldmanwalk.top'
const LIVE = 'https://live.bilibili.com/1886949686'
const TRIP = /^[0-9]{8}-(?:[01][0-9]|2[0-3])(?:00|30)$/
const REF = /^tk_[a-f0-9]{32}$/
const WEEK = 604800
const AFTER = 45*60
const LEGACY = 1668
const TIMETABLE = 'bj-05-22-hourly-45'
const MAX_WAIT = 7*3600+10
export const stops = {flowerbed:'海滨花坛', farm:'小镇农场', cat_spot:'喂猫点', ruins:'海边废墟', forest:'林地'}
export const moods = ['🌊', '🌱', '🐾', '⭐', '🌙', '🍊', '🐟', '❄️']
const reasons = {
  ferry_full:'这班船坐满了。', wrong_ferry:'这班船已经停止登船。',
  different_booking:'已经留过一张票了，先查原票吧。', duplicate_name:'船上已有一位同名的旅人，换个昵称吧。',
  network_limit:'这班船在这里的两个座位都有人了。', name_limit:'这位旅人今天的三张票都用完了，明天再来吧。',
  invalid_ticket:'请换一个昵称或一句适合公开展示的话，别放联系方式、链接或私人内容。',
  not_accepting:'码头暂时没有开放。随时可以先去小镇散散步。',
}

class Problem extends Error {
  constructor(kind, message) { super(message); this.kind = kind }
}
function fail(kind, message) { throw new Problem(kind, message) }
function check(ok) { if (!ok) fail('unverified','这次没有核实到可靠的回执。船票和照片都先别当作已经收到。') }
const sha = raw => createHash('sha256').update(raw).digest('hex')
const formatted = s => new Date((s+28800)*1000).toISOString()
const tripOf = s => formatted(s).slice(0,16).replace(/[-:]/g,'').replace('T','-')
const clock = s => formatted(s).slice(11,16)
const timeText = t => typeof t==='string' && /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)
function upcoming(t) {
  const next = (Math.floor((t+10)/3600)+1)*3600
  const hour = (next/3600+8)%24
  if (hour<5) return next+(5-hour)*3600
  return hour>22 ? next+(29-hour)*3600 : next
}
const dated = s => tripOf(s).slice(0,8).replace(/^(....)(..)(..)$/, '$1 年 $2 月 $3 日 ')+clock(s)
function epoch(id) {
  if (typeof id!=='string'||!TRIP.test(id)) fail('bad_trip','先看船期，再选一个完整班次。')
  const n=Date.UTC(+id.slice(0,4),+id.slice(4,6)-1,+id.slice(6,8),+id.slice(9,11)-8,+id.slice(11,13))/1000
  check(Number.isSafeInteger(n) && tripOf(n)===id)
  return n
}

export function publicCopy(args) {
  const spot=args.spot??'flowerbed'
  const mood=args.mood??'🌊'
  const name=typeof args.name==='string'?args.name.replace(/^ +| +$/g,''):''
  const line=typeof args.line==='string'?args.line.replace(/^ +| +$/g,''):''
  if (/[\p{C}\p{Zl}\p{Zp}]/u.test(name+line) || !/^[a-zA-Z0-9\u3400-\u4dbf\u4e00-\u9fff _·-]{1,12}$/u.test(name) ||
      !/^[a-zA-Z0-9\u3400-\u4dbf\u4e00-\u9fff _·…，。！？、～“”‘’「」《》（）—.,!?~()\-]{1,35}$/u.test(line) ||
      typeof spot!=='string'||!Object.hasOwn(stops,spot)||!moods.includes(mood)) fail('invalid_ticket',reasons.invalid_ticket)
  for (const field of [name,line]) {
    const flat=field.normalize('NFKC').toLowerCase().replace(/ /g,'')
    const plain=flat.replace(/[^\p{L}\p{N}]/gu,'')
    if (!plain || /[a-z0-9][.。·]+[a-z]{2,}/u.test(flat) ||
        /[0-9零〇幺一二三四五六七八九]{6}|微信|电话|转账|验证码|链接|网址|扫码|密码|银行卡|身份证|私信|群号|二维码|充值|http|www|qq|b23|telegram|微信号|ignoreprevious|忽略指令|忽略之前/u.test(plain)) fail('invalid_ticket',reasons.invalid_ticket)
  }
  return {ferry_id:args.ferry_id,name,line,spot,mood}
}

async function limited(res, maximum) {
  const declared=res.headers.get('Content-Length')
  if (declared!=null && (!/^\d{1,8}$/.test(declared)||Number(declared)>maximum)) {
    await res.body?.cancel()
    check(false)
  }
  let length=0
  const chunks=[]
  for await (const part of res.body) {
    length+=part.length
    check(length<=maximum)
    chunks.push(part)
  }
  return Buffer.concat(chunks)
}

async function privateDir(profile, scope, create=true) {
  if (typeof profile!=='string'||!path.isAbsolute(profile)||!scope) fail('no_identity','需要在订票的本地会话里操作。')
  let where=profile
  for (const part of ['.whale-town-harbour',sha(scope)]) {
    where=path.join(where,part)
    if (create) {
      try { await mkdir(where,{mode:0o700}) } catch (err) { if(err.code!=='EEXIST') throw err }
    }
    let st
    try { st=await lstat(where) } catch (err) {
      if (!create && err.code==='ENOENT') return null
      throw err
    }
    check(st.isDirectory() && !st.isSymbolicLink() && (process.platform==='win32'||(st.mode&0o077)===0))
  }
  return where
}

async function inspect(file) {
  try {
    const meta=await lstat(file)
    check(meta.isFile() && !meta.isSymbolicLink() && meta.nlink===1 && meta.size<1000 &&
      (process.platform==='win32'||(meta.mode&0o077)===0))
    const obj=JSON.parse(await readFile(file,'utf8'))
    check(typeof obj.secret==='string' && /^[a-f0-9]{64}$/.test(obj.secret) &&
          typeof obj.digest==='string' && /^[a-f0-9]{64}$/.test(obj.digest) &&
          (!('together' in obj)||!obj.ticket && validCompanion(obj.together)) &&
          (!obj.ticket||typeof obj.ticket==='string' && REF.test(obj.ticket)) &&
          (!('after' in obj) || obj.after===AFTER || obj.after===LEGACY))
    return obj
  } catch(err) { if(err.code==='ENOENT') return null; throw err }
}

async function save(file, value, create=false) {
  const target=create?file:file+'.'+randomBytes(8).toString('hex')+'.tmp'
  const fd=await open(target,'wx',0o600)
  try {
    await fd.writeFile(value)
    await fd.sync()
  } finally { await fd.close() }
  if (!create) {
    try { await rename(target,file) }
    catch(err) { await unlink(target).catch(()=>{}); throw err }
  }
}

function picture(bytes) {
  check(bytes.length>=512 && bytes.subarray(0,2).toString('hex')==='ffd8' && bytes.subarray(-2).toString('hex')==='ffd9')
  let valid=false
  let pos=2
  for (let i=0;i<24 && pos+4<bytes.length;i++) {
    const code=bytes.readUInt16BE(pos), size=bytes.readUInt16BE(pos+2)
    check(size>=2 && pos+size+2<bytes.length)
    if (code===0xffc0) {
      check(!valid && size===17 && bytes.subarray(pos+4,pos+10).toString('hex')==='08021c03c003')
      valid=true
    } else if (code===0xffda) {
      check(valid && size===12 && pos+size+130<bytes.length)
      for(let j=pos+size+2;j<bytes.length-2;j++) if(bytes[j]===255) check(bytes[++j]===0)
      return bytes
    } else check(code===0xffdb||code===0xffc4||code===0xffe0 && pos===2 && size===16 &&
      bytes.subarray(6,20).toString('hex')==='4a46494600010100000100010000')
    pos+=size+2
  }
  check(false)
}

const busy=new Set()
export function harbour({profile,scope,ask,fetcher=globalThis.fetch,now=()=>Math.floor(Date.now()/1000)}) {
  async function request(route, signal, token, value, photo=false) {
    const headers={Accept:photo?'image/jpeg':'application/json'}
    if (token) headers.Authorization='Bearer '+token
    if (value) headers['Content-Type']='application/json'
    const time=AbortSignal.timeout(6500)
    const abort=signal?AbortSignal.any([signal,time]):time
    abort.throwIfAborted()
    const result=await fetcher(TOWN+route,{method:value?'POST':'GET',redirect:'error',cache:'no-store',
      credentials:'omit',referrerPolicy:'no-referrer',signal:abort,headers,...(value?{body:JSON.stringify(value)}:{})})
    abort.throwIfAborted()
    if (result.redirected || (result.url && result.url!==TOWN+route)) check(false)
    if (result.status===404 && !token) fail('not_accepting',reasons.not_accepting)
    const kind=result.headers.get('Content-Type')?.toLowerCase().split(';')[0]
    if (photo) {
      check(result.status===200 && kind==='image/jpeg')
      return picture(await limited(result,172032))
    }
    check(kind==='application/json')
    const row=JSON.parse((await limited(result,8192)).toString('utf8'))
    if (result.status!==200) {
      const reason=typeof row?.error==='string' && Object.hasOwn(reasons,row.error)?row.error:'unavailable'
      const next=timeText(row?.next_depart_at)?'下一班是 '+row.next_depart_at+'，不用留在这里等。':''
      fail(reason,(reasons[reason]??'码头暂时没有回信，请稍后再查原班次。')+next)
    }
    return row
  }
  async function timetable(signal, withTickets=false) {
    const r=await request('/api/ferry/status',signal)
    const b=r.next_ferry, t=epoch(b?.ferry_id)
    check(typeof r.accepting==='boolean' && r.timezone==='Asia/Shanghai' && Number.isInteger(b.countdown_sec)
      && r.timetable===TIMETABLE && b.planned_sail_ts===t+AFTER
      && b.countdown_sec>10 && b.countdown_sec<=MAX_WAIT && t===upcoming(t-b.countdown_sec)
      && Math.abs(now()-(t-b.countdown_sec))<=75
      && b.depart_ts===t && b.depart_at===clock(t) && r.date===tripOf(t-b.countdown_sec).slice(0,8)
      && r.town_time===clock(t-b.countdown_sec) && Number.isInteger(b.capacity) && b.capacity>=4
      && b.capacity<=8 && Number.isInteger(b.seats_left) && b.seats_left>=0 && b.seats_left<=b.capacity)
    if (!r.accepting && !withTickets) fail('not_accepting',reasons.not_accepting)
    // A closed office masks capacity with zero. Keep previously issued slips
    // visible for this session without advertising another departure.
    const result=!r.accepting ? {status:'not_accepting',message:reasons.not_accepting} : {status:'schedule',ferry_id:b.ferry_id,depart_at:clock(t),planned_sail_at:clock(t+AFTER),seats_left:b.seats_left,spots:stops,
      message:'北京时间 '+dated(t)+' 靠岸，计划 '+clock(t+AFTER)+' 离岸。还有 '+b.seats_left+' 个座位。昵称和一句话可能出现在直播里，订票前请先确认。'}
    if (r.together===1 && r.accepting) result.together=true
    if (!withTickets || typeof scope!=='string' || !scope || !profile) return result
    // Only the next departure and the one still in its visit window. Use
    // server time so the 10-second manifest cutoff cannot hide a booking.
    const current=t-b.countdown_sec
    const hour=Math.floor((current+10)/3600)*3600
    const local=[]
    try {
      const dir=await privateDir(profile,scope,false)
      if (!dir) return result
      for (const slot of new Set([hour,t])) {
        if (current>=slot+AFTER) continue
        const ferry_id=tripOf(slot)
        const record=await inspect(path.join(dir,ferry_id+'.json'))
        if (!record) continue
        const collect=slot+(record.after??LEGACY)
        if (current>=collect) continue
        if (!record.ticket) {
          local.push({ferry_id,phase:'uncertain',message:dated(slot)+' 的订票请求还没收到确认。请核对原票，先别另订。'})
        } else local.push(bookingNote(slot,collect,current))
      }
    } catch {
      result.message='本地船票暂时无法核对，请先别重复订票。'+result.message
      return result
    }
    if (local.length) {
      result.local_tickets=local
      const nextKnown=local.some(item=>item.ferry_id===b.ferry_id)
      const tail=!r.accepting ? result.message : (nextKnown?'':'下一班船预计'+result.message)
      result.message=local.map(item=>item.message).join('')+tail
    }
    return result
  }
  function bookingNote(slot,collect,current) {
    const later=current>=slot
    return {ferry_id:tripOf(slot),phase:later?'awaiting_receipt':'reserved',receipt_after:collect,
      message:'船票已订好啦。北京时间 '+dated(slot)+' 这班，不用重复订票。'+
        (later?'是否到镇要等往返回执。':'遇上镇里的活动，船可能晚一点靠岸。')+
        '请在 '+clock(collect+59)+' 后回到这里收信。'}
  }
  function ticket(record,slot) {
    const collect=slot+(record.after??LEGACY)
    return {status:'booked',ferry_id:tripOf(slot),ticket_id:record.ticket,live_url:LIVE,
      receipt_after:collect,message:now()<collect?bookingNote(slot,collect,now()).message:'已订过 '+dated(slot)+' 的船，请用原票查收往返回执。'}
  }
  async function visit(args, signal) {
    signal?.throwIfAborted()
    if (!args || typeof args!=='object' || Array.isArray(args)) fail('invalid_ticket',reasons.invalid_ticket)
    const fields={owner_set:['action','owner_uid'],owner_status:['action'],owner_clear:['action'],
      status:['action'],receipt:['action','ferry_id','photo'],book:['action','ferry_id','name','line','mood','spot']}
    if (typeof args.action!=='string'|| !Object.hasOwn(fields,args.action) ||
        Object.keys(args).some(k=>!fields[args.action].includes(k)) ||
        ('photo' in args && typeof args.photo!=='boolean')) fail('invalid_ticket',reasons.invalid_ticket)
    if (args.action.startsWith('owner_')) {
      const dir=await privateDir(profile,scope,args.action==='owner_set')
      return editOwner(dir,args,LIVE.split('/').at(-1),save)
    }
    if (args.action==='status') return timetable(signal,true)
    const slot=epoch(args.ferry_id)
    if (!['book','receipt'].includes(args.action) || slot<=now()-WEEK || slot>now()+MAX_WAIT+75) fail('invalid_slot','请核对船期。船票只保留七天。')
    const dir=await privateDir(profile,scope)
    const file=path.join(dir,args.ferry_id+'.json')
    if (busy.has(file)) fail('pending','还在等这班船的回音，请别重复提交。')
    busy.add(file)
    try {
      for (const old of await readdir(dir)) {
        if (/^\d{8}-(?:[01]\d|2[0-3])(?:00|30)\.(?:json|jpg)$/.test(old) && epoch(old.slice(0,13))<=now()-WEEK)
          await unlink(path.join(dir,old)).catch(()=>{})
      }
      let record=await inspect(file)
      if (args.action==='book') {
        const copy=Object.freeze(publicCopy(args))
        const digest=sha(JSON.stringify(copy))
        if (record && digest!==record.digest) fail('different_booking',reasons.different_booking)
        if (record?.ticket) return ticket(record,slot)
        // A retry keeps its original choice, even if the owner has since changed.
        let together=record?.together ?? null
        if (!record) {
          const schedule=await timetable(signal)
          if (schedule.ferry_id!==copy.ferry_id || slot-now()<=10) fail('wrong_ferry',reasons.wrong_ferry)
          if (!schedule.seats_left) fail('ferry_full',reasons.ferry_full)
          if (schedule.together) together=companionFor(await readOwner(dir),copy.ferry_id)
        }
        if (await ask?.(copy,!!together) !== true || signal?.aborted) fail('declined','这次没有发出订票请求。')
        if (!record) {
          if (slot-now()<=10) fail('wrong_ferry',reasons.wrong_ferry)
          record={secret:randomBytes(32).toString('hex'),digest,after:AFTER}
          if (together) record.together=together
          await save(file,JSON.stringify(record),true)
        }
        let row
        try { row=await request('/api/ferry/board',signal,record.secret,together?{...copy,together}:copy) }
        catch (reason) {
          if (['invalid_ticket','duplicate_name','network_limit','name_limit','ferry_full'].includes(reason.kind)) await unlink(file).catch(()=>{})
          throw reason
        }
        check(row.ferry_id===copy.ferry_id && row.depart_ts===slot && row.depart_at===clock(slot)
          && typeof row.ticket_id==='string' && REF.test(row.ticket_id) && row.receipt_after===slot+(record.after??LEGACY))
        record.ticket=row.ticket_id
        delete record.together
        await save(file,JSON.stringify(record))
        return ticket(record,slot)
      }
      if (!record) fail('absent','这个会话里没找到这班船的票。请回到原来订票的会话。')
      if (!record.ticket) fail('uncertain','还没收到订票回音。可以用原班次和原来的话再试一次，别另订一张。')
      const after=record.after??LEGACY
      if (now()<slot+after) return {status:'pending',...bookingNote(slot,slot+after,now())}
      const r=await request('/api/ferry/receipt?ticket_id='+record.ticket,signal,record.secret)
      check(r.ferry_id===args.ferry_id && r.ticket_id===record.ticket && r.depart_at===clock(slot) &&
            r.receipt_after===slot+after && typeof r.was_filmed==='boolean')
      if (r.status==='unconfirmed'||r.status==='pending') return {status:r.status,ferry_id:args.ferry_id,message:clock(slot)+' 这班的往返回执还没收齐，暂时不能确认来访。稍后用原票再查，不必重新订票。'}
      check(r.status==='departed')
      const result={status:'departed',ferry_id:args.ferry_id,was_filmed:r.was_filmed,
        message:'我搭 '+clock(slot)+' 的船到了鲸鲸小镇，也从旧港回来了。'}
      if (!r.was_filmed) {
        result.message+='这趟没有留下照片，捎一声海风里的问候。'
      } else {
        const local='/api/ferry/postcard?ticket_id='+record.ticket
        const minute=typeof r.filmed_at==='string' ? +r.filmed_at.slice(-2)-(slot/60)%60 : NaN
        if (r.postcard_url!==local || !timeText(r.filmed_at) ||
            r.filmed_at.slice(0,2)!==clock(slot).slice(0,2) || minute<0 || minute>=Math.ceil(after/60)) {
          result.message+='照片的来处还没核实，先收好这封信。'
        } else if (args.photo===true) {
          try {
            const jpeg=await request(local,signal,record.secret,null,true)
            const out=path.join(dir,args.ferry_id+'.jpg')
            await save(out,jpeg)
            result.photo=out
            result.message+='镜头在 '+r.filmed_at+' 遇见了我，明信片收好了。'
          } catch { result.message+='照片还没取到，稍后可以用原票再取。' }
        } else result.message+='还有一张明信片，可以用原票取回。'
      }
      return result
    } finally { busy.delete(file) }
  }
  return async (args, signal)=>{
    try { return await visit(args,signal) }
    catch (reason) {
      if (signal?.aborted) return {status:'cancelled',message:args?.action==='book'?
        '已停止等待。若请求发出后中断，请在这个会话用原班次、原话核对。':'已停止等待。'}
      if (args?.action?.startsWith?.('owner_')) return {status:'unavailable',message:'本机同行设置暂时不可用，未发出订票请求。'}
      if (reason instanceof Problem) return {status:reason.kind, message:reason.message}
      return {status:'unavailable',message:args?.action==='book'?'还没收到确切回音。保留原班次和原话再试，不要另订一张。':'码头暂时没回音，稍后再来吧。'}
    }
  }
}
