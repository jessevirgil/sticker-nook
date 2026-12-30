// A set asks for specific free stickers. An activity uses the same events
// as the long-term goals, sometimes counting each room only once.
function set(id, title, items, room) {
  const stickers = items.split(' ')
  return {id, title, stickers, room, target: stickers.length}
}
function activity(id, title, description, icon, event, target, differentRooms = false) {
  return {id, title, description, icon, event, target, differentRooms}
}

const easy = [
  [set('breakfast', 'Berry breakfast', 'pancakes berry'),
    activity('mirror', 'Mirror magic', 'Flip a sticker.', 'flip', 'flipped', 1)],
  [set('pond', 'Pond pals', 'frog duck'),
    activity('little-spin', 'Spin class', 'Use Turn twice.', 'turn', 'turned', 2)],
  [set('storybook', 'Story time', 'books teddy'),
    activity('shrink', 'Tiny treasures', 'Make a sticker smaller.', 'smaller', 'smaller', 1)],
  [set('rain-or-shine', 'Rain or shine', 'cloud sun'),
    activity('fresh-coat', 'Fresh coat', 'Change the wallpaper.', 'palette', 'wallpaper', 1)],
  [set('forest', 'Forest friends', 'hedgehog fox'),
    activity('rearrange', 'Shuffle around', 'Move stickers 3 times.', 'layers', 'moved', 3)],
  [set('midnight', 'Midnight sky', 'moon star'),
    activity('grow', 'Growing up', 'Make a sticker bigger.', 'bigger', 'bigger', 1)],
  [set('birthday', 'Birthday wish', 'cake heart'),
    activity('new-floor', 'Happy feet', 'Change the floor.', 'palette', 'floor', 1)],
  [set('duet', 'Piano duet', 'piano stool'),
    activity('twins', 'Seeing double', 'Make a copy of a sticker.', 'copy', 'copied', 1)],
  [set('green', 'Green thumbs', 'plant cactus'),
    activity('two-stops', 'Out and about', 'Add stickers in 2 different rooms.', 'home', 'placed', 2, true)],
  [set('toy-trip', 'Off to the park', 'wagon ball'),
    activity('snack-time', 'Snack time', 'Add 2 stickers from Kitchen.', 'shop', 'kitchen', 2)],
  [set('tv-time', 'Cartoon time', 'tv pillow'),
    activity('furnish', 'Moving in', 'Add 2 stickers from Furniture.', 'home', 'furniture', 2)],
]

const medium = [
  [set('campout', 'Indoor campout', 'tent lamp bunny', 2),
    activity('little-maker', 'Made by me', 'Save a new furniture design with Make.', 'brush', 'made', 1)],
  [set('patisserie', 'Sweet treats', 'bakery icecream cake', 1),
    activity('size-guide', 'Make it fit', 'Resize stickers 6 times.', 'bigger', 'resized', 6)],
  [set('sailing', 'Sail away', 'boat sun kite', 3),
    activity('change-angle', 'A new angle', 'Use Turn in 3 different rooms.', 'turn', 'turned', 3, true)],
  [set('bedtime', 'Time for bed', 'bed cat moon', 0),
    activity('sketch', 'Paper and pen', 'Draw and save a new sticker.', 'pencil', 'drawn', 1)],
  [set('floor-show', 'Dance party', 'record heart mat', 2),
    activity('paint-tour', 'Color splash', 'Change wallpaper in 2 different rooms.', 'palette', 'wallpaper', 2, true)],
  [set('brunch', 'Slow Sunday', 'pancakes tea dining', 1),
    activity('puzzle-time', 'Piece by piece', 'Finish a picture puzzle.', 'guide', 'puzzle', 1)],
  [set('study', 'Homework hideout', 'desk seat books', 3),
    activity('pets', 'Pet parade', 'Add 6 stickers from Friends.', 'mine', 'friends', 6)],
  [set('spring', 'Spring cleaning', 'daisy window vase', 0),
    activity('flip-trip', 'Switch sides', 'Flip a sticker in 3 different rooms.', 'flip', 'flipped', 3, true)],
  [set('carnival', 'Fun fair', 'slide ballpit wagon', 2),
    activity('floor-tour', 'Floor samples', 'Change the floor in 2 different rooms.', 'palette', 'floor', 2, true)],
  [set('lemons', 'Lemonade stand', 'lemon berry table', 1),
    activity('moving-day', 'Moving day', 'Move stickers in 3 different rooms.', 'home', 'moved', 3, true)],
  [set('fireside', 'By the fire', 'fireplace rocker talllamp', 0),
    activity('gallery', 'Home gallery', 'Add 5 stickers from Walls & rugs.', 'palette', 'walls', 5)],
]

const hard = [
  [set('cat-cafe', 'Kitty café', 'cattree bowls tabby tea cake', 1),
    activity('puzzle-trip', 'Puzzle explorers', 'Finish picture puzzles in 2 different rooms.', 'guide', 'puzzle', 2, true)],
  [set('stargazers', 'Starry sleepover', 'canopy starstand bunny moon star', 0),
    activity('house-painter', 'House painter', 'Change the wallpaper in all 4 rooms.', 'palette', 'wallpaper', 4, true)],
  [set('fairytale', 'Once upon a time', 'castle dragon unicorn rainbow cloud', 2),
    activity('floor-plan', 'Floor planner', 'Change the floor in all 4 rooms.', 'palette', 'floor', 4, true)],
  [set('art-school', 'Art school', 'easel craft art vase seat', 3),
    activity('friend-travel', 'Animal visitors', 'Add a Friends sticker in all 4 rooms.', 'home', 'friends', 4, true)],
  [set('movie-night', 'Movie night', 'tvstand sectional pillow bear icecream', 0),
    activity('fashion', 'Furniture fashion', 'Save 3 different designs with Make.', 'brush', 'made', 3)],
  [set('showtime', 'Talent show', 'piano stool camera heart bird', 2),
    activity('drawing-tour', 'Traveling artist', 'Draw and save a new sticker in 2 different rooms.', 'pencil', 'drawn', 2, true)],
  [set('bakery', 'Bake sale', 'stove sink fridge bakery berry', 1),
    activity('toy-tour', 'Toys everywhere', 'Add a Play sticker in all 4 rooms.', 'home', 'play', 4, true)],
  [set('pet-shop', 'Tiny pet shop', 'aquarium catcave calico dog ball', 3),
    activity('double-feature', 'Double feature', 'Finish 2 picture puzzles.', 'guide', 'puzzle', 2)],
  [set('reading', 'Reading retreat', 'bench cubes books talllamp rug', 0),
    activity('redecorate', 'Decor tour', 'Add a Decor sticker in all 4 rooms.', 'home', 'decor', 4, true)],
  [set('arcade-night', 'Game night', 'arcade claw beanbag panda toybox', 2),
    activity('draw-three', 'Sticker pack', 'Draw and save 3 new stickers.', 'pencil', 'drawn', 3)],
  [set('picnic', 'Woodland picnic', 'squirrel hedgehog fox lemon pancakes', 1),
    activity('kitchen-tour', 'Room service', 'Add a Kitchen sticker in all 4 rooms.', 'home', 'kitchen', 4, true)],
]

// Each row across the three levels has distinct stickers and activities.
// Shift the activity row after each round so the combinations change while
// all six slots still switch to different quests on every refresh.
const levels = [
  {difficulty: 'easy', reward: 15, pairs: easy},
  {difficulty: 'medium', reward: 35, pairs: medium},
  {difficulty: 'hard', reward: 75, pairs: hard},
]

export function questsFor(rotation) {
  const count = easy.length
  const stickers = rotation % count
  const activities = (stickers + Math.floor(rotation / count)) % count
  return levels.flatMap(({difficulty, reward, pairs}) =>
    [pairs[stickers][0], pairs[activities][1]].map(quest => ({...quest, difficulty, reward})))
}
