// The standalone Skill has its own local appearance. Neither a DSH profile
// nor the tickets directory is touched when the traveller changes clothes.
import {createHash, randomInt, randomUUID} from 'node:crypto'
import {lstat, mkdir, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {characterChoices, postcardCharacter} from './identity.js'

const home=os.homedir()
const profile=process.env.WHALE_TRAVEL_PROFILE || 'local-cli'
if (!profile.trim() || profile.length>512) throw new Error('请检查本机旅行配置。')
const scope=createHash('sha256').update(profile).digest('hex')
export const localScope=profile==='local-cli' ? profile : 'skill:'+scope
const directory=path.join(home, '.whale-town-visit', 'standalone', scope)
const file=path.join(directory,'preferences.json')
export const cacheDir=path.join(directory,'cache')
const normal={version:1, characterId:'V046', cardStyle:'dsh', includeQRCodes:false,
  customCharacterData:'', ambient:true, visitProbability:.2, ferry:'ask'}
const guard=(condition,message='本机旅行设置无法读取，请检查文件或重置旅行偏好。')=>{
  if (!condition) throw new Error(message)
}
const privateFile=entry=>process.platform==='win32' || ((entry.mode&0o077)===0 &&
  (typeof process.getuid!=='function'||entry.uid===process.getuid()))

async function checkDir(create) {
  let current=home
  for (const name of ['.whale-town-visit','standalone',scope]) {
    current=path.join(current,name)
    if (create) {
      try { await mkdir(current,{mode:0o700}) } catch (err) { if (err.code!=='EEXIST') throw err }
    }
    let entry
    try { entry=await lstat(current) } catch (err) { if(!create && err.code==='ENOENT')return false;throw err }
    guard(entry.isDirectory() && !entry.isSymbolicLink() && (name==='.whale-town-visit'||privateFile(entry)))
  }
  return true
}

function validate(value) {
  guard(value && value.version===1 && Object.keys(value).every(key=>Object.hasOwn(normal,key)))
  guard(typeof value.characterId==='string' && characterChoices().some(item=>item.id===value.characterId))
  guard(['dsh','scenic','postmark','midnight'].includes(value.cardStyle),'版式可选 auto、scenic、postmark 或 midnight。')
  guard(typeof value.includeQRCodes==='boolean' && typeof value.ambient==='boolean')
  guard(['ask','off','on'].includes(value.ferry),'轮渡可选 ask、off 或 on。')
  guard(Number.isFinite(value.visitProbability) && value.visitProbability>=0 && value.visitProbability<=1,
    '已有回合的邀请概率请填写 0 到 1。')
  guard(typeof value.customCharacterData==='string' && value.customCharacterData.length<=2800000 &&
    (!value.customCharacterData || /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value.customCharacterData)))
  return value
}

export async function readSettings() {
  if (await checkDir(false)) {
    try {
      const info=await lstat(file)
      guard(info.isFile() && !info.isSymbolicLink() && info.nlink===1 && privateFile(info) && info.size<=2810000)
      return validate(JSON.parse(await readFile(file,'utf8')))
    } catch (error) {
      if (error.code!=='ENOENT') throw new Error('无法读取当前旅行设置。请核对本机权限或运行 settings reset。')
    }
  }
  return {...normal}
}

export async function saveSettings(value) {
  await checkDir(true)
  validate(value)
  const tmp=path.join(directory,'.'+randomUUID()+'.tmp')
  try {
    await writeFile(tmp,JSON.stringify(value)+'\n',{flag:'wx',mode:0o600})
    await rename(tmp,file)
  } finally {
    await rm(tmp,{force:true})
  }
}

export async function resetSettings() {
  if (await checkDir(false)) await rm(file,{force:true})
  return {...normal}
}

export async function localCache() {
  await checkDir(true)
  try {await mkdir(cacheDir,{mode:0o700})} catch (error) { if(error.code!=='EEXIST') throw error }
  const info=await lstat(cacheDir)
  guard(info.isDirectory() && !info.isSymbolicLink() && privateFile(info))
  return cacheDir
}

export function publicSettings(value) {
  const {customCharacterData,...visible}=value
  return {...visible, customCharacter:Boolean(customCharacterData), cardStyle:value.cardStyle==='dsh'?'auto':value.cardStyle}
}

export function toggle(text) {
  guard(['on','off'].includes(text),'开关可选 on 或 off。')
  return text==='on'
}

export async function customPng(filename) {
  if (filename==='none') return ''
  const info=await lstat(filename)
  guard(info.isFile()&&!info.isSymbolicLink()&&info.size>0&&info.size<=512*1024&&/\.png$/i.test(filename),
    '请选本机的透明 PNG，文件不超过 512 KB。')
  const bytes=await readFile(filename)
  guard(bytes.length<=512*1024,'自选小人需小于 512 KB。')
  const {avatarData}=await import('./postcard.js')
  return avatarData(bytes)
}

export function choose(current,flags) {
  let id=flags.character||current.characterId
  if (flags['change-character'] && !flags.character) {
    const others=characterChoices().filter(x=>x.id!==id)
    id=others[randomInt(others.length)].id
  }
  return postcardCharacter(id)
}

export async function preferences(current,flags) {
  const result={...current}
  if (flags.character || flags['change-character']) result.characterId=choose(current,flags).id
  if (flags.style) result.cardStyle=flags.style==='auto'?'dsh':flags.style
  if (flags.qr) result.includeQRCodes=toggle(flags.qr)
  if (flags.ambient) result.ambient=toggle(flags.ambient)
  if (flags.probability) result.visitProbability=Number(flags.probability)
  if (flags.ferry) result.ferry=flags.ferry
  if (flags.custom) result.customCharacterData=await customPng(flags.custom)
  return validate(result)
}


// At most one short-lived date marker in this agent's private cache.
export async function firstOffer(date) {
  const cache=await localCache()
  const marker='invited-'+date
  const rows=(await readdir(cache)).filter(n=>/^invited-\d{4}-\d{2}-\d{2}$/.test(n))
  if(rows.some(n=>n>=marker)) return false
  try { await writeFile(path.join(cache,marker),date,{mode:0o600,flag:'wx'}) }
  catch(error) { if (error.code==='EEXIST') return false;throw error }
  for (const old of rows) await rm(path.join(cache,old),{force:true})
  return true
}
