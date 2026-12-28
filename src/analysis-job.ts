import {db,type Row} from './review-core'

// A job exists while work can resume. Completed games live in the review cache.
export interface AnalysisJob {
  id:string
  gameId?:string
  signature?:string
  gameNumber:number
  total:number
  ply:number
}
const moveRange=(id:string)=>IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER])
export function jobProgress(job:AnalysisJob,totalGames:number){
  return job.total?'Game '+job.gameNumber+' of '+totalGames+' · '+job.ply+'/'+job.total+' half-moves':'Ready to continue'
}
export async function beginJob(key:string){
  const tx=(await db).transaction('jobs','readwrite')
  let job:AnalysisJob=await tx.store.get(key)
  if(!job){
    job={id:crypto.randomUUID(),gameNumber:0,total:0,ply:0}
    await tx.store.put(job,key)
  }
  await tx.done
  return job
}
export async function beginGame(key:string,job:AnalysisJob,gameId:string,signature:string,gameNumber:number,total:number):Promise<Row[]>{
  const tx=(await db).transaction(['jobs','moveCheckpoints'],'readwrite'),moves=tx.objectStore('moveCheckpoints')
  const range=moveRange(job.id)
  let rows:Row[]=[]
  if(job.gameId===gameId&&job.signature===signature)rows=await moves.getAll(range)
  else await moves.delete(range)
  Object.assign(job,{gameId,signature,gameNumber,total,ply:rows.length})
  await tx.objectStore('jobs').put(job,key)
  await tx.done
  return rows
}
export async function clearJob(key:string,cancel=false){
  const tx=(await db).transaction(['jobs','moveCheckpoints','assessments'],'readwrite')
  const job=await tx.objectStore('jobs').get(key)
  if(job&&cancel){
    const history=tx.objectStore('assessments'),saved=await history.get(job.id)
    if(saved)await history.put({...saved,status:'cancelled',updated:Date.now()})
  }
  if(job)await tx.objectStore('moveCheckpoints').delete(moveRange(job.id))
  await tx.objectStore('jobs').delete(key)
  await tx.done
}
