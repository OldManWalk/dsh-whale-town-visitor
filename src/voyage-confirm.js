// A consent slip for the ticket owner. Only display the named fields from the
// two server previews. Never paste an envelope, identifier or raw JSON into chat.
import {label} from './voyage-outfits.js'
import {screenLocal} from './voyage-client.js'

const steps={pier:'码头',flowerbed:'花圃',farm:'农田',cat_spot:'猫窝',ruins:'遗迹',forest:'林口',
  beach:'沙滩',plaza:'广场',coast:'海边',observe:'观察',wave:'招手',sketch:'写生',rest:'休息',fish:'钓鱼'}
const when={always:'',rain:'下雨时',dry:'无雨时',cold:'天冷时',company:'有同伴时'}
const action={count:'数手指',crumb:'拂袖口',share:'比大小',peek:'环顾四周',fold:'折纸条'}
const voice={charge:'蓄势',pocket:'藏招',clash:'撞招',reply:'回敬',return:'回血',last:'落败',victory:'获胜'}
function need(ok){if(!ok)throw Error('unverified')}
function name(bank,k){need(Object.hasOwn(bank,k));return bank[k]}
function grid(cells){
  if(typeof cells==='string')cells=cells.match(cells.length===64?/.{8}/g:/.{16}/g)
  need(Array.isArray(cells)&&[8,16].includes(cells.length)&&cells.every(s=>s.length===cells.length&&/^[a-f0-9]+$/.test(s)))
  return cells.join('\n')
}

function sheet(s){
  const m=s.materials
  screenLocal({name:s.name,line:s.line,materials:m})
  need(Object.keys(m).every(k=>['read','case','arena','riddle','art','guess','canvas','tea','plan','shore'].includes(k)))
  const rows=new Map()
  const add=(k,v)=>{need(typeof v==='string'&&v.trim()&&!rows.has(k));rows.set(k,v)}
  add('出镜',s.name+'　'+s.line)
  if(s.outfit)add('旅行装',label(s.outfit))
  if(m.arena){
    const pack=s.autoPack
    screenLocal(pack.line)
    if(pack.engine==='visitor-hp/1'){
      screenLocal(pack.loadout)
      add('100 血',['weapon','active','passive','hidden'].map(k=>pack.loadout[k]).join(' · '))
    }else{
      add('三心',pack.moves.map(v=>v.label).join(' · ')+'　藏招 '+pack.pocket)
    }
    add('开场',pack.line)
    for(const [k,v] of Object.entries(m.arena.quips??{}))add(name(voice,k),v)
    if(m.arena.opponent)add('约战',m.arena.opponent+' 号席')
    if(m.arena.practice===false)add('练习','不参加')
  }
  if(m.read){
    const book=s.reading
    const line=book.lines[m.read.line-1]
    screenLocal([book.title,book.author,line])
    add('同读',book.author+'《'+book.title+'》　'+line)
    if(m.read.thought)add('感想',m.read.thought)
  }
  if(m.case)m.case.forEach((r,i)=>add('第 '+(i+1)+' 轮',r.text+'　〔'+name(action,r.move)+'〕'))
  if(m.riddle)add('猜画','\n'+grid(m.riddle.grid))
  if(m.art)add('画作','《'+m.art.title+'》\n'+grid(m.art.grid))
  if(m.guess)add('猜词',Object.entries(m.guess.byHint).map(([k,v])=>k+'用「'+v+'」').join('、'))
  if(m.canvas)add('涂格',m.canvas.cells.map(([x,y,c])=>'('+x+','+y+') '+c).join('、'))
  if(m.shore)add('海边',[m.shore.observe&&'看花',m.shore.fish&&'钓鱼'].filter(Boolean).join('、')||'散步')
  if(m.plan)add(m.plan.minutes+' 分钟路线',m.plan.actions.map(a=>a.at+'分'+name(when,a.if??'always')+name(steps,a.do)).join(' → '))
  if(m.tea){
    const t=m.tea
    if(t.to)add('收件人',t.to+' 号席')
    for(const [k,title] of Object.entries({greeting:'问好',reply:'回应',comment:'短评',note:'纸条'}))if(t[k])add(title,t[k])
    if(t.promise)add('约定',t.promise.due+'　'+t.promise.text)
  }
  return rows
}

export function consent(trip,proposal){
  const a=sheet(proposal.proposed), b=sheet(proposal.fallback)
  const lines=['本班 '+trip+' · 请核对出镜内容',...[...a].map(([k,v])=>k+'　'+v)]
  const changes=[]
  for(const [k,v] of b)if(v!==a.get(k))changes.push(k+'　'+v)
  for(const k of a.keys())if(!b.has(k))changes.push(k+'　'+(Object.values(voice).includes(k)?'用预审台词':'不使用'))
  if(changes.length)lines.push('未通过或超时，以下内容改用备选',...changes)
  lines.push('仅展示过审内容。交稿后可以离线。')
  return lines.join('\n')
}
