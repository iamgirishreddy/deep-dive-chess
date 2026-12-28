import type {SampleSource} from './sample-decisions'
import {openDB} from 'idb'
import type {DBSchema} from 'idb'
import type {Row} from './review-core'

export const detectors=['allowed mate','missed mate','hanging piece','unsafe capture','avoidable material loss','missed material win','material win','delivered mate','tactic taken','tactic missed'] as const
export type Expected=typeof detectors[number]|'none'|'unsure'|'written'
export type Trial={fen:string;san:string;reply:string;expected:Expected;coachNote?:string;followups?:{note:string;at:string}[];locked:string;result?:Row;source?:SampleSource;engine:'SF19 Lite RC32'|'SF19 Lite RC33'|'SF19 Lite RC42'|'SF19 Lite RC43'|'SF19 Lite RC44'}
interface Schema extends DBSchema{
 examples:{key:string;value:any}
 exposures:{key:string;value:boolean}
 trials:{key:string;value:Trial}
}
// Group decisions from the same board, including different moves and clock counters.
export const positionId=(fen:string)=>fen.trim().split(/\s+/).slice(0,4).join(' ')
export const labDb=openDB<Schema>('deep-dive-coach-lab',2,{upgrade(d,old,_next,tx){
 if(old<1)d.createObjectStore('examples')
 if(old<2){
  const exposures=d.createObjectStore('exposures');d.createObjectStore('trials')
  void tx.objectStore('examples').getAll().then(rows=>Promise.all(rows.map(e=>exposures.put(true,positionId(e.row.fen)))))
 }
}})
export async function recordExposure(fen:string){
 await (await labDb).put('exposures',true,positionId(fen))
}
export async function lockTrial(input:Trial){
 const id=positionId(input.fen)
 const tx=(await labDb).transaction(['exposures','trials'],'readwrite')
 const saved=await tx.objectStore('trials').get(id)
 if(saved){
  if(saved.san!==input.san||saved.reply!==input.reply||saved.expected!==input.expected||(saved.coachNote??'')!==(input.coachNote??''))throw Error('This position already has a locked judgment. Open the saved blind label to continue.')
 }else{
  if(await tx.objectStore('exposures').get(id))throw Error('This position was previously inspected in this Lab. Choose a fresh position for blind review.')
  await tx.objectStore('trials').add(input,id)
 }
 await tx.done
 return saved||input
}
export async function finishTrial(fen:string,result:Row){
 const tx=(await labDb).transaction('trials','readwrite'),id=positionId(fen)
 const trial=await tx.store.get(id)
 if(!trial)throw Error('Missing locked judgment.')
 if(!trial.result){trial.result=result;await tx.store.put(trial,id)}
 await tx.done
 return trial.result
}

export async function addFollowup(fen:string,note:string){
 if(!note.trim())return
 const tx=(await labDb).transaction('trials','readwrite'),id=positionId(fen)
 const trial=await tx.store.get(id)
 if(!trial?.result)throw Error('Open a completed coach judgment first.')
 trial.followups=[...(trial.followups||[]),{note:note.trim(),at:new Date().toISOString()}]
 await tx.store.put(trial,id);await tx.done
}
