import {dayPackFreshness} from './day-pack.js'

// Editor's note, not evidence of a scheduled show, an appearance or attendance.
// Only bridge the official daily feed until its own programme takes precedence.
const yearEnd = {
  from:'2026-12-29', until:'2027-01-01',
  sourceId:'editorial:year-end-2026', text:'小镇正在筹备跨年倒计时。',
}

const stageMain='主线是搭建小麦的晚风舞台'
const publishedStage=f=>f.id==='project:breeze_stage' && f.sourceId==='toy:project:breeze_stage'
const snapshotStage=f=>/^project:\d+$/.test(f.id) && ['breeze_stage','music_stage'].includes(f.sourceId)

export function isMainProject(fact) {
  return fact.kind==='project' && (publishedStage(fact) || snapshotStage(fact)) &&
    fact.text.startsWith(stageMain)
}

export function isPreparation(fact) {
  return fact.kind==='event' && fact.id.startsWith('bulletin:') && fact.sourceId===yearEnd.sourceId
}

function stageText(fact) {
  // Only the two known project records establish work in progress. A chapter,
  // a completed building or a picture of the stage never establishes it.
  const published=publishedStage(fact)
  if (!published && !snapshotStage(fact)) return fact.text
  const text=fact.text
  if (isMainProject(fact)) return text
  if (/暂停|延期|停工|取消|尚未|未开始|并未|已完工|已竣工|已完成|总进度\s*100(?:\.0+)?[%％]/u.test(text)) return null
  const match=published ?
    text.match(/^(?:小麦的?)?晚风舞台仍在建设(?:，当前工序为([^，。]{1,40}))?(?:，|。|$)/u) :
    text.match(/^(?:小麦的?)?晚风舞台正在“([^”]{1,40})”(?:，|。|$)/u)
  if (!match) return null
  const stage=match[1]
  return stage && /^[\p{Script=Han}]{2,16}$/u.test(stage) && stage!=='准备中'
    ? stageMain+'，大家正在'+stage+'。' : stageMain+'。'
}

// Work on a visitor copy only *after* verification. Keep the downloaded bytes,
// publication time, expiry, stories and scene evidence intact in the cache.
export function visitorPack(pack,{official=false,now=Date.now()}={}) {
  const fresh=dayPackFreshness(pack,now)==='current-day'
  const stamp=pack.date.replaceAll('-','')
  const facts=[]
  const inSeason=fresh && pack.date>=yearEnd.from && pack.date<yearEnd.until
  const hasCorrection=pack.facts.some(f=>f?.kind==='event' && /跨年|倒计时/u.test(f.text) &&
    /取消|暂停|延期|改期|推迟|待定|未确认|不再|已结束|已结算/u.test(f.text))
  for (const fact of pack.facts) {
    if (typeof fact?.id!=='string' || typeof fact.text!=='string') continue
    if (fact.kind==='event') {
      if (fact.id.startsWith('calendar:')) {
        const date=fact.id.match(/(\d{8})$/u)?.[1]
        if (date && date!==stamp) continue
      } else if (isPreparation(fact)) {
        // Recompute local notes on every read, including a clock or programme change.
        continue
      } else if (fact.id==='event:status' || fact.sourceId==='toy:event' ||
        /^event:\d+$/.test(fact.sourceId) || /已结算|已过期/u.test(fact.text)) continue
    }
    if (fact.id.startsWith('completion:') || /^toy:completion:/.test(fact.sourceId) ||
        fact.id==='mainline:current' || fact.sourceId==='toy:city-story') continue
    if (fact.kind==='project') {
      const text=stageText(fact)
      if (text) facts.push({...fact,text})
    } else facts.push(fact)
  }
  if (official && inSeason && !hasCorrection &&
      !facts.some(f=>f.kind==='event') && facts.length<12) {
    facts.push({id:'bulletin:year-end-'+stamp,kind:'event',sourceId:yearEnd.sourceId,text:yearEnd.text})
  }
  // A valid pack can contain only a short-lived task. Keep the existing
  // non-empty pack invariant without ever promoting the discarded task.
  if (!facts.length) facts.push({id:'bulletin:empty',kind:'update',sourceId:'local:bulletin',
    text:'这期手记没有可确认的建设或活动消息。'})
  return {...pack,facts}
}
