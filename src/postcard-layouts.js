import {shadow} from './traveller-light.js'
import {seal,inscription} from './postcard-ink.js'
export {postcardFonts} from './postcard-ink.js'

const paper = {
  scenic:   {stock:'#fff8e9', ink:'#273e44', mark:'#246263', spot:'#e79648'},
  postmark: {stock:'#fff3db', ink:'#4e3c38', mark:'#b44632', spot:'#df9b39'},
  midnight: {stock:'#192a43', ink:'#fff0cd', mark:'#fed590', spot:'#8bcfc6'},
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
    actors.push({at:y, body:`${shadow(scene,x,y,scale,Boolean(customImage))}
      <image href="${url}" x="${x-Math.round(width/2)}" y="${y-bottom}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet" style="image-rendering:pixelated;image-rendering:optimizeSpeed"/>`})
  }
  return actors.sort((a,b)=>a.at-b.at).map(a=>a.body).join('\n')
}

function codes(data) {
  if (!data.includeQRCodes) return ''
  return [[data.toyQr,771,82,'镇民小屋二维码'],[data.liveQr,863,74,'B站直播间二维码']]
    .map(([src,x,size,title])=>`<g role="img" aria-label="${title}"><title>${title}</title>
      <rect x="${x-(82-size)/2}" y="547" width="82" height="82" fill="#fff" rx="2"/>
      <image href="${src}" x="${x}" y="${588-size/2}" width="${size}" height="${size}" style="image-rendering:optimizeSpeed"/></g>`).join('')
}

// A torn paper lip below the horizon. Don't shrink the view or change foot
// coordinates to make space for copy. Local photos keep their entire frame.
function paperEdge(stock,photo,style){
  if(photo)return ''
  if(style==='midnight') {
    // The sky spills into the margin. Do this behind the actors, never over a face.
    return `<defs><linearGradient id="blue-hour" x1="0" y1="0" x2="0" y2="1">
      <stop stop-color="${stock}" stop-opacity="0"/><stop offset=".53" stop-color="${stock}" stop-opacity=".3"/><stop offset="1" stop-color="${stock}"/>
      </linearGradient></defs><rect x="16" width="928" y="438" height="100" fill="url(#blue-hour)"/>`
  }
  let d='M16 535'
  for(let i=1;i<=232;i++) {
    const x=i*4+16
    const y=Math.floor(534+Math.sin(i*.145)*1.7+Math.sin(i*.71)*1.2+Math.sin(i*17.3)*.85)
    d+='L'+x+' '+y
  }
  return `<g fill="${stock}"><path d="${d}V540H16Z" opacity=".6" transform="translate(0 -3)"/><path d="${d}V541H16Z"/></g>`
}

function airmail(ink){
  // Printed airmail binding. The two inks echo the house colours.
  return `<defs><pattern id="ribbon" patternUnits="userSpaceOnUse" width="56" height="12">
    <path d="M1 12L10 0H27L18 12Z" fill="${ink}"/><path d="M29 12L38 0H55L46 12Z" fill="#316671"/>
  </pattern></defs><path d="M16 8H944" stroke="url(#ribbon)" stroke-width="5" opacity=".76"/>`
}

function stars(ink,left){
  return `<g fill="${ink}" opacity=".91" transform="translate(${left?762:40} 504)">
    <path d="M12 -9Q13 0 19 1Q13 2 12 11Q11 2 5 1Q11 0 12 -9M68 20Q69 25 73 26Q69 27 68 32Q67 27 63 26Q67 25 68 20"/>
    <circle cx="28" cy="16" r="1.5"/><circle cx="112" cy="8" r="2"/><circle cx="96" cy="14" r="1"/>
    <circle cx="144" cy="31" r="1.8"/><circle cx="31" cy="36" r="1"/>
  </g>`
}

export function renderPostcardLayout(style, data) {
  if (!Object.hasOwn(paper,style)) throw new Error('未知明信片版式。')
  const {stock,ink,mark,spot} = paper[style]
  const {x,y,width,height} = picture
  const qr=!!data.includeQRCodes
  const note=`${data.place}${data.npcName ? '，与'+data.npcName+'相遇' : ''}`
  const photo=!!data.photo
  const accents=data.accentColor||spot
  const foot=data.characterFoot||data.scene?.ownerFoot
  const guest=data.portrait && (data.npcFoot||data.scene?.npcFoot||data.scene?.petFoot||[foot[0]+(foot[0]>.5?-.22:.22),foot[1]])
  const subjects=photo?[]:[[foot,12*data.characterScale],[guest,75*data.npcScale]]
  const clear=atX=>subjects.every(([p,r])=>!p||at(p)[1]<470||Math.abs(at(p)[0]-atX)>r+76)
  // The real camera reserves the final 77 source rows for its time signature.
  const rightX=qr?682:855
  const left=photo || (qr?clear(92):!clear(rightX))
  const badgeX=left?92:rightX
  const compact=!clear(badgeX)
  const badge=seal({x:badgeX,y:compact?586:552,angle:left?-9:-13,scale:compact?.60:qr?.92:1,
    paper:stock,ink:mark,spot:accents,waves:!left&&!qr&&!compact})
  const line=inscription(data.line,{left:left?182:42,right:qr?(left?753:600):left?915:678,ink,spot:accents})
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640" role="img" aria-labelledby="place">
  <title id="place">鲸鲸小镇 · ${note}</title>
  <defs><clipPath id="scene-clip"><rect x="${x}" y="${y}" width="${width}" height="${height}"/></clipPath></defs>
  <rect width="960" height="640" fill="${stock}"/>
  <g clip-path="url(#scene-clip)">
    <image href="${data.background}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${data.sceneFocus} slice" style="image-rendering:pixelated;image-rendering:optimizeSpeed"/>
    ${paperEdge(stock,photo,style)}
    ${photo?'':characters(data)}
  </g>
  ${style==='postmark'?airmail(mark):''}
  ${style==='midnight'&&!photo?stars(mark,left):''}
  ${badge}
  ${line}
  ${codes(data)}
</svg>`
}
