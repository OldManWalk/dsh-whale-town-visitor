import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import QRCode from 'qrcode'
import {Resvg} from '@resvg/resvg-js'
import {PNG} from 'pngjs'
import {renderPostcardLayout} from './postcard-layouts.js'
import {cacheRemoteAsset, checkedImageUrl} from './cg-library.js'
import {matchesSceneEnvironment} from './scenic-context.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sceneCatalogue = JSON.parse(await readFile(path.join(root, 'content', 'share-scenes.json'), 'utf8')).scenes
const npcPortraits = JSON.parse(await readFile(path.join(root, 'content', 'npc-portraits.json'), 'utf8'))
const sceneLineage = JSON.parse(await readFile(path.join(root, 'content', 'share-scenes-lineage.json'), 'utf8'))
const lineageById = new Map(sceneLineage.map(item => [item.id, item]))
const atlasHash = '76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61'
const weatherLabels = {clear: '晴朗', partly_cloudy: '晴间多云', cloudy: '阴天', overcast: '阴天', light_rain: '落雨', rain: '落雨', snow: '落雪', wind: '起风', fog: '有雾', after_rain: '雨后'}
const seasonLabels = {any: '四季', spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季'}
const periodLabels = {any: '任意时段', dawn: '清晨', morning: '上午', noon: '正午', day: '白天', afternoon: '午后', late_day: '午后', dusk: '暮色', evening: '傍晚', blue_hour: '蓝时', night: '夜晚'}
const memoryLines = {
  '花圃': '叶子把今天的天气，悄悄留了下来。',
  '晚风舞台': '演出还没开始，晚风先到了。',
  '林口': '林间的路，不必急着走完。',
  '田地': '田里的时间，正在慢慢长大。',
  '海边': '海风把今天吹得很慢。',
}

function xml(value, limit = 90) {
  const text = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return [...text].slice(0, limit).join('').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[char]))
}

function safeName(value) {
  return String(value || '旅人').replace(/[^A-Za-z0-9\u4e00-\u9fff_-]+/g, '-').slice(0, 32)
}

async function assetDataUri(directory, asset, mime, expectedHash) {
  if (!asset?.file || !/^[A-Za-z0-9._-]+$/.test(asset.file)) return ''
  const base = path.resolve(root, 'assets', directory)
  const filename = path.resolve(base, asset.file)
  if (!filename.startsWith(base + path.sep)) return ''
  const bytes = await readFile(filename)
  if (createHash('sha256').update(bytes).digest('hex') !== (expectedHash || asset.sha256)) throw new Error('明信片素材哈希不匹配。')
  return `data:${mime};base64,${bytes.toString('base64')}`
}

function pixelCharacter(atlas, character, scale, scene) {
  if (!character) return null
  const tileWidth = 24
  const tileHeight = 26
  const x = character.tile % 16 * tileWidth
  const y = Math.floor(character.tile / 16) * tileHeight
  const source = PNG.sync.read(Buffer.from(atlas.slice(atlas.indexOf(',') + 1), 'base64'))
  if (!Number.isInteger(character.tile) || character.tile < 0
      || x + tileWidth > source.width || y + tileHeight > source.height) {
    throw new Error('镇民 Character 的图集坐标无效。')
  }
  // Export at the actual canvas size. Resvg otherwise interpolates small
  // embedded sprites even when browsers honour SVG's pixelated CSS.
  const width = Math.round(tileWidth * scale)
  const height = Math.round(tileHeight * scale)
  const png = new PNG({width, height})
  const light = {
    night: [.65, .74, .94],
    blue_hour: [.74, .82, .97],
  }[scene.sourcePeriod] || (scene.sky === 'after_rain' && scene.sourcePeriod ? [.88, .94, .97] : null)
  for (let row = 0; row < height; row++) {
    const fromY = y + Math.floor(row * tileHeight / height)
    for (let col = 0; col < width; col++) {
      const fromX = x + Math.floor(col * tileWidth / width)
      const offset = 4 * (fromY * source.width + fromX)
      const pixel = 4 * (row * width + col)
      source.data.copy(png.data, pixel, offset, offset + 4)
      if (light && png.data[pixel + 3] > 0) {
        for (let channel = 0; channel < 3; channel++) {
          png.data[pixel + channel] = Math.round(png.data[pixel + channel] * light[channel])
        }
      }
    }
  }
  return {width, height, url: `data:image/png;base64,${PNG.sync.write(png).toString('base64')}`}
}

async function sceneDataUri(scene, signal, cacheDir) {
  if (scene.url) {
    signal?.throwIfAborted()
    // Only the packaged catalogue chooses the file path. A newer version
    // with the same scene ID must use the new digest from the manifest.
    const exact = sceneCatalogue.find(item => item.pngSha256 === scene.sha256)
    if (exact) {
      checkedImageUrl(scene.url, scene.sha256)
      const local = await assetDataUri('scenes', {file:exact.pngFile}, 'image/png', scene.sha256)
      signal?.throwIfAborted()
      if (local) return local
    }
    try {
      return await cacheRemoteAsset(scene.url, scene.sha256, {cacheDir, signal})
    } catch (error) {
      signal?.throwIfAborted()
      if (error?.name === 'TimeoutError' || error?.message === 'fetch failed' || error?.message?.startsWith('公开 CG 下载失败')) {
        throw new Error('这张明信片的背景暂时没取到。等网络恢复后，再选同一张试一试吧。', {cause:error})
      }
      throw error
    }
  }
  if (scene.pngFile) return assetDataUri('scenes', {file: scene.pngFile, sha256: scene.pngSha256}, 'image/png')
  const bundled = sceneCatalogue.find(item => item.id === scene.id)
  if (bundled) return assetDataUri('scenes', {file: bundled.pngFile, sha256: bundled.pngSha256}, 'image/png')
  if (scene.file && scene.mime === 'image/png') return assetDataUri('scenes', {file: scene.file, sha256: scene.sha256}, 'image/png')
  throw new Error(`公开 CG ${scene.id} 没有可用的本地文件或 HTTPS 地址。`)
}

async function qrDataUri(url) {
  const svg = await QRCode.toString(url, {
    type: 'svg', margin: 0, errorCorrectionLevel: 'M',
    color: {dark: '#283b42', light: '#fffaf0'},
  })
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

const sceneLocations = {garden: '花圃', stage_gate: '晚风舞台', forest: '林口', farm: '田地', pier: '海边', shore: '海边', beach: '海边', construction: '工地'}
const npcLocations = {whale: '晚风舞台', claude: '花圃', xiaomai: '晚风舞台', gpt: '林口', kimi: '晚风舞台', doubao: '田地', dounai: '花圃', xiaoke: '海边', xiaoqian: '花圃'}
const locationAliases = {
  '花圃': '花圃', '晚风舞台': '晚风舞台', '林口': '林口',
  '田地': '田地', '米妮农场': '田地',
  '海边': '海边', '沙滩': '海边', '钓鱼台': '海边',
  '工地': '工地', '工地小路': '工地',
}

function canonicalLocation(value) {
  return locationAliases[value] || value || '海边'
}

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

function scenesFor(pack) {
  const scenes = new Map(sceneCatalogue.map(scene => [scene.id, {
    ...scene,
    location: sceneLocations[scene.site],
    fact: scene.fact || '',
    storyIds: scene.storyIds || [],
  }]))
  for (const scene of pack.scenes || []) scenes.set(scene.id, {...scene, fact: scene.fact || ''})
  return [...scenes.values()]
}

function generalScene(catalogue, environment) {
  const eligible = catalogue.filter(scene => sceneMatches(scene, canonicalLocation(scene.location), environment))
  return eligible.filter(item => !item.neutral && !item.fact).sort(byCurrentWeight)[0]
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
    || npcLocations[npcId] || '海边'
  const place = canonicalLocation(requestedPlace)
  const candidates = catalogue.filter(scene => canonicalLocation(scene.location) === place)
  const contextual = candidates.filter(scene => sceneMatches(scene, place, environment))
  const neutral = candidates.filter(item => item.neutral && !item.fact).sort(byCurrentWeight)[0]
    || candidates.filter(item => item.neutral).sort(byCurrentWeight)[0]
  const notices = []
  let scene
  let selectionReason

  if (requested && sceneMatches(requested, place, environment)) {
    scene = requested
    selectionReason = 'explicit'
  } else if (!sceneId && publicStory) {
    const related = contextual.filter(item => publicStory.sceneIds.includes(item.id)).sort(byCurrentWeight)
    scene = related.find(item => !item.neutral && !item.fact) || related[0]
    selectionReason = scene ? 'story' : undefined
    if (publicStory.sceneIds.length && !scene) notices.push('故事关联 CG 与本次地点、季节、昼夜或天气不符，未强行使用。')
  }

  if (!scene && !sceneId && !(publicStory && publicStory.sceneIds.length)) {
    scene = contextual.filter(item => !item.fact && !item.neutral).sort(byCurrentWeight)[0]
    selectionReason = scene ? 'contextual' : selectionReason
  }
  if (!scene && neutral) {
    if (sceneId) notices.push(`指定 CG ${sceneId} 与本次地点、季节、昼夜或天气不符，已回退到同地点中性近景 ${neutral.id}。`)
    scene = neutral
    selectionReason = 'neutral-fallback'
  }
  if (!scene && sceneId) {
    scene = contextual.find(item => !item.neutral && !item.fact)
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
    characterScale: scene.characterScale ?? 5,
    matchesEnvironment: matchesSceneEnvironment(scene, pack.environment),
    ...(scene.sourcePeriod ? {sourcePeriod: scene.sourcePeriod} : {}),
    ...(scene.requiredFacts ? {requiredFacts: [...scene.requiredFacts]} : {}),
  }))
}

export function postcardNpcChoices() {
  return Object.entries(npcPortraits).map(([id, value]) => ({id, name: value.name}))
}

function validateTransparentPng(bytes) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(signature)) throw new Error('自定义像素小人必须是有效的 PNG 文件。')
  let offset = 8
  let colorType
  let dimensions = ''
  let hasTransparency = false
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset)
    const type = bytes.toString('ascii', offset + 4, offset + 8)
    const end = offset + 12 + length
    if (end > bytes.length) throw new Error('自定义 PNG 结构不完整，请重新导出图片。')
    if (type === 'IHDR') {
      if (length !== 13) throw new Error('自定义 PNG 的 IHDR 无效。')
      const width = bytes.readUInt32BE(offset + 8)
      const height = bytes.readUInt32BE(offset + 12)
      colorType = bytes[offset + 17]
      if (!width || !height || width > 1024 || height > 1024) throw new Error('自定义 PNG 宽高须为 1–1024 像素。')
      dimensions = `${width}x${height}`
    } else if (type === 'tRNS') {
      hasTransparency = true
    } else if (type === 'IEND') {
      break
    }
    offset = end
  }
  if (!dimensions) throw new Error('自定义 PNG 缺少有效尺寸。')
  if (![4, 6].includes(colorType) && !hasTransparency) throw new Error('请使用带透明通道的 PNG，不要使用白底 JPG 或不透明 PNG。')
}

function configuredCharacterDataUri(value) {
  if (!value) return ''
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value)) throw new Error('自定义像素小人必须是 PNG data URI。')
  const bytes = Buffer.from(value.slice('data:image/png;base64,'.length), 'base64')
  if (bytes.length > 2 * 1024 * 1024) throw new Error('自定义像素小人 PNG 不能超过 2 MB。')
  validateTransparentPng(bytes)
  return value
}

async function customCharacterDataUri(filename) {
  try {
    const bytes = await readFile(filename)
    if (bytes.length > 2 * 1024 * 1024) throw new Error('自定义像素小人 PNG 不能超过 2 MB。')
    validateTransparentPng(bytes)
    return `data:image/png;base64,${bytes.toString('base64')}`
  } catch (error) {
    if (error.code === 'ENOENT') return ''
    throw error
  }
}

export async function createPostcard(pack, tour, {
  outDir = path.join(root, 'runtime', 'postcards'),
  includeQRCodes = false,
  cardStyle = 'scenic',
  styleSource = 'fallback',
  sceneFocus = 'xMidYMid',
  characterScale: requestedScale,
  characterFoot,
  npcScale = 1,
  npcFoot,
  accentColor = '',
  sceneId,
  location,
  npcId = 'none',
  storyText,
  memoryLine,
  keepsakeName,
  customCharacterPath = path.join(root, 'runtime', 'custom-character.png'),
  customCharacterData = '',
  cacheDir = path.join(root, 'runtime', 'content-cache'),
  signal,
} = {}) {
  const character = tour.experience.character
  const npc = npcId === 'none' ? null : npcPortraits[npcId]
  if (npcId !== 'none' && !npc) throw new Error('没有选择可用的 NPC 正式立绘。')
  if (!/^(xMin|xMid|xMax)(YMin|YMid|YMax)$/.test(sceneFocus)) throw new Error('sceneFocus 必须是有效的 SVG 裁切焦点。')
  if (requestedScale !== undefined && (!Number.isFinite(requestedScale) || requestedScale < 1 || requestedScale > 8)) throw new Error('characterScale 范围为 1–8。')
  if (typeof npcScale !== 'number' || npcScale < 0.6 || npcScale > 1.6) throw new Error('npcScale 范围为 0.6–1.6。')
  for (const foot of [characterFoot, npcFoot]) {
    if (foot !== undefined && (!Array.isArray(foot) || foot.length !== 2 || foot.some(value => typeof value !== 'number' || value < 0 || value > 1))) {
      throw new Error('人物脚点必须是两个 0–1 之间的归一化坐标。')
    }
  }
  if (accentColor && !/^#[0-9a-fA-F]{6}$/.test(accentColor)) throw new Error('accentColor 必须是 #RRGGBB。')
  if (!['scenic', 'postmark', 'midnight'].includes(cardStyle)) throw new Error(`未知明信片版式：${cardStyle}。可选 scenic、postmark、midnight。`)
  const {stop, scene, environment, selectionReason, requestedSceneId, notices: sceneNotices} = selectPostcardScene(pack, tour, {sceneId, location, npcId})
  const sceneScale = scene.characterScale ?? 5
  const characterScale = requestedScale ?? sceneScale
  if (!Number.isFinite(sceneScale) || sceneScale < 1 || sceneScale > 8) throw new Error('场景镇民比例必须为 1–8。')
  const [background, atlas, portrait, toyQr, liveQr, customImage] = await Promise.all([
    sceneDataUri(scene, signal, cacheDir),
    assetDataUri('characters', {file: 'open_visitors.png'}, 'image/png', atlasHash),
    npc ? assetDataUri('npc-portraits', npc, 'image/png') : '',
    includeQRCodes ? qrDataUri(pack.town.toyUrl) : '',
    includeQRCodes ? qrDataUri(pack.town.liveUrl) : '',
    customCharacterData ? configuredCharacterDataUri(customCharacterData) : customCharacterDataUri(customCharacterPath),
  ])
  const visitor = xml(tour.experience.fish.name, 24)
  const characterLabel = customImage ? '自定义像素小人' : character ? xml(character.label, 24) : '未选择镇民'
  const date = xml(pack.date, 16)
  const place = xml(stop.location, 16)
  const weather = tour.experience.freshness !== 'stale' && !scene.neutral && sceneMatches(scene, canonicalLocation(place), environment) ? weatherLabels[scene.sky] : ''
  const line = xml(memoryLine, 24) || xml(memoryLines[stop.location] || '把普通的一天，轻轻带回身边。', 24)
  const keepsakeNames = {'花圃': '花圃叶签', '晚风舞台': '晚风节目单', '林口': '林口核对小签', '田地': '田地小叶签', '海边': '海风小贝壳'}
  const keepsake = xml(keepsakeName, 24) || xml(keepsakeNames[stop.location] || tour.experience.keepsake.name, 24)
  const svg = renderPostcardLayout(cardStyle, {
    visitor,
    characterLabel,
    date,
    place,
    weather,
    line,
    keepsake,
    npcName: npc ? xml(npc.name) : '',
    background,
    characterPixels: customImage ? null : pixelCharacter(atlas, character, characterScale, scene),
    portrait,
    toyQr,
    liveQr,
    customImage,
    character,
    scene,
    stale: tour.experience.freshness === 'stale',
    includeQRCodes,
    sceneFocus,
    characterScale,
    characterFoot,
    npcScale,
    npcFoot,
    accentColor,
  })
  await mkdir(outDir, {recursive: true})
  const appearance = character ? `-${safeName(character.id)}` : ''
  const encounter = npc ? `-${npcId}` : ''
  const customFusion = sceneFocus !== 'xMidYMid' || characterScale !== sceneScale || characterFoot !== undefined || npcScale !== 1 || npcFoot !== undefined || Boolean(accentColor)
  const fusionSuffix = customFusion
    ? `-${createHash('sha256').update(JSON.stringify({sceneFocus, characterScale, characterFoot, npcScale, npcFoot, accentColor})).digest('hex').slice(0, 8)}`
    : ''
  const filename = `${pack.date}-${scene.id}-${safeName(tour.experience.fish.name)}${appearance}-${cardStyle}${encounter}${fusionSuffix}.svg`
  const output = path.join(outDir, filename)
  const pngOutput = output.replace(/\.svg$/, '.png')
  await writeFile(output, svg.replace(/[ \t]+$/gm, ''), 'utf8')
  try {
    const renderer = new Resvg(svg, {
      fitTo: {mode: 'width', value: 960},
      font: {loadSystemFonts: true, defaultFontFamily: 'sans-serif'},
    })
    await writeFile(pngOutput, renderer.render().asPng())
  } catch (error) {
    throw new Error(`明信片 PNG 生成失败：${error.message} SVG 已保存在 ${output}，修正字体或运行环境后可重试。`)
  }
  const href = pathToFileURL(output).href
  const pngHref = pathToFileURL(pngOutput).href
  return {
    path: output,
    svgPath: output,
    pngPath: pngOutput,
    url: href,
    pngUrl: pngHref,
    contentSource: tour.experience.contentSource,
    notices: [...tour.experience.notices, ...sceneNotices],
    selectionReason,
    requestedSceneId,
    character: character || null,
    customCharacter: Boolean(customImage),
    story: typeof storyText === 'string' ? storyText : '',
    sceneId: scene.id,
    storyId: tour.experience.publicStory?.id || null,
    worldRevision: pack.worldRevision,
    npcId: npc ? npcId : 'none',
    includeQRCodes,
    cardStyle,
    styleSource,
    fusion: {
      sceneFocus,
      characterScale,
      characterFoot: characterFoot || scene.ownerFoot,
      npcScale,
      npcFoot: npcFoot || scene.npcFoot || scene.petFoot || null,
      accentColor: accentColor || null,
    },
    markdown: `旅行明信片已生成：${path.basename(pngOutput)}\n\n[打开 PNG 明信片](${pngHref}) · [打开 SVG 原图](${href})\n\n镇民 Character：${characterLabel}（本机固定；不满意可明确说“换一个”）\n情境：${place}${weather ? ` · ${weather}` : ''}${npc ? ` · 与${npc.name}相遇` : ' · 无 NPC 入画'}\n选图：${scene.id}（${selectionReason}）${sceneNotices.length ? `\n${sceneNotices.join('\n')}` : ''}\n二维码：${includeQRCodes ? 'Toy 与直播间' : '未包含'}\n\nPNG 可直接保存并分享到 QQ。公开情境与本地角色叙事分离，不是实机到场。`,
  }
}
