import {readFile} from 'node:fs/promises'
import {atomicJson} from './publication.js'
import path from 'node:path'
import {readJson} from './day-pack.js'

export function validatePublicDiary(diary) {
  if (diary?.schemaVersion !== 'whale-town-public-diary.v1') throw new Error('公开日记版本不正确。')
  if (!diary.id || !diary.title || !diary.summary) throw new Error('公开日记缺少编号、标题或摘要。')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(diary.date || '') || !Number.isFinite(Date.parse(diary.publishedAt))) throw new Error('公开日记所属日期或发布时间无效。')
  if (!Array.isArray(diary.paragraphs) || !diary.paragraphs.length || diary.paragraphs.some(text => typeof text !== 'string' || !text)) throw new Error('公开日记正文无效。')
  if (!/^https:\/\/[^\s]+$/.test(diary.sourceUrl || '') || !Number.isInteger(diary.worldRevision) || diary.worldRevision < 0) throw new Error('公开日记来源或主线修订号无效。')
  if (!Array.isArray(diary.npcIds) || !Array.isArray(diary.sceneIds)) throw new Error('公开日记引用无效。')
  return diary
}

export async function readPublicDiary(source, {cacheDir, ...options} = {}) {
  if (!/^https:\/\//.test(source) || !cacheDir) return {diary: validatePublicDiary(await readJson(source, options)), cacheUsed: false}
  try {
    const diary = validatePublicDiary(await readJson(source, options))
    await atomicJson(cacheDir,'diary.json',{source,diary,ref:options.publication?.ref}).catch(()=>{})
    return {diary, cacheUsed: false}
  } catch (error) {
    if (options.signal?.aborted) throw error
    try {
      const cached = JSON.parse(await readFile(path.join(cacheDir, 'diary.json'), 'utf8'))
      if (cached.source !== source || (options.publication?.ref && cached.ref!==options.publication.ref)) throw new Error('缓存来源不一致。')
      return {diary: validatePublicDiary(cached.diary), cacheUsed: true, cacheError: error}
    } catch {
      throw error
    }
  }
}
