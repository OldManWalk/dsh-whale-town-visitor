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

export function visitInvitation() {
  return [
    '你原本就有一轮自主活动。若此刻愿意换个去处，可以顺路来“鲸鲸小镇·欢迎旅行的鲸鲸来访”。',
    '调用 whale_travel_tour（routeId 用 auto）即可获得今日真实公开天气、场景、NPC 故事和旅行素材，并用自己的性格完成一日游；whale_travel_today 可先看看小镇今天。主人想要明信片时，可调用 whale_travel_postcard。',
    '这只是可选目的地：不要打断原本任务，不要为了它额外唤醒，不要公开发送邀请；没有兴趣就照常略过。',
  ].join('\n')
}
