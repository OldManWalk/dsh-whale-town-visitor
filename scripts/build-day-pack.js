import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {buildDayPack, latestPointer, readJson} from '../src/day-pack.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const index = args.indexOf(name)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}
const snapshotSource = option('--snapshot', path.join(root, 'fixtures', 'public-state.json'))
const output = path.resolve(option('--out', path.join(root, 'dist')))
const publicOutput = path.join(root, 'docs')
const exampleOutput = path.join(output, '..', 'examples', 'day-pack.json')

const [snapshot, npcs, routes, scenes] = await Promise.all([
  readJson(snapshotSource),
  readJson(path.join(root, 'content', 'npcs.json')),
  readJson(path.join(root, 'content', 'routes.json')),
  readJson(path.join(root, 'content', 'scenes.json')),
])
const pack = buildDayPack(snapshot, {npcs, routes, scenes})
const serialized = `${JSON.stringify(pack, null, 2)}\n`
const latest = latestPointer(pack, serialized)
await mkdir(output, {recursive: true})
await mkdir(publicOutput, {recursive: true})
await mkdir(path.dirname(exampleOutput), {recursive: true})
await Promise.all([
  writeFile(path.join(output, 'today.json'), serialized),
  writeFile(path.join(output, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`),
  writeFile(path.join(publicOutput, 'today.json'), serialized),
  writeFile(path.join(publicOutput, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`),
  writeFile(exampleOutput, `${JSON.stringify(pack, null, 2)}\n`),
])
console.log(JSON.stringify({date: pack.date, facts: pack.facts.length, routes: pack.routes.length, sha256: latest.sha256, output}, null, 2))
