import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {Resvg} from '@resvg/resvg-js'
import {PNG} from 'pngjs'
import {apply, DEFAULT_PACK_URL, DEFAULT_PUBLIC_STATE_URL} from '../src/index.js'
import {validateDayPack, latestPointer, readDayPack} from '../src/day-pack.js'
import {cacheRemoteAsset, mergePackWithManifest, readCachedAsset, readCgManifest, validateCgManifest} from '../src/cg-library.js'
import {createTour} from '../src/tour.js'
import {createPostcard, postcardSceneChoices, recommendPostcardScene, selectPostcardScene} from '../src/postcard.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const temporary = await mkdtemp(path.join(os.tmpdir(), 'whale-travel-test-'))
const requestedOutput = process.env.WHALE_TRAVEL_VALIDATION_DIR
const output = requestedOutput ? path.resolve(requestedOutput) : path.join(temporary, 'postcards')
const identityStorePath = path.join(temporary, 'identity.json')
const requests = []
const shaOf=data=>createHash('sha256').update(data).digest('hex')
let completedImages=0
const realFetch = globalThis.fetch
const checks = []
let publicPreviews = null

function register(config = {}) {
  const tools = []
  apply({tools: {register: tool => tools.push(tool)}}, {
    characterId: 'V046',
    includeQRCodes: false,
    identityStorePath,
    postcardDir: output,
    customCharacterPath: path.join(temporary, 'custom-character.png'),
    contentCacheDir: path.join(temporary, 'content-cache'),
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
  return realFetch(url, init).then(response=>{
    if(response.ok && String(url).includes('dsh-whale-town-content/') && String(url).includes('/assets/')) completedImages++
    return response
  })
}

async function assertPng(filename) {
  const bytes = await readFile(filename)
  assert.ok(bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
  assert.equal(bytes.readUInt32BE(16), 960)
  assert.equal(bytes.readUInt32BE(20), 640)
  // Encoded size scales with the pixels' compressibility. Check the actual
  // image in all four quadrants, including the sky and the ground.
  const {data, width} = PNG.sync.read(bytes)
  for (const x0 of [24,480]) for (const y0 of [24,276]) {
    const shades = new Set()
    for(let y=y0;y<y0+240;y+=3) for(let x=x0;x<x0+450;x+=3) {
      const i=4*(y*width+x)
      assert.equal(data[i+3],255)
      shades.add(data.readUInt32BE(i))
    }
    assert.ok(shades.size>12, 'The card has a blank quadrant')
  }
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
  const builtins=postcardSceneChoices()
  assert.equal(builtins.length,18)
  assert.ok(builtins.every(scene=>scene.weight===1 && scene.description))
  const ids=new Set(scenes.scenes.map(scene=>scene.id))
  assert.equal(ids.size,scenes.scenes.length)
  assert.ok(builtins.every(scene=>ids.has(scene.id)))
  if (scenes.cgGeneratedAt) {
    const {manifest}=JSON.parse(await readFile(path.join(temporary,'content-cache','manifest-v2.json'),'utf8'))
    const additions=[...manifest.scenes,...(manifest.conditionedScenes??[])]
    assert.ok(additions.every(x=>ids.has(x.id)))
    assert.ok(scenes.scenes.length>=new Set([...builtins,...additions].map(scene=>scene.id)).size)
  }
  assert.equal(scenes.characters.length, 20)
  assert.equal(scenes.npcs.length, 9)
  assert.ok(scenes.scenes.every(scene => scene.ownerFoot?.length === 2))
  assert.ok(scenes.scenes.every(scene => scene.description && Number.isFinite(scene.weight) && scene.weight>=0 && scene.weight<=1000))
  assert.ok(scenes.recommendation?.sceneId)
  assert.ok(scenes.selectionGuidance.includes('只下载最终选中的一张'))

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
  assert.ok(undecided.options.length > 0)
  assert.ok(undecided.markdown.includes('由你自己决定去不去'))

  const tour = await tool('whale_travel_tour').execute({characterName: '小洄', routeId: 'quiet-day'}, {})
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

  const longLine = '这一句旅行心情故意写得比较长用来检查二维码和纪念戳旁边仍然能够保持清楚留白'
  const postmark = await tool('whale_travel_postcard').execute({
    characterName: '小洄',
    sceneId: 'shore-walk-quiet',
    cardStyle: 'postmark',
    memoryLine: longLine,
  }, {})
  const midnight = await tool('whale_travel_postcard').execute({
    characterName: '小洄',
    sceneId: 'stage-west-winter-night',
    cardStyle: 'midnight',
    npcId: 'xiaomai',
    memoryLine: longLine,
  }, {})
  assert.equal(normal.cardStyle, 'scenic')
  assert.equal(postmark.cardStyle, 'postmark')
  assert.equal(midnight.cardStyle, 'midnight')
  await Promise.all([assertPng(postmark.pngPath), assertPng(midnight.pngPath)])
  const postmarkSvg = await readFile(postmark.svgPath, 'utf8')
  assert.match(postmarkSvg, /aria-label="鲸鲸小镇"/u)
  assert.match(postmarkSvg, /<pattern id="ribbon"/)
  assert.equal(postmarkSvg.match(/<text\b/g).length,1)
  assert.ok(!postmarkSvg.includes(longLine))
  assert.ok(postmark.caption.length>0 && [...postmark.caption].length<=24)
  assert.ok(postmarkSvg.includes(postmark.caption))
  assert.doesNotMatch(postmarkSvg,/POSTCARD|公开环境|世界修订|采集于/)
  await assert.rejects(tool('whale_travel_postcard').execute({cardStyle: 'unknown'}, {}), /未知明信片版式/)
  checks.push('风景/邮戳/夜色三种版式与长句留白')

  const fused = await tool('whale_travel_postcard').execute({
    characterName: '小洄',
    sceneId: 'stage-west-winter-night',
    cardStyle: 'midnight',
    sceneFocus: 'xMaxYMid',
    characterScale: 6,
    characterFoot: [0.3, 0.82],
    npcId: 'xiaomai',
    npcScale: 0.8,
    npcFoot: [0.72, 0.84],
    accentColor: '#d8a7b1',
    memoryLine: '这一张的构图由我的故事决定。',
  }, {})
  assert.equal(normal.styleSource, 'fallback')
  assert.equal(postmark.styleSource, 'agent')
  assert.equal(fused.styleSource, 'agent')
  assert.equal(fused.fusion.characterScale, 6)
  assert.deepEqual(fused.fusion.characterFoot, [0.3, 0.82])
  assert.deepEqual(fused.fusion.npcFoot, [0.72, 0.84])
  const fusedSvg = await readFile(fused.svgPath, 'utf8')
  assert.ok(fusedSvg.includes('preserveAspectRatio="xMaxYMid slice"'))
  assert.ok(fusedSvg.includes('#d8a7b1'))
  await assertPng(fused.pngPath)
  await assert.rejects(tool('whale_travel_postcard').execute({characterFoot: [2, 0.5]}, {}), /归一化坐标/)
  await assert.rejects(tool('whale_travel_postcard').execute({characterScale: 20}, {}), /1–8/)
  await assert.rejects(tool('whale_travel_postcard').execute({accentColor: 'red'}, {}), /#RRGGBB/)
  assert.ok(scenes.scenes.every(scene => Array.isArray(scene.foregroundSafeRect)))
  checks.push('DSH 自定义裁切、脚点、比例、强调色与参数边界')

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
  unknownNpc.stories.push({id: 'invalid-npc', title: '无效引用', summary: '无效引用', location: '花圃', status: 'settled', publishedAt: example.generatedAt, npcIds: ['unknown'], sceneIds: [], sourceId: 'invalid'})
  assert.throws(() => validateDayPack(unknownNpc), /未知 NPC/)
  const legacyV1 = structuredClone(example)
  legacyV1.schemaVersion = 'town-day-pack.v1'
  assert.throws(() => validateDayPack(legacyV1), /只支持 town-day-pack.v2/)
  const docsRoot=path.join(root,'docs')
  const files=await readdir(docsRoot,{withFileTypes:true})
  const guides=new Set(['companion-preview.md','installation.md','integration.md','skill-art.md','visit.md'])
  assert.ok(files.every(file=>file.isFile()))
  assert.deepEqual(files.map(file=>file.name).sort(),[...guides,'latest.json','today.json'].sort())
  const pointer=JSON.parse(await readFile(path.join(docsRoot,'latest.json'),'utf8'))
  assert.equal(pointer.path,'today.json')
  assert.equal(pointer.sha256,shaOf(await readFile(path.join(docsRoot,'today.json'))))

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
  updated.environment = {season: 'winter', phase: 'night', sky: 'clear', observationStatus: 'fresh', observedAtMs: 1796364000000}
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
  // This image may already be in the real content-addressed cache. Re-encode
  // the fixture so its first transfer is independent of today's catalogue.
  const sourcePng = await readFile(path.join(root, 'assets', 'scenes', 'stage-west-winter-night.76798dd814.png'))
  const remotePng=PNG.sync.write(PNG.sync.read(sourcePng),{deflateLevel:1})
  assert.notDeepEqual(shaOf(sourcePng),shaOf(remotePng))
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
  assert.equal(requests.filter(request => request.url === 'https://cdn.example/remote-winter-night.png').length, 1)
  checks.push('新增 HTTPS CG 哈希校验、内存缓存与免插件升级')
  globalThis.fetch = recordFetch

  const rainPack = structuredClone(example)
  rainPack.environment = {season: 'summer', phase: 'dusk', sky: 'light_rain', observationStatus: 'fresh', observedAtMs: 1}
  const rainTour = createTour(rainPack, {characterName: '小洄', character: customTour.experience.character, routeId: 'quiet-day'})
  assert.equal(selectPostcardScene(rainPack, rainTour, {location: '晚风舞台'}).scene.id, 'stage-west-dusk-rain')
  const rainPostcard = await createPostcard(rainPack, rainTour, {
    outDir: output,
    location: '晚风舞台',
    storyText: '隔离合成的雨天暮色，用于检查画面，不是真实天气记录。',
  })
  await assertPng(rainPostcard.pngPath)
  const winterPack = structuredClone(example)
  winterPack.environment = {season: 'winter', phase: 'night', sky: 'clear', observationStatus: 'fresh', observedAtMs: 1}
  const winterTour = createTour(winterPack, {characterName: '小洄', routeId: 'quiet-day'})
  assert.equal(selectPostcardScene(winterPack, winterTour, {location: '林口'}).scene.id, 'woods-winter-night')
  assert.notEqual(rainTour.story, winterTour.story)
  checks.push('天气、昼夜与建设上下文差异及匹配 CG')

  const summerMorning = structuredClone(example)
  summerMorning.environment = {season: 'summer', phase: 'morning', sky: 'clear', observationStatus: 'fresh', observedAtMs: 1}
  const summerNight = structuredClone(summerMorning)
  summerNight.environment.phase = 'night'
  const beachStoryTour = {experience: {publicStory: {location: '海边', sceneIds: ['beach-clear']}}}
  assert.equal(selectPostcardScene(summerMorning, beachStoryTour, {sceneId: 'beach-clear'}).scene.id, 'beach-clear')
  assert.equal(selectPostcardScene(summerMorning, beachStoryTour, {}).scene.id, 'beach-clear')
  assert.equal(selectPostcardScene(summerNight, beachStoryTour, {location: '海边'}).scene.id, 'shore-walk-quiet')
  assert.equal(selectPostcardScene(summerNight, beachStoryTour, {sceneId: 'beach-clear'}).scene.id, 'shore-walk-quiet')
  assert.equal(selectPostcardScene(summerNight, beachStoryTour, {}).scene.id, 'shore-walk-quiet')
  const winterStage = {season: 'winter', phase: 'night', sky: 'clear', observationStatus: 'fresh', observedAtMs: 1}
  winterPack.environment = winterStage
  const stageTour = createTour(winterPack, {characterName: '小洄', routeId: 'quiet-day'})
  assert.equal(selectPostcardScene(winterPack, stageTour, {location: '晚风舞台'}).scene.id, 'stage-west-winter-night')
  for (const environment of [
    {...winterStage, sky: 'overcast'},
    {...winterStage, observationStatus: 'unavailable', observedAtMs: undefined},
  ]) {
    winterPack.environment = environment
    assert.equal(selectPostcardScene(winterPack, stageTour, {location: '晚风舞台'}).scene.id, 'stage-west-quiet')
    assert.equal(selectPostcardScene(winterPack, stageTour, {sceneId: 'stage-west-winter-night'}).scene.id, 'stage-west-quiet')
  }
  checks.push('beach-clear 普通/显式/故事统一匹配与舞台天气回退')

  const weightedPack = structuredClone(summerMorning)
  weightedPack.scenes = [
    {
      id: 'beach-clear', url: 'https://cdn.example/beach.png', sha256: '1'.repeat(64), mime: 'image/png', width: 480, height: 270,
      location: '沙滩', season: 'summer', period: 'morning', sky: 'clear', neutral: false,
      ownerFoot: [0.25, 0.85], npcFoot: [0.42, 0.85], storyIds: [], weight: 4,
      description: '清晨的沙滩，适合安静看海。',
    },
    {
      id: 'pier-clear', url: 'https://cdn.example/pier.png', sha256: '2'.repeat(64), mime: 'image/png', width: 480, height: 270,
      location: '钓鱼台', season: 'summer', period: 'morning', sky: 'clear', neutral: false,
      ownerFoot: [0.32, 0.84], npcFoot: [0.49, 0.84], storyIds: [], weight: 12,
      description: '节目当前推荐的钓鱼台，晨光落在浮漂旁。',
    },
  ]
  const weightedTour = {experience: {}}
  assert.equal(selectPostcardScene(weightedPack, weightedTour, {location: '海边'}).scene.id, 'pier-clear')
  const weightedRecommendation = recommendPostcardScene(weightedPack)
  assert.equal(weightedRecommendation.sceneId, 'pier-clear')
  assert.equal(weightedRecommendation.weight, 12)
  assert.ok(weightedRecommendation.description.includes('节目当前推荐'))
  assert.equal(recommendPostcardScene(weightedPack, {location: '海边'}).sceneId, 'pier-clear')
  const weightedStory = {experience: {publicStory: {location: '海边', sceneIds: ['beach-clear']}}}
  assert.equal(selectPostcardScene(weightedPack, weightedStory, {}).scene.id, 'beach-clear')
  weightedPack.environment.phase = 'night'
  assert.equal(selectPostcardScene(weightedPack, weightedTour, {location: '海边'}).scene.id, 'shore-walk-quiet')
  assert.ok(postcardSceneChoices(weightedPack).every(scene => scene.description && scene.weight > 0))
  const invalidWeight = structuredClone(v2)
  invalidWeight.scenes[0].weight = -1
  assert.throws(() => validateDayPack(invalidWeight), /推荐权重无效/)
  checks.push('单图描述、当前权重、可忽略推荐与天气安全优先级')

  const rawDirectory = path.join(temporary, 'raw-pack')
  await mkdir(rawDirectory, {recursive: true})
  const rawPackPath = path.join(rawDirectory, 'today.json')
  const rawLatestPath = path.join(rawDirectory, 'latest.json')
  const rawBytes = Buffer.from(`${JSON.stringify(example, null, 2)}\n`)
  const rawLatest = latestPointer(example, rawBytes)
  await Promise.all([writeFile(rawPackPath, rawBytes), writeFile(rawLatestPath, JSON.stringify(rawLatest))])
  assert.equal((await readDayPack(rawLatestPath)).date, example.date)
  const changedWhitespace = Buffer.from(rawBytes.toString('utf8').replace('\n  "date"', '\n   "date"'))
  await writeFile(rawPackPath, changedWhitespace)
  await assert.rejects(readDayPack(rawLatestPath), /原始字节哈希不匹配/)
  await writeFile(rawPackPath, rawBytes)
  await writeFile(rawLatestPath, JSON.stringify({...rawLatest, date: '1999-01-01'}))
  await assert.rejects(readDayPack(rawLatestPath), /日期、生成时间或有效期不一致/)
  const expiredPack = structuredClone(example)
  expiredPack.date = '2000-01-01'
  expiredPack.generatedAt = '2000-01-01T00:00:00.000Z'
  expiredPack.validUntil = '2000-01-02T00:00:00.000Z'
  const expiredPath = path.join(temporary, 'expired.json')
  await writeFile(expiredPath, JSON.stringify(expiredPack))
  const expired = await register({packUrl: expiredPath})('whale_travel_today').execute({}, {})
  assert.equal(expired.freshness, 'stale')
  checks.push('索引原始字节 SHA-256、日期/有效期一致性与旧内容过期')

  const oldScene = structuredClone(v2.scenes[0])
  const publishedScene = {
    ...oldScene,
    url: 'https://cdn.example/published-new.png',
    file: undefined,
    sha256: 'a'.repeat(64),
    mime: 'image/png',
    foregroundSafeRect: [0.16, 0.55, 0.83, 0.94],
  }
  const publishedManifest = {
    schemaVersion: 'whale-travel-cg-manifest.v1',
    generatedAt: v2.generatedAt,
    worldRevision: v2.worldRevision + 1,
    scenes: [publishedScene],
  }
  validateCgManifest(publishedManifest)
  const merged = mergePackWithManifest({...v2, scenes: [oldScene]}, publishedManifest)
  assert.equal(merged.scenes[0].url, publishedScene.url)
  assert.equal(merged.scenes[0].sha256, publishedScene.sha256)
  const linkedStory = v2.stories[0]
  const conditionedScene = {
    ...publishedScene, id:'rain-at-the-workbench', location:linkedStory.location, storyIds:[linkedStory.id],
    neutral:false, sky:'after_rain', period:'dusk', sourcePeriod:'dusk', requiredFacts:['rainbreak'],
  }
  const expanded = validateCgManifest({...publishedManifest,conditionedScenes:[conditionedScene]})
  const richerPack = mergePackWithManifest(v2,expanded)
  assert.equal(validateDayPack(richerPack),true)
  assert(richerPack.stories.find(story=>story.id===linkedStory.id).sceneIds.includes(conditionedScene.id))
  assert(!linkedStory.sceneIds.includes(conditionedScene.id))
  assert.equal(postcardSceneChoices(richerPack).find(item=>item.id===conditionedScene.id).matchesEnvironment,false)
  assert.throws(()=>validateCgManifest({...publishedManifest,conditionedScenes:[publishedScene]}),/编号重复/)
  globalThis.fetch = async () => new Response(remotePng, {status: 200, headers: {'content-type': 'image/png'}})
  await assert.rejects(
    cacheRemoteAsset('https://cdn.example/wrong-hash.png', '0'.repeat(64), {cacheDir: path.join(temporary, 'bad-hash-cache')}),
    /哈希不匹配/,
  )
  globalThis.fetch = recordFetch
  checks.push('同编号新清单优先与错误 CG 哈希拒绝')

  const etagUrl = 'https://cdn.example/cg-manifest.json'
  const etagCache = path.join(temporary, 'etag-cache')
  const etagHeaders = []
  const refreshedManifest = {
    ...publishedManifest,
    generatedAt: '2026-12-04T07:00:00.000Z',
    worldRevision: publishedManifest.worldRevision + 1,
    scenes: [{...publishedScene, url: 'https://cdn.example/refreshed.png', sha256: 'b'.repeat(64)}],
  }
  let manifestRequest = 0
  globalThis.fetch = async (_url, init) => {
    etagHeaders.push(new Headers(init?.headers).get('if-none-match'))
    manifestRequest += 1
    if (manifestRequest === 1) return new Response(JSON.stringify(publishedManifest), {status: 200, headers: {etag: '"cg-one"'}})
    if (manifestRequest === 2) return new Response(null, {status: 304})
    return new Response(JSON.stringify(refreshedManifest), {status: 200, headers: {etag: '"cg-two"'}})
  }
  const firstManifest = await readCgManifest(etagUrl, {cacheDir: etagCache})
  const unchangedManifest = await readCgManifest(etagUrl, {cacheDir: etagCache})
  const nextManifest = await readCgManifest(etagUrl, {cacheDir: etagCache})
  assert.equal(firstManifest.source, 'manifest-remote')
  assert.equal(unchangedManifest.source, 'manifest-cache')
  assert.equal(nextManifest.manifest.scenes[0].sha256, 'b'.repeat(64))
  assert.equal(etagHeaders[1], '"cg-one"')
  assert.equal(etagHeaders[2], '"cg-one"')

  const assetDirectory = path.join(temporary, 'asset-update-cache')
  const assetA = new Resvg('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#345678"/></svg>').render().asPng()
  const assetB = new Resvg('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#abcdef"/></svg>').render().asPng()
  const hashA = createHash('sha256').update(assetA).digest('hex')
  const hashB = createHash('sha256').update(assetB).digest('hex')
  const assetRequests = []
  globalThis.fetch = async url => {
    assetRequests.push(String(url))
    const bytes = String(url).endsWith('/a.png') ? assetA : assetB
    return new Response(bytes, {status: 200, headers: {'content-type': 'image/png'}})
  }
  const dataA = await cacheRemoteAsset('https://cdn.example/a.png', hashA, {cacheDir: assetDirectory})
  const dataB = await cacheRemoteAsset('https://cdn.example/b.png', hashB, {cacheDir: assetDirectory})
  assert.notEqual(dataA, dataB)
  assert.equal(await readCachedAsset(hashB, assetDirectory, {useMemory: false}), dataB)
  const requestCount = assetRequests.length
  await cacheRemoteAsset('https://cdn.example/b.png', hashB, {cacheDir: assetDirectory})
  assert.equal(assetRequests.length, requestCount)
  globalThis.fetch = recordFetch
  checks.push('ETag 304、同编号清单更新、新旧哈希素材与独立磁盘读回')

  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://raw.githubusercontent.com/')) throw new Error('模拟静态源不可达')
    return recordFetch(url, init)
  }
  const liveFallbackTool = register({contentCacheDir: path.join(temporary, 'live-fallback-cache')})
  const liveFallback = await liveFallbackTool('whale_travel_today').execute({}, {})
  assert.equal(liveFallback.contentSource, 'public-state')
  assert.equal(liveFallback.freshness, 'current-day')

  // Prime this test's cache through the checksum-verified path even when
  // the live smoke check started from the public-state fallback.
  const now = Date.now()
  const cacheFixture = {
    ...example,
    date: new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10),
    generatedAt: new Date(now - 1000).toISOString(),
    validUntil: new Date(now + 60 * 60 * 1000).toISOString(),
  }
  const fixtureJson = JSON.stringify(cacheFixture)
  const fixtureSource = new URL('today.json', DEFAULT_PACK_URL).href
  globalThis.fetch = async (url, init) => {
    if (String(url) === DEFAULT_PACK_URL) return new Response(JSON.stringify(latestPointer(cacheFixture, fixtureJson)))
    if (String(url) === fixtureSource) return new Response(fixtureJson)
    throw new Error('此用例只提供校验过的每日包，不混用公开 CG 和日记')
  }
  const isolatedCache = path.join(temporary, 'prime-only')
  const fixtureTool = register({contentCacheDir: isolatedCache})
  const cachePrime = await fixtureTool('whale_travel_today').execute({}, {})
  assert.equal(cachePrime.contentSource, 'public-index')
  globalThis.fetch = async () => { throw new Error('模拟断网') }
  const cachedOffline = await fixtureTool('whale_travel_today').execute({}, {})
  assert.ok(cachedOffline.contentSource.startsWith('public-cache'))
  const cachedDocument = JSON.parse(await readFile(path.join(isolatedCache, 'day-pack.json'), 'utf8'))
  assert.equal(cachedOffline.date, cachedDocument.pack.date)
  const offlineTool = register({contentCacheDir: path.join(temporary, 'empty-offline-cache')})
  const offline = await offlineTool('whale_travel_today').execute({}, {})
  assert.equal(offline.contentSource, 'bundled-example')
  assert.equal(offline.date, example.date)
  assert.ok(['current-day', 'stale'].includes(offline.freshness))
  assert.ok(offline.notices.some(notice => notice.includes('恢复网络')))
  const customSourceTool = register({packUrl: 'https://example.invalid/latest.json', contentCacheDir: path.join(temporary, 'missing-custom-cache')})
  await assert.rejects(customSourceTool('whale_travel_today').execute({}, {}), /清除自定义地址/)
  checks.push('静态源失败、公开快照回退、已校验缓存、无缓存示例与显式地址错误')

  if (process.env.WHALE_TRAVEL_PUBLIC_TEST === '1') {
    globalThis.fetch = recordFetch
    const publicTool = register({
      packUrl: 'https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/latest.json',
      contentCacheDir: path.join(temporary, 'public-content-cache'),
      postcardDir: path.join(output, 'public-explicit'),
      identityStorePath: path.join(temporary, 'public-identity.json'),
    })
    const publicToday = await publicTool('whale_travel_today').execute({}, {})
    assert.equal(publicToday.schemaVersion, 'town-day-pack.v2')
    assert.equal(publicToday.contentSource, 'custom')
    assert.equal(publicToday.sources.cgManifest, 'https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/cg-manifest.json')
    assert.ok(publicToday.diary?.date && publicToday.diary?.sourceUrl)
    const diaryChoice = publicToday.visitReasons.find(choice => choice.kind === 'story' && choice.id === publicToday.diary.id)
    if (diaryChoice) {
      assert.equal(publicToday.diary.date, publicToday.date)
    }
    const imageCalls=()=>new Set(requests.filter(request=>request.url.includes('dsh-whale-town-content/') && request.url.includes('/assets/')).map(request=>new URL(request.url).pathname.split('/').pop())).size
    const beforeSuccess=completedImages
    const assetRequestsBeforeMetadata = imageCalls()
    const publicScenes = await publicTool('whale_travel_scenes').execute({}, {})
    if (diaryChoice) assert.ok(publicScenes.stories.some(story => story.id === publicToday.diary.id))
    assert.ok(publicScenes.scenes.length > 0 && publicScenes.scenes.length <= 120)
    assert.ok(publicScenes.scenes.every(scene => scene.url && scene.foregroundSafeRect && scene.description))
    assert.ok(publicScenes.recommendation?.sceneId)
    const assetRequestsAfterMetadata = imageCalls()
    assert.equal(assetRequestsAfterMetadata, assetRequestsBeforeMetadata)
    const publicCard = await publicTool('whale_travel_postcard').execute({
      characterName: '小洄', location: '林口', storyText: '小洄沿着公开内容里的林口慢慢散步。',
    }, {})
    const chosen=publicScenes.scenes.find(scene=>scene.id===publicCard.sceneId)
    const {manifest}=JSON.parse(await readFile(path.join(temporary,'public-content-cache','manifest-v2.json'),'utf8'))
    const art=[...manifest.scenes,...(manifest.conditionedScenes??[])].find(scene=>scene.id===chosen.id)
    const digestList=JSON.parse(await readFile(path.join(root,'content/share-scenes.json'),'utf8')).scenes
    const downloads=digestList.some(scene=>scene.pngSha256===art.sha256)?0:1
    assert.equal(imageCalls(), assetRequestsAfterMetadata + downloads)
    assert.equal(completedImages,beforeSuccess+downloads)
    const rendered=await readFile(publicCard.svgPath,'utf8')
    const images=Array.from(rendered.matchAll(/data:image\/png;base64,([a-zA-Z0-9+\/=]+)/g))
    assert.ok(images.some(([,data])=>shaOf(Buffer.from(data,'base64'))===art.sha256))
    await assertPng(publicCard.pngPath)
    globalThis.fetch = async () => { throw new Error('模拟内容仓断网') }
    const cachedToday = await publicTool('whale_travel_today').execute({}, {})
    assert.ok(cachedToday.contentSource.startsWith('custom-cache'))
    assert.equal(cachedToday.date, publicToday.date)
    assert.equal(cachedToday.diary.date, publicToday.diary.date)
    const cachedCard = await publicTool('whale_travel_postcard').execute({
      characterName: '小洄离线', sceneId: publicCard.sceneId, storyText: '断网后使用同一套已经校验的公开内容与 CG。',
    }, {})
    await assertPng(cachedCard.pngPath)
    publicPreviews = {remote: publicCard.pngPath, offline: cachedCard.pngPath}
    globalThis.fetch = recordFetch
    checks.push('真实内容仓 v2、当天故事、按哈希选图与断网出图')
  }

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
    publicPreviews,
    previews: {normal: normal.pngPath, postmark: postmark.pngPath, midnight: midnight.pngPath, fused: fused.pngPath, encounter: encounter.pngPath, custom: custom.pngPath, story: storyPostcard.pngPath, storyUpdate: updatedPostcard.pngPath, remote: remotePostcard.pngPath, rain: rainPostcard.pngPath},
  }, null, 2))
} finally {
  globalThis.fetch = realFetch
  await rm(temporary, {recursive: true, force: true})
}
