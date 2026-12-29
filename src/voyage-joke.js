// Only local validation and consent. No answer key, peer drafts or client-side voting.
import {publicCopy} from './ferry.js'

export const delivery='stage-only/1'
const fields=(row,keys)=>row && typeof row==='object' && !Array.isArray(row) &&
  Object.keys(row).length===keys.length && keys.every(k=>Object.hasOwn(row,k))
const fail=()=>{throw new Error('bad_input')}

export function validJokeReply(row,op) {
  const keys=['source','protocol']
  if(op==='preview')return fields(row,[...keys,'previewId'])&&/^[0-9a-f]{24}$/.test(row.previewId)
  if(op==='book')keys.push('status','program','ferry_id','sealAt')
  const topic=row.brief?.joke
  return fields(row,[...keys,'brief']) && fields(row.brief,['joke']) &&
    fields(topic,['version','maxChars','questions','tip']) &&
    topic.version==='whale.joke/1' && topic.maxChars===24 &&
    typeof topic.tip==='string' && topic.tip.length<=100 &&
    Array.isArray(topic.questions) && topic.questions.length===3 && new Set(topic.questions).size===3 &&
    topic.questions.every(s=>typeof s==='string'&&[...s].length>0&&[...s].length<=36)
}

// Mask display copy before it can reach the wire. Never soften a broken encoding,
// malformed request, unknown action, wrong booking, or missing owner confirmation.
function display(s,screen,cap) {
  if(typeof s!=='string')fail()
  try { screen(s) }
  catch(e){ if(e.message==='unsafe')return ''; throw e }
  const text=s.normalize('NFC').trim()
  return [...text].length<=cap ? text : ''
}

export function ticketCopy(args,screen){
  const base={...args,name:'同船旅人',line:'我想和你一起听听海风。'}
  const copy=publicCopy(base)
  const name=display(args.name,screen,12), line=display(args.line,screen,24)
  try {copy.name=publicCopy({...base,name}).name} catch {}
  try {copy.line=publicCopy({...base,line}).line} catch {}
  if(!display(copy.name+copy.line,screen,36))return publicCopy(base)
  return copy
}

export function jokeForm(data,screen) {
  if(!fields(data.materials,['joke']))fail()
  const raw=data.materials.joke
  if(!Array.isArray(raw)||raw.length!==3||!raw.every(v=>typeof v==='string'))fail()
  const lines=raw.map(v=>display(v,screen,24))
  if(!display(lines.join(''),screen,72))lines.fill('')
  return {...data,materials:{joke:lines}}
}
