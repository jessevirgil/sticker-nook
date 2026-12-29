// The two walls and floor share one parallel projection. Drawing them as
// separate planes keeps the wallpaper, trim, floorboards and stickers aligned.
import {themes, floors} from './catalog.js'
export const W = 1000, H = 840, pitch = .48
const tau = Math.PI * 2
export function surface(w,h,scale=1) {
  const canvas = document.createElement('canvas')
  canvas.width = w*scale
  canvas.height = h*scale
  const c = canvas.getContext('2d')
  c.scale(scale,scale)
  c.lineCap = c.lineJoin = 'round'
  return c
}
function draw(c,fill,stroke,width=2) {
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function line(c,points,stroke,width=2,fill) {
  c.beginPath()
  for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
  if(fill)c.closePath()
  draw(c,fill,stroke,width)
}
function oval(c,x,y,w,h,fill,stroke,width=2,angle=0) {
  c.beginPath()
  c.ellipse(x,y,w,h,angle,0,tau)
  draw(c,fill,stroke,width)
}
function rect(c,x,y,w,h,fill,stroke,width=2) {
  c.beginPath();c.rect(x,y,w,h)
  draw(c,fill,stroke,width)
}
function gradient(c,x,y,dx,dy,...colors) {
  const g=c.createLinearGradient(x,y,x+dx,y+dy)
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
  return g
}
function flower(c,x,y,r,color,center,n=5) {
  for(let i=0;i<n;i++) {
    const a=i*tau/n - Math.PI/2
    oval(c,x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.56,r*.51,r*.37,color,null,0,a)
  }
  oval(c,x,y,r*.32,r*.32,center)
}
function randomSeed(n) {
  return ()=>{n=(n*16807)%2147483647;return n/2147483647}
}
// A tiny repeating paper grain shared by the wall and the floor.
let grain
function paper(c) {
  if(!grain){
    const tile=surface(160,160), data=tile.createImageData(160,160), random=randomSeed(133)
    for(let i=0;i<data.data.length;i+=4){
      data.data[i]=data.data[i+1]=data.data[i+2]=random()>.5 ? 255 : 43
      data.data[i+3]=random()*21
    }
    tile.putImageData(data,0,0)
    grain=tile.canvas
  }
  c.fillStyle=c.createPattern(grain,'repeat')
  c.fillRect(-40,-40,1120,960)
}
function wall(c,dir,theme){
  const [,a,b,petal,leaf]=themes[theme]
  c.save()
  c.transform(dir,pitch,0,1,500,34)
  c.beginPath()
  c.rect(0,0,460,300);c.clip()
  const col=dir<0?a:b
  rect(c,0,0,460,300,gradient(c,0,0,0,280,col,'#fff7e2',col))
  rect(c,0,0,460,300,col+'a0')
  // Alternating wallpaper panels with tiny posies
  for(let x=0;x<460;x+=47){
    rect(c,x,0,22,300,'#ffffff29')
    for(let y=15;y<230;y+=45){
      const cx=x+((y-15)%90?34:11)
      c.save();c.globalAlpha=.68
      oval(c,cx-4,y+7,4,1.8,leaf,null,0,.55)
      oval(c,cx+4,y+7,4,1.8,leaf,null,0,-.55)
      flower(c,cx,y,5.3,petal,'#ffbd46')
      oval(c,cx-23,y+3,2,2,'#fffdf3')
      c.restore()
    }
  }
  // Tongue and groove panels and molding
  rect(c,0,221,460,80,gradient(c,0,221,0,80,'#dc9e66','#ffe5b3','#f5c285'))
  for(let x=0;x<460;x+=28.75){
    line(c,[x,220,x,300],'#d79c66',1.5)
    line(c,[x+2,220,x+2,300],'#fff2c9',2.5)
    line(c,[x+8,246,x+8,268],'#efbb82',1)
  }
  rect(c,0,217,460,12,'#f6bf7e','#b77443',2)
  rect(c,0,217,460,4,'#ffe6b0')
  rect(c,0,279,460,21,'#ebad6c','#b77443')
  rect(c,0,281,460,5,'#ffdc97')
  rect(c,0,0,460,22,gradient(c,0,0,0,22,'#a9532c40','#ae613400'))
  rect(c,0,0,460,300,gradient(c,0,0,125,0,'#a9603a40','#cd824600'))
  if(dir>0) {
    // Sunshine across the back wall
    line(c,[25,246,216,0,334,0,140,246],null,0,'#ffffed35')
    line(c,[159,246,350,0,400,0,212,246],null,0,'#ffffed45')
  }
  paper(c)
  c.restore()
}
function boards(c,floor){
  const [,main,edge,tone]=floors[floor]
  const random=randomSeed(91)
  c.save()
  c.transform(1,pitch,-1,pitch,500,334)
  c.beginPath();c.rect(0,0,460,460);c.clip()
  rect(c,0,0,460,460,main)
  for(let y=0;y<460;y+=38.33333334){
    for(let x=-random()*175;x<460;){
      const width=126+random()*112
      rect(c,x,y,width,38.33,random()>.52?'#ffffff1e':tone+'45',edge+'90',1.35)
      line(c,[x+1,y+2,x+width-1,y+2],'#fffae484',2.6)
      for(let i=0;i<7;i++){
        const px=x+random()*width*.8,py=y+4+random()*31
        line(c,[px,py,px+random()*width*.38,py-.3],random()>.5?'#fffce44f':edge+'44',random()*1.6+.5)
      }
      if(random()>.7) oval(c,x+width*.7,y+12,7,2.4,null,edge+'55',1.3)
      x+=width
    }
  }
  for(let i=0;i<2;i++){
    rect(c,0,0,460,460,gradient(c,0,0,0,82,'#873c1d52','#ac632600'))
    c.transform(0,1,1,0,0,0)
  }
  rect(c,0,183,360,67,gradient(c,0,0,360,0,'#ffffcf77','#fffce500'))
  rect(c,0,261,360,68,gradient(c,0,0,360,0,'#ffffcf88','#fffce500'))
  paper(c)
  c.restore()
}
function trim(c,dir,floor){
  const [,main,edge,tone]=floors[floor]
  const ink='#995331'
  c.save()
  c.translate(500,0);c.scale(dir,1)
  line(c,[0,776,460,555,483,566,483,606,0,838-1],ink,4,
    gradient(c,0,772,0,66,tone,edge))
  c.save();c.transform(1,-pitch,0,1,0,788)
  rect(c,0,0,482,47,gradient(c,0,0,0,47,tone,dir>0?tone:edge,edge),ink,3)
  rect(c,0,1,482,7,main)
  line(c,[0,13,482,13],edge,2)
  line(c,[0,14,482,14],'#fff4d84a',1.5)
  for(let x=18;x<425;x+=90){
    line(c,[x,34,x+35,34],'#ffcf8c55',2)
    line(c,[x+10,23,x+57,23],'#9d462f44',2)
    oval(c,x+22,25,6,1.7,null,'#8d452c66',1.2)
  }
  c.restore()
  line(c,[0,776,460,555,483,566,0,798],ink,2.7,main)
  line(c,[0,792,471,566],'#ffefbc',4)
  // Capped posts at both ends
  line(c,[460,255,483,244,483,566,460,555],ink,3.7,
    gradient(c,459,0,25,0,'#e29353','#ffc57d','#f0a35b'))
  line(c,[465,262,465,550],'#ffda95',3.7)
  line(c,[478,314,478,396],'#cb733b',2)
  line(c,[471,420,471,511],'#d48040',2)
  // Broad soft-edged wood rail along the top
  line(c,[0,8,483,240,483,251,460,263,0,42],ink,4,'#df8f4d')
  line(c,[0,8,483,240,460,252,0,31],ink,3.3,'#ffcf8c')
  line(c,[0,26,459,246,476,239],'#ffeeb8',4)
  for(let x=16;x<409;x+=82){
    line(c,[x,18+x*pitch,x+40,18+(x+40)*pitch],'#e5944b91',2)
    line(c,[x+22,22+(x+22)*pitch,x+64,22+(x+64)*pitch],'#eea966',1.4)
  }
  c.restore()
}
function lights(c) {
  c.save()
  c.transform(1,pitch,0,1,500,37)
  c.beginPath();c.moveTo(2,10)
  c.quadraticCurveTo(115,87,230,12);c.quadraticCurveTo(345,87,458,10)
  draw(c,null,'#945a35',3.1)
  for(let i=0;i<14;i++) {
    const x=(i+.5)*460/14,t=x%230/230,y=11+151*t*(1-t)
    line(c,[x,y,x,y+7],'#956138',3.8)
    c.save();c.translate(x,y+11);c.transform(1,-pitch,0,1,0,0)
    const g=c.createRadialGradient(0,0,4,0,0,24)
    g.addColorStop(0,'#fffbb9');g.addColorStop(1,'#ffef7100')
    oval(c,0,0,24,24,g)
    if(i%3===1){
      const v=[]
      for(let j=0;j<10;j++) {const a=tau*j/10,r=j%2?6.6:13;v.push(r*Math.sin(a),-r*Math.cos(a))}
      line(c,v,'#d8822e',2,'#ffdd54')
      oval(c,-2,-2,2.5,2.5,'#fffee7')
    } else oval(c,0,0,5.6,7,'#fffccc','#de942e',2)
    c.restore()
  }
  c.restore()
}
function vines(c) {
  const random=randomSeed(84)
  for(const [x,y,len] of [[44,242,145],[63,232,78],[84,222,110],[103,212,42],[927,228,74],[953,241,126],[970,249,70]]){
    let px=x, py=y
    for(let j=0;j<len;j+=12){
      let nx=x+Math.sin(j/24)*6,ny=y+j
      line(c,[px,py,nx,ny],'#567238',2.8)
      const side=j%24===0?-1:1
      c.save();c.translate(nx,ny);c.rotate(-side*(random()*.85+.45))
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-12,-6,-12,11,0,21)
      c.bezierCurveTo(10,11,13,-6,0,0)
      draw(c,random()>.5?'#90be54':'#b4d95b','#617b33',1.6)
      line(c,[0,1,0,11],'#e4ec7f',1.8)
      c.restore()
      px=nx;py=ny
    }
  }
}
export function backdrop(theme,floor) {
  const c=surface(W,H,2)
  wall(c,-1,theme);wall(c,1,theme)
  boards(c,floor)
  line(c,[40,555,500,334,960,555],'#89502c',3)
  line(c,[500,34,500,334],'#a96837aa',3.4)
  trim(c,-1,floor);trim(c,1,floor)
  lights(c);vines(c)
  return c.canvas
}
export function carpet(key) {
  const c=surface(500,268)
  c.translate(250,133);c.scale(1,.525)
  if(key==='daisy') {
    for(let i=0;i<12;i++){
      c.rotate(tau/12)
      oval(c,162,0,83,65,'#fff8dc','#bc855b',4)
      oval(c,155,0,79,56,'#ffedbf','#fffdf0',6)
    }
    oval(c,0,0,174,174,'#f99486','#da7761',4)
    oval(c,0,0,161,161,'#ffb5a2','#fff8d3',6)
    c.setLineDash([11,13]);oval(c,0,0,142,142,null,'#fff7df',5);c.setLineDash([])
    flower(c,0,0,95,'#ffface','#ffc254',8)
  } else if(key==='rug') {
    for(let r=239;r>10;r-=15){
      oval(c,0,0,r,r,r%30>12?'#a4c783':'#dbe8af','#789059',2)
      c.setLineDash([6,8]);oval(c,0,0,r-7,r-7,null,'#ffffd7',3);c.setLineDash([])
    }
  } else {
    c.rotate(Math.PI/4)
    for(let y=-112;y<=112;y+=9)line(c,[-191,y,191,y],'#fff5df',6)
    rect(c,-171,-121,342,242,'#eee2ff','#9873ac',4)
    for(let x=-161;x<=145;x+=41)rect(c,x,-119,21,238,'#c3a3de')
    rect(c,-155,-104,310,208,null,'#fff8dc',5)
    for(let x=-100;x<=100;x+=100) flower(c,x,0,34,'#fffbe9','#fbb44f')
  }
  return c.canvas
}
