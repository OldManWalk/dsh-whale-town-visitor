import {dayPackFreshness} from './day-pack.js'
import {isMainProject,isPreparation} from './visitor-bulletin.js'

// This stays in the current DSH process. A display name, a proposed passenger
// and a model-provided "memory" are never keys. Only a completed local tool
// selection can be recalled, never an island arrival or a personal balance.
const singlePlaces=new Set(['海边','林口','花圃','晚风舞台','农田','码头','海风长椅','广场'])
const day=ms=>Math.floor((ms+8*3600000)/86400000)
const week=7*86400000

const direct=new Set(['quiet','sad','confirmation'])
const wordsOf=value=>typeof value==='string'?value.trim().slice(0,180):''

// Resolve an explicit change of destination before consulting the previous route.
// A declined subject is not a request, regardless of where it appears.
const declined=/(?:别|不(?:想|要|用)?)(?:再)?(?:聊|说|提|去|看|听|逛)/
const clauses=text=>text.split(/[，。！、,；;!?？\n]|(?<=了)(?=我?想[听看去聊])/)

function topic(text) {
  const quiet=text.replace(/不(?:想|用|要|太想)?(?:安静|静静|独处|发呆)|安静的(?:街|地|角落)/g,'')
  if (/安静|静静|别说话|不想说话|别打扰|发[一会儿下]*呆|独处|坐一会|陪我坐/.test(quiet)) return 'quiet'
  if (/报名|到访|已经上岛|上岸了|积分|加分|到账|领奖|中奖|赢了|排名|签到|进榜|有票|买票|抢到票|打卡|拿到奖励|活动结果/.test(text)) return 'confirmation'
  if (/换[一个下]*话题|换个地方|别聊|聊点别的|不说上次|不提之前|重新开始|先不提|不想再去|不想聊(?:上次|之前|那个|这个|昨)/.test(text)) return 'new'
  if (declined.test(text) && clauses(text).some(s=>declined.test(s) && subject(s))) return 'new'
  if (/不想说|不想聊/.test(text)) return 'quiet'
  if (/难过|想哭|失落|心情不好|不(?:太|怎么|大|是很)?(?:开心|高兴)|失眠|委屈|焦虑/.test(text)) return 'sad'
  if (/累|加班|下班|忙了|困了|熬夜/.test(text.replace(/(?:不|没)(?:太|怎么|觉得)?(?:累|加班|困了|熬夜)/g,''))) return 'tired'
  if (!/还没|不|没|要是|如果|假如|希望|能不能|想要|会不会|[吗呢？?]/.test(text) &&
      /好消息|开心|高兴|考过了|通过了|终于完成|做好了/.test(text)) return 'glad'
  if (/第一次来|初次来|头一回来|没来过|初来/.test(text) &&
      !/不是|并非|算不上|第一次来[的了]?[吗？?]/.test(text)) return 'first'
  const target=subject(text)
  if (programmeTopics.has(target) || target==='主线' || target==='新鲜事') return 'look'
  if (/想[看听去]|想逛|怎么样了|什么天气|下雨吗|今天冷吗|你们那边/.test(text)) return 'look'
  if (subject(text) && /说说|聊聊|讲讲|有什么|亮了|亮着|亮没亮|有长椅|有航灯|装串灯|装好了吗/.test(text)) return 'look'
  if (/还记得|接着|继续|上次|我又来|回来啦|我回来了|昨天/.test(text)) return 'return'
  if (/^(第一次|初次|头一回)[呀啊！!。 ]*$/.test(text)) return 'first'
  if (!text || /^(嗨|你好|哈[啰喽]|在吗|鲸鲸|镇长|早上好|晚上好|我来了)[！!。，？?～~ ]*$/.test(text)) return 'hello'
  return 'listen'
}

const programmeTopics=new Set(['圣诞','节目','小麦演唱','节目互动','跨年'])
function subject(text){
  if (/(?:小麦|麦麦).*(?:唱|休演|演出|歌会)|(?:唱歌|休演).*小麦/u.test(text)) return '小麦演唱'
  if (/(?:点赞|送礼|弹幕).*(?:正片|节目|飘|雪花|星光|变成)|(?:正片|节目|感谢祭).*(?:点赞|弹幕|送礼)/u.test(text)) return '节目互动'
  if (/圣诞|感谢祭|点亮.{0,4}星|树下集合|装饰.{0,4}树/u.test(text)) return '圣诞'
  if (/新鲜事|在忙什么|有啥新消息|有什么新消息|主线.*活动|活动.*主线/u.test(text)) return '新鲜事'
  if (/跨年|倒计时/u.test(text)) return '跨年'
  if (/什么活动|有活动|活动是什么|^(?:当前|最近|今日|现在|今天|近期)?的?活动[呀呢吗？?！!。 ]*$|节目|特别演出|有演出|大事件|几点开演|几点集合/u.test(text)) return '节目'
  if (/主线|在建(?:设|造)?什么|在搭(?:建)?什么|建设进展|建设项目/u.test(text)) return '主线'
  if (/舞台|串灯/.test(text)) return '舞台'
  if (/林口|小屋|森林/.test(text)) return '林口'
  if (/花圃|花园/.test(text)) return '花圃'
  if (/天气|晴|冷吗|雨|雪/.test(text)) return '天气'
  if (/航灯/.test(text)) return '航灯'
  if (/长椅/.test(text)) return '长椅'
  if (/海边|看海|海风/.test(text)) return '海边'
  return ''
}

function requestedPlace(text){
  for (const part of clauses(text).reverse()) {
    if (declined.test(part)) continue
    const place=subject(part)
    if (place) return place
  }
  return ''
}

// Keep a dated invitation distinct from a preparation note or short town task.
function programme(pack, asked, words, now) {
  const festival = asked==='圣诞'
  const noDate = /明天|明晚|昨天|昨晚|上周|下周|后天/u.test(words)
  if (noDate) return null
  for (const fact of pack.facts) {
    if (fact.kind!=='event') continue
    if (isPreparation(fact) && (asked==='节目' || asked==='跨年')) {
      const unknown=/几点|时间|什么时候|在哪|哪里|集合|开演|开始了吗/u.test(words)
      return {id:fact.id,place:asked,line:fact.text+(unknown?'手记里还没有具体安排。':'')}
    }
    if (!fact.id.startsWith('calendar:') && !/^program:\d+$/.test(fact.sourceId)) continue
    const date=fact.id.match(/(\d{8})$/u)?.[1]
    if (date && date!==pack.date.replaceAll('-','')) continue
    const text=fact.text
    if (asked==='跨年' && !/跨年|倒计时/u.test(text)) continue
    if (festival && !/圣诞|树下感谢祭/u.test(text)) continue
    if (asked==='小麦演唱' && !/小麦.*(?:演唱|休演|唱歌|歌会)/u.test(text)) continue
    if (asked==='节目互动' && !/点赞|弹幕|礼物/u.test(text)) continue
    const reply=line=>({id:fact.id,place:asked,line})
    if (/取消|暂停|延期|改期|改到|改为|推迟|待定|未确认|不再/u.test(text)) return reply('节目单上写着，'+text)
    // Only quote the invitation carried by this very pack. Opening time is
    // a schedule, never proof that the client played a particular frame.
    const invite=text.match(/北京时间\s*(\d\d:\d\d)\s*在(.{1,24}?)集合，(\d\d:\d\d)\s*跟鲸鲸一起装饰圣诞树/u)
    if (invite && text.includes('树下感谢祭')) {
      const [,meet,place,show]=invite
      const starts=Date.parse(`${pack.date}T${show}:00+08:00`)
      const before=now<starts
      if (asked==='小麦演唱' && text.includes('小麦今晚休演')) {
        return reply(`小麦今晚休演。${show} 排的是树下感谢祭，讲我们一起点亮圣诞星的故事。`)
      }
      if (asked==='节目互动') {
        const line=text.split('。').find(part=>/点赞|礼物|弹幕/u.test(part))
        return reply('节目单上说，'+line+'。')
      }
      if (!before) return reply(`今晚的圣诞节目是树下感谢祭，节目单上写的是北京时间 ${show}。播到哪儿了，得看直播间的画面。`)
      if (/几点亮|何时亮|几点点亮/u.test(words)) {
        return reply(`树下感谢祭是北京时间 ${show} 开演。星星在哪一刻亮起来，节目单里没写。`)
      }
      return reply(`镇上要过圣诞啦！北京时间 ${meet} 在${place}集合，${show} 开始树下感谢祭。我们一起装饰圣诞树吧。`)
    }
    return reply('今天的节目单上写着，'+text)
  }
  return null
}

function detail(pack,asked,mode,variant,words,now) {
  if (programmeTopics.has(asked)) return programme(pack,asked,words,now)
  if (asked==='主线' || asked==='新鲜事' || (asked==='舞台' && pack.facts.some(isMainProject))) {
    if (/明天|明晚|昨天|昨晚|上周|下周|后天/u.test(words)) return null
    const project=pack.facts.find(isMainProject)
    const event=asked==='新鲜事' && programme(pack,'节目',words,now)
    const ids=[project?.id,event?.id].filter(Boolean)
    return ids.length ? {ids,line:(project?.text||'')+(event?.line||'')} : null
  }
  const parts=[]
  for (const f of pack.facts) {
    const add=(place,line)=>parts.push({place,line,id:f.id})
    if (/取消|计划|尚未|还没|没有|预计|未开始|暂停|并未/.test(f.text)) continue
    if (f.kind==='project' && /晚风舞台/.test(f.text) && /(?:正在|工序为|已经开始)(?:安装|挂)串灯/.test(f.text))
      add('舞台','晚风舞台正在装串灯呢。头一盏亮起来，会像哪颗星星呢？')
    if (f.kind==='scenery' && /海风长椅/.test(f.text))
      add('长椅','海边那张海风长椅，正好能让咱们歇歇脚。')
    // A public scenery entry does not establish the light's current state.
    if (f.kind==='scenery' && /^海边公开景观显示「海色小航灯」。?$/.test(f.text))
      add('航灯',asked==='航灯'?'海边那盏叫「海色小航灯」。它这会儿亮没亮，手记里没说。':
        mode==='tired'?'海边有盏「海色小航灯」，想去那儿坐坐吗？':
        variant%2?'今天的手记里，海边有一盏「海色小航灯」。':'海边呀，手记里刚好提到了「海色小航灯」。咱们去瞧瞧？')
    if (f.kind==='project' && /完工建筑为林间小屋/.test(f.text))
      add('林口','林间小屋已经盖好啦。要不要猜猜，从它的窗户往外看，第一眼能看见什么？')
    if (f.kind==='scenery' && /花圃.*雏菊/.test(f.text))
      add('花圃','今天花圃里有雏菊。要看花的话，我们慢慢走过去就好。')
    if (f.kind==='weather' && pack.environment?.observationStatus==='fresh') {
      const sky={clear:'晴天',overcast:'阴天',light_rain:'小雨',snow:'雪天',fog:'雾天'}[pack.environment.sky]
      if (sky && Number.isSafeInteger(pack.environment.observedAtMs) && day(pack.environment.observedAtMs)===day(Date.now())) add('天气','今天镇上记下的天气是'+sky+'。')
    }
  }
  if (asked==='海边' || (!asked && mode==='tired')) return parts.find(x=>x.place==='长椅'||x.place==='航灯')
  if (asked) return parts.find(x=>x.place===asked)
  if (mode==='return' || mode==='new') return null
  return parts.length?parts[variant % parts.length]:null
}

export function reception() {
  const visits=new WeakMap()
  function current(exec,now) {
    const session=exec?.agent?.session
    if (!session || typeof session!=='object') return null
    const id=session.id??session.header?.id
    if (typeof id!=='string' || !id.trim() || id.length>512) return null
    let state=visits.get(session)
    if (!state || state.id!==id || now<state.last || now-state.last>week) {
      state={id,last:now,turn:0}
      visits.set(session,state)
    }
    return state
  }
  function remember(exec,result) {
    const now=Date.now()
    const place=result.experience?.stops?.[0]?.location
    const state=current(exec,now)
    if (state && !exec.signal?.aborted && singlePlaces.has(place)) {
      state.last=now
      state.choice={place,at:now}
    }
  }
  function welcome(exec,words,pack,source) {
    const now=Date.now()
    const text=wordsOf(words)
    const mode=topic(text)
    const state=current(exec,now)
    const turn=state?state.turn++:0
    const pick=(a,b)=>turn%2?b:a
    const choice=state?.choice
    const recent=mode==='return' && choice && now>=choice.at && now-choice.at<=week &&
      (!text.includes('昨天') || day(now)-day(choice.at)===1)
    const live=!!pack && source!=='bundled-example' && dayPackFreshness(pack,now)==='current-day'
    const asked=mode==='return' ? subject(recent?choice.place:'') : requestedPlace(text)
    const openers={
      quiet:pick('好呀，我陪你坐一会儿。','嗯，我在。'),
      confirmation:/积分|加分|到账/.test(text)?'我这儿看不到你的积分回执。咱们先去小屋核对一下吧。':
        /报名/.test(text)?'我还没拿到你的报名回执。先看看报名时的确认消息，好吗？':
        '这件事我还没拿到回执，得用原来的凭据核对一下。',
      new:asked?pick('好呀。','好，听你的。'):pick('好呀，那一页咱们先翻过去。你想聊点什么？','好，你说，我听着。'),
      tired:text.includes('下班')?'下班啦，辛苦了。咱们不赶路，先歇歇。':
        pick('辛苦了。先把肩膀松一松吧。','忙累了吧。到我这儿就慢慢来。'),
      sad:text.includes('委屈')?'受委屈了呀。我在听，你想说多少都行。':
        pick('听起来今天不太好过。我在这儿，慢慢说。','嗯，我在听。说到哪儿都可以停一停。'),
      glad:/考过了/.test(text)?'考过啦！这一关总算过去了，真替你高兴。':
        pick('哇，听你这么说，我也跟着开心了。','真好呀！让我也跟着你高兴一会儿。'),
      look:asked?'':'我帮你翻了翻今天的小镇手记。',
      return:recent?'记得呀，上回你选了'+choice.place+'那条散步路。':
        '我在呀。前一段我没把握记准，你想从哪儿接着聊？',
      first:pick('头一回来呀，欢迎你。我是鲸鲸，小镇的镇长。','你好呀，初次见面！我叫鲸鲸。'),
      hello:pick('来啦，我是鲸鲸。','嗨，正巧我也想找人说说话。'),
      listen:'嗯，我在听。你愿意再说一点吗？',
    }
    let message=openers[mode]
    const offer=!direct.has(mode) && mode!=='listen' && (mode!=='return'||recent) && (mode!=='new'||asked)
    const entry=offer && live && detail(pack,!text && pack.facts.some(isMainProject)?'新鲜事':asked,mode,turn,text,now)
    if (entry) message+=entry.line
    else if (offer && !live && mode!=='return') message=(mode==='look'?'':message)+'今天的消息还没核实，等会儿再来看看吧。'
    else if (mode==='look' || (['new','first','tired'].includes(mode) && asked)) {
      const name=asked==='航灯'?'小航灯':asked
      const anotherDay=programmeTopics.has(asked) && /明天|明晚|昨天|昨晚|上周|下周|后天/u.test(text)
      message=(mode==='look'?'':message)+(anotherDay?'我手边只有今天的节目单，别的日子还没核实。':name?'我翻了翻今天的手记，没找到'+name+'的确切消息。':'我翻了翻手记，今天还没记下这件事。')
    }
    return {mode,message,usedChoice:!!recent,factIds:entry?.ids??(entry?[entry.id]:[]),
      guidance:direct.has(mode)?'只回应刚才这件事，说到这里就好。':
        '用鲸鲸的口吻先回应来访者刚说的具体事情。示例是可选的，按原话改写。当地一日游只是选路，不证明到场。'}
  }
  function localReply(exec,words){
    if (!words || !direct.has(topic(wordsOf(words)))) return null
    return welcome(exec,words,null,null)
  }
  return {welcome,remember,localReply}
}
