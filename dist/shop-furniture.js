// Each rotation shows a full set of shop-only furniture, with a mix of prices.
export const shopFurniture = [
  // Garden corner
  ['shop-firefly-lantern', 'Firefly lantern', 30, 122],
  ['shop-mushroom-table', 'Mushroom side table', 35, 172],
  ['shop-plant-ladder', 'Tiered plant stand', 55, 164],
  ['shop-picnic-bench', 'Cushioned picnic bench', 75, 245],
  ['shop-beehive-shelf', 'Honeycomb bookshelf', 95, 225],
  ['shop-greenhouse', 'Mini greenhouse cabinet', 120, 227],
  // Playroom
  ['shop-duck-bath', 'Rubber duck tub', 30, 181],
  ['shop-toy-train', 'Ride-on toy train', 40, 208],
  ['shop-dino-rocker', 'Dinosaur rocker', 55, 192],
  ['shop-popcorn-cart', 'Popcorn cart', 75, 186],
  ['shop-rocket-bookcase', 'Rocket bookcase', 85, 172],
  ['shop-pillow-fort', 'Blanket fort', 100, 270],
  // Reading room
  ['shop-knitting-basket', 'Knitting basket', 30, 138],
  ['shop-bubble-aquarium', 'Bubble aquarium', 55, 148],
  ['shop-record-console', 'Record console', 70, 220],
  ['shop-typewriter-desk', 'Typewriter desk', 75, 200],
  ['shop-shell-chaise', 'Seashell chaise', 90, 256],
  ['shop-reading-booth', 'Reading booth', 105, 257],
  // Dream room
  ['shop-cloud-chandelier', 'Cloud chandelier', 35, 141, 'wall', true],
  ['shop-rainbow-rack', 'Rainbow coat rack', 45, 184],
  ['shop-teapot-cart', 'Tea trolley', 55, 172],
  ['shop-cookie-hutch', 'Cookie hutch', 75, 201],
  ['shop-bulb-vanity', 'Light-up vanity', 100, 204],
  ['shop-moon-swing', 'Crescent swing chair', 130, 223],
  // Windows & wall art
  ['shop-flower-frame', 'Pressed-flower oval frame', 35, 92, 'wall'],
  ['shop-cafe-menu', 'Chalkboard café menu', 45, 102, 'wall'],
  ['shop-macrame-hanging', 'Woven macramé wall hanging', 55, 104, 'wall'],
  ['shop-kitten-gallery', 'Kitten portrait gallery trio', 70, 160, 'wall'],
  ['shop-sun-window', 'Stained-glass sun window', 95, 165, 'wall'],
  ['shop-porthole-window', 'Starry porthole window', 110, 205, 'wall'],
  // Wall shelves, bunting & mobiles
  ['shop-fabric-bunting', 'Gingham fabric bunting', 30, 185, 'wall'],
  ['shop-corkboard', 'Postcard corkboard', 45, 148, 'wall'],
  ['shop-teacup-rack', 'Teacup peg-rack shelf', 55, 175, 'wall'],
  ['shop-hanging-pothos', 'Hanging pothos planter', 65, 102, 'wall', true],
  ['shop-crane-mobile', 'Paper-crane & star mobile', 80, 116, 'wall', true],
  ['shop-cuckoo-clock', 'Cuckoo cottage clock', 105, 106, 'wall'],
  // Cozy lighting & glow
  ['shop-candle-trio', 'Beeswax candle trio', 30, 84],
  ['shop-cottage-nightlight', 'Storybook cottage nightlight', 45, 94],
  ['shop-paper-lantern', 'Starry rice-paper lantern', 55, 96, 'wall', true],
  ['shop-snowglobe', 'Glowing cottage snowglobe', 70, 82],
  ['shop-banker-lamp', "Sage banker's desk lamp", 85, 98],
  ['shop-tulip-lamp', 'Stained-glass tulip lamp', 105, 96],
].map(([key, name, price, width, kind = 'object', hanging = false]) => ({key, name, price, width, kind, hanging}))
