import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog, furniturePages, groups} from '../dist/catalog.js'
import {Economy, rotationDuration} from '../dist/economy.js'
import {questsFor} from '../dist/quests.js'
import {offers} from '../dist/shop-stock.js'

function player(t, coins = 100) {
  let now = 121 * 800 * rotationDuration + 1234
  t.mock.method(Date, 'now', () => now)
  const saved = new Map([['sticker-nook-economy-v2', JSON.stringify({
    coins, owned: [offers[0].id], progress: {placed: 3}, claimed: ['first-sticker']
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
  return {game: new Economy(), advance: ms => {now += ms}}
}

test('each refresh replaces all six quests with distinct activities and free stickers', () => {
  const pool = new Set()
  for (let i = 0; i < 121; i++) {
    const board = questsFor(i)
    const next = new Set(questsFor(i + 1).map(q => q.id))
    assert.deepEqual(board.map(q => q.reward), [15, 15, 35, 35, 75, 75])
    assert.equal(new Set(board.map(q => q.id)).size, 6)
    assert.equal(new Set(board.filter(q => q.event).map(q => q.event)).size, 3)
    assert.equal(new Set(board.flatMap(q => q.stickers ?? [])).size, 10)
    for (const q of board) {
      pool.add(q.id)
      assert.ok(!next.has(q.id), q.title)
      for (const key of q.stickers ?? []) {
        const {group, shopExclusive} = catalog[key]
        assert.ok(!shopExclusive && groups[group].items.includes(key), key)
        if (!group) assert.ok(furniturePages.some(page => page.items.includes(key)), key)
      }
    }
  }
  assert.equal(pool.size, 66)
})

test('wrong rooms and duplicate stickers give no extra progress, even after a reload', async t => {
  const {game} = player(t)
  const {rotation, quests} = game.questBoard()
  const {stickers, id, room, reward} = quests[4]
  for (const key of stickers) await game.record(['placed'], (room + 1) % 4, key)
  await game.record(['placed'], room, stickers[0])
  await game.record(['placed'], room, stickers[0])
  assert.equal(new Economy().questBoard().quests[4].progress, 1)
  assert.equal((await game.claimQuest(id, rotation)).reason, 'incomplete')
  for (const key of stickers.slice(1)) await game.record(['placed'], room, key)
  assert.equal((await game.claimQuest(id, rotation)).reward, reward)
  assert.equal((await new Economy().claimQuest(id, rotation)).reason, 'claimed')
  assert.equal(new Economy().coins, 100 + reward)
})

test('simultaneous refreshes charge once, preserve existing saves and leave the shop alone', async t => {
  const {game} = player(t, 50)
  const shop = game.shop()
  const {rotation, quests} = game.questBoard()
  await game.record([quests[1].event], 0)
  const results = await Promise.all([game.refreshQuests(rotation), new Economy().refreshQuests(rotation)])
  assert.equal(results.filter(result => result.ok).length, 1)
  const reopened = new Economy()
  assert.equal(reopened.coins, 0)
  assert.deepEqual(reopened.shop(), shop)
  assert.equal(reopened.collection[0].id, offers[0].id)
  assert.ok(reopened.tasks().find(task => task.id === 'first-sticker').claimed)
  assert.equal((await reopened.refreshQuests(rotation + 1)).reason, 'funds')
  assert.equal((await reopened.claimPastQuests()).reward, quests[1].reward)
  assert.equal((await game.claimPastQuests()).reason, 'claimed')
})

test('a timer expiring during confirmation cancels the charge and banks only finished quests', async t => {
  const {game, advance} = player(t)
  const {rotation, endsAt, quests} = game.questBoard()
  await game.record(['placed'], 0, quests[0].stickers[0])
  await game.record([quests[1].event], 0)
  advance(endsAt - Date.now())
  assert.equal((await game.refreshQuests(rotation)).reason, 'questsChanged')
  assert.equal(game.coins, 100)
  assert.equal(game.questBoard().rotation, rotation + 1)
  advance(40 * rotationDuration)
  assert.equal(new Economy().questBoard().savedCoins, quests[1].reward)
  assert.ok(game.questBoard().quests.every(q => !q.progress && !q.claimed))
  await game.claimPastQuests()
  assert.equal(new Economy().coins, 100 + quests[1].reward)
})
