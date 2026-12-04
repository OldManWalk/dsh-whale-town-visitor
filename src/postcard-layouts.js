const palettes = {
  '海边': {paper: '#e5eeea', card: '#fffaf0', ink: '#29434a', muted: '#668087', accent: '#3f7d88', soft: '#d7e7df'},
  '花圃': {paper: '#eee9df', card: '#fff9ee', ink: '#3e493d', muted: '#7b8171', accent: '#7a8060', soft: '#e6dfc8'},
  '晚风舞台': {paper: '#eee6e5', card: '#fff8ef', ink: '#493f49', muted: '#82727c', accent: '#9a6c77', soft: '#ead8d8'},
  '林口': {paper: '#e8ebe1', card: '#fff9eb', ink: '#354638', muted: '#70806c', accent: '#687a52', soft: '#dfe3ce'},
  '田地': {paper: '#f0e9da', card: '#fff9e9', ink: '#4b4535', muted: '#837a63', accent: '#a17f45', soft: '#eadbb8'},
}

function characterMarkup(character, image, foot, customImage, scale) {
  if (!character) return ''
  const x = foot[0] - 12 * scale
  const y = foot[1] - 26 * scale
  if (customImage) {
    return `<image href="${customImage}" x="${x}" y="${y}" width="${24 * scale}" height="${26 * scale}" preserveAspectRatio="xMidYMax meet" style="image-rendering:pixelated"/>`
  }
  if (!image) return ''
  const tileX = character.tile % 16 * 24
  const tileY = Math.floor(character.tile / 16) * 26
  return `<svg x="${x}" y="${y}" width="${24 * scale}" height="${26 * scale}" viewBox="${tileX} ${tileY} 24 26"><image href="${image}" width="384" height="234" style="image-rendering:pixelated"/></svg>`
}

function actors(data, geometry) {
  const {x, y, width, height} = geometry
  const scale = data.characterScale
  const ownerAnchor = data.characterFoot || data.scene.ownerFoot
  const ownerFoot = [x + width * ownerAnchor[0], y + height * ownerAnchor[1]]
  const npcAnchor = data.npcFoot || data.scene.npcFoot || data.scene.petFoot
  const npcFoot = npcAnchor
    ? [x + width * npcAnchor[0], y + height * npcAnchor[1]]
    : [x + width * Math.min(0.86, Math.max(0.14, data.scene.ownerFoot[0] + (data.scene.ownerFoot[0] > 0.5 ? -0.22 : 0.22))), ownerFoot[1] + 6]
  const npcWidth = 190 * data.npcScale
  const npcHeight = 253 * data.npcScale
  return `
    <ellipse cx="${ownerFoot[0]}" cy="${ownerFoot[1] + 3}" rx="${9 * scale}" ry="${1.8 * scale}" fill="#263a34" opacity=".22" clip-path="url(#scene-clip)"/>
    ${data.npcName ? `<ellipse cx="${npcFoot[0]}" cy="${npcFoot[1] + 3}" rx="${npcWidth * .32}" ry="10" fill="#263a34" opacity=".18" clip-path="url(#scene-clip)"/><image href="${data.portrait}" x="${npcFoot[0] - npcWidth / 2}" y="${npcFoot[1] - npcHeight + 8}" width="${npcWidth}" height="${npcHeight}" preserveAspectRatio="xMidYMid meet" clip-path="url(#scene-clip)"/>` : ''}
    ${characterMarkup(data.character, data.atlas, ownerFoot, data.customImage, scale)}`
}

function scene(data, geometry) {
  return `
    <rect x="${geometry.x}" y="${geometry.y}" width="${geometry.width}" height="${geometry.height}" rx="${geometry.radius}" fill="${data.palette.soft || '#233647'}"/>
    <image href="${data.background}" x="${geometry.x}" y="${geometry.y}" width="${geometry.width}" height="${geometry.height}" preserveAspectRatio="${data.sceneFocus} slice" clip-path="url(#scene-clip)"/>
    ${actors(data, geometry)}`
}

function qrPair(data, x, y, size) {
  if (!data.includeQRCodes) return ''
  const second = x + size + 20
  return `
    <g role="img" aria-label="镇民小屋二维码"><title>扫码打开镇民小屋</title><rect x="${x - 7}" y="${y - 7}" width="${size + 14}" height="${size + 14}" rx="8" fill="#fffaf0"/><image href="${data.toyQr}" x="${x}" y="${y}" width="${size}" height="${size}"/><text x="${x + size / 2}" y="${y + size + 23}" class="label" text-anchor="middle">镇民小屋</text></g>
    <g role="img" aria-label="B站直播间二维码"><title>扫码打开B站直播间</title><rect x="${second - 7}" y="${y - 7}" width="${size + 14}" height="${size + 14}" rx="8" fill="#fffaf0"/><image href="${data.liveQr}" x="${second}" y="${y}" width="${size}" height="${size}"/><text x="${second + size / 2}" y="${y + size + 23}" class="label" text-anchor="middle">看直播</text></g>`
}

function memoryFontSize(text, maxWidth) {
  return Math.max(20, Math.min(31, Math.floor(maxWidth / Math.max(1, [...text].length))))
}

function documentSvg(data, geometry, body, styles) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960" role="img" aria-labelledby="title description">
  <title id="title">${data.visitor}在${data.place}的旅行明信片</title>
  <desc id="description">${data.place}${data.weather ? `，${data.weather}` : ''}。${data.characterLabel}站在公开 L1 情境画中。${data.npcName ? `与${data.npcName}的相遇使用正式 NPC 立绘。` : '画面没有 NPC。'}这是本地角色叙事合成图，不是 Godot 实机到场。</desc>
  <defs>
    <clipPath id="scene-clip"><rect x="${geometry.x}" y="${geometry.y}" width="${geometry.width}" height="${geometry.height}" rx="${geometry.radius}"/></clipPath>
    <filter id="paper-shadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#172c2a" flood-opacity=".16"/></filter>
  </defs>
  <style>
    text{font-family:"PingFang SC","Microsoft YaHei",sans-serif}.brand{font-size:17px;letter-spacing:4px;font-weight:700}.date{font-size:17px}.person{font-size:19px}.memory{font-size:31px;font-weight:700}.keepsake{font-size:18px}.quote{font-size:16px}.small{font-size:12px}.label{font-size:12px}.stamp{font-size:13px;letter-spacing:2px}.number{font-size:42px;font-weight:700}${styles}
  </style>
  ${body}
</svg>`
}

function scenic(data) {
  const geometry = {x: 32, y: 116, width: 896, height: 504, radius: 22}
  const p = data.palette
  const body = `
  <rect width="960" height="960" fill="${p.paper}"/>
  <rect x="16" y="16" width="928" height="928" rx="30" fill="${p.card}" filter="url(#paper-shadow)"/>
  <path d="M48 87H138" stroke="${p.accent}" stroke-width="3"/>
  <text x="48" y="68" class="brand" fill="${p.accent}">WHALE TOWN · 鲸鲸来访</text>
  <text x="912" y="68" class="date" text-anchor="end" fill="${p.muted}">${data.date}</text>
  ${scene(data, geometry)}
  <text x="48" y="682" class="person" fill="${p.muted}">${data.visitor} · ${data.characterLabel}${data.npcName ? ` · 与${data.npcName}相遇` : ''}</text>
  <text x="48" y="752" class="memory" fill="${p.ink}" style="font-size:${memoryFontSize(data.line, data.includeQRCodes ? 640 : 680)}px">${data.line}</text>
  <path d="M48 785H${data.includeQRCodes ? 680 : 912}" stroke="${p.soft}" stroke-width="2"/>
  <text x="48" y="828" class="keepsake" fill="${p.accent}">旅行纪念 · ${data.keepsake}</text>
  <text x="48" y="884" class="quote" fill="${p.muted}">明知童话只是文字编织的美梦，我仍甘愿沉溺其中。</text>
  <text x="48" y="922" class="small" fill="${p.muted}">${data.stale ? '每日内容已过期，仅作本地叙事 · 不是实机到场' : '公开情境画 × 本地角色叙事 · 不是实机到场 · 实况以 Toy 与直播为准'}</text>
  ${data.includeQRCodes ? qrPair(data, 724, 704, 76) : `<g transform="translate(840 790) rotate(-8)"><circle r="62" fill="none" stroke="${p.accent}" stroke-width="2" opacity=".55"/><circle r="52" fill="none" stroke="${p.accent}" stroke-width="1" stroke-dasharray="3 5" opacity=".55"/><text y="-7" class="stamp" text-anchor="middle" fill="${p.accent}">A DAY IN</text><text y="15" class="stamp" text-anchor="middle" fill="${p.accent}">TOWN</text></g>`}
  <text x="912" y="96" class="date" text-anchor="end" fill="${p.accent}">${data.place}${data.weather ? ` · ${data.weather}` : ''}</text>`
  return documentSvg(data, geometry, body, `text{fill:${p.ink}}.label{fill:${p.accent}}`)
}

function postmark(data) {
  const geometry = {x: 40, y: 138, width: 880, height: 495, radius: 4}
  const p = {...data.palette, paper: '#e8e0cf', card: '#fff8e9'}
  const body = `
  <rect width="960" height="960" fill="${p.paper}"/>
  <rect x="18" y="18" width="924" height="924" rx="8" fill="${p.card}" filter="url(#paper-shadow)"/>
  <rect x="31" y="31" width="898" height="898" rx="3" fill="none" stroke="${p.muted}" stroke-width="1" opacity=".35"/>
  <text x="48" y="75" class="brand" fill="${p.accent}">鲸鲸来访 · POSTCARD</text>
  <text x="48" y="104" class="date" fill="${p.muted}">从鲸鲸小镇，寄给正在看这张卡片的你</text>
  <g transform="translate(818 42)"><rect width="92" height="76" fill="${p.soft}" stroke="${p.accent}" stroke-width="2" stroke-dasharray="3 3"/><rect x="8" y="8" width="76" height="60" fill="none" stroke="${p.accent}"/><text x="46" y="34" class="stamp" text-anchor="middle" fill="${p.accent}">WHALE</text><text x="46" y="54" class="stamp" text-anchor="middle" fill="${p.accent}">TOWN</text></g>
  ${scene(data, geometry)}
  <g transform="translate(790 126) rotate(-10)" opacity=".72"><circle r="57" fill="${p.card}" fill-opacity=".18" stroke="${p.accent}" stroke-width="2"/><circle r="47" fill="none" stroke="${p.accent}"/><text y="-9" class="stamp" text-anchor="middle" fill="${p.accent}">${data.place}</text><text y="13" class="date" text-anchor="middle" fill="${p.accent}">${data.date}</text></g>
  <text x="48" y="692" class="person" fill="${p.muted}">${data.visitor} · ${data.characterLabel}${data.npcName ? ` · 与${data.npcName}相遇` : ''}</text>
  <text x="48" y="762" class="memory" fill="${p.ink}" style="font-size:${memoryFontSize(data.line, 540)}px">${data.line}</text>
  <path d="M610 684V850" stroke="${p.muted}" opacity=".35"/>
  <text x="48" y="824" class="keepsake" fill="${p.accent}">小纪念 · ${data.keepsake}</text>
  <text x="48" y="882" class="quote" fill="${p.muted}">把普通的一天，轻轻带回身边。</text>
  <text x="48" y="918" class="small" fill="${p.muted}">${data.stale ? '过期内容 · 仅作本地叙事 · 不是实机到场' : '公开情境画 × 本地角色叙事 · 不是实机到场'}</text>
  ${data.includeQRCodes ? qrPair(data, 666, 704, 72) : `<text x="650" y="744" class="number" fill="${p.soft}">一日</text><text x="650" y="790" class="stamp" fill="${p.accent}">TO SEE A LIFE</text><path d="M650 812H872" stroke="${p.accent}" opacity=".45"/><text x="650" y="840" class="date" fill="${p.muted}">${data.place}${data.weather ? ` · ${data.weather}` : ''}</text>`}`
  return documentSvg(data, geometry, body, `text{fill:${p.ink}}.label{fill:${p.accent}}`)
}

function midnight(data) {
  const geometry = {x: 24, y: 116, width: 912, height: 513, radius: 18}
  const p = {paper: '#0e1722', card: '#172635', ink: '#f2ead8', muted: '#9bafb7', accent: data.accentColor || '#d0ad72', soft: '#263b4b'}
  const body = `
  <rect width="960" height="960" fill="${p.paper}"/>
  <rect x="12" y="12" width="936" height="936" rx="24" fill="${p.card}"/>
  <text x="42" y="70" class="brand" fill="${p.accent}">A MOMENT IN WHALE TOWN</text>
  <text x="918" y="70" class="date" text-anchor="end" fill="${p.muted}">${data.date}</text>
  <path d="M42 91H918" stroke="${p.soft}"/>
  ${scene(data, geometry)}
  <text x="42" y="688" class="person" fill="${p.muted}">${data.visitor} · ${data.place}${data.weather ? ` · ${data.weather}` : ''}${data.npcName ? ` · 与${data.npcName}相遇` : ''}</text>
  <text x="42" y="760" class="memory" fill="${p.ink}" style="font-size:${memoryFontSize(data.line, 650)}px">${data.line}</text>
  <text x="42" y="824" class="keepsake" fill="${p.accent}">带回来的小纪念 · ${data.keepsake}</text>
  <text x="42" y="882" class="quote" fill="${p.muted}">明知童话只是文字编织的美梦，我仍甘愿沉溺其中。</text>
  <text x="42" y="920" class="small" fill="${p.muted}">${data.stale ? '过期内容 · 仅作本地叙事 · 不是实机到场' : '公开情境画 × 本地角色叙事 · 不是实机到场'}</text>
  ${data.includeQRCodes ? qrPair(data, 724, 700, 76) : `<g transform="translate(824 782)"><path d="M-76-52H76V52H-76Z" fill="none" stroke="${p.accent}" opacity=".5"/><text y="-12" class="stamp" text-anchor="middle" fill="${p.accent}">ONE LITTLE</text><text y="16" class="stamp" text-anchor="middle" fill="${p.accent}">JOURNEY</text></g>`}`
  return documentSvg(data, geometry, body, `text{fill:${p.ink}}.label{fill:${p.accent}}`)
}

export function renderPostcardLayout(style, data) {
  const palette = {...(palettes[data.place] || palettes['海边']), ...(data.accentColor ? {accent: data.accentColor} : {})}
  const input = {...data, palette}
  if (style === 'scenic') return scenic(input)
  if (style === 'postmark') return postmark(input)
  if (style === 'midnight') return midnight(input)
  throw new Error(`未知明信片版式：${style}。可选 scenic、postmark、midnight。`)
}
