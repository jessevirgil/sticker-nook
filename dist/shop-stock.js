import {motifs} from './arrange.js'
import {shopFurniture} from './shop-furniture.js'

export const offers = shopFurniture.map(({key, name, price}) => ({id: key, key, name, price}))

// Resolve these IDs for players who bought the original finishes.
export const legacyOffers = [
  // Garden room
  ['peach-petal-vase', 'vase', 'Peach petal vase', 30, '#ff9e80', '#6ea9a4', 'Flowers', '#fff6e4'],
  ['berry-patch-stool', 'stool', 'Berry patch stool', 40, '#c65a88', '#668d6b', 'Hearts', '#ffe1e9'],
  ['speckled-jade-plant', 'plant', 'Speckled jade plant', 65, '#409476', '#cb9168', 'Dots', '#baeec2'],
  ['pistachio-armchair', 'chair', 'Pistachio armchair', 80, '#a9c96a', '#bd7951', 'Checks', '#f3f6bc'],
  ['bluebell-dressing-table', 'vanity', 'Bluebell dressing table', 100, '#85b8df', '#a077bd', 'Flowers', '#f6edff'],
  ['storybook-dollhouse', 'dollhouse', 'Storybook dollhouse', 120, '#59a7a5', '#c47da9', 'Bows', '#ffd7df'],
  // Stargazing room
  ['mint-book-stack', 'books', 'Mint book stack', 35, '#74c9ac', '#8a69ad', 'Checks', '#dff8dd'],
  ['midnight-cactus', 'cactus', 'Midnight cactus', 45, '#518488', '#555886', 'Stars', '#fef0a6'],
  ['blueberry-record-player', 'record', 'Blueberry record player', 60, '#7d72c8', '#56759e', 'Plain', '#fff8dc'],
  ['moonlight-floor-lamp', 'talllamp', 'Moonlight floor lamp', 70, '#5466a6', '#b183aa', 'Stars', '#ffe791'],
  ['lavender-moon-bed', 'moonbed', 'Lavender moon bed', 125, '#9b82d5', '#6c65ae', 'Stars', '#ffed9c'],
  ['night-sky-canopy', 'canopy', 'Night sky canopy bed', 145, '#5260a6', '#8d6ba8', 'Stars', '#fff3b2'],
  // Candy playroom
  ['confetti-cushion', 'pillow', 'Confetti cushion', 25, '#8bd9f3', '#ed8bd0', 'Dots', '#fdf5a3'],
  ['sunshine-teddy', 'teddy', 'Sunshine teddy', 45, '#f3b54f', '#bf704a', 'Bows', '#fff0c1'],
  ['sherbet-beanbag', 'beanbag', 'Sherbet beanbag', 65, '#ff966b', '#e369a9', 'Dots', '#fff4b1'],
  ['marshmallow-nightstand', 'starstand', 'Marshmallow nightstand', 75, '#ef9bc7', '#e5bb92', 'Hearts', '#fff5f1'],
  ['jellybean-arcade', 'arcade', 'Jellybean arcade', 90, '#c16bd0', '#4c95a1', 'Dots', '#f7cdf6'],
  ['cherry-cloud-couch', 'cloudsofa', 'Cherry cloud couch', 115, '#d6718f', '#e4a36d', 'Hearts', '#ffe4ed'],
  // Reading nook
  ['lemon-drop-lamp', 'lamp', 'Lemon drop lamp', 30, '#ffe16d', '#518f90', 'Stripes', '#fff6d9'],
  ['lilac-blanket-basket', 'basket', 'Lilac blanket basket', 40, '#a087dc', '#efd8b8', 'Stripes', '#f6e3fa'],
  ['bubblegum-cat-bed', 'bowbed', 'Bubblegum cat bed', 55, '#a2b8ef', '#df72af', 'Bows', '#ffe3f8'],
  ['rose-quartz-mirror', 'mirror', 'Rose quartz mirror', 85, '#d474a2', '#b994b9', 'Plain', '#fff8dc'],
  ['honeybee-reading-bench', 'bench', 'Honeybee reading bench', 95, '#f4c857', '#92615a', 'Stripes', '#fff4a9'],
  ['caramel-fireplace', 'fireplace', 'Caramel fireplace', 105, '#c78953', '#deae8a', 'Plain', '#fff8dc']
].map(([id,key,name,price,body,detail,pattern,ink])=>({
  id, key, name, price,
  design:{body,detail,pattern:motifs.indexOf(pattern),ink,marks:[]}
}))
