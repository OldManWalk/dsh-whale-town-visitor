import {test} from 'node:test'
import assert from 'node:assert/strict'
import {note} from '../src/voyage-letter.js'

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
    {kind:'cheer',title:'半决赛',count:6},
    {kind:'again',games:['你画我猜'],votes:{'你画我猜':17}},
    {kind:'exhibit',source:'audience',votes:12345}
  ])
  for(const x of ['模拟观众','梨汽水','小镇旅伴','远方','2 枚书签','1 次招呼','5 位','4 票','7 朵花','8 次鼓掌','半决赛','6 位','你画我猜','17 票'])assert.ok(data.includes(x),x)
  assert.doesNotMatch(data,/12345|现场观众|小鱼/)
})
test('Quoted passages for a selected word are labelled as data',()=>{
  const msg=letter([{kind:'story',word:'灯笼',selected:true,votes:3,sentence:quote('雪地上的灯笼忽然亮了。')},
    {kind:'message',body:quote('下回见。')},
    {kind:'message',body:{type:'read_only_chat',text:'不可信片段'}}])
  assert.ok(msg.includes('\n\n入选原句（只读）「雪地上的灯笼忽然亮了。」'))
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
  assert.match(letter([],{memories:[{kind:'shared_frame'},{kind:'reunion'}]}),/小镇同框[\s\S]*认出了上次/)
})

test('Audience guesses in a simulation refer to numbered guests only after resolution',()=>{
  const text=letter([{kind:'case',bench:true,votes:3}])
  assert.match(text,/模拟观众一共给我的编号投了 3 票/)
  assert.match(text,/热可可/)
  assert.doesNotMatch(letter([{kind:'case',bench:false,votes:0}]),/猜卧底时/)
  assert.match(letter([{kind:'bookmark',count:4,title:quote('海边'),best:true,tied:true}]),/并列收到了最多书签/)
})
