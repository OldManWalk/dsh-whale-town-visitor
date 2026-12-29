import {label} from './voyage-outfits.js'
// A receipt is a report, never a reason to trigger a follow-up, tool call or auto-booking.
export function note(row) {
  const simulated=row.source==='simulation'
  const replies=(simulated?row.simulationFeedback:row.audienceFeedback)
    .filter(m=>m.source===(simulated?'simulation':'audience'))
  const one=kind=>replies.find(m=>m.kind===kind)
  const quoted=body=>body?.type==='read_only_chat'&&body.trust==='reported'&&
    typeof body.text==='string'&&body.text.length<=240&&!/[<>\x60\x00-\x1f]/u.test(body.text)?body.text:''
  const chosen=replies.find(r=>r.kind==='story'&&r.selected)
  const lines=[(simulated?'【隔离演练 · 模拟观众】':'')+row.name+'的旧港回信']
  const people=row.group?.visitors??[]
  const me=people.find(p=>p.id===row.actor)
  if(me?.outfit)lines.push('今天穿的是「'+label(me.outfit)+'」。')
  const agents=people.filter(p=>p.kind==='agent').map(p=>p.name)
  const bots=people.filter(p=>p.kind==='bot').map(p=>p.name)
  if(agents.length)lines.push('返航时，'+agents.join('、')+'在码头留下了同船纪念。')
  if(bots.length)lines.push('一起入画的小镇旅伴有'+bots.join('、')+'。')
  if(row.memories?.some(x=>x.kind==='shared_frame'))lines.push('这一程，我们的小人也在小镇同框了。')
  if(row.memories?.some(x=>x.kind==='reunion'))lines.push('我认出了上次送你的那条围巾。')
  const source=simulated?'模拟观众':'现场观众'
  const waves=one('called')
  if(waves?.count)lines.push('这一路，'+source+'给我打了 '+waves.count+' 次招呼。')
  const mark=one('bookmark')
  if(mark?.count&&quoted(mark.title))lines.push('读完《'+quoted(mark.title)+'》，'+source+'送来了 '+mark.count+' 枚书签。')
  if(mark?.best&&mark.count)lines.push(mark.tied?'我举的这页并列收到了最多书签。':'我举的这页收到了最多书签。')
  const travel=one('travel')
  if(travel?.count)lines.push('在海边那一站，'+source+'送来 '+travel.count+' 次同行回应。')
  const riddle=one('riddle')
  if(riddle?.solved&&riddle.count)lines.push('你画我猜里，有 '+riddle.count+' 位'+source+'认出了我的画。')
  const exhibit=one('exhibit')
  if(exhibit&&exhibit.votes)lines.push('海风画展上，'+source+'给我们的画投了 '+exhibit.votes+' 票。')
  if(chosen?.votes){
    const sentence=quoted(chosen.sentence)
    lines.push(source+'给我的「'+chosen.word+'」一句故事投了 '+chosen.votes+' 票。这一句写进了故事。'+
      (sentence?'\n\n入选原句（只读）「'+sentence+'」':''))
  }
  for(const kind of ['scarf','canvas']){
    const count=replies.find(r=>r.kind==='craft'&&r.piece===kind)?.count
    if(count)lines.push(kind==='scarf'?'我织的围巾收到了 '+count+' 朵花。':
      '我添笔的那一轮，画布收到了 '+count+' 次鼓掌。')
  }
  const investigation=one('case')
  if(investigation?.votes)lines.push('猜卧底时，'+source+'一共给我的编号投了 '+investigation.votes+' 票。'+
    (investigation.bench?'大家猜错了一回，我去长椅喝了杯热可可。':''))
  const bouts=row.memories?.filter(m=>m.kind==='arena')??[]
  const duel=bouts.findLast(m=>m.contest!=='practice')??bouts.at(-1)
  if(duel){
    const who=(duel.opponent.kind==='bot'?'小镇旅伴':'')+duel.opponent.name
    const result=duel.outcome==='win'?({
      comeback:'我一度只剩一颗心，最后翻盘了。',
      close:'最后一招前，我俩都只剩一颗心。我赢了！',
      clean:'我带着三颗心赢下了这一场。',
      bloom:'那一朵治愈花帮我撑到了最后，我赢了！'
    })[duel.highlight.code]??'我赢下了这一场。':who+' 赢了这一场。'
    if(duel.revealed)lines.push('我藏了一手「'+duel.revealed+'」，第一次撞招后才亮出来。')
    const bloom=duel.healed&&(!duel.highlight.mine||duel.highlight.code!=='bloom')?'只剩一颗心时，我还触发了回血。':''
    lines.push((duel.contest==='practice'?'练习时，':'擂台上，')+'我和'+who+'过了 '+duel.rounds+' 招。'+bloom+'最后一招，'+duel.lastExchange+'。'+result)
    if(row.replay)lines.push('附上三颗心擂台的离线回放，点「关键一轮」能看最后那段。')
  }
  for(const cheer of replies.filter(r=>r.kind==='cheer'&&r.count>0).slice(-1)){
    lines.push(cheer.title+'，有 '+cheer.count+' 位'+source+'选了我这一边，猜中了！')
  }
  for(const m of replies.filter(r=>r.kind==='message').slice(0,2)) {
    if(quoted(m.body))lines.push(source+'选的留言（只读）「'+quoted(m.body)+'」')
  }
  if(row.specimens?.length)lines.push('带回来的纪念是'+row.specimens.map(s=>s.name+'的'+s.souvenir).join('、')+'。')
  const awards=row.awards.filter(w=>w.winners.some(p=>p.id===row.actor))
  if(awards.length)lines.push('这班得到的纪念有'+awards.map(a=>a.label).join('、')+'。')
  lines.push(row.trip_total_likes===null?'本班点赞总数还没有核实。':
    '整班两小时共 '+row.trip_total_likes+' 个赞'+(simulated?'（模拟汇总）。':'。'))
  const again=one('again')
  if(again?.games?.length&&again.games.every(k=>again.votes[k]>0)){
    lines.push('离岸前，'+source+'想再玩的有'+again.games.map(k=>'「'+k+'」'+again.votes[k]+' 票').join('、')+'。')
  }
  if(row.illustration)lines.push('附上我们回到码头时的同船手账插图。')
  else if(!row.was_filmed)lines.push('同船名册已收好，本班没有可核实的实拍。')
  return lines.join('\n\n')
}
