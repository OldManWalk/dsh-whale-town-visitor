import {firstVoyage} from './voyage-routing.js'
import os from 'node:os'
import path from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {harbour} from './ferry.js'

export function parseCrossing(args) {
  const action=args[1]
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
  const options={status:['--kind','--program'],book:['--ferry','--name','--line','--spot','--mood','--solo','--confirm-public','--program','--identity','--clothes','--dye'],receipt:['--ferry','--illustration','--out-dir','--met-in-live'],postcard:['--ferry','--scene-id','--caption','--out-dir']}
  if (!Object.hasOwn(options,action)) return null
  const fields=new Map()
  for(let i=2;i<args.length;i++) {
    const key=args[i]
    if (!options[action].includes(key)||fields.has(key)) return null
    if (['--illustration','--confirm-public','--solo','--met-in-live'].includes(key)) fields.set(key,true)
    else {
      const value=args[++i]
      if (!value || value.startsWith('--')) return null
      fields.set(key,value)
    }
  }
  if(action==='receipt'&&fields.has('--out-dir')&&!fields.has('--illustration'))return null
  if(action==='postcard'&&(!fields.has('--ferry')||!fields.has('--scene-id')))return null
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
  return async(image,id)=>{
    if(!/^\d{8}-\d{4}$/.test(id)||!Buffer.isBuffer(image)||image.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('缺少明信片。')
    const folder=path.resolve(dir)
    await mkdir(folder,{recursive:true,mode:0o700})
    const digest=randomBytes(5).toString('hex')
    const file=path.join(folder,`whale-${id}-${digest}.png`)
    await writeFile(file,image,{mode:0o600,flag:'wx'})
    return file
  }
}

export async function ferryCommand(args,scope='local-cli',cardStyle,includeQRCodes=false) {
  const command=parseCrossing(args)
  if (!command || command.values.action==='book' && !command.approved) {
    process.exitCode=2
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
  const visit=harbour({profile:os.homedir(),scope,cardStyle,includeQRCodes,exportPicture:mediaWriter(command.out),ask:()=>command.approved})
  const result=await visit(command.values)
  if(command.values.action==='status' && result.ferry_id>=firstVoyage){
    console.log(JSON.stringify({status:'not_accepting',message:'小时班已收船。请使用 ferry status 查互动班。'}))
    return
  }
  console.log(JSON.stringify(result,null,2))
  // A closed timetable is an answered query. A refused booking is still a failure.
  if (command.values.action==='status' && result.status==='not_accepting') return
  if (!['postcard','pair_wait','pair_ready','pair_revoked','pair_absent','schedule','booked','departed','pending','unconfirmed','owner_saved','owner_cleared','owner_status'].includes(result.status)) process.exitCode=2
}
