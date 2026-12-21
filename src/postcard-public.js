// The exact same two public destinations in both kinds of print. Never encode
// an inbox locator, travel credential or the contents of a traveller's profile.
import QRCode from 'qrcode'

async function image(url){
  const svg=await QRCode.toString(url,{
    type:'svg', margin:4, errorCorrectionLevel:'M',
    color:{dark:'#283b42',light:'#ffffff'},
  })
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

export async function publicCodes(include){
  if(!include)return {includeQRCodes:false,toyQr:'',liveQr:''}
  const [toyQr,liveQr]=await Promise.all([
    image('https://www.bilibili.com/toy/whale-town-pomodoro/index.html'),
    image('https://live.bilibili.com/1886949686'),
  ])
  return {includeQRCodes:true,toyQr,liveQr}
}

export function xml(value,limit=90){
  const text=String(value??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim()
  return [...text].slice(0,limit).join('').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
}

export function paperFor(scene){
  const light=String(scene.phase||'')+'-'+scene.id
  if(/(?:^|-)(night|midnight|winter-blue|moonlight|starry|snow-lamps)(?:$|-)/.test(light))return 'midnight'
  if(/(?:^|-)(sunset|dusk|sunrise|golden)(?:$|-)/.test(light))return 'postmark'
  return 'scenic'
}
