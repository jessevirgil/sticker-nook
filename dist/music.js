// Game music uses its own gain and starts on a gesture. A looping decoded
// buffer also gives iOS a volume control independent of the system volume.
export const tracks=[
  {id:'sun',name:'Sunny Steps',key:'sun',mood:'A little swing'},
  {id:'moon',name:'Moon Pillow',key:'moon',mood:'Soft piano'}
]
export function makePlayer(getContext,changed){
  const key='sticker-nook-music'
  let stored
  try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  const prefs={pick:tracks.some(t=>t.id===stored?.pick)?stored.pick:'',volume:Number.isFinite(stored?.volume)?Math.max(0,Math.min(1,stored.volume)):.38}
  let node,level,playhead=0,started=0,ready=false,active='',loading='',version=0,warning=''
  const buffers=new Map()
  function remember(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
  async function decode(ctx,id){
    const name='music/'+id+'.mp3'
    const response=await fetch(window.embedded?.[name]||name)
    if(!response.ok)throw Error('Music unavailable')
    return ctx.decodeAudioData(await response.arrayBuffer())
  }
  function stop(){
    if(node){
      const ctx=node.context
      playhead=(playhead+ctx.currentTime-started)%node.buffer.duration
      level.gain.cancelScheduledValues(ctx.currentTime)
      level.gain.setTargetAtTime(0,ctx.currentTime,.022)
      node.stop(ctx.currentTime+.12)
      node=null;level=null
    }
    active='';loading='';version++
  }
  async function start(){
    if(!ready||document.hidden||!prefs.pick||node||loading)return
    const id=prefs.pick,request=++version
    loading=id;warning='';changed()
    try{
      const ctx=getContext()
      if(ctx.state!=='running')await ctx.resume()
      if(!buffers.has(id))buffers.set(id,decode(ctx,id).catch(e=>{buffers.delete(id);throw e}))
      const buffer=await buffers.get(id)
      if(request!==version||document.hidden||prefs.pick!==id)return
      node=ctx.createBufferSource()
      node.buffer=buffer;node.loop=true
      level=ctx.createGain()
      level.gain.value=0
      level.gain.setTargetAtTime(prefs.volume,ctx.currentTime,.12)
      node.connect(level);level.connect(ctx.destination)
      started=ctx.currentTime
      node.start(0,playhead%buffer.duration)
      active=id;loading='';changed()
    }catch{
      if(request!==version)return
      stop();ready=false;warning='Tap a song to try again.';changed()
    }
  }
  function unlock(){
    if(!prefs.pick||warning)return
    if(node&&node.context.state!=='running')node.context.resume().catch(()=>{})
    if(!ready||(!node&&!loading)){ready=true;start()}
  }
  document.addEventListener('pointerup',unlock,{capture:true})
  document.addEventListener('keydown',unlock,{capture:true})
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();changed()}else start()})
  window.addEventListener('pagehide',()=>stop())
  window.addEventListener('pageshow',()=>start())
  return {
    prefs,
    get active(){return active},
    get loading(){return loading},
    get warning(){return warning},
    select(id){
      if(id&&!tracks.some(t=>t.id===id))return
      const same=id===prefs.pick
      stop()
      if(!same)playhead=0
      prefs.pick=id;warning='';ready=true
      if(id&&prefs.volume===0)prefs.volume=.38
      remember();changed();start()
    },
    volume(n){
      prefs.volume=n
      if(level)level.gain.setTargetAtTime(n,node.context.currentTime,.035)
      remember();changed()
    }
  }
}
