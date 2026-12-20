import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {readDayPack} from './day-pack.js'
import {createTour, renderTourHtml} from './tour.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const option = (name, fallback) => {
  const index = args.indexOf(name)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}
const source = option('--pack', path.join(root, 'examples', 'day-pack.json'))
const output = path.resolve(option('--out', path.join(root, 'examples', 'tour.html')))
// Legacy npm run tour keeps a local journal by default. Explicit image
// requests use the very same compositor as OpenClaw, never an HTML file.
if (!/\.html?$/iu.test(output)) {
  process.argv = [process.execPath, fileURLToPath(new URL('./skill-cli.js',import.meta.url)), 'tour',
    ...args.filter(x=>x!=='--print'), ...(args.includes('--pack')?[]:['--pack',source]),
    ...(args.includes('--route')?[]:['--route','auto'])]
  await import('./skill-cli.js')
} else {
  const pack = await readDayPack(source)
  const tour = createTour(pack, {
    fishName: option('--name', '小鱼'),
    routeId: option('--route', 'auto'),
    personality: option('--personality', '温柔、好奇，不急着把一天过完'),
  })
  await mkdir(path.dirname(output), {recursive: true})
  await writeFile(output, renderTourHtml(pack, tour))
  console.log(JSON.stringify({date: pack.date, route: tour.experience.route.id, freshness: tour.experience.freshness, output}, null, 2))
  if (args.includes('--print')) console.log(tour.markdown)
}
