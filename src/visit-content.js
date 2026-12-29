// One content reader for DSH and the standalone Skill. A fallback never
// replaces its original date, source, or validation rules.
import {visitorPack} from './visitor-bulletin.js'
import {dayPackFreshness, readDayPackWithCache, readPublicDayPack, validateDayPack} from './day-pack.js'
import {readPublicDiary} from './diary.js'
import {mergePackWithManifest, readCgManifest} from './cg-library.js'
import {DEFAULT_CG_MANIFEST_URL, DEFAULT_DIARY_URL, DEFAULT_PACK_URL, DEFAULT_PUBLIC_STATE_URL} from './public-sources.js'

import {recommendPostcardScene} from './postcard-choices.js'

function companionSource(source, name, override) {
  if (override) return override
  if (source===DEFAULT_PUBLIC_STATE_URL) return new URL(name,DEFAULT_PACK_URL).href
  return /^https:\/\//.test(source || '') ? new URL(name, source).href : ''
}

export function contentReader(baseConfig,{cacheDir,fallbackPack}) {
  const configuredSource = baseConfig.packUrl || process.env.WHALE_TOWN_PACK_URL

  async function enrich(pack, source, contentSource, notices, exec, publication={dir:cacheDir}) {
    const options = {signal:exec?.signal,cacheDir,publication}
    const manifestSource = companionSource(source, 'cg-manifest.json', baseConfig.cgManifestUrl || (source === DEFAULT_PACK_URL ? DEFAULT_CG_MANIFEST_URL : ''))
    const diarySource = companionSource(source, 'diary.json', baseConfig.diaryUrl || (source === DEFAULT_PACK_URL ? DEFAULT_DIARY_URL : ''))
    let merged = pack
    let diary = null
    let cgManifest = null
    if (manifestSource) {
      try {
        const result = await readCgManifest(manifestSource, options)
        const candidate = mergePackWithManifest(pack, result.manifest)
        validateDayPack(candidate)
        merged = candidate
        cgManifest = result.manifest
        contentSource = result.source === 'manifest-cache' ? `${contentSource}+cg-cache` : contentSource
        notices.push(...result.notices)
      } catch (error) {
        exec?.signal?.throwIfAborted()
        notices.push(`CG 清单暂时不可用：${error.message}。本次仅使用每日包中已校验的场景；没有匹配画面时会明确提示。`)
      }
    }
    if (diarySource) {
      try {
        const result = await readPublicDiary(diarySource, options)
        diary = result.diary
        if (result.cacheUsed) notices.push(`公开日记暂时不可更新：${result.cacheError.message}。正在展示上一次校验成功的日记，所属日期仍为 ${diary.date}。`)
      } catch (error) {
        exec?.signal?.throwIfAborted()
        notices.push(`公开日记暂时不可读：${error.message}。天气、活动与建设仍可查看，不会用旧日记冒充今天的故事。`)
      }
    }
    exec?.signal?.throwIfAborted()
    return {
      pack: visitorPack(merged,{official:source===DEFAULT_PACK_URL || source===DEFAULT_PUBLIC_STATE_URL}),
      diary,
      contentSource,
      notices,
      sources: {pack:source,cgManifest:manifestSource||null,diary:diarySource||null,
        ...(publication.ref?{commit:publication.ref,transport:publication.mirror?'github-api':'github-raw'}:{})},
      cgGeneratedAt: cgManifest?.generatedAt || null,
      recommendation: recommendPostcardScene(merged),
    }
  }

  const load = async exec => {
    exec?.signal?.throwIfAborted()
    const options = {signal: exec?.signal, cacheDir}
    if (configuredSource) {
      try {
        const result = await readDayPackWithCache(configuredSource, options)
        const notices = result.cacheUsed
          ? [`指定内容源暂时不可读：${result.cacheError.message}。正在使用同一地址上一次校验成功的内容，并保留原有效期。`]
          : []
        return enrich(result.pack, configuredSource, (result.cacheUsed || result.publication?.cachedIndex) ? 'custom-cache' : 'custom', notices, exec,result.publication)
      } catch (error) {
        exec?.signal?.throwIfAborted()
        throw new Error(`无法读取指定的小镇内容：${error.message} 请检查 packUrl 与网络，或清除自定义地址恢复默认来源。`)
      }
    }

    let indexError
    let lastKnown = null
    try {
      const result = await readDayPackWithCache(DEFAULT_PACK_URL, options)
      if (dayPackFreshness(result.pack) === 'current-day') {
        const notices = result.cacheUsed
          ? [`公开内容仓暂时不可更新：${result.cacheError.message}。正在使用上一次校验成功且仍在有效期内的每日包。`]
          : []
        return enrich(result.pack, DEFAULT_PACK_URL, (result.cacheUsed || result.publication?.cachedIndex) ? 'public-cache' : 'public-index', notices, exec,result.publication)
      }
      lastKnown = result
      indexError = new Error(`每日包日期为 ${result.pack.date}，已过有效期 ${result.pack.validUntil}`)
    } catch (error) {
      exec?.signal?.throwIfAborted()
      indexError = error
    }

    try {
      const pack = await readPublicDayPack(DEFAULT_PUBLIC_STATE_URL, options)
      return enrich(pack, DEFAULT_PUBLIC_STATE_URL, 'public-state', dayPackFreshness(pack) === 'stale'
        ? ['公开快照也已过有效期；可以查看本地故事素材，但不要把它当作今天的实况。']
        : [], exec)
    } catch (liveError) {
      exec?.signal?.throwIfAborted()
      if (lastKnown) {
        return enrich(lastKnown.pack, DEFAULT_PACK_URL, 'public-cache', [
          `公开快照也不可用：${liveError.message}`,
          '正在使用上一次校验成功的真实每日包；它已经过期，只能作为本地叙事素材，不能当作今天的实况。',
        ], exec,lastKnown.publication)
      }
      try {
        const pack = await readDayPackWithCache(fallbackPack, options)
        return enrich(pack.pack, fallbackPack, 'bundled-example', [
          `暂时无法更新小镇内容：${liveError.message}`,
          `静态每日包也不可用：${indexError.message}`,
          '正在使用随包示例。恢复网络后重试；示例过期时不会冒充今天的小镇实况。',
        ], exec)
      } catch (fallbackError) {
        throw new Error(`公开内容与随包示例都无法读取：${fallbackError.message} 请重新安装插件，或设置可用的 packUrl。`)
      }
    }
  }

  return load
}
