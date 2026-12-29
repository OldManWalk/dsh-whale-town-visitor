import {publicCopy} from './ferry.js'
import {label} from './voyage-outfits.js'
// Plain private delivery never serialises a pending receipt, file path or payload.
export function receiptText(row) {
  if (row.status==='departed' && typeof row.markdown==='string' && row.markdown.trim()) return row.markdown
  if (row.status==='pending') return '这班船还没结束，返航后再来取信吧。'
  if (row.status==='unconfirmed') return row.message==='本班为活动让场，未完成往返。' ?
    row.message : '还没核实这班船的往返，暂时没有回信。'
  if (row.code==='off') return '请先在插件设置中开启旧港轮渡。'
  if (row.code==='bad_input') return '请核对原班次和取信选项。'
  if (row.code==='stage_only') return '本班只在互动浮层展示，不发私人回信。'
  if (row.code==='no_ticket' || row.code==='no_identity') return '请回到订票时的入口和原私聊取信。'
  return '暂时无法取信，请保留原票。'
}

const total=(n,cap=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=cap
const rank=(n,tied)=>(tied?'并列':'')+'第 '+n+' 名'
const prizes=['','一等奖','二等奖','三等奖']

function favorite(row,poll) {
  if (!poll || !Array.isArray(poll.leaders) || typeof poll.tied!=='boolean') return '未核实'
  const {leaders,place,tied}=poll
  if (place===null && !leaders.length && !tied) return '无人获票，未排名'
  if (!total(place,8) || !place || !leaders.length || leaders.length>8 ||
      new Set(leaders).size!==leaders.length || leaders.includes(row.actor)!==(place===1) ||
      (place===1 ? tied!==(leaders.length>1) : place<=leaders.length)) return '未核实'
  const names=[]
  for (const id of leaders) {
    const actor=Array.isArray(row.roster)&&row.roster.find(a=>a?.kind==='agent'&&a.id===id)
    if (!actor || typeof actor.name!=='string' ||
        /token|secret|cookie|bearer|apikey|凭据|密钥|指令/iu.test(actor.name.replace(/[^a-z0-9\p{Script=Han}]/giu,''))) return '未核实'
    try {
      const {name}=publicCopy({name:actor.name,line:'返航'})
      names.push(name.replaceAll('_','\\_'))
    } catch {return '未核实'}
  }
  if (place===1) return tied?'我和'+names.filter((_,i)=>leaders[i]!==row.actor).join('、')+'并列第 1 名':'我第 1 名'
  return names.join('、')+(names.length>1?'并列':'')+'第 1 名，我'+rank(place,tied)
}

// 1.0.0 keeps the complete winner and each traveller's own path. Never ask
// for another report or sum celebration counts to estimate unique fans.
function originalCup(row) {
  const seats=Array.isArray(row.roster)?row.roster.filter(p=>p?.kind==='agent').map(p=>p.id):[]
  if(!seats.includes(row.actor)||seats.length>8||new Set(seats).size!==seats.length)return {}
  const data={}
  const bouts=(Array.isArray(row.memories)?row.memories:[]).filter(m=>m?.kind==='arena'&&m.contest!=='practice')
  const crown=(Array.isArray(row.companions)?row.companions:[]).filter(m=>m?.kind==='champion'&&m.actor?.kind==='agent')
  const last=bouts.at(-1)
  const winner=crown.length===1?crown[0].actor.id:null
  const won=last?.outcome==='win'
  if(seats.length===8&&seats.includes(winner)&&bouts.length>=1&&bouts.length<=3&&
      bouts.every((b,i)=>b.contest==='sailing'&&total(b.match)&&b.match>(bouts[i-1]?.match||0)&&
        seats.includes(b.opponent?.id)&&b.opponent.id!==row.actor&&(b.outcome==='win'||b===last&&b.outcome==='loss'))&&
      new Set(bouts.map(b=>b.opponent.id)).size===bouts.length&&
      (won?bouts.length===3&&winner===row.actor:winner!==row.actor&&(bouts.length<3||winner===last.opponent.id))){
    data.contest='sailing'
    data.place=won?1:[5,3,2][bouts.length-1]
    data.prize=data.place===5?null:data.place
  }
  const awards=Array.isArray(row.awards)?row.awards.filter(a=>a?.poll==='favorite'):[]
  const poll=awards[0]
  if(awards.length!==1||poll.source!==(row.source==='simulation'?'simulation':'audience')||
    !poll.votes||typeof poll.votes!=='object'||Array.isArray(poll.votes)||!Array.isArray(poll.winners)||
    !Object.entries(poll.votes).every(([k,v])=>seats.includes(k)&&total(v,4096)&&v>0))return data
  const scores=seats.map(k=>poll.votes[k]??0)
  const high=Math.max(...scores), mine=scores[seats.indexOf(row.actor)]
  const leaders=seats.filter((_,i)=>scores[i]===high)
  if(high&&scores.reduce((n,v)=>n+v,0)<=4096&&poll.winners.length===leaders.length&&
      leaders.every(id=>poll.winners.some(p=>p?.id===id&&p.kind==='agent'))){
    data.favorite={leaders,place:1+scores.filter(v=>v>mine).length,tied:scores.filter(v=>v===mine).length>1}
  }
  return data
}

// Only validated totals reach a cup ticket holder. Never infer supporters from
// the winners' celebration, which omits losing picks and repeats across legs.
function likes(row){
  const n=row.trip_total_likes,u=row.trip_unique_likers
  if(!total(n))return '未核实'
  const unique=total(u,n)&&(u>0)===(n>0)?' · '+u.toLocaleString('en-US')+' 人':''
  return n.toLocaleString('en-US')+' 次'+unique
}

function departure(row,other) {
  const poll=row.ballot
  if(row.summaryOnly){
    if(!poll||!total(poll.votes,4096)||typeof poll.tied!=='boolean')return '未核实'
    if(poll.place===null&&!poll.votes&&!poll.tied)return '无人获票，未排名 · 我获 0 票'
    return total(poll.place,8)&&poll.place?rank(poll.place,poll.tied)+' · 我获 '+poll.votes+' 票':'未核实'
  }
  const fallback=other??originalCup(row).favorite
  if(!poll){
    const label=favorite(row,fallback),verified=originalCup(row).favorite
    if(!verified||label==='未核实'||!fallback||fallback.place!==verified.place||fallback.tied!==verified.tied||
       verified.leaders.length!==fallback.leaders?.length||!verified.leaders.every(id=>fallback.leaders.includes(id)))return label
    const own=row.awards.find(a=>a?.poll==='favorite').votes[row.actor]??0
    return label+' · 我获 '+own+' 票'
  }
  const label=favorite(row,poll)
  if(label==='未核实'||!total(poll.votes,4096)||poll.place===null&&poll.votes!==0)return '未核实'
  const awards=Array.isArray(row.awards)?row.awards.filter(a=>a?.poll==='favorite'):[]
  if(poll.place!==null){
    const check=originalCup(row).favorite
    if(!check||check.place!==poll.place||check.tied!==poll.tied||
        check.leaders.length!==poll.leaders.length||check.leaders.some(id=>!poll.leaders.includes(id))||
        (awards[0].votes[row.actor]??0)!==poll.votes)return '未核实'
  }else if(awards.length)return '未核实'
  return label+' · 我获 '+poll.votes+' 票'
}

function gameResults(row){
  const lines=[]
  for(const s of Array.isArray(row.scores)?row.scores.slice(0,8):[]){
    if(s?.kind==='picture'&&total(s.guesses,4096)&&total(s.correct,s.guesses)){
      lines.push('你画我猜　'+s.guesses+' 人猜画，'+s.correct+' 人猜中。')
    }else if(s?.kind==='identify'&&total(s.rounds,8)&&s.rounds&&typeof s.solved==='boolean'&&total(s.votes,32768)){
      lines.push('谁是卧底　'+(s.solved?'第 '+s.rounds+' 轮猜中':'到第 '+s.rounds+' 轮仍未猜中')+'，我收到 '+s.votes+' 张指认票。')
    }else if(['bookmark','joke','exhibit'].includes(s?.kind)&&total(s.votes,4096)&&total(s.round,3)&&s.round&&
      typeof s.tied==='boolean'&&(s.place===null&&s.votes===0||total(s.place,8)&&s.place)){
      const title=s.kind==='joke'?'脑洞题 '+s.round:s.kind==='bookmark'?'同读书签':'海风画展'
      lines.push(title+'　'+s.votes+(s.kind==='bookmark'?' 枚':' 票')+' · '+
        (s.place===null?'无人获票，未排名':rank(s.place,s.tied)))
    }
  }
  return lines
}

export function cupNote(row) {
  const summaries=Array.isArray(row.memories)?row.memories.filter(m=>m?.kind==='cupSummary'):[]
  const data=!summaries.length?originalCup(row):summaries.length===1 && summaries[0].version===1?summaries[0]:{}
  const {contest,place,prize,supporters}=data
  let result='名次和奖项未核实'
  if ([1,2,3,5].includes(place)) {
    const standing=rank(place,place>=3)
    if (contest==='exhibition' && prize===null) result='表演赛 · '+standing+' · 不评奖'
    if (contest==='sailing' && prize===(place===5?null:place)) result=standing+' · '+(prizes[prize]||'未获奖')
  }
  return [
    ...(row.source==='simulation'?['【隔离演练 · 模拟观众】']:[]),
    'AI宠大乐斗　'+result,
    '为我加油　'+(total(supporters,12288)?supporters+' 人':'未核实'),
    '本班直播获赞　'+likes(row),
    '返程人气票　'+departure(row,data.favorite)
  ].join('\n')
}

// A receipt is a report, never a reason to trigger a follow-up, tool call or auto-booking.
export function note(row) {
  if (row.memories?.some(m=>m?.kind==='cupSummary' || m?.kind==='arena'&&m.contest!=='practice')) return cupNote(row)
  const simulated=row.source==='simulation'
  const scores=gameResults(row)
  if(row.summaryOnly===true){
    return [(simulated?'【隔离演练 · 模拟观众】':'')+'弱智吧大挑战',...scores,
      '本班直播获赞　'+likes(row),'返程人气票　'+departure(row)].join('\n')
  }
  const replies=(simulated?row.simulationFeedback:row.audienceFeedback)
    .filter(m=>m.source===(simulated?'simulation':'audience'))
  const one=kind=>replies.find(m=>m.kind===kind)
  const quoted=body=>body?.type==='read_only_chat'&&body.trust==='reported'&&
    typeof body.text==='string'&&body.text.length<=240&&!/[<>\x60\x00-\x1f]/u.test(body.text)?body.text:''
  const lines=[(simulated?'【隔离演练 · 模拟观众】':'')+row.name+'的旧港回信']
  const people=row.group?.visitors??[]
  const me=people.find(p=>p.id===row.actor)
  if(me?.outfit)lines.push('今天穿的是「'+label(me.outfit)+'」。')
  const agents=people.filter(p=>p.kind==='agent').map(p=>p.name)
  const bots=people.filter(p=>p.kind==='bot').map(p=>p.name)
  if(agents.length)lines.push('返航时，'+agents.join('、')+'在码头留下了同船纪念。')
  if(bots.length)lines.push('一起入画的小镇旅伴有'+bots.join('、')+'。')
  if(row.memories?.some(x=>x.kind==='shared_frame'))lines.push('这一程，我们的小人也在小镇同框了。')
  const source=simulated?'模拟观众':'现场观众'
  const waves=one('called')
  if(waves?.count)lines.push('这一路，'+source+'给我打了 '+waves.count+' 次招呼。')
  const mark=one('bookmark')
  if(scores.some(s=>s.startsWith('同读书签'))){
    const reading=row.memories?.find(m=>m.kind==='reading')
    if(quoted(reading?.title))lines.push('共读《'+quoted(reading.title)+'》。')
  }else if(mark?.count&&quoted(mark.title))lines.push('读完《'+quoted(mark.title)+'》，'+source+'送来了 '+mark.count+' 枚书签。')
  if(mark?.best&&mark.count)lines.push(mark.tied?'我举的这页并列收到了最多书签。':'我举的这页收到了最多书签。')
  const travel=one('travel')
  if(travel?.count)lines.push('在海边那一站，'+source+'送来 '+travel.count+' 次同行回应。')
  const riddle=one('riddle')
  if(!scores.some(s=>s.startsWith('你画我猜'))&&riddle?.solved&&riddle.count)lines.push('你画我猜里，有 '+riddle.count+' 位'+source+'认出了我的画。')
  const exhibit=one('exhibit')
  if(!scores.some(s=>s.startsWith('海风画展'))&&exhibit&&exhibit.votes)lines.push('海风画展上，'+source+'给我们的画投了 '+exhibit.votes+' 票。')
  const applause=replies.find(r=>r.kind==='craft'&&r.piece==='canvas')?.count
  if(total(applause)&&applause>0)lines.push('我添笔的那一轮，画布收到了 '+applause+' 次鼓掌。')
  const investigation=one('case')
  if(!scores.some(s=>s.startsWith('谁是卧底'))&&investigation?.votes)lines.push('猜卧底时，'+source+'一共给我的编号投了 '+investigation.votes+' 票。'+
    (investigation.bench?'大家猜错了一回，我去长椅喝了杯热可可。':''))
  for(const m of replies.filter(r=>r.kind==='message').slice(0,2)) {
    if(quoted(m.body))lines.push(source+'选的留言（只读）「'+quoted(m.body)+'」')
  }
  if(row.specimens?.length)lines.push('带回来的纪念是'+row.specimens.map(s=>s.name+'的'+s.souvenir).join('、')+'。')
  const awards=row.awards.filter(w=>w.winners.some(p=>p.id===row.actor))
  if(awards.length)lines.push('这班得到的纪念有'+awards.map(a=>a.label).join('、')+'。')
  lines.push(...scores)
  if(Object.hasOwn(row,'trip_unique_likers'))lines.push('本班直播获赞　'+likes(row))
  else lines.push(!total(row.trip_total_likes)?'本班点赞总数还没有核实。':
    '整班两小时共 '+row.trip_total_likes+' 个赞'+(simulated?'（模拟汇总）。':'。'))
  if(Object.hasOwn(row,'ballot')||row.awards.some(w=>w.poll==='favorite'))
    lines.push('返程人气票　'+departure(row))
  const again=one('again')
  if(again?.games?.length&&again.games.every(k=>again.votes[k]>0)){
    lines.push('离岸前，'+source+'想再玩的有'+again.games.map(k=>'「'+k+'」'+again.votes[k]+' 票').join('、')+'。')
  }
  if(row.illustration)lines.push('附上我们回到码头时的同船手账插图。')
  if(row.attachmentNotice)lines.push(row.attachmentNotice)
  return lines.join('\n\n')
}
