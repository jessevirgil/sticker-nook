import {icon} from './icons.js'
import {drawings} from './sketches.js'
import {newPage,decodePage,stroke,pageHistory,cutout,bounds,pour,paperWidth as W,paperHeight as H} from './paper.js'

const tools=[
  ['pen','Pen','pencil'],['line','Line','line'],['box','Box','box'],
  ['oval','Oval','oval'],['fill','Fill','bucket'],['erase','Erase','erase']
]
const paints=[
  ['Cocoa','#75432e'],['Black','#292331'],['White','#ffffff'],['Sand','#ffdda3'],
  ['Oak','#bd7749'],['Coral','#fa7467'],['Pink','#ffaac6'],['Berry','#cd376b'],['Red','#db3430'],
  ['Orange','#ff913f'],['Sunflower','#ffd34a'],['Lime','#b6d861'],['Leaf','#459963'],
  ['Mint','#74dcc4'],['Sky','#8fd1ff'],['Blue','#497bd9'],['Purple','#ac85e8']
]
const touch=(node,pressed)=>node.setAttribute('aria-pressed',pressed)
const clamp=(n,max)=>Math.max(0,Math.min(max,n))

export function openSketchpad({content,button,original,done}){
  const dialog=content.closest('dialog')
  const base=original?drawings.get(original.key):drawings.get('draft')
  let active=original?.rear?1:0,edge=base?.edge??true
  let tool='pen',color=paints[0][1],width=12,eraser=40
  let current=null,redraw=0,messageTimer,draftTimer,loading=!!base,saving=false,finished=false,dirty=false
  const before=newPage()
  content.innerHTML=`
    <div class="sketch-page">
    <div class="paper-tools">
      <div class="paper-history"></div>
      <div class="paper-sides" role="group" aria-label="Drawing side"></div>
      <div class="paper-settings"></div>
    </div>
    <div class="drawing-board guide-lines">
      <div class="ink-message" role="status" hidden></div>
    </div>
    </div>
    <div class="sketch-controls">
    <div class="brush-row" role="group" aria-label="Drawing tools"></div>
    <div class="paint-options">
      <label class="stroke-width"><span class="size-dot"><i></i></span>Size
        <input type="range" min="3" max="72" value="12" aria-label="Brush size">
      </label>
      <input class="art-name" type="text" maxlength="28" autocomplete="off" spellcheck="false"
        placeholder="Name it!" title="Optional sticker name" aria-label="Sticker name">
    </div>
    <div class="ink-colors" role="group" aria-label="Paint colors"></div>
    <div class="drawing-actions"></div>
    </div>`
  const get=sel=>content.querySelector(sel)
  const board=get('.drawing-board'),message=get('.ink-message'),name=get('.art-name')
  const range=get('input[type=range]'),bar=get('.brush-row'),palette=get('.ink-colors')
  const actions=get('.drawing-actions')
  name.value=base?.name||''
  const sides=['Front','Back'].map((label,i)=>{
    const ctx=newPage()
    ctx.canvas.className='ink-canvas'
    ctx.canvas.setAttribute('aria-label',label+' drawing canvas')
    ctx.canvas.hidden=i!==active
    board.append(ctx.canvas)
    const choose=button(label,'',()=>selectSide(i),'side')
    const thumb=document.createElement('canvas')
    thumb.width=70;thumb.height=60
    choose.append(thumb,label)
    get('.paper-sides').append(choose)
    return {ctx,choose,thumb,history:pageHistory(ctx),box:null,png:null}
  })
  const page=()=>sides[active]
  const undo=button('Undo drawing',icon('undo'),()=>history(true))
  const redo=button('Redo drawing',icon('redo'),()=>history(false))
  const grid=button('Guide grid',icon('grid'),()=>touch(grid,board.classList.toggle('guide-lines')))
  const clear=button('Clear this side',icon('bin'),()=>{
    if(!free()||!page().box)return
    const {ctx,history}=page()
    history.remember(ctx)
    ctx.clearRect(0,0,W,H)
    updatePage();say('Cleared. Tap Undo to bring it back.')
  })
  get('.paper-history').append(undo,redo)
  get('.paper-settings').append(grid,clear)
  touch(grid,true)
  const border=button('White edge','<i>'+icon('check')+'</i>White edge',()=>{
    if(!free())return
    edge=!edge
    touch(border,edge)
    for(const side of sides)thumbnail(side)
    changed()
  },'edge')
  touch(border,edge)
  const label=original?'Apply':'Make sticker'
  const make=button(label,icon('check')+label,finish,'pill primary')
  actions.append(border,make)

  function free(){return !current&&!loading&&!saving&&!finished}
  function say(text,hold=false){
    clearTimeout(messageTimer)
    message.hidden=false;message.textContent=text
    if(!hold)messageTimer=setTimeout(()=>message.hidden=true,2650)
  }
  function selectSide(i){
    if(!free())return
    active=i
    message.hidden=true
    sides.forEach(({ctx},index)=>ctx.canvas.hidden=index!==i)
    if(active&&!page().box)say('Draw the other side here.')
    refresh()
  }
  function thumbnail({ctx,box,thumb}){
    const c=thumb.getContext('2d')
    c.clearRect(0,0,thumb.width,thumb.height)
    thumb.hidden=!box
    if(!box)return
    const paper=cutout(ctx.canvas,box,edge)
    const scale=Math.min(68/paper.width,58/paper.height)
    const w=paper.width*scale,h=paper.height*scale
    c.imageSmoothingQuality='high'
    c.drawImage(paper,(70-w)/2,(60-h)/2,w,h)
    paper.width=0
  }
  function refresh(){
    const {history,box}=page()
    undo.disabled=!free()||!history.canUndo
    redo.disabled=!free()||!history.canRedo
    clear.disabled=!free()||!box
    make.disabled=!free()||!sides.some(s=>s.box)
    for(const [i,side] of sides.entries())touch(side.choose,active===i)
  }
  function updatePage(){
    page().png=null
    page().box=bounds(page().ctx)
    thumbnail(page());refresh();changed()
  }
  function history(back){
    if(!free())return
    const {history}=page()
    if(back)history.undo()
    else history.redo()
    message.hidden=true
    updatePage()
  }
  function sizeDot(){
    const n=tool==='erase'?eraser:width
    range.value=n
    range.disabled=tool==='fill'
    const dot=get('.size-dot i')
    dot.style.width=tool==='fill'?'16px':Math.round(4+n*.29)+'px'
    dot.style.backgroundColor=tool==='erase'?'white':color
  }
  range.oninput=()=>{
    if(tool==='erase')eraser=Number(range.value)
    else width=Number(range.value)
    sizeDot()
  }
  function chooseTool(next){
    if(current||saving)return
    tool=next
    for(const b of bar.children)touch(b,b.dataset.pen===tool)
    sizeDot()
    board.dataset.tool=tool
    message.hidden=true
    if(tool==='fill')say('Tap inside a closed shape.')
    if(tool==='box'||tool==='oval'||tool==='line')say('Drag to draw a '+(tool==='oval'?'round shape':tool)+'.')
  }
  for(const [key,title,art] of tools){
    const b=button(title,icon(art)+title,()=>chooseTool(key))
    b.dataset.pen=key
    bar.append(b)
  }
  function choosePaint(value){
    color=value
    for(const b of palette.querySelectorAll('button'))touch(b,b.dataset.paint===color)
    picker.value=value
    custom.classList.toggle('picked',!paints.some(([,c])=>c===color))
    if(tool==='erase')chooseTool('pen')
    sizeDot()
  }
  for(const [label,hex] of paints){
    const b=button(label,'',()=>choosePaint(hex),'swatch')
    b.style.background=hex
    b.dataset.paint=hex
    palette.append(b)
  }
  const custom=document.createElement('label')
  custom.className='rainbow swatch'
  custom.innerHTML=icon('plus')
  const picker=document.createElement('input')
  picker.type='color';picker.title='Any color';picker.setAttribute('aria-label','Any color')
  picker.oninput=picker.onchange=()=>choosePaint(picker.value)
  custom.append(picker)
  palette.append(custom)
  choosePaint(color);chooseTool('pen')
  function position(e,canvas){
    const box=canvas.getBoundingClientRect()
    return {x:clamp((e.clientX-box.left)/box.width*W,W-1),y:clamp((e.clientY-box.top)/box.height*H,H-1)}
  }
  function start(e){
    if(!free()||!e.isPrimary||e.button!==0)return
    e.preventDefault()
    name.blur()
    message.hidden=true
    const {ctx,history}=page(),p=position(e,ctx.canvas)
    before.clearRect(0,0,W,H)
    before.drawImage(ctx.canvas,0,0)
    if(tool==='fill'){
      const image=ctx.getImageData(0,0,W,H)
      const result=pour(image.data,W,H,Math.floor(p.x),Math.floor(p.y),color)
      if(result==='open')say('Close the outline first.')
      if(result==='filled'){
        history.remember(before)
        ctx.putImageData(image,0,0)
        updatePage()
      }
      return
    }
    ctx.canvas.setPointerCapture(e.pointerId)
    current={id:e.pointerId,points:[p],width:tool==='erase'?eraser:width,tool,color}
    refresh()
    render()
  }
  function render(){
    redraw=0
    if(!current)return
    const {ctx}=page()
    ctx.clearRect(0,0,W,H)
    ctx.drawImage(before.canvas,0,0)
    stroke(ctx,current.tool,current.points,current.width,current.color)
  }
  function move(e){
    if(!current||e.pointerId!==current.id)return
    const {points,tool}=current
    const batch=e.getCoalescedEvents?.()
    for(const event of batch?.length?batch:[e]){
      const p=position(event,page().ctx.canvas),last=points.at(-1)
      if(Math.hypot(p.x-last.x,p.y-last.y)<.55)continue
      if(tool==='pen'||tool==='erase'){
        if(points.length<12000)points.push(p)
        else points[points.length-1]=p
      }else points[1]=p
    }
    if(!redraw)redraw=requestAnimationFrame(render)
  }
  function end(e){
    if(!current||e.pointerId!==current.id)return
    if(e.type==='pointerup')move(e)
    cancelAnimationFrame(redraw)
    render()
    const {history}=page()
    history.remember(before,current.points,current.width)
    current=null
    updatePage()
  }
  for(const {ctx} of sides){
    ctx.canvas.onpointerdown=start
    ctx.canvas.onpointermove=move
    ctx.canvas.onpointerup=ctx.canvas.onpointercancel=ctx.canvas.onlostpointercapture=end
  }
  function picture(){
    // Reuse an untouched side byte-for-byte. Re-encoding on every resume,
    // rename or back edit can slowly shift translucent edges on WebKit.
    const [front,back]=sides.map(s=>s.box?(s.png||=s.ctx.canvas.toDataURL('image/png')):null)
    if(!front&&!back)return null
    return {front,back,edge,name:name.value.trim()}
  }
  function changed(){
    if(original||finished||saving||loading)return
    dirty=true
    clearTimeout(draftTimer)
    draftTimer=setTimeout(keepDraft,380)
  }
  function keepDraft(){
    if(original||!dirty||finished||saving||current)return
    dirty=false
    const art=picture()
    drawings.draft(art).catch(()=>{
      dirty=true
      if(board.isConnected)say('Draft could not be saved. Keep this page open.')
    })
  }
  name.oninput=changed
  async function finish(){
    if(!free())return
    const result=picture()
    if(!result)return
    const pictureToKeep=result.front?result:{...result,front:result.back,back:null}
    saving=true
    dialog.dataset.busy='true'
    content.inert=true
    clearTimeout(draftTimer)
    refresh()
    try{
      const unchanged=original&&!base?.hidden&&['front','back','name','edge'].every(key=>pictureToKeep[key]===base[key])
      const saved=unchanged?base:await drawings.save(pictureToKeep)
      finished=true
      if(!original)await drawings.draft(null).catch(()=>{})
      await done(saved)
    }catch{
      finished=false
      say('Could not save. Check free space on this device.',true)
    }finally{
      saving=false;content.inert=false
      delete dialog.dataset.busy
      if(!finished)refresh()
    }
  }
  function keyboard(e){
    if(e.target===name||!(e.metaKey||e.ctrlKey))return
    if(e.key.toLowerCase()==='z'){e.preventDefault();history(!e.shiftKey)}
    if(e.key.toLowerCase()==='y'){e.preventDefault();history(false)}
  }
  function closing(e){if(saving)e.preventDefault()}
  function hiding(){
    if(current)end({pointerId:current.id})
    keepDraft()
  }
  function cleanup(){
    hiding()
    clearTimeout(draftTimer);clearTimeout(messageTimer);cancelAnimationFrame(redraw)
    dialog.removeEventListener('keydown',keyboard)
    dialog.removeEventListener('cancel',closing)
    document.removeEventListener('visibilitychange',hiding)
    window.removeEventListener('pagehide',hiding)
    for(const {ctx} of sides)ctx.canvas.width=0
    before.canvas.width=0
  }
  dialog.addEventListener('close',cleanup,{once:true,capture:true})
  dialog.addEventListener('cancel',closing)
  dialog.addEventListener('keydown',keyboard)
  document.addEventListener('visibilitychange',hiding)
  window.addEventListener('pagehide',hiding)
  async function init(){
    refresh()
    if(base){
      try{
        const pictures=await Promise.all([base.front,base.back].map(s=>s?decodePage(s):null))
        if(!board.isConnected)return
        for(const [i,img] of pictures.entries())if(img){
          sides[i].ctx.drawImage(img,0,0)
          sides[i].png=i?base.back:base.front
          sides[i].box=bounds(sides[i].ctx)
        }
        if(!original)say('Your drawing is still here.')
      }catch{say('Could not reopen this drawing.')}
    }
    for(const side of sides)thumbnail(side)
    loading=false;refresh()
    if(!original&&!base?.front&&base?.back)selectSide(1)
  }
  init()
}
