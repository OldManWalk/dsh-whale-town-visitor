import assert from 'node:assert/strict'
import {mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {Resvg} from '@resvg/resvg-js'
import {apply, DEFAULT_PACK_URL, DEFAULT_PUBLIC_STATE_URL} from '../src/index.js'
import {validateDayPack} from '../src/day-pack.js'
import {createTour} from '../src/tour.js'
import {createPostcard, selectPostcardScene} from '../src/postcard.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const temporary = await mkdtemp(path.join(os.tmpdir(), 'whale-travel-test-'))
const requestedOutput = process.env.WHALE_TRAVEL_VALIDATION_DIR
const output = requestedOutput ? path.resolve(requestedOutput) : path.join(temporary, 'postcards')
const identityStorePath = path.join(temporary, 'identity.json')
const requests = []
const realFetch = globalThis.fetch
const checks = []

function register(config = {}) {
  const tools = []
  apply({tools: {register: tool => tools.push(tool)}}, {
    characterId: 'V046',
    includeQRCodes: false,
    identityStorePath,
    postcardDir: output,
    customCharacterPath: path.join(temporary, 'custom-character.png'),
    ...config,
  })
  assert.equal(tools.length, 4)
  return name => {
    const tool = tools.find(item => item.name === name)
    assert.ok(tool, `Missing tool: ${name}`)
    return tool
  }
}

function recordFetch(url, init) {
  requests.push({
    url: String(url),
    method: init?.method || 'GET',
    body: init?.body,
    authorization: new Headers(init?.headers).get('authorization'),
  })
  return realFetch(url, init)
}

async function assertPng(filename) {
  const bytes = await readFile(filename)
  assert.ok(bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
  assert.equal(bytes.readUInt32BE(16), 960)
  assert.equal(bytes.readUInt32BE(20), 960)
  assert.ok(bytes.length > 100000, 'PNG should contain the rendered scene, not a blank fallback')
}

try {
  await mkdir(output, {recursive: true})
  globalThis.fetch = recordFetch
  const tool = register()
  const today = await tool('whale_travel_today').execute({}, {})
  assert.ok(today.facts.length)
  assert.equal(today.freshness, 'current-day')
  assert.ok(['public-index', 'public-state'].includes(today.contentSource))
  assert.ok(today.environment.season)
  checks.push('默认公开来源、有效期与环境')

  const scenes = await tool('whale_travel_scenes').execute({}, {})
  assert.equal(scenes.scenes.length, 18)
  assert.equal(scenes.characters.length, 20)
  assert.equal(scenes.npcs.length, 9)
  assert.ok(scenes.scenes.every(scene => scene.ownerFoot?.length === 2))

  const invitations = []
  const listeners = []
  apply({
    tools: {register: () => {}},
    on: (name, listener) => listeners.push({name, listener}),
    agents: {get: id => id === 'fish' ? {inject: async value => invitations.push(value)} : null},
  }, {ambient: true, visitProbability: 1, now: () => Date.parse('2026-12-04T04:00:00Z')})
  assert.equal(listeners.length, 1)
  for (let index = 0; index < 2; index++) listeners[0].listener({id: 'fish'}, {type: 'turn/start'})
  listeners[0].listener({id: 'fish'}, {type: 'turn/end'})
  await new Promise(resolve => setImmediate(resolve))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(invitations.length, 1)
  assert.ok(invitations[0].content[0].text.includes('没有兴趣就照常略过'))
  assert.ok(invitations[0].content[0].text.includes('不要额外唤醒'))
  let failedInvites = 0
  const retryListeners = []
  apply({
    tools: {register: () => {}},
    on: (name, listener) => retryListeners.push(listener),
    agents: {get: () => ({inject: async () => { failedInvites++; if (failedInvites === 1) throw new Error('模拟注入失败') }})},
  }, {ambient: true, visitProbability: 1, now: () => Date.parse('2026-12-04T04:00:00Z')})
  retryListeners[0]({id: 'retry'}, {type: 'turn/start'})
  await new Promise(resolve => setImmediate(resolve))
  await new Promise(resolve => setImmediate(resolve))
  retryListeners[0]({id: 'retry'}, {type: 'turn/start'})
  await new Promise(resolve => setImmediate(resolve))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(failedInvites, 2)
  checks.push('已有回合可选邀请、忽略权、每日去重与失败重试')

  const undecided = await tool('whale_travel_tour').execute({characterName: '小洄'}, {})
  assert.equal(undecided.requiresChoice, true)
  assert.ok(undecided.routes.length > 0)
  assert.ok(undecided.markdown.includes('由你自己决定去不去'))

  const tour = await tool('whale_travel_tour').execute({characterName: '小洄', routeId: 'garden-stage'}, {})
  assert.equal(tour.experience.character.id, 'V046')
  assert.equal(tour.experience.storySource, 'context-fallback')
  assert.ok(tour.experience.environmentText)
  assert.ok(tour.experience.stops.every(stop => stop.sceneCandidates.length > 0))
  assert.ok(tour.story.includes(tour.experience.environmentText))
  assert.ok(tour.experience.modelInstruction.includes('只有故事确实发生 NPC 相遇'))
  checks.push('环境、公开事实、路线与 CG 候选进入旅行上下文')

  const storyText = '小洄决定只在海边坐一会儿，没有遇见其他角色。'
  const customTour = await tool('whale_travel_tour').execute({characterName: '小洄', characterId: 'V108', routeId: 'auto', storyText}, {})
  assert.equal(customTour.story, storyText)
  assert.equal(customTour.experience.storySource, 'user-dsh')
  const persistedTour = await tool('whale_travel_tour').execute({characterName: '小洄', routeId: 'auto'}, {})
  assert.equal(persistedTour.experience.character.id, 'V108')
  const desktopTool = register({characterId: 'V033'})
  const desktopTour = await desktopTool('whale_travel_tour').execute({characterName: '小洄'}, {})
  assert.equal(desktopTour.experience.character.id, 'V033')
  const restoredTour = await tool('whale_travel_tour').execute({characterName: '小洄'}, {})
  assert.equal(restoredTour.experience.character.id, 'V046')
  checks.push('工具换人和 Desktop 默认配置双向持久化')

  const normal = await tool('whale_travel_postcard').execute({
    characterName: '小洄',
    sceneId: 'shore-walk-quiet',
    storyText,
    memoryLine: '海风把今天吹得很慢。',
  }, {})
  assert.equal(normal.sceneId, 'shore-walk-quiet')
  assert.equal(normal.npcId, 'none')
  assert.equal(normal.includeQRCodes, false)
  assert.equal(normal.story, storyText)
  await Promise.all([stat(normal.svgPath), assertPng(normal.pngPath)])
  const normalSvg = await readFile(normal.svgPath, 'utf8')
  assert.ok(!normalSvg.includes('镇民小屋二维码'))
  assert.ok(normalSvg.includes('data:image/png;base64,'))

  const encounter = await tool('whale_travel_postcard').execute({
    characterName: '小洄',
    sceneId: 'stage-west-winter-night',
    storyText: '小洄在舞台边遇见小麦，听她说起今晚的歌。',
    npcId: 'xiaomai',
    includeQRCodes: true,
    memoryLine: '晚风把没唱完的歌留在灯下。',
  }, {})
  assert.equal(encounter.npcId, 'xiaomai')
  assert.equal(encounter.includeQRCodes, true)
  const encounterSvg = await readFile(encounter.svgPath, 'utf8')
  assert.ok(encounterSvg.includes('镇民小屋二维码'))
  assert.ok(encounterSvg.includes('B站直播间二维码'))
  assert.ok(encounterSvg.includes('与小麦相遇'))
  await assertPng(encounter.pngPath)
  checks.push('普通/NPC 明信片、二维码开关与 PNG/SVG 双输出')

  const atlas = await readFile(path.join(root, 'assets', 'characters', 'open_visitors.png'))
  const atlasUri = `data:image/png;base64,${atlas.toString('base64')}`
  const customSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="26" viewBox="0 0 24 26"><image href="${atlasUri}" width="384" height="234"/></svg>`
  const customBytes = new Resvg(customSvg).render().asPng()
  const customCharacterData = `data:image/png;base64,${Buffer.from(customBytes).toString('base64')}`
  const customTool = register({customCharacterData})
  const custom = await customTool('whale_travel_postcard').execute({
    characterName: '阿岚',
    sceneId: 'garden-path-quiet',
    storyText: '阿岚在自己的像素形象里走过花圃。',
  }, {})
  assert.equal(custom.customCharacter, true)
  await assertPng(custom.pngPath)

  const opaque = await readFile(path.join(root, 'assets', 'scenes', 'shore-walk-quiet.ce962b6aeb.png'))
  const opaqueTool = register({customCharacterData: `data:image/png;base64,${opaque.toString('base64')}`})
  await assert.rejects(
    opaqueTool('whale_travel_postcard').execute({characterName: '阿岚'}, {}),
    /透明通道/,
  )
  checks.push('自定义透明 PNG 与不透明图片拒绝')

  const example = JSON.parse(await readFile(path.join(root, 'examples', 'day-pack.json'), 'utf8'))
  const forbidden = structuredClone(example)
  forbidden.points = 1
  assert.throws(() => validateDayPack(forbidden), /禁止公开/)
  const unknownNpc = structuredClone(example)
  unknownNpc.routes[0].stops[0].npcId = 'unknown'
  assert.throws(() => validateDayPack(unknownNpc), /未知 NPC/)
  assert.deepEqual((await readdir(path.join(root, 'docs'))).sort(), ['latest.json', 'today.json'])
  checks.push('秘密字段、未知 NPC 与单日公开文件边界')

  const v2Source = path.join(root, 'fixtures', 'town-day-pack-v2.json')
  const v2 = JSON.parse(await readFile(v2Source, 'utf8'))
  const v2Tool = register({packUrl: v2Source})
  const v2Today = await v2Tool('whale_travel_today').execute({}, {})
  assert.equal(v2Today.schemaVersion, 'town-day-pack.v2')
  assert.ok(v2Today.visitReasons.some(choice => choice.id === 'review:stage-tune'))
  const v2Options = await v2Tool('whale_travel_tour').execute({characterName: '小洄'}, {})
  assert.equal(v2Options.requiresChoice, true)
  assert.ok(v2Options.options.some(choice => choice.kind === 'story'))
  const chosenStory = await v2Tool('whale_travel_tour').execute({
    characterName: '小洄',
    storyId: 'review:stage-tune',
    choiceReason: '想亲自看看舞台准备得怎么样了',
  }, {})
  assert.equal(chosenStory.experience.publicStory.id, 'review:stage-tune')
  assert.equal(chosenStory.experience.route.selectedBy, 'agent-story')
  assert.equal(chosenStory.experience.stops[0].npcMoments.length, 1)
  assert.ok(chosenStory.experience.stops[0].sceneCandidates.some(scene => scene.id === 'stage-west-quiet'))
  const storyPostcard = await v2Tool('whale_travel_postcard').execute({
    characterName: '小洄',
    storyId: 'review:stage-tune',
    npcId: 'xiaomai',
    storyText: '本地叙事中，小洄在舞台边与小麦相遇。',
  }, {})
  assert.equal(storyPostcard.storyId, 'review:stage-tune')
  assert.equal(storyPostcard.sceneId, 'stage-west-quiet')
  assert.equal(storyPostcard.worldRevision, v2.worldRevision)
  await assertPng(storyPostcard.pngPath)

  const updated = structuredClone(v2)
  updated.worldRevision += 1
  updated.stories[0].id = 'review:winter-night'
  updated.stories[0].title = '隔离演练 · 冬夜灯光'
  updated.stories[0].summary = '合成回放里，晚风舞台亮起冬夜灯光。'
  updated.stories[0].sceneIds = ['stage-west-winter-night']
  updated.npcMoments[0].storyId = 'review:winter-night'
  updated.scenes[0] = {
    id: 'stage-west-winter-night',
    file: 'stage-west-winter-night.76798dd814.webp',
    sha256: '76798dd8149745a0f2dbbd79f0abe0a41e6f1d4129dbc13fb6566850c04bac06',
    mime: 'image/webp',
    width: 480,
    height: 270,
    location: '晚风舞台',
    season: 'winter',
    period: 'night',
    sky: 'clear',
    neutral: false,
    ownerFoot: [0.48, 0.85],
    npcFoot: [0.65, 0.85],
    storyIds: ['review:winter-night'],
  }
  const updatedSource = path.join(temporary, 'updated-v2.json')
  await writeFile(updatedSource, JSON.stringify(updated))
  const updatedTool = register({packUrl: updatedSource})
  const updatedTour = await updatedTool('whale_travel_tour').execute({characterName: '小洄', storyId: 'review:winter-night'}, {})
  const updatedPostcard = await updatedTool('whale_travel_postcard').execute({characterName: '小洄', storyId: 'review:winter-night'}, {})
  assert.equal(updatedTour.experience.publicStory.id, 'review:winter-night')
  assert.equal(updatedPostcard.sceneId, 'stage-west-winter-night')
  assert.notEqual(storyPostcard.sceneId, updatedPostcard.sceneId)
  checks.push('v2 公开故事、NPC 近况与故事/CG 同步更新')

  const remote = structuredClone(updated)
  const remotePng = await readFile(path.join(root, 'assets', 'scenes', 'stage-west-winter-night.76798dd814.png'))
  const {createHash} = await import('node:crypto')
  remote.scenes[0] = {
    ...remote.scenes[0],
    id: 'remote-winter-night',
    file: undefined,
    url: 'https://cdn.example/remote-winter-night.png',
    sha256: createHash('sha256').update(remotePng).digest('hex'),
    mime: 'image/png',
    storyIds: ['review:winter-night'],
  }
  remote.stories[0].sceneIds = ['remote-winter-night']
  const remoteSource = path.join(temporary, 'remote-v2.json')
  await writeFile(remoteSource, JSON.stringify(remote))
  globalThis.fetch = async (url, init) => {
    if (String(url) === 'https://cdn.example/remote-winter-night.png') {
      requests.push({url: String(url), method: init?.method || 'GET', body: init?.body, authorization: new Headers(init?.headers).get('authorization')})
      return new Response(remotePng, {status: 200, headers: {'content-type': 'image/png'}})
    }
    return recordFetch(url, init)
  }
  const remoteTool = register({packUrl: remoteSource})
  const remotePostcard = await remoteTool('whale_travel_postcard').execute({characterName: '小洄', storyId: 'review:winter-night'}, {})
  assert.equal(remotePostcard.sceneId, 'remote-winter-night')
  await assertPng(remotePostcard.pngPath)
  assert.ok(requests.some(request => request.url === 'https://cdn.example/remote-winter-night.png' && request.authorization === null))
  checks.push('新增 HTTPS CG 哈希校验、内存缓存与免插件升级')
  globalThis.fetch = recordFetch

  const rainPack = structuredClone(example)
  rainPack.environment = {season: 'summer', phase: 'dusk', sky: 'light_rain', observationStatus: 'fresh', observedAtMs: 1}
  const rainTour = createTour(rainPack, {characterName: '小洄', character: customTour.experience.character, routeId: 'garden-stage'})
  assert.equal(selectPostcardScene(rainPack, rainTour, {location: '晚风舞台'}).scene.id, 'stage-west-dusk-rain')
  const rainPostcard = await createPostcard(rainPack, rainTour, {
    outDir: output,
    location: '晚风舞台',
    storyText: '隔离合成的雨天暮色，用于检查画面，不是真实天气记录。',
  })
  await assertPng(rainPostcard.pngPath)
  const winterPack = structuredClone(example)
  winterPack.environment = {season: 'winter', phase: 'night', sky: 'clear', observationStatus: 'fresh', observedAtMs: 1}
  const winterTour = createTour(winterPack, {characterName: '小洄', routeId: 'woods-farm'})
  assert.equal(selectPostcardScene(winterPack, winterTour, {location: '林口'}).scene.id, 'woods-winter-night')
  assert.notEqual(rainTour.story, winterTour.story)
  checks.push('天气、昼夜与建设上下文差异及匹配 CG')

  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://raw.githubusercontent.com/')) throw new Error('模拟静态源不可达')
    return recordFetch(url, init)
  }
  const liveFallback = await tool('whale_travel_today').execute({}, {})
  assert.equal(liveFallback.contentSource, 'public-state')
  assert.equal(liveFallback.freshness, 'current-day')

  globalThis.fetch = async () => { throw new Error('模拟断网') }
  const offline = await tool('whale_travel_today').execute({}, {})
  assert.equal(offline.contentSource, 'bundled-example')
  assert.equal(offline.date, example.date)
  assert.ok(['current-day', 'stale'].includes(offline.freshness))
  assert.ok(offline.notices.some(notice => notice.includes('恢复网络')))
  const customSourceTool = register({packUrl: 'https://example.invalid/latest.json'})
  await assert.rejects(customSourceTool('whale_travel_today').execute({}, {}), /清除自定义地址/)
  checks.push('静态源失败、公开快照回退、断网示例与显式地址错误')

  globalThis.fetch = recordFetch
  assert.ok(requests.length > 0)
  assert.ok(requests.every(request => request.method === 'GET' && request.body == null && request.authorization === null))
  assert.ok(requests.some(request => request.url === DEFAULT_PUBLIC_STATE_URL))
  assert.ok(!requests.some(request => request.url.includes('customCharacterData') || request.url.includes('base64')))
  checks.push('内容请求不发送模型 Key、授权头、自定义图片或请求体')

  console.log(JSON.stringify({
    ok: true,
    checks,
    defaultUrl: DEFAULT_PACK_URL,
    defaultSource: today.contentSource,
    date: today.date,
    facts: today.facts.length,
    publicScenes: scenes.scenes.length,
    previews: {normal: normal.pngPath, encounter: encounter.pngPath, custom: custom.pngPath, story: storyPostcard.pngPath, storyUpdate: updatedPostcard.pngPath, remote: remotePostcard.pngPath, rain: rainPostcard.pngPath},
  }, null, 2))
} finally {
  globalThis.fetch = realFetch
  await rm(temporary, {recursive: true, force: true})
}
