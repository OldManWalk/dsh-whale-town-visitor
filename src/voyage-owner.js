// One local owner per existing private traveller scope. No nickname lookup.
import {createHash,randomBytes} from 'node:crypto'
import {lstat,readFile,unlink} from 'node:fs/promises'
import path from 'node:path'

const digest = value => createHash('sha256').update(value,'utf8').digest('hex')
const hex = value => typeof value==='string' && /^[0-9a-f]{64}$/.test(value)
const actorPattern = /^bili-[0-9a-f]{32}$/
const file = dir => path.join(dir,'travel-owner.json')
const failure = () => new Error('invalid local travel profile')
const prefix = 'whale-town-ferry/1\0'

function actorFor(uid,room) {
  if (typeof uid!=='string'||!/^[1-9][0-9]{0,18}$/.test(uid)||BigInt(uid)>9223372036854775807n ||
      !/^[1-9][0-9]{0,18}$/.test(room)) return null
  return 'bili-'+digest(room+'\0web-uid:'+uid).slice(0,32)
}

export async function readOwner(dir) {
  if (!dir) return null
  const target=file(dir)
  let meta
  try { meta=await lstat(target) }
  catch (error) { if(error.code==='ENOENT')return null; throw error }
  if (!meta.isFile()||meta.isSymbolicLink()||meta.nlink!==1||meta.size>300||
      process.platform!=='win32' && (meta.mode&0o077)!==0) throw failure()
  const row=JSON.parse(await readFile(target,'utf8'))
  if (row?.version!==1||typeof row.actor!=='string'||!actorPattern.test(row.actor)||!hex(row.badge)||
      Object.keys(row).length!==3) throw failure()
  return row
}

export async function editOwner(dir,args,room,save) {
  if (args.action==='owner_clear') {
    if (dir) await unlink(file(dir)).catch(error=>{if (error.code!=='ENOENT') throw error})
    return {status:'owner_cleared',message:'已忘记这份同行设置。已经订好的船票仍按原约定。'}
  }
  const previous=await readOwner(dir)
  if (args.action==='owner_status') return {status:'owner_status',configured:!!previous,
    message:previous?'已经记得这位同行的朋友。':'还没有设置同行。'}
  const actor=actorFor(args.owner_uid,room)
  if (!actor) return {status:'invalid_owner',message:'请主人私下给出自己的 B 站数字 UID。昵称不用于认人。'}
  if (previous?.actor!==actor) {
    await save(file(dir),JSON.stringify({version:1,actor,badge:randomBytes(32).toString('hex')}))
  }
  return {status:'owner_saved',message:'我记住啦。下次订票，先看看那班船能不能一起出镜。'}
}

export function companionFor(row,sailing) {
  if (!row) return null
  return {visit:digest(prefix+sailing+'\0'+row.actor),badge:row.badge}
}

export function validCompanion(row) {
  return row && typeof row==='object' && hex(row.visit) && hex(row.badge) && Object.keys(row).length===2
}
