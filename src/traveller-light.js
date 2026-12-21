// The open_visitors tile contains a painted-in grass shadow at rows 22–24.
// Unlike the boots it belongs to the old terrain. No user-supplied PNG goes here.
const moments=new Map([
  ['postcard-garden-cosmos-cat',{side:1,look:'petal',sun:-1,drop:1}],
  ['postcard-pier-a-flying-fish',{side:-1,look:'fish',sun:1,drop:3}],
  ['postcard-garden-basket',{side:1,look:'letter',sun:1,drop:1}],
  ['postcard-forest-cone-mail',{side:-1,look:'cone',sun:-1,drop:2}],
  ['postcard-farm-visitor',{side:1,look:'bird',sun:1,drop:2}],
])
const cold=new Set(['night','blue_hour'])
export function together(scene) {
  const special=moments.get(scene.id)
  if(special)return special
  const period=scene.sourcePeriod||scene.period
  return {side:scene.ownerFoot?.[0]>.505?-1:1,sun:0,drop:1,dim:cold.has(period)}
}
const skin=[237,189,159]
const same=(a,x,y,z)=>a[0]===x && a[1]===y && a[2]===z
const color=(r,g,b,a=255)=>[r,g,b,a]
const lighten=(rgb,factor,offset=[0,0,0])=>[
  ...[0,1,2].map(c=>Math.min(255,Math.max(0,Math.round(rgb[c]*factor+offset[c])))),rgb[3]??255]
const back=color(83,50,52),red=color(163,59,52),front=color(207,77,57)
const glow=color(249,171,90),wool=color(255,225,158),pink=color(255,147,146)
const dots={b:back,r:red,t:front,h:glow,w:wool,m:color(192,110,56),p:pink,
  d:color(129,78,47),y:color(255,198,82),g:color(56,107,86),a:color(168,218,152),c:color(84,148,134)}
const stamp=(put,x,y,rows)=>{
  for(let j=0;j<rows.length;j++) for(let i=0;i<rows[j].length;i++){
    const rgb=dots[rows[j][i]]
    if(rgb)put(x+i,y+j,rgb)
  }
}
// Compose at half-tile-pixel intervals. Keep the atlas face, outfit and silhouette.
// The tiny pack, muffler and the item a traveller notices are separate layers.
export function travelTile(src,tile,scene,{gear=true}={}) {
  const ox=tile%16*24,oy=Math.floor(tile/16)*26
  const {side,sun,look}=together(scene), winter=scene.season==='winter'
  const flipped=gear && side<0
  const pixels=Array.from({length:52},()=>Array(48))
  const take=(x,y)=>{
    if(x<0||x>=24||y<0||y>=26)return null
    const off=4*((y+oy)*src.width+x+ox)
    if(!src.data[off+3])return null
    const rgb=Array.from(src.data.subarray(off,off+4))
    return y>=22 && same(rgb,123,131,103)?null:rgb
  }
  const put=(x,y,rgb)=>{if(y>=0&&y<52&&x>=0&&x<48)pixels[y][x]=rgb}
  const items=gear&&look
  const sideView=look==='fish'||look==='bird'
  const facing=items?(sideView?1:2):0
  if(items)stamp(put,4,29,[
    '...bbbbb..','..bhwwhhb.','.bhmmmmmdb','bhmdddddmb','bmmyyyyymb',
    'bmmmhwhmmb','bmmmyhymmb','bmdmmmmmmb','bddddddddb','bdmhhhmdmb',
    'bmmyyymdmb','bdmmmmdddb','.bddddddb.','..bbbbbb..'])
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const i=x>>1,j=y>>1,rgb=take(i,j)
    if(!rgb)continue
    const face=j<15
    let c=rgb
    const cheek=same(rgb,...skin)
    const eye=same(rgb,86,76,83)
    const edgeX=sun?(flipped?-sun:sun):-1
    const exposed=!take(i+edgeX,j)||!take(i,j-1)
    const shade=!take(i-edgeX,j)||!take(i,j+1)
    if(cheek && (i===8||i===16) && (y===24 || y===25))c=lighten(rgb,.95,[15,-16,-9])
    if(!eye && !cheek){
      if(exposed)c=lighten(c,1.03,[15,10,0])
      else if(shade)c=lighten(c,.83,[3,3,10])
      if(j>=15&&j<=21&&i<9)c=lighten(c,.85,[0,0,6])
    }
    // Pull the coat into the light, leaving room for a thicker sleeve.
    if(items && j>=21)continue
    if(items && j>=16 && j<20 && i>=16)continue
    if(items && j>=17 && j<20 && i<8)continue
    // Turn the face without changing the hat or hair from the selected tile.
    if(items && j>=8 && j<15 && x>=15 && x<=34) {
      if(sideView) {
        if(x<25)c=take(6,9) || take(10,4)
        else if(x<28)c=take(10,5) || take(6,9)
        else if (x<34)c=color(...skin)
      } else if(eye || same(c,255,241,215) || same(c,177,121,107)) {
        c=color(...skin)
      }
    }
    put(x+(face?facing:0),y,c)
  }
  if(items) {
    const coat=take(12,19), cuff=lighten(coat,.75,[0,0,4])
    const gently=(x,y,w,h,rgb)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,rgb)}
    const pupil=take(10,10), white=take(9,9), lip=take(11,13), shade=take(6,9)
    const boot=take(8,23), denim=take(9,22)
    if(sideView) {
      gently(17,16,12,10,shade);gently(19,26,8,3,shade)
      gently(26,20,4,5,lighten(color(...skin),.84));gently(27,20,4,4,color(...skin))
      gently(27,21,2,2,color(210,131,110));gently(31,17,5,10,color(...skin))
      gently(34,18,3,5,pupil);gently(34,18,2,2,white)
      gently(31,23,4,2,pink);gently(35,25,2,2,lip);gently(36,22,3,2,color(...skin))
      if(look==='bird'){gently(35,25,2,3,lip);gently(26,15,1,3,lighten(shade,1.14))}
    } else {
      for(const eyeX of [23,33]) {
        gently(eyeX,19,3,5,pupil);gently(eyeX,19,2,2,white)
      }
      if(look==='petal'||look==='cone') {
        gently(27,26,4,1,lip);gently(26,25,1,1,lip);gently(31,25,1,1,lip)
      } else gently(27,26,4,1,lip)
      gently(20,24,4,1,pink)
    }
    const stride=look==='letter'||look==='petal', crouch=look==='cone'
    const heel=stride?13:16
    gently(17,41,15,3,denim)
    gently(heel+1,43,6,4,denim);gently(heel,46,8,2,boot)
    gently(27,43,6,4,denim);gently(stride?29:27,46,8,2,boot)
    gently(heel+5,46,2,1,lighten(boot,1.35));gently(stride?34:32,46,2,1,lighten(boot,1.35))
    if(crouch) {
      gently(25,40,11,5,denim);gently(28,41,7,3,lighten(denim,1.17))
      gently(31,44,5,3,denim);gently(30,46,10,2,boot)
      gently(10,44,12,4,denim);gently(8,45,5,3,boot)
    }
    gently(11,34,5,6,cuff);gently(12,34,5,4,coat)
    gently(12,39,4,3,back);gently(13,38,4,3,color(238,178,133))
    gently(18,33,2,9,back);gently(19,33,1,8,color(193,123,75))
    gently(19,37,2,2,glow)
    if(winter) {
      // Wind catches just the loose end. The mouth and cap are not covered.
      stamp(put,1,29,['.............bbbb','......bbbbb.bttth','...bbbrrrrrbrtttr',
        '.bbtttthhhtttttrb','..rhhhtrrrrtttrb.','..tbrrb....bbb...','.b.b.............'])
      gently(15,30,20,4,red);gently(17,33,15,2,red)
      gently(16,31,18,2,front);gently(20,32,9,1,glow)
      gently(14,30,4,3,front);gently(16,30,2,3,wool);gently(32,30,2,3,wool)
    }
    if(look==='letter') {
      // A small folded collar and a shoulder strap under lamplight.
      gently(15,30,4,2,back);gently(17,31,3,4,color(153,84,44))
      gently(18,32,1,3,glow);gently(26,33,3,1,wool)
    }
    const out=look==='bird'?3:0
    if(look==='fish') {
      // Travelling glass up to the eye. Both hands are below the tube.
      gently(33,31,6,6,coat);gently(35,28,6,8,coat)
      gently(38,25,5,6,cuff);gently(38,21,5,6,color(250,190,139))
      stamp(put,36,16,['.........bbb','...bbbbbbwyb','bbbygccgbycb','bwwyhccgbygb','bbbygcggbygb','...bbbbbbymb','.........bbb'])
    } else {
      gently(31,34,5,6,cuff);gently(32,34,6,4,coat);gently(35,34-out,5,4+out,coat)
      gently(38,34-out,2,4,cuff);gently(39,34-out,4,3,color(190,113,87))
      gently(39,33-out,5,3,color(255,202,147));gently(41,33-out,2,1,wool)
    }
    if(look==='petal')stamp(put,39,29,['....w.','..wppw','.wppt.','..pt..'])
    if(look==='letter')stamp(put,35,27,['.bbbbbbbbb.','bwyyyyyywyb','bywwyywwyyb','byyyrryyyyb','bwwyrryywwb','bwwwwwwwwwb','.bbbbbbbbb.'])
    if(look==='cone')stamp(put,38,25,['....bb...','...byhb..','..bhmdhb.','.bbdmmdhb','byddymddb','bbhmmdhdb','.bdhmdmb.','..bbbbb..'])
    if(look==='bird')stamp(put,37,26,['.h.......','....y..y.','..y..w...','....y....'])
    if(crouch) {
      pixels.splice(38,2)
      for(let n=0;n<2;n++)pixels.unshift(Array(48))
    }
  }
  const period=scene.sourcePeriod||scene.period
  const tint=cold.has(period)?(period==='night'?[.65,.74,.94]:[.74,.82,.97]):
    (scene.sky==='after_rain' ? [.88,.94,.97]:period==='dusk'?[1,.88,.79]:[1,1,1])
  return pixels.map(row=>(flipped?row.reverse():row).map((rgb,x)=>{
    if(!rgb)return rgb
    // Reflected light on the far side keeps the travelling figure grounded.
    const t=sun*(x-24)/21
    const v=lighten(rgb,1+.11*t,[1.6*t,0,-5*t])
    return [0,1,2].map(i=>Math.round(v[i]*tint[i])).concat(v[3])
  }))
}
export function shadow(scene,x,y,scale,custom=false) {
  const {sun,drop,dim}=together(scene)
  const factor=custom ? .86 : 1
  const w=7.2*scale*factor
  const a=dim ? .28 : .22
  // Keep the light directional on the same ground plane as the painted cast shadow.
  const cast=sun?('<ellipse cx="'+(x-sun*w*.56)+'" cy="'+(y+drop)+'" rx="'+w*1.39+'" ry="'+.98*scale+'" fill="#342943" opacity=".18"/>'):''
  return cast+'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+(.83*scale)+'" fill="#312239" opacity="'+a+'"/>'+
    '<ellipse cx="'+x+'" cy="'+(y-1)+'" rx="'+(w*.73)+'" ry="'+(.4*scale)+'" fill="#2a1b27" opacity=".22"/>'
}
