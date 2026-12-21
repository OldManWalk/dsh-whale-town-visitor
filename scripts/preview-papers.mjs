// DSH loads one client entry. All assets come from the checked-in public
// exports and open_visitors atlas. No sample render sees the user's own files.
import {Resvg} from '@resvg/resvg-js'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {PNG} from 'pngjs'
import {travelTile} from '../src/traveller-light.js'
import {seal} from '../src/postcard-ink.js'
import {renderPostcardLayout} from '../src/postcard-layouts.js'
import {publicCodes} from '../src/postcard-public.js'
const target=new URL('../src/client.js',import.meta.url)
const src=await readFile(target,'utf8')
const atlas=await readFile(new URL('../assets/characters/open_visitors.png',import.meta.url))
if(createHash('sha256').update(atlas).digest('hex')!=='76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61')throw Error('需要登记的公开人物图集')
const decoded=PNG.sync.read(atlas)
const people=JSON.parse(await readFile(new URL('../content/characters.json',import.meta.url),'utf8'))
const uri=png=>'data:image/png;base64,'+png.toString('base64')
const image=(svg,width)=>uri(new Resvg(svg,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:width}}).render().asPng())
const stamp=seal({x:76,y:76,paper:'#fff8ea',ink:'#226065',spot:'#e38740',angle:-10,waves:false})
const papers={stamp:image(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 152 152" width="152" height="152">${stamp}</svg>`,176)}
for(const id of ['scenic','postmark','midnight']){
  const svg=await readFile(new URL('../examples/postcard'+(id==='scenic'?'':'-'+id)+'.svg',import.meta.url),'utf8')
  if(!svg.includes('aria-label="鲸鲸小镇"')||svg.includes('二维码')||svg.includes('wtTrip'))throw Error('仅使用不含个人取件信息的正式样张')
  const [bg,actor]=[...svg.matchAll(/<image href="(data:image\/png;base64,[^"]+)" x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)]
  const [,url,x,y,w,h]=actor
  const who=PNG.sync.read(Buffer.from(url.split(',')[1],'base64'))
  const ground=png=>{
    for(let row=png.height-1;row>=0;row--)for(let col=0;col<png.width;col++){
      if(png.data[(row*png.width+col)*4+3]>64)return (row+1)/png.height
    }
    return 1
  }
  const foot=[(Number(x)+w/2-16)/928,(Number(y)+ground(who)*h-16)/522]
  const scene={id,ownerFoot:foot,season:'winter',period:id==='midnight'?'night':'day'}
  const samples={x:Number(x),w:Number(w),h:Number(h),foot:Number(y)+ground(who)*h,people:{}}
  const line=svg.match(/<text opacity="0"[^>]+>([^<]+)<\/text>/)[1]
  for(const qr of [false,true]){
    const view=renderPostcardLayout(id,{place:'鲸鲸小镇',line,scene,background:bg[1],sceneFocus:'xMidYMid',
      characterScale:w/24,npcScale:1,...await publicCodes(qr)})
    samples[qr?'qr':'plain']=image(view,252)
  }
  for(const person of people){
    const png=new PNG({width:48,height:52})
    const tile=travelTile(decoded,person.tile,scene)
    for(let y=0;y<52;y++)for(let x=0;x<48;x++){
      const pixel=tile[y][x]
      if(pixel)png.data.set(pixel,(48*y+x)*4)
    }
    samples.people[person.id]={sprite:uri(PNG.sync.write(png)),ground:ground(png)}
  }
  papers[id]=samples
}
const marker=/const papers = .*? \/\* postcard samples \*\//
if(!marker.test(src))throw Error('设置页缺少样张插槽')
await writeFile(target,src.replace(marker,'const papers = '+JSON.stringify(papers)+' /* postcard samples */'))
