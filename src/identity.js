import {randomInt} from 'node:crypto'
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
    return value.characterId
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw new Error(`无法读取本地角色偏好：${error.message}`)
  }
}

async function writeSelection(storePath, characterId) {
  await mkdir(path.dirname(storePath), {recursive: true})
  const temporary = `${storePath}.${process.pid}.tmp`
  await writeFile(temporary, `${JSON.stringify({schemaVersion: 'whale-travel-identity.v1', characterId}, null, 2)}\n`, 'utf8')
  await rename(temporary, storePath)
}

async function resolve({characterId, changeCharacter = false, storePath = defaultStore} = {}) {
  const requested = cleanId(characterId)
  if (requested && !catalog.some(item => item.id === requested)) {
    throw new Error(`未知旅行外观：${requested}。可选 ${catalog.map(item => item.id).join(', ')}`)
  }
  const saved = await readSelection(storePath)
  let selected = saved
  let selection = 'unchanged'
  if (changeCharacter) {
    const alternatives = catalog.filter(item => item.id !== saved)
    selected = requested && requested !== saved
      ? requested
      : alternatives[randomInt(alternatives.length)].id
    selection = 'changed'
  } else if (requested && requested !== saved) {
    selected = requested
    selection = 'changed'
  } else if (!saved) {
    selected = 'V046'
    selection = 'new'
  }
  if (selection !== 'unchanged') await writeSelection(storePath, selected)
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
