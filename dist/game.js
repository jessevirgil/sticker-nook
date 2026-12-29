import {catalog,rooms,freshRoom,piece,themes,floors} from './catalog.js'
import {paintable,validOptions} from './arrange.js'
import {isDrawing} from './sketches.js'

// A cached older game cannot read the new furniture keys. Import its rooms
// once and write the updated rooms to a separate storage key.
const previousSaveKey = 'sticker-nook-v1'
export const saveKey = 'sticker-nook-v2'
export const capacity=120
export const clone = s=>JSON.parse(JSON.stringify(s))
const inRange=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
export function validRoom(s) {
  return s && Number.isInteger(s.theme) && themes[s.theme] && Number.isInteger(s.floor) &&
    floors[s.floor] && Array.isArray(s.items) && s.items.length<=capacity && s.items.every(it=>
      it && typeof it.key==='string' && (Object.hasOwn(catalog,it.key)||isDrawing(it.key)) &&
      inRange(it.x,0,1000) && inRange(it.y,0,840) &&
      inRange(it.scale,.4,2) && typeof it.flip==='boolean' && validOptions(it))
}
// Only the look follows a design into another room. Never carry its
// location, size or stacking order along with it.
export function template({key,flip,rear,tilt,design}) {
  return clone({key,flip,rear,tilt,design})
}
const maxDesigns=32
function validTemplate(item){
  return item&&typeof item.key==='string'&&paintable(item.key)&&typeof item.flip==='boolean'&&validOptions(item)
}
export class Game {
  constructor(){
    let data
    try{data=JSON.parse(localStorage.getItem(saveKey)??localStorage.getItem(previousSaveKey))}catch{}
    this.index=Number.isInteger(data?.index) && rooms[data.index]?data.index:0
    this.sound=data?.sound!==false
    this.designs=Array.isArray(data?.designs)?data.designs.filter(validTemplate).slice(0,maxDesigns).map(template):[]
    this.pages=rooms.map((room,i)=>({
      state:validRoom(data?.pages?.[i])?data.pages[i]:freshRoom(room),
      past:[],future:[]
    }))
    this.challenge=null
  }
  get room(){return rooms[this.index]}
  get page(){return this.challenge||this.pages[this.index]}
  get state(){return this.page.state}
  uses(key){
    return this.pages.some(page=>[page.state,...page.past,...page.future].some(state=>state.items.some(it=>it.key===key)))
  }
  get missing(){
    return this.challenge?this.challenge.targets.filter(t=>!this.state.items.some(i=>i.key===t.key)):[]
  }
  save() {
    try{
      localStorage.setItem(saveKey,JSON.stringify({index:this.index,sound:this.sound,pages:this.pages.map(p=>p.state),
        ...(this.designs.length?{designs:this.designs}:{})}))
      return true
    }catch{return false}
  }
  remember(item){
    if(!validTemplate(item))return
    const saved=template(item)
    const id=JSON.stringify(saved)
    const others=this.designs.filter(other=>JSON.stringify(other)!==id)
    const isNew=others.length===this.designs.length
    this.designs=[saved,...others].slice(0,maxDesigns)
    this.save()
    return isNew
  }
  edit(fn){
    const pg=this.page
    const before=clone(pg.state)
    fn(pg.state)
    if(JSON.stringify(before)===JSON.stringify(pg.state))return false
    pg.past.push(before)
    if(pg.past.length>80)pg.past.shift()
    pg.future=[]
    this.save()
    return true
  }
  step(back) {
    const pg=this.page
    const [from,to]=back?[pg.past,pg.future]:[pg.future,pg.past]
    if(!from.length)return false
    to.push(pg.state)
    pg.state=from.pop()
    this.save()
    return true
  }
  startPuzzle() {
    const {theme,floor}=this.pages[this.index].state
    this.challenge={state:{theme,floor,items:[]},targets:this.room.puzzle.map(piece),past:[],future:[]}
  }
  exitPuzzle(keep=false) {
    if(!this.challenge)return
    const items=clone(this.state.items)
    this.challenge=null
    if(keep)this.edit(s=>{s.items=items})
  }
}
