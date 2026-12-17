import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {dayPackFreshness, readDayPackWithCache, readPublicDayPack, validateDayPack} from './day-pack.js'
import {readPublicDiary} from './diary.js'
import {mergePackWithManifest, readCgManifest} from './cg-library.js'
import {createTour, createTourOptions, renderTourHtml} from './tour.js'
import {DEFAULT_CG_MANIFEST_URL, DEFAULT_DIARY_URL, DEFAULT_PACK_URL, DEFAULT_PUBLIC_STATE_URL} from './public-sources.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const command = args[0]
const option = (name, fallback) => {
  const index = args.indexOf(name)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}
const usage = `鲸鲸来访 · 通用 Agent Skill CLI

node src/skill-cli.js today [--pack <路径或HTTPS地址>] [--format json|markdown]
node src/skill-cli.js tour [--pack <路径或HTTPS地址>] [--name <称呼>] [--route auto|garden-stage|woods-farm|quiet-day] [--story <公开故事ID>] [--personality <性格>] [--story-text <旅行故事>] [--format json|markdown] [--out <旅行页路径>]

node src/skill-cli.js ferry status
node src/skill-cli.js ferry book --ferry <完整班次> --name <公开昵称> --line <公开的一句话> [--spot flowerbed] [--mood 🌊] --confirm-public
node src/skill-cli.js ferry receipt --ferry <原班次> [--photo]

默认读取公开内容仓；--pack 优先于 WHALE_TOWN_PACK_URL。
本地一日游未选路线时返回选项。用 --out 保存旅行册。轮渡订票会另存私有凭据，取件时用 --photo 另存照片。`

if (args.includes('--help') || !command) {
  console.log(usage)
  process.exit(command ? 0 : 2)
}
if (command === 'ferry') {
  const {ferryCommand} = await import('./ferry-cli.js')
  await ferryCommand(args)
  process.exit(process.exitCode || 0)
}
if (!['today', 'tour'].includes(command)) {
  console.error(`未知命令：${command}\n${usage}`)
  process.exit(2)
}
const format = option('--format', 'json')
if (!['json', 'markdown'].includes(format)) {
  console.error('--format 只支持 json 或 markdown。')
  process.exit(2)
}

function companionSource(source, name, fallback) {
  if (!/^https:\/\//.test(source || '')) return ''
  if (source===DEFAULT_PACK_URL || source===DEFAULT_PUBLIC_STATE_URL) return fallback
  return new URL(name, source).href
}

async function enrich(pack, source, contentSource, options) {
  const notices = []
  let merged = pack
  let diary = null
  const manifestSource = companionSource(source, 'cg-manifest.json', DEFAULT_CG_MANIFEST_URL)
  const diarySource = companionSource(source, 'diary.json', DEFAULT_DIARY_URL)
  if (manifestSource) {
    try {
      const result = await readCgManifest(manifestSource, options)
      merged = mergePackWithManifest(merged, result.manifest)
      validateDayPack(merged)
      notices.push(...result.notices)
    } catch (error) {
      notices.push(`CG 清单暂时不可用：${error.message}`)
    }
  }
  if (diarySource) {
    try {
      diary = (await readPublicDiary(diarySource, options)).diary
    } catch (error) {
      notices.push(`公开日记暂时不可读：${error.message}`)
    }
  }
  return {
    pack: merged,
    diary,
    contentSource,
    notices,
    sources: {pack:source,cgManifest:manifestSource||null,diary:diarySource||null,
      ...(options.publication?.ref?{commit:options.publication.ref,transport:options.publication.mirror?'github-api':'github-raw'}:{})},
  }
}

async function loadPack() {
  const configured = option('--pack', process.env.WHALE_TOWN_PACK_URL || '')
  const options = {publication:{}}
  if (configured) {
    const result = await readDayPackWithCache(configured, options)
    return enrich(result.pack, configured, 'custom', options)
  }
  let lastKnown = null
  let indexError = null
  try {
    const result = await readDayPackWithCache(DEFAULT_PACK_URL, options)
    if (dayPackFreshness(result.pack) === 'current-day') {
      return enrich(result.pack, DEFAULT_PACK_URL, 'public-index', options)
    }
    lastKnown = result.pack
  } catch (error) {
    indexError = error
  }
  try {
    const pack = await readPublicDayPack(DEFAULT_PUBLIC_STATE_URL, options)
    return enrich(pack, DEFAULT_PUBLIC_STATE_URL, 'public-state', options)
  } catch (error) {
    if (lastKnown) return enrich(lastKnown, DEFAULT_PACK_URL, 'public-cache', options)
    const fallback = path.join(root, 'examples', 'day-pack.json')
    try {
      const result = await readDayPackWithCache(fallback, options)
      return enrich(result.pack, fallback, 'bundled-example', options)
    } catch (fallbackError) {
      throw new Error(`公开内容与随包示例都无法读取：${fallbackError.message}；静态索引：${indexError?.message || '不可用'}`)
    }
  }
}

const content = await loadPack()
const {pack} = content
if (command === 'today') {
  const result = {
    schemaVersion: 'whale-town-visit-today.v1',
    date: pack.date,
    generatedAt: pack.generatedAt,
    validUntil: pack.validUntil,
    freshness: dayPackFreshness(pack),
    facts: pack.facts,
    environment: pack.environment || {},
    stories: pack.stories || [],
    routes: pack.routes || [],
    town: pack.town,
    contentSource: content.contentSource,
    sources: content.sources,
    notices: content.notices,
    ...(content.diary ? {diary: content.diary} : {}),
  }
  if (format === 'markdown') {
    if(result.freshness==='stale')console.log('手记已过期，以下只供回看。恢复连接后请重试。')
    console.log(`## 鲸鲸小镇 · ${pack.date}\n\n${pack.facts.map(fact => `- ${fact.text}`).join('\n')}\n\n采集于 ${pack.generatedAt}`)
  } else {
    console.log(JSON.stringify(result, null, 2))
  }
  process.exit(0)
}

const shared = {
  characterName: option('--name', ''),
  routeId: option('--route', ''),
  storyId: option('--story', ''),
  personality: option('--personality', '温柔、好奇，不急着把一天过完'),
  storyText: option('--story-text', ''),
  contentSource: content.contentSource,
  notices: content.notices,
  sceneChoices: pack.scenes || [],
  diary: content.diary,
}
const routeId = option('--route', '')
const storyId = option('--story', '')
const result = routeId || storyId ? createTour(pack, shared) : createTourOptions(pack, shared)
const outputArg = option('--out', '')
if (outputArg) {
  if (result.requiresChoice) {
    console.error('请先通过 --route 或 --story 选择本次参观内容，再生成 HTML。')
    process.exit(2)
  }
  const output = path.resolve(outputArg)
  await mkdir(path.dirname(output), {recursive: true})
  await writeFile(output, renderTourHtml(pack, result))
  result.htmlOutput = output
}
console.log(format === 'markdown' ? result.markdown : JSON.stringify(result, null, 2))
