// Typeset once, keep the actual outlines in both exports. SVG viewers (including
// chat previews) do not reliably load fonts installed on the sender's machine.
import {fileURLToPath} from 'node:url'
import {Resvg} from '@resvg/resvg-js'

export const postcardFonts = '"Long Cang","Noto Serif SC",serif'
export const pen = {
  loadSystemFonts: false,
  fontFiles:['LongCang-Regular.ttf','NotoSerifSC-Regular.otf'].map(name=>
    fileURLToPath(new URL('../assets/fonts/'+name,import.meta.url))),
  defaultFontFamily:'Long Cang',
}
const num=v=>+v.toFixed(3)

// The only input is an XML-escaped caption or the four constant seal glyphs.
// Fit to the *ink*, not the number of code units. Trailing punctuation, Latin
// and CJK have very different side bearings. Keep the original baseline.
function outline(text,spacing=0) {
  // Condense the full-width spaces around a handwritten pause.
  const letters=Array.from(text.replace(/&(amp|lt|gt|quot|apos);/g,'x'))
  const shift=letters.map((c,i)=> /[、，。！？]/u.test(c)?-12:/[、，。！？]/u.test(letters[i-1])?-16:0).join(' ')
  const view=new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="210">
    <text x="18" y="136" dx="${shift}" style='font-family:${postcardFonts};font-size:100px;letter-spacing:${spacing}px'>${text}</text>
  </svg>`,{font:pen})
  const bounds=view.getBBox()
  const paths=[...view.toString().matchAll(/<path [^>]*\bd="([^"]+)"/gu)]
  if (!bounds?.width || !bounds.height || !paths.length) throw Error('明信片缺少可读的字迹，请检查包内字体。')
  const data=paths.map(m=>m[1].replace(/-?\d+\.\d+/g,n=>num(+n))).join(' ')
  return {width:bounds.width,height:bounds.height,
    body:`<path transform="translate(${num(-bounds.x-bounds.width/2)} ${num(-bounds.y-bounds.height/2)})" d="${data}"/>`}
}

let logotype
function letters(){
  if(logotype) return logotype
  const glyphs=outline('鲸'),small=outline('小'),town=outline('镇')
  logotype=[glyphs,glyphs,small,town].map((g,i)=>{
    const angle=(i-1.5)*29
    return `<g transform="rotate(${angle}) translate(0 -47) scale(.253)">${g.body}</g>`
  }).join('')
  return logotype
}

// Same whale silhouette and little fountain as the "拆开今天" title button.
// Only public artwork. The postmark contains no dates, QR payloads or ticket details.
export function seal({x,y,scale=1,angle=-11,paper,ink,spot,waves=true}) {
  return `<g role="img" aria-label="鲸鲸小镇" transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    <circle r="72" fill="${paper}"/>
    <g stroke="${ink}" fill="none" stroke-linecap="round">
      <circle r="67.5" stroke-width="3.5"/><circle r="62" stroke-width="1.35"/>
      <path d="M-58 4A58 58 0 0 0 -4 58M58 4A58 58 0 0 1 4 58M-31 -10A33 33 0 0 1 31 -10" stroke-width="1.5"/>
      ${waves ? '<path stroke-width="2.6" opacity=".84" d="M-140 -6q11 -6 23 0t23 0t23 0t23 0 M-145 3q12 -6 24 0t24 0t24 0t24 0 M-140 12q11 -6 23 0t23 0t23 0t23 0"/>' : ''}
    </g>
    <g fill="${ink}" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round">${letters()}</g>
    <g fill="${spot}">
      <path d="M-49-23q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7M49-23q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7"/>
      <circle cx="12" cy="-9" r="10"/>
    </g>
    <g transform="translate(-36 -24) scale(1.7)">
      <path d="M2 20C4 8 20 9 25 20Q31 22 32 15Q27 11 30 8Q35 9 35 12Q38 9 40 11L37 17C33 36 2 33 2 20Z" fill="${ink}"/>
      <path d="M4 23Q12 27 27 24Q12 35 4 23" fill="${paper}"/>
      <circle cx="10" cy="18" r="1.65" fill="${paper}"/>
      <path d="M14 9Q10 3 7 6M17 9Q16 1 21 4" fill="none" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"/>
    </g>
    <path d="M-33 30q8 -6 16 0t16 0t16 0t16 0M-21 38q7 -5 14 0t14 0t14 0" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cy="48" r="2.2" fill="${spot}"/>
  </g>`
}

export function inscription(line,{left,right,ink,spot,centerY=587}) {
  const g=outline(line,1)
  const scale=Math.min(.51,(right-left)/g.width,45/g.height)
  const width=scale*g.width
  const x=Math.round((left+right)/2)
  const slope=-(Math.atan(8/Math.max(width,360))*180/Math.PI)
  // Keep a single selectable transcription. Only the curves below it are painted.
  return `<g transform="translate(${x} ${centerY}) rotate(${num(slope)})" aria-label="${line}">
    <text opacity="0" text-anchor="middle" y="12" font-size="${num(95*scale)}">${line}</text>
    <g transform="scale(${num(scale)})" fill="${ink}" stroke="${ink}" stroke-width="1.55" stroke-linejoin="round">${g.body}</g>
    <g transform="translate(${num(Math.max(-20,width/2-164))} 26)" fill="${spot}">
      <path d="M-10 0Q40 -6 113 -1L121 2Q52 -2 5 2Z M27 5Q71 1 95 5Q74 4 42 7Z" opacity=".78"/>
    </g>
  </g>`
}
