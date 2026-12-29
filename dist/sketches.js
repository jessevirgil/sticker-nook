// Keep the actual artwork once per sticker, outside the small room save.
// Every placement and undo record only needs the drawing's stable key.
export const isDrawing=key=>typeof key==='string'&&/^drawing-[a-z0-9]{10,24}$/.test(key)
const prefix='sticker-nook-paper:'
const dbName='sticker-nook-paper'
const table='artwork'
const isPng=s=>typeof s==='string'&&s.length<=2700000&&s.startsWith('data:image/png;base64,iVBORw0KGgo')
export function validArt(record){
  return !!record&&(record.key==='draft'||isDrawing(record.key))&&Number.isSafeInteger(record.created)&&
    typeof record.name==='string'&&record.name.length<=30&&typeof record.edge==='boolean'&&
    (isPng(record.front)||(record.key==='draft'&&record.front===null&&isPng(record.back)))&&
    (record.back===null||isPng(record.back))&&
    (record.hidden===undefined||typeof record.hidden==='boolean')
}
function openDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(dbName,1)
    request.onupgradeneeded=()=>request.result.createObjectStore(table,{keyPath:'key'})
    request.onsuccess=()=>resolve(request.result)
    request.onblocked=()=>reject(Error('Drawing database is busy'))
    request.onerror=()=>reject(request.error)
  })
}
function transact(db,action){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(table,action?'readwrite':'readonly'),store=tx.objectStore(table)
    const request=action?action(store):store.getAll()
    tx.oncomplete=()=>resolve(request.result)
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('Could not save drawing'))
  })
}
export class DrawingShelf {
  constructor(){
    this.entries=new Map()
    this.mode='memory'
  }
  async open(){
    // A local fallback keeps desktop file copies usable on browsers that
    // allow local storage but do not provide an IndexedDB origin for files.
    try{
      for(let i=0;i<localStorage.length;i++){
        const key=localStorage.key(i)
        if(!key?.startsWith(prefix))continue
        try{
          const record=JSON.parse(localStorage.getItem(key))
          if(validArt(record))this.entries.set(record.key,record)
        }catch{}
      }
      this.mode='local'
      try{
        localStorage.setItem(prefix+'check','1')
        localStorage.removeItem(prefix+'check')
      }catch(error){
        if(error.name==='SecurityError')this.mode='memory'
      }
    }catch{}
    // A stalled storage request must not strand the whole game on the
    // loading screen. Keep late results from overwriting any new drawings.
    let timeout,expired=false
    try{
      const ready=openDatabase().then(async db=>{
        try{
          const records=await transact(db)
          if(expired)db.close()
          return {db,records}
        }catch(err){
          db.close()
          throw err
        }
      })
      const limit=new Promise((_,reject)=>{
        timeout=setTimeout(()=>{expired=true;reject(Error('Drawing storage did not respond'))},5000)
      })
      const {db,records}=await Promise.race([ready,limit])
      this.db=db;this.mode='database'
      for(const record of records)if(validArt(record))this.entries.set(record.key,record)
      db.onversionchange=()=>db.close()
    }catch{}finally{clearTimeout(timeout)}
  }
  get(key){return this.entries.get(key)}
  get list(){
    return [...this.entries.values()].filter(d=>d.key!=='draft'&&!d.hidden).sort((a,b)=>b.created-a.created)
  }
  get nextName(){
    const names=new Set(this.list.map(r=>r.name))
    let n=1
    while(names.has('Drawing '+n))n++
    return 'Drawing '+n
  }
  async write(key,record){
    if(record&&(!validArt(record)||record.key!==key))throw Error('Invalid drawing')
    const update=()=>record?this.entries.set(key,record):this.entries.delete(key)
    // Reopening immediately after closing should see the latest strokes,
    // even while the previous database transaction is completing.
    if(key==='draft')update()
    if(this.mode==='database'){
      await transact(this.db,store=>record?store.put(record):store.delete(key))
      try{localStorage.removeItem(prefix+key)}catch{}
    }else if(this.mode==='local'){
      if(record)localStorage.setItem(prefix+key,JSON.stringify(record))
      else localStorage.removeItem(prefix+key)
    }
    if(key!=='draft')update()
  }
  async save(picture){
    const created=Date.now()
    const key='drawing-'+created.toString(36)+Math.random().toString(36).slice(2,11).padEnd(9,'0')
    const record={...picture,name:picture.name.trim()||this.nextName,key,created}
    await this.write(key,record)
    return record
  }
  async draft(picture){
    await this.write('draft',picture?{...picture,key:'draft',created:Date.now()}:null)
  }
  async remove(key,keep){
    if(!isDrawing(key)||!this.entries.has(key))return
    // Removing from the book must never break a room, even after undo.
    await this.write(key,keep?{...this.get(key),hidden:true}:null)
  }
}
export const drawings=new DrawingShelf()
