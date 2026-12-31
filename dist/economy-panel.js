import {refreshPrice} from './economy.js'
import {catalog,rooms} from './catalog.js'
import {canTurn} from './arrange.js'
import {icon} from './icons.js'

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

function progressBar(task){
  const progress=node('progress')
  progress.max=task.target
  progress.value=Math.min(task.target,task.progress)
  progress.setAttribute('aria-label','Progress for '+task.title)
  const bar=node('div','task-progress')
  bar.append(progress,node('span','',progress.value+' / '+progress.max))
  return bar
}
const ready=task=>!task.claimed&&task.progress>=task.target
function flag(button,hasCoins){
  button.classList.toggle('reward-ready',hasCoins)
  if(hasCoins)button.setAttribute('aria-description','Coins ready to claim')
  else button.removeAttribute('aria-description')
}

export function createEconomyPanel({game,modal,notify,preview,findSticker,onPurchase,onUpdate}){
  const balance=document.getElementById('coinBalance')
  const tasksButton=document.getElementById('tasks')
  let active,difficulty='easy',busy=false,lastHint
  let rewardState,rewardDay,refreshAt=0,questsReady,goalsReady
  const isOpen=panel=>panel===active&&panel?.root.isConnected&&panel.dialog.open

  function updateBalance(){
    const text=String(game.coins)
    if(balance.textContent!==text)balance.textContent=text
    if(rewardState!==game.state||Date.now()>=refreshAt||rewardDay!==day()){
      const board=game.questBoard()
      refreshAt=board.endsAt
      rewardDay=day()
      rewardState=game.state
      questsReady=board.savedCoins>0||board.quests.some(ready)
      goalsReady=game.tasks().some(ready)
      flag(tasksButton,questsReady||goalsReady)
    }
    if(isOpen(active)&&active.tabs){
      flag(active.tabs.quests,questsReady)
      flag(active.tabs.goals,goalsReady)
    }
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
    content.scrollTop=0
    const root=node('div','economy-view')
    const status=node('p','economy-status')
    status.setAttribute('role','status')
    content.append(root)
    active={kind,root,dialog,content,status}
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
      questsChanged:'Your quests already refreshed. Check for rewards from your last set.',
      incomplete:'Finish the task before claiming your coins.',
      owned:'That decoration is already in your sticker book.',
      empty:'You already own the decorations in the other shop sets.',
      storage:'Your changes could not be saved. Try again.',
      claimed:'You already collected those coins.'
    }[reason]||'That is no longer available. Give it another try.'
  }

  function openTasks(){
    showTasks('quests')
    // Come back to the same card after looking up a sticker on a small screen.
    if(lastHint?.rotation===active.snapshot.rotation){
      active.content.scrollTop=lastHint.scrollTop
      focus(active,active.list.querySelector('[data-quest="'+lastHint.id+'"] h3'))
    }
    lastHint=null
  }
  function showTasks(section,returnToRefresh=false){
    const panel=begin('Tasks','tasks')
    panel.section=section
    const tabs=node('div','task-tabs')
    tabs.setAttribute('role','group')
    tabs.setAttribute('aria-label','Task lists')
    panel.tabs={}
    for(const [key,title] of [['quests','Quests'],['goals','Goals']]){
      const tab=control(title,()=>showTasks(key),'task-tab')
      tab.setAttribute('aria-pressed',key===section)
      tab.dataset.section=key
      panel.tabs[key]=tab
      tabs.append(tab)
    }
    const summary=node('div','economy-summary')
    panel.wallet=coinAmount(`${game.coins} coins`)
    panel.root.append(tabs,summary)
    if(section==='quests'){
      panel.countdown=node('p','quest-countdown')
      panel.countdown.setAttribute('role','timer')
      summary.append(panel.countdown,panel.wallet)
      panel.refresh=control(`Refresh quests · ${refreshPrice} coins`,()=>confirmRefresh(panel.snapshot,'quests'),'pill quest-refresh')
      const actions=node('div','quest-actions')
      actions.append(node('p','','New quests every 6 hours. Tap a picture to find its sticker.'),panel.refresh)
      panel.past=node('div','quest-past')
      panel.list=node('div','quest-list')
      panel.root.append(actions,panel.past,panel.status,panel.list)
      fillQuests(panel,game.questBoard())
    }else{
      summary.append(node('p','','Long-term goals and daily tasks'),panel.wallet)
      openGoals(panel)
    }
    updateBalance()
    focus(panel,returnToRefresh&&!panel.refresh.disabled?panel.refresh:panel.tabs[section])
  }

  function openGoals(panel){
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
    panel.root.append(picks,panel.status,panel.list)
    fillTasks(panel)
  }
  function fillTasks(panel){
    panel.day=day()
    panel.state=game.state
    const tasks=game.tasks()
    for(const tab of panel.picks.children){
      tab.setAttribute('aria-pressed',tab.dataset.difficulty===difficulty)
      flag(tab,tasks.some(task=>task.difficulty===tab.dataset.difficulty&&ready(task)))
    }
    const cards=tasks.filter(task=>task.difficulty===difficulty).map(task=>{
      const card=node('article','task-card')
      card.dataset.task=task.id
      const label=node('h3','',task.title)
      if(task.daily)label.append(document.createTextNode(' '),node('span','task-daily','Daily'))
      const details=node('div','task-details')
      details.append(label,node('p','',task.description))
      details.append(progressBar(task))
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
      claim.disabled=!ready(task)
      reward.append(claim)
      card.append(details,reward)
      return card
    })
    panel.list.replaceChildren(...cards)
  }

  async function collectQuest(panel,button,quest){
    const rotation=panel.snapshot.rotation
    const result=await transact(button,()=>quest?game.claimQuest(quest.id,rotation):game.claimPastQuests())
    if(!result)return
    updateBalance()
    if(result.ok)onUpdate?.()
    if(!isOpen(panel))return
    fillQuests(panel,game.questBoard())
    announce(panel,result.ok?`You earned ${result.reward} coins!`:errorMessage(result.reason),!result.ok)
    const title=quest&&panel.list.querySelector('[data-quest="'+quest.id+'"] h3')
    focus(panel,title||panel.tabs.quests)
  }
  function questCard(panel,quest){
    const card=node('article','quest-card')
    card.dataset.quest=quest.id
    card.dataset.level=quest.difficulty
    const heading=node('div','quest-heading')
    const title=node('h3','',quest.title)
    title.tabIndex=-1
    const difficulty=quest.difficulty
    const level=node('span','quest-level',difficulty[0].toUpperCase()+difficulty.slice(1))
    const amount=coinAmount('+'+quest.reward)
    amount.append(node('span','economy-sr',' coins'))
    heading.append(level,title,amount)
    card.append(heading)
    if(quest.stickers){
      const location=rooms[quest.room]?.name||'any room'
      const row=node('div','quest-stickers')
      card.append(node('p','','Add these stickers to '+location+'.'),row)
      for(const key of quest.stickers){
        const found=quest.checks.includes(key)
        const button=control('',()=>{
          lastHint={id:quest.id,rotation:panel.snapshot.rotation,scrollTop:panel.content.scrollTop}
          findSticker(key,quest.room)
        },'quest-picture')
        button.title='Find '+catalog[key].name+' in '+location
        button.setAttribute('aria-label',button.title+(found?', already added':''))
        button.append(preview({key}))
        if(found){
          const check=node('span','quest-check')
          check.innerHTML=icon('check')
          button.append(check)
        }
        row.append(button)
      }
    }else{
      const details=node('div','quest-activity')
      const symbol=node('span','quest-icon')
      symbol.innerHTML=icon(quest.icon)
      const text=node('p','',quest.description)
      if(quest.differentRooms&&quest.checks.length&&!quest.claimed&&quest.progress<quest.target){
        text.append(node('small','','Done in '+quest.checks.map(index=>rooms[index].name).join(', ')))
      }
      details.append(symbol,text)
      card.append(details)
    }
    const footer=node('div','quest-footer')
    const claim=control(quest.claimed?'Claimed':'Claim',()=>collectQuest(panel,claim,quest),'pill task-claim')
    claim.setAttribute('aria-label',quest.claimed?quest.title+' claimed':'Claim '+quest.title)
    claim.disabled=!ready(quest)
    footer.append(progressBar(quest),claim)
    card.append(footer)
    return card
  }
  function fillQuests(panel,snapshot){
    panel.snapshot=snapshot
    panel.state=game.state
    panel.refresh.disabled=game.coins<refreshPrice
    panel.past.replaceChildren()
    if(snapshot.savedCoins){
      const claim=control('Claim '+snapshot.savedCoins+' coins',()=>collectQuest(panel,claim),'pill task-claim')
      panel.past.append(node('p','','Rewards from past quests'),claim)
    }
    panel.list.replaceChildren(...snapshot.quests.map(quest=>questCard(panel,quest)))
    updateCountdown(panel)
  }

  function openShop(message='',returnToRefresh=false){
    const panel=begin('Decoration Shop','shop')
    panel.views=new Map()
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
    const hasTurnable=snapshot.offers.some(offer=>canTurn(offer.key))
    const allWalls=snapshot.offers.every(offer=>catalog[offer.key]?.kind==='wall')
    const hint=node('p','shop-hint',hasTurnable?'Tap a picture to turn the furniture.':
      allWalls?'Tap a picture to flip it for either wall.':'Tap a picture to flip the decoration.')
    const cards=node('div','shop-grid')
    for(const offer of snapshot.offers){
      const card=node('article','shop-card')
      card.dataset.offer=offer.id
      const turnable=canTurn(offer.key)
      const views=turnable?4:2
      const badge=node('span','shop-turn')
      badge.innerHTML=icon(turnable?'turn':'flip')
      const art=control('',()=>showSide(((panel.views.get(offer.id)||0)+1)%views),'shop-art')
      function showSide(direction){
        panel.views.set(offer.id,direction)
        art.setAttribute('aria-label',`${turnable?'Turn':'Flip'} ${offer.name}, view ${direction+1} of ${views}`)
        art.replaceChildren(preview(offer,direction),badge)
      }
      showSide(panel.views.get(offer.id)||0)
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
    panel.root.replaceChildren(summary,shopActions,hint,panel.status,cards)
    updateCountdown(panel)
  }

  function confirmRefresh(snapshot,section='shop'){
    const quests=section==='quests'
    const panel=begin(quests?'Refresh quests?':'Refresh the shop?','confirm')
    panel.section=section
    panel.snapshot=snapshot
    const details=node('p','',quests?`Spend ${refreshPrice} coins for 6 new quests now?`:
      `Spend ${refreshPrice} coins to see a new set of decorations now?`)
    panel.root.append(details)
    if(quests)panel.root.append(node('p','quest-warning','Unfinished quests will reset. You can still claim coins for finished quests.'))
    const row=node('div','actions')
    const goBack=()=>quests?showTasks('quests',true):openShop('',true)
    const cancel=control('Cancel',goBack)
    const confirm=control(`Spend ${refreshPrice} coins`,async()=>{
      const result=await transact(confirm,()=>quests?game.refreshQuests(snapshot.rotation):game.refreshShop(snapshot.rotation))
      if(!result)return
      updateBalance()
      if(result.ok)onUpdate?.()
      if(!isOpen(panel))return
      goBack()
      const success=quests?'Six new quests are ready!':'A new set of decorations is ready!'
      announce(active,result.ok?success:errorMessage(result.reason),!result.ok)
    },'pill primary')
    row.append(cancel,confirm)
    panel.root.append(row)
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
    if(panel.section==='goals'){
      if(panel.day!==day()||panel.state!==game.state)fillTasks(panel)
      return
    }
    if(panel.section==='quests'){
      const next=game.questBoard()
      const rotated=next.rotation!==panel.snapshot.rotation||next.endsAt!==panel.snapshot.endsAt
      if(panel.kind==='confirm'){
        if(rotated){
          openTasks()
          announce(active,'New quests arrived! You weren’t charged.')
        }
      }else if(rotated||panel.state!==game.state){
        const hadFocus=panel.list.contains(document.activeElement)||panel.past.contains(document.activeElement)
        fillQuests(panel,next)
        if(rotated)announce(panel,'Six new quests are ready!')
        if(hadFocus)focus(panel,panel.tabs.quests)
      }else updateCountdown(panel)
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
