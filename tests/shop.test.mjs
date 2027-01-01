import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {catalog} from '../dist/catalog.js'
import {canTurn} from '../dist/arrange.js'
import {Economy, rotationDuration} from '../dist/economy.js'
import {shopFurniture} from '../dist/shop-furniture.js'
import {offers} from '../dist/shop-stock.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(root, 'dist')

test('every shop decoration has catalog metadata, WebP artwork and a service worker entry', () => {
  const sw = fs.readFileSync(path.join(distDir, 'sw.js'), 'utf8')
  assert.equal(shopFurniture.length % 6, 0)
  assert.equal(offers.length, shopFurniture.length)

  for (const item of shopFurniture) {
    const entry = catalog[item.key]
    assert.ok(entry, `missing catalog entry for ${item.key}`)
    assert.equal(entry.shopExclusive, true, item.key)
    assert.equal(entry.kind, item.kind, item.key)
    assert.equal(entry.group, item.kind === 'wall' || item.kind === 'rug' ? 2 : 0, item.key)
    const rel = `art/${item.key}.webp`
    assert.ok(fs.existsSync(path.join(distDir, rel)), `missing ${rel}`)
    assert.ok(sw.includes(`"${rel}"`), `${rel} missing from dist/sw.js`)
  }
})

test('Pack 1 Windows & wall art rotation is registered as wall stickers without rear frames', () => {
  const wallKeys = [
    'shop-flower-frame',
    'shop-cafe-menu',
    'shop-macrame-hanging',
    'shop-kitten-gallery',
    'shop-sun-window',
    'shop-porthole-window',
  ]
  const slice = offers.slice(24, 30)
  assert.deepEqual(slice.map(o => o.key), wallKeys)
  for (const key of wallKeys) {
    assert.equal(catalog[key].kind, 'wall', key)
    assert.equal(catalog[key].hanging, false, key)
    assert.equal(canTurn(key), false, `${key} should use 2-way flip instead of 4-way rear turn`)
  }
})

test('Packs 2 and 3 set hanging flags and rotate cleanly through shelves 5 and 6', () => {
  const pack2 = offers.slice(30, 36).map(o => o.key)
  const pack3 = offers.slice(36, 42).map(o => o.key)
  assert.deepEqual(pack2, [
    'shop-fabric-bunting',
    'shop-corkboard',
    'shop-teacup-rack',
    'shop-hanging-pothos',
    'shop-crane-mobile',
    'shop-cuckoo-clock',
  ])
  assert.deepEqual(pack3, [
    'shop-candle-trio',
    'shop-cottage-nightlight',
    'shop-paper-lantern',
    'shop-snowglobe',
    'shop-banker-lamp',
    'shop-tulip-lamp',
  ])
  for (const key of ['shop-cloud-chandelier', 'shop-hanging-pothos', 'shop-crane-mobile', 'shop-paper-lantern']) {
    assert.equal(catalog[key].kind, 'wall', key)
    assert.equal(catalog[key].hanging, true, key)
  }
  for (const key of ['shop-candle-trio', 'shop-cottage-nightlight', 'shop-snowglobe', 'shop-banker-lamp', 'shop-tulip-lamp']) {
    assert.equal(catalog[key].kind, 'object', key)
    assert.equal(catalog[key].hanging, false, key)
  }
})

test('shop rotates through all twelve sets and allows purchasing new packs', async t => {
  let now = 4 * rotationDuration + 5000
  t.mock.method(Date, 'now', () => now)
  const saved = new Map([['sticker-nook-economy-v3', JSON.stringify({
    coins: 500, owned: [], progress: {}, claimed: [],
    shop: {startsAt: 0, rotation: 0},
  })]])
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  }})
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  })

  const game = new Economy()
  const shelf = game.shop()
  assert.equal(shelf.rotation, 4)
  assert.equal(shelf.offers[0].id, 'shop-flower-frame')
  assert.equal(shelf.offers[5].id, 'shop-porthole-window')

  const buy = await game.buyDecoration('shop-sun-window', shelf.rotation)
  assert.equal(buy.ok, true)
  assert.equal(game.coins, 500 - 95)
  assert.ok(new Economy().collection.some(item => item.id === 'shop-sun-window'))

  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-fabric-bunting')
  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-candle-trio')
  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-watering-can')
  assert.equal(game.shop().offers[5].id, 'shop-fiddle-fig')
  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-honey-pot')
  assert.equal(game.shop().offers[5].id, 'shop-espresso-machine')
  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-paint-jar')
  assert.equal(game.shop().offers[5].id, 'shop-acoustic-guitar')
  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-floor-pouf')
  assert.equal(game.shop().offers[4].id, 'shop-cloud-rug')
  assert.equal(game.shop().offers[5].id, 'shop-bear-rug')
  for (const rugKey of ['shop-cloud-rug', 'shop-bear-rug']) {
    assert.equal(catalog[rugKey].kind, 'rug', rugKey)
    assert.equal(catalog[rugKey].group, 2, rugKey)
  }
  now += rotationDuration
  assert.equal(game.shop().offers[0].id, 'shop-piggy-bank')
  assert.equal(game.shop().offers[5].id, 'shop-birdcage')
  assert.equal(offers.length, 72)
})
