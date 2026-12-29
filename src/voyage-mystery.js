// Both entry points consume the same private three-question brief.
// Keep the judge's identities, role metadata and other answers out of model context.
import {caseQuestions} from './voyage-programs.js'

const exactKeys=(row,keys)=>row && typeof row==='object' && !Array.isArray(row) &&
  Object.keys(row).length===keys.length && keys.every(k=>Object.hasOwn(row,k))
const answer=s=>typeof s==='string'&&[...s].length>=5&&[...s].length<=30
const moves=new Set(['peek','fold','share','count','crumb'])
const trustedLine=row=>exactKeys(row,['text','move'])&&answer(row.text)&&moves.has(row.move)

export function blindResponse(data,op) {
  if(!data||typeof data!=='object')return false
  if(/"(?:role|roles|seat|trickster|tricksters|detective|different|odd|common|otherWord|isSpy|team|cast_scripts|envelopes)"\s*:/i.test(JSON.stringify(data)))return false
  if(op==='book'||op==='prepare'){
    const clue=data.brief?.case, sample=data.examples?.case
    return !!(exactKeys(clue,['hint','questions','rounds','word']) &&
      typeof clue.word==='string' && /^[\p{Script=Han}]{1,8}$/u.test(clue.word) &&
      typeof clue.hint==='string' && clue.rounds===8 &&
      JSON.stringify(clue.questions)===JSON.stringify(caseQuestions) &&
      Array.isArray(sample) && sample.length===3 && sample.every(s=>answer(s)&&!s.includes(clue.word)))
  }
  if(op==='preview'){
    return [data.proposed,data.fallback].every(sheet=>{
      const rows=sheet?.materials?.case
      return Array.isArray(rows)&&rows.length===8&&rows.every(trustedLine)
    })
  }
  return op==='submit'
}

export function checkSheet(sheet){
  const lines=sheet?.materials?.case
  if(!Array.isArray(lines))return JSON.stringify(sheet)
  const {case:_,...other}=sheet.materials
  const pairs=lines.map((r,i)=>(i+1)+'  '+caseQuestions[i]+'  '+r.text+' 〔'+r.move+'〕')
  return ['谁是卧底 · 每轮一句 · 内容只读',...pairs,'其余公开内容和计划',JSON.stringify({...sheet,materials:other})].join('\n')
}
