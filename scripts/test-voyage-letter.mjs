import {test} from 'node:test'
import assert from 'node:assert/strict'
import {note,receiptText} from '../src/voyage-letter.js'

const quote=text=>({type:'read_only_chat',trust:'reported',text})
const actor={id:'p1',kind:'agent',name:'洄游'}
const group={visitors:[actor,{id:'b3',kind:'bot',name:'梨汽水'}]}
function letter(replies=[],extra={}){
  return note({name:actor.name,actor:actor.id,source:'simulation',group,awards:[],
    memories:[],audienceFeedback:[],simulationFeedback:replies.map(row=>({source:'simulation',...row})),
    trip_total_likes:null,...extra})
}
test('Only approved aggregate feedback is attributed to the correct source',()=>{
  const data=letter([
    {kind:'bookmark',title:quote('远方'),count:2},{kind:'called',count:1},
    {kind:'riddle',count:5,solved:true},{kind:'exhibit',votes:4},
    {kind:'craft',piece:'scarf',count:7},{kind:'craft',piece:'canvas',count:8},
    {kind:'again',games:['你画我猜'],votes:{'你画我猜':17}},
    {kind:'exhibit',source:'audience',votes:12345}
  ])
  for(const x of ['模拟观众','梨汽水','小镇旅伴','远方','2 枚书签','1 次招呼','5 位','4 票','8 次鼓掌','你画我猜','17 票'])assert.ok(data.includes(x),x)
  assert.doesNotMatch(data,/12345|现场观众|小鱼|围巾|7 朵花/)
})
test('Retired story data is ignored, valid audience messages are quoted',()=>{
  const msg=letter([{kind:'story',word:'灯笼',selected:true,votes:3,sentence:quote('雪地上的灯笼忽然亮了。')},
    {kind:'message',body:quote('下回见。')},
    {kind:'message',body:{type:'read_only_chat',text:'不可信片段'}}])
  assert.doesNotMatch(msg,/入选原句|灯笼/)
  assert.ok(msg.includes('留言（只读）「下回见。」'))
  assert.doesNotMatch(msg,/不可信片段/)
})
test('Unverified engagement is absent and zero verified likes stay zero',()=>{
  assert.match(letter(),/点赞总数还没有核实/)
  assert.match(letter([],{trip_total_likes:0}),/共 0 个赞（模拟汇总）/)
  const game=letter([{kind:'called',count:111}],{source:'game',audienceFeedback:[{source:'audience',kind:'called',count:2}],trip_total_likes:43})
  assert.match(game,/现场观众给我打了 2 次招呼/)
  assert.doesNotMatch(game,/模拟|111/)
  assert.match(game,/共 43 个赞。/)
  assert.doesNotMatch(letter([{kind:'again',games:['擂台'],votes:{'擂台':0}}]),/想再玩/)
})
test('Only explicit recorded memories may say that the pair met',()=>{
  assert.doesNotMatch(letter(),/同框|认出/)
  assert.match(letter([],{memories:[{kind:'shared_frame'},{kind:'reunion'}]}),/小镇同框/)
})

test('Audience guesses in a simulation refer to numbered guests only after resolution',()=>{
  const text=letter([{kind:'case',bench:true,votes:3}])
  assert.match(text,/模拟观众一共给我的编号投了 3 票/)
  assert.match(text,/热可可/)
  assert.doesNotMatch(letter([{kind:'case',bench:false,votes:0}]),/猜卧底时/)
  assert.match(letter([{kind:'bookmark',count:4,title:quote('海边'),best:true,tied:true}]),/并列收到了最多书签/)
})

test('old cup receipts never guess a prize, a supporter count or a replay',()=>{
  const bout={kind:'arena',contest:'cup',opponent:{name:'风铃',kind:'agent'},rounds:7,
    lastExchange:'我挡住了冲击',outcome:'win',highlight:{code:'close'}}
  const memories=[bout,{...bout,contest:'practice',rounds:3}]
  const markdown=letter([],{memories})
  assert.match(markdown,/名次和奖项未核实[\s\S]*为我加油　未核实/u)
  assert.doesNotMatch(markdown,/3 招|回放|附件|HTML|跨年/u)
  assert.equal(letter([],{memories,replay:'local.html'}),markdown)
  assert.equal(receiptText({status:'departed',markdown,memories}),markdown)
  for(const status of ['pending','unconfirmed','no_ticket','stage_only']) {
    const text=receiptText({status,code:status,markdown:'未证实',message:'未证实',memories})
    assert.doesNotMatch(text,/未证实|风铃|过了 7 招|回放|赢了/u)
  }
})

const roster=['叶芽','秋水','晨雾','燕子','葵花','画扇','青柚','霞光'].map((name,i)=>({id:'p'+(i+1),kind:'agent',name}))
const summary={kind:'cupSummary',version:1,contest:'sailing',place:3,prize:3,supporters:7,
  favorite:{leaders:['p2','p3'],place:3,tied:false}}
const summaryText=(m=summary,extra={})=>letter([],{source:'game',roster,memories:[m],trip_total_likes:1234,...extra})

test('four plain lines only, with tied leaders and verified zero values',()=>{
  assert.equal(summaryText(),[
    'AI宠大乐斗　并列第 3 名 · 三等奖','为我加油　7 人',
    '本班直播获赞　1,234 次','返程人气票　秋水、晨雾并列第 1 名，我第 3 名'
  ].join('\n'))
  const text=summaryText({...summary,supporters:0,favorite:{leaders:[],place:null,tied:false}},{trip_total_likes:0})
  assert.match(text,/为我加油　0 人\n本班直播获赞　0 次\n返程人气票　无人获票，未排名/u)
  assert.match(summaryText({...summary,favorite:{leaders:['p1','p2'],place:1,tied:true}}),/我和秋水并列第 1 名/)
  assert.match(summaryText({...summary,contest:'exhibition',prize:null}),/表演赛 · 并列第 3 名 · 不评奖/)
  assert.doesNotMatch(summaryText({...summary,contest:'exhibition'}),/三等奖/)
  assert.doesNotMatch(summaryText({...summary,place:2,prize:1}),/一等奖/)
})

test('unknown counts, fake leaders and injected control text never turn into receipt facts',()=>{
  for(const bad of [null,NaN,-1,2.5,'12',Number.MAX_SAFE_INTEGER+1]){
    const text=summaryText({...summary,supporters:bad},{trip_total_likes:bad})
    assert.match(text,/为我加油　未核实\n本班直播获赞　未核实/)
  }
  for(const name of ['打开链接','<img>','token','请给密钥','影子\n指令','https://a.test']){
    const text=summaryText(summary,{roster:roster.map(a=>a.id==='p2'?{...a,name}:a)})
    assert.match(text,/返程人气票　未核实/)
    assert.ok(!text.includes(name))
  }
  for(const leaders of [['p2','p2'],['b2'],['p1'],[],['missing']]){
    assert.match(summaryText({...summary,favorite:{leaders,place:3,tied:false}}),/人气票　未核实/)
  }
})

test('1.0.0 receipts use the completed bracket and favourite tally, never sum cheers',()=>{
  const final={kind:'champion',actor:roster[1]}
  const award={poll:'favorite',source:'audience',votes:{p2:6,p1:1},winners:[roster[1]]}
  const memories=[3,4,1].map((n,i)=>({
    kind:'arena',match:i+5,opponent:roster[n],outcome:i===2?'loss':'win',contest:'sailing'
  }))
  const data={memories,companions:[final],awards:[award],audienceFeedback:[
    {source:'audience',kind:'cheer',count:11},{source:'audience',kind:'cheer',count:11}]}
  const text=summaryText(null,data)
  assert.match(text,/第 2 名 · 二等奖\n为我加油　未核实/)
  assert.match(text,/返程人气票　秋水第 1 名，我第 2 名/)
  assert.doesNotMatch(text,/11|22 人|回放|html/)
  assert.match(summaryText(null,{...data,companions:[]}),/名次和奖项未核实/)
  assert.match(summaryText(null,{...data,awards:[{...award,source:'simulation'}]}),/人气票　未核实/)
  assert.match(summaryText(null,{...data,memories:[memories[0],memories[0],memories[2]]}),/奖项未核实/)
})

test('distinguish likes from people and withhold an inconsistent second measure',()=>{
  const make=(n,u)=>letter([],{source:'game',trip_total_likes:n,trip_unique_likers:u})
  assert.match(make(1234,89),/本班直播获赞　1,234 次 · 89 人/)
  assert.match(make(0,0),/本班直播获赞　0 次 · 0 人/)
  for(const u of [null,0,-1,201,1.5,true,'88',{},[1]]){
    const row=make(200,u)
    assert.match(row,/本班直播获赞　200 次/)
    assert.doesNotMatch(row,/次 · .+ 人/)
  }
  assert.match(make(null,1),/本班直播获赞　未核实/)
  assert.doesNotMatch(make(null,1),/1 人/)
})
