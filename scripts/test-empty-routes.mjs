import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createTour} from '../src/tour.js'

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
