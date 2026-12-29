// Recolor the fabric, wood or enamel while retaining the illustration's
// grain, seams, shading and ink lines. The second dye targets the trim.
import {surface} from './room.js'

const byColor=[
 ['rose','bed sofa seat berrysofa berrybed bench bowbed claw cattree mushroom pinkpc pillow vase talllamp books stool lilacsofa canopy starstand beanbag moonbed'],
 ['gold','shelf table drawers desk horse rattan sidetable cubes honeybed bunk fishbed swing bakery hutch basket teddy mirror rocker tvstand aquarium cat calico toybox dollhouse easel craft sink fireplace'],
 ['yellow','sunsetsofa bananabed ballpit lamp'],
 ['leaf','chair piano sectional daisybed mintchest scratcher arcade fridge tv plant cactus record bowls slide'],
 ['blue','cloudsofa cloudbed catcave'],
 ['smoke','tabby'],
 ['cream','closet vanity dresses dining stove flowertable snow']
]
const hues=Object.fromEntries(byColor.flatMap(([name,keys])=>keys.split(' ').map(k=>[k,name])))
const within=n=>Math.max(0,Math.min(1,n))
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
function region(f,r,g,b){
  // The source illustrations are warmly lit. For example a pink peach
  // cushion still contains more green than blue even where the pink is
  // strongest. Compare relative chroma to separate fabric from wood.
  const x=r-g,y=g-b
  switch(f){
    case 'rose':return within((x-7)/18)*within((x*.73-y-1)/(.2*Math.max(x,0)+3))
    case 'gold':return within((r-b-25)/37)*within((x+9)/19)*within((y-.3*x+3)/(.22*Math.max(0,x)+7))*within((.32*r+.5*g+.18*b-121)/48)
    case 'yellow':return within((y-27)/31)*within((.83*y-x+4)/15)
    case 'leaf':return within((.62*y-x-1)/(.19*Math.max(y,0)+6))*within((y+14)/25)
    case 'blue':return within((b-r+20)/33)*within((b-g+13)/17)
    case 'smoke':return within((g-91)/43)*within((49-x)/16)
    case 'cream':return within((r+g+b-455)/166)*within((90-Math.abs(r-b))/36)
    default:return within((r+g+b-310)/220)
  }
}
export function drawMark(c,s,x,y,d,color){
  c.save()
  c.translate(x,y);c.scale(d/100,d/100)
  c.fillStyle=color;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round'
  const dot=(a,b,r,ry=r)=>{c.beginPath();c.ellipse(a,b,r,ry,0,0,Math.PI*2);c.fill()}
  const path=p=>c.fill(new Path2D(p))
  const darker='rgba(95,43,22,.66)'
  if(s===0)path('M0 43 C-9 37 -46 11 -46 -15 C-46 -42 -16 -53 0 -29 C16 -53 46 -42 46 -15 C46 11 9 37 0 43Z')
  if(s===1){
    c.beginPath()
    for(let i=0;i<10;i++){
      let a=i*Math.PI/5,r=i%2?24:44
      c.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
    }
    c.closePath();c.lineWidth=8;c.stroke();c.fill()
  }
  if(s===2){
    for(let i=0;i<6;i++){dot(0,-26,17,22);c.rotate(Math.PI/3)}
    c.fillStyle='#ffba43';dot(0,0,16)
  }
  if(s===3){
    for(let i=0;i<2;i++){
      path('M-8 0 Q-51 -46 -47 1 Q-49 41 -7 12 L-21 39 L-37 32 L-18 9Z')
      c.scale(-1,1)
    }
    c.fillStyle='#ffcf86';dot(0,3,12)
  }
  if(s===4){
    path('M-31 24 Q-29 16 -16 4 Q0 -18 16 4 Q29 16 31 24 Q36 45 13 41 Q0 36 -13 41 Q-36 45 -31 24')
    for(const a of [-1,1]){dot(15*a,-29,10,14);dot(35*a,-11,9,13)}
  }
  if(s===5){
    dot(0,0,45);c.fillStyle=darker;dot(-14,-10,5,8);dot(14,-10,5,8)
    c.beginPath();c.strokeStyle=darker;c.lineWidth=6;c.arc(0,2,23,.42,Math.PI-.42);c.stroke()
  }
  if(s===6){
    c.strokeStyle='#698446';c.lineWidth=5
    c.stroke(new Path2D('M-21 22 Q0 12 4 -33 Q4 1 22 22'))
    c.fillStyle='#8dac5d';path('M2 -28 Q13 -52 41 -33 Q24 -15 2 -28')
    c.fillStyle=color;dot(-22,20,21);dot(22,18,22)
    c.fillStyle='#fffe';dot(-29,13,5);dot(15,11,5)
  }
  if(s===7)path('M16 -43 A47 47 0 1 0 43 28 A44 44 0 0 1 16 -43Z')
  c.restore()
}
export function drawRepeat(c,kind,w,h,color,pitch=48){
  c.save()
  c.fillStyle=color
  if(kind===5||kind===6){
    c.globalAlpha=kind===6?.45:.84
    for(let i=-h-w;i<h+w;i+=pitch*.73){
      c.fillRect(i,-w,pitch*.29,w+h*2)
      if(kind===6)c.fillRect(-w,i,w*2+h,pitch*.29)
    }
  }else{
    for(let j=-3;j<3+h/pitch;j++){
      for(let i=-3;i<3+w/pitch;i++){
        const x=(i+.5*(j%2)+.3)*pitch,y=(j+.5)*pitch
        if(kind===4){
          c.beginPath();c.arc(x,y,.135*pitch,0,Math.PI*2);c.fill()
        }else drawMark(c,kind===7?3:kind-1,x,y,.51*pitch,color)
      }
    }
  }
  c.restore()
}
function dyed(tint,k,v,shade){
  if(!tint)return v
  // A neutral midtone takes on the exact dye. Highlights stay luminous.
  return shade<.72?tint[k]*Math.pow(shade/.72,.9):
    tint[k]+(255-tint[k])*(shade-.72)*2.42
}
export function recolor(source,it){
  const {body,detail,pattern,ink,marks}=it.design
  const a=body?rgb(body):null,b=detail?rgb(detail):null
  const w=source.width,h=source.height,c=surface(w,h)
  c.drawImage(source,0,0)
  if(a||b||pattern){
    const frame=c.getImageData(0,0,w,h),data=frame.data
    const fabric=hues[it.key],pitch=Math.max(w,h)/6.5
    let motif
    if(pattern){
      const tile=surface(w,h)
      tile.translate(w/2,h/2)
      tile.rotate(pattern===5?-.52:-.19)
      tile.translate(-w/2,-h/2)
      drawRepeat(tile,pattern,w,h,ink,pitch)
      motif=tile.getImageData(0,0,w,h).data
    }
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]<8)continue
      const r=data[i],g=data[i+1],bl=data[i+2]
      const shade=(.32*r+.5*g+.18*bl)/255
      const bodyMask=region(fabric,r,g,bl)
      const strength=within((shade-.15)/.32)*.95
      const coverage=motif?motif[i+3]/255*(.06+.94*bodyMask)*.96*strength:0
      for(let k=0;k<3;k++){
        const old=data[i+k]
        const dye=dyed(a,k,old,shade)*bodyMask+dyed(b,k,old,shade)*(1-bodyMask)
        const paint=old+(dye-old)*strength
        data[i+k]=coverage?paint+(motif[i+k]*(.47+shade*.56)-paint)*coverage:paint
      }
    }
    c.putImageData(frame,0,0)
  }
  // Stamps belong to the particular face on which they were placed.
  c.save();c.globalCompositeOperation='source-atop'
  for(const m of marks){
    if(m.rear!==!!it.rear)continue
    const d=m.d*Math.min(w,h)
    drawMark(c,m.shape,w*m.u,h*m.v+d*.042,d*1.05,'#73391988')
    drawMark(c,m.shape,w*m.u,h*m.v,d,m.color)
  }
  c.restore()
  return c.canvas
}
