// Keep the old flip boolean. A mirrored front and a mirrored rear make
// four upright isometric directions without changing saved room coordinates.
import {catalog} from './catalog.js'
import {rearFrames} from './back-art.js'
import {isDrawing} from './sketches.js'

const frontLeft=new Set('fridge stove sink record rocker dollhouse beanbag swing'.split(' '))
const rearRight=new Set('toybox aquarium claw arcade pinkpc dollhouse stove fridge sink bakery hutch tv record'.split(' '))
export const canTurn=key=>Object.hasOwn(rearFrames,key)||!!catalog[key]?.twoSided
export function facing(item){
  const opposite=(item.rear?rearRight:frontLeft).has(item.key)
  return (item.rear?2:0)+Number(item.flip!==opposite)
}
export function face(item,n){
  n=(n%4+4)%4
  if(n>=2)item.rear=true
  else delete item.rear
  item.flip=Boolean(n%2)!==(item.rear?rearRight:frontLeft).has(item.key)
  return item
}
export function turn(item,dir=1){
  if(canTurn(item.key))return face(item,facing(item)+dir)
  const tilt=((item.tilt||0)+90*dir+540)%360-180
  if(tilt)item.tilt=tilt
  else delete item.tilt
  return item
}
const defaultLevel={wall:0,rug:1,object:2}
const level=item=>item.plane??defaultLevel[catalog[item.key].kind]
export const ordered=items=>[...items].sort((a,b)=>level(a)-level(b))
// New rooms keep their original walls, rugs, and furniture bands. Sending
// a sofa back won't put it underneath a rug. Single steps in the layer list
// can also cross bands, for deliberate overlaps such as a rug on a bed.
export function restack(items,item,where){
  const stack=ordered(items),start=stack.indexOf(item)
  if(start<0)return false
  // If a rug or wall sticker was brought to the top, Back returns it
  // to its original band. Furniture stays just above the floor by default.
  const back=Math.min(level(item),defaultLevel[catalog[item.key].kind])
  const target=where==='back'?stack.findIndex(i=>level(i)>=back):
    where==='front'?stack.length-1:where==='up'?start+1:start-1
  if(target<0||target>=stack.length)return false
  const band=where==='back'?back:level(stack[target])
  if(start===target&&band===level(item))return false
  if(band===defaultLevel[catalog[item.key].kind])delete item.plane
  else item.plane=band
  stack.splice(start,1)
  stack.splice(target,0,item)
  items.splice(0,items.length,...stack)
  return true
}
export function splitLayers(items,original,kind){
  const stack=ordered(items)
  const pos=original?stack.indexOf(original):stack.findIndex(i=>level(i)>defaultLevel[kind])
  if(pos<0)return [stack,[]]
  return [stack.slice(0,pos),stack.slice(pos+(original?1:0))]
}

export const motifs=['Plain','Hearts','Stars','Flowers','Dots','Stripes','Checks','Bows']
export const stamps=['Heart','Star','Flower','Bow','Paw','Smile','Cherry','Moon']
export const paintable=key=>Object.hasOwn(rearFrames,key)&&!catalog[key]?.shopExclusive
export const defaultDesign=()=>({body:'',detail:'',pattern:0,ink:'#fff8dc',marks:[]})
const hex=val=>typeof val==='string'&&/^#[a-f0-9]{6}$/i.test(val)
const index=(i,array)=>Number.isInteger(i)&&i>=0&&i<array.length
export function validDesign(d){
  return d&&(d.body===''||hex(d.body))&&(d.detail===''||hex(d.detail))&&hex(d.ink)&&
    index(d.pattern,motifs)&&Array.isArray(d.marks)&&d.marks.length<=28&&d.marks.every(m=>
      m&&index(m.shape,stamps)&&hex(m.color)&&typeof m.rear==='boolean'&&
      [m.u,m.v].every(k=>Number.isFinite(k)&&k>=0&&k<=1)&&[.1,.16,.23].includes(m.d))
}
export function validOptions(it){
  return (it.plane===undefined||[0,1,2].includes(it.plane))&&
    (it.rear===undefined||(typeof it.rear==='boolean'&&(canTurn(it.key)||isDrawing(it.key))))&&
    (it.tilt===undefined||(Number.isFinite(it.tilt)&&Math.abs(it.tilt)<=180))&&
    (it.design===undefined||(paintable(it.key)&&validDesign(it.design)))
}
