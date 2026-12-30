import {rooms} from './catalog.js'
import {offers,legacyOffers} from './shop-stock.js'
import {questsFor} from './quests.js'

// Older tabs write a wallet without quests. Read it once, then keep all
// rewards, spending and progress together in the upgraded save.
export const economyKey = 'sticker-nook-economy-v3'
export const refreshPrice = 50
export const rotationDuration = 6 * 60 * 60 * 1000

const taskGroups = {
  easy: [
    ['first-sticker', 'First sticker', 'Add a sticker to a room.', 'placed', 1, 10],
    ['three-stickers', 'Getting cozy', 'Add 3 stickers.', 'placed', 3, 12],
    ['first-move', 'Just right', 'Move a sticker in your room.', 'moved', 1, 10],
    ['first-turn', 'Turn it around', 'Use Turn on a sticker.', 'turned', 1, 10],
    ['first-wall', 'New wallpaper', 'Change the wallpaper in a room.', 'wallpaper', 1, 12],
    ['first-floor', 'Fresh floor', 'Change the floor in a room.', 'floor', 1, 12],
    ['first-furniture', 'Take a seat', 'Add 2 furniture stickers.', 'furniture', 2, 15],
    ['first-decor', 'Little details', 'Add 2 stickers from Decor.', 'decor', 2, 15],
    ['first-friend', 'A new friend', 'Add a sticker from Friends.', 'friends', 1, 10],
    ['room-hopper', 'Room hopper', 'Visit 2 different rooms.', 'visited', 2, 15],
    ['first-drawing', 'First doodle', 'Draw and save your own sticker.', 'drawn', 1, 20],
    ['daily-stickers', 'A little decorating', 'Add 5 stickers today.', 'placed', 5, 18, true],
  ],
  medium: [
    ['twelve-stickers', 'At home', 'Add 12 stickers.', 'placed', 12, 35],
    ['six-moves', 'Room arranger', 'Move 6 stickers.', 'moved', 6, 30],
    ['six-turns', 'See every side', 'Use Turn 6 times.', 'turned', 6, 30],
    ['wall-and-rugs', 'From wall to floor', 'Add 5 stickers from Walls & rugs.', 'walls', 5, 35],
    ['cafe-snacks', 'Café snacks', 'Add 6 stickers from Kitchen.', 'kitchen', 6, 35],
    ['playtime', 'Playtime', 'Add 6 stickers from Play.', 'play', 6, 35],
    ['first-design', 'Furniture designer', 'Save a design in the furniture maker.', 'made', 1, 35],
    ['first-puzzle', 'Puzzle solver', 'Finish a picture puzzle.', 'puzzle', 1, 45],
    ['two-rooms', 'Cozy corners', 'Add stickers in 2 different rooms.', 'decorated', 2, 40],
    ['three-drawings', 'Sticker artist', 'Draw and save 3 stickers.', 'drawn', 3, 50],
    ['eight-decor', 'Finishing touches', 'Add 8 stickers from Decor.', 'decor', 8, 40],
    ['daily-rooms', 'Make room', 'Move 8 stickers today.', 'moved', 8, 38, true],
  ],
  hard: [
    ['thirty-five-stickers', 'Room makeover', 'Add 35 stickers.', 'placed', 35, 75],
    ['seventy-stickers', 'Sticker collector', 'Add 70 stickers.', 'placed', 70, 115],
    ['twenty-moves', 'Layout expert', 'Move 20 stickers.', 'moved', 20, 75],
    ['fifteen-turns', 'All the angles', 'Use Turn 15 times.', 'turned', 15, 70],
    ['big-furniture', 'Furniture showroom', 'Add 20 furniture stickers.', 'furniture', 20, 90],
    ['animal-party', 'Animal party', 'Add 16 stickers from Friends.', 'friends', 16, 80],
    ['four-rooms', 'Whole house', 'Add a sticker in each of the 4 rooms.', 'decorated', 4, 85],
    ['six-drawings', 'Sticker studio', 'Draw and save 6 stickers.', 'drawn', 6, 100],
    ['five-designs', 'Design collection', 'Save 5 designs in the furniture maker.', 'made', 5, 95],
    ['three-puzzles', 'Puzzle pro', 'Finish 3 picture puzzles.', 'puzzle', 3, 85],
    ['all-puzzle-rooms', 'Picture puzzle tour', 'Finish the picture puzzle in each of the 4 rooms.', 'puzzleRooms', 4, 125],
    ['daily-puzzles', 'Puzzle pair', 'Finish 2 picture puzzles today.', 'puzzle', 2, 75, true],
  ],
}
const tasks = Object.entries(taskGroups).flatMap(([difficulty, list]) =>
  list.map(([id, title, description, metric, target, reward, daily = false]) =>
    ({id, title, description, metric, target, reward, daily, difficulty})))
const byTask = new Map(tasks.map(task => [task.id, task]))
const byOffer = new Map([...legacyOffers, ...offers].map(offer => [offer.id, offer]))
const stockSize = 6
const shelves = Math.ceil(offers.length / stockSize)
const roomMetrics = ['visited', 'decorated', 'puzzleRooms']
const counters = [...new Set(tasks.map(task => task.metric))].filter(metric => !roomMetrics.includes(metric))
const dailyCounters = [...new Set(tasks.filter(task => task.daily).map(task => task.metric))]
const isCount = value => Number.isSafeInteger(value) && value >= 0
const strings = (value, accepts) => Array.isArray(value) ? [...new Set(value.filter(accepts))] : []
const counts = (value, keys) => Object.fromEntries(keys.map(key => [key, isCount(value?.[key]) ? value[key] : 0]))
const roomList = value => Array.isArray(value) ? [...new Set(value.filter(index => Number.isInteger(index) && rooms[index]))] : []

function day(now) {
  const date = new Date(now)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')
}
function shopOffers(rotation) {
  const start = (rotation % shelves) * stockSize
  return offers.slice(start, start + stockSize)
}
function nextShelf(rotation, owned) {
  for (let offset = 1; offset < shelves; offset++) {
    if (shopOffers(rotation + offset).some(offer => !owned.includes(offer.id))) return rotation + offset
  }
  return null
}
function shopWindow(state, now) {
  const elapsed = Math.floor(Math.max(0, now - state.shop.startsAt) / rotationDuration)
  return {rotation: state.shop.rotation + elapsed, endsAt: state.shop.startsAt + (elapsed + 1) * rotationDuration}
}
function newBoard(rotation, endsAt, savedCoins = 0) {
  return {rotation, endsAt, savedCoins, progress: {}, claimed: []}
}
function questCards(board) {
  return questsFor(board.rotation).map(quest => {
    const value = board.progress[quest.id]
    const checks = Array.isArray(value) ? value : []
    const progress = Array.isArray(value) ? checks.length : value
    return {...quest, checks, progress: progress ?? 0, claimed: board.claimed.includes(quest.id)}
  })
}
function replaceBoard(board, rotation, endsAt) {
  let coins = board.savedCoins
  for (const quest of questCards(board)) {
    if (!quest.claimed && quest.progress === quest.target) coins += quest.reward
  }
  return newBoard(rotation, endsAt, coins)
}
function currentBoard(board, now) {
  if (now < board.endsAt) return board
  // Only the last played set can contain earned rewards, even after days away.
  const turns = 1 + Math.floor((now - board.endsAt) / rotationDuration)
  return replaceBoard(board, board.rotation + turns, board.endsAt + turns * rotationDuration)
}
function readBoard(saved, now) {
  if (!isCount(saved?.rotation) || !isCount(saved.endsAt)) {
    const rotation = Math.floor(now / rotationDuration)
    return newBoard(rotation, (rotation + 1) * rotationDuration)
  }
  const board = newBoard(saved.rotation, saved.endsAt, isCount(saved.savedCoins) ? saved.savedCoins : 0)
  for (const {id, stickers, differentRooms, target} of questsFor(board.rotation)) {
    const value = saved.progress?.[id]
    if (stickers) board.progress[id] = strings(value, key => stickers.includes(key))
    else if (differentRooms) board.progress[id] = roomList(value).slice(0, target)
    else if (isCount(value)) board.progress[id] = Math.min(value, target)
    if (Array.isArray(saved.claimed) && saved.claimed.includes(id)) board.claimed.push(id)
  }
  return currentBoard(board, now)
}
function recordQuests(board, events, roomIndex, stickerKey) {
  let completed = 0
  for (const quest of questCards(board)) {
    if (quest.claimed || quest.progress === quest.target) continue
    if (quest.stickers) {
      if (!events.includes('placed') || !quest.stickers.includes(stickerKey)) continue
      if (quest.room !== undefined && quest.room !== roomIndex) continue
      if (quest.checks.includes(stickerKey)) continue
      board.progress[quest.id] = [...quest.checks, stickerKey]
    } else {
      if (!events.includes(quest.event)) continue
      if (quest.differentRooms) {
        if (!Number.isInteger(roomIndex) || !rooms[roomIndex] || quest.checks.includes(roomIndex)) continue
        board.progress[quest.id] = [...quest.checks, roomIndex]
      } else board.progress[quest.id] = quest.progress + 1
    }
    if (quest.progress + 1 === quest.target) completed++
  }
  return completed
}
function normalize(data, now) {
  const today = day(now)
  const daily = data?.daily?.day === today ? data.daily : null
  return {
    coins: isCount(data?.coins) ? data.coins : 0,
    owned: strings(data?.owned, id => byOffer.has(id)),
    claimed: strings(data?.claimed, id => byTask.has(id) && !byTask.get(id).daily),
    progress: counts(data?.progress, counters),
    rooms: Object.fromEntries(roomMetrics.map(metric => [metric, roomList(data?.rooms?.[metric])])),
    daily: {day: today, progress: counts(daily?.progress, dailyCounters),
      claimed: strings(daily?.claimed, id => byTask.get(id)?.daily)},
    quests: readBoard(data?.quests, now),
    shop: {
      startsAt: isCount(data?.shop?.startsAt) ? data.shop.startsAt : 0,
      rotation: isCount(data?.shop?.rotation) ? data.shop.rotation : 0,
    },
  }
}
function progressFor(state, task) {
  if (task.daily) return state.daily.progress[task.metric]
  return state.rooms[task.metric]?.length ?? state.progress[task.metric]
}
function claimedBy(state, task) {
  return task.daily ? state.daily.claimed : state.claimed
}

export class Economy {
  constructor() {
    this.state = this.read() ?? normalize(null, Date.now())
  }
  read() {
    try {
      const stored = localStorage.getItem(economyKey) ?? localStorage.getItem('sticker-nook-economy-v2')
        ?? localStorage.getItem('sticker-nook-economy-v1')
      return normalize(JSON.parse(stored), Date.now())
    } catch (error) {
      return error instanceof SyntaxError ? normalize(null, Date.now()) : null
    }
  }
  sync() {
    this.state = this.read() ?? normalize(this.state, Date.now())
  }
  get coins() { return this.state.coins }
  get collection() { return this.state.owned.map(id => byOffer.get(id)) }
  decoration(id) { return this.state.owned.includes(id) ? byOffer.get(id) : undefined }
  tasks() {
    const state = this.state.daily.day === day(Date.now()) ? this.state : normalize(this.state, Date.now())
    return tasks.map(task => ({...task, progress: Math.min(task.target, progressFor(state, task)),
      claimed: claimedBy(state, task).includes(task.id)}))
  }
  questBoard() {
    const board = currentBoard(this.state.quests, Date.now())
    const {rotation, endsAt, savedCoins} = board
    return {rotation, endsAt, savedCoins, quests: questCards(board)}
  }
  shop() {
    const {rotation, endsAt} = shopWindow(this.state, Date.now())
    return {rotation, endsAt, canRefresh: nextShelf(rotation, this.state.owned) !== null,
      offers: shopOffers(rotation).map(offer => ({...offer, owned: this.state.owned.includes(offer.id)}))}
  }
  // A single stored value keeps charges, claims and purchases together. The
  // lock serializes read/modify/write when the game is open in several tabs.
  async update(change) {
    const apply = () => {
      const state = this.read()
      if (!state) return {ok: false, reason: 'storage'}
      const result = change(state)
      if (!result.ok) {
        this.state = state
        return result
      }
      try {
        localStorage.setItem(economyKey, JSON.stringify(state))
      } catch {
        return {ok: false, reason: 'storage'}
      }
      this.state = state
      return result
    }
    if (globalThis.navigator?.locks) {
      try {
        return await navigator.locks.request(economyKey, apply)
      } catch {
        return {ok: false, reason: 'storage'}
      }
    }
    return apply()
  }
  record(events, roomIndex, stickerKey) {
    return this.update(state => {
      for (const event of events) {
        if (Object.hasOwn(state.progress, event)) state.progress[event]++
        if (Object.hasOwn(state.daily.progress, event)) state.daily.progress[event]++
      }
      if (Number.isInteger(roomIndex) && rooms[roomIndex]) {
        for (const [event, metric] of [['visited', 'visited'], ['placed', 'decorated'], ['puzzle', 'puzzleRooms']]) {
          if (events.includes(event) && !state.rooms[metric].includes(roomIndex)) state.rooms[metric].push(roomIndex)
        }
      }
      return {ok: true, completed: recordQuests(state.quests, events, roomIndex, stickerKey)}
    })
  }
  claimQuest(id, expectedRotation) {
    return this.update(state => {
      const board = state.quests
      if (board.rotation !== expectedRotation) return {ok: false, reason: 'questsChanged'}
      const quest = questCards(board).find(item => item.id === id)
      if (!quest || quest.progress < quest.target) return {ok: false, reason: 'incomplete'}
      if (quest.claimed) return {ok: false, reason: 'claimed'}
      board.claimed.push(id)
      state.coins += quest.reward
      return {ok: true, reward: quest.reward}
    })
  }
  claimPastQuests() {
    return this.update(state => {
      const reward = state.quests.savedCoins
      if (!reward) return {ok: false, reason: 'claimed'}
      state.quests.savedCoins = 0
      state.coins += reward
      return {ok: true, reward}
    })
  }
  refreshQuests(expectedRotation) {
    return this.update(state => {
      const board = state.quests
      if (board.rotation !== expectedRotation) return {ok: false, reason: 'questsChanged'}
      if (state.coins < refreshPrice) return {ok: false, reason: 'funds'}
      state.quests = replaceBoard(board, board.rotation + 1, Date.now() + rotationDuration)
      state.coins -= refreshPrice
      return {ok: true}
    })
  }
  claimTask(id) {
    return this.update(state => {
      const task = byTask.get(id)
      if (!task || progressFor(state, task) < task.target) return {ok: false, reason: 'incomplete'}
      const claimed = claimedBy(state, task)
      if (claimed.includes(id)) return {ok: false, reason: 'claimed'}
      claimed.push(id)
      state.coins += task.reward
      return {ok: true, reward: task.reward}
    })
  }
  buyDecoration(id, expectedRotation) {
    return this.update(state => {
      const {rotation} = shopWindow(state, Date.now())
      if (rotation !== expectedRotation) return {ok: false, reason: 'rotated'}
      const item = shopOffers(rotation).find(offer => offer.id === id)
      if (!item) return {ok: false, reason: 'rotated'}
      if (state.owned.includes(id)) return {ok: false, reason: 'owned'}
      if (state.coins < item.price) return {ok: false, reason: 'funds'}
      state.owned.push(id)
      state.coins -= item.price
      return {ok: true}
    })
  }
  refreshShop(expectedRotation) {
    return this.update(state => {
      const now = Date.now()
      const {rotation} = shopWindow(state, now)
      if (rotation !== expectedRotation) return {ok: false, reason: 'rotated'}
      const next = nextShelf(rotation, state.owned)
      if (next === null) return {ok: false, reason: 'empty'}
      if (state.coins < refreshPrice) return {ok: false, reason: 'funds'}
      state.shop = {startsAt: now, rotation: next}
      state.coins -= refreshPrice
      return {ok: true}
    })
  }
}
