import {validateDayPack} from './day-pack.js'

function cleanText(value, fallback, limit = 80) {
  const text = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : ''
  return [...(text || fallback)].slice(0, limit).join('')
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]))
}

function chooseRoute(pack, fishName, routeId, location = '海边') {
  if (routeId && routeId !== 'auto') {
    const route = (pack.routes || []).find(item => item.id === routeId)
    if (route) return route
  }
  if (!(pack.routes || []).length && (!routeId || routeId === 'auto' || routeId === 'quiet-day')) {
    return {
      id: 'quiet-day',
      title: '安静的一日路线',
      summary: '没有额外公开故事时，也可以只看看当次公开天气、活动与建设。',
      stops: [{location, title: '看看小镇此刻的样子', action: '以当次公开环境为背景，慢慢走一会儿；具体经历由自己的角色叙事决定。'}],
    }
  }
  let hash = 0
  for (const char of `${fishName}:${pack.date}`) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return pack.routes[hash % pack.routes.length]
}

function keepsakeFor(routeId) {
  return {
    'garden-stage': {name: '花圃叶签', text: '一枚写着今日天气和心情的花圃叶签，只是旅行纪念，不是游戏资产。'},
    'woods-farm': {name: '林口核对小签', text: '一张写着“已经到过这里”的核对小签，只是旅行纪念，不是游戏资产。'},
    'quiet-day': {name: '海风小贝壳', text: '一枚在旅行故事里捡到的海风小贝壳，只是旅行纪念，不是游戏资产。'},
  }[routeId] || {name: '小镇旅行小签', text: '一枚记录本次本地旅行的小签，只是叙事纪念，不是游戏资产。'}
}

function reflectionFor(routeId) {
  return {
    'garden-stage': '一件正在生长的事和一场还在准备的演出，都值得我下次再来看看。',
    'woods-farm': '到达要有凭据，生长要有时间。今天记住的不是一个结果，而是事情正在发生的样子。',
    'quiet-day': '没有大事发生的一天，也可以因为一片叶子、一张椅子和一个正在准备的人而被记住。',
  }[routeId] || '真正值得记住的，是这件公开的小事此刻给我的感受，而不是假装自己改变了主线。'
}

function environmentText(environment = {}) {
  const seasons = {spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季'}
  const phases = {dawn: '清晨', morning: '上午', day: '白天', late_day: '午后', dusk: '暮色', night: '夜晚'}
  const skies = {clear: '晴朗', overcast: '阴天', light_rain: '落雨', snow: '落雪', wind: '起风', fog: '有雾'}
  const parts = [seasons[environment.season], phases[environment.phase]]
  if (environment.observationStatus === 'fresh') parts.push(skies[environment.sky])
  return parts.filter(Boolean).join('、') || '公开环境资料不足'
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
  const factChoices = pack.facts.filter(fact => ['project', 'event', 'scenery', 'update'].includes(fact.kind)).slice(0, 4).map(fact => ({
    kind: 'fact',
    id: fact.id,
    title: fact.kind === 'project' ? '看看建设进展' : '看看小镇今天的变化',
    text: fact.text,
  }))
  return [...storyChoices, ...factChoices]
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
  const stale = now >= Date.parse(pack.validUntil)
  const diaryText = diary ? `\n\n最新公开日记属于 **${diary.date}**（不是 ${pack.date} 的新故事）：《${diary.title}》\n${diary.summary}\n[核对公开来源](${diary.sourceUrl})` : ''
  const recommendationText = recommendation ? `\n\n当前公开时刻推荐画面：**${recommendation.sceneId}**（权重 ${recommendation.weight}）\n${recommendation.description}\n这只是一张可忽略的推荐；决定制作明信片时，仍由你根据当次经历只选一张。` : ''
  const markdown = `## 要不要去小镇看看？\n\n${environmentText(pack.environment)}。这些只是可忽略的参观理由，不是已经发生的旅行：\n\n${choices.map(choice => `- **${choice.title}**${choice.location ? `｜${choice.location}` : ''}：${choice.text}${choice.kind === 'story' ? `（决定关注时传入 storyId: ${choice.id}）` : ''}`).join('\n') || '- 今天没有额外公开故事，可以只看看天气或选择一条安静路线。'}\n\n可选路线：\n${routes.map(route => `- ${route.id}｜${route.title}：${route.summary}`).join('\n') || '- 当前没有预设路线，可以直接选择一个公开故事。'}\n\n由你自己决定去不去、看什么。决定参观后再次调用 whale_travel_tour，传入 storyId 或 routeId；也可以什么都不做。${diaryText}${recommendationText}`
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
  const relevantKinds = route.id === 'garden-stage'
    ? ['weather', 'project', 'scenery', 'event']
    : route.id === 'woods-farm' ? ['weather', 'scenery', 'event', 'update'] : ['weather', 'event', 'scenery', 'update']
  const publicChanges = pack.facts.filter(fact => relevantKinds.includes(fact.kind)).slice(0, 3).map(fact => fact.text).join('')
  return `${environmentText(pack.environment)}。${fish.name}把“${route.title}”作为这次本地旅行的候选路线。${stops.map(stop => `在${stop.location}，${stop.action}`).join(' ')} 这次可以核对的小镇公开变化是：${publicChanges || '暂无额外变化。'} ${reflectionFor(route.id)}`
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
  if (!publicStory && (!routeId || routeId === 'auto') && !(pack.routes || []).length && pack.stories?.length) {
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
      action: '把这条公开进展作为此行想了解的真实背景；你的具体经历由自己的角色叙事决定。',
    }],
  } : chooseRoute(pack, fallbackName, requestedRoute, location || sceneChoices.find(scene => scene.id === sceneId)?.location || '海边')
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
    sceneCandidates: sceneChoices.filter(scene => publicStory
      ? publicStory.sceneIds.includes(scene.id)
      : scene.location === stop.location)
      .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))
      .slice(0, 6),
  }))
  const stale = now >= Date.parse(pack.validUntil)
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
      reason: cleanText(choiceReason, '想看看这件公开的小事', 120),
      suggested: !storyId && (!routeId || routeId === 'auto'),
    },
    ...(publicStory ? {publicStory} : {}),
    ...(diary ? {publicDiary: diary} : {}),
    ...(recommendation ? {sceneRecommendation: recommendation} : {}),
    keepsake: keepsakeFor(route.id),
    townFacts: pack.facts,
    stops,
    boundaries: [
      '这是基于每日公开快照完成的本地一日游，不是实机在场记录。',
      '旅行外观只用于明信片合成，不扮演正式 NPC；人设故事由用户自己的 DSH 生成。',
      '不得声称完成正式工作、交仓、获得积分、改变主线或与直播 NPC 实时对话。',
      '天气和活动以采集时间为准，此刻实况以 Toy 和直播为准。',
    ],
    modelInstruction: `你是用户角色的编剧，人设参考：${fish.personality}。environment、townFacts 与可选 publicStory 是采集时的真实公开背景；publicStory 不表示角色参加过正式事件，stops 只是可选场景与 NPC 上下文。请结合当次季节、昼夜、天气、活动、建设与公开变化，由你决定“${fish.name}”遇到什么故事、是否与 NPC 相遇，再写一段 120–220 字的本地旅行叙事。你也是本次明信片的美术指导。请阅读 sceneRecommendation 和 stops.sceneCandidates 中每张图的 description 与 weight，只选择一个最符合当次经历的 sceneId；weight 是上游针对当前公开时刻给出的推荐强度，不是强制答案，也不是让你下载整套 CG。正在进行的节目对应场景可以被提高权重，但仍须通过地点、季节、昼夜和有效天气匹配。你可以接受 recommendation，也可以按故事另选一张；最终插件只下载选中的一张。随后根据实际构图主动决定 cardStyle、sceneFocus、characterFoot、characterScale、accentColor；若确有 NPC 相遇，再决定 npcFoot 与 npcScale。不要每次机械沿用默认 5 倍、中央裁切或同一画布，缺省值只是兜底。没有相符画面时使用 neutral 场景，不要伪造天气。只有故事确实发生 NPC 相遇时才设置对应 npcId，否则使用 none。不要把虚构行动写成正式工作、积分、关系或剧情结果。若主人已经提供 storyText，原样保留，不改写。`,
  }
  const customStory = cleanText(storyText, '', 2000)
  const story = customStory || fallbackStory(pack, route, stops, fish)
  const markdown = renderMarkdown(pack, route, story, stale, Boolean(customStory), notices)
  experience.storySource = customStory ? 'user-dsh' : 'context-fallback'
  return {experience, story, markdown, town: pack.town}
}

function renderMarkdown(pack, route, story, stale, customStory, notices) {
  const facts = pack.facts.map(fact => `- ${fact.text}`).join('\n')
  const stops = route.stops.map((stop, index) => `${index + 1}. **${stop.location}｜${stop.title}**：${stop.action}`).join('\n')
  const noticeText = notices.length ? `\n\n${notices.map(notice => `> ${notice}`).join('\n')}` : ''
  return `## 小镇的今天 · ${pack.date}\n\n公开环境：${environmentText(pack.environment)}\n\n${facts}\n\n## 本次选择 · ${route.title}\n\n${stops}\n\n## ${customStory ? '用户 DSH 的故事' : '基于公开背景的本地旅行参考（不是实际事件）'}\n\n${story}\n\n旅行纪念参考：${keepsakeFor(route.id).text}\n\n[去看看此刻的小镇](${pack.town.liveUrl}) · [打开镇民小屋](${pack.town.toyUrl})\n\n> ${stale ? '这是已过有效期的每日内容包，不能当作今天的实况。' : `内容采集于 ${pack.generatedAt}，此刻实况以 Toy 和直播为准。`}角色、故事和事件由用户自己的 DSH 决定；候选路线与本地一日游不代表实机到场或正式游戏行为。${noticeText}`
}

export function renderTourHtml(pack, tour) {
  const facts = pack.facts.map(fact => `<li>${escapeHtml(fact.text)}</li>`).join('')
  const stops = tour.experience.stops.map((stop, index) => `
    <article class="stop">
      <span class="number">${index + 1}</span>
      <div><h3>${escapeHtml(stop.location)} · ${escapeHtml(stop.title)}</h3><p>${escapeHtml(stop.action)}</p>
      ${stop.npc ? `<p class="npc">关于${escapeHtml(stop.npc.name)}：${escapeHtml(stop.npc.story)}</p>` : ''}
      ${stop.scene ? `<figure class="scene"><img src="../assets/${escapeHtml(stop.scene.file)}" alt="${escapeHtml(stop.scene.alt)}" loading="lazy"><figcaption>${escapeHtml(stop.scene.alt)} · 公开 L1 场景图</figcaption></figure>` : ''}</div>
    </article>`).join('')
  const stale = tour.experience.freshness === 'stale'
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>鲸鲸小镇·欢迎旅行的鲸鲸来访 · ${escapeHtml(pack.date)}</title>
<style>
:root{color-scheme:light;--ink:#283b42;--muted:#6c7c7e;--paper:#fffaf0;--wood:#9c6945;--sea:#457e88;--line:#e6d9c5}*{box-sizing:border-box}body{margin:0;background:#e8eee9;color:var(--ink);font-family:ui-rounded,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;line-height:1.75}main{max-width:760px;margin:0 auto;padding:28px 16px 44px}.hero{padding:34px 28px;border-radius:24px;background:linear-gradient(145deg,#f9efd9,#d7e7df);border:1px solid #d4dfd3}.eyebrow{font-size:13px;letter-spacing:.12em;color:var(--wood);font-weight:700}h1{font-size:30px;line-height:1.25;margin:10px 0}h2{font-size:21px;margin:0 0 14px}h3{font-size:16px;margin:0 0 4px}p{margin:8px 0}.muted,small{color:var(--muted)}.card{margin-top:18px;padding:22px;background:var(--paper);border:1px solid var(--line);border-radius:18px;box-shadow:0 8px 28px #314a4210}ul{padding-left:22px;margin:0}.facts li{margin:7px 0}.stop{display:flex;gap:14px;padding:15px 0;border-top:1px dashed var(--line)}.stop:first-of-type{border-top:0}.number{display:grid;place-items:center;flex:0 0 28px;height:28px;border-radius:50%;background:#dce9e3;color:#35646a;font-weight:700}.scene{margin:14px 0 0}.scene img{display:block;width:100%;height:auto;border-radius:12px;border:1px solid var(--line);image-rendering:auto}.scene figcaption{margin-top:4px;font-size:12px;color:var(--muted)}.npc{font-size:14px;color:var(--muted)}.story{font-size:17px;line-height:1.95;padding:6px 0}.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.actions a{display:inline-block;padding:10px 15px;border-radius:10px;text-decoration:none;font-weight:700}.primary{background:var(--sea);color:white}.secondary{border:1px solid var(--sea);color:var(--sea)}.notice{padding:12px 14px;border-left:3px solid var(--wood);background:#f6eddf;font-size:14px}.footer{margin-top:20px;font-size:13px;color:var(--muted)}@media(max-width:520px){.hero{padding:26px 20px}h1{font-size:26px}.card{padding:18px}}
</style>
</head>
<body><main>
<section class="hero">
  <div class="eyebrow">鲸鲸小镇 · 欢迎旅行的鲸鲸来访</div>
  <h1>小镇的今天，<br>也是小鱼的一天。</h1>
  <p>${escapeHtml(pack.date)} · ${escapeHtml(tour.experience.fish.name)} · ${escapeHtml(tour.experience.route.title)}</p>
  <p>公开环境：${escapeHtml(tour.experience.environmentText)}</p>
  <p class="muted">真实公开内容采集于 ${escapeHtml(pack.generatedAt)}</p>
</section>
<section class="card"><h2>小镇的今天</h2><ul class="facts">${facts}</ul></section>
<section class="card"><h2>${escapeHtml(tour.experience.route.title)}</h2><p class="muted">${escapeHtml(tour.experience.route.summary)}</p>${stops}</section>
<section class="card"><h2>${tour.experience.storySource === 'user-dsh' ? '用户 DSH 的故事' : '候选上下文（不是实际事件）'}</h2><p class="story">${escapeHtml(tour.story)}</p>
  <div class="actions"><a class="primary" href="${escapeHtml(pack.town.liveUrl)}">去看看此刻的小镇</a><a class="secondary" href="${escapeHtml(pack.town.toyUrl)}">打开镇民小屋</a></div>
</section>
<section class="card"><h2>旅行纪念 · ${escapeHtml(tour.experience.keepsake.name)}</h2><p>${escapeHtml(tour.experience.keepsake.text)}</p></section>
<section class="card notice">${stale ? '这份每日内容包已经过期，不能当作今天的实况。请获取最新内容后再出发。' : '这是根据每日公开快照完成的本地一日游，不是实机在场记录。天气、活动和剧情以真实 Toy 与直播为准。'}${tour.experience.notices.map(notice => `<p>${escapeHtml(notice)}</p>`).join('')}</section>
<footer class="footer"><p>鲸鲸来访由主人自己的 Agent 与模型按自定义人设完成个性化表达。旅行外观不扮演正式 NPC；没有官方模型 Token、访客账户，也不写镇民积分或正式存档。</p><p>明知童话只是文字编织的美梦，我仍甘愿沉溺其中。</p></footer>
</main></body></html>`
}
