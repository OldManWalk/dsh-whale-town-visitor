import {createTour} from './tour.js'
import {characterChoices} from './identity.js'
import {postcardSceneChoices,postcardNpcChoices,recommendTourScene} from './postcard-choices.js'

export function tourOptions(args, character) {
  return {
    characterName: args.characterName,
    fishName: args.fishName,
    character,
    routeId: args.routeId,
    storyId: args.storyId,
    choiceReason: args.choiceReason,
    personality: args.personality,
    storyText: args.storyText,
    sceneId: args.sceneId,
    location: args.location,
  }
}

export function selectedTour(content, args, character) {
  const tour = createTour(content.pack, {
    ...tourOptions(args, character),
    contentSource: content.contentSource,
    notices: content.notices,
    diary: content.diary,
    sceneChoices: postcardSceneChoices(content.pack),
  })
  const suggested = recommendTourScene(content.pack, tour, args)
  if (suggested && tour.experience.stops.some(stop =>
    stop.sceneCandidates.some(scene => scene.id === suggested.sceneId))) {
    tour.experience.sceneRecommendation = suggested
  }
  return tour
}

export function sceneList({pack, sources, cgGeneratedAt, notices, recommendation}) {
  return {
    scenes: postcardSceneChoices(pack),
    characters: characterChoices(),
    npcs: postcardNpcChoices(),
    stories: pack.stories || [],
    recommendation,
    selectionGuidance: '先按地点与当次经历，在 matchesEnvironment 为 true 的 CG 中选一个 sceneId。recommendation 是当前公开时刻的一张推荐，可接受或忽略；插件不会下载整套 CG，whale_travel_postcard 只下载最终选中的一张。',
    sources,
    cgGeneratedAt,
    notices,
  }
}

export function cardOptions(args,baseConfig) {
  const preferredStyle = ['scenic', 'postmark', 'midnight'].includes(baseConfig.cardStyle) ? baseConfig.cardStyle : null
  const cardStyle = args.cardStyle ?? preferredStyle ?? 'scenic'
  return {
    includeQRCodes: args.includeQRCodes ?? baseConfig.includeQRCodes ?? false,
    cardStyle,
    autoPaper:!args.cardStyle && !preferredStyle,
    styleSource: args.cardStyle ? 'agent' : preferredStyle ? 'preference' : 'fallback',
    sceneFocus: args.sceneFocus,
    characterScale: args.characterScale,
    characterFoot: args.characterFoot,
    npcScale: args.npcScale,
    npcFoot: args.npcFoot,
    accentColor: args.accentColor,
    sceneId: args.sceneId,
    location: args.location,
    npcId: args.npcId,
    storyText: args.storyText,
    memoryLine: args.memoryLine,
    keepsakeName: args.keepsakeName,
    customCharacterPath: baseConfig.customCharacterPath,
    customCharacterData: baseConfig.customCharacterData,
  }
}
