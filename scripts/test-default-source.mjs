import {apply, DEFAULT_PACK_URL} from '../src/index.js'

const tools = []
const ctx = {
  tools: {register: tool => tools.push(tool)},
  on: () => {},
}
apply(ctx, {ambient: false})
if (tools.length !== 3) throw new Error('Expected three travel tools')
const today = await tools[0].execute({}, {})
if (!today.facts.length) throw new Error('Default source returned no facts')
const tour = await tools[1].execute({fishName: '小洄', routeId: 'auto'}, {})
if (!tour.markdown.includes('本地一日游不代表实机到场')) throw new Error('Missing local-tour boundary')
if (!['current-day', 'stale'].includes(today.freshness)) throw new Error('Missing content freshness')
const postcard = await tools[2].execute({fishName: '小洄', routeId: 'garden-stage'}, {})
if (!postcard.path.endsWith('.svg')) throw new Error('Postcard was not generated')
console.log(JSON.stringify({defaultUrl: DEFAULT_PACK_URL, facts: today.facts.length, freshness: today.freshness, route: tour.experience.route.id, postcard: postcard.path, fallbackWorks: true}, null, 2))
