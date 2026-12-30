import {catalog,groups,furniturePages,rooms} from './catalog.js'
import {W,H,pitch,backdrop,surface,carpet} from './room.js'
import {rearFrames} from './back-art.js'
import {ordered,splitLayers,canTurn} from './arrange.js'
import {recolor} from './fabric.js'
import {drawings,isDrawing} from './sketches.js'
import {readCutout} from './paper.js'
export {ordered} from './arrange.js'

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
const rearPages=new Map(), backs={}, fabrics=new Map()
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
function mask(key,source){
  const ctx=surface(64,64)
  ctx.drawImage(source,0,0,64,64)
  masks[key]=ctx.getImageData(0,0,64,64).data
}
function unavailableDrawing(){
  const c=surface(110,96)
  c.lineWidth=4;c.strokeStyle='#b48566';c.fillStyle='#fff9ea'
  c.beginPath();c.roundRect(5,5,100,86,16);c.fill();c.stroke()
  c.fillStyle='#b48566';c.font='bold 55px sans-serif';c.fillText('?',38,68)
  return c.canvas
}
async function loadDrawing(key){
  const record=drawings.get(key)
  let front,back
  try{
    if(record)front=await readCutout(record.front,record.edge)
    if(record?.back)back=await readCutout(record.back,record.edge)
  }catch{}
  // A missing local file must not prevent the rest of a room from opening.
  const missing=!front
  front ||= unavailableDrawing()
  const longest=Math.max(front.width,front.height)
  const extent=Math.min(285,Math.max(75,Math.round(66+longest*.40)))
  const span=img=>extent*img.width/Math.max(img.width,img.height)
  catalog[key]={name:missing?'Unavailable drawing':record.name,kind:'object',width:span(front),
    backWidth:back?span(back):span(front),twoSided:!!back,missing}
  images[key]=front
  backs[key]=back||front
  mask(key,front)
  if(back)mask('~'+key,back)
  else masks['~'+key]=masks[key]
  urls[key]=front.toDataURL()
}
export function loadSticker(key) {
  if (pending.has(key))return pending.get(key)
  const ready=(async()=>{
    if(isDrawing(key))return loadDrawing(key)
    if (catalog[key]?.kind==='rug') {
      images[key]=carpet(key)
      urls[key]=images[key].toDataURL()
    } else {
      images[key]=await illustration(key)
      urls[key]=images[key].src
    }
    if(key==='sky') return
    mask(key,images[key])
  })()
  pending.set(key,ready)
  ready.catch(()=>pending.delete(key))
  return ready
}
export function loadRear(key){
  if(!canTurn(key)||isDrawing(key))return Promise.resolve()
  const [page]=rearFrames[key]
  if(!rearPages.has(page)){
    const ready=illustration('turns/page-'+page).then(sheet=>{
      for(const [name,[n,x,y,w,h]] of Object.entries(rearFrames)){
        if(n!==page)continue
        const c=surface(w,h)
        c.drawImage(sheet,x,y,w,h,0,0,w,h)
        backs[name]=c.canvas
        mask('~'+name,c.canvas)
      }
      if(sheet.src.startsWith('blob:'))URL.revokeObjectURL(sheet.src)
    })
    rearPages.set(page,ready)
    ready.catch(()=>rearPages.delete(page))
  }
  return rearPages.get(page)
}
export function artFor(it){
  const source=it.rear?backs[it.key]:images[it.key],d=it.design
  if(!d||!(d.body||d.detail||d.pattern||d.marks.length))return source
  const id=it.key+(it.rear?'~':'')+JSON.stringify(d)
  let art=fabrics.get(id)
  if(art)fabrics.delete(id)
  else {
    art=recolor(source,it)
    if(fabrics.size>=32)fabrics.delete(fabrics.keys().next().value)
  }
  fabrics.set(id,art)
  return art
}
export async function loadArt(savedItems=[]){
  // Other trays can finish loading after the room is already playable.
  const needed=new Set(['sky','cat','sun','moon',...savedItems.map(it=>it.key),
    ...furniturePages[0].items,...groups.map(g=>g.icon)])
  for(const room of rooms)for(const [key] of room.puzzle)needed.add(key)
  await Promise.all([...needed].map(loadSticker).concat(savedItems.filter(it=>it.rear).map(it=>loadRear(it.key))))
}
export function size(item) {
  const {key,x,scale=1}=item, data=catalog[key]
  const other=item.rear&&data.twoSided
  const img=other?backs[key]:images[key]
  const w=(other?data.backWidth:data.width)*scale
  // A hanging light stays upright even when placed against an angled wall.
  const skew=data.kind==='wall'&&!data.hanging?(x<500?-pitch:pitch):0
  const h=w*img.height/img.width*(skew?1.1:1)
  const angle=(item.tilt||0)*Math.PI/180, ca=Math.abs(Math.cos(angle)),sa=Math.abs(Math.sin(angle))
  const maxW=w*ca+h*sa,maxH=w*sa+h*ca
  return {w,h,skew,angle,maxW,maxH:maxH+Math.abs(skew*maxW),flatH:maxH}
}
// Draw one design in a thumbnail or on the maker stage. Return the same
// transform used for placing stamps with a finger on the preview.
export function sample(canvas,item){
  const c=canvas.getContext('2d'),{width,height}=canvas
  const {w,h,maxW,flatH,angle}=size(item)
  const k=Math.min(width/maxW,height/flatH)*.96
  c.clearRect(0,0,width,height)
  c.save()
  c.translate(width/2,height/2)
  c.rotate(angle)
  c.scale(item.flip?-k:k,k)
  c.drawImage(artFor(item),-w/2,-h/2,w,h)
  c.restore()
  return (u,v)=>local(item,(u-.5)*width/k,(v-.5)*height/k)
}
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function place(item,x,y) {
  const kind=catalog[item.key].kind
  const {maxW:w,flatH:h}=size(item)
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
function local(item,x,y){
  const {w,h,angle}=size(item)
  const dx=(x*Math.cos(angle)+y*Math.sin(angle))*(item.flip?-1:1)
  const dy=y*Math.cos(angle)-x*Math.sin(angle)
  const u=dx/w+.5,v=dy/h+.5,tx=Math.floor(64*u),ty=Math.floor(64*v)
  const pixels=masks[(item.rear?'~':'')+item.key]
  const inside=tx>=0&&tx<64&&ty>=0&&ty<64&&pixels[(ty*64+tx)*4+3]>65
  return {u,v,inside,near:Math.abs(dx)<w*.52+8 && Math.abs(dy)<h*.52+8}
}
export function over(item,x,y,soft=false) {
  const dx=x-item.x,pos=local(item,dx,y-item.y-dx*size(item).skew)
  return soft?pos.near:pos.inside
}
export function findItem(items,x,y) {
  const order=ordered(items).reverse()
  return order.find(it=>over(it,x,y)) || order.find(it=>over(it,x,y,true))
}
function paint(c,it,ghost,active,outlineOnly=false) {
  const {x,y,key,flip}=it, {w,h,skew,angle,flatH}=size(it)
  c.save()
  if(ghost)c.globalAlpha=.46
  c.translate(x,y)
  if (!skew && catalog[key].kind==='object' && !ghost&&!outlineOnly) {
    const spread=w*.52
    c.save()
    c.translate(0,flatH*.391);c.scale(1,.27)
    const g=c.createRadialGradient(0,0,spread*.22,0,0,spread)
    g.addColorStop(0,'#75330457');g.addColorStop(1,'#77390000')
    c.fillStyle=g;c.fillRect(-spread,-spread,2*spread,2*spread)
    c.restore()
  }
  c.transform(1,skew,0,1,0,0)
  c.rotate(angle)
  c.scale(flip?-1:1,1)
  const scale=c.canvas.width/W
  c.shadowColor=active?'#ff6457':'#80361d56'
  c.shadowBlur=(active?12:4)*scale
  c.shadowOffsetY=(active?2:4)*scale
  if(!outlineOnly)c.drawImage(artFor(it),-w/2,-h/2,w,h)
  if(outlineOnly || ghost) {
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
  if(selected&&outline)paint(c,selected,false,true,true)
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
  const [below,overlaid]=splitLayers(state.items,original,kind)
  const above=overlaid.length?surface(W,H,ratio):null
  lower.drawImage(base(state),0,0,W,H)
  for(const item of below)paint(lower,item,false,false)
  for(const item of overlaid)paint(above,item,false,false)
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
