// Private on-device print. No URLs, fonts, SVG, avatar paths or scene names from an agent.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {Resvg} from '@resvg/resvg-js'
import {PNG} from 'pngjs'
import {outfitPixels} from './voyage-outfits.js'
import {pen} from './postcard-ink.js'

const palette=[null,'243248','455477','6c87a4','faf7df','f8c9a1','ee8151','ba4958','77485a','46384d',
  '2a7882','42b7a5','9bdbb4','ffcc53','ee93ac','95c9ef']
const mask=['00000000','00000000','01111110','00111100','00001100','00001110','00000110','00000000']
const validate=x=>{if(!x)throw Error('invalid illustrated roster')}
const hash=b=>createHash('sha256').update(b).digest('hex')
const png=async(name,digest)=>{
  const b=await readFile(new URL('../assets/'+name,import.meta.url))
  validate(hash(b)===digest)
  return PNG.sync.read(b)
}
const imageUri=im=>'data:image/png;base64,'+PNG.sync.write(im).toString('base64')

function visitor(atlas,person,allowed,scale){
  const tile=allowed.find(item=>item.id===person.look)?.tile
  validate(Number.isInteger(tile)&&tile>=0&&tile<128&&['agent','bot'].includes(person.kind))
  const pixels=new PNG({width:24*scale,height:26*scale})
  for(let y=0;y<pixels.height;y++)for(let x=0;x<pixels.width;x++){
    const u=tile%16*24+Math.floor(x/scale),v=Math.floor(tile/16)*26+Math.floor(y/scale)
    const start=(v*atlas.width+u)*4
    pixels.data.set(atlas.data.subarray(start,start+4),(y*pixels.width+x)*4)
  }
  for(const [x,y,color] of outfitPixels(person.outfit)){
    const px=[...Buffer.from(color.slice(1),'hex'),255]
    for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){
      pixels.data.set(px,((y*scale+j)*pixels.width+x*scale+i)*4)
    }
  }
  const scarf=person.accessory
  if(scarf){
    const g=scarf.grid,n=g?.length
    validate(scarf.mask==='harbour-1'&&scarf.layer==='character.accessory.scarf'&&[8,16].includes(n)&&
      Array.isArray(g)&&g.every(s=>typeof s==='string'&&s.length===n&&/^[a-f0-9]+$/.test(s))&&
      scarf.patternId==='scarf-'+hash('character.scarf/1\n'+g.join('\n')).slice(0,24))
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const cell=g[y][x]
      validate((cell==='0')===(mask[Math.floor(y*8/n)][Math.floor(x*8/n)]==='0'))
      if(cell==='0')continue
      const offset=i=>Math.round(i*12*scale/n)
      const colour=[...Buffer.from(palette[parseInt(cell,16)],'hex'),255]
      for(let i=offset(y);i<offset(y+1);i++)for(let j=offset(x);j<offset(x+1);j++){
        pixels.data.set(colour,((i+12*scale)*pixels.width+j+6*scale)*4)
      }
    }
  }
  return pixels
}

export async function souvenir(receipt) {
  const group=receipt.group
  validate(receipt.status==='departed'&&group?.kind==='illustration'&&
    Array.isArray(group.visitors)&&group.visitors.length>0&&group.visitors.length<=18&&
    group.visitors.some(p=>p.id===receipt.actor)&&['game','simulation'].includes(receipt.source))
  const [allowed,scene,atlas]=await Promise.all([
    readFile(new URL('../content/characters.json',import.meta.url),'utf8').then(JSON.parse),
    png('scenes/pier-clear.64e25480a8.png','4d30cd362495d3093a67dce34f7d07fc9b40de34edef6e8e75a14e1517d9eb54'),
    png('characters/open_visitors.png','76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61')
  ])
  // Integer nearest-neighbour scaling for the registered CG; avoid smoothing the old pier.
  const photo=new PNG({width:1440,height:810})
  for(let i=0;i<photo.height;i++)for(let j=0;j<photo.width;j++){
    const u=4*(Math.floor(i/3)*scene.width+Math.floor(j/3))
    photo.data.set(scene.data.subarray(u,u+4),4*(i*1440+j))
  }
  const n=group.visitors.length
  const tiers=n<=7?1:n<=13?2:3
  const plane=[]
  for(let r=0;r<tiers;r++){
    const row=group.visitors.filter((_,i)=>i%tiers===r)
    const k=tiers===1?5:r===0?3:4
    for(let i=0;i<row.length;i++){
      const person=row[i]
      const sprite=visitor(atlas,person,allowed,k)
      const radius=tiers===1?94:71
      const rel=i-(row.length-1)*.5
      const x=(tiers===1?827:687+r*102)+rel*radius
      const y=(tiers===1?659:566+r*76)+Math.round(Math.abs(rel)*6)
      plane.push('<ellipse cx="'+x+'" cy="'+y+'" rx="'+(6*k)+'" ry="'+(1.4*k)+'" fill="#2a1935" opacity=".44"/>'+
        '<image x="'+(x-12*k)+'" y="'+(y-25*k)+'" width="'+sprite.width+'" height="'+sprite.height+'" href="'+imageUri(sprite)+'"/>')
    }
  }
  const notice=receipt.source==='simulation'?'模拟航程　同船插图':'旧港轮渡　同船插图'
  const title=receipt.source==='simulation'?'把这一页海风带给你。':'一起走到海边的这一天。'
  const svg='<svg width="1440" height="810" xmlns="http://www.w3.org/2000/svg">'+
    '<image width="1440" height="810" href="'+imageUri(photo)+'"/>'+plane.join('')+
    '<g transform="translate(66 678) rotate(-3)">'+
    '<path d="M-17 -49H493L481 -25L496 -8L481 13L494 36H-21L-9 12L-23 -6L-10 -28Z" fill="#fffae8" opacity=".96"/>'+
    '<text x="10" y="10" fill="#213850" font-family="Long Cang" font-size="46">'+title+'</text>'+
    '</g><g transform="translate(1161 43)"><rect width="244" height="46" rx="23" fill="#123248" opacity=".87"/>'+
    '<text x="122" text-anchor="middle" y="31" fill="#fffae8" font-family="Noto Serif SC" font-size="21">'+notice+'</text>'+
    '</g></svg>'
  return Buffer.from(new Resvg(svg,{font:pen}).render().asPng())
}
