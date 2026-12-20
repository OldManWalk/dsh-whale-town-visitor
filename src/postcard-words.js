import {createHash} from 'node:crypto'
import {canonicalLocation} from './scenic-context.js'

// Fallback lines belong to one small detail, never the whole day pack.
const notes = new Map([
  ['花圃',['等第一朵花开了，我来叫你。','路过花圃，脚步就小了。','下次来，看看哪一朵先开。']],
  ['海边',['听，浪花又跑回来啦。','海风翻了两页，都是你。','今天的海很慢，够我想你一会儿。']],
  ['沙滩',['浪花来替我擦掉了脚印。','口袋里，藏着一小片海。']],
  ['晚风舞台',['风先来试了试麦。','最靠边的座位，留给你。']],
  ['广场',['拐过这个弯，想和你碰个面。','我们在老地方等一会儿吧。']],
  ['林口',['树梢捎来一声，好久不见。','听了一路的树叶悄悄话。','树影慢慢地，跟我走了一小段。']],
  ['田地',['地里睡着下一顿好饭。','沿着田埂，我把脚步放轻了。']],
  ['钓鱼台',['我在等鱼，也在等一阵风。','水纹画的圆，刚好套住了我。']],
  ['图书馆',['想把这一页，念给你听。','我把这段午后夹进了书里。']],
  ['工地小路',['小路又往前长了一截。','一块木头，慢慢有了家的模样。']],
])
const sceneLines = new Map([
  ['postcard-winter-cg-garden-winter-drizzle','雨停一下，我就多看一朵花。'],
  ['postcard-winter-cg-garden-snow-borders','雪给花圃镶了一圈白边。'],
  ['postcard-winter-cg-garden-thaw-sunset','最后一点橘子色，给你留着。'],
  ['postcard-winter-cg-forest-hoarfrost','风一过，树梢撒了把碎糖。'],
  ['postcard-winter-cg-swing-winter-sun','秋千荡高一点，就能碰到阳光。'],
  ['postcard-winter-cg-plaza-snow-lamps','灯亮了，雪才有了颜色。'],
  ['postcard-winter-cg-bay-winter-blue','海替天空收好了最后一抹蓝。'],
  ['postcard-winter-cg-pier-winter-sun','晒到的太阳，分你一半。'],
  ['postcard-winter-cg-library-quiet-snow','雪在石阶上，铺了第一页。'],
  ['postcard-winter-cg-farm-cabbage-frost','菜叶卷着一小口冬天。'],
  ['postcard-winter-cg-woodpile-drizzle','雨在木头上，敲得比树叶轻。'],
  ['postcard-winter-cg-fountain-stone-drizzle','一滴雨，刚好落在圆心。'],
  ['postcard-winter-cg-bay-morning-fog','雾里只剩海的声音。'],
  ['postcard-winter-cg-woodland-snowbank','新雪给小路缝了条白围巾。'],
  ['postcard-winter-cg-timber-track-rainbreak','雨停了，松针还在往下滴。'],
  ['postcard-winter-cg-library-winter-drizzle','等书架来了，想借一本写雨的书。'],
  ['postcard-winter-cg-farm-sign-snow','沿着木牌走，靴子上沾了点雪。'],
  ['postcard-winter-cg-timber-snow-sun','木头晒暖了，闻起来有点甜。'],
  ['postcard-winter-cg-farm-radish-thaw','霜一化，叶子的小路就出来了。'],
  ['postcard-winter-cg-plaza-clear-night','秋千空着，影子在荡。'],
  ['postcard-winter-cg-pier-windy-overcast','风把水面梳歪了。'],
  ['postcard-winter-cg-east-shore-low-tide','潮水退了，沙滩上留着几行字。'],
  ['forest-winter-overcast','走到林子深处，风也轻了。'],
  ['woods-winter-night','夜里的松树，站得真静呀。'],
  ['stage-west-dusk-rain','雨点比我早到了半拍。'],
  ['tomato-ripening','这一颗再晒一天，就甜啦。'],
  ['forest-noon','树底下，正好躲一会儿太阳。'],
  ['shore-wind','风把头发吹乱了，也挺好。'],
  ['garden-path-quiet','沿着这排小石头，等花开。'],
  ['garden-rain','雨落在花圃里，响得很轻。'],
  ['stage-west-winter-night','听见了吗，灯串在风里轻轻响。'],
])
export function shortLine(requested, scene, location, date) {
  const line = String(requested ?? '').trim().replace(/[\u0000-\u001f\u007f\u2028\u2029]/gu,' ').replace(/\s+/g,' ')
  const labels=/(?:当前天气|公开环境|采集|拍摄于|小镇公开|世界版本|公开天气|数据来源|[0-9]+(?:\.[0-9]+)?[%％]|\d{4}-\d\d-\d\d|https?:|Agent\b|DSH\b|已结算|世界修订|直播间入口|来源于|世界状态|生成时间|数据更新|时间戳|由主人|北京时间|建设进度|[0-9]{2,}|[\u200b-\u200f\u202a-\u202e\u2060-\u2069])/iu
  if (line && [...line].length<=24 && /[\p{Letter}\p{Number}]/u.test(line) && !labels.test(line)) return line
  if (sceneLines.has(scene.id)) return sceneLines.get(scene.id)
  const choices = notes.get(location) || notes.get(canonicalLocation(location)) || ['走到这里，忽然想起你。','这段小路，想和你再走一次。']
  const pick = createHash('sha256').update(date+'|'+scene.id).digest()[0] % choices.length
  return choices[pick]
}
