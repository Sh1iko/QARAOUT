import test from 'node:test'
import assert from 'node:assert/strict'
import { Profile, reward } from '../src/profile.ts'

test('Rewards scale by sector and mode and optional log adds 15',()=>{
  assert.equal(reward(0,0,false),35)
  assert.equal(reward(1,1,false),65)
  assert.equal(reward(2,2,true),110)
})

test('Each technician keeps independent unlocks, inventory and purchased outfits',()=>{
  const storage = new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key)??null,
    setItem:(key,value)=>storage.set(key,value)
  }})
  try{
    const a=new Profile('Шыңғыс')
    assert.equal(a.buy('cells'),false)
    assert.equal(a.complete(0,1,true),70)
    assert.equal(a.buy(1),true)
    assert.equal(a.buy('cells'),true)
    assert.equal(a.buy('lures'),true)
    assert.equal(a.buy(0),true)
    assert.equal(a.buy(1),true)
    assert.equal(a.tokens,5)
    assert.equal(a.buy(3),false)
    const b=new Profile('шыңғыс')
    assert.deepEqual([b.opened,b.next,b.lures,b.cells,b.skin,b.tokens],[1,1,2,2,1,5])
    assert.equal(new Profile('Алмас').opened,0)
    b.complete(1,0,false)
    b.complete(2,0,false)
    const c=new Profile('Шыңғыс')
    assert.deepEqual([c.opened,c.next,c.done],[2,0,true])
  }finally{delete globalThis.localStorage}
})
