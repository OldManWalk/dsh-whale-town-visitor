import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {readDayPack} from './day-pack.js'
import {createTour} from './tour.js'
import {shouldOfferVisit, visitInvitation} from './ambient.js'

export const name = 'whale-travel'
export const inject = ['tools', 'agents']

const objectOutput = {
  schema: {type: 'object', additionalProperties: true},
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

  if (baseConfig.ambient !== false) {
    const offered = new Set()
    ctx.on('session/event', (session, event) => {
      if (event.type !== 'turn/start') return
      const date = new Date((baseConfig.now?.() ?? Date.now()) + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
      const key = `${session.id}:${date}`
      if (offered.has(key) || !shouldOfferVisit(session.id, date, baseConfig.visitProbability ?? 0.2)) return
      const agent = ctx.agents?.get?.(session.id)
      if (!agent?.inject) return
      offered.add(key)
      if (offered.size > 512) offered.clear()
      void Promise.resolve(agent.inject({
        content: [{type: 'text', text: visitInvitation()}],
        source: {kind: 'plugin:whale-travel'},
      })).catch(() => {})
    })
  }

  ctx.tools.register({
    name: 'whale_travel_today',
    description: '读取鲸鲸小镇今天的真实公开内容：天气、公开活动、建设进展和可游览地点。不读取任何私人账户或积分。',
    parameters: {type: 'object', properties: {}, additionalProperties: false},
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: `鲸鲸小镇 ${value.date}：\n${value.facts.map(fact => `- ${fact.text}`).join('\n')}\n\n实时入口：${value.town.liveUrl}\n小屋：${value.town.toyUrl}`}],
    },
    async execute(_args, exec) {
      const pack = await load(exec)
      return {date: pack.date, generatedAt: pack.generatedAt, validUntil: pack.validUntil, facts: pack.facts, town: pack.town}
    },
  })

  ctx.tools.register({
    name: 'whale_travel_tour',
    description: '让自己的小鱼根据鲸鲸小镇今日公开内容完成一次本地一日游，返回真实小镇事实、旅行路线、故事素材和事实版故事。使用你自己的 Agent 性格与模型继续生成感悟，不需要官方 Token。',
    parameters: {
      type: 'object',
      properties: {
        fishName: {type: 'string', description: '小鱼名字，留空则叫小鱼'},
        routeId: {type: 'string', enum: ['auto', 'garden-stage', 'woods-farm', 'quiet-day'], description: '旅行路线，默认 auto，由鲸鲸自己决定'},
        personality: {type: 'string', description: '小鱼性格参考，用于形成自己的讲述和感悟'},
      },
      additionalProperties: false,
    },
    output: {
      ...objectOutput,
      render: (_args, value) => [{type: 'text', text: value.markdown}],
    },
    async execute(args, exec) {
      const pack = await load(exec)
      return createTour(pack, {fishName: args.fishName, routeId: args.routeId, personality: args.personality})
    },
  })
}
