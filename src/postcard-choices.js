// Listing the catalogue needs only Node. Native rasterisation is deferred until export.
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {canonicalLocation, matchesSceneEnvironment} from './scenic-context.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const sceneCatalogue = JSON.parse(await readFile(path.join(root, 'content', 'share-scenes.json'), 'utf8')).scenes
export const npcPortraits = JSON.parse(await readFile(path.join(root, 'content', 'npc-portraits.json'), 'utf8'))
const sceneLineage = JSON.parse(await readFile(path.join(root, 'content', 'share-scenes-lineage.json'), 'utf8'))
const lineageById = new Map(sceneLineage.map(item => [item.id, item]))
const weatherLabels = {clear: '晴朗', partly_cloudy: '晴间多云', cloudy: '阴天', overcast: '阴天', light_rain: '落雨', rain: '落雨', snow: '落雪', wind: '起风', fog: '有雾', after_rain: '雨后'}
const seasonLabels = {any: '四季', spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季'}
const periodLabels = {any: '任意时段', dawn: '清晨', morning: '上午', noon: '正午', day: '白天', afternoon: '午后', late_day: '午后', dusk: '暮色', evening: '傍晚', blue_hour: '蓝时', night: '夜晚'}

const sceneLocations = {garden: '花圃', stage_gate: '晚风舞台', forest: '林口', farm: '田地', pier: '海边', shore: '海边', beach: '海边', construction: '工地'}
const npcLocations = {whale: '晚风舞台', claude: '花圃', xiaomai: '晚风舞台', gpt: '林口', kimi: '晚风舞台', doubao: '田地', dounai: '花圃', xiaoke: '海边', xiaoqian: '花圃'}
function sceneMatches(scene, place, environment) {
  return canonicalLocation(scene.location) === place && matchesSceneEnvironment(scene, environment)
}

function sceneWeight(scene) {
  return typeof scene.weight === 'number' && Number.isFinite(scene.weight) ? scene.weight : 1
}

function sceneDescription(scene) {
  const published = typeof scene.description === 'string' && scene.description.trim()
    ? scene.description
    : typeof scene.alt === 'string' ? scene.alt : ''
  if (published.trim()) return published.trim().slice(0, 240)
  const conditions = [seasonLabels[scene.season], periodLabels[scene.period], weatherLabels[scene.sky]].filter(Boolean)
  return `${scene.location}的公开 L1 情境画${conditions.length ? `，${conditions.join('、')}` : ''}。`
}

function byCurrentWeight(a, b) {
  return sceneWeight(b) - sceneWeight(a)
}

// The first 18 paintings predate requiredFacts. Their remote PNG descriptors
// omitted the original art fact, even when the bytes were unchanged. Bind this
// information to the image, never just its reusable scene ID.
const legacyArt = new Map(sceneCatalogue.filter(row=>row.fact)
  .flatMap(row=>[row.pngSha256,row.webSha256].map(hash=>[hash,row])))
function bindArtwork(scene) {
  const known=legacyArt.get(scene.sha256)
  if(!known)return {...scene,fact:scene.fact||''}
  return {...scene,location:sceneLocations[known.site],period:known.period,
    neutral:false,season:known.season,sky:known.sky,fact:known.fact}
}
function scenesFor(pack) {
  const scenes = new Map(sceneCatalogue.map(scene => [scene.id, {
    ...scene,
    location: sceneLocations[scene.site],
    fact: scene.fact || '',
    storyIds: scene.storyIds || [],
  }]))
  for (const scene of pack.scenes || []) {
    const original=scenes.get(scene.id)
    // Older local packs tag every preview 'any'. A preview of a known
    // painting is still subject to the painting's location and weather.
    // A newly published descriptor gets its own rules even for the same ID.
    const preview=original && !scene.url && scene.mime==='image/webp'
      && scene.file===original.file && scene.sha256===original.webSha256
    if (preview) {
      scenes.set(scene.id,{...original,alt:scene.alt,storyIds:scene.storyIds||[],weight:scene.weight})
    } else {
      scenes.set(scene.id,bindArtwork(scene))
    }
  }
  return [...scenes.values()]
}

function generalScene(catalogue, environment) {
  const eligible = catalogue.filter(scene => sceneMatches(scene, canonicalLocation(scene.location), environment))
  return eligible.filter(item => !item.neutral).sort(byCurrentWeight)[0]
    || eligible.filter(item => item.neutral).sort(byCurrentWeight)[0]
}

class NoMatchingPostcardScene extends Error {}

export function selectPostcardScene(pack, tour, {sceneId, location, npcId = 'none'} = {}) {
  const environment = pack.environment || {}
  const catalogue = scenesFor(pack)
  const publicStory = tour.experience.publicStory
  const requested = sceneId ? catalogue.find(item => item.id === sceneId) : null
  if (sceneId && !requested) throw new Error(`未知公开 CG 场景：${sceneId}`)
  const townWideStory = publicStory?.location === '鲸鲸小镇'
  const requestedPlace = location || requested?.location || (townWideStory ? undefined : publicStory?.location)
    || (Object.hasOwn(npcLocations,npcId) ? npcLocations[npcId] : undefined)
    || (!townWideStory && tour.experience.stops?.[0]?.location) || '海边'
  const place = canonicalLocation(requestedPlace)
  const candidates = catalogue.filter(scene => canonicalLocation(scene.location) === place)
  const contextual = candidates.filter(scene => sceneMatches(scene, place, environment))
  const neutral = contextual.filter(item => item.neutral && !item.fact).sort(byCurrentWeight)[0]
  const notices = []
  let scene
  let selectionReason

  if (requested && sceneMatches(requested, place, environment)) {
    scene = requested
    selectionReason = 'explicit'
  } else if (!sceneId && publicStory) {
    const related = contextual.filter(item => publicStory.sceneIds.includes(item.id)).sort(byCurrentWeight)
    scene = related.find(item => !item.neutral) || related[0]
    selectionReason = scene ? 'story' : undefined
    if (publicStory.sceneIds.length && !scene) notices.push('故事关联 CG 与本次地点、季节、昼夜或天气不符，未强行使用。')
  }

  if (!scene && !sceneId && !(publicStory && publicStory.sceneIds.length)) {
    scene = contextual.filter(item => !item.neutral).sort(byCurrentWeight)[0]
    selectionReason = scene ? 'contextual' : selectionReason
  }
  if (!scene && neutral) {
    if (sceneId) notices.push(`指定 CG ${sceneId} 与本次地点、季节、昼夜或天气不符，已回退到同地点中性近景 ${neutral.id}。`)
    scene = neutral
    selectionReason = 'neutral-fallback'
  }
  if (!scene && sceneId) {
    scene = contextual.find(item => !item.neutral)
    selectionReason = scene ? 'contextual-fallback' : selectionReason
  }
  if (!scene && townWideStory && !location && !sceneId && npcId === 'none') {
    scene = generalScene(catalogue, environment)
    selectionReason = scene ? 'current-public-weight' : selectionReason
  }
  if (!scene) throw new NoMatchingPostcardScene(`当前缺少匹配画面：${requestedPlace} 没有符合本次季节、昼夜与有效天气观测的公开 CG，也没有登记中性近景。`)
  return {
    stop: {location: selectionReason === 'current-public-weight' ? scene.location : requestedPlace},
    scene,
    environment,
    selectionReason,
    requestedSceneId: sceneId || null,
    notices,
  }
}

// For a chosen itinerary, use the very same selector as the actual render.
// A town-wide suggestion remains available only before a place is chosen.
export function recommendTourScene(pack, tour, {sceneId, location, npcId} = {}) {
  let selection
  try {
    selection = selectPostcardScene(pack, tour, {sceneId, location, npcId})
  } catch (error) {
    if (error instanceof NoMatchingPostcardScene) return null
    throw error
  }
  const {scene, stop, selectionReason, notices} = selection
  const story = tour.experience.publicStory
  return {
    sceneId: scene.id, location: stop.location, description: sceneDescription(scene),
    weight: sceneWeight(scene), reason: selectionReason, notices,
    storyId: story?.sceneIds?.includes(scene.id) ? story.id : null,
  }
}

export function recommendPostcardScene(pack, {location, storyId} = {}) {
  const stories = [...(pack.stories || [])].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  const publicStory = storyId ? stories.find(story => story.id === storyId) : stories[0]
  if (publicStory || location) {
    let selection
    try {
      selection = selectPostcardScene(pack, {experience: {...(publicStory ? {publicStory} : {})}}, {location})
    } catch (error) {
      if (!(error instanceof NoMatchingPostcardScene)) throw error
      if (location || storyId) return null
    }
    if (selection) {
      return {
        sceneId: selection.scene.id,
        description: sceneDescription(selection.scene),
        weight: sceneWeight(selection.scene),
        location: selection.stop.location,
        reason: selection.selectionReason,
        storyId: publicStory?.location === '鲸鲸小镇' ? null : publicStory?.id || null,
        notices: selection.notices,
      }
    }
  }
  const environment = pack.environment || {}
  const scene = generalScene(scenesFor(pack), environment)
  if (!scene) return null
  return {
    sceneId: scene.id,
    description: sceneDescription(scene),
    weight: sceneWeight(scene),
    location: scene.location,
    reason: 'current-public-weight',
    storyId: null,
    notices: [],
  }
}

// The wide winter paintings have a different framing from the path
// close-ups. Keep the subject legible even in a small chat preview.
// This is a fallback for the approved set only. Explicit pixel sizes win.
export function postcardScale(scene) {
  const scale = scene.characterScale ?? 5
  if (scene.id.startsWith('postcard-winter-cg-') && scale >= 1 && scale <= 1.25) {
    const depth = scene.ownerFoot?.[1] ?? .85
    return Math.round(scale * (depth < .75 ? 3.25 : 4) * 4) / 4
  }
  return scale
}

export function postcardSceneChoices(pack = {}) {
  return scenesFor(pack).map(scene => ({
    id: scene.id,
    site: scene.site,
    season: scene.season,
    period: scene.period,
    sky: scene.sky,
    fact: scene.fact,
    neutral: scene.neutral,
    ownerFoot: scene.ownerFoot,
    npcFoot: scene.npcFoot || scene.petFoot,
    location: scene.location,
    description: sceneDescription(scene),
    weight: sceneWeight(scene),
    storyIds: scene.storyIds || [],
    file: scene.file,
    url: scene.url,
    width: scene.width || 480,
    height: scene.height || 270,
    foregroundSafeRect: scene.foregroundSafeRect || lineageById.get(scene.id)?.foregroundSafeRect || null,
    characterScale: postcardScale(scene),
    matchesEnvironment: matchesSceneEnvironment(scene, pack.environment),
    ...(scene.sourcePeriod ? {sourcePeriod: scene.sourcePeriod} : {}),
    ...(scene.requiredFacts ? {requiredFacts: [...scene.requiredFacts]} : {}),
  }))
}

export function postcardNpcChoices() {
  return Object.entries(npcPortraits).map(([id, value]) => ({id, name: value.name}))
}
