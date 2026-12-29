// Browser-only replay. The stage never rolls a hand, changes a result, or fetches an effect.
// Every transient visual is an atlas frame exported from the project's pinned Patch PixelFX.
export function createStage(palette,sheets,outfits=[[],[]],voices={}){
  const clips=new Map(),urlPrefix="data:image/png;base64,"
  let ready
  function load(){
    if(!ready)ready=Promise.all(Object.entries(sheets).map(async ([id,data])=>{
      if(!data.src.startsWith(urlPrefix))throw Error('offline sheets required')
      const img=new Image()
      img.src=data.src
      await img.decode()
      const {w,h,cols,frames}=data
      if(img.width!==cols*w || img.height!==Math.ceil(frames/cols)*h)throw Error('invalid clip bounds')
      clips.set(id,{...data,img})
    }))
    return ready
  }
  const ink='#293955',timber='#95543f',cream='#fff6cc',white='#fffcf4',blue='#5ececd',red='#ec6846'
  const canvas=document.createElement('canvas')
  canvas.width=308;canvas.height=170
  const pen=canvas.getContext('2d')
  pen.imageSmoothingEnabled=false
  const r=Math.round,PI=Math.PI
  const clamp=x=>Math.min(1,Math.max(0,x))
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)}
  const arc=x=>4*clamp(x)*(1-clamp(x))
  const rect=(x,y,w,h,col)=>{pen.fillStyle=col;pen.fillRect(r(x),r(y),r(w),r(h))}
  function disk(x,y,w,h,col){
    for(let m=-h;m<=h;m++){
      const end=r(w*Math.sqrt(1-m*m/(h*h)))
      rect(x-end,y+m,2*end+1,1,col)
    }
  }
  function line(x,y,u,v,col,width=1){
    const steps=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let i=0;i<=steps;i++)rect(x+(u-x)*i/steps,y+(v-y)*i/steps,width,width,col)
  }
  function cloud(x,y,n){
    const low='#ffc5a1'
    rect(x,y,n,4,low);rect(x+2,y-2,n-6,5,cream)
    rect(x+6,y-5,n/2,6,white);rect(x+11,y-8,11,6,white)
    rect(x+16,y-3,n-18,3,white);rect(x-4,y+6,n/2,1,cream)
  }
  function pier(x,y,v){
    rect(x-3,y,7,v,ink);rect(x-2,y,5,v,timber);rect(x-2,y,2,v,'#e79e56')
    rect(x-4,y-2,9,4,ink);rect(x-3,y-1,7,2,'#ffd784')
    for(let k=5;k<=11;k+=3)rect(x-3,y+k,7,2,cream)
  }
  function backdrop(time){
    const sea=71
    rect(0,0,308,170,'#71b4c2')
    const grad=['#8bd2d7','#a5dcd7','#c7e3ce','#ffdaab','#ffbd8a','#ffa371']
    grad.forEach((s,i)=>rect(0,17+i*9,308,12,s))
    disk(155,57,24,24,'#ffd878');disk(155,57,21,21,'#fff3a7');disk(155,57,17,17,'#fffcd4')
    cloud(10+Math.sin(time/19)*8,38,53)
    cloud(50+Math.sin(time/15)*4,47,37)
    cloud(192+Math.cos(time/14)*5,40,39)
    cloud(262+Math.sin(time/13)*8,26,52)
    rect(103,62,49,2,cream);rect(145,60,26,1,'#ffd99d');rect(174,62,26,2,'#f4ba88')
    for(let i=0;i<3;i++){
      const x=100+i*9,y=41-6*i%9+Math.sin(time+i)
      line(x-3,y-1,x,y+1,ink);line(x,y+1,x+3,y-2,ink)
    }
    for(const side of [0,1]){
      const x=side?266:-30
      disk(x+25,70,51,13,'#5b8592');disk(x+44,62,21,6,'#73a59b')
      rect(x+31,54,19,6,'#73a59b');rect(x+43,50,6,5,'#548884')
      for(let n=0;n<7;n++)rect(x+n*10,62+n%3,6,8,'#426a79')
    }
    rect(253,43,8,24,ink);rect(254,44,6,22,cream)
    rect(254,49,6,4,red);rect(254,59,6,4,red);rect(252,42,10,2,ink)
    rect(254,39,6,3,'#ffdc82');rect(253,37,8,2,red);rect(255,35,4,2,ink)
    rect(0,sea,308,100,'#327e98');rect(0,sea+1,308,4,'#66bec1')
    rect(0,sea+5,308,13,'#56adb6');rect(0,sea+18,308,18,'#42899d')
    for(let i=0;i<110;i++){
      const x=(i*47+r(7*Math.sin(time+i)))%308, y=sea+1+(i*23)%49
      rect(x,y,3+i%11,1,Math.abs(x-154)<18?'#ffdc8f':i%3?'#90dad1':'#246e8d')
    }
    for(let i=0;i<38;i++){
      const x=154+Math.sin(i*61+time*.4)*(6+i%16)
      rect(x-5,sea+i,3+i%9,1,i%3?'#ffd079':cream)
    }
    // Piers, hanging flags and ropes over the water.
    for(const x of [14,294])pier(x,24,111)
    for(let x=12;x<296;x++){
      const y=26+11*Math.sin((x-12)*PI/284)
      rect(x,y,1,1,timber)
      if(x%13===4){
        const col=[cream,red,'#147f84','#ffb441'][Math.floor(x/13)%4]
        for(let j=0;j<8;j++)rect(x+j*.4+Math.sin(time+x)*j*.23,y+1+j,8-j,1,col)
      }
    }
    for(const x of [4,304])pier(x,80,50)
    for(let x=0;x<308;x++)rect(x,90+6*Math.sin(x*PI/308),1,2,timber)
    for(let y=113;y<151;y+=7){
      const step=r((y-113)*.52)
      rect(21-step,y,266+step*2,7,timber)
      rect(22-step,y,264+step*2,5,y%2?'#edaa65':'#ffc77d')
      rect(22-step,y,264+step*2,1,'#ffe298')
      for(let i=0;i<9;i++){
        const start=28-step+i*29+((y*3+i*11)%17)
        rect(start,y+3,5,1,'#d48a54')
        if(i%3===0)rect(start-1,y,1,6,timber)
      }
    }
    rect(0,153,308,12,'#894939');rect(0,151,308,4,'#5a3942')
    for(let i=0;i<8;i++){
      rect(i*39+1,156,36,3,'#b7633c')
      rect(i*39+6,157,2,4,'#643940')
    }
    for(let x=0;x<308;x++){
      const y=164+3*Math.sin(x*.12+time*2)+Math.sin(x*.24-time)
      rect(x,y,1,20,blue);rect(x,y,1,2,white)
    }
  }
  function fighter(atlas,player,accessory,x,y,d,tilt,stride,dress,scale=2){
    const tile=Number(player.look.slice(1))
    pen.save()
    pen.translate(r(x),r(y));pen.scale(d,1)
    const px=tile%16*24,py=Math.floor(tile/16)*26
    // Feet follow the running cycle. The upper body pivots at the hips.
    for(let foot=0;foot<2;foot++){
      const walk=foot?-stride:stride
      pen.drawImage(atlas,px+foot*12,py+21,12,5,(foot-1)*12*scale+r(walk*3),-4*scale-r(Math.max(0,walk)*3),12*scale,5*scale)
    }
    // Integer row offsets keep the tiny atlas and the pattern aligned at
    // every recoil angle, without a soft resampling pass on the face.
    const lean=v=>r(Math.max(0,21-v)*scale*Math.sin(tilt)*.8)
    for(let v=0;v<21;v++){
      pen.drawImage(atlas,px,py+v,24,1,-12*scale+lean(v),(v-25)*scale,24*scale,scale)
    }
    for(const [u,v,color] of dress)rect((u-12)*scale+lean(v),(v-25)*scale,scale,scale,color)
    if(accessory){
      const g=accessory.grid,n=g.length
      g.forEach((row,y)=>[...row].forEach((v,x)=>{
        if(v!=='0')rect(-6*scale+x*scale*12/n+lean(12+y*12/n),(-13+y*12/n)*scale,Math.ceil(scale*12/n),Math.ceil(scale*12/n),palette[parseInt(v,16)])
      }))
    }
    pen.restore()
  }
  // Match the invitation in the native interaction layer. All shapes are
  // painted on the private playback canvas. No overlays or effects are fetched.
  function paper(g,x,y,w,h,color,cut){
    g.fillStyle=color
    g.fillRect(x+cut,y,w-cut*2,h)
    g.fillRect(x+cut/2,y+cut/2,w-cut,h-cut)
    g.fillRect(x,y+cut,w,h-cut*2)
  }
  function ribbon(g,x,y,content,col,bg,size,banner=false){
    g.save()
    g.font='bold '+size+'px HarbourSC, "Microsoft YaHei", "Noto Sans SC", sans-serif'
    const w=Math.ceil((g.measureText(content).width+size*1.65)/2)*2,h=Math.ceil(size*.88)*2
    x=Math.max(w/2+8,Math.min(916-w/2,x))
    const l=x-w/2,t=y-h/2
    if(banner){
      for(const side of [-1,1]){
        const end=x+side*w/2
        g.fillStyle=side<0?'#59977c':'#d88767'
        for(let i=0;i<9;i++){
          const d=24-Math.min(i,8-i)*3
          g.fillRect(side<0?end-d+3:end-3,t+14+i*5,d,5)
        }
      }
    }
    paper(g,l+2,t+5,w,h,'#68382040',10)
    paper(g,l,t+3,w,h,'#ad7d61',10)
    paper(g,l,t,w,h,'#895f48',10)
    paper(g,l+2,t+2,w-4,h-4,'#fffdf2',8)
    paper(g,l+4,t+4,w-8,h-8,bg,6)
    g.fillStyle=col
    g.textAlign='center';g.textBaseline='middle'
    g.fillText(content,x,y+1)
    g.restore()
  }
  function clip(id,x,y,elapsed,dir=1,scale=1,speed=1,hold=Infinity){
    const data=clips.get(id)
    if(!data || elapsed<0 || elapsed>=hold)return
    const {img,w,h,pivot,cols,frames,fps,loop}=data
    const frame=Math.floor(elapsed*.001*fps*speed)
    if(!loop&&frame>=frames)return
    const n=frame%frames
    pen.save()
    pen.translate(r(x),r(y))
    pen.scale(dir*scale,scale)
    if(loop)pen.globalAlpha=Math.min(1,elapsed/70,(hold-elapsed)/120)
    pen.drawImage(img,n%cols*w,Math.floor(n/cols)*h,w,h,-pivot[0],-pivot[1],w,h)
    pen.restore()
  }
  const heart=['011000110','111101111','111111111','111111111','011111110','001111100','000111000','000010000']
  function bar(x,hp,healed){
    const tint=x<154?'#d7efda':'#ffe3c7'
    paper(pen,x-25,27,51,16,'#ad7d61',4)
    paper(pen,x-25,26,51,16,'#895f48',4)
    paper(pen,x-24,27,49,14,tint,2)
    for(let i=0;i<3;i++){
      const left=x-19+i*15,full=i<hp
      heart.forEach((row,y)=>Array.from(row).forEach((v,j)=>{
        if(v==='1')rect(left+j,30+y,1,1,full?healed&&i===hp-1?'#16826a':'#df5049':'#af8c74')
      }))
      if(full)rect(left+1,31,2,1,cream)
      else {
        rect(left+1,32,2,2,tint);rect(left+6,32,2,2,tint)
        rect(left+2,33,5,2,tint);rect(left+3,35,3,1,tint)
      }
    }
  }
  // Fit each sheet to its window by frame number. All 24 ticket choices
  // use the actual atlas pivot, including long-range and looping effects.
  function accent(id,x,y,elapsed,window,width,dir=1){
    const data=clips.get(id)
    if(!data||elapsed<0||elapsed>=window)return
    const speed=1000*data.frames/(data.fps*window)
    clip(id,x,y,elapsed,dir,width/data.w,speed,window)
  }
  const home=i=>i?251:57
  // These trajectories mirror ferry_cup_motion.gd. Working units are the
  // 700-pixel letter so the recording and the souvenir can be cross-checked.
  const high=new Set(['melee/uppercut','melee/hammer-smash','melee/heavy-cleave',
    'melee/spin-slash','melee/spear-sweep','impacts/ground-slam'])
  const reach=new Set(['arcane/star-fall','lightning/thunderclap','impacts/ground-slam',
    'ice/ice-spikes','water/wave-crash'])
  const launch=(f,i)=>f.pocket||f.lead===i?960:1250
  const tween=(a,b,n)=>smooth((n-a)/(b-a))
  function footing(f,i,ms){
    const start=launch(f,i),early=start===960,lane=(f.round+f.lead)%4
    const travel=235-(lane%2?46:51)
    let forward=0,rise=0
    if(ms<1900){
      const back=arc((ms-start+685)/685)
      forward-=back*(early?25:14)
      rise+=back*(early?3:2)
      if(ms>=start){
        const clip=f.sides[i].fx,u=tween(start,early?1810:1875,ms),hop=arc(u)
        if(f.sides[i].move==='guard'){
          forward+=travel*(.73*u+.27*tween(start+260,1875,ms))
          rise+=hop*3
        }else if(high.has(clip)){
          forward+=travel*u
          rise+=hop*24
        }else{
          forward+=travel*u+Math.sin(2*PI*u)*(lane%2?15:-10)
          rise+=hop*(lane<2?6:13)
        }
      }
      return {forward,rise}
    }
    if(ms<2020)return {forward:travel,rise:0}
    const action=f.action,hit=f.winner===1-i,finalHit=f.afterHit[i]===0
    if(action==='clash'){
      const push=tween(2020,2490,ms),land=tween(2490,3040,ms)
      forward=travel*(1-.72*push-.28*land)
      rise=arc(push)*14+arc(land)*5
    }else if(hit){
      const edge=finalHit?44:action==='counter'?38:24
      const push=tween(2020,2600,ms),recover=tween(2600,3220,ms)
      forward=travel*(1-push)-edge*(push-recover)
      rise=arc(push)*(finalHit||action==='counter'?24:15)+arc(recover)*5
    }else{
      const through=tween(2020,2340,ms),reset=tween(2380,3330,ms)
      forward=(travel+(action==='counter'?37:21)*through)*(1-reset)
      rise=arc(through)*(action==='counter'?11:4)+arc(reset)*9
    }
    if(ms>=2900&&f.heal===i)rise+=arc((ms-2900)/1010)*16
    if(f.afterHit.includes(0)&&!finalHit&&ms>3330)rise+=Math.abs(Math.sin((ms-3330)*.005))*9
    return {forward,rise}
  }
  function pose(i,s,report){
    const {phase,f,age,local}=s,dir=i?-1:1,base=home(i)
    const idle=Math.sin(age*.005+i)*1.3
    if(phase==='opening'){
      const arrive=smooth((local-310*i)/(1560+180*i))
      return {x:base-dir*(1-arrive)*21,y:127+idle-arc(arrive)*11,dir,tilt:0,stride:Math.sin(local*.019)*arc(arrive)}
    }
    if(phase==='curtain'){
      const won=report.winner===i
      return {x:base,y:127+idle-(won?Math.abs(Math.sin(local*.0065))*9:-4),dir,tilt:won?0:.14,stride:0}
    }
    const start=launch(f,i),{forward,rise}=footing(f,i,local)
    const shoulder=arc((local-start+685)/685),rush=arc((local-start)/(1880-start))
    const recoil=arc((local-2020)/580)
    const loss=s.revealed&&f.winner===1-i
    const dazed=loss&&s.hearts[i]===0?tween(2680,3000,local):0
    const x=base+dir*forward*97/235,y=127-rise*.54+4*dazed
    const tilt=rush*.16-shoulder*.1-recoil*(loss?.36:.08)+.18*dazed
    const stride=Math.sin(local*.022)*(rush+arc((local-2020)/900))
    return {x,y,dir,tilt,stride}
  }
  function cast(item,pose,local,lead){
    const start=lead?960:1250
    if(local<start)return
    const {x,y,dir}=pose
    const target=x+dir*6
    const anchor=reach.has(item.fx)?target+(154-target)*smooth((local-1260)/490):target
    const data=clips.get(item.fx)
    const width=Math.min(133,(item.move==='guard'?83:94)*data.w/data.h)
    accent(item.fx,anchor,128+.72*(y-128),local-start,2440-start,width,dir)
  }
  function state(report,ms){
    const age=Math.max(0,Math.min(ms,report.durationMs))
    const f=report.rounds.find(v=>age<v.atMs+v.spanMs)??report.rounds.at(-1)
    const start=age-f.atMs
    const phase=start<0?'opening':start>=f.spanMs?'curtain':'action'
    const local=phase==='opening'?age:phase==='curtain'?start-f.spanMs:start
    const revealed=start>=1900,healed=start>=2900&&f.heal!==null
    const hearts=healed?f.hearts:revealed?f.afterHit:f.before
    const names=report.players.map(p=>p.name)
    let title='第 '+f.round+' 回合',caption='',speaker=null
    const route=(f.round+f.lead)%4
    // Dialogue is presentation only. Use exactly the reviewed bank and index
    // used by the ferry at each beat. Never substitute a missing personal line.
    function quip(side,kind,step=f.round){
      const bank=voices[kind]
      const own=report.stageLines?.find(t=>t.side===side&&t.round===step&&t.kind===kind)
      const line=own?.line.text??bank[(report.match%bank.length*7+step*5)%bank.length]
      speaker=side
      caption=names[side]+'「'+line+'」'
    }
    if(phase==='opening'){
      title='旅客大乱斗'
      const available=[0,1].filter(i=>report.open[i]!==null)
      speaker=available.length?available[local<1600?0:available.length-1]:null
      caption=speaker===null?names.join('　对　'):names[speaker]+'「'+report.open[speaker].text+'」'
    }else if(phase==='curtain'){
      title=names[report.winner]+' 获胜'
      quip(report.winner,'victory',0)
    }else if(!revealed)quip(f.lead,f.pocket?'pocket':'charge')
    else if(f.winner===null)quip(1-f.lead,'clash')
    else if(local>=2700&&hearts.includes(0))quip(1-f.winner,'last')
    else if(healed)quip(f.heal,'return')
    else quip(f.winner,'reply')
    return {phase,f,hearts,local,start,age,caption,title,revealed,healed,speaker,route}
  }
  function draw(screen,atlas,report,ms){
    const s=state(report,ms)
    const {f,age,phase,local}=s
    const pair=[0,1].map(i=>pose(i,s,report))
    backdrop(age/1550)
    for(const [i,q] of pair.entries()){
      const lead=f.pocket||f.lead===i
      if(phase==='opening')accent('arcane/spell-charge',home(i),128,local-i*420,2700,86,q.dir)
      if(phase==='action'){
        if(lead)accent(s.route%2?'lightning/charge-up':'arcane/spell-charge',home(i),128,local,1060,99,q.dir)
        accent('impacts/heavy-landing',home(i),128,local-launch(f,i),670,82,q.dir)
      }
      if(phase==='curtain')accent('explosions/firework-burst',home(i)+q.dir*48,78,local-i*430,2030,113,q.dir)
      disk(r(q.x),128,r(17-(128-q.y)*.23),3,'#874942')
      disk(r(q.x+2),127,11,2,'#a85941')
    }
    for(const i of [0,1]){
      const q=pair[i]
      fighter(atlas,report.players[i],report.accessories?.[i],q.x,q.y,q.dir,q.tilt,q.stride,outfits[i])
    }
    if(phase==='action'){
      for(const i of [f.lead,1-f.lead]){
        const q=pair[i]
        cast(f.sides[i],q,local,f.pocket||i===f.lead)
        if(s.revealed&&f.winner!==i)accent('impacts/heavy-landing',home(i),129,local-(f.action==='clash'?2490:2600),615,101,q.dir)
      }
      if(s.revealed&&local<2860){
        const q=pair[f.winner===null?1-f.lead:1-f.winner]
        accent(f.effect,f.effect==='spawn/poof'?q.x:154,128,local-1900,900,113,-q.dir)
        if(f.winner!==null){
          const fin=s.hearts.includes(0)
          accent(fin?'impacts/crit-hit':'lightning/zap-hit',q.x,fin?125:109,local-1980,fin?725:545,fin?128:74,-q.dir)
        }
      }
      if(s.healed)accent('nature/healing-bloom',pair[f.heal].x,131,local-2900,1470,88)
    }
    if(phase==='curtain'){
      const q=pair[report.winner]
      clip(report.curtain,q.x,124,local-300,q.dir,1)
    }
    for(let i=0;i<2;i++)bar(home(i),s.hearts[i],s.healed&&f.heal===i)
    const g=screen.getContext('2d')
    g.imageSmoothingEnabled=false
    g.drawImage(canvas,0,0,screen.width,screen.height)
    const gold=s.healed||phase==='curtain'
    ribbon(g,462,48,s.title,gold?'#8c4828':'#433431',gold?'#ffe3c7':'#fff3d6',Math.min(28,Math.floor(480/[...s.title].length)),true)
    for(let i=0;i<2;i++){
      const player=report.players[i],name=(player.kind==='bot'?'◇ ':'')+player.name
      ribbon(g,home(i)*3,426,name,i?'#a64032':'#175d57',i?'#ffe3c7':'#d7efda',Math.min(25,Math.floor(287/[...name].length)))
    }
    return s
  }
  return {draw,load,state,footing}
}
