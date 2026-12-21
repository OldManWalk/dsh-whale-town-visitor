import {createHash, randomUUID} from 'node:crypto'
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises'
import path from 'node:path'

const api='https://api.github.com/repos/OldManWalk/dsh-whale-town-content'
const allowed=/^https:\/\/raw\.githubusercontent\.com\/OldManWalk\/dsh-whale-town-content\/(main|[0-9a-f]{40})\/((?:latest|today|cg-manifest|diary)\.json|assets\/[0-9a-f]{64}\.png)$/
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const headOk=ref=>typeof ref==='string' && /^[a-f0-9]{40}$/.test(ref)
const beijing=ms=>Math.floor((ms+28800000)/86400000)

// A freshly recovered visit can make several independent tool calls. Keep
// its successful alternate route briefly, without caching a failure, a day
// pack, a caller signal or any identity. Only use the exact same local cache.
const recent=new WeakMap()
function usingAlternate(dir,transport) {
  const recovered=recent.get(transport)
  if (!dir || !recovered || dir!==recovered.dir) return false
  const now=Date.now()
  return recovered.at<=now && now-recovered.at<30000 && beijing(now)===beijing(recovered.at)
}

export async function readBounded(response,limit) {
  if (Number(response.headers.get('Content-Length'))>limit) {
    await response.body?.cancel()
    throw new Error('内容超过大小限制。')
  }
  const parts=[]
  let size=0
  for await (const part of response.body) {
    size+=part.byteLength
    if (size>limit) throw new Error('内容超过大小限制。')
    parts.push(part)
  }
  return Buffer.concat(parts)
}

export async function atomicJson(dir,name,obj) {
  if (!dir) return
  await mkdir(dir,{recursive:true})
  const temp=path.join(dir,name+'.'+randomUUID()+'.tmp')
  await writeFile(temp,JSON.stringify(obj),{mode:0o600})
  await rename(temp,path.join(dir,name))
}

async function cached(dir,name) {
  try { return dir && JSON.parse(await readFile(path.join(dir,name),'utf8')) }
  catch { return undefined }
}

async function head(info,signal) {
  if (headOk(info.ref)) return info.ref
  if (!info.lookup) info.lookup=(async()=>{
    const now=Date.now()
    const saved=await cached(info.dir,'official-head.json')
    if (headOk(saved?.ref) && Number.isSafeInteger(saved.at) &&
        saved.at<=now && now-saved.at<10*60000 && beijing(now)===beijing(saved.at)) return saved.ref
    const response=await fetch(api+'/commits/main',{redirect:'error',signal,headers:{accept:'application/vnd.github+json'}})
    if (!response.ok) throw new Error('公开版本暂不可用。')
    const ref=JSON.parse((await readBounded(response,512*1024)).toString('utf8')).sha
    if (!headOk(ref)) throw new Error('公开内容仓版本无效。')
    await atomicJson(info.dir,'official-head.json',{ref,at:now}).catch(()=>{})
    return ref
  })()
  info.ref=await info.lookup
  return info.ref
}

// Only the documented public repository is eligible. A custom source never
// changes hosts. A single read of the day, diary and art uses one commit.
export async function published(source, init, info={}) {
  init.signal?.throwIfAborted()
  const match=allowed.exec(String(source))
  if (!match) return fetch(source,init)
  const [,branch,name]=match
  const asset=name.startsWith('assets/')
  const target=branch==='main' && headOk(info.ref) ? String(source).replace('/main/','/'+info.ref+'/') : source
  const transport=globalThis.fetch
  const prefer=!info.mirror && usingAlternate(info.dir,transport)
  const tried=!info.mirror && !prefer
  if (tried) {
    // Leave part of the same caller budget for the official contents API.
    // Abort only this attempt. Slow image bodies retain the original deadline.
    const connect=new AbortController()
    const timer=setTimeout(()=>connect.abort(),asset ? 3800 : 1900)
    const signal=init.signal ? AbortSignal.any([connect.signal,init.signal]) : connect.signal
    try {
      const res=await fetch(target,{...init,signal})
      if (res.status<500) return res
      await res.body?.cancel()
    } catch(error) {
      init.signal?.throwIfAborted()
      if (!connect.signal.aborted && !['ENOTFOUND','ECONNRESET','ECONNREFUSED','EAI_AGAIN','ETIMEDOUT',
        'ENETUNREACH','EHOSTUNREACH','EADDRNOTAVAIL','ENETDOWN',
        'UND_ERR_SOCKET','UND_ERR_CONNECT_TIMEOUT'].includes(error?.cause?.code)) throw error
    } finally {
      clearTimeout(timer)
    }
  }
  init.signal?.throwIfAborted()
  info.mirror=true
  try {
    const result=await readAlternate(branch,name,asset,info,init.signal)
    init.signal?.throwIfAborted()
    if (result.ok && tried && info.dir) recent.set(transport,{dir:info.dir,at:Date.now()})
    if (!result.ok && recent.get(transport)?.dir===info.dir) recent.delete(transport)
    return result
  } catch (error) {
    init.signal?.throwIfAborted()
    if (recent.get(transport)?.dir===info.dir) recent.delete(transport)
    throw error
  }
}

async function readAlternate(branch,name,asset,info,signal) {
  const ref=headOk(branch) ? branch : await head(info,signal)
  info.ref=ref
  signal?.throwIfAborted()
  const file='github-'+name+'.cache'
  if (!asset) {
    const saved=await cached(info.dir,file)
    if (saved?.ref===ref && saved.name===name && typeof saved.raw==='string' && saved.raw.length<3*1024*1024) {
      const bytes=Buffer.from(saved.raw,'base64')
      if (sha(bytes)===saved.digest) {
        if (name==='latest.json') info.cachedIndex=true
        return new Response(bytes,{headers:{'Content-Type':'application/json'}})
      }
    }
  }
  signal?.throwIfAborted()
  const response=await fetch(api+'/contents/'+name+'?ref='+ref,{redirect:'error',signal,
    headers:{accept:'application/vnd.github.raw+json'}})
  if (asset || !response.ok) return response
  const bytes=await readBounded(response,2*1024*1024)
  // Keep the exact bytes: the index authenticates the original body, not JSON re-encoding.
  await atomicJson(info.dir,file,{ref,name,digest:sha(bytes),raw:bytes.toString('base64')}).catch(()=>{})
  return new Response(bytes,{headers:{'Content-Type':'application/json'}})
}
