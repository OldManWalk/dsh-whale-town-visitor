import test from 'node:test'
import assert from 'node:assert/strict'
import {storeTool} from '../install-web.mjs'

test('new profiles and both verified store layouts select the matching manager',()=>{
  assert.equal(storeTool(null).version,'12.26.0')
  const win='layoutVersion: 5\r\npackageManager: pnpm@10.28.2\r\nstoreDir: D:\\Town root\\pnpm\\v10\r\n'
  assert.equal(storeTool(win).version,'10.28.2')
  assert.equal(storeTool("storeDir: '/home/test/pnpm/v11/'\npackageManager: pnpm@11.2.1").bin,'pnpm.mjs')
  const json=JSON.stringify({packageManager:'pnpm@12.26.0',storeDir:'D:\\Town root\\v11'},null,2)
  assert.equal(storeTool(json).version,'12.26.0')
})

test('unknown, partial and contradictory manifests cannot select an arbitrary package',()=>{
  for(const input of ['', '[]','{}','{', '{}\nstoreDir: /v11','packageManager: pnpm@12.9.0',
    'storeDir: D:\\pnpm\\v10\npackageManager: pnpm@12.9.1',
    'storeDir: /v11\npackageManager: pnpm@10.1.0',
    'storeDir: /v11\npackageManager: pnpm@13.0.0',
    'storeDir: /v11\npackageManager: pnpm@12.1.0-rc.3',
    'storeDir: /v11\npackageManager: pnpm@12.9.1 && exit',
    'storeDir: /v11\n  packageManager: pnpm@12.9.1',
    'storeDir: /v11-extra\npackageManager: pnpm@11.2.0',
    '{"packageManager":[],"storeDir":null}'])
    assert.equal(storeTool(input),null)
})
