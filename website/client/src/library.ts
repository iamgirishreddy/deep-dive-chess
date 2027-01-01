import { openDB, type DBSchema } from 'idb'

export interface GameRow {
  appendedAt?:number
  personalSide?:string
  id: string
  white: string
  black: string
  date?:string
  round?:string
  event: string
  result: string
  source: string
  folder?:string
  terms: string[]
}

export interface ImportBatch {id:string;ids:string[];requested:number;found:number;added:number}

export interface Library extends DBSchema {
  recovery:{key:string;value:import('./library-recovery').CollectionSnapshot}
  personalFiles:{key:string;value:true}
  importBatches:{key:string;value:ImportBatch}
  fileDates:{key:string;value:number}
  originals: {key:string;value:Blob}
  games: { key: string; value: string }
  catalog: { key: string; value: GameRow; indexes: { terms: string;folder:string;source:string;collection:[string,string] } }
}

export const library = openDB<Library>('pocket-pgn', 9, {
  upgrade(db, previous, _next, tx) {
    if(previous<9)db.createObjectStore('recovery')
    if(previous<8)db.createObjectStore('personalFiles')
    if(previous<7)db.createObjectStore('importBatches')
    if(previous<2)db.createObjectStore('originals')
    const catalog=previous?tx.objectStore('catalog'):db.createObjectStore('catalog',{keyPath:'id'})
    if(!previous){db.createObjectStore('games');catalog.createIndex('terms','terms',{multiEntry:true})}
    if(previous<3)catalog.createIndex('folder','folder')
    if(previous<4)catalog.createIndex('source','source')
    if(previous<6)db.createObjectStore('fileDates')
    if(previous<5)catalog.createIndex('collection',['folder','source'])
    if(previous && previous<5)void (async()=>{
      let cursor=await catalog.openCursor()
      while(cursor){if(cursor.value.folder===undefined)await cursor.update({...cursor.value,folder:''});cursor=await cursor.continue()}
    })()

  },
})

export function words(value: string) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
}

export type ResultFilter = '' | 'won' | 'lost' | 'draw' | 'unfinished' | 'white' | 'black'

export function matchesResult(row:GameRow, filter:ResultFilter, playerTerms:string[]){
  if(!filter)return true
  if(filter==='draw')return row.result==='1/2-1/2'
  if(filter==='unfinished')return !row.result||row.result==='*'
  if(filter==='white')return row.result==='1-0'
  if(filter==='black')return row.result==='0-1'
  if(row.result!=='1-0' && row.result!=='0-1')return false
  const matches=(name:string)=>{
    const parts=words(name)
    return playerTerms.length>0 && playerTerms.every(term=>parts.some(part=>part.startsWith(term)))
  }
  const white=matches(row.white),black=matches(row.black)
  if(white===black)return false
  const winner=white?row.result==='1-0':row.result==='0-1'
  return filter==='won'?winner:!winner
}

export async function search(query: string, page: number, folder='', source='', filter:ResultFilter='', playerTerms:string[]=[]) {
  const db = await library
  if(source){
    const wordsForSearch=words(query)
    const matches=(await fileGames(source,folder)).filter(row=>matchesResult(row,filter,playerTerms)&&wordsForSearch.every(term=>row.terms.some(word=>word.startsWith(term))))
    return {matched:matches.length,rows:matches.slice(page*40,(page+1)*40),more:matches.length>(page+1)*40,pages:Math.ceil(matches.length/40)}
  }
  const store = db.transaction('catalog').store
  const terms = words(query)
  const first = terms[0]
  const range = first ? IDBKeyRange.bound(first, first + '\uffff') : undefined
  let cursor = first ? await store.index('terms').openCursor(range) : source?await store.index('collection').openCursor([folder,source]):folder?await store.index('folder').openCursor(folder):await store.openCursor()
  const rows: GameRow[] = []
  const seen = new Set<string>()
  let skip = page * 40
  while (cursor && rows.length < 41) {
    const row = cursor.value
    if ((!source || (source===row.source && folder===(row.folder??''))) && (!folder || row.folder===folder) && matchesResult(row,filter,playerTerms) && !seen.has(row.id) && terms.every(term => row.terms.some(word => word.startsWith(term)))) {
      seen.add(row.id)
      if (skip > 0) skip--
      else rows.push(row)
    }
    cursor = await cursor.continue()
  }
  return { rows: rows.slice(0, 40), more: rows.length > 40 }
}

export async function folders(){
 const db=await library, names:string[]=[]
 let cursor=await db.transaction('catalog').store.index('folder').openKeyCursor(null,'nextunique')
 while(cursor){if(cursor.key)names.push(cursor.key);cursor=await cursor.continue()}
 return names
}

export async function fileNames(){
 const store=(await library).transaction('catalog').store
 const names:string[]=[]
 let cursor=await store.index('source').openKeyCursor(null,'nextunique')
 while(cursor){names.push(cursor.key);cursor=await cursor.continue()}
 return names
}
export async function fileGames(source:string,folder:string){
 const rows=await (await library).getAllFromIndex('catalog','collection',[folder,source])
 return orderRows(rows)
}
const order=new Intl.Collator(undefined,{numeric:true})
export function orderRows(rows:GameRow[]){
 return rows.sort((a,b)=>(a.appendedAt??0)-(b.appendedAt??0)||order.compare(a.id,b.id))
}

export async function collections(){
 const store=(await library).transaction('catalog').store
 const names:string[]=[]
 let cursor=await store.index('collection').openKeyCursor(null,'nextunique')
 while(cursor){names.push(JSON.stringify(cursor.key));cursor=await cursor.continue()}
 return [...new Set([...names,...await (await library).getAllKeys('personalFiles')])]
}

export async function recordNewFile(index:{getKey(key:[string,string]):Promise<string|undefined>},dates:{put(time:number,key:string):Promise<string>},folder:string,source:string){
  const key:[string,string]=[folder,source]
  if(await index.getKey(key)===undefined)
    await dates.put(Date.now(),JSON.stringify(key))
}
export async function recentFiles(keys:string[]){
  const tx=(await library).transaction('fileDates')
  const dated=await Promise.all(keys.map(async key=>({key,date:await tx.store.get(key)})))
  return dated.filter(entry=>entry.date!==undefined).sort((a,b)=>b.date!-a.date!).slice(0,5).map(entry=>entry.key)
}

export async function changeCollection(key:string,rename?:string){
  const [folder,source]=JSON.parse(key) as [string,string]
  const tx=(await library).transaction(['catalog','games','fileDates','originals','personalFiles'],'readwrite')
  const catalog=tx.objectStore('catalog'),index=catalog.index('collection')
  const dates=tx.objectStore('fileDates')
  if(rename===source)return
  const markers=tx.objectStore('personalFiles'),explicit=await markers.get(key),newKey=JSON.stringify([folder,rename])
  if(rename && (await index.getKey([folder,rename])!==undefined || await markers.get(newKey)))throw Error('This folder already has a PGN with that name.')
  let cursor=await index.openCursor([folder,source])
  if(!cursor && !explicit)throw Error('This collection is no longer available.')
  if(explicit){await markers.delete(key);if(rename)await markers.put(true,newKey)}
  const originals=new Set<string>()
  while(cursor){
    const row=cursor.value
    if(rename){
      await cursor.update({...row,source:rename,terms:words([row.white,row.black,row.event,folder,rename].join(' '))})
    }else{
      const slash=row.id.lastIndexOf('/')
      if(slash>=0)originals.add(row.id.slice(0,slash))
      await tx.objectStore('games').delete(row.id)
      await cursor.delete()
    }
    cursor=await cursor.continue()
  }
  for(const original of originals){
    const prefix=original+'/'
    if(await catalog.getKey(IDBKeyRange.bound(prefix,prefix+'\uffff'))===undefined)await tx.objectStore('originals').delete(original)
  }
  const added=await dates.get(key)
  await dates.delete(key)
  if(rename && added!==undefined)await dates.put(added,JSON.stringify([folder,rename]))
  await tx.done
}
