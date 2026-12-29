// The guide, paper color and controls live outside the ink canvas. A
// drawing therefore has a transparent background without a color key.
import {surface} from './room.js'
export const paperWidth=720,paperHeight=560
export const newPage=()=>{
  const el=document.createElement('canvas')
  el.width=paperWidth;el.height=paperHeight
  return el.getContext('2d',{willReadFrequently:true})
}
export async function decodePage(png){
  const src=new Image()
  src.src=png
  await src.decode()
  if(src.naturalWidth!==paperWidth||src.naturalHeight!==paperHeight)throw Error('Bad paper size')
  return src
}
export function inkBox(data,w,h){
  let x1=w,x2=-1,y1=h,y2=-1
  for(let y=0;y<h;y++){
    for(let x=0,i=y*w*4+3;x<w;x++,i+=4){
      if(data[i]<3)continue
      if(x<x1)x1=x
      if(x>x2)x2=x
      if(y<y1)y1=y
      y2=y
    }
  }
  return x2<0?null:{x:x1,y:y1,w:x2-x1+1,h:y2-y1+1}
}
export const bounds=c=>inkBox(c.getImageData(0,0,paperWidth,paperHeight).data,paperWidth,paperHeight)
export function cutout(source,box,edge){
  const {x,y,w,h}=box
  const radius=edge?Math.max(1,Math.round(Math.max(w,h)*.016)):0,pad=radius+2
  const c=surface(w+pad*2,h+pad*2)
  if(radius){
    // Extend the alpha mask around the ink. The center of an open loop
    // stays transparent and the optional rim never modifies the source.
    const steps=Math.max(12,Math.ceil(radius*Math.PI*2))
    for(let i=0;i<steps;i++){
      const a=i*2*Math.PI/steps
      c.drawImage(source,x,y,w,h,pad+Math.round(radius*Math.cos(a)),pad+Math.round(radius*Math.sin(a)),w,h)
    }
    c.globalCompositeOperation='source-in'
    c.fillStyle='#fff'
    c.fillRect(0,0,c.canvas.width,c.canvas.height)
    c.globalCompositeOperation='source-over'
  }
  c.drawImage(source,x,y,w,h,pad,pad,w,h)
  return c.canvas
}
export async function readCutout(png,edge){
  const ctx=newPage()
  ctx.drawImage(await decodePage(png),0,0)
  const box=bounds(ctx)
  if(!box)throw Error('No ink')
  const image=cutout(ctx.canvas,box,edge)
  ctx.canvas.width=0
  return image
}

// A real paint bucket, limited to the contiguous patch that was tapped.
// Do the search before mutating any pixels so a gap never floods the page.
export function pour(data,w,h,x,y,color){
  const start=y*w+x,at=start*4
  const r=data[at],g=data[at+1],b=data[at+2],a=data[at+3]
  const empty=a<90,red=parseInt(color.slice(1,3),16),green=parseInt(color.slice(3,5),16),blue=parseInt(color.slice(5,7),16)
  if(a===255&&r===red&&g===green&&b===blue)return 'same'
  const seen=new Uint8Array(w*h),queue=new Uint32Array(w*h)
  let end=0,read=0
  function add(index){
    if(seen[index])return
    const j=index*4
    const alike=empty?data[j+3]<90:data[j+3]>=90&&Math.abs(data[j]-r)<=30&&
      Math.abs(data[j+1]-g)<=30&&Math.abs(data[j+2]-b)<=30
    seen[index]=alike?1:2
    if(alike)queue[end++]=index
  }
  add(start)
  while(read<end){
    const n=queue[read++],column=n%w
    if(empty&&(column===0||column===w-1||n<w||n>=w*h-w))return 'open'
    if(column>0)add(n-1)
    if(column<w-1)add(n+1)
    if(n>=w)add(n-w)
    if(n<w*h-w)add(n+w)
  }
  for(let n=0;n<seen.length;n++){
    if(!seen[n])continue
    const i=n*4
    if(seen[n]===2&&(!empty||data[i+3]===255))continue
    // Bleed underneath antialiased outlines instead of leaving a pale seam.
    const keep=empty?data[i+3]/255:0
    data[i]=red+(data[i]-red)*keep
    data[i+1]=green+(data[i+1]-green)*keep
    data[i+2]=blue+(data[i+2]-blue)*keep
    data[i+3]=255
  }
  return 'filled'
}

export function stroke(ctx,tool,points,width,color){
  const [from]=points,to=points.at(-1)
  const x=Math.min(from.x,to.x),y=Math.min(from.y,to.y)
  const w=Math.abs(to.x-from.x),h=Math.abs(to.y-from.y)
  ctx.save()
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.fillStyle=color
  if(tool==='erase')ctx.globalCompositeOperation='destination-out'
  ctx.beginPath()
  if(points.length===1||(points.length===2&&w+h<.5)){
    ctx.arc(x,y,width/2,0,Math.PI*2);ctx.fill()
  }else{
    if(tool==='box'&&w>1&&h>1){
      ctx.roundRect(x,y,w,h,Math.min(14,w/7,h/7))
    }else if(tool==='oval'&&w>1&&h>1){
      ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2)
    }else{
      ctx.moveTo(from.x,from.y)
      if(tool==='pen'||tool==='erase'){
        for(let i=1;i<points.length-1;i++){
          const p=points[i],next=points[i+1]
          ctx.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2)
        }
      }
      ctx.lineTo(to.x,to.y)
    }
    ctx.stroke()
  }
  ctx.restore()
}

// Save just the changed rectangle. A tiny dot doesn't cost as much undo
// space as a full sheet of pixels. Each side has independent undo/redo.
export function pageHistory(ctx){
  const past=[],future=[]
  let bytes=0
  function swap(from,to){
    if(!from.length)return
    const {x,y,data}=from.pop()
    to.push({x,y,data:ctx.getImageData(x,y,data.width,data.height)})
    ctx.putImageData(data,x,y)
  }
  return {
    get canUndo(){return !!past.length},
    get canRedo(){return !!future.length},
    undo(){swap(past,future)},
    redo(){swap(future,past)},
    remember(before,points,width){
      let left=0,right=paperWidth,top=0,bottom=paperHeight
      if(points){
        left=paperWidth;right=0;top=paperHeight;bottom=0
        const radius=width/2+3
        for(const p of points){
          left=Math.min(left,p.x-radius);right=Math.max(right,p.x+radius)
          top=Math.min(top,p.y-radius);bottom=Math.max(bottom,p.y+radius)
        }
        left=Math.max(0,Math.floor(left));right=Math.min(paperWidth,Math.ceil(right))
        top=Math.max(0,Math.floor(top));bottom=Math.min(paperHeight,Math.ceil(bottom))
      }
      const data=before.getImageData(left,top,right-left,bottom-top)
      for(const entry of future)bytes-=entry.data.data.byteLength
      future.length=0
      past.push({x:left,y:top,data})
      bytes+=data.data.byteLength
      while(past.length>60||bytes>16000000)bytes-=past.shift().data.data.byteLength
    }
  }
}
