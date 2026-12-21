const locationAliases = {
  '花圃': '花圃', '晚风舞台': '晚风舞台', '林口': '林口',
  '田地': '田地', '米妮农场': '田地', '农场': '田地', '农田': '田地', '田园': '田地',
  '海边': '海边', '沙滩': '海边', '钓鱼台': '海边',
  '工地': '工地', '工地小路': '工地',
}

export function canonicalLocation(value) {
  return Object.hasOwn(locationAliases, value) ? locationAliases[value] : value || '海边'
}

const mainlandOffset = 8 * 60 * 60 * 1000
const phaseMap = {
  dawn: ['dawn', 'morning'],
  morning: ['morning', 'day'],
  day: ['day', 'noon', 'afternoon'],
  late_day: ['afternoon', 'late_day', 'dusk'],
  dusk: ['dusk', 'evening', 'blue_hour'],
  night: ['night', 'blue_hour'],
}

const sceneryFacts = new Set([
  'dry_winter', 'dry_winter_empty_field', 'dry_winter_pier',
  'cabbage_sprout', 'flower_leaves', 'lavender_bloom', 'wet_ground', 'rainbreak', 'winter_rainbreak_leaves',
  'snow', 'frost', 'snowmelt', 'frost_thaw', 'shore_wind', 'low_tide', 'waders', 'dry_winter_library_ruin', 'library_ruin', 'clearing', 'framework', 'commissioning',
])
const cropFact = /^front:(tomato|strawberry|radish|cabbage|watermelon|carrot|lettuce|pumpkin|eggplant|pepper|corn):(sown|sprout|growing|ripening|mature|fallow)$/

export function isSceneFactList(values) {
  return Array.isArray(values) && values.length <= 16 && new Set(values).size === values.length
    && values.every(value => typeof value === 'string' && (sceneryFacts.has(value) || cropFact.test(value)))
}

export function isAttestedSceneList(values) {
  return Array.isArray(values) && values.length <= 64 && new Set(values).size === values.length
    && values.every(value => typeof value === 'string' && /^(postcard|farm-visit)-[a-z0-9-]{1,100}$/.test(value))
}

export function validateSceneConditions(scene) {
  const {sourcePeriod, requiredFacts, sky, neutral} = scene
  if (sourcePeriod !== undefined && !['day_am', 'morning', 'noon', 'afternoon', 'dusk', 'blue_hour', 'night'].includes(sourcePeriod)) {
    throw new Error(`CG ${scene.id} 的原时段无效。`)
  }
  if (requiredFacts !== undefined && (!isSceneFactList(requiredFacts) || !requiredFacts.length || neutral)) {
    throw new Error(`CG ${scene.id} 的实况条件无效。`)
  }
  if (sky === 'after_rain' && !requiredFacts?.includes('rainbreak')) {
    throw new Error(`CG ${scene.id} 需要雨停与地面仍湿的观测。`)
  }
}

export function sameSolarDay(at, sunset) {
  const day = 24 * 60 * 60 * 1000
  return Number.isSafeInteger(at) && Number.isSafeInteger(sunset) && at > 0 && sunset > 0
    && Math.floor((at + mainlandOffset) / day) === Math.floor((sunset + mainlandOffset) / day)
}

export function matchesSceneConditions(scene, environment) {
  const {sourcePeriod, requiredFacts} = scene
  if (!sourcePeriod && !requiredFacts) return true
  const at = environment.observedAtMs
  if (environment.observationStatus !== 'fresh' || !Number.isInteger(at) || at <= 0) return false
  if (requiredFacts && (environment.sceneryObservedAtMs !== at || !isSceneFactList(environment.sceneryFacts)
      || requiredFacts.some(fact => !environment.sceneryFacts.includes(fact))
      || (!isAttestedSceneList(environment.sceneryAttestedIds) || !environment.sceneryAttestedIds.includes(scene.id)))) return false
  const solarAt = environment.solarAtMs ?? at
  const sunset = environment.sunsetAtMs
  const minutes = (solarAt + mainlandOffset) % (24 * 60 * 60 * 1000) / 60000
  const sinceSunset = Number.isInteger(sunset) && sameSolarDay(solarAt, sunset) ? (solarAt - sunset) / 60000 : NaN
  if (sourcePeriod === 'day_am') return minutes < 11.5 * 60
  if (sourcePeriod === 'noon') return minutes >= 11.5 * 60 && minutes < 13.5 * 60
  if (sourcePeriod === 'afternoon') return minutes >= 13.5 * 60
  if (sourcePeriod === 'dusk') return environment.phase === 'dusk' || sinceSunset < 0 && sinceSunset >= -22
  if (sourcePeriod === 'blue_hour') return sinceSunset >= 0 && sinceSunset <= 45
  if (sourcePeriod === 'night') return sinceSunset > 45 && minutes < 22 * 60
  return true
}

export function matchesSceneEnvironment(scene, environment = {}) {
  // A sunny day alone cannot prove a plant has reached a particular stage.
  // Explicit choices, story recommendations and the available list share this rule.
  if (scene.fact) {
    const required=scene.fact==='tomato_ripening'?'front:tomato:ripening':scene.fact
    if(!scene.requiredFacts?.includes(required))return false
  }
  if (scene.season && scene.season !== 'any' && scene.season !== environment.season) return false
  const morningDaylight = scene.sourcePeriod === 'day_am' && scene.period === 'morning' && environment.phase === 'day'
  if (scene.period && scene.period !== 'any' && !morningDaylight && !phaseMap[environment.phase]?.includes(scene.period)) return false
  if (scene.sky && scene.sky !== 'any') {
    if (environment.observationStatus !== 'fresh' || !environment.sky) return false
    if (scene.sky === 'after_rain') {
      if (!['clear', 'partly_cloudy', 'cloudy', 'overcast'].includes(environment.sky)) return false
    } else if (scene.sky !== environment.sky && ![scene.sky, environment.sky].every(sky => ['overcast', 'cloudy'].includes(sky))) {
      return false
    }
  }
  return matchesSceneConditions(scene, environment)
}
