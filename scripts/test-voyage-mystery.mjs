import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blindResponse,checkSheet} from '../src/voyage-mystery.js'
import {caseQuestions,programs} from '../src/voyage-programs.js'

const answers=['我在巷尾见过。','我会找个空地方。','我把它放到桌上。']
const request=()=>({
  brief:{case:{word:'雨伞',hint:'每题一句',rounds:8,questions:[...caseQuestions]}},
  examples:{case:[...answers]},
})
const full=()=>({name:'晨露',materials:{case:caseQuestions.map((_,i)=>({text:'我想起了第'+(i+1)+'件事。',move:'peek'})),tea:{greeting:'一起看海吧。'}}})

test('Blind question stays private with no role in a new or recovered ticket',()=>{
  assert.equal(blindResponse(request(),'book'),true)
  assert.equal(blindResponse(request(),'prepare'),true)
  for(const prop of ['role','seat','different','odd','otherWord','team','isSpy','common','tricksters']){
    const row=request()
    row.brief.case[prop]='unexpected'
    assert.equal(blindResponse(row,'book'),false)
    assert.equal(blindResponse({...request(),leak:{[prop]:true}},'prepare'),false)
  }
  const spoiled=request()
  spoiled.examples.case[0]='我是一把雨伞。'
  assert.equal(blindResponse(spoiled,'book'),false)
  const alternate=request()
  alternate.brief.case.questions[6]='泄题'
  assert.equal(blindResponse(alternate,'prepare'),false)
})

test('All eight round answers and backup are reviewable before submission',()=>{
  const packet={proposed:full(),fallback:full()}
  assert.equal(blindResponse(packet,'preview'),true)
  const copy=structuredClone(packet)
  const text=checkSheet(packet.proposed)
  for(const q of caseQuestions)assert.ok(text.includes(q))
  assert.ok(text.includes('一起看海吧。'))
  assert.equal(packet.proposed.materials.case.every(r=>text.includes(r.text)),true)
  assert.deepEqual(packet,copy)
  assert.equal(checkSheet({hello:true}),'{"hello":true}')
  packet.fallback.materials.case.pop()
  assert.equal(blindResponse(packet,'preview'),false)
  copy.proposed.materials.case[0].move='not-a-gesture'
  assert.equal(blindResponse(copy,'preview'),false)
  assert.equal(blindResponse({review:'pending'},'submit'),true)
  assert.equal(blindResponse({review:'pending',roles:[]},'submit'),false)
})

test('Client uses ten existing task turns and the same whole boat for every ticket',()=>{
  assert.deepEqual(programs.mystery[1],['case','plan','tea'])
  for(const [, ,agenda] of Object.values(programs))assert.equal(agenda.length,10)
  assert.equal(programs.atelier[2].filter(s=>s.startsWith('你画我猜')).length,8)
  assert.equal(programs.mystery[2].filter(s=>s.startsWith('谁是卧底')).length,8)
  assert.deepEqual(programs.sight[2],['同读一本书',...Array(9).fill('镇民小任务')])
  assert.deepEqual(programs.cup[2].flatMap((s,i)=>s==='镇民小任务'?[i+1]:[]),[1,6,9])
  assert.equal(programs.cup[2].filter(s=>s.includes('赛')).length,7)
})
