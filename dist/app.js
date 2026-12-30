import {groups,rooms,themes,floors,catalog,piece,furniturePages} from './catalog.js'
import {nestKitten} from './furniture.js'
import {Game,capacity,clone} from './game.js'
import {W,H,surface} from './room.js'
import {images,urls,loadArt,loadSticker,loadRear,render,picture,findItem,over,size,place,clamp,dragPainter,sample} from './paint.js'
import {icon} from './icons.js'
import {face,turn,canTurn,paintable,ordered,restack} from './arrange.js'
import {openMaker} from './maker.js'
import {makePlayer,tracks} from './music.js'
import {drawings,isDrawing} from './sketches.js'
import {openSketchpad} from './drawing.js'
import {Economy,economyKey} from './economy.js'
import {createEconomyPanel} from './economy-panel.js'

const $=id=>document.getElementById(id)
const app=$('app'), canvas=$('scene'), world=$('world'), work=$('workspace')
const dialog=$('dialog'), content=$('content'), editor=$('edit'), tray=$('stickers')
const game=new Game()
const slider=$('pageSlider')
const myTab=groups.length,shopTab=myTab+1,perPage=11
const economy=new Economy()
const market=createEconomyPanel({game:economy,modal:show,notify,preview:decorationPreview,findSticker,
  onPurchase:()=>{if(!game.challenge){category=shopTab;shopPage=Math.ceil(economy.collection.length/perPage)-1;fillBook()}}})
const groupTasks=['furniture','decor','walls','kitchen','friends','play']
let shelf=0,albumPage=0,shopPage=0
let category=0, selected=null, drag=null, pinch=null, peek=false, noticeTimer, audio, storageWarning=false
const view={width:0,height:0,zoom:1,x:0,y:0}
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const editTools=[
  ['turn','Turn','Turn'],['back','Send to back','Back'],['front','Bring to front','Front'],
  ['brush','Paint furniture','Paint'],['pencil','Edit drawing','Edit'],['layers','Layers','Layers'],['check','Done','Done'],
  ['smaller','Make smaller'],['bigger','Make bigger'],['flip','Flip'],['copy','Make a copy'],['bin','Remove sticker']
]
function getAudio(){return audio ||= new (window.AudioContext||window.webkitAudioContext)()}
const music=makePlayer(getAudio,updateMusic)
for(const el of document.querySelectorAll('[data-i]'))el.innerHTML=icon(el.dataset.i)
function button(label,html,action,cls=''){
  const b=document.createElement('button')
  b.setAttribute('aria-label',label);b.title=label
  b.className=cls;b.innerHTML=html;b.onclick=action
  return b
}
function stickerImage(key){return '<img draggable="false" alt="" src="'+urls[key]+'">'}
function decorationPreview({key,design},direction=0){
  const thumb=document.createElement('canvas')
  thumb.width=200;thumb.height=150
  thumb.setAttribute('aria-hidden','true')
  const item={key,design}
  if(direction){
    if(canTurn(key))face(item,direction)
    else item.flip=Boolean(direction%2)
  }
  Promise.all([loadSticker(key),item.rear&&loadRear(key)]).then(()=>sample(thumb,item)).catch(()=>{
    thumb.replaceWith(Object.assign(document.createElement('span'),{textContent:'Preview unavailable'}))
  })
  return thumb
}
function track(events,stickerKey){
  economy.record(Array.isArray(events)?events:[events],game.index,stickerKey).then(result=>{
    market.tick()
    if(result.completed&&!dialog.open&&$('notice').hidden)notify('Quest complete! Claim your coins in Tasks.')
  })
}
function stickerName(item){
  return economy.decoration(item.decoration)?.name||catalog[item.key].name
}
function pop(low=false){
  if(!game.sound)return
  try{
    getAudio()
    if(audio.state==='suspended')audio.resume()
    const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
    o.frequency.setValueAtTime(low?520:320,t)
    o.frequency.exponentialRampToValueAtTime(low?195:730,t+.075)
    g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.066,t+.009)
    g.gain.exponentialRampToValueAtTime(.0001,t+.105)
    o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.11)
  }catch{}
}
function spark(x,y,n=9) {
  if(reduceMotion.matches)return
  for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,dist=32+Math.random()*(n>12?160:45)
    const s=document.createElement('i')
    s.className='confetti'
    s.style.cssText='--x:'+x+'px;--y:'+y+'px;--dx:'+Math.cos(a)*dist+'px;--dy:'+Math.sin(a)*dist+'px;--color:'+['#ffad8c','#ffe16e','#fff','#99d9a7','#fcb7de'][i%5]
    document.body.append(s);setTimeout(()=>s.remove(),610)
  }
}
function notify(msg){
  clearTimeout(noticeTimer)
  $('notice').textContent=msg;$('notice').hidden=false
  noticeTimer=setTimeout(()=>$('notice').hidden=true,2450)
}
function screenPoint(it){
  const b=canvas.getBoundingClientRect()
  return {x:b.left+it.x*b.width/W,y:b.top+it.y*b.height/H}
}
function point(e){
  const b=canvas.getBoundingClientRect()
  return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}
}
function inRoom(x,y){
  const edge=Math.abs(500-x)*.48
  return x>=0 && x<=W && y>edge-32 && y<840-edge+28
}
function refreshToolbar(){
  editor.hidden=!selected||!!drag||!!game.challenge
  if(editor.hidden)return
  const custom=paintable(selected.key)
  const drawn=isDrawing(selected.key)&&!catalog[selected.key].missing
  editor.querySelector('[data-tool=brush]').hidden=!custom
  editor.querySelector('[data-tool=pencil]').hidden=!drawn
  editor.querySelector('[data-tool=layers]').hidden=custom||drawn
  if(canTurn(selected.key)&&!drawn)loadRear(selected.key).catch(()=>{})
  const {maxH}=size(selected),pt=screenPoint(selected)
  const bounds=work.getBoundingClientRect(),half=editor.offsetWidth/2
  const offset=maxH*view.width*view.zoom/W/2+13
  const top=pt.y-bounds.top-offset-editor.offsetHeight
  const y=top>3||pt.y-bounds.top>bounds.height/2?top:pt.y-bounds.top+offset
  editor.style.top=clamp(y,3,bounds.height-editor.offsetHeight-6)+'px'
  editor.style.left=clamp(pt.x-bounds.left-half,3,bounds.width-half*2-3)+'px'
  editor.querySelector('[data-tool=smaller]').disabled=selected.scale<=.45
  editor.querySelector('[data-tool=bigger]').disabled=selected.scale>=(catalog[selected.key].kind==='wall'?1.25:1.85)
}
function position(){
  const maxX=Math.max(0,(view.width*view.zoom-work.clientWidth)/2+15)
  const maxY=Math.max(0,(view.height*view.zoom-work.clientHeight)/2+15)
  view.x=view.zoom===1?0:clamp(view.x,-maxX,maxX)
  view.y=view.zoom===1?0:clamp(view.y,-maxY,maxY)
  world.style.width=view.width+'px';world.style.height=view.height+'px'
  world.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.zoom+')'
  $('minus').disabled=view.zoom<=1;$('plus').disabled=view.zoom>=2.5
  refreshToolbar()
}
function resize(){
  view.width=Math.min(work.clientWidth,Math.max(1,work.clientHeight-12)*W/H)
  view.height=view.width*H/W
  position()
}
function zoom(value,anchor){
  const next=clamp(value,1,2.5)
  if(anchor){
    view.x+=(anchor.x/W-.5)*view.width*(view.zoom-next)
    view.y+=(anchor.y/H-.5)*view.height*(view.zoom-next)
  }else if(selected&&next>view.zoom){
    view.x=(.5-selected.x/W)*view.width*next
    view.y=(.5-selected.y/H)*view.height*next
  }
  view.zoom=next
  position()
}
function draw(preview=game.state) {
  if(game.challenge && peek)preview={...game.state,items:game.challenge.targets}
  render(canvas,preview,{selected,outline:!drag,targets:peek?[]:game.missing})
  refreshToolbar()
}
function refresh(){
  app.classList.toggle('puzzle',!!game.challenge)
  $('roomName').textContent=game.room.name
  $('undo').disabled=!game.page.past.length
  $('redo').disabled=!game.page.future.length
  $('clear').disabled=!game.state.items.length
  $('layers').disabled=!game.state.items.length
  $('sound').setAttribute('aria-pressed',game.sound)
  $('sound').innerHTML=icon(game.sound?'volume':'muted')
  updateMusic()
  $('puzzleActions').hidden=!game.challenge
  $('peek').setAttribute('aria-pressed',peek)
  if(game.challenge)fillBook()
  draw()
}
function change(fn,selection=null,low=false){
  selected=selection
  const changed=game.edit(fn)
  if(changed)pop(low)
  refresh()
  return changed
}
function step(back){
  if(drag||!game.step(back))return
  selected=null;peek=false;pop(back);refresh()
  if(game.challenge && !game.missing.length)completed()
}
function addItem(it,copied=false) {
  if(game.state.items.length>=capacity){notify('Your room is full. Take a sticker out first.');return}
  if(!change(state=>state.items.push(it),it))return
  const events=['placed',groupTasks[catalog[it.key].group]]
  if(copied)events.push('copied')
  track(events,it.key)
  const target=tray.querySelector('.quest-target')
  if(target?.dataset.key===it.key)target.classList.remove('quest-target')
  const {x,y}=screenPoint(it);spark(x,y)
}
function startPosition(key,offer){
  const kind=catalog[key].kind
  const spots=kind==='wall'?[[246,263],[714,248],[425,190],[615,206],[850,327],[142,331]]:
    kind==='rug'?[[522,569],[361,553],[644,549]]:[[525,555],[337,592],[674,560],[579,639],[472,443],[800,489],[210,483],[594,346],[495,572]]
  const b=work.getBoundingClientRect()
  let best,score=-Infinity
  const delta=game.state.items.length%4*6
  for(const [x,y] of spots){
    const it=newSticker(key,x+delta,y+delta,offer)
    const pt=screenPoint(it)
    const visible=pt.x>=b.left+10&&pt.x<=b.right-10&&pt.y>=b.top+10&&pt.y<=b.bottom-10
    const nearest=Math.min(146,...game.state.items.filter(i=>catalog[i.key].kind===kind).map(i=>Math.hypot(i.x-x,i.y-y)))
    const rank=nearest+(visible?300:0)
    if(rank>score){score=rank;best=it}
  }
  if(score<300)zoom(1)
  return best
}
// New furniture starts facing into the room. Once placed, its
// orientation is under the player's control.
const facesRight=new Set(['bed','sofa','shelf','chair','seat','drawers','desk','closet','piano','tv','bakery','hutch'])
const facesLeft=new Set(['fridge','stove','sink','record'])
function newSticker(key,x,y,offer){
  const side=catalog[key].facing
  const flip=x>500?(side==='right'||facesRight.has(key)):(side==='left'||facesLeft.has(key))
  const item=piece([key,x,y,flip?-1:1])
  if(offer)item.decoration=offer.id
  if(offer?.design)item.design=clone(offer.design)
  return place(item,x,y)
}
function pick(key,pt,offer){
  if(game.challenge){
    const goal=game.missing.find(it=>it.key===key)
    if(!goal)return
    peek=false
    if(pt && Math.hypot(pt.x-goal.x,pt.y-goal.y)>Math.max(128,size(goal).w*.62)){
      notify('Look for the matching outline!')
      const {x,y}=screenPoint(goal);spark(x,y);refresh();return
    }
    change(s=>{
      s.items.push({...goal})
      const rank=it=>game.challenge.targets.findIndex(t=>t.key===it.key)
      s.items.sort((a,b)=>rank(a)-rank(b))
    })
    const {x,y}=screenPoint(goal);spark(x,y)
    if(!game.missing.length)completed()
  }else {
    const it=pt?newSticker(key,pt.x,pt.y,offer):startPosition(key,offer)
    const placed=nestKitten(it,game.state.items,size,!pt)
    if(!pt && placed!==it)zoom(1)
    addItem(placed)
  }
}
async function edit(tool){
  if(!selected||drag)return
  const it=selected, state=game.state
  if(tool==='check'){selected=null;draw();return}
  if(tool==='brush'){make(it);return}
  if(tool==='pencil'){sketch(it);return}
  if(tool==='layers'){layers();return}
  if(tool==='bin'){change(s=>s.items.splice(s.items.indexOf(it),1),null,true);return}
  if(tool==='copy'){addItem(place(clone(it),it.x+(it.x>680?-63:63),it.y+31),true);return}
  if(tool==='turn'&&canTurn(it.key)&&!isDrawing(it.key)&&!it.rear){
    try{await loadRear(it.key)}catch{notify('Could not load the other side. Try again.');return}
    if(it!==selected||drag||dialog.open)return
  }
  const changed=change(()=>{
    if(tool==='flip') it.flip=!it.flip
    if(['front','back','up','down'].includes(tool)){
      if(!restack(state.items,it,tool))notify(tool==='front'||tool==='up'?'Already in front':'Already at the back')
    }
    if(tool==='turn'){
      turn(it)
      if(!paintable(it.key))Object.assign(it,place(it,it.x,it.y))
    }
    if(tool==='smaller'||tool==='bigger'){
      it.scale=clamp(Math.round((it.scale+(tool==='bigger'?.15:-.15))*100)/100,.45,catalog[it.key].kind==='wall'?1.25:1.85)
      Object.assign(it,place(it,it.x,it.y))
    }
  },it)
  if(!changed)return
  if(tool==='turn')track('turned')
  if(tool==='flip')track('flipped')
  if(tool==='smaller'||tool==='bigger')track(['resized',tool])
}
function currentBookPage(){
  if(category===myTab)return albumPage
  if(category===shopTab)return shopPage
  return shelf
}
function showPage(index){
  const at=currentBookPage()
  if(drag||game.challenge||$('pager').hidden){slider.value=at+1;return}
  const count=Number(slider.max)
  const next=(index+count)%count
  if(next===at)return
  if(category===myTab)albumPage=next
  else if(category===shopTab)shopPage=next
  else shelf=next
  if(selected){selected=null;draw()}
  fillBook()
  pop(true)
  // Animate only the art. The grid and its buttons must stay immediately
  // available for taps and drags even while the page is changing.
  if(!reduceMotion.matches)for(const image of tray.querySelectorAll('img, canvas')){
    image.animate([{opacity:.55},{opacity:1}],{duration:115,easing:'ease-out'})
  }
}
function fillBook(){
  const mine=category===myTab&&!game.challenge, bought=category===shopTab&&!game.challenge
  const list=mine?drawings.list:(bought?economy.collection:[])
  const count=(mine||bought)?Math.max(1,Math.ceil(list.length/perPage)):furniturePages.length
  if(mine)albumPage=Math.min(albumPage,count-1)
  if(bought)shopPage=Math.min(shopPage,count-1)
  const browsing=!game.challenge&&(category===0||((mine||bought)&&count>1))
  const page=(mine||bought)?{name:mine?'My stickers':'Shop stickers',
    items:list.slice(currentBookPage()*perPage,(currentBookPage()+1)*perPage)}:
    (category===0?furniturePages[shelf]:groups[category]||groups[0])
  $('book').classList.toggle('album',mine||bought)
  $('manage').hidden=!mine||!list.length
  $('pager').hidden=!browsing
  if(browsing){
    slider.max=count
    const number=currentBookPage()+1
    slider.value=number
    slider.setAttribute('aria-label',mine?'My stickers page':bought?'Shop stickers page':'Furniture page')
    slider.setAttribute('aria-valuetext',page.name+', page '+number+' of '+count)
    for(const [id,label] of [['prevPage','Previous'],['nextPage','Next']]){
      $(id).setAttribute('aria-label',label+(mine?' sticker page':bought?' shop stickers page':' furniture page'))
    }
    if($('stops').children.length!==count)$('stops').replaceChildren(...Array.from({length:count},()=>document.createElement('i')))
  }
  const entries=game.challenge?game.challenge.targets.map(t=>({key:t.key})).reverse():
    (mine||bought)?page.items:page.items.map(key=>({key}))
  $('category').textContent=game.challenge?'Picture puzzle  '+(entries.length-game.missing.length)+' / '+entries.length:page.name
  for(const [idx,el] of [...$('tabs').children].entries()) el.setAttribute('aria-pressed',idx===category)
  tray.replaceChildren()
  if(mine){
    const resume=drawings.get('draft')
    tray.append(button(resume?'Continue drawing':'Draw','<span>'+icon('pencil')+'</span>'+(resume?'Resume':'Draw'),()=>sketch(),'draw-tile'))
    if(!list.length){
      const hint=document.createElement('p')
      hint.textContent='Your drawings go here. Use them in any room!'
      tray.append(hint)
    }
  }
  if(bought&&!list.length){
    const hint=document.createElement('p')
    hint.textContent='Decorations you buy in the shop go here.'
    tray.append(hint,button('Open decoration shop','Open shop',market.openShop,'pill'))
  }
  entries.forEach(({key,id,name})=>{
    const offer=bought?economy.decoration(id):undefined
    const b=button('Add '+(name||catalog[key].name),'',e=>{
      if(!e.detail)pick(key,undefined,offer)
    },'sticker')
    b.dataset.key=key
    if(offer)b.dataset.decoration=offer.id
    const showArt=()=>{
      if(offer){
        const thumb=document.createElement('canvas')
        thumb.width=150;thumb.height=118
        sample(thumb,{key,design:offer.design})
        b.append(thumb)
      }else b.innerHTML=stickerImage(key)
    }
    if(images[key])showArt()
    else {
      b.disabled=true;b.classList.add('waiting')
      loadSticker(key).then(()=>{
        if(!b.isConnected)return
        showArt()
        b.classList.remove('waiting');b.disabled=false
      }).catch(()=>{
        if(b.isConnected)notify('Could not load a sticker. Try this page again.')
      })
    }
    if(game.challenge && !game.missing.some(t=>t.key===key)){
      b.disabled=true;b.innerHTML+='<span class="tick">'+icon('check')+'</span>'
    }
    tray.append(b)
  })
}
function initBook(){
  slider.oninput=()=>showPage(Number(slider.value)-1)
  $('prevPage').onclick=()=>showPage(currentBookPage()-1)
  $('nextPage').onclick=()=>showPage(currentBookPage()+1)
  for(const [id,label,caption] of editTools){
    const el=button(label,icon(id)+(caption||''),()=>edit(id),caption?'caption':'')
    el.dataset.tool=id;editor.append(el)
  }
  groups.forEach(({name,icon,color},index)=>{
    const tab=button(name,stickerImage(icon),()=>{
      if(drag)return
      category=index;selected=null;pop(true);fillBook();draw()
    },'tab')
    tab.style.setProperty('--color',color)
    $('tabs').append(tab)
  })
  const mine=button('My stickers',icon('mine')+'<span>Mine</span>',()=>{
    if(drag)return
    category=myTab;albumPage=0;selected=null;pop(true);fillBook();draw()
  },'tab my-tab')
  mine.style.setProperty('--color','#a7e8da')
  const bought=button('Shop stickers',icon('shop')+'<span>Bought</span>',()=>{
    if(drag)return
    category=shopTab;shopPage=0;selected=null;pop(true);fillBook();draw()
  },'tab my-tab')
  bought.style.setProperty('--color','#ffe19b')
  $('tabs').append(mine,bought)
  fillBook()
}
// Capture the pointer for the whole trip from the book to the room. During
// a drag the model is untouched, so cancellation never changes history.
function finger(e){return {id:e.pointerId,x:e.clientX,y:e.clientY}}
function distance(a,b){return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
function beginPinch(e){
  const a=drag.finger,b=finger(e)
  const box=work.getBoundingClientRect()
  const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2
  cancel()
  pinch={a,b,initial:distance(a,b),zoom:view.zoom,cx,cy,
    originX:cx-box.x-box.width/2-view.x,originY:cy-box.y-box.height/2-view.y,
    panX:view.x,panY:view.y}
  for(const p of [a,b])work.setPointerCapture(p.id)
}
function movePinch(e){
  const g=pinch
  if(g.a.id===e.pointerId)g.a=finger(e)
  else if(g.b.id===e.pointerId)g.b=finger(e)
  else return
  view.zoom=clamp(g.zoom*distance(g.a,g.b)/g.initial,1,2.5)
  const delta=view.zoom/g.zoom-1
  view.x=g.panX+(g.a.x+g.b.x)/2-g.cx-g.originX*delta
  view.y=g.panY+(g.a.y+g.b.y)/2-g.cy-g.originY*delta
  position()
}
function begin(e) {
  if(pinch)return
  if(drag?.finger && !drag.key && e.pointerType==='touch' && work.contains(e.target)){
    e.preventDefault()
    beginPinch(e)
    return
  }
  if(drag||!e.isPrimary||e.button!==0||dialog.open)return
  const sticker=e.target.closest('.sticker')
  if(sticker?.disabled || (!sticker && (!work.contains(e.target)||editor.contains(e.target))))return
  e.preventDefault()
  const p=point(e)
  const item=sticker||game.challenge?null:selected&&over(selected,p.x,p.y)?selected:findItem(game.state.items,p.x,p.y)
  const el=sticker||work
  el.setPointerCapture(e.pointerId)
  const offer=sticker?.dataset.decoration?economy.decoration(sticker.dataset.decoration):undefined
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,key:sticker?.dataset.key,offer,item,el,
    finger:e.pointerType==='touch'?finger(e):null,
    offsetX:(item?.x||0)-p.x,offsetY:(item?.y||0)-p.y,sceneX:view.x,sceneY:view.y}
  const needsDraw=!!selected||peek
  selected=null
  if(peek){peek=false;$('peek').setAttribute('aria-pressed',false)}
  if(needsDraw)draw()
}
function move(e){
  if(pinch){movePinch(e);return}
  if(!drag||e.pointerId!==drag.id)return
  if(drag.finger)drag.finger=finger(e)
  const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY
  if(!drag.moved&&Math.hypot(dx,dy)<6)return
  e.preventDefault()
  drag.moved=true
  const p=point(e),box=work.getBoundingClientRect()
  const inside=inRoom(p.x,p.y)&&e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom
  drag.pt=inside?p:null
  // Horizontal swipes ending on the page browse the book. A finger
  // crossing into the scene always drags the sticker, even in landscape.
  if(drag.key && !$('pager').hidden){
    const bounds=tray.parentElement.getBoundingClientRect()
    const overPage=e.clientX>=bounds.left-14 && e.clientX<=bounds.right+14 &&
      e.clientY>=bounds.top-6 && e.clientY<=bounds.bottom+6
    const swiping=!inside && overPage && Math.abs(dx)>Math.abs(dy)*1.25
    drag.turn=swiping && Math.abs(dx)>38 ? -Math.sign(dx) : 0
    tray.style.translate=swiping&&!reduceMotion.matches?clamp(dx*.13,-15,15)+'px 0':''
    if(swiping){
      $('floating').hidden=true
      if(drag.painter)drag.painter.frame(null)
      return
    }
  }
  if(!drag.item&&!drag.key){
    view.x=drag.sceneX+dx;view.y=drag.sceneY+dy;position();return
  }
  const it=drag.item||newSticker(drag.key,p.x,p.y,drag.offer)
  const moved=drag.item?place(it,p.x+drag.offsetX,p.y+drag.offsetY):it
  const next=nestKitten(moved,game.state.items.filter(i=>i!==drag.item),size)
  drag.nested=next!==moved
  drag.painter ||= dragPainter(canvas,game.state,drag.item,catalog[it.key].kind,game.missing)
  $('floating').hidden=inside
  if(inside){
    drag.next=next
  }else{
    const {maxW,flatH}=size(it)
    const f=$('floating')
    if(drag.outside!==it.flip){
      const thumb=f.firstElementChild
      // A single long, thin pen line can be much taller than it is wide.
      const unit=320/Math.max(maxW,flatH)
      thumb.width=Math.max(1,Math.round(maxW*unit));thumb.height=Math.max(1,Math.round(flatH*unit))
      sample(thumb,it)
      drag.outside=it.flip
    }
    const width=clamp(Math.max(maxW,flatH)*view.width/W,55,168)*maxW/Math.max(maxW,flatH)
    f.style.cssText='left:'+e.clientX+'px;top:'+e.clientY+'px;width:'+width+'px'
  }
  drag.painter.frame(inside?next:null)
}
function end(e){
  if(pinch && [pinch.a.id,pinch.b.id].includes(e.pointerId)){
    if(e.type==='lostpointercapture'&&work.hasPointerCapture(e.pointerId))return
    pinch=null
    return
  }
  if(!drag||drag.id!==e.pointerId)return
  if(e.type==='pointerup'&&(drag.moved||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6))move(e)
  const d=drag
  drag=null
  tray.style.translate=''
  d.painter?.dispose()
  $('floating').hidden=true
  if(d.el.hasPointerCapture(d.id))d.el.releasePointerCapture(d.id)
  if(e.type!=='pointerup'){draw();return}
  if(d.turn){showPage(currentBookPage()+d.turn);return}
  if(d.key && (!d.moved||d.pt)){pick(d.key,d.pt,d.offer);return}
  if(d.item){
    if(d.moved && d.pt) {
      if(change(s=>{
        s.items.splice(s.items.indexOf(d.item),1,d.next)
        if(d.nested)restack(s.items,d.next,'front')
      }))track('moved')
      return
    }else if(!d.moved)selected=d.item
  }
  draw()
}
function cancel() {
  pinch=null
  if(drag)end({type:'pointercancel',pointerId:drag.id})
}
function keyboard(e){
  if(dialog.open||drag||e.altKey)return
  const key=e.key
  if((e.ctrlKey||e.metaKey)&&key.toLowerCase()==='z'){e.preventDefault();step(!e.shiftKey);return}
  if(e.ctrlKey||e.metaKey||e.target===slider)return
  if(key==='Escape'){selected=null;draw();return}
  if(!game.challenge&&e.target===canvas && (key==='Enter'||key===' ')){
    e.preventDefault()
    const items=orderedForKeys()
    selected=items[(items.indexOf(selected)+1)%items.length]||null
    draw();if(selected)notify(stickerName(selected))
    return
  }
  if(!selected)return
  if(key.toLowerCase()==='r')edit('turn')
  if(key==='['||key===']')edit(key==='['?'down':'up')
  if(['Backspace','Delete'].includes(key)){e.preventDefault();edit('bin')}
  if(key==='+'||key==='=')edit('bigger')
  if(key==='-')edit('smaller')
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key]
  if(dir){
    e.preventDefault()
    const dist=e.shiftKey?25:7
    const next=place(selected,selected.x+dir[0]*dist,selected.y+dir[1]*dist)
    if(change(()=>Object.assign(selected,next),selected))track('moved')
  }
}
function orderedForKeys(){return ordered(game.state.items).reverse()}
function setup(){
  app.addEventListener('pointerdown',begin)
  window.addEventListener('pointermove',move,{passive:false})
  window.addEventListener('pointerup',end)
  window.addEventListener('pointercancel',end)
  window.addEventListener('lostpointercapture',end)
  window.addEventListener('blur',cancel)
  window.addEventListener('keydown',keyboard)
  work.addEventListener('pointermove',e=>{
    if(drag||game.challenge)return
    const p=point(e)
    canvas.style.cursor=findItem(game.state.items,p.x,p.y)?'grab':view.zoom>1?'move':'default'
  })
  work.addEventListener('wheel',e=>{
    if(drag||e.ctrlKey)return
    e.preventDefault()
    if(Math.abs(e.deltaY)>0)zoom(view.zoom-Math.sign(e.deltaY)*.16,point(e))
  },{passive:false})
  $('plus').onclick=()=>zoom(view.zoom+.5)
  $('minus').onclick=()=>zoom(view.zoom-.5)
  $('fit').onclick=()=>zoom(1)
  $('sound').onclick=()=>{game.sound=!game.sound;game.save();pop();refresh();notify(game.sound?'Sticker sounds on':'Sticker sounds off')}
  $('music').onclick=showMusic
  $('maker').onclick=()=>make()
  $('draw').onclick=()=>sketch()
  $('manage').onclick=manageDrawings
  $('layers').onclick=layers
  $('undo').onclick=()=>step(true)
  $('redo').onclick=()=>step(false)
  $('roomChoice').onclick=chooseRoom
  $('save').onclick=savePicture
  $('style').onclick=styleRoom
  $('help').onclick=help
  $('tasks').onclick=market.openTasks
  $('shop').onclick=market.openShop
  setInterval(market.tick,1000)
  window.addEventListener('storage',e=>{
    if(e.key!==economyKey&&e.key!==null)return
    const owned=economy.collection.length
    economy.sync()
    market.tick()
    if(category===shopTab&&!drag&&owned!==economy.collection.length)fillBook()
  })
  $('guide').onclick=guide
  $('clear').onclick=clearRoom
  $('exit').onclick=()=>{game.exitPuzzle();reset()}
  $('peek').onclick=()=>{peek=!peek;refresh()}
  $('close').onclick=()=>{if(!dialog.dataset.busy)close()}
  dialog.onclick=e=>{if(e.target===dialog&&!dialog.dataset.busy){
    const b=dialog.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
  }}
  dialog.addEventListener('close',()=>{
    if(dialog.open)return
    dialog.className='';content.replaceChildren();draw()
    if(category===myTab||category===shopTab)fillBook()
  })
  new ResizeObserver(resize).observe(work)
  resize()
}
function reset(nextCategory=0){
  category=nextCategory;selected=null;peek=false;zoom(1)
  fillBook();refresh();resize();pop()
}
function close(){dialog.close()}
function show(title,body=''){
  cancel()
  selected=null;draw()
  dialog.className=''
  $('title').textContent=title
  content.innerHTML=body
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  return content
}
function actions(...buttons){
  const row=document.createElement('div')
  row.className='actions'
  for(const [label,action,main,custom] of buttons){
    row.append(button(label,custom||label,action,'pill'+(main?' primary':'')))
  }
  content.append(row)
  return row
}
function showPicture(state,width=500){
  const img=document.createElement('img')
  img.className='preview'
  img.alt=game.room.name+' picture'
  img.src=picture(state,width).toDataURL('image/png')
  content.append(img)
  return img
}
function updateMusic(){
  const {pick,volume}=music.prefs
  const playing=!!pick&&!music.warning
  $('music').setAttribute('aria-pressed',playing)
  if(!$('songs'))return
  for(const song of $('songs').children){
    const chosen=playing&&pick===song.dataset.track
    song.setAttribute('aria-pressed',chosen)
    song.lastElementChild.innerHTML=icon(chosen?'pause':'play')
  }
  $('musicLevel').value=Math.round(volume*100)
  $('musicValue').textContent=$('musicLevel').value+'%'
  $('musicStatus').textContent=music.warning|| (music.loading?'Loading music…':
    !playing?'Tap a song to play.':!volume?'Turn up the music volume to listen.':'Tap the song again to turn it off.')
}
function showMusic(){
  show('Music','<div id="songs"></div><label class="music-control" for="musicLevel">Music volume <output id="musicValue"></output></label>'+
    '<input type="range" aria-label="Music volume" min="0" max="100" id="musicLevel">'+
    '<p id="musicStatus" role="status"></p>')
  for(const {name,id,key,mood} of tracks){
    const play=button(name,stickerImage(key)+'<span>'+name+'<small>'+mood+'</small></span><i></i>',
      ()=>music.select(music.prefs.pick===id&&!music.warning?'':id),'song')
    play.dataset.track=id
    $('songs').append(play)
  }
  $('musicLevel').oninput=e=>music.volume(Number(e.target.value)/100)
  actions(['Done',close,true])
  updateMusic()
}
function sketch(original){
  if(game.challenge||drag)return
  show(original?'Edit drawing':'Draw a sticker')
  dialog.className='sketchpad'
  openSketchpad({content,button,original,done:async record=>{
    if(record.key===original?.key){selected=original;close();return}
    await loadSticker(record.key)
    category=myTab;albumPage=0
    const full=!original&&game.state.items.length>=capacity
    if(original){
      const next={...original,key:record.key}
      if(!record.back)delete next.rear
      else delete next.tilt
      const piece=place(next,next.x,next.y)
      change(s=>s.items.splice(s.items.indexOf(original),1,piece),piece)
      const pt=screenPoint(piece)
      spark(pt.x,pt.y)
    }else if(!full)addItem(startPosition(record.key))
    if(!original)track('drawn')
    close()
    if(drawings.mode==='memory')notify('Saving is off. Your sticker is here until you leave.')
    else if(full)notify('Saved in My stickers. Your room is full.')
    else notify(original?'New version saved in My stickers!':'Saved in My stickers!')
  }})
}
function manageDrawings(){
  show('My stickers','<p>Tap a sticker to add it. The bin takes it out of the book only.</p><div class="layer-list"></div>')
  dialog.className='layers'
  const list=content.lastElementChild
  for(const art of drawings.list){
    const row=document.createElement('div')
    row.className='layer'
    const use=button('Add '+art.name,'',()=>{close();pick(art.key)},'layer-choice')
    use.disabled=true
    const thumb=document.createElement('canvas')
    thumb.width=120;thumb.height=88
    use.append(thumb,art.name)
    loadSticker(art.key).then(()=>{
      if(!use.isConnected)return
      sample(thumb,{key:art.key,flip:false})
      use.disabled=false
    })
    row.append(use,button('Remove '+art.name+' from book',icon('bin'),()=>removeDrawing(art),'step'))
    list.append(row)
  }
  actions(['Done',close,true])
}
function removeDrawing(art){
  show('Remove from book?','<p>Copies in your rooms will stay where they are.</p>')
  if(urls[art.key])content.insertAdjacentHTML('afterbegin','<div class="remove-preview">'+stickerImage(art.key)+'</div>')
  actions(['Keep',manageDrawings],['Remove',async e=>{
    e.currentTarget.disabled=true
    try{
      await drawings.remove(art.key,game.uses(art.key))
      close();fillBook()
    }catch{
      content.querySelector('p').textContent='Could not update the book. Your sticker is safe.'
    }
  },true])
}
function make(original){
  if(game.challenge)return
  if(!original&&game.state.items.length>=capacity){notify('Your room is full. Take a sticker out first.');return}
  show('Furniture maker')
  dialog.className='maker'
  openMaker({content,game,original,button,pop,done:design=>{
    if(original){
      const {x,y,scale,plane}=original
      const updated=place({...design,scale,...(plane==null?{}:{plane})},x,y)
      change(s=>s.items.splice(s.items.indexOf(original),1,updated),updated)
      const pt=screenPoint(updated)
      spark(pt.x,pt.y)
    }else{
      const pos=startPosition(design.key)
      addItem(place({...pos,...design},pos.x,pos.y))
    }
    if(game.remember(design))track('made')
    close()
  }})
}
function layers(){
  if(game.challenge)return
  const chosen=selected
  show('Layers','<p>Front is at the top. Use the arrows to move a sticker, or tap its picture to pick it up.</p><div class="layer-list"></div>')
  dialog.className='layers'
  const list=content.lastElementChild
  const rows=new Map()
  function sync(){
    const items=orderedForKeys()
    for(const [i,item] of items.entries()){
      const row=rows.get(item)
      row.children[1].disabled=i===0
      row.children[2].disabled=i===items.length-1
      if(row!==list.children[i])list.insertBefore(row,list.children[i]||null)
    }
  }
  for(const item of orderedForKeys()){
    const row=document.createElement('div'),name=stickerName(item)
    row.className='layer'
    rows.set(item,row)
    const choose=button('Select '+name,'',()=>{
      close();selected=item
      const pt=screenPoint(item),b=work.getBoundingClientRect()
      if(pt.x<b.left||pt.x>b.right||pt.y<b.top||pt.y>b.bottom)zoom(1)
      draw()
    },'layer-choice')
    const thumb=document.createElement('canvas')
    thumb.width=120;thumb.height=88
    sample(thumb,item)
    choose.append(thumb,name)
    row.append(choose)
    if(item===chosen)row.classList.add('moving')
    for(const [dir,label] of [['up','forward'],['down','backward']]){
      const moveOne=button('Move '+name+' '+label,icon(dir),()=>{
        change(s=>restack(s.items,item,dir))
        list.querySelector('.moving')?.classList.remove('moving')
        row.classList.add('moving')
        sync()
        row.scrollIntoView({block:'nearest'})
      },'step')
      row.append(moveOne)
    }
    list.append(row)
  }
  sync()
  if(chosen)rows.get(chosen)?.scrollIntoView({block:'nearest'})
  actions(['Done',close,true])
}
function enterRoom(index,nextCategory){
  game.exitPuzzle()
  game.index=index
  track('visited')
  game.save();close();reset(nextCategory)
}
function findSticker(key,roomIndex=game.index){
  // A hint opens the right page, leaving the actual decorating to the player.
  if(game.challenge){
    close();notify('Finish or exit the puzzle to decorate your room.')
    return
  }
  const group=catalog[key].group
  if(group===0)shelf=furniturePages.findIndex(page=>page.items.includes(key))
  if(roomIndex!==game.index)enterRoom(roomIndex,group)
  else {close();category=group;fillBook()}
  const target=tray.querySelector('[data-key="'+key+'"]')
  target.classList.add('quest-target')
  target.focus({preventScroll:true})
}
function chooseRoom(){
  show('Choose a room','<div class="room-grid"></div><p>Each room saves in this browser.</p>')
  if(storageWarning)content.lastElementChild.textContent='Saving is off in this browser. Save a picture before leaving.'
  rooms.forEach((r,i)=>{
    const b=button(r.name,'',()=>enterRoom(i),'room-card')
    const ctx=surface(W,H,.32)
    render(ctx.canvas,game.pages[i].state)
    b.append(ctx.canvas,r.name)
    if(i===game.index)b.setAttribute('aria-current','true')
    content.firstElementChild.append(b)
  })
}
function styleRoom(){
  const draft=clone(game.state)
  show('Wallpaper & floor')
  const preview=showPicture(draft)
  for(const [prop,title,options] of [['theme','Wallpaper',themes],['floor','Floor',floors]]){
    const heading=document.createElement('h3');heading.textContent=title
    const row=document.createElement('div');row.className='swatches'
    options.forEach(([name,color],i)=>{
      const swatch=button(name,draft[prop]===i?icon('check'):'',()=>{
        draft[prop]=i
        for(const [j,child] of [...row.children].entries()){
          child.setAttribute('aria-pressed',j===i);child.innerHTML=i===j?icon('check'):''
        }
        preview.src=picture(draft,500).toDataURL()
        pop()
      })
      swatch.style.backgroundColor=color
      swatch.setAttribute('aria-pressed',draft[prop]===i)
      row.append(swatch)
    })
    content.append(heading,row)
  }
  actions(['Cancel',close],['Done',()=>{
    const events=[]
    if(!game.challenge){
      if(game.state.theme!==draft.theme)events.push('wallpaper')
      if(game.state.floor!==draft.floor)events.push('floor')
    }
    if(change(s=>{s.theme=draft.theme;s.floor=draft.floor})&&events.length)track(events)
    close()
  },true])
}
function clearRoom(){
  show('Clear this room?','<p>Take all the stickers out of '+game.room.name+'? You can undo this.</p>')
  actions(['Keep playing',close],['Clear room',()=>{change(s=>s.items=[],null,true);close()},true])
}
function help(){
  show('How to play',
    '<div class="how">'+stickerImage('sofa')+'<p>Pick a colorful tab. Drag a sticker into your room or tap once to add it.</p></div>'+
    '<div class="how">'+stickerImage('cat')+'<p>Swipe across the furniture or slide the pink dot to find couches, beds, cat beds and playroom toys. Try adding a cat bed and then a kitten!</p></div>'+
    '<div class="how">'+icon('turn')+'<p>Tap furniture and press Turn four times to see every side. You can also make it bigger, smaller, flip it, copy it or take it out.</p></div>'+
    '<div class="how">'+icon('layers')+'<p>Does a table look like it’s on the couch? Tap the table and choose Back. Use Front to bring it up, or open Layers to find a hidden sticker.</p></div>'+
    '<div class="how">'+icon('brush')+'<p>Tap Make to design furniture, or tap a piece and press Paint. Pick colors, add a pattern and tap on stamps. Find your creations under Saved.</p></div>'+
    '<div class="how">'+icon('pencil')+'<p>Tap Draw to make your own sticker. Use a finger or mouse to draw. Fill colors in closed shapes. The guide lines stay on the paper.</p></div>'+
    '<div class="how">'+icon('mine')+'<p>Tap Make sticker to put it in your room. Find it again in the Mine tab. Tap a drawing in your room and choose Edit to make a new version.</p></div>'+
    '<div class="how">'+icon('turn')+'<p>Try drawing a Back too. With both sides, Turn keeps your furniture upright. With one side, Turn spins the drawing like a paper sticker.</p></div>'+
    '<div class="how">'+icon('music')+'<p>Tap the notes to choose a song. Tap the same song to stop it. The speaker turns sticker sounds on and off.</p></div>'+
    '<div class="how">'+icon('palette')+'<p>Paint the walls and floor. Tap the room name to visit another room.</p></div>'+
    '<div class="how">'+icon('guide')+'<p>Open Tasks to earn coins with Quests and Goals. Tap a quest picture to find that sticker in the book. Remember to claim your rewards!</p></div>'+
    '<div class="how">'+icon('shop')+'<p>Quests and the shop each refresh free every 6 hours. Spend 50 coins to refresh either one early. Find your new furniture under Bought.</p></div>'+
    '<div class="how">'+icon('fit')+'<p>Pinch or use + for a closer look. Drag an empty spot to look around. Tap the corners to zoom back out.</p></div>'+
    '<div class="how">'+icon('guide')+'<p>Open the little book to play a picture puzzle. Tap a sticker for help placing it.</p></div>'+
    '<div class="how">'+icon('camera')+'<p>Rooms save in this browser. Save a picture to keep a copy outside the game.</p></div>')
  actions(['Got it',close,true])
}
function guide(){
  show('Picture puzzle')
  showPicture({...game.state,items:game.room.puzzle.map(piece)})
  content.insertAdjacentHTML('beforeend','<p>Match the stickers to their outlines. Your own room stays just as you left it.</p>')
  actions(['Free play',close],['Start puzzle',()=>{game.startPuzzle();close();reset()},true])
}
function completed(){
  if(!game.challenge.rewarded){
    game.challenge.rewarded=true
    track('puzzle')
  }
  spark(innerWidth/2,innerHeight/2,42)
  show('You did it!')
  showPicture(game.state)
  content.insertAdjacentHTML('beforeend','<p>Go back to your own room or use this picture as your new room. You can undo the swap.</p>')
  actions(['My room',()=>{game.exitPuzzle();close();reset()}],['Use picture',()=>{game.exitPuzzle(true);close();reset()},true])
}
async function savePicture(){
  show('Save picture')
  const img=showPicture(game.state,1600)
  const touch=matchMedia('(pointer:coarse)').matches
  const p=document.createElement('p')
  p.textContent=touch?'Touch and hold the picture to save it, or use the buttons below.':'Download a picture of your room without the controls.'
  content.append(p)
  const fileName=game.room.name.toLowerCase().replaceAll(' ','-')+'.png'
  const row=actions(['Download',()=>{
    const a=document.createElement('a');a.download=fileName;a.href=img.src
    document.body.append(a);a.click();a.remove()
  },true,icon('download')+'Download'])
  if(navigator.canShare && navigator.share){
    const bytes=Uint8Array.from(atob(img.src.split(',')[1]),c=>c.charCodeAt(0))
    const file=new File([bytes],fileName,{type:'image/png'})
    if(!navigator.canShare({files:[file]}))return
    row.prepend(button('Share picture',icon('share')+'Share',async()=>{
      try{await navigator.share({files:[file]})}catch(err){if(err.name!=='AbortError')p.textContent='You can still save the picture with Download.'}
    },'pill'))
  }
}

async function boot(){
  try{
    await drawings.open()
    await loadArt(game.pages.flatMap(pg=>pg.state.items))
    initBook();setup();refresh()
    market.updateBalance()
    track('visited')
    $('loading').hidden=true
    Promise.allSettled(Object.keys(catalog).filter(key=>!isDrawing(key)&&!catalog[key].shopExclusive).map(loadSticker))
    if(!game.save()){storageWarning=true;notify('Saving is off. Use Save to keep a picture.')}
    if('serviceWorker'in navigator && location.protocol!=='file:'&&!window.embedded){
      navigator.serviceWorker.register('./sw.js').catch(()=>{})
    }
  }catch(err){
    console.error(err)
    $('loading').innerHTML='<span>Could not open the sticker book. <button class="pill">Try again</button></span>'
    $('loading').querySelector('button').onclick=()=>location.reload()
  }
}
boot()
