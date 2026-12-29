import {firstVoyage} from './voyage-routing.js'
import os from 'node:os'
import path from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {harbour} from './ferry.js'

export function parseCrossing(args) {
  const action=args[1]
  if (action==='memory') {
    const choices={'offer':'memory','--confirm-once':'memory_confirm','skip':'memory_skip'}
    if(args.length!==5 || !Object.hasOwn(choices,args[2]) || args[3]!=='--ferry' || !/^\d{8}-\d{4}$/.test(args[4]))return null
    return {values:{action:choices[args[2]],ferry_id:args[4]},approved:false}
  }
  if (action==='pair') {
    const choices=['start','status','confirm','revoke']
    if(!choices.includes(args[2])||args.length!==(args[2]==='confirm'?4:3)||
      (args[2]==='confirm'&&args[3]!=='--stdin'))return null
    return {values:{action:'pair_'+args[2]},approved:false}
  }
  if (action==='owner') {
    const modes={'--stdin':'owner_set','--status':'owner_status','--clear':'owner_clear'}
    return args.length===3 && Object.hasOwn(modes,args[2])?{values:{action:modes[args[2]]},approved:false}:null
  }
  const options={status:['--kind','--program'],book:['--ferry','--name','--line','--spot','--mood','--solo','--confirm-public','--program','--identity','--clothes','--dye'],receipt:['--ferry','--replay','--illustration','--photo','--original','--caption','--out-dir','--met-in-live']}
  if (!Object.hasOwn(options,action)) return null
  const fields=new Map()
  for(let i=2;i<args.length;i++) {
    const key=args[i]
    if (!options[action].includes(key)||fields.has(key)) return null
    if (['--photo','--replay','--illustration','--original','--confirm-public','--solo','--met-in-live'].includes(key)) fields.set(key,true)
    else {
      const value=args[++i]
      if (!value || value.startsWith('--')) return null
      fields.set(key,value)
    }
  }
  if((fields.has('--original')||fields.has('--caption')||fields.has('--out-dir')&&!fields.has('--illustration'))&&!fields.has('--photo'))return null
  const out=fields.get('--out-dir')
  fields.delete('--out-dir')
  const values={action}
  for (const [key,val] of fields) {
    if (key!=='--confirm-public') values[key==='--ferry'?'ferry_id':key.slice(2).replaceAll('-','_')]=val
  }
  return {values,approved:fields.get('--confirm-public')===true,...(out?{out}:{})}
}

// Only already verified image bytes can leave the ticket directory. The
// original receipt, travel keys, HTML and personal link remain private.
export function mediaWriter(dir){
  if(!dir)return undefined
  return async(image,id,printed)=>{
    if(!/^\d{8}-\d{4}$/.test(id)||!Buffer.isBuffer(image))throw Error('缺少旅途照片。')
    const folder=path.resolve(dir)
    await mkdir(folder,{recursive:true,mode:0o700})
    const digest=randomBytes(5).toString('hex')
    const file=path.join(folder,`whale-${id}-${digest}.${printed?'png':'jpg'}`)
    await writeFile(file,image,{mode:0o600,flag:'wx'})
    return file
  }
}

export async function ferryCommand(args,scope='local-cli',cardStyle,includeQRCodes=false) {
  const command=parseCrossing(args)
  if (!command || command.values.action==='book' && !command.approved) {
    process.exitCode=2
    if (args[1]==='memory') return console.log(JSON.stringify({status:'declined',message:'请在原私聊里核对这趟旅行。这次不另画。'}))
    console.log(JSON.stringify({status:'declined',message:'请核对船期和参数。订票要先同意公开展示昵称和这句话，再单独传入 --confirm-public。'}))
    return
  }
  if (['owner_set','pair_confirm'].includes(command.values.action)) {
    let value=''
    process.stdin.setEncoding('utf8')
    for await (const block of process.stdin) {
      value+=block
      if (value.length>34) {value='';break}
    }
    command.values[command.values.action==='owner_set'?'owner_uid':'answer']=value.replace(/\r?\n$/,'')
  }
  // Only a host that verified this private conversation and can isolate
  // text-only drawing may supply this opaque, stable local scope.
  const session=process.env.WHALE_TRAVEL_PRIVATE_SESSION
  const canDeliver=command.values.action!=='receipt' || !!command.out
  const artHost=canDeliver && typeof session==='string' && /^[a-zA-Z0-9_-]{16,128}$/.test(session) ? {session:'private:'+session} : undefined
  const visit=harbour({profile:os.homedir(),scope,artHost,cardStyle,includeQRCodes,exportPicture:mediaWriter(command.out),ask:()=>command.approved})
  const result=await visit(command.values)
  if(command.values.action==='status' && result.ferry_id>=firstVoyage){
    console.log(JSON.stringify({status:'not_accepting',message:'小时班已收船。请使用 ferry status 查互动班。'}))
    return
  }
  console.log(JSON.stringify(result,null,2))
  // A closed timetable is an answered query. A refused booking is still a failure.
  if (command.values.action==='status' && result.status==='not_accepting') return
  if (!['art_offer','art_prompt','original_only','pair_wait','pair_ready','pair_revoked','pair_absent','schedule','booked','departed','pending','unconfirmed','owner_saved','owner_cleared','owner_status'].includes(result.status)) process.exitCode=2
}
