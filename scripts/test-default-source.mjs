import {apply, DEFAULT_PACK_URL} from '../src/index.js'

const tools = []
const ctx = {
  tools: {register: tool => tools.push(tool)},
  on: () => {},
}
apply(ctx, {ambient: false})
if (tools.length !== 2) throw new Error('Expected two travel tools')
const today = await tools[0].execute({}, {})
if (!today.facts.length) throw new Error('Default source returned no facts')
const tour = await tools[1].execute({fishName: '小洄', routeId: 'auto'}, {})
if (!tour.markdown.includes('本地一日游不代表实机到场')) throw new Error('Missing local-tour boundary')
console.log(JSON.stringify({defaultUrl: DEFAULT_PACK_URL, facts: today.facts.length, route: tour.experience.route.id, fallbackWorks: true}, null, 2))
