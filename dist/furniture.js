// Each page is a complete tray (3 × 4 or 4 × 3). Stable keys let old
// rooms keep referring to exactly the same stickers after a catalog update.
export const collections = [
  ['Couches', [
    ['sectional','Daisy corner couch',335],
    ['cloudsofa','Sunshine cloud couch',281],
    ['lilacsofa','Lilac heart couch',305],
    ['rattan','Wicker loveseat',275],
    ['berrysofa','Strawberry couch',276],
    ['sunsetsofa','Golden star couch',312],
    ['flowertable','Daisy coffee table',158],
    ['rocker','Rocking chair',142,'left'],
    ['tvstand','TV and console',236],
    ['fireplace','Stone fireplace',215],
    ['sidetable','Oak side table',114],
    ['cubes','Little library',196]
  ]],
  ['Beds', [
    ['canopy','Star canopy bed',312],
    ['bunk','Bunk beds',303],
    ['daisybed','Green daisy bed',308],
    ['berrybed','Strawberry bed',308],
    ['cloudbed','Rainbow cloud bed',323],
    ['honeybed','Honey bear bed',339],
    ['starstand','Lilac nightstand',123],
    ['vanity','Daisy dressing table',203],
    ['mintchest','Mint dresser',167],
    ['mirror','Standing mirror',133],
    ['dresses','Dress wardrobe',210],
    ['bench','Reading bench',201]
  ]],
  ['Cat corner', [
    ['catcave','Blue kitten cave',161],
    ['bowbed','Pink gingham cat bed',161],
    ['fishbed','Wicker cat bed',159],
    ['mushroom','Mushroom cat house',169],
    ['bananabed','Banana cat bed',159],
    ['moonbed','Moon cat bed',166],
    ['cattree','Kitty climbing tower',177],
    ['bowls','Food and water bowls',108],
    ['scratcher','Cactus scratching post',98],
    ['snow','Sleeping white kitten',85],
    ['tabby','Sleeping tabby kitten',85],
    ['calico','Sleeping calico kitten',85]
  ]],
  ['Playroom', [
    ['slide','Indoor slide',240],
    ['toybox','Bunny toy chest',147],
    ['dollhouse','Tiny dollhouse',170,'left'],
    ['easel','Painting easel',147],
    ['craft','Craft table',178],
    ['beanbag','Star beanbag',151,'left'],
    ['aquarium','Goldfish tank',174],
    ['claw','Plushie claw machine',160],
    ['swing','Hanging egg chair',189,'left'],
    ['ballpit','Flower ball pit',245],
    ['arcade','Star arcade machine',154],
    ['pinkpc','Kitty computer desk',196]
  ]]
]

// Locations of cushions relative to each illustration's center. Kittens
// are separate stickers, free to move again as soon as they are placed.
const cushions={
  catcave:[.154,.19,.45], bowbed:[.008,-.086,.61], fishbed:[-.045,.015,.57],
  mushroom:[.095,.2,.44], bananabed:[.095,.032,.51], moonbed:[.11,.075,.53]
}
// Only open cushions remain visible from behind.
const farCushions={
  moonbed:[-.13,-.04,.49],bananabed:[-.1,-.04,.47],bowbed:[0,-.21,.52],fishbed:[0,-.125,.52]
}
const kittens=['snow','tabby','calico']
export function nestKitten(kitten,items,measure,automatic=false){
  if(!kittens.includes(kitten.key))return kitten
  for(let i=items.length-1;i>=0;i--){
    const bed=items[i], seat=(bed.rear?farCushions:cushions)[bed.key]
    if(!seat)continue
    const {w,h}=measure(bed)
    const a=(bed.tilt||0)*Math.PI/180
    const dx=seat[0]*w*(bed.flip?-1:1),dy=seat[1]*h
    const x=bed.x+dx*Math.cos(a)-dy*Math.sin(a),y=bed.y+dx*Math.sin(a)+dy*Math.cos(a)
    if(!automatic && Math.hypot(kitten.x-x,kitten.y-y)>w*.34)continue
    if(items.some(it=>it!==kitten && kittens.includes(it.key) && Math.hypot(it.x-x,it.y-y)<w*.35))continue
    return {...kitten,x:Math.round(x),y:Math.round(y),scale:Math.max(.45,Math.min(1.85,w*seat[2]/85))}
  }
  return kitten
}
