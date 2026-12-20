// The reverse of the postcard lives in the local travel journal.
// Keep the picture at its game aspect ratio and its note on one line.
export const postcardFonts = '"Noto Serif SC","STKaiti","KaiTi","Songti SC","Noto Serif CJK SC","SimSun","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei","PingFang SC",serif'

const paper = {
  scenic:   {stock:'#fffbf0', ink:'#3f463b', mark:'#947a4b'},
  postmark: {stock:'#fff2dd', ink:'#563e33', mark:'#b04f3c'},
  midnight: {stock:'#16243a', ink:'#fff1cd', mark:'#edc880'},
}

const picture = {x:16, y:16, width:928, height:522}
function at(point) {
  return [Math.round(picture.x+picture.width*point[0]), Math.round(picture.y+picture.height*point[1])]
}

function characters(data) {
  const {characterPixels, customImage, scene, portrait} = data
  const foot = data.characterFoot || scene.ownerFoot
  const [x,y] = at(foot)
  const scale = data.characterScale
  const anchor = data.npcFoot || scene.npcFoot || scene.petFoot
    || [Math.max(.16, Math.min(.84, foot[0] + (foot[0] > .5 ? -.22 : .22))),foot[1]]
  const [nx,ny] = at(anchor)
  const actors = []
  if (portrait) {
    const width = Math.round(150*data.npcScale)
    const height = Math.round(200*data.npcScale)
    actors.push({at:ny, body:`<ellipse cx="${nx}" cy="${ny}" rx="${width*.27}" ry="6" fill="#252c31" opacity=".19"/>
      <image href="${portrait}" x="${nx-Math.round(width/2)}" y="${ny-height+6}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet"/>`})
  }
  if (customImage || characterPixels) {
    const {url, width, height, ground} = characterPixels || {
      url:customImage, width:Math.round(24*scale), height:Math.round(26*scale), ground:data.customGround,
    }
    // Derive the contact point from the sprite silhouette. Transparent rows
    // at the bottom of a tile must not create a gap above its shadow.
    const bottom = Math.round(height*(ground ?? 1))
    actors.push({at:y, body:`<ellipse cx="${x}" cy="${y}" rx="${6.6*scale}" ry="${1.06*scale}" fill="#292634" opacity=".22"/>
      <ellipse cx="${x}" cy="${y-1}" rx="${4.6*scale}" ry="${.48*scale}" fill="#302e2f" opacity=".18"/>
      <image href="${url}" x="${x-Math.round(width/2)}" y="${y-bottom}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet" style="image-rendering:pixelated;image-rendering:optimizeSpeed"/>`})
  }
  return actors.sort((a,b)=>a.at-b.at).map(a=>a.body).join('\n')
}

function codes(data) {
  if (!data.includeQRCodes) return ''
  return [[data.toyQr,778,'镇民小屋二维码'],[data.liveQr,866,'B站直播间二维码']]
    .map(([src,x,title])=>`<g role="img" aria-label="${title}"><title>${title}</title>
      <rect x="${x-5}" y="547" width="82" height="82" fill="#fff" rx="2"/>
      <image href="${src}" x="${x}" y="552" width="72" height="72" style="image-rendering:optimizeSpeed"/></g>`).join('')
}

function detail(style, color) {
  if (style==='scenic') return ''
  if (style==='postmark') {
    // A small shell cancellation in the margin, with no printed address.
    return `<g transform="translate(890 589) rotate(-11)" fill="none" stroke="${color}" stroke-width="2" opacity=".72">
     <circle r="30"/><circle r="26" stroke-width="1"/>
     <path stroke-linejoin="round" d="M-4 10Q-23 0-14-7Q-12-13-7-12Q0-18 7-12Q13-13 15-7Q22 1 4 10L5 14H-5Z M-2 9L-12-6M0 9V-12M2 9L12-6"/>
     <path d="M-68-9q12-6 24 0t21 1m-45 7q12-6 24 0t21 1m-45 7q12-6 24 0t21 1"/>
    </g>`
  }
  return `<g fill="${color}"><path d="M55 578q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11M905 578q1 10 9 11-8 1-9 11-1-10-9-11 8-1 9-11"/><circle cx="68" cy="581" r="1.8"/><circle cx="892" cy="597" r="1.8"/></g>`
}

export function renderPostcardLayout(style, data) {
  if (!Object.hasOwn(paper,style)) throw new Error('未知明信片版式。')
  const {stock,ink,mark} = paper[style]
  const {x,y,width,height} = picture
  const margin = data.includeQRCodes ? 752 : (style==='postmark' ? 812 : 896)
  const center = data.includeQRCodes || style==='postmark' ? (margin+24)/2 : 480
  const maxWidth = margin-(style==='midnight' && !data.includeQRCodes ? 100 : 44)
  const length = [...data.line.replace(/&(amp|lt|gt|quot|apos);/g,'x')].length
  const size = Math.min(34, Math.floor(maxWidth/Math.max(length,1))-1)
  const accent = data.accentColor || mark
  const note = `${data.place}${data.npcName ? '，与'+data.npcName+'相遇' : ''}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640" role="img" aria-labelledby="place">
  <title id="place">${note}</title>
  <defs><clipPath id="scene-clip"><rect x="${x}" y="${y}" width="${width}" height="${height}"/></clipPath></defs>
  <rect width="960" height="640" fill="${stock}"/>
  <g clip-path="url(#scene-clip)">
    <image href="${data.background}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${data.sceneFocus} slice" style="image-rendering:pixelated;image-rendering:optimizeSpeed"/>
    ${characters(data)}
  </g>
  ${data.accentColor ? `<path stroke="${accent}" stroke-width="3" d="M16 540H944"/>` : ''}
  ${data.includeQRCodes ? codes(data) : detail(style,accent)}
  <text x="${center}" y="${Math.round(587+size*.33)}" text-anchor="middle" fill="${ink}" style='font-family:${postcardFonts};font-size:${size}px;letter-spacing:1px'>${data.line}</text>
</svg>`
}
