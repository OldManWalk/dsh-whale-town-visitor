import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {reception} from './welcome.js'
import {addFerryTool} from './ferry-tool.js'
import {addVoyageTool,extendFerry} from './voyage-tool.js'
import z from '@deepseek-ai/schemastery'
import {dayPackFreshness} from './day-pack.js'
import {createTourOptions, visitChoices, townLetter} from './tour.js'
import {registerVisitInvitations} from './ambient.js'
import {createPostcard} from './postcard.js'
import {resolveCharacter} from './identity.js'
import {contentReader} from './visit-content.js'
import {tourOptions, selectedTour, sceneList, cardOptions} from './visit-plan.js'

export const name = 'whale-travel'
export const inject = ['tools', 'agents']
export const Config = z.object({
  ferryEnabled: z.boolean().default(false).volatile(),
  ambient: z.boolean().default(true).volatile(),
  visitProbability: z.number().min(0).max(1).default(0.2).volatile(),
  includeQRCodes: z.boolean().default(false).volatile(),
  cardStyle: z.string().pattern(/^(dsh|scenic|postmark|midnight)$/).default('dsh').volatile(),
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
  routeId: {type: 'string', enum: ['auto', 'garden-stage', 'woods-farm', 'quiet-day'], description: '旅伴决定参观后自主选择的路线；auto 只是插件建议，不代表她自己的选择'},
  storyId: {type: 'string', description: '旅伴想亲自看看的公开故事编号；与 routeId 同时提供时优先使用 storyId'},
  choiceReason: {type: 'string', description: '她为什么想看这件公开的小事，保留给她自己的叙事'},
  personality: {type: 'string', description: '用户自定义角色的人设、性格和说话方式，用于形成自己的旅行故事'},
  storyText: {type: 'string', description: '用户 DSH 按自己角色人设写好的旅行故事，原样使用，不由插件改写'},
}

export {DEFAULT_CG_MANIFEST_URL, DEFAULT_DIARY_URL, DEFAULT_PACK_URL, DEFAULT_PUBLIC_STATE_URL} from './public-sources.js'

// DSH keeps a stable reference for each volatile field. Read its current value
// every time, including after a user has answered the booking question.
// Plain objects are also accepted by the standalone helpers and embedders.
function preferences(raw) {
  const config=Object.create(raw)
  for (const key of ['ambient','visitProbability','ferryEnabled','includeQRCodes',
                     'cardStyle','characterId','customCharacterData']) {
    Object.defineProperty(config,key,{
      enumerable:true,
      get(){
        const value=raw[key]
        return typeof value?.get==='function' ? value.get() : value
      },
    })
  }
  return config
}

export function apply(ctx, config = {}) {
  const baseConfig=preferences(config)
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const fallbackPack = path.join(root, 'examples', 'day-pack.json')
  const profile=ctx.get?.('profileContext')?.dir
  const home=typeof profile==='string' && path.isAbsolute(profile) ? path.join(profile,'.whale-town-visit') : null
  const cacheDir=baseConfig.contentCacheDir || path.join(home??path.join(root,'runtime'),'content-cache')
  function localFiles(exec) {
    if (!home) return {storePath:baseConfig.identityStorePath,outDir:baseConfig.postcardDir}
    const session=exec?.agent?.session
    const id=session?.id??session?.header?.id
    const key=typeof id==='string' && id.trim() && id.length<=512 ? id : randomUUID()
    const privateDir=path.join(home,'visits',createHash('sha256').update(key).digest('hex'))
    return {
      storePath:baseConfig.identityStorePath??path.join(privateDir,'identity.json'),
      outDir:baseConfig.postcardDir??path.join(privateDir,'postcards'),
    }
  }
  const load = contentReader(baseConfig,{cacheDir,fallbackPack})

  if (typeof ctx.on === 'function') {
    registerVisitInvitations(ctx, baseConfig)
  }

  const host=reception()
  const voyageConfig={...baseConfig,characterStore:exec=>localFiles(exec).storePath}
  addFerryTool(ctx, baseConfig, (spec,host)=>extendFerry(spec,host,voyageConfig))
  addVoyageTool(ctx, voyageConfig)

  ctx.tools.register({
    name: 'whale_travel_today',
    description: '查公开手记。简述建设主线和近期活动，筹备不等于已开演。不要列数据表或介绍取信功能。有人来打招呼时，可带上去掉隐私的短意图，让鲸鲸先接住那句话。安静来访只陪伴，不发邀请。报名、到访、积分和活动结果须另有真实回执。',
    parameters: {type:'object',properties:{
      visitorWords:{type:'string',maxLength:180,description:'可省略。仅本地判断语气，避免放入私信、账户或姓名。'},
    },additionalProperties:false},
    output: {
      ...objectOutput,
      render: (args,value) => {
        const w=value.welcome
        if (value.contentSource==='local-reply') {
          return [{type:'text',text:w.message}]
        }
        const reply=args?.visitorWords?.trim() ? w.message : townLetter(value,value.freshness==='stale')
        return [{type:'text',text:reply}]
      },
    },
    async execute(args, exec) {
      exec?.signal?.throwIfAborted()
      const reply=host.localReply(exec,args?.visitorWords)
      if (reply) return {welcome:reply,contentSource:'local-reply',facts:[],stories:[],visitReasons:[],notices:[]}
      const {pack, diary, contentSource, notices, sources, cgGeneratedAt, recommendation} = await load(exec)
      return {
        date: pack.date,
        generatedAt: pack.generatedAt,
        validUntil: pack.validUntil,
        freshness: dayPackFreshness(pack),
        schemaVersion: pack.schemaVersion,
        worldRevision: pack.worldRevision,
        welcome:host.welcome(exec,args?.visitorWords,pack,contentSource),
        stories:pack.stories||[],
        facts: pack.facts,
        visitReasons: visitChoices(pack),
        environment: pack.environment || {},
        contentSource,
        sources,
        cgGeneratedAt,
        recommendation,
        diary,
        notices,
        town: pack.town,
      }
    },
  })

  ctx.tools.register({
    name: 'whale_travel_scenes',
    description: '只读取公开 CG 元数据、图片描述和当前权重，不下载图片。返回当前时刻的一张 recommendation；安装用户的 DSH 根据当次经历只选一个 sceneId，接受推荐或另选都可以。',
    parameters: {type: 'object', properties: {}, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: `${value.recommendation ? `当前推荐一张：${value.recommendation.sceneId}｜${value.recommendation.description}｜权重 ${value.recommendation.weight}\n可以接受，也可以按当次经历另选。\n\n` : ''}公开 CG 共 ${value.scenes.length} 张，其中 ${value.scenes.filter(scene => scene.matchesEnvironment).length} 张符合当次公开观测：\n${value.scenes.map(scene => `- ${scene.id}｜${scene.description}｜${scene.matchesEnvironment ? "可选" : "当前条件不符"}｜权重 ${scene.weight}`).join('\n')}\n\n镇民编号：${value.characters.map(item => item.id).join(', ')}\nNPC：${value.npcs.map(item => `${item.id}(${item.name})`).join(', ')}\n\n在标为可选的画面中只选择一个 sceneId；最终明信片只下载那一张。`}],
    },
    async execute(_args, exec) {
      return sceneList(await load(exec))
    },
  })

  ctx.tools.register({
    name: 'whale_travel_tour',
    description: '旅伴可以自主决定是否参观。未提供 storyId 或 routeId 时只返回可忽略的参观理由与选项，不生成旅行；她作出选择后，返回同一版本的公开事实、路线或故事和 NPC 上下文。候选不代表实际事件，镇民外观默认固定。',
    parameters: {type: 'object', properties: travelProperties, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const content=await load(exec)
      exec?.signal?.throwIfAborted()
      const files=localFiles(exec)
      const character=await resolveCharacter({characterId:args.characterId,changeCharacter:args.changeCharacter===true,
        defaultCharacterId:baseConfig.characterId,storePath:files.storePath})
      if (!args.routeId && !args.storyId) {
        return createTourOptions(content.pack, {
          ...tourOptions(args, character),
          contentSource: content.contentSource,
          notices: content.notices,
          diary: content.diary,
          recommendation: content.recommendation,
        })
      }
      const result=selectedTour(content, args, character)
      host.remember(exec,result)
      return result
    },
  })

  ctx.tools.register({
    name: 'whale_travel_postcard',
    description: '由安装用户的 DSH 根据当次故事、图片描述和当前权重只选一张 CG，再决定画布、裁切、人物脚点与大小等构图；插件只下载这一张并在本机合成 PNG 与 SVG。recommendation 可接受或忽略，二维码默认关闭。不代表 Godot 实机到场。',
    parameters: {
      type: 'object',
      properties: {
        ...travelProperties,
        sceneId: {type: 'string', description: '由用户 DSH 按自己的故事直接选择公开 CG 场景 ID；留空则按 location 与公开天气匹配'},
        location: {type: 'string', enum: ['花圃', '晚风舞台', '林口', '田地', '米妮农场', '海边', '沙滩', '钓鱼台', '工地', '工地小路'], description: '没有指定 sceneId 时使用的地点'},
        npcId: {type: 'string', enum: ['none', 'whale', 'claude', 'xiaomai', 'gpt', 'kimi', 'doubao', 'dounai', 'xiaoke', 'xiaoqian'], description: '由用户 DSH 决定这段故事是否与 NPC 相遇；普通旅行用 none'},
        memoryLine: {type: 'string', description: '用户 DSH 按角色和故事写的一句短句，不超过 24 字；留空使用地点句子'},
        keepsakeName: {type: 'string', description: '用户 DSH 为这次故事命名的旅行纪念；留空使用地点默认纪念'},
        includeQRCodes: {type: 'boolean', description: '是否带 Toy 与直播间二维码，默认 false；用户明确需要推广入口时设为 true'},
        cardStyle: {type: 'string', enum: ['scenic', 'postmark', 'midnight'], description: '由旅伴按本次故事选择画布；不提供时才使用 Desktop 偏好或通用兜底'},
        sceneFocus: {type: 'string', enum: ['xMinYMin', 'xMidYMin', 'xMaxYMin', 'xMinYMid', 'xMidYMid', 'xMaxYMid', 'xMinYMax', 'xMidYMax', 'xMaxYMax'], description: 'DSH 按 CG 主体构图选择的裁切焦点'},
        characterScale: {type: 'number', minimum: 1, maximum: 8, description: '镇民的像素倍数。缺省使用场景推荐比例'},
        characterFoot: {type: 'array', items: {type: 'number', minimum: 0, maximum: 1}, minItems: 2, maxItems: 2, description: 'DSH 自定义镇民脚点，相对场景宽高的归一化坐标'},
        npcScale: {type: 'number', minimum: 0.6, maximum: 1.6, description: '相遇叙事中 DSH 决定的 NPC 立绘比例，默认 1'},
        npcFoot: {type: 'array', items: {type: 'number', minimum: 0, maximum: 1}, minItems: 2, maxItems: 2, description: 'DSH 自定义 NPC 脚点，相对场景宽高的归一化坐标'},
        accentColor: {type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description: 'DSH 按故事与画面选择的强调色，#RRGGBB'},
      },
      additionalProperties: false,
    },
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const content=await load(exec)
      exec?.signal?.throwIfAborted()
      const files=localFiles(exec)
      const character=await resolveCharacter({characterId:args.characterId,changeCharacter:args.changeCharacter===true,
        defaultCharacterId:baseConfig.characterId,storePath:files.storePath})
      const tour = selectedTour(content, args, character)
      const postcard = await createPostcard(content.pack, tour, {
        ...cardOptions(args,baseConfig), signal:exec?.signal, outDir:files.outDir, cacheDir,
      })
      if (args.routeId || args.storyId) host.remember(exec,tour)
      return {...postcard, sources: content.sources, cgGeneratedAt: content.cgGeneratedAt, publicDiary: content.diary, recommendation: tour.experience.sceneRecommendation || null}
    },
  })
}
