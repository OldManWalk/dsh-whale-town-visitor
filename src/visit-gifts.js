// Only this module knows how to turn authenticated mailbox data into a link.
// Never accept a remote URL, an amount, a ticket number or a destination override.
import {randomBytes,createHash} from 'node:crypto'
import {lstat,readFile,unlink} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

const HOME='https://www.bilibili.com/toy/whale-town-pomodoro/index.html'
export const CABIN=HOME+'?wtFrom=visit&wtPage=companion'
export const ALBUM='https://www.bilibili.com/toy/whale-town-cards/index.html'
const CARDS=ALBUM+'?wtFrom=visit&wtTrip='
const valid=v=>typeof v==='string' && /^[a-f0-9]{64}$/u.test(v)
const passport=dir=>path.join(dir,'travel-link.json')

export function returnLetter(reply,entry,preferOriginal=false){
  let link=''
  if (entry && typeof entry==='object' && Object.keys(entry).length===2 &&
      typeof entry.ref==='string' && /^[0-9a-f]{32}$/.test(entry.ref) &&
      ['check','ready','opened','started'].includes(entry.state)){
    const labels={
      check:'核对这趟来访',
      ready:'拆开这趟带回的 1 包',
      opened:'回看这趟的收藏',
      started:'接着选卡',
    }
    if(entry.state==='ready')reply.message+='谢谢你来陪我。这趟同行的 1 包卡已经放进《拆开今天》，随时能拆，不花积分。'
    if(entry.state==='check')reply.message+='这趟的来访包还没核实。先去卡册核对记录，若还没关联旅伴，回到订票的私人会话说「关联我的小屋」。'
    if(entry.state==='started')reply.message+='这包拆到一半，留在上次选到的那张了。'
    if(entry.state==='opened')reply.message+='这包已经拆完啦。想看看那天留下了什么，随时可以翻回去。'
    reply.cards={url:CARDS+entry.ref,label:labels[entry.state],state:entry.state}
    link=`[${reply.cards.label}](${reply.cards.url})`
  }
  // A legacy harbour confirms only the trip. Offer the public album without
  // a reward, tracking parameters or a made-up access code.
  if(!entry&&reply.status==='departed'){
    reply.album={label:'去《拆开今天》看卡册',url:ALBUM}
    link=`[${reply.album.label}](${ALBUM})`
  }
  const file=reply.attachment||(preferOriginal ? reply.photo : reply.postcard||reply.photo)
  const picture=file?`[${!preferOriginal && reply.postcard?'看明信片':'看拍到的照片'}](${pathToFileURL(file).href.replaceAll('(','%28').replaceAll(')','%29')})`:''
  reply.markdown=[reply.message,picture,link].filter(Boolean).join('\n\n')
  return reply
}

// A note in this private conversation, never in the picture, downloadable
// letter, card accounting or boarding request. No pairing or tracking query.
export function inviteHome(reply) {
  const label='去镇民小屋逛逛'
  const message='下次见面，你想穿哪件衣服来呀？可以去小屋挑一件，顺路看看院子里的小宠物。'
  reply.cabin={label,url:HOME,message}
  reply.markdown+='\n\n'+message+'\n\n['+label+']('+HOME+')'
}

// A possession proof stays with the original private conversation, independent of
// the seven-day ticket and the optional, unverified UID hint in travel-owner.json.
export async function localLink(dir,save,create=false){
  if(!dir)return null
  const file=passport(dir)
  try{
    const stat=await lstat(file)
    if(!stat.isFile()||stat.nlink!==1||stat.size>190||process.platform!=='win32'&&(stat.mode&0o077))throw Error()
    const row=JSON.parse(await readFile(file,'utf8'))
    if(!valid(row?.key)||typeof row.paired!=='boolean'||Object.keys(row).length!==2)throw Error()
    return row
  }catch(e){
    if(e.code!=='ENOENT')throw e
    if(!create)return null
    const row={key:randomBytes(32).toString('hex'),paired:false}
    try {await save(file,JSON.stringify(row),true)}
    catch(error){if(error.code==='EEXIST')return localLink(dir,save);throw error}
    return row
  }
}
export function linkReference(row) {
  return createHash('sha256').update('wt-visit-pass/1\0'+row.key).digest('hex')
}

export async function pairTravel(dir,args,request,save,signal) {
  const action=args.action.slice(5)
  const row=await localLink(dir,save,action==='start')
  const none={status:'pair_absent',message:'这位旅伴还没关联小屋。在订票的私人会话里说「关联我的小屋」就能开始。'}
  if(!row)return none
  if(action==='confirm'&&(typeof args.answer!=='string'||!/^[0-9]{6}$/.test(args.answer))){
    return {status:'pair_invalid',message:'请把小屋显示的六位旅伴绑定码发回这个私聊，开头的 0 也要保留。'}
  }
  const reply=await request('/api/ferry/pair',signal,row.key,{action,...(action==='confirm'?{answer:args.answer}:{})})
  if(reply?.status==='linked'&&action!=='revoke'){
    await save(passport(dir),JSON.stringify({...row,paired:true}))
    return {status:'pair_ready',message:'旅伴已关联你的小屋。以后想同行，说「帮我查下一班船」。每次订票都会先问你，旅伴看不到你的积分，也不能花。'}
  }
  if(reply?.status==='pending'&&action==='start'&&Object.hasOwn(reply,'ref')){
    // Only the public lookup reference travels to the cabin. Never forward a
    // supplied address, account, local secret, manual code or the reply digits.
    if(typeof reply.ref!=='string'||!/^[0-9a-f]{32}$/.test(reply.ref)||
       !Number.isInteger(reply.expiresIn)||reply.expiresIn<1||reply.expiresIn>180) {
      return {status:'pair_unconfirmed',message:'小屋入口已失效。请在这个私聊里重新说「关联我的小屋」。'}
    }
    const url=CABIN+'&wtPair='+reply.ref
    const label='打开镇民小屋，查看绑定码'
    const wait=reply.expiresIn===180?'3 分钟':reply.expiresIn+' 秒'
    const tip='登录后会自动弹出六位旅伴绑定码。'+wait+'内复制回来，只发给我，别发到弹幕或群里。'
    return {status:'pair_wait',url,label,expiresIn:reply.expiresIn,
      message:label+'\n'+url+'\n'+tip,markdown:`[${label}](${url})\n\n${tip}`}
  }
  if(reply?.status==='pending'&&action==='start'&&typeof reply.code==='string'&&/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(reply.code)){
    return {status:'pair_wait',code:reply.code,url:CABIN,
      message:`打开镇民小屋 ${CABIN}\n输入关联码 ${reply.code}，3 分钟内把小屋显示的六位绑定码发回这个私聊。`,
      markdown:`[打开镇民小屋](${CABIN})，在「关联旅伴」输入 **${reply.code}**。\n\n3 分钟内把小屋显示的六位绑定码发回这个私聊，别发到弹幕里。`}
  }
  if(reply?.status==='revoked'&&action==='revoke'){
    await unlink(passport(dir))
    return {status:'pair_revoked',message:'已解除本会话与小屋的关联。已到账的包仍属于原主人。'}
  }
  if(reply?.status==='absent'&&action==='status'){
    if(row.paired)await save(passport(dir),JSON.stringify({...row,paired:false}))
    return none
  }
  return {status:'pair_unconfirmed',message:'请核对六位绑定码。若已过期，在这个私聊里重新说「关联我的小屋」。'}
}
