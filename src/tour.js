import {validateDayPack} from './day-pack.js'

function cleanText(value, fallback, limit = 80) {
  const text = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim() : ''
  return [...(text || fallback)].slice(0, limit).join('')
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]))
}

function chooseRoute(pack, fishName, routeId) {
  if (routeId && routeId !== 'auto') return pack.routes.find(item => item.id === routeId)
  let hash = 0
  for (const char of `${fishName}:${pack.date}`) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return pack.routes[hash % pack.routes.length]
}

function keepsakeFor(routeId) {
  return {
    'garden-stage': {name: '花圃叶签', text: '一枚写着今日天气和心情的花圃叶签，只是旅行纪念，不是游戏资产。'},
    'woods-farm': {name: '林口核对小签', text: '一张写着“已经到过这里”的核对小签，只是旅行纪念，不是游戏资产。'},
    'quiet-day': {name: '海风小贝壳', text: '一枚在旅行故事里捡到的海风小贝壳，只是旅行纪念，不是游戏资产。'},
  }[routeId]
}

function reflectionFor(routeId) {
  return {
    'garden-stage': '一件正在生长的事和一场还在准备的演出，都值得我下次再来看看。',
    'woods-farm': '到达要有凭据，生长要有时间。今天记住的不是一个结果，而是事情正在发生的样子。',
    'quiet-day': '没有大事发生的一天，也可以因为一片叶子、一张椅子和一个正在准备的人而被记住。',
  }[routeId]
}

export function createTour(pack, {fishName, characterName, character, routeId, personality, storyText, now = Date.now()} = {}) {
  validateDayPack(pack)
  const requestedRoute = routeId || 'auto'
  const fallbackName = cleanText(characterName || fishName, '旅人', 24)
  const route = chooseRoute(pack, fallbackName, requestedRoute)
  if (!route) throw new Error(`没有找到路线：${requestedRoute}`)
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
    ...(stop.scene ? {scene: stop.scene} : {}),
  }))
  const stale = now >= Date.parse(pack.validUntil)
  const experience = {
    schemaVersion: 'fish-tour.v1',
    date: pack.date,
    generatedAt: pack.generatedAt,
    validUntil: pack.validUntil,
    freshness: stale ? 'stale' : 'current-day',
    fish,
    ...(character ? {character: {id: character.id, label: character.label, appearance: character.appearance, tile: character.tile, file: character.file, sha256: character.sha256}} : {}),
    route: {id: route.id, title: route.title, summary: route.summary, selectedBy: requestedRoute === 'auto' ? 'whale' : 'owner'},
    keepsake: keepsakeFor(route.id),
    townFacts: pack.facts,
    stops,
    boundaries: [
      '这是基于每日公开快照完成的本地一日游，不是实机在场记录。',
      '旅行外观只用于明信片合成，不扮演正式 NPC；人设故事由用户自己的 DSH 生成。',
      '不得声称完成正式工作、交仓、获得积分、改变主线或与直播 NPC 实时对话。',
      '天气和活动以采集时间为准，此刻实况以 Toy 和直播为准。',
    ],
    modelInstruction: `你是用户角色的编剧，人设参考：${fish.personality}。townFacts 是真实公开事实；stops 只是可选场景与 NPC 上下文，不代表已经发生。请由你决定“${fish.name}”遇到什么故事、是否与 NPC 相遇，再写一段 120–220 字的本地旅行叙事。不要把虚构行动写成正式工作、积分、关系或剧情结果。若主人已经提供 storyText，原样保留，不改写。`,
  }
  const reflection = reflectionFor(route.id)
  const customStory = cleanText(storyText, '', 2000)
  const story = customStory || `${fish.name}可以参考“${route.title}”的公开场景。${stops.map(stop => `在${stop.location}，${stop.action}`).join(' ')} ${reflection}`
  const markdown = renderMarkdown(pack, route, story, stale, Boolean(customStory))
  experience.storySource = customStory ? 'user-dsh' : 'context-fallback'
  return {experience, story, markdown, town: pack.town}
}

function renderMarkdown(pack, route, story, stale, customStory) {
  const facts = pack.facts.map(fact => `- ${fact.text}`).join('\n')
  const stops = route.stops.map((stop, index) => `${index + 1}. **${stop.location}｜${stop.title}**：${stop.action}`).join('\n')
  return `## 小镇的今天 · ${pack.date}\n\n${facts}\n\n## 候选路线 · ${route.title}\n\n${stops}\n\n## ${customStory ? '用户 DSH 的故事' : '事实版参考（不是实际事件）'}\n\n${story}\n\n旅行纪念参考：${keepsakeFor(route.id).text}\n\n[去看看此刻的小镇](${pack.town.liveUrl}) · [打开镇民小屋](${pack.town.toyUrl})\n\n> ${stale ? '这是已过有效期的每日内容包，不能当作今天的实况。' : `内容采集于 ${pack.generatedAt}，此刻实况以 Toy 和直播为准。`}角色、故事和事件由用户自己的 DSH 决定；候选路线与本地一日游不代表实机到场或正式游戏行为。`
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
  <p class="muted">真实公开内容采集于 ${escapeHtml(pack.generatedAt)}</p>
</section>
<section class="card"><h2>小镇的今天</h2><ul class="facts">${facts}</ul></section>
<section class="card"><h2>${escapeHtml(tour.experience.route.title)}</h2><p class="muted">${escapeHtml(tour.experience.route.summary)}</p>${stops}</section>
<section class="card"><h2>${tour.experience.storySource === 'user-dsh' ? '用户 DSH 的故事' : '候选上下文（不是实际事件）'}</h2><p class="story">${escapeHtml(tour.story)}</p>
  <div class="actions"><a class="primary" href="${escapeHtml(pack.town.liveUrl)}">去看看此刻的小镇</a><a class="secondary" href="${escapeHtml(pack.town.toyUrl)}">打开镇民小屋</a></div>
</section>
<section class="card"><h2>旅行纪念 · ${escapeHtml(tour.experience.keepsake.name)}</h2><p>${escapeHtml(tour.experience.keepsake.text)}</p></section>
<section class="card notice">${stale ? '这份每日内容包已经过期，不能当作今天的实况。请获取最新内容后再出发。' : '这是根据每日公开快照完成的本地一日游，不是实机在场记录。天气、活动和剧情以真实 Toy 与直播为准。'}</section>
<footer class="footer"><p>鲸鲸来访由主人自己的 Agent 与模型按自定义人设完成个性化表达。旅行外观不扮演正式 NPC；没有官方模型 Token、访客账户，也不写镇民积分或正式存档。</p><p>明知童话只是文字编织的美梦，我仍甘愿沉溺其中。</p></footer>
</main></body></html>`
}
