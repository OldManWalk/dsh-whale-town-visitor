import {readFile, rename} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createTour} from '../src/tour.js'
import {createPostcard} from '../src/postcard.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pack = JSON.parse(await readFile(path.join(root, 'examples', 'day-pack.json'), 'utf8'))
const tour = createTour(pack, {fishName: '小洄', routeId: 'garden-stage'})
const postcard = await createPostcard(pack, tour, {outDir: path.join(root, 'examples')})
const output = path.join(root, 'examples', 'postcard.svg')
await rename(postcard.path, output)
console.log(`旅行明信片已生成：${output}`)
