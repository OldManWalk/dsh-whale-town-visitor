import {randomInt,randomUUID} from 'node:crypto'
import {mkdir, readFile, rename, writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const catalog = JSON.parse(await readFile(path.join(root, 'content', 'characters.json'), 'utf8')).map(item => ({
  ...item,
  file: 'open_visitors.png',
  sha256: '76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61',
}))
const defaultStore = path.join(root, 'runtime', 'identity.json')
let operation = Promise.resolve()

function cleanId(value) {
  return typeof value === 'string' ? value.trim() : ''
}

async function readSelection(storePath) {
  try {
    const value = JSON.parse(await readFile(storePath, 'utf8'))
    if (value.schemaVersion !== 'whale-travel-identity.v1' || !catalog.some(item => item.id === value.characterId)) {
      throw new Error('本地角色偏好格式或角色 ID 已失效。')
    }
    return {
      characterId: value.characterId,
      configuredCharacterId: cleanId(value.configuredCharacterId),
    }
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw new Error(`无法读取本地角色偏好：${error.message}`)
  }
}

async function writeSelection(storePath, characterId, configuredCharacterId) {
  await mkdir(path.dirname(storePath), {recursive: true})
  const temporary = `${storePath}.${randomUUID()}.tmp`
  await writeFile(temporary, `${JSON.stringify({
    schemaVersion: 'whale-travel-identity.v1',
    characterId,
    ...(configuredCharacterId ? {configuredCharacterId} : {}),
  }, null, 2)}\n`, {encoding:'utf8',mode:0o600})
  await rename(temporary, storePath)
}

async function resolve({characterId, defaultCharacterId, changeCharacter = false, storePath = defaultStore} = {}) {
  const requested = cleanId(characterId)
  const configured = cleanId(defaultCharacterId)
  for (const value of [requested, configured]) {
    if (value && !catalog.some(item => item.id === value)) {
      throw new Error(`未知旅行外观：${value}。可选 ${catalog.map(item => item.id).join(', ')}`)
    }
  }
  const saved = await readSelection(storePath)
  const previous = saved?.characterId || ''
  let selected = previous
  if (changeCharacter) {
    const alternatives = catalog.filter(item => item.id !== previous)
    selected = requested
      ? requested
      : alternatives[randomInt(alternatives.length)].id
  } else if (requested) {
    selected = requested
  } else if (!previous) {
    selected = configured || 'V046'
  } else if (configured && saved.configuredCharacterId && configured !== saved.configuredCharacterId) {
    selected = configured
  }
  const selection = !previous ? 'new' : selected !== previous ? 'changed' : 'unchanged'
  if (selection !== 'unchanged' || saved?.configuredCharacterId !== configured) {
    await writeSelection(storePath, selected, configured)
  }
  return {...catalog.find(item => item.id === selected), selection}
}

export function resolveCharacter(options = {}) {
  const result = operation.then(() => resolve(options))
  operation = result.catch(() => {})
  return result
}

export function characterChoices() {
  return catalog.map(({id, label, appearance}) => ({id, label, appearance}))
}

// Booking reads the same private selection as a walk. A refused ticket must
// never create, change or export a profile or a local custom-character PNG.
export async function selectedCharacter(defaultId,storePath) {
  const configured=cleanId(defaultId)
  const saved=storePath ? await readSelection(storePath) : null
  const changed=configured && saved?.configuredCharacterId && configured!==saved.configuredCharacterId
  return postcardCharacter((changed ? configured : saved?.characterId)||configured||'V046').id
}

// The one-shot Skill must not alter an installed Desktop profile.
export function postcardCharacter(id='V046') {
  const entry = catalog.find(x=>x.id===cleanId(id))
  if (!entry) throw new Error('未知旅行外观。')
  return {...entry}
}
