import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {packDigest, readDayPack} from '../src/day-pack.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = process.argv[2] || path.join(root, 'dist', 'latest.json')
const pack = await readDayPack(source)
console.log(JSON.stringify({
  valid: true,
  date: pack.date,
  generatedAt: pack.generatedAt,
  validUntil: pack.validUntil,
  facts: pack.facts.map(fact => fact.text),
  routes: (pack.routes || []).map(route => route.id),
  stories: (pack.stories || []).map(story => story.id),
  scenes: (pack.scenes || []).map(scene => scene.id),
  sha256: packDigest(pack),
}, null, 2))
