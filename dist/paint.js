import {catalog,groups,furniturePages,rooms} from './catalog.js'
import {W,H,pitch,backdrop,surface,carpet} from './room.js'

export const images={}, urls={}, masks={}
const baseCache = new Map()
function base({theme,floor}) {
  const id=theme+':'+floor
  if (!baseCache.has(id)){
    if(baseCache.size>=3) baseCache.delete(baseCache.keys().next().value)
    baseCache.set(id,backdrop(theme,floor))
  }
  return baseCache.get(id)
}
const pending = new Map()
// A thumbnail, a dragged sticker and the canvas all use the same decoded
// file. Keep its local URL until the document closes, including offline.
async function illustration(key){
  const path='art/'+key+'.webp'
  const embedded=window.embedded?.[path]
  for(let attempt=0;attempt<3;attempt++){
    let local
    try{
      if(!embedded){
        const controller=new AbortController()
        const limit=setTimeout(()=>controller.abort(),20000)
        try{
          // A final fresh request can recover from a damaged offline entry.
          const response=await fetch(path+(attempt===2?'?retry=1':''),{
            signal:controller.signal,cache:attempt?'reload':'default'
          })
          if(!response.ok)throw Error('Sticker unavailable')
          local=URL.createObjectURL(await response.blob())
        }finally{clearTimeout(limit)}
      }
      const img=new Image()
      img.src=embedded||local
      await img.decode()
      return img
    }catch(error){
      if(local)URL.revokeObjectURL(local)
      if(embedded||attempt===2)throw error
      await new Promise(resolve=>setTimeout(resolve,200*(attempt+1)))
    }
  }
}
export function loadSticker(key) {
  if (pending.has(key))return pending.get(key)
  const ready=(async()=>{
    if (catalog[key]?.kind==='rug') {
      images[key]=carpet(key)
      urls[key]=images[key].toDataURL()
    } else {
      images[key]=await illustration(key)
      urls[key]=images[key].src
    }
    if(key==='sky') return
    const ctx=surface(64,64)
    ctx.drawImage(images[key],0,0,64,64)
    masks[key]=ctx.getImageData(0,0,64,64).data
  })()
  pending.set(key,ready)
  ready.catch(()=>pending.delete(key))
  return ready
}
export async function loadArt(savedItems=[]){
  // Other trays can finish loading after the room is already playable.
  const needed=new Set(['sky','cat',...savedItems.map(it=>it.key),
    ...furniturePages[0].items,...groups.map(g=>g.icon)])
  for(const room of rooms)for(const [key] of room.puzzle)needed.add(key)
  await Promise.all([...needed].map(loadSticker))
}
export function size(item) {
  const {key,x,scale}=item, data=catalog[key], img=images[key]
  const w=data.width*scale
  const skew=data.kind==='wall'?(x<500?-pitch:pitch):0
  const h=w*img.height/img.width*(skew?1.1:1)
  return {w,h,skew,maxH:h+Math.abs(skew*w)}
}
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function place(item,x,y) {
  const kind=catalog[item.key].kind
  const {w,h}=size(item)
  // Keep a part of the object over the surface. Broad limits let children
  // intentionally overlap things and put a toy on another sticker.
  const margin=Math.max(48,.48*w+12)
  x=clamp(x,margin,W-margin)
  if(kind==='wall') {
    const side=x<500?-1:1
    x=500+side*clamp(Math.abs(x-500),w*.5+4,452-w*.5)
    const dy=Math.abs(x-500)*pitch
    y=clamp(y,45+dy+h/2,328+dy-h/2)
  } else if(kind==='rug'){
    const edge=Math.max(0,(440-w*.63))
    x=clamp(x,500-edge,500+edge)
    const range=Math.max(0,(edge-Math.abs(x-500))*pitch)
    y=clamp(y,555-range,555+range)
  } else {
    const dy=Math.abs(x-500)*pitch
    y=clamp(y,Math.max(46+dy,h/2+6),785-dy-h*.38)
  }
  return {...item,x:Math.round(x),y:Math.round(y)}
}
export function over(item,x,y,soft=false) {
  const {w,h,skew}=size(item)
  const dx=(x-item.x)*(item.flip?-1:1)
  const dy=y-item.y-(x-item.x)*skew
  const tx=Math.floor(64*(dx/w+.5)),ty=Math.floor(64*(dy/h+.5))
  if(soft) return Math.abs(dx)<w*.52+8 && Math.abs(dy)<h*.52+8
  return tx>=0 && tx<64 && ty>=0 && ty<64 && masks[item.key][(ty*64+tx)*4+3]>65
}
export function ordered(items) {
  const level={wall:0,rug:1,object:2}
  return [...items].sort((a,b)=>level[catalog[a.key].kind]-level[catalog[b.key].kind])
}
export function findItem(items,x,y) {
  const order=ordered(items).reverse()
  return order.find(it=>over(it,x,y)) || order.find(it=>over(it,x,y,true))
}
function paint(c,it,ghost,active) {
  const {x,y,key,flip}=it, {w,h,skew}=size(it)
  c.save()
  if(ghost)c.globalAlpha=.46
  c.translate(x,y)
  if (!skew && catalog[key].kind==='object' && !ghost) {
    const spread=w*.52
    c.save()
    c.translate(0,h*.391);c.scale(1,.27)
    const g=c.createRadialGradient(0,0,spread*.22,0,0,spread)
    g.addColorStop(0,'#75330457');g.addColorStop(1,'#77390000')
    c.fillStyle=g;c.fillRect(-spread,-spread,2*spread,2*spread)
    c.restore()
  }
  c.transform(1,skew,0,1,0,0)
  c.scale(flip?-1:1,1)
  const scale=c.canvas.width/W
  c.shadowColor=active?'#ff6457':'#80361d56'
  c.shadowBlur=(active?12:4)*scale
  c.shadowOffsetY=(active?2:4)*scale
  c.drawImage(images[key],-w/2,-h/2,w,h)
  if(active || ghost) {
    if(ghost)c.globalAlpha=.82
    c.shadowColor='transparent'
    c.strokeStyle=active?'#d55e4d':'#8c583f'
    c.setLineDash([10,9])
    c.lineWidth=3.6
    c.beginPath()
    c.roundRect(-w/2-6,-h/2-6,w+12,h+12,17)
    c.stroke()
    c.strokeStyle='white'
    c.lineDashOffset=9;c.stroke()
  }
  c.restore()
}
export function render(canvas,state,{selected,outline,targets=[],preview=false}={}){
  const c=canvas.getContext('2d')
  const ratio=canvas.width/W
  c.setTransform(ratio,0,0,ratio,0,0)
  c.clearRect(0,0,W,H)
  c.drawImage(base(state),0,0,W,H)
  for(const item of ordered(state.items))paint(c,item,false,item===selected && outline)
  if(!preview)for(const item of targets)paint(c,item,true,false)
}
export function picture(state,width=1600) {
  const room=surface(W,H,width/W)
  render(room.canvas,state)
  const c=surface(1200,956,width/W)
  c.drawImage(images.sky,-164,0,1528,956)
  c.shadowColor='#84625550';c.shadowOffsetY=18;c.shadowBlur=27
  c.drawImage(room.canvas,100,46,1000,840)
  return c.canvas
}

// Cache everything but the moving sticker for the duration of a gesture.
// A rug still passes underneath the stationary furniture as it moves.
export function dragPainter(canvas,state,original,kind,targets){
  const ratio=canvas.width/W
  const lower=surface(W,H,ratio)
  const above=kind==='object'?null:surface(W,H,ratio)
  lower.drawImage(base(state),0,0,W,H)
  for (const item of ordered(state.items)){
    if(item===original)continue
    const type=catalog[item.key].kind
    const foreground=above && (type==='object'||(type==='rug'&&kind==='wall'))
    paint(foreground?above:lower,item,false,false)
  }
  const c=canvas.getContext('2d')
  return {
    frame(item){
      c.setTransform(ratio,0,0,ratio,0,0)
      c.clearRect(0,0,W,H)
      c.drawImage(lower.canvas,0,0,W,H)
      for(const target of targets)paint(c,target,true,target.key===item?.key)
      if(item)paint(c,item,false,false)
      if(above)c.drawImage(above.canvas,0,0,W,H)
    },
    dispose(){
      lower.canvas.width=0
      if(above)above.canvas.width=0
    }
  }
}
