// Local only. No JS, network resources, user-supplied URLs, booking data or account IDs.
// Clicking the pack link still requires the owner to sign in at the Toy.
import {xml} from './postcard-public.js'
import {seal} from './postcard-ink.js'
import {ALBUM} from './visit-gifts.js'

const modes={
  ready:['旅伴带回了 1 包','谢谢你来陪我。这趟同行的卡包已放进《拆开今天》，随时能拆，不花积分。'],
  opened:['这包已经拆完啦','想再走一趟？翻翻留下的卡片，看看在哪里能遇见它们。'],
  started:['还有卡片等你选','进度停在上次选到的那张，接着挑喜欢的吧。'],
  check:['这趟来访还要核对','先去卡册看看。还没关联旅伴的话，回到订票的私人会话，说「关联我的小屋」。'],
  letter:['一封旧港来信','风把旅伴的消息捎回来了。'],
}

export function localLetter(result,picture) {
  const id=result.ferry_id
  if(!/^\d{8}-\d{4}$/.test(id)||!['departed','unconfirmed'].includes(result.status))throw Error('缺少回执。')
  const date=Number(id.slice(4,6))+' 月 '+Number(id.slice(6,8))+' 日 · '+id.slice(9,11)+':'+id.slice(11,13)
  const data=result.cards
  if(data&&(!Object.hasOwn(modes,data.state)||!/^https:\/\/www\.bilibili\.com\/toy\/whale-town-cards\/index\.html\?wtFrom=visit&wtTrip=[a-f0-9]{32}$/.test(data.url)))throw Error('未核对的入口。')
  const [title,subtitle]=modes[data?.state||'letter']
  const publicAlbum=!data&&result.status==='departed'&&result.album?.url===ALBUM
  const path=picture?`data:image/${result.postcard?'png':'jpeg'};base64,${picture.toString('base64')}`:''
  const mark=seal({x:76,y:75,scale:.95,angle:-10,paper:'#fff8e9',ink:'#226569',spot:'#dc9037',waves:false})
  const message=result.status==='unconfirmed'?'返程回执还在路上，稍后用原票再查。':
    picture?'这张明信片，寄给你。':result.was_filmed?'这趟拍到了一张照片，可以再取一次。':'这趟没拍到照片，海风倒是跟我回来了。'
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>鲸鲸小镇 · ${title}</title><style>
*{box-sizing:border-box}body{margin:0;padding:clamp(12px,4vw,38px);font:15px/1.72 system-ui,sans-serif;color:#29464a;background:#e6eee9}
main{max-width:640px;margin:auto;background:#fff8e9;border-radius:5px;overflow:hidden;box-shadow:0 12px 40px #20464618}
main:before{content:"";height:7px;display:block;background:repeating-linear-gradient(-53deg,#2c6d70 0 14px,transparent 14px 28px,#ca5943 28px 42px,transparent 42px 56px)}
section{padding:clamp(18px,5vw,32px);padding-top:18px}header{display:flex;justify-content:space-between;align-items:center;padding:10px 25px 8px}
b{font-size:18px;letter-spacing:2px}small{font-size:13px;color:#5c7476;display:block}svg{width:70px;height:auto}
h1{font-size:clamp(22px,5vw,30px);margin:0;line-height:1.35}p{margin:8px 0 17px}
a{color:#174b52;text-underline-offset:5px}a.cta{display:block;text-align:center;padding:13px 20px;background:#156361;color:#fff8e9;border-radius:10px;text-decoration:none;font-weight:700;font-size:16px}
a:focus-visible{outline:3px solid #df8433;outline-offset:4px}img{width:100%;display:block;height:auto}
.aside{color:#50696c;font-size:14px}footer{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;padding-top:16px;margin-top:20px;border-top:1px dashed #95a8a8;font-size:13px}
</style></head><body><main>
<header><div><b>鲸鲸小镇 · 旧港邮局</b><small>${date} 船班</small></div>${path?'':`<svg aria-label="鲸鲸小镇" viewBox="0 0 152 152">${mark}</svg>`}</header>
${path?`<img alt="返程明信片" src="${path}">`:''}
<section><h1>${title}</h1><p>${data?subtitle:message}</p>${data&&!path?`<p class="aside">${message}</p>`:''}
${data?`<a rel="noreferrer" href="${xml(data.url,220)}" class="cta">${xml(data.label)}　›</a>`:publicAlbum?`<a rel="noreferrer" href="${ALBUM}" class="cta">去《拆开今天》看卡册　›</a>`:''}
<footer><small>${data?'私人回信 · 请用本人的账号打开':'鲸鲸来访 · 旧港轮渡'}</small>${path?`<a download="鲸鲸小镇-${id}.${result.postcard?'png':'jpg'}" href="${path}">只保存图片</a>`:''}</footer>
</section></main></body></html>`
}
