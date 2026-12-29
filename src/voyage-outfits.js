// The single art source is a local, fixed, pixel-grid wardrobe. Visitor input selects at most three IDs.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const data=readFileSync(new URL('../content/visitor-outfits.json',import.meta.url))
if(createHash('sha256').update(data).digest('hex')!=='3c366920453db7f705b85b88def619b55cdf52b86ca39d995f5500812052b34c')throw Error('outfit catalogue')
const book=JSON.parse(data)
const {profiles,ink}=book
export const identities=Object.freeze(Object.keys(profiles))
export const dyes=Object.freeze(book.dyes)
export const clothes=Object.freeze(Object.keys(book.clothes))
export const validOutfit=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&
  Object.hasOwn(o,'identity')&&Object.hasOwn(o,'dye')&&identities.includes(o.identity)&&dyes.includes(o.dye)&&
  (Object.hasOwn(o,'clothes')?Object.keys(o).length===3&&clothes.includes(o.clothes):Object.keys(o).length===2)
export function chooseOutfit({identity='jingjing',dye='classic',clothes:garment='signature'}={}){
  const o={identity,dye,...(garment==='signature'?{}:{clothes:garment})}
  return validOutfit(o)?o:null
}
export function label(o){
  if(!validOutfit(o))throw Error('bad_input')
  const p=profiles[o.identity],garment=o.clothes||'signature'
  return p.label+' · '+(garment==='signature'?p.title:book.clothes[garment])+' · '+p.palettes[dyes.indexOf(o.dye)][0]
}
export function wardrobe(){
  return {schema:book.schema,notice:'默认鲸鲸原装。可分开选形象、衣服和颜色。头发、瞳色、肤色不变。仅作装扮，不识别模型，不影响胜负。',
    defaults:{...chooseOutfit(),clothes:'signature'},
    clothes:clothes.map(key=>({clothes:key,title:book.clothes[key]})),
    styles:identities.map(identity=>{
      const p=profiles[identity]
      return {identity,label:p.label,title:p.title,detail:p.detail,
        colors:p.palettes.map(([title],i)=>({dye:dyes[i],title}))}
    })}
}
// 24×26 cell coordinates, matching the native V atlas. No user-provided paint commands.
export function outfitPixels(o){
  if(o===undefined)return []
  if(!validOutfit(o))throw Error('unverified')
  const p=profiles[o.identity],swatch=p.palettes[0][1].split(' ')
  const [d,t,v,j,e]=p.fabrics[dyes.indexOf(o.dye)].split(' ')
  const colours={d,t,v,j,e,w:'f5eef4',H:'fffaf5',L:'dbd7e9',y:'ffd266'}
  const stamp=book.stamps[!o.clothes||o.clothes==='signature'?o.identity:o.clothes]
  const pixels=[]
  for(const [top,rows] of [[0,p.head],[8,p.ears??[]],[15,p.coat]]){
    rows.forEach(([start,line],j)=>[...line].forEach((c,i)=>{
      const x=start+i,y=top+j
      const chest=x>=7&&x<17&&y>=15&&y<23
      let color=swatch[ink.indexOf(c)]
      if(chest&&stamp){
        const stitch=stamp[y-15][x-7]
        if(stitch==='.')return
        color=colours[stitch]
      } else {
        if(c==='.')return
        if(chest)color=({s:d,m:t,l:v,a:colours.j,g:e}[c]??color)
      }
      const face=y>=8&&y<15&&x>=7&&x<=17
      const hands=y>=17&&y<=18&&[17,18].includes(x)||y>=18&&y<=19&&[5,6].includes(x)
      if(face||hands||x<0||y<0||x>=24||y>=24||!/^[0-9a-f]{6}$/.test(color))throw Error('unsafe wardrobe grid')
      pixels.push([x,y,'#'+color])
    }))
  }
  return pixels
}
