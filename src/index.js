import path from 'node:path'
import {fileURLToPath} from 'node:url'
import z from '@deepseek-ai/schemastery'
import {readDayPack} from './day-pack.js'
import {createTour} from './tour.js'
import {createPostcard, postcardSceneChoices, postcardNpcChoices} from './postcard.js'
import {resolveCharacter, characterChoices} from './identity.js'

export const name = 'whale-travel'
export const inject = ['tools']
export const Config = z.object({
  includeQRCodes: z.boolean().default(true).volatile(),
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
  routeId: {type: 'string', enum: ['auto', 'garden-stage', 'woods-farm', 'quiet-day'], description: '旅行路线，默认 auto，由角色自己决定'},
  personality: {type: 'string', description: '用户自定义角色的人设、性格和说话方式，用于形成自己的旅行故事'},
  storyText: {type: 'string', description: '用户 DSH 按自己角色人设写好的旅行故事，原样使用，不由插件改写'},
}

function tourOptions(args, character) {
  return {
    characterName: args.characterName,
    fishName: args.fishName,
    character,
    routeId: args.routeId,
    personality: args.personality,
    storyText: args.storyText,
  }
}

export const DEFAULT_PACK_URL = 'https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-visitor/main/docs/latest.json'

export function apply(ctx, baseConfig = {}) {
  const fallbackPack = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'examples', 'day-pack.json')
  const sources = baseConfig.packUrl || process.env.WHALE_TOWN_PACK_URL
    ? [baseConfig.packUrl || process.env.WHALE_TOWN_PACK_URL]
    : [DEFAULT_PACK_URL, fallbackPack]
  const load = async exec => {
    let lastError
    for (const source of sources) {
      try {
        return await readDayPack(source, {signal: exec?.signal})
      } catch (error) {
        lastError = error
      }
    }
    throw lastError
  }

  ctx.tools.register({
    name: 'whale_travel_today',
    description: '读取鲸鲸小镇今天的真实公开内容：天气、公开活动、建设进展和可游览地点。不读取任何私人账户或积分。',
    parameters: {type: 'object', properties: {}, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: `鲸鲸小镇 ${value.date}：\n${value.facts.map(fact => `- ${fact.text}`).join('\n')}\n\n${value.freshness === 'stale' ? '这份内容包已过有效期，不能当作今天的实况。' : `内容采集于 ${value.generatedAt}，此刻实况以 Toy 和直播为准。`}\n实时入口：${value.town.liveUrl}\n小屋：${value.town.toyUrl}`}],
    },
    async execute(_args, exec) {
      const pack = await load(exec)
      const freshness = Date.now() >= Date.parse(pack.validUntil) ? 'stale' : 'current-day'
      return {date: pack.date, generatedAt: pack.generatedAt, validUntil: pack.validUntil, freshness, facts: pack.facts, town: pack.town}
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
    async execute() {
      return {scenes: postcardSceneChoices(), characters: characterChoices(), npcs: postcardNpcChoices()}
    },
  })

  ctx.tools.register({
    name: 'whale_travel_tour',
    description: '提供鲸鲸小镇今日公开事实、候选路线和 NPC 上下文，供用户自己的 DSH 自由决定角色、故事和事件；这些候选不代表实际发生。镇民外观默认固定，用户可明确要求更换。',
    parameters: {type: 'object', properties: travelProperties, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const [pack, character] = await Promise.all([load(exec), resolveCharacter({...args, characterId: args.characterId ?? baseConfig.characterId})])
      return createTour(pack, tourOptions(args, character))
    },
  })

  ctx.tools.register({
    name: 'whale_travel_postcard',
    description: '把用户自定义角色的小人、公开 L1 CG、当日真实事实和旅行纪念合成为 SVG 明信片，默认附 Toy 与直播间二维码，可关闭二维码。保存后可发到 QQ；不代表 Godot 实机到场。',
    parameters: {
      type: 'object',
      properties: {
        ...travelProperties,
        sceneId: {type: 'string', description: '由用户 DSH 按自己的故事直接选择公开 CG 场景 ID；留空则按 location 与公开天气匹配'},
        location: {type: 'string', enum: ['花圃', '晚风舞台', '林口', '田地', '海边'], description: '没有指定 sceneId 时使用的地点'},
        npcId: {type: 'string', enum: ['none', 'whale', 'claude', 'xiaomai', 'gpt', 'kimi', 'doubao', 'dounai', 'xiaoke', 'xiaoqian'], description: '由用户 DSH 决定这段故事是否与 NPC 相遇；普通旅行用 none'},
        memoryLine: {type: 'string', description: '用户 DSH 按角色和故事写的一句短句，不超过 24 字；留空使用地点句子'},
        keepsakeName: {type: 'string', description: '用户 DSH 为这次故事命名的旅行纪念；留空使用地点默认纪念'},
        includeQRCodes: {type: 'boolean', description: '是否带 Toy 与直播间二维码，默认 true；用户不想带时设为 false'},
      },
      additionalProperties: false,
    },
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const [pack, character] = await Promise.all([load(exec), resolveCharacter({...args, characterId: args.characterId ?? baseConfig.characterId})])
      const tour = createTour(pack, tourOptions(args, character))
      return createPostcard(pack, tour, {
        includeQRCodes: args.includeQRCodes ?? baseConfig.includeQRCodes ?? true,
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
