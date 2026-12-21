// Format a local keepsake around the verified photograph. This path is called
// only after the old harbour's JPEG, receipt, time and original ticket checks.
// There is no fallback from a missing photograph to a drawing.
import {Resvg} from '@resvg/resvg-js'
import {xml,publicCodes} from './postcard-public.js'
import {renderPostcardLayout} from './postcard-layouts.js'

const letters=[
  '从旧港寄来一点海风。',
  '把这一刻折好，捎给你。',
  '这张小小的风景，送给你。',
  '船靠岸的时候，我想起了你。',
  '旧港的风，刚好装得下一封信。',
]
export async function returnPrint(jpeg,filmedAt,preferred,caption,includeQRCodes=false){
  const [hour,minute]=filmedAt.split(':').map(Number)
  const line=xml(caption||letters[(hour*60+minute)%letters.length],24)
  const style=['scenic','postmark','midnight'].includes(preferred)?preferred:
    hour>=18||hour<7?'midnight':'postmark'
  const svg=renderPostcardLayout(style,{place:'旧港',line,photo:true,sceneFocus:'xMidYMid',
    ...await publicCodes(includeQRCodes),
    background:'data:image/jpeg;base64,'+jpeg.toString('base64')})
  const page=new Resvg(svg,{font:{loadSystemFonts:false}})
  if(!page.toString().includes('data:image/jpeg'))throw Error('照片没有成功解码。')
  return page.render().asPng()
}
