import {library,orderRows,type GameRow} from './library'

export interface CollectionSnapshot {key:string;date?:number;games:{row:GameRow;pgn:string}[]}
export interface LibrarySnapshot {format:'deep-dive-collections';version:1;collections:CollectionSnapshot[]}

export async function snapshotLibrary():Promise<LibrarySnapshot>{
 const tx=(await library).transaction(['catalog','games','personalFiles','fileDates'])
 const keys=new Set(await tx.objectStore('personalFiles').getAllKeys())
 const groups=new Map<string,GameRow[]>()
 for(const row of orderRows(await tx.objectStore('catalog').getAll())){
  const key=JSON.stringify([row.folder??'',row.source]);keys.add(key)
  const group=groups.get(key)??[];group.push(row);groups.set(key,group)
 }
 const collections:CollectionSnapshot[]=[]
 for(const key of keys){
  const games=await Promise.all((groups.get(key)??[]).map(async row=>{
   const pgn=await tx.objectStore('games').get(row.id)
   if(!pgn)throw Error('A game could not be read. Backup stopped.')
   return {row,pgn}
  }))
  collections.push({key,games,date:await tx.objectStore('fileDates').get(key)})
 }
 return {format:'deep-dive-collections',version:1,collections}
}

export async function deleteToRecovery(key:string,expected:Set<string>,whole:boolean){
 const [folder,source]=JSON.parse(key)
 const tx=(await library).transaction(['catalog','games','fileDates','personalFiles','recovery'],'readwrite')
 try{
  const catalog=tx.objectStore('catalog'),games=tx.objectStore('games')
  const all=orderRows(await catalog.index('collection').getAll([folder,source]))
  const chosen=all.filter(r=>expected.has(r.id))
  if(chosen.length!==expected.size||whole&&chosen.length!==all.length)throw Error('The collection changed. Review it before deleting.')
  const saved=await Promise.all(chosen.map(async row=>{const pgn=await games.get(row.id);if(!pgn)throw Error('A game is unavailable.');return {row,pgn}}))
  await tx.objectStore('recovery').put({key,date:await tx.objectStore('fileDates').get(key),games:saved},'last')
  for(const row of chosen){await catalog.delete(row.id);await games.delete(row.id)}
  if(whole){await tx.objectStore('fileDates').delete(key);await tx.objectStore('personalFiles').delete(key)}
  else await tx.objectStore('personalFiles').put(true,key)
  await tx.done
 }catch(e){try{tx.abort()}catch{}await tx.done.catch(()=>{});throw e}
}

export async function restoreSnapshot(snapshot?:LibrarySnapshot){
 const tx=(await library).transaction(['catalog','games','fileDates','personalFiles','recovery'],'readwrite')
 try{
  if(snapshot&&(snapshot.format!=='deep-dive-collections'||snapshot.version!==1||!Array.isArray(snapshot.collections)))throw Error('Unsupported library backup.')
  const last=snapshot?undefined:await tx.objectStore('recovery').get('last')
  if(!snapshot&&!last)throw Error('There is no saved deletion to undo.')
  const groups=snapshot?.collections??[last!]
  let added=0,matched=0
  for(const group of groups){
   const pair=JSON.parse(group.key)
   if(!Array.isArray(pair)||pair.length!==2||pair.some(v=>typeof v!=='string')||!pair[1]||!Array.isArray(group.games))throw Error('Invalid collection record.')
   const catalog=tx.objectStore('catalog'),games=tx.objectStore('games')
   await tx.objectStore('personalFiles').put(true,group.key)
   const dates=tx.objectStore('fileDates')
   if(await dates.get(group.key)===undefined)await dates.put(Number.isFinite(group.date)?group.date!:Date.now(),group.key)
   for(const {row,pgn} of group.games){
    if(!row||typeof row.id!=='string'||!row.id||typeof pgn!=='string'||!pgn.trim()||!Array.isArray(row.terms)||row.terms.some(t=>typeof t!=='string')||pair[0]!== (row.folder??'')||pair[1]!==row.source||[row.white,row.black,row.result,row.event].some(v=>typeof v!=='string'))throw Error('Invalid saved game. Restore cancelled.')
    let id=row.id
    for(let i=0;;i++){
     const old=await catalog.get(id),oldText=await games.get(id)
     if(!old&&oldText===undefined){await catalog.add({...row,id});await games.add(pgn,id);added++;break}
     if(old?.source===row.source&&(old.folder??'')===pair[0]&&oldText===pgn){matched++;break}
     id='restored:'+JSON.stringify([row.id,group.key,i])
    }
   }
  }
  if(last)await tx.objectStore('recovery').delete('last')
  await tx.done;return {added,matched}
 }catch(e){try{tx.abort()}catch{}await tx.done.catch(()=>{});throw e}
}
