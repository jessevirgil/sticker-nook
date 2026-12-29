import {catalog} from './catalog.js'
import {clone,template} from './game.js'
import {motifs,stamps,defaultDesign,turn,facing,face} from './arrange.js'
import {images,loadRear,loadSticker,sample} from './paint.js'
import {drawMark,drawRepeat} from './fabric.js'
import {icon} from './icons.js'

// Small families fit in two rows on a phone. All the furniture in the
// regular book is here along with the kitchen pieces and decorations.
export const families=[
  ['Couches','sofa sectional cloudsofa lilacsofa rattan berrysofa sunsetsofa'],
  ['Beds','bed canopy bunk daisybed berrybed cloudbed honeybed'],
  ['Cat beds','catcave bowbed fishbed mushroom bananabed moonbed'],
  ['Chairs','chair seat rocker bench swing beanbag stool'],
  ['Tables & desks','table dining flowertable sidetable desk craft vanity pinkpc'],
  ['Shelves & storage','shelf cubes closet dresses drawers mintchest starstand toybox'],
  ['Kitchen','fridge stove sink bakery hutch'],
  ['Living room','tvstand fireplace mirror piano tv record aquarium'],
  ['Playroom','horse dollhouse easel slide claw ballpit arcade teddy'],
  ['Kitty corner','cattree bowls scratcher cat snow tabby calico'],
  ['Decor','lamp talllamp plant vase cactus pillow basket books']
].map(([name,list])=>({name,keys:list.split(' ')}))
const colors=[
  ['Coral','#ff736b'],['Pink','#ffabcb'],['Berry','#c94a81'],['Peach','#ffac6f'],
  ['Honey','#edb040'],['Lemon','#ffe775'],['Pistachio','#bbd675'],['Moss','#609459'],
  ['Mint','#7fdbc1'],['Lagoon','#33999c'],['Sky','#8fcfff'],['Denim','#4575c4'],
  ['Blueberry','#545396'],['Lilac','#bca1f5'],['Orchid','#994bb9'],['Cocoa','#925e45'],
  ['Biscuit','#e7bf91'],['Cream','#fff8dc'],['White','#ffffff'],['Charcoal','#3a3442']
]
const stampPalette=[colors[0],colors[1],colors[5],colors[9],colors[12],colors[18],colors[19]]
const pick=list=>list[Math.floor(Math.random()*list.length)]
const tabs=['Shape','Color','Pattern','Stamps','Saved']
const findFamily=key=>families.findIndex(f=>f.keys.includes(key))
const element=(tag,cls='')=>{
  const el=document.createElement(tag)
  el.className=cls
  return el
}
function tile(w,h){
  const canvas=element('canvas')
  canvas.width=w;canvas.height=h
  return canvas
}
function syncPressed(list,position){
  for(const [i,b] of [...list.children].entries())b.setAttribute('aria-pressed',i===position)
}

export function openMaker({content,game,original,button,pop,done}){
  const start=original?template(original):{key:'sofa',flip:false}
  start.design ||= defaultDesign()
  let draft=clone(start),family=findFamily(draft.key),tab=original?'Color':'Shape',target='body'
  let stamp=0,stampSize=.16,stampColor=colors[0][1],project,errorTimer
  const history=[]
  content.innerHTML=`
    <div class="maker-stage">
      <div class="maker-view">
        <canvas width="630" height="450" class="model" tabindex="0" role="button"></canvas>
      </div>
      <span class="maker-name"></span>
      <div class="maker-tip" role="status" hidden></div>
    </div>
    <div class="maker-tabs" role="group" aria-label="Furniture tools"></div>
    <div class="maker-page"></div>
    <div class="actions"></div>`
  const get=cls=>content.querySelector('.'+cls)
  const stage=get('maker-stage'),canvas=get('model'),name=get('maker-name'),tip=get('maker-tip')
  const nav=get('maker-tabs'),page=get('maker-page')
  const undo=button('Undo design change',icon('undo'),()=>{
    if(history.length){draft=history.pop();family=findFamily(draft.key);refresh();pop(true)}
  },'design-undo round')
  content.prepend(undo)
  const finish=button(original?'Apply':'Add to room',icon('check')+(original?'Apply':'Add to room'),()=>{
    const item=template(draft)
    const {body,detail,pattern,marks}=item.design
    if(!(body||detail||pattern||marks.length))delete item.design
    done(item)
  },'primary pill')
  get('actions').append(button('Reset design','Reset',()=>{
    commit(()=>{draft=clone(start);family=findFamily(draft.key)},true)
  },'pill'),finish)
  function say(text){
    clearTimeout(errorTimer)
    tip.textContent=text
    tip.hidden=false
    errorTimer=setTimeout(()=>tip.hidden=true,2250)
  }
  function lastStamp(){
    for(let i=draft.design.marks.length-1;i>=0;i--){
      if(draft.design.marks[i].rear===!!draft.rear)return i
    }
    return -1
  }
  function preview(){
    // A wide phone in landscape and a compact upright phone have very
    // different stages. The drawing and stamp hit area share this ratio.
    const width=canvas.clientWidth*2,height=canvas.clientHeight*2
    if(width&&height&&(width!==canvas.width||height!==canvas.height)){
      canvas.width=width;canvas.height=height
    }
    undo.disabled=!history.length
    const erase=get('undo-stamp')
    if(erase)erase.disabled=lastStamp()<0
    const label=catalog[draft.key].name
    const dyed=draft.design.body||draft.design.detail
    const styleName=dyed?label.replace(/^(Peach|Pink|Blue|Lilac|Golden|Green|Mint) (.)/,(_,color,c)=>c.toUpperCase()):label
    name.textContent=tab==='Stamps'?'Tap the furniture to stamp':styleName
    canvas.setAttribute('aria-label',tab==='Stamps'?'Stamp on '+catalog[draft.key].name:'Turn '+catalog[draft.key].name)
    project=sample(canvas,draft)
  }
  function commit(action,rebuild=false,sound=true){
    const previous=clone(draft)
    action()
    if(JSON.stringify(previous)!==JSON.stringify(draft)){
      if(history.length>=56)history.shift()
      history.push(previous)
      if(sound)pop()
    }
    if(rebuild)refresh()
    else preview()
  }
  function changePage(next){
    tab=next
    if(tab==='Shape')family=findFamily(draft.key)
    tip.hidden=true
    refresh()
  }
  function refresh(){
    preview()
    syncPressed(nav,tabs.indexOf(tab))
    page.replaceChildren()
    page.dataset.tab=tab
    if(tab==='Shape')shapes()
    if(tab==='Color')dyes()
    if(tab==='Pattern')patterns()
    if(tab==='Stamps')stamping()
    if(tab==='Saved')saved()
    page.scrollTop=0
  }
  // Each tap counts, even while the other side is still loading. Discard
  // turns requested before switching to a different piece.
  async function rotate(){
    const before=draft,key=draft.key
    try{await loadRear(key)}catch{say('Try turning again when the picture loads.');return}
    if(!canvas.isConnected||before!==draft||draft.key!==key)return
    commit(()=>turn(draft),tab==='Shape')
  }
  function surprise(){
    commit(()=>{
      const d=draft.design
      d.body=pick(colors.slice(0,18))[1]
      d.detail=pick(colors.filter(c=>c[1]!==d.body))[1]
      d.pattern=1+Math.floor(Math.random()*(motifs.length-1))
      d.ink=pick(['#fff8dc','#ffffff','#ffe775','#ffabcb','#8b4277'])
    },true)
  }
  stage.append(button('Turn furniture',icon('turn')+'Turn',rotate,'maker-turn stage-button'),
    button('Surprise me',icon('dice')+'Mix',surprise,'maker-mix stage-button'))
  for(const t of tabs)nav.append(button(t,t,()=>changePage(t)))
  canvas.onclick=e=>{
    if(tab!=='Stamps'){rotate();return}
    const b=canvas.getBoundingClientRect()
    const {u,v,inside}=e.detail?project((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height):project(.5,.5)
    if(!inside){say('Tap a spot on the furniture.');return}
    if(draft.design.marks.length>=28){say('All full! Undo a stamp to make space.');return}
    commit(()=>draft.design.marks.push({shape:stamp,u,v,color:stampColor,d:stampSize,rear:!!draft.rear}))
  }
  canvas.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();canvas.click()}
  }
  function grid(cls=''){
    const g=element('div','maker-grid '+cls)
    page.append(g)
    return g
  }
  function mini(item,action,cls=''){
    const label=catalog[item.key].name
    const b=button(label,'',action,cls)
    const cv=tile(178,126)
    b.append(cv)
    const fill=()=>{
      sample(cv,item)
      b.disabled=false
    }
    if(images[item.key]&&!item.rear)fill()
    else{
      b.disabled=true
      Promise.all([loadSticker(item.key),item.rear?loadRear(item.key):null]).then(()=>{
        if(b.isConnected)fill()
      }).catch(()=>{if(b.isConnected)b.textContent='Try again later'})
    }
    return b
  }
  function shapes(){
    const choose=element('div','family')
    const type=element('select')
    type.setAttribute('aria-label','Furniture type')
    families.forEach(({name},i)=>type.add(new Option(name,i)))
    type.value=family
    const browse=i=>{
      family=(i+families.length)%families.length
      refresh()
    }
    type.onchange=()=>browse(Number(type.value))
    choose.append(button('Previous type',icon('down'),()=>browse(family-1)),type,
      button('Next type',icon('down'),()=>browse(family+1)))
    page.append(choose)
    const g=grid('shapes'),keys=families[family].keys
    keys.forEach(key=>{
      const b=mini({key,flip:false},()=>{
        if(draft.key===key)return
        const dir=facing(draft)
        commit(()=>{
          draft.key=key
          face(draft,dir%2)
          draft.design.marks=[]
        },true)
        loadRear(key).catch(()=>{})
      })
      b.dataset.shape=key
      g.append(b)
    })
    syncPressed(g,keys.indexOf(draft.key))
    const tilt=element('div','tilt')
    const slider=element('input')
    slider.type='range';slider.min=-180;slider.max=180;slider.value=draft.tilt||0
    slider.setAttribute('aria-label','Tilt angle')
    const zero=button('Straighten furniture',(draft.tilt||0)+'°',()=>commit(()=>delete draft.tilt,true))
    let before
    slider.oninput=()=>{
      before ||= clone(draft)
      const value=Number(slider.value)
      if(value)draft.tilt=value
      else delete draft.tilt
      zero.textContent=value+'°'
      preview()
    }
    slider.onchange=()=>{
      if(before&&before.tilt!==draft.tilt){
        history.push(before);undo.disabled=false
      }
      before=null
    }
    tilt.append('Tilt',slider,zero)
    page.append(tilt)
  }
  function swatch(label,color,onClick,selected){
    const b=button(label,'',onClick,'swatch')
    b.style.backgroundColor=color
    b.setAttribute('aria-pressed',selected)
    return b
  }
  function rainbow(label,value,onPick){
    const wrap=element('label','rainbow swatch')
    const input=element('input')
    input.type='color'
    input.value=value||'#ef7371'
    input.setAttribute('aria-label',label)
    input.title=label
    input.onchange=()=>onPick(input.value)
    wrap.innerHTML=icon('plus')
    wrap.append(input)
    return wrap
  }
  function choices(options,value,action,cls){
    const bar=element('div',cls)
    options.forEach(([key,label])=>{
      const b=button(label,label,()=>action(key))
      b.setAttribute('aria-pressed',key===value)
      bar.append(b)
    })
    return bar
  }
  function dyes(){
    const bar=choices([['body','Main'],['detail','Details'],['ink','Print']],target,
      key=>{target=key;refresh()},'dye-list')
    for(const [i,k] of ['body','detail','ink'].entries()){
      const mark=element('i')
      mark.style.backgroundColor=draft.design[k]||'transparent'
      bar.children[i].prepend(mark)
    }
    page.append(bar)
    const g=grid('colors'),d=draft.design
    const paint=c=>{
      commit(()=>d[target]=c,true)
      if(target==='ink'&&!d.pattern)say('Choose a pattern to see this color.')
    }
    colors.forEach(([label,c])=>g.append(swatch(label,c,()=>paint(c),d[target]===c)))
    const foot=element('div','color-more')
    foot.append(button('Original color','Original',()=>paint(defaultDesign()[target])),
      rainbow('Choose any color',d[target],paint))
    foot.lastElementChild.append('Any color')
    page.append(foot)
  }
  function quickColors(value,onPick){
    const bar=element('div','quick-colors')
    for(const [label,c] of stampPalette)bar.append(swatch(label,c,()=>onPick(c),value===c))
    bar.append(rainbow('Choose any color',value,onPick))
    page.append(bar)
  }
  function patterns(){
    const g=grid('patterns')
    motifs.forEach((label,i)=>{
      const b=button(label,'',()=>commit(()=>draft.design.pattern=i,true))
      const cv=tile(132,102),c=cv.getContext('2d')
      c.fillStyle='#c1b1e8';c.fillRect(0,0,cv.width,cv.height)
      if(i)drawRepeat(c,i,cv.width,cv.height,'#fffaf0',36)
      b.append(cv,label)
      g.append(b)
    })
    syncPressed(g,draft.design.pattern)
    quickColors(draft.design.ink,c=>commit(()=>draft.design.ink=c,true))
  }
  function stamping(){
    const g=grid('stamps')
    stamps.forEach((label,i)=>{
      const b=button(label,'',()=>{stamp=i;syncPressed(g,i)})
      const cv=tile(98,90)
      const c=cv.getContext('2d')
      drawMark(c,i,49,48,74,'#ab703757')
      drawMark(c,i,49,44,74,stampColor)
      b.append(cv)
      g.append(b)
    })
    syncPressed(g,stamp)
    quickColors(stampColor,c=>{stampColor=c;refresh()})
    const bar=choices([[.1,'Small'],[.16,'Medium'],[.23,'Big']],stampSize,n=>{stampSize=n;refresh()},'stamp-sizes')
    const erase=button('Undo stamp',icon('undo'),()=>{
      const i=lastStamp()
      if(i>=0)commit(()=>draft.design.marks.splice(i,1),true)
    })
    erase.disabled=lastStamp()<0
    // Stamping changes only the preview, so enable undo as soon as needed.
    erase.className='undo-stamp'
    bar.append(erase)
    page.append(bar)
  }
  function saved(){
    const p=element('p')
    page.append(p)
    if(!game.designs.length){
      p.textContent='Add your first design to a room and it will appear here.'
      page.append(button('Start a design',icon('brush')+'Start designing',()=>changePage('Shape'),'pill'))
      return
    }
    p.textContent='Tap a saved design to use it again.'
    const g=grid('saved')
    game.designs.forEach(item=>g.append(mini(item,()=>{
      commit(()=>{
        draft=clone(item)
        draft.design ||= defaultDesign()
        family=findFamily(draft.key)
        tab='Color';target='body'
      },true)
    })))
  }
  loadRear(draft.key).catch(()=>{})
  const resize=new ResizeObserver(()=>{if(canvas.isConnected)preview()})
  resize.observe(canvas)
  content.closest('dialog').addEventListener('close',()=>resize.disconnect(),{once:true})
  refresh()
}
