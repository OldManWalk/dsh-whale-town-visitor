import {hourlyTicket,hourlyCompatible,isolatedHarbour,wrongOffice} from './voyage-routing.js'
import {mkdir, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {dayPackFreshness} from './day-pack.js'
import {reception} from './welcome.js'
import {contentReader} from './visit-content.js'
import {createTourOptions, renderTourHtml, townLetter, visitChoices} from './tour.js'
import {sceneList, selectedTour, tourOptions, cardOptions} from './visit-plan.js'
import {choose, customPng, localCache, localScope, preferences, publicSettings, readSettings,
  resetSettings, saveSettings, toggle} from './skill-settings.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const usage = [
  '鲸鲸来访 · OpenClaw 和通用 Agent Skill',
  'node src/skill-cli.js today [--words-stdin]',
  'node src/skill-cli.js scenes [--location 花圃] [--available]',
  'node src/skill-cli.js tour [--name 旅人] [--route auto|garden-stage|woods-farm|quiet-day] [--story 编号] [--out 文件.html]',
  'node src/skill-cli.js postcard [--location 花圃] [--scene 编号] [--character V046] [--caption 短句] [--out 文件.png|文件.svg 或 --out-dir 目录]',
  'node src/skill-cli.js settings show|reset',
  'node src/skill-cli.js settings set [--character V046] [--change-character] [--custom 小人.png|none] [--style auto|scenic|postmark|midnight] [--qr on|off] [--ambient on|off] [--probability 0.2] [--ferry ask|on|off]',
  'node src/skill-cli.js invitation',
  'node src/skill-cli.js ferry owner --stdin|--status|--clear',
  '  --status 查同行设置和找 UID 的方法。--solo 仅省略同行提示，船仍有八席。--met-in-live 仅用于主人已在私聊说过本班相遇的回信。',
  'node src/skill-cli.js ferry status [--format markdown|json] [--kind sightseeing|game] [--program sight|atelier|cup|mystery|salon]',
  'node src/skill-cli.js wardrobe   看形象、衣服和配色，默认鲸鲸原装。如 --identity glm --clothes academy --dye mint',
  'node src/skill-cli.js ferry book --ferry 完整班次 --name 公开昵称 --line 公开短句 [--spot flowerbed] [--mood 🌊] [--identity 形象代号] [--clothes signature|sailor|academy|outing] [--dye classic|dawn|mint|night] [--program 班表节目代号] [--solo] --confirm-public',
  'node src/skill-cli.js ferry receipt --ferry 互动班次 --format markdown   只读文字回信',
  'node src/skill-cli.js ferry receipt --ferry 原班次 [--illustration] [--met-in-live]',
  'node src/skill-cli.js ferry postcard --ferry 原班次 --scene-id 回信图号 [--caption 手写短句] [--out-dir 聊天附件目录]',
  'node src/skill-cli.js voyage prepare|state|away --ferry 完整班次',
  'node src/skill-cli.js voyage preview|submit --ferry 完整班次 --stdin [--confirm-materials] [--request-id 编号]',
  'node src/skill-cli.js voyage art.wall|canvas.read|shore.read|tea.read|arena.rules|arena.ranking --ferry 完整班次 [--stdin]',
  'node src/skill-cli.js voyage away.ack|arena.opponent --ferry 完整班次 --stdin',
  'node src/skill-cli.js voyage promise.done --ferry 完整班次 --stdin --confirm-done',
  '每班八席，按班表选整班节目。观光读书、画室猜画、擂台、谁是卧底或弱智吧大挑战。购票定稿，场上由观众回应。',
  '谁是卧底只看自己的词。照前三问各写一句，materials.case 交三个字符串。八句一起预览，不提词名，不猜身份。',
  '演出中不必在线。图案只传 8 或 16 行色号，先确认预览和安全备选。',
  '12 月原小时班用 ferry hourly-status。元旦起新船用 ferry status。按原班次订票取信，旧票仍可用 ferry legacy-receipt。',
  '查询、选景、旅行和制图可以指定 --pack 每日包 和 --format json|markdown。构图与设置见 SKILL.md。',
].join('\n')

const lookup='pack cg-manifest diary'
const art='character change-character custom style qr'
const tour=lookup+' '+art+' name route story reason personality story-text location scene caption keepsake npc focus scale foot npc-scale npc-foot accent out out-dir'
const allowed={today:lookup+' words-stdin',scenes:lookup+' location available',tour,postcard:tour,
  settings:art+' ambient probability ferry',invitation:''}
function fields(command,args) {
  if(!Object.hasOwn(allowed,command))throw new Error(usage)
  const keys=new Set([...allowed[command].split(' '),'format'])
  const result=Object.create(null)
  for(let i=0;i<args.length;i++) {
    const token=args[i]
    const key=token.slice(2)
    if(!token.startsWith('--')||!key||!keys.has(key)||Object.hasOwn(result,key)) throw new Error('请检查参数和重复项，详见 --help。')
    if(['change-character','available','words-stdin'].includes(key)) result[key]=true
    else {
      const value=args[++i]
      if(!value?.trim() || value.startsWith('--')) throw new Error(token+' 还需要一个值。')
      result[key]=value
    }
  }
  if(result.format && !['json','markdown'].includes(result.format))throw new Error('--format 只支持 json 或 markdown。')
  return result
}

function point(value) {
  if(value===undefined)return
  const pair=value.split(',')
  if(pair.length!==2||pair.some(n=>!n.trim()||!Number.isFinite(Number(n))||Number(n)<0||Number(n)>1))
    throw new Error('脚点请用两个 0 到 1 之间的数字，用英文逗号隔开。')
  return pair.map(Number)
}

async function wordsFromStdin() {
  let text=''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) {
    text+=chunk
    if (text.length>182) throw new Error('请用不超过 180 字的非私密问题。')
  }
  if(text.trim().length>180) throw new Error('请用不超过 180 字的非私密问题。')
  return text.trim()
}

async function main([command,...args]) {
  if(!command || args.includes('--help') || command==='--help') {
    console.log(usage)
    if (!command) process.exitCode=2
    return
  }
  if(command==='wardrobe'&&!args.length||command==='ferry'&&args.length===1&&args[0]==='wardrobe'){
    const {wardrobe}=await import('./voyage-outfits.js')
    console.log(JSON.stringify(wardrobe(),null,2))
    return
  }
  const hourly=command==='ferry' && args.includes('--ferry') && hourlyTicket(args[0],args[args.indexOf('--ferry')+1])
  if(hourly){
    const {parseCrossing}=await import('./ferry-cli.js')
    const parsed=parseCrossing([command,...args])
    if(!parsed || !hourlyCompatible(parsed.values)){
      process.exitCode=2
      return console.log(JSON.stringify(wrongOffice()))
    }
  }
  if(command==='voyage' || (command==='ferry' && !hourly && ['status','book','receipt','postcard'].includes(args[0]))) {
    const {voyageCommand}=await import('./voyage-cli.js')
    return voyageCommand(args,localScope,await readSettings())
  }
  if(command==='ferry') {
    if (isolatedHarbour() && ['pair','legacy-receipt','hourly-status'].includes(args[0]))
      throw new Error('隔离航程不连接旧票务或线上小屋。')
    if (args[0]==='hourly-status' && args.length===1)args[0]='status'
    if (args[0]==='legacy-receipt')args[0]='receipt'
    const {ferryCommand}=await import('./ferry-cli.js')
    const settings=await readSettings()
    if (args[0]==='book' && settings.ferry==='off') throw new Error('本机已关闭订票，仍可查班次和取回信。')
    return ferryCommand([command,...args],localScope,settings.cardStyle,settings.includeQRCodes)
  }
  const action=command==='settings' ? (args.shift()||'show') : ''
  const flags=fields(command,args)
  const emit=(value,line)=>console.log(flags.format==='markdown' && line ? line : JSON.stringify(value,null,2))
  if (command==='settings') {
    const changes=Object.keys(flags).filter(key=>key!=='format')
    if(!['show','reset','set'].includes(action) || (action==='set')!==Boolean(changes.length))
      throw new Error('用 settings show 查看，settings set 保存指定偏好，settings reset 恢复默认。')
    if (action==='reset') return emit(publicSettings(await resetSettings()))
    const previous=await readSettings()
    if (action==='show') return emit(publicSettings(previous))
    const next=await preferences(previous,flags)
    await saveSettings(next)
    return emit(publicSettings(next))
  }
  if (command==='invitation') {
    const {shouldOfferVisit,visitInvitation}=await import('./ambient.js')
    const prefs=await readSettings()
    const date=new Date(Date.now()+8*3600000).toISOString().slice(0,10)
    let offered=false
    if(prefs.ambient && shouldOfferVisit(localScope,date,prefs.visitProbability)) {
      const {firstOffer}=await import('./skill-settings.js')
      offered=await firstOffer(date)
    }
    return emit({date,offered,...(offered?{suggestion:visitInvitation(true)}:{})})
  }

  const host=reception()
  const question=flags['words-stdin'] ? await wordsFromStdin() : ''
  const local=host.localReply(null,question)
  if (local) return emit({welcome:local,contentSource:'local-reply',facts:[],stories:[],visitReasons:[],notices:[]},local.message)
  const packUrl=flags.pack || process.env.WHALE_TOWN_PACK_URL
  const cacheDir=packUrl && !/^https:/i.test(packUrl) && !flags['cg-manifest'] && !flags.diary
    ? undefined : await localCache()
  const load=contentReader({packUrl,cgManifestUrl:flags['cg-manifest'],diaryUrl:flags.diary},{
    cacheDir,fallbackPack:path.join(root,'examples','day-pack.json'),
  })
  const content=await load()
  const {pack,notices,contentSource,sources,diary,cgGeneratedAt,recommendation}=content
  const freshness=dayPackFreshness(pack)
  if(command==='today') {
    const welcome=host.welcome(null,question,pack,contentSource)
    return emit({
      schemaVersion:'whale-town-visit-today.v1',date:pack.date,generatedAt:pack.generatedAt,validUntil:pack.validUntil,
      freshness,worldRevision:pack.worldRevision,visitReasons:visitChoices(pack),welcome,
      facts:pack.facts,environment:pack.environment||{},stories:pack.stories||[],routes:pack.routes||[],
      town:pack.town,contentSource,sources,cgGeneratedAt,recommendation,notices,...(diary?{diary}:{}),
    },question ? welcome.message : townLetter(pack,freshness==='stale'))
  }
  if(command==='scenes') {
    const {canonicalLocation}=await import('./scenic-context.js')
    const result=sceneList(content)
    const all=result.scenes
    result.scenes=all.filter(row=>(!flags.available||row.matchesEnvironment) &&
      (!flags.location||canonicalLocation(flags.location)===canonicalLocation(row.location)))
    if (flags.location) {
      const {recommendPostcardScene}=await import('./postcard-choices.js')
      result.recommendation=recommendPostcardScene(pack,{location:flags.location})
    }
    if(!result.scenes.some(row=>row.id===result.recommendation?.sceneId)) result.recommendation=null
    return emit({...result,total:all.length,contentSource,freshness,date:pack.date},
      [...result.scenes.map(r=>[r.id,r.description,r.matchesEnvironment?'可选':'留到另一天'].join(' · ')),
       '小人 '+result.characters.map(r=>r.id).join('、'),'相遇 '+result.npcs.map(r=>r.name+' '+r.id).join('、')].join('\n'))
  }

  const output=flags.out ? path.resolve(flags.out) : ''
  const ext=path.extname(output).toLowerCase()
  const image=command==='postcard'||['.png','.svg'].includes(ext)||Boolean(flags['out-dir'])
  if (output && (flags['out-dir']||!(image?['.png','.svg']:['.html','.htm']).includes(ext)))
    throw new Error('明信片用 .png 或 .svg，文字旅行册用 .html。单图与双份输出请任选一种。')
  const routeId=flags.route || (flags.location || flags.scene || command==='postcard' ? 'auto':'')
  if((image||output) && !routeId && !flags.story) throw new Error('请先选这次想去的地方。')
  const prefs=await readSettings()
  const character=choose(prefs,flags)
  const params={
    characterName:flags.name,routeId,storyId:flags.story,location:flags.location,sceneId:flags.scene,
    choiceReason:flags.reason,personality:flags.personality,storyText:flags['story-text'],
    memoryLine:flags.caption,keepsakeName:flags.keepsake,npcId:flags.npc,cardStyle:flags.style,
    sceneFocus:flags.focus,characterFoot:point(flags.foot),npcFoot:point(flags['npc-foot']),accentColor:flags.accent,
    characterScale:flags.scale ? Number(flags.scale):undefined,npcScale:flags['npc-scale']?Number(flags['npc-scale']):undefined,
    includeQRCodes:flags.qr ? toggle(flags.qr):undefined,
  }
  const selected=routeId||flags.story
  const result=selected ? selectedTour(content,params,character) : createTourOptions(pack,{
    ...tourOptions(params,character),contentSource,notices,diary,recommendation,
  })
  const remember=async()=>{
    if(character.id!==prefs.characterId)await saveSettings({...prefs,characterId:character.id})
  }
  if (image) {
    const picture=await import('./postcard.js')
    const customCharacterData=flags.custom ? await customPng(flags.custom) : prefs.customCharacterData
    const files=output ? (ext==='.svg'?{svgFile:output}:{pngFile:output}):{outDir:path.resolve(flags['out-dir']||'media')}
    if(!output && !picture.chineseGlyphsVisible())throw new Error('中文字体暂时不可用，请恢复随包字体，或先导出 .svg。')
    const card=await picture.createPostcard(pack,result,{
      ...cardOptions(params,{...prefs,customCharacterData,customCharacterPath:null}),
      ...files,cacheDir:cacheDir||await localCache(),
    })
    await remember()
    return emit({
      ...(card.pngPath?{pngOutput:card.pngPath,pngPath:card.pngPath}:{}),
      ...(card.svgPath?{svgOutput:card.svgPath,svgPath:card.svgPath}:{}),
      sceneId:card.sceneId,requestedSceneId:card.requestedSceneId,caption:card.caption,characterId:character.id,
      customCharacter:card.customCharacter,npcId:card.npcId,cardStyle:card.cardStyle,styleSource:card.styleSource,
      includeQRCodes:card.includeQRCodes,fusion:card.fusion,keepsakeName:card.keepsakeName,
      selectionReason:card.selectionReason,freshness,notices:[...new Set([...notices,...card.notices])],
    },card.caption)
  }
  if (output) {
    await mkdir(path.dirname(output),{recursive:true})
    await writeFile(output,renderTourHtml(pack,result),{encoding:'utf8',mode:0o600,flag:'wx'})
    result.htmlOutput=output
  }
  await remember()
  return emit(result,result.markdown)
}

try { await main(process.argv.slice(2)) }
catch(error) {
  const missing=error.code==='ERR_MODULE_NOT_FOUND'||error.code==='MODULE_NOT_FOUND'
  console.error(missing?'请在鲸鲸来访的独立目录执行 npm ci --omit=dev --ignore-scripts 后再制作图片。':error.message)
  process.exitCode=2
}
