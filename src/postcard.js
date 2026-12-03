import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function xml(value, limit = 90) {
  const text = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return [...text].slice(0, limit).join('').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[char]))
}

function safeName(value) {
  return String(value || '小鱼').replace(/[^A-Za-z0-9\u4e00-\u9fff_-]+/g, '-').slice(0, 32)
}

async function sceneDataUri(scene) {
  if (!scene?.file || !/^[A-Za-z0-9._-]+$/.test(scene.file)) return ''
  const filename = path.resolve(root, 'assets', scene.file)
  if (!filename.startsWith(path.join(root, 'assets') + path.sep)) return ''
  const bytes = await readFile(filename)
  if (createHash('sha256').update(bytes).digest('hex') !== scene.sha256) throw new Error('明信片场景资源哈希不匹配。')
  return `data:image/webp;base64,${bytes.toString('base64')}`
}

export async function createPostcard(pack, tour, {outDir = path.join(root, 'runtime', 'postcards')} = {}) {
  const scene = tour.experience.stops.find(stop => stop.scene)?.scene
  const image = await sceneDataUri(scene)
  const date = xml(pack.date, 16)
  const fish = xml(tour.experience.fish.name, 24)
  const route = xml(tour.experience.route.title, 48)
  const keepsake = xml(tour.experience.keepsake.name, 36)
  const generated = xml(pack.generatedAt, 32)
  const freshness = tour.experience.freshness === 'stale'
    ? '每日内容已过期，不能当作今天的实况'
    : `公开内容采集于 ${generated}`
  const facts = pack.facts.slice(0, 3).map((fact, index) => `
    <text x="88" y="${405 + index * 42}" class="fact">${index + 1}. ${xml(fact.text, 55)}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-labelledby="title description">
  <title id="title">${fish}在鲸鲸小镇的一日旅行明信片</title>
  <desc id="description">${xml(scene?.alt || '鲸鲸小镇公开场景')}。真实公开事实与本地旅行叙事分离，不是 Godot 实机到场。</desc>
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d7e7df"/><stop offset="1" stop-color="#f9efd9"/></linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#314a42" flood-opacity=".16"/></filter>
    <clipPath id="scene-clip"><rect x="600" y="190" width="536" height="150" rx="18"/></clipPath>
  </defs>
  <style>
    text{font-family:"PingFang SC","Microsoft YaHei",sans-serif;fill:#283b42}.brand{font-size:18px;letter-spacing:4px;fill:#9c6945;font-weight:700}.title{font-size:34px;font-weight:700}.meta{font-size:17px;fill:#6c7c7e}.fact{font-size:17px}.small{font-size:14px;fill:#6c7c7e}.quote{font-size:16px;fill:#9c6945}.label{font-size:13px;fill:#457e88}
  </style>
  <rect width="1200" height="630" fill="#e8eee9"/>
  <rect x="32" y="28" width="1136" height="574" rx="28" fill="url(#sky)" filter="url(#shadow)"/>
  <text x="64" y="76" class="brand">WHALE TOWN · 鲸鲸来访</text>
  <text x="64" y="126" class="title">小镇的今天，也是小鱼的一天。</text>
  <text x="64" y="162" class="meta">${date} · ${fish} · ${route}</text>
  <rect x="64" y="190" width="500" height="150" rx="18" fill="#fffaf0"/>
  <text x="88" y="226" class="label">旅行纪念 · 不是游戏资产</text>
  <text x="88" y="264" class="title" style="font-size:25px">${keepsake}</text>
  <text x="88" y="308" class="small">${freshness}</text>
  <rect x="600" y="190" width="536" height="150" rx="18" fill="#fffaf0"/>
  ${image ? `<image href="${image}" x="600" y="190" width="536" height="150" preserveAspectRatio="xMidYMid slice" clip-path="url(#scene-clip)"/>` : ''}
  <rect x="600" y="312" width="536" height="28" fill="#fffaf0" clip-path="url(#scene-clip)"/>
  <text x="620" y="331" class="label">公开 L1 场景 · 本地一日游</text>
  <rect x="64" y="354" width="1072" height="154" rx="18" fill="#fffaf0"/>
  <text x="88" y="380" class="label">小镇的今天 · 真实公开事实</text>${facts}
  <text x="64" y="548" class="quote">明知童话只是文字编织的美梦，我仍甘愿沉溺其中。</text>
  <text x="64" y="578" class="small">真实公开事实与本地旅行叙事分离 · 不是 Godot 实机到场 · 实况以 Toy 与直播为准</text>
</svg>`
  await mkdir(outDir, {recursive: true})
  const filename = `${pack.date}-${tour.experience.route.id}-${safeName(tour.experience.fish.name)}.svg`
  const output = path.join(outDir, filename)
  await writeFile(output, svg, 'utf8')
  const href = pathToFileURL(output).href
  return {
    path: output,
    url: href,
    markdown: `旅行明信片已生成：${filename}\n\n[打开明信片](${href})\n\n可保存后发送到 QQ 或其他地方。真实公开事实与本地旅行叙事分离，不是实机到场。`,
  }
}
