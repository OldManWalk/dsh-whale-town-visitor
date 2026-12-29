import assert from 'node:assert/strict'
import test from 'node:test'
import {identities,clothes,dyes,wardrobe,chooseOutfit,validOutfit,label,outfitPixels} from '../src/voyage-outfits.js'
import {parseCrossing} from '../src/ferry-cli.js'

test('a new ticket uses Jingjing in her own colours and each control works alone',()=>{
  assert.deepEqual(chooseOutfit(),{identity:'jingjing',dye:'classic'})
  assert.deepEqual(chooseOutfit({identity:'chatgpt'}),{identity:'chatgpt',dye:'classic'})
  assert.deepEqual(chooseOutfit({dye:'mint'}),{identity:'jingjing',dye:'mint'})
  assert.deepEqual(chooseOutfit({clothes:'outing'}),{identity:'jingjing',clothes:'outing',dye:'classic'})
  assert.deepEqual(chooseOutfit({identity:'glm',clothes:'signature'}),{identity:'glm',dye:'classic'})
  assert.equal(wardrobe().styles.length,17)
  assert.match(label(chooseOutfit({identity:'deepseek'})),/女仆/)
  assert.match(label(chooseOutfit({identity:'glm',clothes:'academy'})),/学院/)
  assert.deepEqual(outfitPixels(undefined),[]) // Preserve archived unstyled pictures.
})
test('unknown and non-local paint material is never accepted as a costume',()=>{
  for(const bad of [0,null,'night',[],{},false,'../','R046','http://localhost/texture.png','/unavailable-layer.png','__proto__','constructor']){
    assert.equal(chooseOutfit({clothes:bad}),null)
    const o={identity:'glm',dye:'classic',clothes:bad}
    if(bad!=='night')assert.equal(chooseOutfit({dye:bad}),null)
    assert.equal(validOutfit(o),false)
    assert.throws(()=>outfitPixels(o))
  }
  for(const bad of [{...chooseOutfit(),sheet:'local'},{identity:'jingjing'},Object.create(chooseOutfit())]){
    assert.equal(validOutfit(bad),false)
    assert.throws(()=>label(bad))
  }
  assert.equal(parseCrossing(['ferry','book','--clothes','sailor','--clothes','outing']),null)
  assert.equal(parseCrossing(['ferry','status','--clothes','signature']),null)
  assert.equal(parseCrossing(['ferry','receipt','--clothes','signature']),null)
})
test('all 272 local outfit parameters round trip without a user image or per-body colour shift',()=>{
  const seen=new Set(), labels=new Set()
  for(const identity of identities){
    const base=outfitPixels(chooseOutfit({identity})).filter(([,y])=>y<15)
    for(const garment of clothes)for(const dye of dyes){
      const opt={identity,clothes:garment,dye}
      const o=chooseOutfit(opt)
      assert.ok(validOutfit(o))
      assert.ok(Buffer.byteLength(JSON.stringify(o))<=85)
      assert.deepEqual(chooseOutfit(parseCrossing(['ferry','book','--identity',identity,'--clothes',garment,'--dye',dye]).values),o)
      const cells=outfitPixels(o),stamp=new Set()
      assert.deepEqual(cells.filter(([,y])=>y<15),base)
      for(const [x,y,ink] of cells){
        assert.match(ink,/^#[0-9a-f]{6}$/)
        assert.ok(x>=0&&x<24&&y>=0&&y<24)
        assert.ok(y<8||y>=15||x<7||x>17)
        stamp.add(y*24+x)
      }
      assert.equal(stamp.size,cells.length)
      seen.add(JSON.stringify(cells))
      labels.add(label(o))
    }
  }
  assert.equal(seen.size,272)
  assert.equal(labels.size,272)
})
test('the public picker cannot overwrite the internal catalogue',()=>{
  const options=wardrobe()
  options.defaults.identity='unknown'
  options.clothes.length=0
  options.styles[0].colors[0].title='changed'
  assert.equal(wardrobe().defaults.identity,'jingjing')
  assert.equal(wardrobe().clothes.length,4)
  assert.notEqual(wardrobe().styles[0].colors[0].title,'changed')
})
