import {published, atomicJson, readBounded} from './publication.js'
import {createHash, randomUUID} from 'node:crypto'
import {lstat, mkdir, readFile, readdir, rename, stat, unlink, utimes, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {validateSceneConditions} from './scenic-context.js'

const memoryAssets = new Map()
const MAX_ASSETS = 30
const MAX_BYTES = 200 * 1024 * 1024

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function validateScene(scene) {
  if (!scene?.id || !scene?.url || !/^https:\/\/[^\s]+$/.test(scene.url)) throw new Error('CG 清单包含无效场景或 HTTPS 地址。')
  if (!/^[a-f0-9]{64}$/.test(scene.sha256 || '') || scene.mime !== 'image/png') throw new Error(`CG ${scene.id} 必须提供 PNG 与 SHA-256。`)
  if (!Number.isInteger(scene.width) || !Number.isInteger(scene.height) || scene.width <= 0 || scene.height <= 0) throw new Error(`CG ${scene.id} 尺寸无效。`)
  if (!scene.location || !Array.isArray(scene.storyIds) || typeof scene.neutral !== 'boolean') throw new Error(`CG ${scene.id} 元数据不完整。`)
  if (scene.weight !== undefined && (typeof scene.weight !== 'number' || !Number.isFinite(scene.weight) || scene.weight < 0 || scene.weight > 1000)) throw new Error(`CG ${scene.id} 推荐权重无效。`)
  if (scene.characterScale !== undefined && (!Number.isFinite(scene.characterScale) || scene.characterScale < 1 || scene.characterScale > 8)) throw new Error(`CG ${scene.id} 镇民比例无效。`)
  for (const key of ['description', 'alt']) {
    if (scene[key] !== undefined && (typeof scene[key] !== 'string' || scene[key].length > 240)) throw new Error(`CG ${scene.id} 图片描述无效。`)
  }
  if (scene.season !== 'any' && !['spring', 'summer', 'autumn', 'winter'].includes(scene.season)) throw new Error(`CG ${scene.id} 季节无效。`)
  if (scene.period !== 'any' && !['dawn', 'morning', 'noon', 'day', 'afternoon', 'late_day', 'dusk', 'blue_hour', 'night'].includes(scene.period)) throw new Error(`CG ${scene.id} 时段无效。`)
  if (scene.sky !== 'any' && !['clear', 'partly_cloudy', 'cloudy', 'overcast', 'light_rain', 'rain', 'snow', 'wind', 'fog', 'after_rain'].includes(scene.sky)) throw new Error(`CG ${scene.id} 天气无效。`)
  validateSceneConditions(scene)
  const safe = scene.foregroundSafeRect
  if (!Array.isArray(safe) || safe.length !== 4 || safe.some(value => typeof value !== 'number' || value < 0 || value > 1) || safe[0] >= safe[2] || safe[1] >= safe[3]) throw new Error(`CG ${scene.id} 前景安全区无效。`)
  if (scene.previewUrl && !/^https:\/\/[^\s]+$/.test(scene.previewUrl)) throw new Error(`CG ${scene.id} 预览地址无效。`)
  for (const foot of [scene.ownerFoot, scene.npcFoot]) {
    if (!Array.isArray(foot) || foot.length !== 2 || foot.some(value => typeof value !== 'number' || value < 0 || value > 1)) throw new Error(`CG ${scene.id} 脚点无效。`)
  }
}

export function validateCgManifest(value) {
  if (value?.schemaVersion !== 'whale-travel-cg-manifest.v1' || !Array.isArray(value.scenes)) throw new Error('CG 清单版本不正确。')
  if (!Number.isFinite(Date.parse(value.generatedAt)) || !Number.isInteger(value.worldRevision)) throw new Error('CG 清单时间或修订号无效。')
  if (value.conditionedScenes !== undefined && !Array.isArray(value.conditionedScenes)) throw new Error('CG 实况清单不完整。')
  const ids = new Set()
  for (const scene of [...value.scenes, ...(value.conditionedScenes ?? [])]) {
    if (ids.has(scene.id)) throw new Error(`CG 编号重复：${scene.id}`)
    ids.add(scene.id)
    validateScene(scene)
  }
  return value
}

async function getManifestRecord(cacheDir,source) {
  if (!cacheDir) return null
  try {
    const row=JSON.parse(await readFile(path.join(cacheDir,'manifest-v2.json'),'utf8'))
    if (row.source!==source) return null
    return {...row,manifest:validateCgManifest(row.manifest)}
  } catch { return null }
}

export async function readCgManifest(source, {cacheDir,signal,publication={dir:cacheDir}}={}) {
  if (typeof source!=='string' || !source) throw new Error('需要 CG 清单地址。')
  if (!/^https:\/\//.test(source)) {
    const manifest=validateCgManifest(JSON.parse(await readFile(source,'utf8')))
    return {manifest,source:'local-manifest',notices:[]}
  }
  const old=await getManifestRecord(cacheDir,source)
  const backup=old && (!publication.ref || old.ref===publication.ref) ? old : null
  try {
    const etag=backup?.etag
    const response=await published(source,{
      redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8500)]):AbortSignal.timeout(8500),
      headers:{accept:'application/json',...(etag?{'if-none-match':etag}:{})},
    },publication)
    if (response.status===304 && backup && etag) return {manifest:backup.manifest,source:'manifest-cache',notices:[]}
    if (!response.ok) throw new Error('HTTP '+response.status)
    const bytes=await readBounded(response,2*1024*1024)
    const manifest=validateCgManifest(JSON.parse(bytes.toString('utf8')))
    if (backup && Date.parse(backup.manifest.generatedAt)>Date.parse(manifest.generatedAt)) {
      throw new Error('远端返回了更早的清单')
    }
    await atomicJson(cacheDir,'manifest-v2.json',{manifest,source,ref:publication.ref,etag:response.headers.get('etag')||''}).catch(()=>{})
    return {manifest,source:'manifest-remote',notices:[]}
  } catch(error) {
    if (signal?.aborted) throw error
    if (backup && (!publication.ref || backup.ref===publication.ref)) return {manifest:backup.manifest,source:'manifest-cache',notices:['图片清单暂时无法更新，沿用同一来源上一次验证的版本。']}
    throw new Error('没有可用的同源图片清单。')
  }
}

export function mergePackWithManifest(pack, manifest) {
  const conditioned = new Map((manifest.conditionedScenes ?? []).map(scene => [scene.id, scene]))
  const storiesById = new Map((pack.stories || []).map(story => [story.id, story]))
  const linkedScenes = new Map()
  const publishedScenes = new Map(manifest.scenes.map(scene => [scene.id, scene]))
  const included = new Set()
  const scenes = (pack.scenes || []).map(storyScene => {
    const published = publishedScenes.get(storyScene.id)
    if (!published) return storyScene
    included.add(storyScene.id)
    return {...storyScene, ...published}
  })
  for (const scene of manifest.scenes) {
    if (!included.has(scene.id) && !(pack.scenes || []).some(item => item.id === scene.id)) scenes.push(scene)
  }
  for (const scene of conditioned.values()) {
    const storyIds = scene.storyIds.filter(id => storiesById.get(id)?.location === scene.location)
    for (const id of storyIds) {
      if (!linkedScenes.has(id)) linkedScenes.set(id, [])
      linkedScenes.get(id).push(scene.id)
    }
    const index = scenes.findIndex(item => item.id === scene.id)
    if (index === -1) scenes.push({...scene, storyIds})
    else scenes[index] = {...scenes[index], ...scene, storyIds:[...new Set([...scenes[index].storyIds, ...storyIds])]}
  }
  const stories = (pack.stories || []).map(story => linkedScenes.has(story.id)
    ? {...story, sceneIds:[...new Set([...story.sceneIds, ...linkedScenes.get(story.id)])]}
    : story)
  return {...pack, scenes, ...(pack.stories ? {stories} : {})}
}

async function pruneCache(directory) {
  const entries = []
  for (const name of await readdir(directory)) {
    if (!/^[a-f0-9]{64}\.png$/.test(name)) continue
    const filename = path.join(directory, name)
    const info = await stat(filename)
    entries.push({filename, size: info.size, mtime: info.mtimeMs})
  }
  entries.sort((a, b) => b.mtime - a.mtime)
  let total = 0
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index]
    total += entry.size
    if (index >= MAX_ASSETS || total > MAX_BYTES) await unlink(entry.filename)
  }
}

const MAX_IMAGE = 16 * 1024 * 1024
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

function remember(filename, value) {
  if (!memoryAssets.has(filename) && memoryAssets.size >= 24) memoryAssets.delete(memoryAssets.keys().next().value)
  memoryAssets.set(filename, value)
}

export async function readCachedAsset(expectedHash, cacheDir, {useMemory = true} = {}) {
  if (!/^[a-f0-9]{64}$/.test(expectedHash || '')) return ''
  const filename = path.resolve(cacheDir, 'assets', `${expectedHash}.png`)
  if (useMemory && memoryAssets.has(filename)) return memoryAssets.get(filename)
  try {
    // An interrupted or corrupt copy is a miss. Only a verified replacement
    // can take its place. Leave unrelated disk and permission failures visible.
    const info = await lstat(filename)
    if (!info.isFile()) throw new Error('缓存 CG 路径不是普通文件。')
    if (info.size > MAX_IMAGE || info.size < PNG_MAGIC.length) return ''
    const bytes = await readFile(filename)
    if (digest(bytes) !== expectedHash || !bytes.subarray(0, 8).equals(PNG_MAGIC)) return ''
    const value = `data:image/png;base64,${bytes.toString('base64')}`
    await utimes(filename, new Date(), new Date())
    if (useMemory) remember(filename, value)
    return value
  } catch (error) {
    if (error.code === 'ENOENT') return ''
    throw error
  }
}

export function checkedImageUrl(url, expectedHash) {
  if (!/^[a-f0-9]{64}$/.test(expectedHash || '')) throw new Error('公开 CG 必须提供 SHA-256。')
  const target = new URL(url)
  if (target.protocol !== 'https:' || target.username || target.password) throw new Error('公开 CG 必须使用无凭据 HTTPS 地址。')
  return target
}

export async function cacheRemoteAsset(url, expectedHash, {cacheDir, signal} = {}) {
  signal?.throwIfAborted()
  const target = checkedImageUrl(url, expectedHash)
  const cached = await readCachedAsset(expectedHash, cacheDir)
  signal?.throwIfAborted()
  if (cached) return cached
  const response = await published(target, {
    redirect: 'error',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
    headers: {accept: 'image/png'},
  }, {dir:cacheDir})
  if (!response.ok) throw new Error(`公开 CG 下载失败：HTTP ${response.status}`)
  const bytes = await readBounded(response,MAX_IMAGE)
  signal?.throwIfAborted()
  if (digest(bytes) !== expectedHash) throw new Error('公开 CG 哈希不匹配。')
  if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) throw new Error('公开 CG 不是有效 PNG。')
  const directory = path.resolve(cacheDir, 'assets')
  await mkdir(directory, {recursive: true})
  const filename = path.join(directory, `${expectedHash}.png`)
  const temporary = path.join(directory, `${expectedHash}.${process.pid}.${randomUUID()}.tmp`)
  try {
    await writeFile(temporary, bytes, {flag:'wx', mode:0o600})
    signal?.throwIfAborted()
    await rename(temporary, filename)
  } catch (error) {
    if (error.code !== 'EEXIST') await unlink(temporary).catch(() => {})
    throw error
  }
  await pruneCache(directory)
  const value = `data:image/png;base64,${bytes.toString('base64')}`
  remember(filename, value)
  return value
}
