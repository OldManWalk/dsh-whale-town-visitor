import {apply, DEFAULT_PACK_URL} from '../src/index.js'

const tools = []
const ctx = {
  tools: {register: tool => tools.push(tool)},
  on: () => {},
}
apply(ctx, {ambient: false})
if (tools.length !== 4) throw new Error('Expected four travel tools')
const byName = name => {
  const tool = tools.find(item => item.name === name)
  if (!tool) throw new Error(`Missing tool: ${name}`)
  return tool
}
const today = await byName('whale_travel_today').execute({}, {})
if (!today.facts.length) throw new Error('Default source returned no facts')
if (!['current-day', 'stale'].includes(today.freshness)) throw new Error('Missing content freshness')
const scenes = await byName('whale_travel_scenes').execute({}, {})
if (scenes.scenes.length !== 18 || scenes.characters.length !== 20 || scenes.npcs.length !== 9) throw new Error('Incomplete public context')
const storyText = '小洄决定只在海边坐一会儿，没有遇见其他角色。'
const tour = await byName('whale_travel_tour').execute({characterName: '小洄', routeId: 'auto', storyText}, {})
if (tour.story !== storyText || tour.experience.storySource !== 'user-dsh') throw new Error('User DSH story was not preserved')
if (!tour.markdown.includes('本地一日游不代表实机到场')) throw new Error('Missing local-tour boundary')
const postcard = await byName('whale_travel_postcard').execute({characterName: '小洄', sceneId: 'shore-walk-quiet', storyText}, {})
if (!postcard.path.endsWith('.svg') || postcard.sceneId !== 'shore-walk-quiet' || postcard.story !== storyText) throw new Error('Postcard was not generated from user choices')
console.log(JSON.stringify({defaultUrl: DEFAULT_PACK_URL, facts: today.facts.length, freshness: today.freshness, publicScenes: scenes.scenes.length, route: tour.experience.route.id, storySource: tour.experience.storySource, postcard: postcard.path, fallbackWorks: true}, null, 2))
