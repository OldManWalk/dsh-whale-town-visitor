// A local, optional handoff. Never send a receipt, file, chat or model request.
// Exclusive markers guard separate CLI processes and survive a host restart.
import {createHash} from 'node:crypto'
import {lstat, readFile, writeFile} from 'node:fs/promises'
import path from 'node:path'

const places = {
  town: ['小镇一角', '石板路穿过一排浅色屋檐，窗边的风铃微微倾斜，暮色里有一盏灯刚刚亮起。'],
  ruins: ['海边漫步', '旧港的石阶一路伸向潮间带。两串脚印停在同一朵浪花前，末班小船在水面划开一道金线。'],
  flowerbed: ['花坛边等风', '微风吹过层层花坛。一片细小的花瓣落在长椅上，阳光从两盏路灯之间斜照进来。'],
  farm: ['田埂上的晚风', '两顶草帽挂在木栅栏上。麦浪一层层漫过田埂，远处风车的木叶正缓缓转动。'],
  cat_spot: ['猫咪的午后', '橘猫在向阳的矮墙上睡着，两只小碟安静地排在一起，树影洒在石板路上。'],
  forest: ['林间小路', '两片松针落在旧木桥上，潮湿的林间小径尽头，露出一小块发亮的天空。'],
}
const limit = 300
export const original = () => ({status:'original_only',message:'这次不另画，原版照常保留。'})
const digest = value => createHash('sha256').update(value).digest('hex')
const proofFor = (session,id,photoDigest) => digest([session,id,photoDigest].join('\0'))
const mark = (file,value) => writeFile(file,value,{flag:'wx',mode:0o600})

async function checkFile(file,max) {
  const stat = await lstat(file)
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > max || !stat.size ||
      process.platform !== 'win32' && (stat.mode & 0o077 || stat.uid !== process.getuid())) throw Error()
}

async function readMarker(file) {
  await checkFile(file,128)
  return readFile(file,'utf8')
}

// Only a verified, completed return can open this option. Keep the first
// conversation binding immutable. An optional marker failure cannot lose mail.
export async function rememberReturn(dir,id,session,photoDigest) {
  if (!session || !photoDigest) return
  try { await mark(path.join(dir,id+'.art'),proofFor(session,id,photoDigest)) } catch {}
}

export async function memory({dir,id,host,choice,spot,now,signal,expires}) {
  if (!host?.session || !dir || signal?.aborted) return original()
  const file = path.join(dir,id)
  try {
    const verified = async () => {
      const proof=await readMarker(file+'.art')
      await checkFile(file+'.jpg',172032)
      const photoDigest=digest(await readFile(file+'.jpg'))
      return proof===proofFor(host.session,id,photoDigest)
    }
    if (choice === 'offer') {
      if (typeof spot !== 'string' || !Object.hasOwn(places,spot) || !await verified() || signal?.aborted) return original()
      const start = now()
      if (start >= expires) return original()
      await mark(file+'.invite',JSON.stringify({spot,start}))
      const message = '这趟的照片和回信都收好啦。想再留一幅「'+places[spot][0]+'」风景插画吗？不传照片和聊天，可能消耗助手的绘图额度。原版保留。'
      // DSH has a human-only question surface. The generic Skill receives
      // the invitation once and waits for a separate, explicit private reply.
      if (!host.ask) return {status:'art_offer',message,expires_in:Math.min(limit,expires-start)}
      choice = await host.ask(message) === true ? 'confirm' : 'skip'
    } else if (host.ask) return original()
    const invite = JSON.parse(await readMarker(file+'.invite'))
    if (!Number.isSafeInteger(invite?.start) || invite.spot!==spot || typeof invite.spot !== 'string' ||
        !Object.hasOwn(places,invite.spot) || Object.keys(invite).length !== 2) return original()
    // Burn before handing out a single prompt, even on refusal, cancellation
    // or a failed generation. A lost result never authorizes a retry.
    await mark(file+'.closed','1')
    if (choice !== 'confirm' || !await verified() || signal?.aborted) return original()
    const time = now()
    if (time < invite.start || time >= invite.start+limit || time >= expires) return original()
    const [title,scene] = places[invite.spot]
    return {
      status:'art_prompt',
      label:'鲸鲸小镇 · '+title+' · AI 创作纪念图（非实拍）',
      prompt:'一幅原创小镇的横幅手绘插画。'+scene+'电影感远景，蓝紫色的阴影，温暖细腻的逆光，安静留白。画面没有人物、文字、标识或二维码。',
      message:'仅将 prompt 原样交给本次确认的绘图工具一次，不带上下文或附件。另存新图并附上 label。失败或中断就停止。',
    }
  } catch { return original() }
}
