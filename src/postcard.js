import {createHash, randomUUID} from 'node:crypto'
import {mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import QRCode from 'qrcode'
import {Resvg} from '@resvg/resvg-js'
import {PNG} from 'pngjs'
import {postcardFonts, renderPostcardLayout} from './postcard-layouts.js'
import {cacheRemoteAsset, checkedImageUrl} from './cg-library.js'
import {canonicalLocation} from './scenic-context.js'
import {sceneCatalogue,npcPortraits,postcardScale,selectPostcardScene} from './postcard-choices.js'
export {selectPostcardScene,postcardSceneChoices,postcardNpcChoices,recommendPostcardScene,recommendTourScene} from './postcard-choices.js'
import {shortLine} from './postcard-words.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const atlasHash = '76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61'
function bottomFraction(png) {
  for (let y=png.height-1;y>=0;y--) {
    for (let x=0;x<png.width;x++) {
      if (png.data[4*(png.width*y+x)+3]>=100) return (y+1)/png.height
    }
  }
  return 1
}
function customContact(uri, scale) {
  const png = PNG.sync.read(Buffer.from(uri.slice(uri.indexOf(',')+1),'base64'))
  const drawn = Math.min(26*scale,24*scale*png.height/png.width)
  return 1-(1-bottomFraction(png))*drawn/(26*scale)
}
function xml(value, limit = 90) {
  const text = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return [...text].slice(0, limit).join('').replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[char]))
}

function safeName(value) {
  return String(value || '旅人').replace(/[^A-Za-z0-9\u4e00-\u9fff_-]+/g, '-').slice(0, 32)
}

async function assetDataUri(directory, asset, mime, expectedHash) {
  if (!asset?.file || !/^[A-Za-z0-9._-]+$/.test(asset.file)) return ''
  const base = path.resolve(root, 'assets', directory)
  const filename = path.resolve(base, asset.file)
  if (!filename.startsWith(base + path.sep)) return ''
  const bytes = await readFile(filename)
  if (createHash('sha256').update(bytes).digest('hex') !== (expectedHash || asset.sha256)) throw new Error('明信片素材哈希不匹配。')
  return `data:${mime};base64,${bytes.toString('base64')}`
}

function pixelCharacter(atlas, character, scale, scene) {
  if (!character) return null
  const tileWidth = 24
  const tileHeight = 26
  const x = character.tile % 16 * tileWidth
  const y = Math.floor(character.tile / 16) * tileHeight
  const source = PNG.sync.read(Buffer.from(atlas.slice(atlas.indexOf(',') + 1), 'base64'))
  if (!Number.isInteger(character.tile) || character.tile < 0
      || x + tileWidth > source.width || y + tileHeight > source.height) {
    throw new Error('镇民 Character 的图集坐标无效。')
  }
  // Export at the actual canvas size. Resvg otherwise interpolates small
  // embedded sprites even when browsers honour SVG's pixelated CSS.
  const width = Math.round(tileWidth * scale)
  const height = Math.round(tileHeight * scale)
  const png = new PNG({width, height})
  const light = {
    night: [.65, .74, .94],
    blue_hour: [.74, .82, .97],
  }[scene.sourcePeriod] || (scene.sky === 'after_rain' && scene.sourcePeriod ? [.88, .94, .97] : null)
  for (let row = 0; row < height; row++) {
    const fromY = y + Math.floor(row * tileHeight / height)
    for (let col = 0; col < width; col++) {
      const fromX = x + Math.floor(col * tileWidth / width)
      const offset = 4 * (fromY * source.width + fromX)
      const pixel = 4 * (row * width + col)
      source.data.copy(png.data, pixel, offset, offset + 4)
      if (light && png.data[pixel + 3] > 0) {
        for (let channel = 0; channel < 3; channel++) {
          png.data[pixel + channel] = Math.round(png.data[pixel + channel] * light[channel])
        }
      }
    }
  }
  return {width, height, ground:bottomFraction(png), url: `data:image/png;base64,${PNG.sync.write(png).toString('base64')}`}
}

async function sceneDataUri(scene, signal, cacheDir) {
  if (scene.url) {
    signal?.throwIfAborted()
    // Only the packaged catalogue chooses the file path. A newer version
    // with the same scene ID must use the new digest from the manifest.
    const exact = sceneCatalogue.find(item => item.pngSha256 === scene.sha256)
    if (exact) {
      checkedImageUrl(scene.url, scene.sha256)
      const local = await assetDataUri('scenes', {file:exact.pngFile}, 'image/png', scene.sha256)
      signal?.throwIfAborted()
      if (local) return local
    }
    try {
      return await cacheRemoteAsset(scene.url, scene.sha256, {cacheDir, signal})
    } catch (error) {
      signal?.throwIfAborted()
      if (error?.name === 'TimeoutError' || error?.message === 'fetch failed' || error?.message?.startsWith('公开 CG 下载失败')) {
        throw new Error('这张明信片的背景暂时没取到。等网络恢复后，再选同一张试一试吧。', {cause:error})
      }
      throw error
    }
  }
  if (scene.pngFile) return assetDataUri('scenes', {file: scene.pngFile, sha256: scene.pngSha256}, 'image/png')
  const bundled = sceneCatalogue.find(item => item.id === scene.id)
  if (bundled) return assetDataUri('scenes', {file: bundled.pngFile, sha256: bundled.pngSha256}, 'image/png')
  if (scene.file && scene.mime === 'image/png') return assetDataUri('scenes', {file: scene.file, sha256: scene.sha256}, 'image/png')
  throw new Error(`公开 CG ${scene.id} 没有可用的本地文件或 HTTPS 地址。`)
}

async function qrDataUri(url) {
  const svg = await QRCode.toString(url, {
    type: 'svg', margin: 0, errorCorrectionLevel: 'M',
    color: {dark: '#283b42', light: '#fffaf0'},
  })
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

function validateTransparentPng(bytes) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(signature)) throw new Error('自定义像素小人必须是有效的 PNG 文件。')
  let offset = 8
  let colorType
  let dimensions = ''
  let hasTransparency = false
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset)
    const type = bytes.toString('ascii', offset + 4, offset + 8)
    const end = offset + 12 + length
    if (end > bytes.length) throw new Error('自定义 PNG 结构不完整，请重新导出图片。')
    if (type === 'IHDR') {
      if (length !== 13) throw new Error('自定义 PNG 的 IHDR 无效。')
      const width = bytes.readUInt32BE(offset + 8)
      const height = bytes.readUInt32BE(offset + 12)
      colorType = bytes[offset + 17]
      if (!width || !height || width > 1024 || height > 1024) throw new Error('自定义 PNG 宽高须为 1–1024 像素。')
      dimensions = `${width}x${height}`
    } else if (type === 'tRNS') {
      hasTransparency = true
    } else if (type === 'IEND') {
      break
    }
    offset = end
  }
  if (!dimensions) throw new Error('自定义 PNG 缺少有效尺寸。')
  if (![4, 6].includes(colorType) && !hasTransparency) throw new Error('请使用带透明通道的 PNG，不要使用白底 JPG 或不透明 PNG。')
}

// Import only decoded pixels. Text, private ancillary chunks and bytes
// after IEND never ride along in a user-facing SVG or in saved preferences.
export function avatarData(bytes) {
  if (bytes.length > 2*1024*1024) throw new Error('自定义像素小人 PNG 不能超过 2 MB。')
  validateTransparentPng(bytes)
  let image
  try { image = PNG.sync.read(bytes,{checkCRC:true}) }
  catch { throw new Error('自定义 PNG 无法解码，请重新导出图片。') }
  let visible=false
  for (let i=3;i<image.data.length;i+=4) {
    if (image.data[i]) visible=true
    else image.data.fill(0,i-3,i)
  }
  if (!visible) throw new Error('图片里没有可见的小人。')
  const clean=PNG.sync.write({width:image.width,height:image.height,data:image.data})
  return 'data:image/png;base64,'+clean.toString('base64')
}

function configuredCharacterDataUri(value) {
  if (!value) return ''
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value)) throw new Error('自定义像素小人必须是 PNG data URI。')
  const bytes = Buffer.from(value.slice('data:image/png;base64,'.length), 'base64')
  return avatarData(bytes)
}

async function customCharacterDataUri(filename) {
  try {
    const bytes = await readFile(filename)
    return avatarData(bytes)
  } catch (error) {
    if (error.code === 'ENOENT') return ''
    throw error
  }
}

// An isolated Agent home need not share the desktop's installed fonts.
// Resvg loads this font only for rendering. No system-wide installation.
const systemFont = {
  loadSystemFonts: true,
  fontFiles: [path.join(root,'assets','fonts','NotoSerifSC-Regular.otf')],
  defaultFontFamily: 'Noto Serif SC',
}
let systemGlyphsVerified = false

// Missing Chinese fonts can yield a perfectly valid PNG full of identical boxes.
// Compare two different glyphs painted by the same renderer, with no user text.
export function chineseGlyphsVisible(font = systemFont) {
  if (font === systemFont && systemGlyphsVerified) return true
  const probe = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64">
    <style>text{font-family:${postcardFonts};font-size:40px}</style>
    <text x="6" y="48">海</text><text x="70" y="48">山</text></svg>`
  try {
    const {pixels} = new Resvg(probe,{font}).render()
    let left=0, right=0, changes=0
    for (let y=0; y<64; y++) {
      for (let x=0; x<64; x++) {
        const pos=4*(y*128+x)+3
        const a=pixels[pos], b=pixels[pos+64*4]
        if (a>64) left++
        if (b>64) right++
        if (Math.abs(a-b)>80) changes++
      }
    }
    const ok=left>16 && right>16 && changes>32
    if (font===systemFont && ok) systemGlyphsVerified=true
    return ok
  } catch {
    return false
  }
}

// A terminated render must not replace a previously delivered picture
// with a partial image. The temporary file always stays on the same volume.
async function writePicture(destination, bytes, signal) {
  const tmp=path.join(path.dirname(destination),'.postcard-'+randomUUID()+'.part')
  signal?.throwIfAborted()
  try {
    await writeFile(tmp,bytes,{mode:0o600,flag:'wx',signal})
    signal?.throwIfAborted()
    await rename(tmp,destination)
  } finally {
    await rm(tmp,{force:true})
  }
}

export async function createPostcard(pack, tour, {
  outDir = path.join(root, 'runtime', 'postcards'),
  pngFile,
  svgFile,
  includeQRCodes = false,
  cardStyle = 'scenic',
  styleSource = 'fallback',
  sceneFocus = 'xMidYMid',
  characterScale: requestedScale,
  characterFoot,
  npcScale = 1,
  npcFoot,
  accentColor = '',
  sceneId,
  location,
  npcId = 'none',
  storyText,
  memoryLine,
  keepsakeName,
  customCharacterPath = path.join(root, 'runtime', 'custom-character.png'),
  customCharacterData = '',
  cacheDir = path.join(root, 'runtime', 'content-cache'),
  signal,
} = {}) {
  const character = tour.experience.character
  const npc = npcId !== 'none' && Object.hasOwn(npcPortraits,npcId) ? npcPortraits[npcId] : null
  if (npcId !== 'none' && !npc) throw new Error('没有选择可用的 NPC 正式立绘。')
  if (!/^(xMin|xMid|xMax)(YMin|YMid|YMax)$/.test(sceneFocus)) throw new Error('sceneFocus 必须是有效的 SVG 裁切焦点。')
  if (requestedScale !== undefined && (!Number.isFinite(requestedScale) || requestedScale < 1 || requestedScale > 8)) throw new Error('characterScale 范围为 1–8。')
  if (!Number.isFinite(npcScale) || npcScale < 0.6 || npcScale > 1.6) throw new Error('npcScale 范围为 0.6–1.6。')
  for (const foot of [characterFoot, npcFoot]) {
    if (foot !== undefined && (!Array.isArray(foot) || foot.length !== 2 || foot.some(value => !Number.isFinite(value) || value < 0 || value > 1))) {
      throw new Error('人物脚点必须是两个 0–1 之间的归一化坐标。')
    }
  }
  if (accentColor && !/^#[0-9a-fA-F]{6}$/.test(accentColor)) throw new Error('accentColor 必须是 #RRGGBB。')
  if (!['scenic', 'postmark', 'midnight'].includes(cardStyle)) throw new Error(`未知明信片版式：${cardStyle}。可选 scenic、postmark、midnight。`)
  const {stop, scene, selectionReason, requestedSceneId, notices: sceneNotices} = selectPostcardScene(pack, tour, {sceneId, location, npcId})
  const sceneScale = postcardScale(scene)
  const characterScale = requestedScale ?? sceneScale
  if (!Number.isFinite(sceneScale) || sceneScale < 1 || sceneScale > 8) throw new Error('场景镇民比例必须为 1–8。')
  const [background, atlas, portrait, toyQr, liveQr, customImage] = await Promise.all([
    sceneDataUri(scene, signal, cacheDir),
    assetDataUri('characters', {file: 'open_visitors.png'}, 'image/png', atlasHash),
    npc ? assetDataUri('npc-portraits', npc, 'image/png') : '',
    includeQRCodes ? qrDataUri(pack.town.toyUrl) : '',
    includeQRCodes ? qrDataUri(pack.town.liveUrl) : '',
    customCharacterData ? configuredCharacterDataUri(customCharacterData) : customCharacterPath ? customCharacterDataUri(customCharacterPath) : '',
  ])
  const place = xml(stop.location, 16)
  const caption = shortLine(memoryLine, scene, stop.location, pack.date)
  const line = xml(caption, 24)
  const keepsakeNames = {'花圃': '花圃叶签', '晚风舞台': '晚风节目单', '林口': '松针书签', '田地': '田埂纸签', '钓鱼台': '水纹纸签', '海边': '海风小贝壳'}
  const keepsake = [...(String(keepsakeName || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
    || keepsakeNames[stop.location] || keepsakeNames[canonicalLocation(stop.location)] || tour.experience.keepsake.name)].slice(0,24).join('')
  const svg = renderPostcardLayout(cardStyle, {
    place,
    line,
    customGround: customImage ? customContact(customImage, characterScale) : undefined,
    npcName: npc ? xml(npc.name) : '',
    background,
    characterPixels: customImage ? null : pixelCharacter(atlas, character, characterScale, scene),
    portrait,
    toyQr,
    liveQr,
    customImage,
    character,
    scene,
    includeQRCodes,
    sceneFocus,
    characterScale,
    characterFoot,
    npcScale,
    npcFoot,
    accentColor,
  })
  if (pngFile && !/\.png$/i.test(pngFile)) throw new Error('明信片文件名需要以 .png 结尾。')
  if (svgFile && (pngFile || !/\.svg$/i.test(svgFile))) throw new Error('单独导出原图请指定一个 .svg 文件。')
  const details = {
    sceneId:scene.id, caption, cardStyle, styleSource, selectionReason, notices:sceneNotices,
    characterId:character?.id, customCharacter:Boolean(customImage), npcId:npc ? npcId : 'none',
    keepsakeName:keepsake, includeQRCodes, requestedSceneId,
    fusion:{
      sceneFocus, characterScale, characterFoot:characterFoot || scene.ownerFoot,
      npcScale, npcFoot:npcFoot || scene.npcFoot || scene.petFoot || null,
      accentColor:accentColor || null,
    },
  }
  if (svgFile) {
    await mkdir(path.dirname(svgFile), {recursive:true})
    await writePicture(svgFile, svg.replace(/[ \t]+$/gm,''), signal)
    return {...details, svgPath:svgFile}
  }
  const readable = chineseGlyphsVisible()
  if (pngFile && !readable) throw new Error('中文字体暂时不可用，请恢复完整安装目录中的 assets/fonts 后再试。')
  await mkdir(pngFile ? path.dirname(pngFile) : outDir, {recursive:true})
  const appearance = character ? `-${safeName(character.id)}` : ''
  const encounter = npc ? `-${npcId}` : ''
  const stamp=createHash('sha256').update(svg).digest('hex').slice(0,12)
  const filename = `${pack.date}-${safeName(scene.id)}-${safeName(tour.experience.fish.name)}${appearance}-${cardStyle}${encounter}-${stamp}.svg`
  const output = path.join(outDir, filename)
  const pngOutput = pngFile || output.replace(/\.svg$/, '.png')
  if (!pngFile) await writePicture(output, svg.replace(/[ \t]+$/gm, ''), signal)
  try {
    const renderer = new Resvg(svg, {
      fitTo: {mode: 'width', value: 960},
      font: systemFont,
    })
    const rendered = renderer.render().asPng()
    signal?.throwIfAborted()
    await writePicture(pngOutput, rendered, signal)
  } catch (error) {
    signal?.throwIfAborted()
    if (pngFile) throw new Error('明信片未能导出，请检查目标文件夹和中文字体。',{cause:error})
    throw new Error(`明信片 PNG 生成失败：${error.message} SVG 已保存在 ${output}，修正字体或运行环境后可重试。`)
  }
  if (pngFile) return {...details,pngPath:pngOutput}
  const href = pathToFileURL(output).href
  const pngHref = pathToFileURL(pngOutput).href
  const warning = '中文字体暂时不可用，请先查看 SVG 原图，恢复随包字体后再试。'
  const links = readable
    ? `[看明信片](${pngHref})`
    : `[打开 SVG 原图](${href})\n\n${warning}`
  return {
    ...details,
    path: output,
    svgPath: output,
    pngPath: pngOutput,
    url: href,
    pngUrl: pngHref,
    contentSource: tour.experience.contentSource,
    notices: [...tour.experience.notices, ...sceneNotices, ...(readable ? [] : [warning])],
    character: character || null,
    story: typeof storyText === 'string' ? storyText : '',
    storyId: tour.experience.publicStory?.id || null,
    worldRevision: pack.worldRevision,
    markdown: links,
  }
}
