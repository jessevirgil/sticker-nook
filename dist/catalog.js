import {collections} from './furniture.js'
import {shopFurniture} from './shop-furniture.js'

// Positions use a 1000 × 840 drawing surface. The width is measured before
// the projection onto a wall. A negative scale mirrors a sticker.
export const groups = [
  ['Furniture', 'sofa', '#ffb7ad', 'bed sofa shelf chair table drawers desk seat closet piano horse stool'],
  ['Decor', 'plant', '#c1e6ad', 'plant lamp cat vase teddy books talllamp pillow record tv cactus basket'],
  ['Walls & rugs', 'window', '#ffe19b', 'window clock ledge art wreath hat rainbow cloud moon daisy rug mat'],
  ['Kitchen', 'cake', '#fbc5d6', 'fridge stove sink bakery dining hutch cake tea pancakes lemon berry icecream'],
  ['Friends', 'bunny', '#bcdff9', 'bunny bear kitten duck frog fox hedgehog dog bird elephant panda squirrel'],
  ['Play', 'star', '#d9c4f4', 'tent ball boat unicorn dragon castle wagon camera kite heart star sun']
].map(([name,icon,color,items]) => ({name,icon,color,items:items.split(' ')}))

const labels = [
  'Gingham bed|Peach sofa|Bookshelf|Green armchair|Coffee table|Nightstand|Writing desk|Pink chair|Wardrobe|Piano|Rocking horse|Flower stool',
  'Leafy plant|Table lamp|Sleeping cat|Daisies|Teddy bear|Books|Floor lamp|Cushion|Record player|Television|Succulent|Blanket basket',
  'Window|Clock|Wall shelf|Painting|Wreath|Straw hat|Rainbow|Cloud|Moon|Flower rug|Braided rug|Striped rug',
  'Fridge|Stove|Sink|Cake counter|Dining table|Hutch|Strawberry cake|Cup of tea|Pancakes|Lemonade|Strawberries|Ice cream',
  'Bunny|Bear|Kitten|Duck|Frog|Fox|Hedgehog|Puppy|Bird|Elephant|Panda|Squirrel',
  'Tent|Ball|Sailboat|Unicorn|Dragon|Castle|Wagon|Camera|Kite|Balloons|Shooting star|Sun'
]
const widths = [
  [332,310,184,173,183,135,220,103,175,238,161,111],
  [135,78,128,69,92,71,122,123,112,135,60,120],
  [204,86,165,117,107,87,154,100,83,355,371,406],
  [173,154,172,216,202,219,74,52,82,65,65,54],
  [112,120,110,84,88,112,93,110,80,132,110,102],
  [254,64,81,130,133,180,156,65,101,87,110,94]
]
const wallKeys = ['window','clock','ledge','art','wreath','hat']
const rugs = ['daisy','rug','mat']
export const catalog = {}
groups.forEach((g, group) => g.items.forEach((key, index) => {
  const kind = wallKeys.includes(key) ? 'wall' : rugs.includes(key) ? 'rug' : 'object'
  catalog[key] = {name: labels[group].split('|')[index], width: widths[group][index], group, kind}
}))
export const furniturePages=[{name:'Furniture',items:groups[0].items.slice()}]
for(const [name,entries] of collections){
  const items=entries.map(([key])=>key)
  furniturePages.push({name,items})
  groups[0].items.push(...items)
  for(const [key,label,width,facing='right'] of entries){
    catalog[key]={name:label,width,group:0,kind:'object',facing}
  }
}

for (const {key, name, width, kind, hanging = false} of shopFurniture) {
  catalog[key] = {name, width, kind, group: kind === 'wall' || kind === 'rug' ? 2 : 0, facing: 'right',
    hanging: Boolean(hanging), shopExclusive: true}
}

export const themes = [
  ['Peach blossom','#ffe1cc','#fff1d4','#ed8e80','#a5bc6d'],
  ['Mint garden','#bde0c5','#e4efd0','#fcfcdd','#70a894'],
  ['Bluebell','#c4dbef','#e5f3fa','#fffdf0','#769fcd'],
  ['Lilac dream','#d8c5ea','#f6e6ff','#fffdf0','#bd91cf'],
  ['Strawberry','#f8bdca','#ffe1e4','#fffbdd','#c97f8c'],
  ['Vanilla','#ffe4a4','#fff2ca','#ffffff','#ecb15f']
]
export const floors = [
  ['Honey','#f6c78c','#ac6334','#e59958'],
  ['Birch','#ffe3bf','#c58353','#f3b87d'],
  ['Walnut','#ca855d','#824534','#b36037'],
  ['Rosewood','#ebaa93','#9d5450','#d6846e']
]
export function piece([key,x,y,s=1]) {
  return {key,x,y,scale:Math.abs(s),flip:s<0}
}
export const rooms = [
  { name:'Cozy Bedroom', theme:0, floor:0,
    start:[
      ['window',255,288],['clock',437,142,.9],['ledge',736,290,1.04],
      ['daisy',536,576,1.08],['shelf',570,314,-1],['bed',288,451],
      ['drawers',421,362,.85],['lamp',422,281,.9],
      ['chair',739,468,-1.03],['plant',875,459,.91],
      ['table',581,538,.86],['vase',578,478,.84],['cat',443,619],['books',640,609,.95]
    ],
    puzzle:[['window',272,295],['art',710,239,-1.1],['rug',520,562],['bed',290,446],['closet',595,310,-1],['plant',848,460],['cat',508,569],['stool',690,575]] },
  { name:'Little Café', theme:1, floor:1,
    start:[['window',295,277],['clock',656,204,-1],['hutch',570,323,-1],['bakery',308,452],['dining',649,494],['cake',644,402],['seat',500,541],['plant',850,455]],
    puzzle:[['window',730,293],['fridge',180,392],['stove',330,340],['sink',463,300],['dining',610,517],['pancakes',610,431],['seat',452,560],['plant',851,465]] },
  { name:'Playroom', theme:3, floor:1,
    start:[['rainbow',497,159,1.25],['mat',497,556],['tent',259,440],['teddy',459,539],['ball',587,618]],
    puzzle:[['rainbow',474,160,1.2],['mat',498,545],['tent',257,428],['horse',731,433,-1.25],['bunny',435,491],['ball',580,589],['teddy',388,610],['heart',832,289]] },
  { name:'My Studio', theme:2, floor:0, start:[],
    puzzle:[['art',231,284,1.2],['ledge',676,211],['desk',319,394],['seat',382,476,-1],['piano',709,406,-1],['stool',635,511],['plant',139,466],['kitten',507,620]] }
]
export function freshRoom(room) {
  return {theme:room.theme, floor:room.floor, items:room.start.map(piece)}
}
