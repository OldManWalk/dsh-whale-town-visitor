import { createHash } from 'node:crypto'
import {readFile, stat} from 'node:fs/promises'
import {published, atomicJson} from './publication.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {DEFAULT_PACK_URL} from './public-sources.js'
import {isAttestedSceneList, isSceneFactList, sameSolarDay, validateSceneConditions} from './scenic-context.js'

const CN_OFFSET_MS = 8 * 60 * 60 * 1000
const FORBIDDEN_KEYS = new Set([
  'authorization', 'cookie', 'cookies', 'token', 'tokens', 'apikey', 'apitoken',
  'secret', 'credential', 'credentials', 'liveactor', 'clienttoken', 'sessionid',
  'residents', 'leaderboard', 'points', 'points_ledger', 'activity_intervals',
  'comments', 'rawcomments', 'rawsnapshot', 'database', 'sqlite',
])

function cleanText(value, limit = 240) {
  if (typeof value !== 'string') return ''
  return [...value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()]
    .slice(0, limit).join('')
}

function iso(ms) {
  return new Date(ms).toISOString()
}

function dateKey(ms) {
  return new Date(ms + CN_OFFSET_MS).toISOString().slice(0, 10)
}

function nextCnMidnight(ms) {
  const shifted = new Date(ms + CN_OFFSET_MS)
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + 1) - CN_OFFSET_MS
}

function sourceMs(snapshot) {
  if (Number.isInteger(snapshot?.serverTime)) return snapshot.serverTime
  const parsed = Date.parse(snapshot?.town?.updatedAt || '')
  if (Number.isFinite(parsed)) return parsed
  throw new Error('公开快照缺少有效时间。')
}

function percent(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
    ? Math.round(value * 100) / 100
    : null
}

function environmentFor(town) {
  const weather = town.weather || {}
  const sceneFacts = weather.observationStatus === 'fresh' && Number.isInteger(weather.observedAtMs)
    && town.sceneryObservedAtMs === weather.observedAtMs && isSceneFactList(town.sceneryFacts)
    ? {sceneryFacts: town.sceneryFacts.slice(), sceneryObservedAtMs: town.sceneryObservedAtMs,
      ...(isAttestedSceneList(town.sceneryAttestedIds) && Number.isSafeInteger(town.sceneryCapturedAtMs)
        ? {sceneryAttestedIds: town.sceneryAttestedIds.slice(), sceneryCapturedAtMs: town.sceneryCapturedAtMs} : {})} : {}
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  const phases = ['dawn', 'morning', 'day', 'late_day', 'dusk', 'night']
  const skies = {
    clear: 'clear', sunny: 'clear', cloudy: 'overcast', overcast: 'overcast',
    light_rain: 'light_rain', drizzle: 'light_rain', rain: 'light_rain',
    snow: 'snow', light_snow: 'snow', wind: 'wind', windy: 'wind', mist: 'fog', fog: 'fog',
  }
  return {
    ...(seasons.includes(weather.season) ? {season: weather.season} : {}),
    ...(phases.includes(weather.phase) ? {phase: weather.phase} : {}),
    ...(skies[weather.code] ? {sky: skies[weather.code]} : {}),
    ...(weather.observationStatus === 'fresh' && Number.isInteger(weather.observedAtMs)
      ? {observationStatus: 'fresh', observedAtMs: weather.observedAtMs}
      : {observationStatus: 'unavailable'}),
    ...(sameSolarDay(town.solarAtMs, town.sunsetAtMs)
      ? {solarAtMs: town.solarAtMs, sunsetAtMs: town.sunsetAtMs} : {}),
    ...sceneFacts,
  }
}

function weatherFact(town, revision) {
  const weather = town.weather || {}
  const pieces = [`今天小镇${cleanText(weather.label, 24) || '天气待观测'}`]
  const seasons = {spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季'}
  if (seasons[weather.season]) pieces.push(seasons[weather.season])
  if (typeof weather.temperatureC === 'number') pieces.push(`气温约 ${weather.temperatureC}°C`)
  return {id: `weather:${revision}`, kind: 'weather', text: `${pieces.join('，')}。`, sourceId: `snapshot:${revision}`}
}

function projectFact(town, revision) {
  const notice = town.constructionNotice || {}
  const project = town.project || {}
  const name = cleanText(notice.projectName || project.name, 80)
  if (!name) return null
  const stage = cleanText(notice.stage || project.stage, 40)
  const stagePercent = percent(notice.stagePercent)
  const overallPercent = percent(notice.percent)
  const number = notice.stageNumber
  let text = `${name}正在“${stage || '准备中'}”`
  if (number && stagePercent !== null) text += `，第 ${number} 阶段完成 ${stagePercent}%`
  else if (overallPercent !== null) text += `，总进度 ${overallPercent}%`
  return {id: `project:${revision}`, kind: 'project', text: `${text}。`, sourceId: cleanText(project.id || 'breeze_stage', 80)}
}

function eventFact(town, revision) {
  const event = town.event || {}
  const program = town.program || {}
  if (['upcoming', 'countdown'].includes(program.state) && cleanText(program.title, 80)) {
    return {
      id: `event:${revision}`,
      kind: 'event',
      text: `接下来的公开活动是“${cleanText(program.title, 80)}”，${cleanText(program.hint, 100) || '到点可以来直播间看看'}。`,
      sourceId: `program:${revision}`,
    }
  }
  if (event.state && !['idle', 'settled'].includes(event.state) && cleanText(event.title, 80)) {
    return {
      id: `event:${revision}`,
      kind: 'event',
      text: `小镇当前正在发生“${cleanText(event.title, 80)}”。`,
      sourceId: `event:${revision}`,
    }
  }
  return null
}

function sceneryFact(town, revision) {
  const scenery = town.sceneryChange || {}
  const sites = {garden: '花圃', farm: '田地', flags: '广场', shore: '海边', rest: '长椅'}
  const label = cleanText(scenery.label, 40)
  if (!label || !sites[scenery.site]) return null
  return {id: `scenery:${revision}`, kind: 'scenery', text: `${sites[scenery.site]}当前的“${label}”值得看看。`, sourceId: `scenery:${revision}`}
}

function updateFact(town, revision) {
  const title = cleanText(town.constructionNotice?.story?.title, 100)
  if (!title) return null
  return {id: `update:${revision}`, kind: 'update', text: `最近的小镇故事是《${title}》。`, sourceId: `story:${revision}`}
}

export function buildDayPack(snapshot, {npcs, scenes = {}} = {}) {
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.town) throw new Error('需要公开的小镇快照。')
  if (!Array.isArray(npcs)) throw new Error('需要公开 NPC 内容。')
  const town = snapshot.town
  const generatedMs = sourceMs(snapshot)
  const revision = Number.isInteger(snapshot.revision) ? snapshot.revision : (town.revision_source || 0)
  const facts = [weatherFact(town, revision), eventFact(town, revision), projectFact(town, revision), sceneryFact(town, revision), updateFact(town, revision)]
    .filter(Boolean).slice(0, 8)
  const pack = {
    schemaVersion: 'town-day-pack.v2',
    date: dateKey(generatedMs),
    generatedAt: iso(generatedMs),
    validUntil: iso(nextCnMidnight(generatedMs)),
    worldRevision: revision,
    environment: environmentFor(town),
    town: {
      name: '鲸鲸小镇',
      toyUrl: 'https://www.bilibili.com/toy/whale-town-pomodoro/index.html',
      liveUrl: 'https://live.bilibili.com/1886949686',
    },
    facts,
    npcs: npcs.map(npc => ({
      id: cleanText(npc.id, 40), name: cleanText(npc.name, 40), location: cleanText(npc.location, 60),
      interest: cleanText(npc.interest, 120), story: cleanText(npc.story, 300),
    })),
    stories: [],
    npcMoments: [],
    scenes: Object.entries(scenes).map(([location, scene]) => {
      const file = cleanText(scene.file, 120)
      const id = file.replace(/\.[a-f0-9]{10}\.webp$/, '')
      if (!id || id === file) throw new Error(`公开 CG 文件名不符合 v2 规范：${file}`)
      return {
        id,
        file,
        alt: cleanText(scene.alt, 120),
        sha256: cleanText(scene.sha256, 64),
        mime: 'image/webp',
        width: 480,
        height: 270,
        location,
        season: 'any',
        period: 'any',
        sky: 'any',
        neutral: true,
        ownerFoot: [0.5, 0.85],
        npcFoot: [0.65, 0.85],
        storyIds: [],
      }
    }),
  }
  validateDayPack(pack)
  return pack
}

function scanForbidden(value, path = '$') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanForbidden(item, `${path}[${index}]`))
    return
  }
  if (!value || typeof value !== 'object') return
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key.toLowerCase())) throw new Error(`内容包含禁止公开的字段：${path}.${key}`)
    scanForbidden(child, `${path}.${key}`)
  }
}

function uniqueById(rows, label) {
  const index = new Map(rows.map(row => [row?.id, row]))
  if (index.size !== rows.length || index.has(undefined) || index.has('')) throw new Error(`${label}编号为空或重复。`)
  return index
}

function validInstant(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function validateV2(pack, npcIds) {
  if (!Array.isArray(pack.stories) || !Array.isArray(pack.npcMoments) || !Array.isArray(pack.scenes)) {
    throw new Error('v2 内容包缺少故事、NPC 近况或 CG 清单。')
  }
  const stories = uniqueById(pack.stories, '故事')
  const moments = uniqueById(pack.npcMoments, 'NPC 近况')
  const scenes = uniqueById(pack.scenes, 'CG')
  for (const story of pack.stories) {
    if (!story.title || !story.summary || !story.location || !['upcoming', 'active', 'settled'].includes(story.status)) {
      throw new Error(`故事字段不完整：${story.id}`)
    }
    if (!validInstant(story.publishedAt) || (story.occurredAt && !validInstant(story.occurredAt))) throw new Error(`故事时间无效：${story.id}`)
    if (!Array.isArray(story.npcIds) || !Array.isArray(story.sceneIds) || !story.sourceId) throw new Error(`故事引用不完整：${story.id}`)
    if (story.npcIds.some(id => !npcIds.has(id))) throw new Error(`故事引用未知 NPC：${story.id}`)
    if (story.sceneIds.some(id => !scenes.has(id))) throw new Error(`故事引用未知 CG：${story.id}`)
  }
  for (const moment of moments.values()) {
    const story = stories.get(moment.storyId)
    if (!story || !npcIds.has(moment.npcId) || story.status === 'upcoming' || !story.npcIds.includes(moment.npcId)) {
      throw new Error(`NPC 近况缺少已发生的公开故事：${moment.id}`)
    }
    if (!moment.text || !moment.location || !validInstant(moment.happenedAt)) throw new Error(`NPC 近况字段不完整：${moment.id}`)
  }
  for (const scene of pack.scenes) {
    if ((!scene.file && !scene.url) || (scene.file && !/^[a-z0-9][a-z0-9_.-]{0,119}\.(png|webp)$/.test(scene.file))) {
      throw new Error(`CG 素材入口无效：${scene.id}`)
    }
    if (scene.url && !/^https:\/\/[^\s]+$/.test(scene.url)) throw new Error(`CG 必须使用 HTTPS：${scene.id}`)
    if (!/^[a-f0-9]{64}$/.test(scene.sha256 || '') || !['image/png', 'image/webp'].includes(scene.mime)) {
      throw new Error(`CG 哈希或格式无效：${scene.id}`)
    }
    if (!Number.isInteger(scene.width) || !Number.isInteger(scene.height) || scene.width <= 0 || scene.height <= 0) {
      throw new Error(`CG 尺寸无效：${scene.id}`)
    }
    if (!scene.location || !Array.isArray(scene.storyIds) || scene.storyIds.some(id => !stories.has(id))) {
      throw new Error(`CG 故事引用无效：${scene.id}`)
    }
    if (scene.weight !== undefined && (typeof scene.weight !== 'number' || !Number.isFinite(scene.weight) || scene.weight < 0 || scene.weight > 1000)) throw new Error(`CG 推荐权重无效：${scene.id}`)
    for (const key of ['description', 'alt']) {
      if (scene[key] !== undefined && (typeof scene[key] !== 'string' || scene[key].length > 240)) throw new Error(`CG 图片描述无效：${scene.id}`)
    }
    for (const foot of [scene.ownerFoot, scene.npcFoot]) {
      if (!Array.isArray(foot) || foot.length !== 2 || foot.some(value => typeof value !== 'number' || value < 0 || value > 1)) {
        throw new Error(`CG 站位无效：${scene.id}`)
      }
    }
    if (scene.season !== 'any' && !['spring', 'summer', 'autumn', 'winter'].includes(scene.season)) throw new Error(`CG 季节无效：${scene.id}`)
    if (scene.period !== 'any' && !['dawn', 'morning', 'noon', 'day', 'afternoon', 'late_day', 'dusk', 'evening', 'blue_hour', 'night'].includes(scene.period)) throw new Error(`CG 时段无效：${scene.id}`)
    if (scene.sky !== 'any' && !['clear', 'partly_cloudy', 'cloudy', 'overcast', 'light_rain', 'rain', 'snow', 'wind', 'fog', 'after_rain'].includes(scene.sky)) {
      throw new Error(`CG 天气无效：${scene.id}`)
    }
    validateSceneConditions(scene)
  }
  for (const story of pack.stories) {
    if (story.sceneIds.some(id => !scenes.get(id).storyIds.includes(story.id))) throw new Error(`故事与 CG 引用不一致：${story.id}`)
  }
  for (const scene of pack.scenes) {
    if (scene.storyIds.some(id => !stories.get(id).sceneIds.includes(scene.id))) throw new Error(`CG 与故事引用不一致：${scene.id}`)
  }
}

export function validateDayPack(pack) {
  if (!pack || typeof pack !== 'object') throw new Error('内容包不是对象。')
  scanForbidden(pack)
  if (pack.schemaVersion !== 'town-day-pack.v2') throw new Error('内容包版本不正确，只支持 town-day-pack.v2。')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pack.date || '')) throw new Error('内容包日期不正确。')
  const generated = Date.parse(pack.generatedAt)
  const validUntil = Date.parse(pack.validUntil)
  if (!Number.isFinite(generated) || !Number.isFinite(validUntil) || validUntil <= generated) {
    throw new Error('内容包有效期不正确。')
  }
  if (!Number.isInteger(pack.worldRevision) || pack.worldRevision < 0) throw new Error('主线修订号不正确。')
  if (pack.environment) {
    const {season, phase, sky, observationStatus, observedAtMs, sceneryFacts, sceneryObservedAtMs, sceneryAttestedIds, sceneryCapturedAtMs, solarAtMs, sunsetAtMs} = pack.environment
    if (season && !['spring', 'summer', 'autumn', 'winter'].includes(season)) throw new Error('公开季节无效。')
    if (phase && !['dawn', 'morning', 'day', 'late_day', 'dusk', 'night'].includes(phase)) throw new Error('公开昼夜阶段无效。')
    if (sky && !['clear', 'partly_cloudy', 'overcast', 'light_rain', 'rain', 'snow', 'wind', 'fog'].includes(sky)) throw new Error('公开天气类型无效。')
    if (!['fresh', 'unavailable'].includes(observationStatus)) throw new Error('天气观测状态无效。')
    if (observationStatus === 'fresh' && (!Number.isInteger(observedAtMs) || observedAtMs <= 0)) throw new Error('天气观测时间无效。')
    if ((sceneryFacts !== undefined || sceneryObservedAtMs !== undefined)
        && (observationStatus !== 'fresh' || !isSceneFactList(sceneryFacts) || sceneryObservedAtMs !== observedAtMs)) {
      throw new Error('CG 实况条件须来自同一份有效的天气观测。')
    }
    if ((sceneryAttestedIds !== undefined || sceneryCapturedAtMs !== undefined)
        && (!isAttestedSceneList(sceneryAttestedIds) || !isSceneFactList(sceneryFacts)
          || !Number.isSafeInteger(sceneryCapturedAtMs) || sceneryCapturedAtMs < observedAtMs)) {
      throw new Error('CG 实况缺少同一机位的观察回执。')
    }
    if ((solarAtMs !== undefined || sunsetAtMs !== undefined) && !sameSolarDay(solarAtMs, sunsetAtMs)) {
      throw new Error('日照观测和日落须属于同一个北京时间日期。')
    }
  }
  if (pack.town?.name !== '鲸鲸小镇') throw new Error('小镇名称不正确。')
  for (const key of ['toyUrl', 'liveUrl']) {
    if (!/^https:\/\//.test(pack.town?.[key] || '')) throw new Error(`入口 ${key} 必须是 HTTPS。`)
  }
  if (!Array.isArray(pack.facts) || pack.facts.length === 0) throw new Error('内容包没有可讲述的真实事实。')
  if (!Array.isArray(pack.npcs)) throw new Error('NPC 缺失。')
  const npcIds = uniqueById(pack.npcs, 'NPC')
  const routeIds = new Set()
  for (const route of pack.routes || []) {
    if (!route.id || routeIds.has(route.id) || !Array.isArray(route.stops) || route.stops.length === 0) {
      throw new Error('路线为空或重复。')
    }
    routeIds.add(route.id)
    for (const stop of route.stops) {
      if (!stop.location || !stop.title || !stop.action) throw new Error('路线站点不完整。')
      if (stop.npcId && !npcIds.has(stop.npcId)) throw new Error(`路线引用未知 NPC：${stop.npcId}`)
      if (stop.scene && (!/^[A-Za-z0-9._-]+$/.test(stop.scene.file) || !/^[a-f0-9]{64}$/.test(stop.scene.sha256))) {
        throw new Error('场景资源路径或哈希无效。')
      }
    }
  }
  validateV2(pack, npcIds)
  return true
}

export function packDigest(pack) {
  return createHash('sha256').update(JSON.stringify(pack)).digest('hex')
}

export function latestPointer(pack, serialized = JSON.stringify(pack)) {
  return {
    schemaVersion: 'town-day-latest.v1',
    date: pack.date,
    path: 'today.json',
    sha256: createHash('sha256').update(serialized).digest('hex'),
    generatedAt: pack.generatedAt,
    validUntil: pack.validUntil,
  }
}

function resolveReference(source, reference) {
  if (/^https:\/\//.test(source)) return new URL(reference, source).href
  if (source.startsWith('file:')) return new URL(reference, source).href
  return path.resolve(path.dirname(source), reference)
}

async function readHttpBytes(url, timeoutMs, maxBytes, signal, publication) {
  const controller = new AbortController()
  const abort = () => controller.abort(signal?.reason)
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort, {once: true})
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await published(url, {redirect: 'error', signal: controller.signal, headers: {accept: 'application/json'}}, publication)
    if (!response.ok) throw new Error(`内容包请求失败：HTTP ${response.status}`)
    if (Number(response.headers.get('content-length')) > maxBytes) throw new Error('内容包超过大小限制。')
    const reader = response.body.getReader()
    const chunks = []
    let total = 0
    while (true) {
      const {done, value} = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        throw new Error('内容包超过大小限制。')
      }
      chunks.push(value)
    }
    return Buffer.concat(chunks)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

async function readJsonDocument(source, {timeoutMs = 10000, maxBytes = 2 * 1024 * 1024, signal, publication} = {}) {
  if (typeof source !== 'string' || !source) throw new Error('需要内容包路径或 HTTPS 地址。')
  let bytes
  if (/^https:\/\//.test(source)) bytes = await readHttpBytes(source, timeoutMs, maxBytes, signal, publication)
  else {
    if (/^http:\/\//.test(source)) throw new Error('只允许 HTTPS 内容源。')
    const filename = source.startsWith('file:') ? fileURLToPath(source) : source
    if ((await stat(filename)).size > maxBytes) throw new Error('内容包超过大小限制。')
    bytes = await readFile(filename)
  }
  return {value: JSON.parse(bytes.toString('utf8')), bytes}
}

export async function readJson(source, options = {}) {
  return (await readJsonDocument(source, options)).value
}

async function readVerifiedDayPack(source, options) {
  const {value} = await readJsonDocument(source, options)
  if (value.schemaVersion === 'town-day-latest.v1') {
    if (!/^[a-f0-9]{64}$/.test(value.sha256 || '') || !value.path) throw new Error('每日索引无效。')
    const file=resolveReference(source,value.path)
    if (/^https:\/\//.test(source) && (new URL(source).origin!==new URL(file).origin ||
        new URL(file).username || new URL(file).password)) throw new Error('每日包与索引须同源。')
    if ((source===DEFAULT_PACK_URL || source===DEFAULT_PACK_URL.replace('/main/', '/'+options.publication?.ref+'/'))
        && file!==new URL('today.json',source).href) throw new Error('公开索引的文件路径无效。')
    const packDocument = await readJsonDocument(file, options)
    const pack = packDocument.value
    const actualHash = createHash('sha256').update(packDocument.bytes).digest('hex')
    if (actualHash !== value.sha256) {
      const error = new Error('每日内容包原始字节哈希不匹配。')
      error.code = 'DAY_PACK_HASH_MISMATCH'
      throw error
    }
    if (value.date !== pack.date || value.validUntil !== pack.validUntil || value.generatedAt !== pack.generatedAt) {
      throw new Error('每日索引与内容包的日期、生成时间或有效期不一致。')
    }
    validateDayPack(pack)
    return pack
  }
  validateDayPack(value)
  return value
}

async function readCommittedOfficialPack(options) {
  const branch = 'https://api.github.com/repos/OldManWalk/dsh-whale-town-content/commits/main'
  const head = await readJson(branch, options)
  if (!/^[a-f0-9]{40}$/.test(head?.sha ?? '')) throw new Error('公开内容仓版本无效。')
  const source = DEFAULT_PACK_URL.replace('/main/latest.json', '/' + head.sha + '/latest.json')
  const pinned={...options.publication,ref:head.sha}
  const pack=await readVerifiedDayPack(source,{...options,publication:pinned})
  Object.assign(options.publication,pinned)
  return pack
}

export async function readDayPack(source, options = {}) {
  options={...options,publication:options.publication??{}}
  let pack
  try {
    pack = await readVerifiedDayPack(source, options)
  } catch (error) {
    if (source !== DEFAULT_PACK_URL || error.code !== 'DAY_PACK_HASH_MISMATCH') throw error
    return readCommittedOfficialPack(options)
  }
  if (source === DEFAULT_PACK_URL && !options.publication.mirror && dayPackFreshness(pack) === 'stale') {
    try { return await readCommittedOfficialPack(options) }
    catch { options.signal?.throwIfAborted() }
  }
  return pack
}

export async function readDayPackWithCache(source, {cacheDir, ...options} = {}) {
  const publication=options.publication??{dir:cacheDir}
  delete publication.cachedIndex
  const read=()=>readDayPack(source,{...options,publication})
  if (!/^https:\/\//.test(source) || !cacheDir) return {pack:await read(),cacheUsed:false,publication}
  let last
  try {
    const cached=JSON.parse(await readFile(path.join(cacheDir,'day-pack.json'),'utf8'))
    if (cached.source===source) {
      validateDayPack(cached.pack)
      if (Date.parse(cached.pack.generatedAt)<=Date.now()) last=cached
    }
  } catch {}
  const recover=error=>{
    if (options.signal?.aborted || !last) throw error
    if (/^[0-9a-f]{40}$/.test(last.ref??'')) {
      publication.ref=last.ref
      publication.mirror=last.mirror??true
    }
    return {pack:last.pack,cacheUsed:true,cacheError:error,publication}
  }
  let pack
  try { pack=await read() } catch(error) { return recover(error) }
  if (last && Date.parse(last.pack.generatedAt)>Date.parse(pack.generatedAt)) {
    return recover(new Error('远端暂时返回了较早的版本'))
  }
  if (Date.parse(pack.generatedAt)>Date.now()+60000) return recover(new Error('内容采集时间尚未到'))
  await atomicJson(cacheDir,'day-pack.json',{source,pack,ref:publication.ref,mirror:!!publication.mirror}).catch(()=>{})
  return {pack,cacheUsed:false,publication}
}

export function dayPackFreshness(pack, now = Date.now()) {
  const when=Date.parse(pack.generatedAt)
  const until=Date.parse(pack.validUntil)
  return Number.isFinite(when) && Number.isFinite(until) && when<=now && now<until &&
    pack.date===dateKey(when) && pack.date===dateKey(now) ? 'current-day' : 'stale'
}

export async function readPublicDayPack(source, options = {}) {
  const snapshot = await readJson(source, options)
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const [npcs, scenes] = await Promise.all([
    readJson(path.join(root, 'content', 'npcs.json')),
    readJson(path.join(root, 'content', 'scenes.json')),
  ])
  // ECS serverTime is the read time. A stalled publisher must not roll
  // yesterday's state into a new Beijing day just because a client reconnects.
  const server=sourceMs(snapshot)
  const ages=[snapshot.snapshotAgeSeconds,snapshot.receivedAgeSeconds].filter(v=>v!=null)
  if (ages.some(v=>!Number.isSafeInteger(v) || v<0)) throw new Error('公开快照的采集时间不可信。')
  const sampled=Date.parse(snapshot.town?.updatedAt??'')
  const measured=Math.min(server-1000*Math.max(0,...ages),Number.isFinite(sampled)?sampled:server)
  const pack=buildDayPack({town:snapshot.town,revision:snapshot.revision,serverTime:measured},{npcs,scenes})
  // The live projection expires after 30 seconds. The daily index has its
  // own explicit validity window and is not subject to this short lifetime.
  pack.validUntil=iso(Math.min(Date.parse(pack.validUntil),measured+31000))
  return pack
}
