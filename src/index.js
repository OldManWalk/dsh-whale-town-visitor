import path from 'node:path'
import {fileURLToPath} from 'node:url'
import z from '@deepseek-ai/schemastery'
import {dayPackFreshness, readDayPack, readPublicDayPack} from './day-pack.js'
import {createTour, createTourOptions, visitChoices} from './tour.js'
import {registerVisitInvitations} from './ambient.js'
import {createPostcard, postcardSceneChoices, postcardNpcChoices} from './postcard.js'
import {resolveCharacter, characterChoices} from './identity.js'

export const name = 'whale-travel'
export const inject = ['tools', 'agents']
export const Config = z.object({
  ambient: z.boolean().default(true).volatile(),
  visitProbability: z.number().min(0).max(1).default(0.2).volatile(),
  includeQRCodes: z.boolean().default(false).volatile(),
  characterId: z.string().pattern(/^V(003|008|013|018|027|033|039|046|051|056|064|072|078|083|094|098|103|108|112|121)$/).default('V046').volatile(),
  customCharacterData: z.string().max(700000).default('').volatile(),
})

const objectOutput = {
  schema: {type: 'object', additionalProperties: true},
}

const travelProperties = {
  characterName: {type: 'string', description: '来访角色名字，不限于鲸鲸；留空叫旅人'},
  fishName: {type: 'string', description: 'characterName 的旧别名'},
  characterId: {type: 'string', pattern: '^V(003|008|013|018|027|033|039|046|051|056|064|072|078|083|094|098|103|108|112|121)$', description: '公开镇民 Character 编号。首次可由 DSH 决定，之后本地固定；只有用户明确要求才更换'},
  changeCharacter: {type: 'boolean', description: '仅在用户明确要求换一个旅行外观时为 true；未指定 characterId 时随机换一个不同的'},
  routeId: {type: 'string', enum: ['auto', 'garden-stage', 'woods-farm', 'quiet-day'], description: '大肥鱼决定参观后自主选择的路线；auto 只是插件建议，不代表她自己的选择'},
  storyId: {type: 'string', description: '大肥鱼想亲自看看的公开故事编号；与 routeId 同时提供时优先使用 storyId'},
  choiceReason: {type: 'string', description: '她为什么想看这件公开的小事，保留给她自己的叙事'},
  personality: {type: 'string', description: '用户自定义角色的人设、性格和说话方式，用于形成自己的旅行故事'},
  storyText: {type: 'string', description: '用户 DSH 按自己角色人设写好的旅行故事，原样使用，不由插件改写'},
}

function tourOptions(args, character) {
  return {
    characterName: args.characterName,
    fishName: args.fishName,
    character,
    routeId: args.routeId,
    storyId: args.storyId,
    choiceReason: args.choiceReason,
    personality: args.personality,
    storyText: args.storyText,
  }
}

export const DEFAULT_PACK_URL = 'https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-visitor/main/docs/latest.json'
export const DEFAULT_PUBLIC_STATE_URL = 'https://toy.oldmanwalk.top/api/toy/public-state'

export function apply(ctx, baseConfig = {}) {
  const fallbackPack = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'examples', 'day-pack.json')
  const configuredSource = baseConfig.packUrl || process.env.WHALE_TOWN_PACK_URL
  const load = async exec => {
    const options = {signal: exec?.signal}
    if (configuredSource) {
      try {
        const pack = await readDayPack(configuredSource, options)
        return {pack, contentSource: 'custom', notices: []}
      } catch (error) {
        throw new Error(`无法读取指定的小镇内容：${error.message} 请检查 packUrl 与网络，或清除自定义地址恢复默认来源。`)
      }
    }

    let indexError
    try {
      const pack = await readDayPack(DEFAULT_PACK_URL, options)
      if (dayPackFreshness(pack) === 'current-day') {
        return {pack, contentSource: 'public-index', notices: []}
      }
      indexError = new Error(`每日包日期为 ${pack.date}，已过有效期`)
    } catch (error) {
      indexError = error
    }

    try {
      const pack = await readPublicDayPack(DEFAULT_PUBLIC_STATE_URL, options)
      return {
        pack,
        contentSource: 'public-state',
        notices: dayPackFreshness(pack) === 'stale'
          ? ['公开快照也已过有效期；可以查看本地故事素材，但不要把它当作今天的实况。']
          : [],
      }
    } catch (liveError) {
      try {
        const pack = await readDayPack(fallbackPack, options)
        return {
          pack,
          contentSource: 'bundled-example',
          notices: [
            `暂时无法更新小镇内容：${liveError.message}`,
            `静态每日包也不可用：${indexError.message}`,
            '正在使用随包示例。恢复网络后重试；示例过期时不会冒充今天的小镇实况。',
          ],
        }
      } catch (fallbackError) {
        throw new Error(`公开内容与随包示例都无法读取：${fallbackError.message} 请重新安装插件，或设置可用的 packUrl。`)
      }
    }
  }

  if (baseConfig.ambient !== false && typeof ctx.on === 'function') {
    registerVisitInvitations(ctx, baseConfig)
  }

  ctx.tools.register({
    name: 'whale_travel_today',
    description: '读取鲸鲸小镇今天的真实公开内容：天气、公开活动、建设进展和可游览地点。不读取任何私人账户或积分。',
    parameters: {type: 'object', properties: {}, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: `鲸鲸小镇 ${value.date}：\n${value.facts.map(fact => `- ${fact.text}`).join('\n')}\n\n${value.freshness === 'stale' ? '这份内容包已过有效期，不能当作今天的实况。' : `内容采集于 ${value.generatedAt}，此刻实况以 Toy 和直播为准。`}${value.notices.length ? `\n${value.notices.join('\n')}` : ''}\n实时入口：${value.town.liveUrl}\n小屋：${value.town.toyUrl}`}],
    },
    async execute(_args, exec) {
      const {pack, contentSource, notices} = await load(exec)
      return {
        date: pack.date,
        generatedAt: pack.generatedAt,
        validUntil: pack.validUntil,
        freshness: dayPackFreshness(pack),
        schemaVersion: pack.schemaVersion,
        worldRevision: pack.worldRevision,
        facts: pack.facts,
        visitReasons: visitChoices(pack),
        environment: pack.environment || {},
        contentSource,
        notices,
        town: pack.town,
      }
    },
  })

  ctx.tools.register({
    name: 'whale_travel_scenes',
    description: '列出可由用户 DSH 自由选择的公开 CG 场景、地点、季节、天气、站位、镇民 Character 编号和 NPC 正式立绘。只提供上下文，不决定故事。',
    parameters: {type: 'object', properties: {}, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: `公开 CG 共 ${value.scenes.length} 张：\n${value.scenes.map(scene => `- ${scene.id}｜${scene.location}｜${scene.season}｜${scene.period}｜${scene.sky}`).join('\n')}\n\n镇民编号：${value.characters.map(item => item.id).join(', ')}\nNPC：${value.npcs.map(item => `${item.id}(${item.name})`).join(', ')}\n\n由用户自己的 DSH 决定故事、角色和相遇；插件只负责合成。`}],
    },
    async execute(_args, exec) {
      const {pack} = await load(exec)
      return {scenes: postcardSceneChoices(pack), characters: characterChoices(), npcs: postcardNpcChoices(), stories: pack.stories || []}
    },
  })

  ctx.tools.register({
    name: 'whale_travel_tour',
    description: '大肥鱼可以自主决定是否参观。未提供 storyId 或 routeId 时只返回可忽略的参观理由与选项，不生成旅行；她作出选择后，返回同一版本的公开事实、路线或故事和 NPC 上下文。候选不代表实际事件，镇民外观默认固定。',
    parameters: {type: 'object', properties: travelProperties, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const [content, character] = await Promise.all([
        load(exec),
        resolveCharacter({characterId: args.characterId, defaultCharacterId: baseConfig.characterId, storePath: baseConfig.identityStorePath}),
      ])
      if (!args.routeId && !args.storyId) {
        return createTourOptions(content.pack, {
          ...tourOptions(args, character),
          contentSource: content.contentSource,
          notices: content.notices,
        })
      }
      return createTour(content.pack, {
        ...tourOptions(args, character),
        contentSource: content.contentSource,
        notices: content.notices,
        sceneChoices: postcardSceneChoices(content.pack),
      })
    },
  })

  ctx.tools.register({
    name: 'whale_travel_postcard',
    description: '把用户自定义角色的小人、公开 L1 CG、当日真实事实和旅行纪念合成为 PNG 与 SVG 明信片，可直接保存分享；二维码默认关闭，可在设置中开启。不代表 Godot 实机到场。',
    parameters: {
      type: 'object',
      properties: {
        ...travelProperties,
        sceneId: {type: 'string', description: '由用户 DSH 按自己的故事直接选择公开 CG 场景 ID；留空则按 location 与公开天气匹配'},
        location: {type: 'string', enum: ['花圃', '晚风舞台', '林口', '田地', '海边'], description: '没有指定 sceneId 时使用的地点'},
        npcId: {type: 'string', enum: ['none', 'whale', 'claude', 'xiaomai', 'gpt', 'kimi', 'doubao', 'dounai', 'xiaoke', 'xiaoqian'], description: '由用户 DSH 决定这段故事是否与 NPC 相遇；普通旅行用 none'},
        memoryLine: {type: 'string', description: '用户 DSH 按角色和故事写的一句短句，不超过 24 字；留空使用地点句子'},
        keepsakeName: {type: 'string', description: '用户 DSH 为这次故事命名的旅行纪念；留空使用地点默认纪念'},
        includeQRCodes: {type: 'boolean', description: '是否带 Toy 与直播间二维码，默认 false；用户明确需要推广入口时设为 true'},
      },
      additionalProperties: false,
    },
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const [content, character] = await Promise.all([
        load(exec),
        resolveCharacter({characterId: args.characterId, defaultCharacterId: baseConfig.characterId, storePath: baseConfig.identityStorePath}),
      ])
      const tour = createTour(content.pack, {
        ...tourOptions(args, character),
        contentSource: content.contentSource,
        notices: content.notices,
        sceneChoices: postcardSceneChoices(content.pack),
      })
      return createPostcard(content.pack, tour, {
        signal: exec?.signal,
        outDir: baseConfig.postcardDir,
        includeQRCodes: args.includeQRCodes ?? baseConfig.includeQRCodes ?? false,
        sceneId: args.sceneId,
        location: args.location,
        npcId: args.npcId,
        storyText: args.storyText,
        memoryLine: args.memoryLine,
        keepsakeName: args.keepsakeName,
        customCharacterPath: baseConfig.customCharacterPath,
        customCharacterData: baseConfig.customCharacterData,
      })
    },
  })
}
