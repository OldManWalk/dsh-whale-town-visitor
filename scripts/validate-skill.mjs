import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cp, mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const temp = await mkdtemp(path.join(os.tmpdir(), 'whale-town-skill-'))
const run = (cwd, args) => spawnSync(process.execPath, args, {cwd, encoding: 'utf8',env:{...process.env,HOME:temp,USERPROFILE:temp}})
const succeed = (cwd, args) => {
  const result = run(cwd, args)
  assert.equal(result.status, 0, `${args.join(' ')}\n${result.stderr}`)
  return result.stdout
}

try {
  const skill = await readFile(path.join(root, 'SKILL.md'), 'utf8')
  assert.match(skill, /^---\nname: whale-town-visit\ndescription: /)
  assert.match(skill, /通用 Agent Skill/)
  const readme = await readFile(path.join(root, 'README.md'), 'utf8')
  assert.match(readme, /两种接入方式/)
  assert.match(readme, /DSH 插件/)

  const packPath = path.join(root, 'examples', 'day-pack.json')
  const today = JSON.parse(succeed(root, ['src/skill-cli.js', 'today', '--pack', packPath]))
  assert.equal(today.schemaVersion, 'whale-town-visit-today.v1')
  assert.ok(today.facts.length > 0)
  assert.ok(Array.isArray(today.stories))

  const options = JSON.parse(succeed(root, ['src/skill-cli.js', 'tour', '--pack', packPath, '--name', '小洄']))
  assert.equal(options.requiresChoice, true)
  assert.ok(options.options.length > 0)

  const tour = JSON.parse(succeed(root, ['src/skill-cli.js', 'tour', '--pack', packPath, '--name', '小洄', '--route', 'quiet-day']))
  assert.equal(tour.experience.schemaVersion, 'fish-tour.v1')
  assert.equal(tour.experience.fish.name, '小洄')
  assert.ok(tour.experience.townFacts.length > 0)
  assert.ok(tour.experience.stops.length > 0)
  assert.equal(tour.htmlOutput, undefined)

  const output = path.join(temp, 'tour.html')
  JSON.parse(succeed(root, ['src/skill-cli.js', 'tour', '--pack', packPath, '--name', '小洄', '--route', 'quiet-day', '--out', output]))
  const html = await readFile(output, 'utf8')
  assert.match(html, /<section class="card notice">鲸鲸小镇 · /)
  assert.doesNotMatch(html, /已经过期|过期提示|不是实机|不代表实机|本地旅行叙事|不是实际事件|不是游戏资产/)

  const install = path.join(temp, 'whale-town-visit')
  await mkdir(path.join(install, 'src'), {recursive: true})
  await mkdir(path.join(install, 'examples'), {recursive: true})
  for (const file of ['skill-cli.js', 'voyage-routing.js', 'voyage-client.js', 'voyage-cli.js', 'voyage-letter.js', 'voyage-joke.js', 'day-pack.js', 'tour.js', 'public-sources.js', 'diary.js', 'cg-library.js', 'scenic-context.js', 'publication.js','ferry.js','ferry-cli.js','return-print.js','voyage-owner.js','visit-gifts.js','visit-content.js','visitor-bulletin.js','visit-plan.js','postcard-choices.js','identity.js','skill-settings.js','ambient.js','welcome.js']) {
    await cp(path.join(root, 'src', file), path.join(install, 'src', file))
  }
  await cp(path.join(root,'content'),path.join(install,'content'),{recursive:true})
  await cp(path.join(root,'package.json'),path.join(install,'package.json'))
  await cp(path.join(root, 'examples', 'day-pack.json'), path.join(install, 'examples', 'day-pack.json'))
  await cp(path.join(root, 'SKILL.md'), path.join(install, 'SKILL.md'))
  const installed = JSON.parse(succeed(install, ['src/skill-cli.js', 'today', '--pack', path.join(install, 'examples', 'day-pack.json')]))
  assert.equal(installed.date, today.date)

  const http = run(root, ['src/skill-cli.js', 'today', '--pack', 'http://example.com/day-pack.json'])
  assert.notEqual(http.status, 0)
  assert.match(http.stderr, /只允许 HTTPS/)

  const secretPack = path.join(temp, 'secret.json')
  const pack = JSON.parse(await readFile(packPath, 'utf8'))
  pack.token = 'not-allowed'
  await writeFile(secretPack, JSON.stringify(pack))
  const secret = run(root, ['src/skill-cli.js', 'today', '--pack', secretPack])
  assert.notEqual(secret.status, 0)
  assert.match(secret.stderr, /禁止公开/)

  const pictures=process.argv.includes('--pictures')
  if (pictures) {
    const call=(...args)=>JSON.parse(succeed(root,['src/skill-cli.js',...args]))
    const scenes=call('scenes','--pack',packPath)
    assert.ok(scenes.scenes.length>=18 && scenes.characters.length===20 && scenes.npcs.length===9)
    call('settings','set','--character','V108','--style','postmark')
    const both=call('postcard','--location','花圃','--pack',packPath,'--out-dir',temp)
    assert.equal(both.characterId,'V108')
    assert.equal(both.cardStyle,'postmark')
    const png=await readFile(both.pngOutput)
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16),960)
    assert.equal(png.readUInt32BE(20),640)
    const svg=await readFile(both.svgOutput,'utf8')
    assert.ok(svg.includes('<svg') && svg.includes(both.caption) && !svg.includes('<!doctype html>'))
    assert.equal(call('ferry','owner','--status').configured,false)
  }
  console.log(JSON.stringify({ok: true, pictures, skill: 'whale-town-visit', todayFacts: today.facts.length, route: tour.experience.route.id, minimalInstall: true, negativeCases: ['http', 'secret-field']}, null, 2))
} finally {
  await rm(temp, {recursive: true, force: true})
}
