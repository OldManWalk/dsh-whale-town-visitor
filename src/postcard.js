import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import QRCode from 'qrcode'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sceneCatalogue = JSON.parse(await readFile(path.join(root, 'content', 'share-scenes.json'), 'utf8')).scenes
const npcPortraits = JSON.parse(await readFile(path.join(root, 'content', 'npc-portraits.json'), 'utf8'))
const atlasHash = '76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61'
const siteMap = {
  '花圃': ['garden'],
  '晚风舞台': ['stage_gate'],
  '林口': ['forest'],
  '田地': ['farm'],
  '海边': ['pier', 'shore', 'beach'],
}
const phaseMap = {
  dawn: ['dawn', 'morning'],
  morning: ['morning', 'day'],
  day: ['day', 'noon', 'afternoon'],
  late_day: ['afternoon', 'late_day', 'dusk'],
  dusk: ['dusk', 'evening'],
  night: ['night'],
}
const weatherLabels = {clear: '晴朗', overcast: '多云', light_rain: '落雨', snow: '落雪', wind: '起风', fog: '有雾'}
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

async function qrDataUri(url) {
  const svg = await QRCode.toString(url, {
    type: 'svg', margin: 0, errorCorrectionLevel: 'M',
    color: {dark: '#283b42', light: '#fffaf0'},
  })
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

const sceneLocations = {garden: '花圃', stage_gate: '晚风舞台', forest: '林口', farm: '田地', pier: '海边', shore: '海边', beach: '海边', construction: '工地'}
const npcLocations = {whale: '晚风舞台', claude: '花圃', xiaomai: '晚风舞台', gpt: '林口', kimi: '晚风舞台', doubao: '田地', dounai: '花圃', xiaoke: '海边', xiaoqian: '花圃'}

function sameSky(a, b) {
  return a === b || (['overcast', 'cloudy'].includes(a) && ['overcast', 'cloudy'].includes(b))
}

export function selectPostcardScene(pack, tour, {sceneId, location, npcId = 'none'} = {}) {
  const environment = pack.environment || {}
  if (sceneId) {
    const scene = sceneCatalogue.find(item => item.id === sceneId)
    if (!scene) throw new Error(`未知公开 CG 场景：${sceneId}`)
    return {stop: {location: location || sceneLocations[scene.site] || '海边'}, scene, environment}
  }
  const place = location || npcLocations[npcId] || '海边'
  const sites = siteMap[place] || []
  const fresh = environment.observationStatus === 'fresh'
  const candidates = sceneCatalogue.filter(scene => sites.includes(scene.site))
  const contextual = candidates.filter(scene =>
    (!scene.season || scene.season === 'any' || scene.season === environment.season) &&
    (!scene.period || scene.period === 'any' || phaseMap[environment.phase]?.includes(scene.period)) &&
    (!scene.sky || scene.sky === 'any' || (fresh && sameSky(scene.sky, environment.sky))),
  )
  const scene = contextual.find(item => !item.fact && fresh && weatherLabels[environment.sky])
    || candidates.find(item => item.neutral && !item.fact)
    || contextual.find(item => !item.fact)
    || candidates.find(item => item.neutral)
  if (!scene) throw new Error(`没有适合${place}的公开情境图。`)
  return {stop: {location: place}, scene, environment}
}

export function postcardSceneChoices() {
  return sceneCatalogue.map(({id, site, season, period, sky, fact, neutral, ownerFoot}) => ({
    id, site, season, period, sky, fact, neutral, ownerFoot,
    location: sceneLocations[site],
  }))
}

export function postcardNpcChoices() {
  return Object.entries(npcPortraits).map(([id, value]) => ({id, name: value.name}))
}

function characterMarkup(character, image, foot, customImage = '') {
  if (!character) return ''
  const scale = 4
  const x = foot[0] - 12 * scale
  const y = foot[1] - 24 * scale
  if (customImage) {
    return `<image href="${customImage}" x="${x}" y="${y}" width="${24 * scale}" height="${26 * scale}" preserveAspectRatio="xMidYMax meet" style="image-rendering:pixelated"/>`
  }
  if (!image) return ''
  const tileX = character.tile % 16 * 24
  const tileY = Math.floor(character.tile / 16) * 26
  return `<svg x="${x}" y="${y}" width="${24 * scale}" height="${26 * scale}" viewBox="${tileX} ${tileY} 24 26"><image href="${image}" width="384" height="234" style="image-rendering:pixelated"/></svg>`
}

function configuredCharacterDataUri(value) {
  if (!value) return ''
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value)) throw new Error('自定义像素小人必须是 PNG data URI。')
  const bytes = Buffer.from(value.slice('data:image/png;base64,'.length), 'base64')
  if (bytes.length > 2 * 1024 * 1024) throw new Error('自定义像素小人 PNG 不能超过 2 MB。')
  if (!bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    throw new Error('自定义像素小人必须是 PNG 文件。')
  }
  return value
}

async function customCharacterDataUri(filename) {
  try {
    const bytes = await readFile(filename)
    if (bytes.length > 2 * 1024 * 1024) throw new Error('自定义像素小人 PNG 不能超过 2 MB。')
    if (!bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
      throw new Error('自定义像素小人必须是 PNG 文件。')
    }
    return `data:image/png;base64,${bytes.toString('base64')}`
  } catch (error) {
    if (error.code === 'ENOENT') return ''
    throw error
  }
}

export async function createPostcard(pack, tour, {
  outDir = path.join(root, 'runtime', 'postcards'),
  includeQRCodes = true,
  sceneId,
  location,
  npcId = 'none',
  storyText,
  memoryLine,
  keepsakeName,
  customCharacterPath = path.join(root, 'runtime', 'custom-character.png'),
  customCharacterData = '',
} = {}) {
  const character = tour.experience.character
  const {stop, scene, environment} = selectPostcardScene(pack, tour, {sceneId, location, npcId})
  const npc = npcId === 'none' ? null : npcPortraits[npcId]
  if (npcId !== 'none' && !npc) throw new Error('没有选择可用的 NPC 正式立绘。')
  const sceneAsset = {file: scene.file, sha256: scene.webSha256}
  const [background, atlas, portrait, toyQr, liveQr, customImage] = await Promise.all([
    assetDataUri('scenes', sceneAsset, 'image/webp'),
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
  const weather = tour.experience.freshness !== 'stale' && !scene.neutral && sameSky(scene.sky, environment.sky) ? weatherLabels[environment.sky] : ''
  const line = xml(memoryLine, 24) || xml(memoryLines[stop.location] || '把普通的一天，轻轻带回身边。', 24)
  const keepsakeNames = {'花圃': '花圃叶签', '晚风舞台': '晚风节目单', '林口': '林口核对小签', '田地': '田地小叶签', '海边': '海风小贝壳'}
  const keepsake = xml(keepsakeName, 24) || xml(keepsakeNames[stop.location] || tour.experience.keepsake.name, 24)
  const sceneX = 32, sceneY = 108, sceneW = 896, sceneH = 504
  const ownerFoot = [sceneX + sceneW * scene.ownerFoot[0], sceneY + sceneH * scene.ownerFoot[1]]
  const npcFoot = [sceneX + sceneW * Math.min(0.86, Math.max(0.14, scene.ownerFoot[0] + (scene.ownerFoot[0] > 0.5 ? -0.22 : 0.22))), ownerFoot[1] + 6]
  const qrGroup = includeQRCodes ? `
  <g role="img" aria-label="镇民小屋二维码"><title>扫码打开镇民小屋</title><image href="${toyQr}" x="724" y="700" width="86" height="86"/><text x="767" y="810" class="label" text-anchor="middle">镇民小屋</text></g>
  <g role="img" aria-label="B站直播间二维码"><title>扫码打开B站直播间</title><image href="${liveQr}" x="842" y="700" width="86" height="86"/><text x="885" y="810" class="label" text-anchor="middle">看直播</text></g>` : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960" role="img" aria-labelledby="title description">
  <title id="title">${visitor}在${place}的旅行明信片</title>
  <desc id="description">${place}${weather ? `，${weather}` : ''}。${characterLabel}站在公开 L1 情境画中。${npc ? `与${xml(npc.name)}的相遇使用正式 NPC 立绘。` : '画面没有 NPC。'}这是本地角色叙事合成图，不是 Godot 实机到场。</desc>
  <defs>
    <clipPath id="scene-clip"><rect x="${sceneX}" y="${sceneY}" width="${sceneW}" height="${sceneH}" rx="20"/></clipPath>
    <filter id="paper-shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="5" stdDeviation="9" flood-color="#314a42" flood-opacity=".13"/></filter>
  </defs>
  <style>
    text{font-family:"PingFang SC","Microsoft YaHei",sans-serif;fill:#283b42}.brand{font-size:22px;letter-spacing:3px;fill:#8a684b;font-weight:700}.date{font-size:19px;fill:#6c7c7e}.person{font-size:21px;fill:#59716c}.memory{font-size:28px;font-weight:700}.keepsake{font-size:20px;fill:#6c7c7e}.quote{font-size:17px;fill:#9c6945}.small{font-size:14px;fill:#6c7c7e}.label{font-size:13px;fill:#457e88}
  </style>
  <rect width="960" height="960" fill="#f3e8d0"/>
  <rect x="16" y="16" width="928" height="928" rx="28" fill="#f8f0df" filter="url(#paper-shadow)"/>
  <text x="42" y="70" class="brand">鲸鲸来访 · ${place}${weather ? ` · ${weather}` : ''}</text>
  <text x="918" y="70" class="date" text-anchor="end">${date}</text>
  <rect x="${sceneX}" y="${sceneY}" width="${sceneW}" height="${sceneH}" rx="20" fill="#d7e7df"/>
  <image href="${background}" x="${sceneX}" y="${sceneY}" width="${sceneW}" height="${sceneH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#scene-clip)"/>
  <ellipse cx="${ownerFoot[0]}" cy="${ownerFoot[1] + 2}" rx="35" ry="8" fill="#304537" opacity=".18" clip-path="url(#scene-clip)"/>
  ${npc ? `<ellipse cx="${npcFoot[0]}" cy="${npcFoot[1] + 3}" rx="62" ry="11" fill="#304537" opacity=".16" clip-path="url(#scene-clip)"/><image href="${portrait}" x="${npcFoot[0] - 98}" y="${npcFoot[1] - 250}" width="196" height="261" preserveAspectRatio="xMidYMid meet" clip-path="url(#scene-clip)"/>` : ''}
  ${characterMarkup(character, atlas, ownerFoot, customImage)}
  <text x="44" y="672" class="person">${visitor} · ${characterLabel}${npc ? ` · 与${xml(npc.name)}相遇` : ''}</text>
  <text x="44" y="738" class="memory">${line}</text>
  <text x="44" y="800" class="keepsake">带回来的小纪念 · ${keepsake}</text>
  ${qrGroup}
  <text x="44" y="874" class="quote">明知童话只是文字编织的美梦，我仍甘愿沉溺其中。</text>
  <text x="44" y="916" class="small">${tour.experience.freshness === 'stale' ? '每日内容已过期，仅作本地叙事 · 不是实机到场' : '公开情境画 × 本地角色叙事 · 不是实机到场 · 实况以 Toy 与直播为准'}</text>
</svg>`
  await mkdir(outDir, {recursive: true})
  const appearance = character ? `-${safeName(character.id)}` : ''
  const encounter = npc ? `-${npcId}` : ''
  const filename = `${pack.date}-${scene.id}-${safeName(tour.experience.fish.name)}${appearance}${encounter}.svg`
  const output = path.join(outDir, filename)
  await writeFile(output, svg.replace(/[ \t]+$/gm, ''), 'utf8')
  const href = pathToFileURL(output).href
  return {
    path: output,
    url: href,
    character: character || null,
    customCharacter: Boolean(customImage),
    story: typeof storyText === 'string' ? storyText : '',
    sceneId: scene.id,
    npcId: npc ? npcId : 'none',
    includeQRCodes,
    markdown: `旅行明信片已生成：${filename}\n\n[打开明信片](${href})\n\n镇民 Character：${characterLabel}（本机固定；不满意可明确说“换一个”）\n情境：${place}${weather ? ` · ${weather}` : ''}${npc ? ` · 与${npc.name}相遇` : ' · 无 NPC 入画'}\n二维码：${includeQRCodes ? 'Toy 与直播间' : '未包含'}\n\n可保存后分享。公开情境与本地角色叙事分离，不是实机到场。`,
  }
}
