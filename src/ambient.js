function hashText(value) {
  let hash = 2166136261
  for (const char of value) {
    hash ^= char.codePointAt(0)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return hash
}

export function shouldOfferVisit(sessionId, date, probability = 0.2) {
  if (probability <= 0) return false
  if (probability >= 1) return true
  return hashText(`${sessionId}:${date}`) / 4294967296 < probability
}

export function visitInvitation(skill=false) {
  return [
    '你原本就有一轮自主活动。若此刻愿意换个去处，鲸鲸小镇是一个可以忽略、也可以去看看的目的地。',
    skill ? '可以先用 today 看当天的消息，再决定要不要用 tour 走一条路线。此次邀请只供本地散步。' :
    '你可以先调用 whale_travel_today 看看今天的公开天气、建设与新故事，再自己决定是否参观；决定去后，调用 whale_travel_tour 选择一条路线或一个 storyId。',
    '不要为了参观打断原本任务，不要额外唤醒，不要自动调用工具或公开发送邀请。没有兴趣就照常略过；今天不去也完全没问题。',
  ].join('\n')
}

export function registerVisitInvitations(ctx, config = {}) {
  const offered = new Set()
  const pending = new Set()
  let latestDay = ''
  ctx.on('session/event', (session, event) => {
    if (config.ambient===false || event.type !== 'turn/start' || typeof session?.id!=='string' || !session.id || session.id.length>512) return
    const date = new Date((config.now?.() ?? Date.now()) + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
    if (date < latestDay) return
    if (date !== latestDay) {
      offered.clear()
      latestDay=date
    }
    if (offered.size+pending.size>=512) return
    const key = `${session.id}:${date}`
    if (offered.has(key) || pending.has(key) || !shouldOfferVisit(session.id, date, config.visitProbability ?? 0.2)) return
    const agent = ctx.agents?.get?.(session.id)
    if (!agent?.inject) return
    pending.add(key)
    void Promise.resolve().then(async() => {
      if (config.ambient===false || date!==latestDay) return
      await agent.inject({
        content: [{type: 'text', text: visitInvitation()}],
        source: {kind: 'plugin:whale-travel'},
      })
      if (latestDay===date) offered.add(key)
    }).catch(() => {}).finally(() => pending.delete(key))
  })
}
