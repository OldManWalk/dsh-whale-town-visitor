import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createTour, renderTourHtml} from '../src/tour.js'

const pack = JSON.parse(await readFile(new URL('../examples/day-pack.json', import.meta.url), 'utf8'))
delete pack.routes
pack.stories = []
const fallbackCases = [
  ['woods-farm', undefined, '林口'],
  ['garden-stage', undefined, '花圃'],
  ['woods-farm', '钓鱼台', '钓鱼台'],
  ['auto', undefined, '海边'],
  ['quiet-day', undefined, '海边'],
]
for (const routes of [undefined, []]) {
  if (routes !== undefined) pack.routes = routes
  for (const [routeId, location, expected] of fallbackCases) {
    const tour = createTour(pack, {routeId, location})
    assert.equal(tour.experience.route.id, 'quiet-day')
    assert.equal(tour.experience.stops[0].location, expected)
  }
}
const preferred = createTour(pack, {
  routeId: 'garden-stage',
  sceneId: 'forest-track-quiet',
  sceneChoices: [{id:'forest-track-quiet', location:'林口'}],
})
assert.equal(preferred.experience.stops[0].location, '林口')
console.log('11 cases for missing or empty preset routes and explicit postcard location passed.')

// Public day packs can omit presets. The route ID stays compatible, but a
// single chosen stop determines the local suggestion, story and keepsake.
const cases = [
  ['garden-stage', undefined, '花圃', '花圃叶签'],
  ['woods-farm', undefined, '林口', '松针书签'],
  ['quiet-day', undefined, '海边', '海风小贝壳'],
  ['auto', undefined, '海边', '海风小贝壳'],
  ['woods-farm', '钓鱼台', '钓鱼台', '水纹纸签'],
  ['garden-stage', '农田', '农田', '田埂纸签'],
  ['garden-stage', '林口', '林口', '松针书签'],
  ['quiet-day', '镇民广场', '镇民广场', '小镇旅行小签'],
  ['constructor', undefined, '海边', '海风小贝壳'],
  ['quiet-day', 'constructor', 'constructor', '小镇旅行小签'],
]
for (const empty of [true, false]) {
  const source = {...pack}
  if (empty) source.routes = []
  else delete source.routes
  const before = JSON.stringify(source)
  for (const [routeId,location,place,gift] of cases) {
    const tour = createTour(source, {routeId, location})
    const view = tour.experience
    assert.equal(view.route.id, 'quiet-day')
    assert.equal(view.stops[0].location, place)
    assert.equal(view.keepsake.name, gift)
    assert.ok(tour.markdown.includes(view.keepsake.text))
    const page = renderTourHtml(source,tour)
    assert.ok(page.includes(gift) && page.includes(view.keepsake.text))
    assert.ok(tour.story.includes(place))
    assert.doesNotMatch(view.keepsake.text, /已到|已经到|登岸|已购票|完成任务/)
    if (place!=='海边') assert.doesNotMatch(tour.markdown + page, /海风小贝壳/)
    if (place==='花圃') assert.doesNotMatch(tour.story, /演出|登岸/)
    const custom = createTour(source,{routeId,location,storyText:'纸上画了一片叶。'})
    assert.equal(custom.story,'纸上画了一片叶。')
    assert.equal(custom.experience.keepsake.name,gift)
  }
  assert.equal(JSON.stringify(source),before)
}
assert.equal(preferred.experience.keepsake.name,'松针书签')
console.log('20 stops, location overrides, original stories, markdown and local HTML passed.')
