import os from 'node:os'
import {harbour} from './ferry.js'

export function parseCrossing(args) {
  const action=args[1]
  if (action==='owner') {
    const modes={'--stdin':'owner_set','--status':'owner_status','--clear':'owner_clear'}
    return args.length===3 && Object.hasOwn(modes,args[2])?{values:{action:modes[args[2]]},approved:false}:null
  }
  const options={status:[],book:['--ferry','--name','--line','--spot','--mood','--confirm-public'],receipt:['--ferry','--photo']}
  if (!Object.hasOwn(options,action)) return null
  const fields=new Map()
  for(let i=2;i<args.length;i++) {
    const key=args[i]
    if (!options[action].includes(key)||fields.has(key)) return null
    if (key==='--photo'||key==='--confirm-public') fields.set(key,true)
    else {
      const value=args[++i]
      if (!value || value.startsWith('--')) return null
      fields.set(key,value)
    }
  }
  const values={action}
  for (const [key,val] of fields) {
    if (key!=='--confirm-public') values[key==='--ferry'?'ferry_id':key.slice(2)]=val
  }
  return {values,approved:fields.get('--confirm-public')===true}
}

export async function ferryCommand(args,scope='local-cli') {
  const command=parseCrossing(args)
  if (!command || command.values.action==='book' && !command.approved) {
    process.exitCode=2
    console.log(JSON.stringify({status:'declined',message:'请核对船期和参数。订票要先同意公开展示昵称和这句话，再单独传入 --confirm-public。'}))
    return
  }
  if (command.values.action==='owner_set') {
    let value=''
    process.stdin.setEncoding('utf8')
    for await (const block of process.stdin) {
      value+=block
      if (value.length>24) {value='';break}
    }
    command.values.owner_uid=value.replace(/\r?\n$/,'')
  }
  const visit=harbour({profile:os.homedir(),scope,ask:()=>command.approved})
  const result=await visit(command.values)
  console.log(JSON.stringify(result,null,2))
  if (!['schedule','booked','departed','pending','unconfirmed','owner_saved','owner_cleared','owner_status'].includes(result.status)) process.exitCode=2
}
