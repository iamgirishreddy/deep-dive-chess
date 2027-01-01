import {library,orderRows,words,type GameRow} from './library'
import type {ImportEntry} from './input-preview'

export async function collectionRecords(key:string,ids?:Set<string>){
 const [folder,source]=JSON.parse(key)
 const tx=(await library).transaction(['catalog','games'])
 const rows=orderRows(await tx.objectStore('catalog').index('collection').getAll([folder,source])).filter(row=>!ids||ids.has(row.id))
 if(ids&&rows.length!==ids.size)throw Error('The selection changed. Select the games again.')
 return Promise.all(rows.map(async row=>{
   const pgn=await tx.objectStore('games').get(row.id)
   if(!pgn)throw Error('A saved game could not be read. Export stopped.')
   return {row,pgn}
 }))
}

export function duplicateCount(entries:ImportEntry[],existing:string[]){
 const seen=new Set(existing)
 let matches=0
 for(const {pgn} of entries){if(seen.has(pgn))matches++;seen.add(pgn)}
 return matches
}

export async function writeCollection(options:{
 target:string;create:boolean;keep:boolean;entries?:ImportEntry[];
 from?:string;ids?:Set<string>;move?:boolean
}){
 const {target,create,from,ids,move,keep}=options
 const [folder,source]=JSON.parse(target) as [string,string]
 if(typeof folder!=='string'||folder.startsWith('Personal games · ')||!source||source==='.pgn'||/[\\/]/.test(source)&&create)throw Error('Choose a personal PGN collection with a valid name.')
 if(from===target)throw Error('Choose another destination collection.')
 const tx=(await library).transaction(['personalFiles','fileDates','catalog','games'],'readwrite')
 const catalog=tx.objectStore('catalog'),games=tx.objectStore('games'),files=tx.objectStore('personalFiles')
 try{
  const existing=await catalog.index('collection').getAll([folder,source])
  const targetExists=existing.length>0||Boolean(await files.get(target))
  if(!create&&!targetExists&&target!==JSON.stringify(['','My Played Games.pgn']))throw Error('That destination collection is no longer available.')
  if(create&&targetExists)throw Error('A collection with that name already exists.')
  let ordinal=existing.reduce((max,r)=>Math.max(max,r.appendedAt??0),Date.now())
  const seen=new Map<string,GameRow>()
  if(!keep)await Promise.all(existing.map(async row=>{const text=await games.get(row.id);if(!text)throw Error('A destination game is unavailable.');seen.set(text,row)}))
  const input:{entry:ImportEntry;original?:GameRow}[]=[]
  if(from){
   const rows=orderRows(await catalog.index('collection').getAll(JSON.parse(from))).filter(r=>!ids||ids.has(r.id))
   if(!rows.length&&!await files.get(from))throw Error('The source collection is no longer available.')
   if(ids&&rows.length!==ids.size)throw Error('The source selection changed. Select the games again.')
   for(const row of rows){
    if(move&&row.personalSide)throw Error('Use Copy for player-profile games.')
    const pgn=await games.get(row.id)
    if(!pgn)throw Error('A source game is missing. Operation cancelled.')
    input.push({entry:{...row,pgn},original:row})
   }
  }else for(const entry of options.entries??[])input.push({entry})
  let added=0,skipped=0,first:GameRow|undefined
  for(const {entry,original} of input){
   const duplicate=!keep&&seen.get(entry.pgn)
   if(duplicate){first??=duplicate;skipped++;continue}
   const {white,black,event,result,pgn}=entry
   const row:GameRow={...(move?original:{}),id:move&&original?original.id:crypto.randomUUID(),white,black,event,result,folder,source,date:pgn.slice(0,8192).match(/^\[Date "([^"]+)"/m)?.[1],round:pgn.slice(0,8192).match(/^\[Round "([^"]+)"/m)?.[1],terms:words([white,black,event,folder,source,...Array.from(pgn.slice(0,8192).matchAll(/^\[(?:Date|Opening|ECO) "([^"]+)"\]/gm),m=>m[1])].join(' ')),appendedAt:++ordinal}
   if(!move)await games.add(pgn,row.id)
   await catalog.put(row)
   first??=row;added++;if(!keep)seen.set(pgn,row)
  }
  if(move&&from)await files.put(true,from)
  await files.put(true,target)
  const dates=tx.objectStore('fileDates')
  if(await dates.get(target)===undefined)await dates.put(Date.now(),target)
  await tx.done
  return {added,skipped,first}
 }catch(error){try{tx.abort()}catch{}await tx.done.catch(()=>{});throw error}
}
