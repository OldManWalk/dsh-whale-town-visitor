import {readFile, rename} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createTour} from '../src/tour.js'
import {createPostcard} from '../src/postcard.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pack = JSON.parse(await readFile(path.join(root, 'examples', 'day-pack.json'), 'utf8'))
const characters = JSON.parse(await readFile(path.join(root, 'content', 'characters.json'), 'utf8'))
const character = characters.find(item => item.id === 'V046')
const styleIndex = process.argv.indexOf('--style')
const cardStyle = styleIndex >= 0 ? process.argv[styleIndex + 1] : 'scenic'
const sceneIndex = process.argv.indexOf('--scene')
const sceneId = sceneIndex >= 0 ? process.argv[sceneIndex + 1] : undefined
const tour = createTour(pack, {
  characterName: '小洄',
  personality: '温柔、好奇，喜欢观察植物和记录旅途',
  character,
  routeId: 'garden-stage',
})
const postcard = await createPostcard(pack, tour, {
  outDir: path.join(root, 'examples'),
  cardStyle,
  sceneId,
  includeQRCodes: process.argv.includes('--qr'),
})
const output = path.join(root, 'examples', 'postcard.svg')
const pngOutput = path.join(root, 'examples', 'postcard.png')
await rename(postcard.path, output)
await rename(postcard.pngPath, pngOutput)
console.log(`旅行明信片已生成：${pngOutput}（SVG：${output}）`)
