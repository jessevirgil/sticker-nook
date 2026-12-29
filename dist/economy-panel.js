import {refreshPrice} from './economy.js'

const difficulties=['easy','medium','hard']
const day=()=>new Date().toDateString()
const clock=ms=>{
  const seconds=Math.max(0,Math.ceil(ms/1000))
  const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60
  if(hours)return `${hours}h ${String(minutes).padStart(2,'0')}m`
  if(minutes)return `${minutes}m ${String(seconds%60).padStart(2,'0')}s`
  return `${seconds}s`
}
function node(tag,cls='',text=''){
  const element=document.createElement(tag)
  element.className=cls
  element.textContent=text
  return element
}
function control(label,action,cls='pill'){
  const button=node('button',cls,label)
  button.type='button'
  button.onclick=action
  return button
}
function coinAmount(text){
  const amount=node('span','economy-amount')
  const coin=node('span','coin-icon')
  coin.setAttribute('aria-hidden','true')
  amount.append(coin,document.createTextNode(text))
  return amount
}

export function createEconomyPanel({game,modal,notify,preview,onPurchase,onUpdate}){
  const balance=document.getElementById('coinBalance')
  let active,difficulty='easy',busy=false
  const isOpen=panel=>panel===active&&panel?.root.isConnected&&panel.dialog.open

  function updateBalance(){
    const text=String(game.coins)
    if(balance.textContent!==text)balance.textContent=text
    if(isOpen(active)&&active.wallet){
      const amount=active.wallet.lastChild
      const coins=text+' coins'
      if(amount.textContent!==coins)amount.textContent=coins
    }
  }
  function begin(title,kind){
    const content=modal(title)
    const dialog=content.closest('dialog')
    dialog.classList.add('economy-dialog','economy-'+kind)
    const root=node('div','economy-view')
    const status=node('p','economy-status')
    status.setAttribute('role','status')
    content.append(root)
    active={kind,root,dialog,status}
    return active
  }
  function announce(panel,message,error=false){
    panel.status.classList.toggle('economy-error',error)
    panel.status.textContent=message
  }
  function focus(panel,element){
    if(isOpen(panel))element?.focus({preventScroll:true})
  }
  async function transact(button,action){
    if(busy)return null
    busy=true
    button.setAttribute('aria-busy','true')
    try{return await action()}catch{return {ok:false,reason:'storage'}}
    finally{busy=false;button.removeAttribute('aria-busy')}
  }
  function errorMessage(reason){
    return {
      funds:'You need more coins for that.',
      rotated:'The shop already changed. Take a look at the new decorations.',
      owned:'That decoration is already in your sticker book.',
      empty:'You already own the decorations in the other shop sets.',
      storage:'Your changes could not be saved. Try again.',
      claimed:'You already collected those coins.'
    }[reason]||'That is no longer available. Give it another try.'
  }

  function openTasks(){
    const panel=begin('Tasks','tasks')
    const summary=node('div','economy-summary')
    panel.wallet=coinAmount(`${game.coins} coins`)
    summary.append(node('p','','Finish tasks to earn coins.'),panel.wallet)
    const picks=node('div','task-difficulties')
    picks.setAttribute('role','group')
    picks.setAttribute('aria-label','Task difficulty')
    for(const level of difficulties){
      const tab=control(level[0].toUpperCase()+level.slice(1),()=>{
        difficulty=level
        announce(panel,'')
        fillTasks(panel)
      },'task-difficulty')
      tab.dataset.difficulty=level
      picks.append(tab)
    }
    panel.picks=picks
    panel.list=node('div','task-list')
    panel.root.append(summary,picks,panel.status,panel.list)
    fillTasks(panel)
    updateBalance()
    focus(panel,picks.querySelector('[aria-pressed=true]'))
  }
  function fillTasks(panel){
    panel.day=day()
    for(const tab of panel.picks.children)tab.setAttribute('aria-pressed',tab.dataset.difficulty===difficulty)
    const cards=game.tasks().filter(task=>task.difficulty===difficulty).map(task=>{
      const card=node('article','task-card')
      card.dataset.task=task.id
      const label=node('h3','',task.title)
      if(task.daily)label.append(document.createTextNode(' '),node('span','task-daily','Daily'))
      const details=node('div','task-details')
      details.append(label,node('p','',task.description))
      const progress=node('progress')
      progress.max=task.target
      progress.value=Math.min(task.target,task.progress)
      progress.setAttribute('aria-label',`Progress for ${task.title}`)
      const bar=node('div','task-progress')
      bar.append(progress,node('span','',`${progress.value} / ${progress.max}`))
      details.append(bar)
      const reward=node('div','task-reward')
      const amount=coinAmount(`+${task.reward}`)
      amount.append(node('span','economy-sr',' coins'))
      reward.append(amount)
      const claim=control(task.claimed?'Claimed':'Claim',async()=>{
        const result=await transact(claim,()=>game.claimTask(task.id))
        if(!result)return
        updateBalance()
        if(result.ok)onUpdate?.()
        if(!isOpen(panel))return
        fillTasks(panel)
        announce(panel,result.ok?`You earned ${result.reward??task.reward} coins!`:errorMessage(result.reason),!result.ok)
        focus(panel,panel.list.querySelector(`[data-task="${CSS.escape(task.id)}"] h3`))
      },'pill task-claim')
      label.tabIndex=-1
      claim.setAttribute('aria-label',task.claimed?`${task.title} claimed`:`Claim ${task.title}`)
      claim.disabled=task.claimed||task.progress<task.target
      reward.append(claim)
      card.append(details,reward)
      return card
    })
    panel.list.replaceChildren(...cards)
  }

  function openShop(message='',returnToRefresh=false){
    const panel=begin('Decoration Shop','shop')
    fillShop(panel,game.shop())
    if(message)announce(panel,message)
    focus(panel,returnToRefresh&&!panel.refresh.disabled?panel.refresh:panel.dialog.querySelector('#close'))
  }
  function fillShop(panel,snapshot){
    panel.snapshot=snapshot
    panel.coins=game.coins
    const summary=node('div','economy-summary')
    panel.countdown=node('p','shop-countdown')
    panel.countdown.dataset.shopCountdown=''
    panel.countdown.setAttribute('role','timer')
    panel.wallet=coinAmount(`${game.coins} coins`)
    summary.append(panel.countdown,panel.wallet)
    const refresh=control(`Refresh early · ${refreshPrice} coins`,()=>confirmRefresh(snapshot),'pill shop-refresh')
    panel.refresh=refresh
    refresh.disabled=game.coins<refreshPrice||snapshot.canRefresh===false
    const shopActions=node('div','shop-actions')
    shopActions.append(refresh)
    if(snapshot.canRefresh===false)shopActions.append(node('p','',"You've collected the decorations from the other shop sets!"))
    else if(game.coins<refreshPrice)shopActions.append(control('Earn coins in Tasks',openTasks,'economy-link'))
    const cards=node('div','shop-grid')
    for(const offer of snapshot.offers){
      const card=node('article','shop-card')
      card.dataset.offer=offer.id
      const art=node('div','shop-art')
      art.setAttribute('aria-hidden','true')
      art.append(preview(offer))
      const label=node('h3','',offer.name)
      label.tabIndex=-1
      card.append(art,label)
      if(offer.owned)card.append(node('span','shop-owned','Owned'))
      else {
        const buy=control('',async()=>{
          const result=await transact(buy,()=>game.buyDecoration(offer.id,snapshot.rotation))
          if(!result)return
          updateBalance()
          if(result.ok){
            onPurchase?.(offer)
            onUpdate?.()
          }
          if(!isOpen(panel)){
            if(result.ok)notify?.(`${offer.name} is in your sticker book!`)
            return
          }
          fillShop(panel,game.shop())
          announce(panel,result.ok?`${offer.name} is in your sticker book!`:errorMessage(result.reason),!result.ok)
          focus(panel,panel.root.querySelector(`[data-offer="${CSS.escape(offer.id)}"] h3`)??panel.refresh)
        },'pill shop-buy')
        buy.append(document.createTextNode('Buy'),coinAmount(String(offer.price)))
        buy.setAttribute('aria-label',`Buy ${offer.name} for ${offer.price} coins`)
        buy.disabled=game.coins<offer.price
        card.append(buy)
      }
      cards.append(card)
    }
    panel.root.replaceChildren(summary,shopActions,panel.status,cards)
    updateCountdown(panel)
  }

  function confirmRefresh(snapshot){
    const panel=begin('Refresh the shop?','confirm')
    panel.snapshot=snapshot
    const details=node('p','',`Spend ${refreshPrice} coins to see a new set of decorations now?`)
    const row=node('div','actions')
    const cancel=control('Cancel',()=>openShop('',true))
    const confirm=control(`Spend ${refreshPrice} coins`,async()=>{
      const result=await transact(confirm,()=>game.refreshShop(snapshot.rotation))
      if(!result)return
      updateBalance()
      if(result.ok)onUpdate?.()
      if(!isOpen(panel))return
      openShop('',true)
      announce(active,result.ok?'A new set of decorations is ready!':errorMessage(result.reason),!result.ok)
    },'pill primary')
    row.append(cancel,confirm)
    panel.root.append(details,row)
    focus(panel,cancel)
  }
  function updateCountdown(panel){
    const text='Next refresh in '+clock(panel.snapshot.endsAt-Date.now())
    if(panel.countdown.textContent!==text)panel.countdown.textContent=text
  }
  function tick(){
    updateBalance()
    const panel=active
    if(!isOpen(panel)||busy)return
    if(panel.kind==='tasks'){
      if(panel.day!==day())fillTasks(panel)
      return
    }
    const next=game.shop()
    if(next.rotation!==panel.snapshot.rotation||next.endsAt!==panel.snapshot.endsAt){
      if(panel.kind==='confirm')openShop('The shop changed while you were deciding.')
      else {
        const hadFocus=panel.root.contains(document.activeElement)
        fillShop(panel,next)
        announce(panel,'The shop has new decorations!')
        if(hadFocus)focus(panel,panel.refresh.disabled?panel.dialog.querySelector('#close'):panel.refresh)
      }
      return
    }
    if(panel.kind==='shop'){
      const ownershipChanged=next.offers.some((offer,index)=>offer.owned!==panel.snapshot.offers[index]?.owned)
      if(panel.coins!==game.coins||ownershipChanged||next.canRefresh!==panel.snapshot.canRefresh){
        const hadFocus=panel.root.contains(document.activeElement)
        fillShop(panel,next)
        if(hadFocus)focus(panel,panel.refresh.disabled?panel.dialog.querySelector('#close'):panel.refresh)
      }
      else updateCountdown(panel)
    }
  }
  return {openTasks,openShop:()=>openShop(),updateBalance,tick}
}
