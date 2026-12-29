import {dayPackFreshness, validateDayPack} from './day-pack.js'
import {isMainProject,isPreparation} from './visitor-bulletin.js'
import {canonicalLocation, matchesSceneEnvironment} from './scenic-context.js'

function cleanText(value, fallback, limit = 80) {
  const text = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : ''
  return [...(text || fallback)].slice(0, limit).join('')
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]))
}

// These are local writing prompts, never travel records or proof of boarding.
// They do not introduce a preset route when the public pack has none.
const localPrompt = Symbol('local visit prompt')
const quietStops = new Map([
  ['花圃', {
    title: '在花圃边坐一会儿',
    action: '挑一片喜欢的叶子，用指尖在掌心描一描它的形状。',
    name: '花圃叶签', text: '一枚叶形书签，夹在今天舍不得翻过去的那一页。',
  }],
  ['林口', {
    title: '去林口听听风',
    action: '闭上眼睛，听听树梢那边有什么声音。',
    name: '松针书签', text: '两根松针画在纸上，尖尖刚好指着下次想走的路。',
  }],
  ['海边', {
    title: '在海边等一朵浪花',
    action: '靠着栏杆，看看哪一道小浪会先碰到岸边。',
    name: '海风小贝壳', text: '一枚画在手账上的小贝壳，旁边留了一点空白给海风。',
  }],
  ['钓鱼台', {
    title: '在钓鱼台看水纹',
    action: '看一圈水纹慢慢散开，等水面重新映出天空。',
    name: '水纹纸签', text: '一张画着同心圆的纸签，最外面那圈还没有画完。',
  }],
  ['田地', {
    title: '沿着田埂慢慢走',
    action: '顺着田埂的弯儿走一小段，看看泥土有几种颜色。',
    name: '田埂纸签', text: '一条弯弯的田埂画在纸角，正好能当手账的分隔线。',
  }],
])
const otherStop = {
  title: '在小镇慢慢逛',
  action: '留意一处喜欢的小细节，把它画在手账的角落里。',
  name: '小镇旅行小签', text: '一枚空白小签，留给这趟散步里最喜欢的细节。',
}

function chooseRoute(pack, fishName, routeId, location) {
  const routes = pack.routes || []
  if (!routes.length || location) {
    const preferred = routeId === 'garden-stage' ? '花圃' : routeId === 'woods-farm' ? '林口' : '海边'
    const place = location || preferred
    const prompt = quietStops.get(place) || quietStops.get(canonicalLocation(place)) || otherStop
    return {
      id: 'quiet-day',
      title: prompt.title,
      summary: '给自己留一点时间，在喜欢的地方停一停。',
      stops: [{location: place, title: prompt.title, action: prompt.action}],
      [localPrompt]: prompt,
    }
  }
  if (routeId && routeId !== 'auto') {
    const route = routes.find(item => item.id === routeId)
    if (route) return route
  }
  let hash = 0
  for (const char of `${fishName}:${pack.date}`) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return routes[hash % routes.length]
}

function keepsakeFor(route) {
  const routeId = route.id
  const prompt = route[localPrompt] || (routeId === 'woods-farm' ? quietStops.get('林口') : null)
  if (prompt) {
    const {name, text} = prompt
    return {name, text}
  }
  return {
    'garden-stage': {name: '花圃叶签', text: '一枚写着今日天气和心情的花圃叶签。'},
    'quiet-day': {name: '海风小贝壳', text: '一枚在旅行故事里捡到的海风小贝壳。'},
  }[routeId] || {name: '小镇旅行小签', text: '一枚记录本次旅行的小签。'}
}

function environmentText(environment = {}) {
  const seasons = {spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天'}
  const phases = {dawn: '天刚亮', morning: '早上', day: '白天', late_day: '午后', dusk: '傍晚', night: '夜里'}
  const skies = {clear: '天晴了', partly_cloudy: '有几朵云', overcast: '云层很厚', light_rain: '下着小雨', rain: '在下雨', snow: '雪正慢慢落', wind: '有风', fog: '起了雾'}
  const season = seasons[environment.season]
  const phase = phases[environment.phase]
  const weather = environment.observationStatus === 'fresh' && skies[environment.sky]
  return [phase || season, weather].filter(Boolean).join('，') || '沿着小路，慢慢走'
}

// Do not turn a town bulletin into a personal account of the trip.
// A dated invitation belongs in the town bulletin, not across the picture.
export function townLetter(pack, archived = false) {
  const date = archived ? `回看 ${pack.date} 的小镇` : '鲸鲸小镇'
  const project = pack.facts.find(isMainProject)
  const event = pack.facts.find(f => f.kind==='event' && f.id.startsWith('calendar:'))
    || pack.facts.find(f=>f.kind==='event' && !/已结算|已过期/u.test(f.text))
  const weather = pack.facts.find(f => f.kind==='weather')?.text
  const view = pack.facts.find(f=>f.kind==='scenery')?.text?.match(/「([^」]+)」/u)?.[1]
  const lead = pack.stories?.[0]?.title || (view ? `今天去看看「${view}」吧。` : '')
  const asRead = text => archived ? text?.replace(/今天/g,'那天').replace(/今晚/g,'那晚').replace(/当前天气/g,'那天的天气') : text
  const news = [project?.text,event?.text].filter(Boolean).map(asRead)
  return [`## ${date}`,...news,...(news.length<2 ? [asRead(weather),asRead(lead)] : [])].filter(Boolean).join('\n\n')
}

export function visitChoices(pack) {
  const stories = [...(pack.stories || [])].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  const storyChoices = stories.slice(0, 8).map(story => ({
    kind: 'story',
    id: story.id,
    title: story.title,
    text: story.summary,
    location: story.location,
    status: story.status,
    npcIds: story.npcIds,
    sceneIds: story.sceneIds,
  }))
  const priority=f=>f.id.startsWith('calendar:') ? 0 : isMainProject(f) ? 1 : isPreparation(f) ? 2 : 3
  const factChoices = pack.facts.filter(fact => ['project', 'event', 'scenery', 'update'].includes(fact.kind))
    .sort((a,b)=>priority(a)-priority(b)).slice(0, 4).map(fact => ({
    kind: 'fact',
    id: fact.id,
    title: isMainProject(fact) ? '搭建小麦的晚风舞台' : isPreparation(fact) ? '筹备跨年倒计时' :
      fact.kind === 'project' ? '看看建设进展' : '看看小镇今天的变化',
    text: fact.text,
  }))
  const calendar = factChoices.filter(item => item.id.startsWith('calendar:'))
  return [...calendar, ...storyChoices, ...factChoices.filter(item => !calendar.includes(item))]
}

export function createTourOptions(pack, {
  fishName,
  characterName,
  character,
  personality,
  contentSource = 'custom',
  notices = [],
  diary = null,
  recommendation = null,
  now = Date.now(),
} = {}) {
  validateDayPack(pack)
  const name = cleanText(characterName || fishName, '旅人', 24)
  const choices = visitChoices(pack)
  const routes = (pack.routes || []).map(route => ({id: route.id, title: route.title, summary: route.summary}))
  const stale = dayPackFreshness(pack,now)==='stale'
  const suggestions = routes.map(r=>r.title).join('、') || '去花圃坐坐，去林口听风，或去海边等一朵浪。'
  const markdown = `${townLetter(pack,stale)}\n\n${suggestions}\n\n由你自己决定去不去。想安静逛逛，随时都可以。想搭船，先看一眼班次吧。`
  return {
    requiresChoice: true,
    options: choices,
    routes,
    town: pack.town,
    markdown,
    experience: {
      schemaVersion: 'fish-tour-options.v1',
      date: pack.date,
      generatedAt: pack.generatedAt,
      validUntil: pack.validUntil,
      freshness: stale ? 'stale' : 'current-day',
      contentSource,
      notices,
      environment: pack.environment || {},
      environmentText: environmentText(pack.environment),
      ...(diary ? {publicDiary: diary} : {}),
      ...(recommendation ? {sceneRecommendation: recommendation} : {}),
      fish: {name, personality: cleanText(personality, '温柔、好奇，不急着把一天过完', 60)},
      ...(character ? {character} : {}),
      choices,
      routes,
    },
  }
}

function fallbackStory(pack, route, stops, fish) {
  const stop = stops[0]
  const prompt = route[localPrompt] || quietStops.get(stop.location) || quietStops.get(canonicalLocation(stop.location)) || otherStop
  const opening = environmentText(pack.environment)
  return `${opening}。${fish.name}想在${stop.location}停一停，${prompt.action}`
}

export function createTour(pack, {
  fishName,
  characterName,
  character,
  routeId,
  storyId,
  choiceReason,
  personality,
  storyText,
  contentSource = 'custom',
  notices = [],
  sceneChoices = [],
  location,
  sceneId,
  diary = null,
  recommendation = null,
  now = Date.now(),
} = {}) {
  validateDayPack(pack)
  const fallbackName = cleanText(characterName || fishName, '旅人', 24)
  let publicStory = storyId ? (pack.stories || []).find(story => story.id === storyId) : null
  if (storyId && !publicStory) throw new Error(`没有找到公开故事：${storyId}`)
  if (!publicStory && !location && !sceneId && (!routeId || routeId === 'auto') && !(pack.routes || []).length && pack.stories?.length) {
    publicStory = [...pack.stories].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0]
  }
  const requestedRoute = publicStory ? `story:${publicStory.id}` : routeId || 'auto'
  const route = publicStory ? {
    id: requestedRoute,
    title: publicStory.title,
    summary: publicStory.summary,
    stops: [{
      location: publicStory.location,
      title: publicStory.title,
      action: '去看看故事里的地方。',
    }],
  } : chooseRoute(pack, fallbackName, requestedRoute, location || sceneChoices.find(scene => scene.id === sceneId)?.location)
  if (!route) throw new Error(`没有找到路线：${requestedRoute}。请先查看可选路线或公开故事。`)
  const fish = {
    name: fallbackName,
    personality: cleanText(personality, '温柔、好奇，不急着把一天过完', 60),
  }
  const npcs = new Map(pack.npcs.map(npc => [npc.id, npc]))
  const stops = route.stops.map(stop => ({
    location: stop.location,
    title: stop.title,
    action: stop.action,
    ...(stop.npcId && npcs.has(stop.npcId) ? {npc: npcs.get(stop.npcId)} : {}),
    ...(publicStory ? {
      publicStory,
      npcContext: publicStory.npcIds.map(id => npcs.get(id)).filter(Boolean),
      npcMoments: (pack.npcMoments || []).filter(moment => moment.storyId === publicStory.id),
    } : {}),
    ...(stop.scene ? {scene: stop.scene} : {}),
    sceneCandidates: sceneChoices.filter(scene => (scene.matchesEnvironment ?? matchesSceneEnvironment(scene, pack.environment))
      && (publicStory ? publicStory.sceneIds.includes(scene.id) : canonicalLocation(scene.location) === canonicalLocation(stop.location)))
      .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))
      .slice(0, 6),
  }))
  const stale = dayPackFreshness(pack,now)==='stale'
  const experience = {
    schemaVersion: 'fish-tour.v1',
    date: pack.date,
    generatedAt: pack.generatedAt,
    validUntil: pack.validUntil,
    freshness: stale ? 'stale' : 'current-day',
    contentSource,
    notices,
    environment: pack.environment || {},
    environmentText: environmentText(pack.environment),
    fish,
    ...(character ? {character: {id: character.id, label: character.label, appearance: character.appearance, tile: character.tile, file: character.file, sha256: character.sha256}} : {}),
    route: {
      id: route.id,
      title: route.title,
      summary: route.summary,
      selectedBy: storyId ? 'agent-story' : routeId && routeId !== 'auto' ? 'agent-route' : 'plugin-suggestion',
    },
    visitChoice: {
      kind: publicStory ? 'story' : 'route',
      id: publicStory?.id || route.id,
      reason: cleanText(choiceReason, '想去这里走一走', 120),
      suggested: !storyId && (!routeId || routeId === 'auto'),
    },
    ...(publicStory ? {publicStory} : {}),
    ...(diary ? {publicDiary: diary} : {}),
    ...(recommendation ? {sceneRecommendation: recommendation} : {}),
    keepsake: keepsakeFor(route),
    townFacts: pack.facts,
    stops,
    boundaries: ['鲸鲸小镇。'],
    modelInstruction: `你是${fish.name}，${fish.personality}。说说路上最想带回家的一件小事，几句就好。主人给过 storyText 时原样保留。用 environment、townFacts 和 publicStory 核对地点与当日活动。筹备不等于定档。节目单只是邀请，不能据此断定出席或演出结束。问节日时优先看 calendar 事件，别把过往结算当成今天的演出。不要逐条转述字段、进度和采集时间。散步是本地游记，搭船另行确认，实机行程以回执为准。只有故事确实发生 NPC 相遇才设置 npcId。根据 stops.sceneCandidates 的描述、地点、季节、时段和天气，选一张合适的 sceneId。可参考 sceneRecommendation，不匹配时选同地点中性景。按画面决定人物脚点、比例与留白。明信片只配一句不超过 24 字的短句，写给收信人。需要发图时使用生成的 PNG，不截图或转发工具说明。`,
  }
  const customStory = cleanText(storyText, '', 2000)
  const story = customStory || fallbackStory(pack, route, stops, fish)
  const markdown = renderMarkdown(pack, route, story, stale)
  if (stale) experience.modelInstruction='今天的消息还没核实，只能回看 '+pack.date+' 的手记。'+experience.modelInstruction
  experience.storySource = customStory ? 'user-dsh' : 'context-fallback'
  return {experience, story, markdown, town: pack.town}
}

function renderMarkdown(pack, route, story, archived) {
  const title = archived ? `回看 ${pack.date} 的小镇` : route.title
  return `## ${title}\n\n${story}\n\n${keepsakeFor(route).text}`
}

// The journal is an optional local letter. A chat postcard is rendered from
// the scene in postcard.js and never from an HTML screenshot.
export function renderTourHtml(pack, tour) {
  const {route,keepsake,freshness} = tour.experience
  const heading = escapeHtml(route.title)
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${heading} · 鲸鲸小镇</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#343d36;background:#e8ede6;font:18px/2 "Noto Serif CJK SC","Songti SC",serif;overflow-wrap:anywhere}
main{max-width:36em;padding:clamp(1.4em,6vw,4em);margin:6vh auto;background:#fffbf0;box-shadow:0 15px 45px #27382310}
h1{font-size:clamp(24px,5vw,34px);line-height:1.45;margin:.65em 0 1.4em}h2{font-size:1.05em;margin:0;color:#996336}
aside{margin-top:2em;border-top:1px dashed #d5c6a7;padding-top:1em;color:#566254;font-size:.9em}
small,.notice{color:#686952;font-size:.8em;letter-spacing:.08em}.notice{margin-top:2em;text-align:right}
@media(max-width:640px){main{margin:0;min-height:100vh}}
</style>
</head>
<body><main>
<small>${freshness==='stale'?'旧日手记':'旅行手记'}</small>
<h1>${heading}</h1>
<p>${escapeHtml(tour.story)}</p>
<aside><h2>${escapeHtml(keepsake.name)}</h2>${escapeHtml(keepsake.text)}</aside>
<section class="card notice">鲸鲸小镇 · ${escapeHtml(pack.date)}</section>
</main></body></html>`
}
