import {makeUci} from 'chessops/util'
import type {AnalysisJob} from './analysis-job'
import {openDB} from 'idb'
import {makeFen,parseFen} from 'chessops/fen'
import {Chess} from 'chessops/chess'
import {parseSan} from 'chessops/san'
import {startingPosition} from 'chessops/pgn'
import {readGame} from './chess'
import type {GameRow} from './library'
import type {Row} from './review-core'
import type {localEngine} from './local-engine'
import type {playerFocus} from './player-focus'
import engineIdentity from './insights-engine.json'

export const detectorVersion=5
export const assessmentConfig=JSON.stringify([engineIdentity,120,650,10,20,'standard-history-v1',detectorVersion])
const recordStores=['moves','positions','boardFacts','chessEvents','candidates','explanations','opportunities','successfulDecisions','missedOpportunities','investigations','verdicts','findings'] as const
type RecordStore=typeof recordStores[number]
export const db=openDB('deep-dive-reviews',3,{upgrade(d,old){
  if(old<1)d.createObjectStore('reviews')
  if(old<2){d.createObjectStore('jobs');d.createObjectStore('moveCheckpoints')}
  if(old<3){
    for(const name of recordStores){
      const store=d.createObjectStore(name,{keyPath:'id'})
      store.createIndex('game','gameId')
      store.createIndex('position','fen')
      store.createIndex('move','moveId')
    }
    d.createObjectStore('insightReviews')
    d.createObjectStore('evaluations',{keyPath:'id'}).createIndex('position','fen')
    d.createObjectStore('personalGames',{keyPath:'id'}).createIndex('game','gameId')
    d.createObjectStore('assessments',{keyPath:'id'}).createIndex('selection','selection')
    d.createObjectStore('patterns',{keyPath:'id'}).createIndex('assessment','assessmentId')
  }
}})
export async function digest(value:string){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
type Engine=ReturnType<typeof localEngine>
export function cachedSearch(getEngine:()=>Engine){
  const ids:string[]=[]
  return {ids,close(){},async search(fen:string,budget:string,only='',position='position fen '+fen){
    const id=await digest(JSON.stringify([engineIdentity,'standard',20,position,fen,budget,only]))
    const d=await db,existing=await d.get('evaluations',id)
    if(existing){ids.push(id);return existing.result}
    const result=await getEngine().search(fen,budget,only,position)
    await d.put('evaluations',{id,version:1,engine:engineIdentity,skill:20,variant:'standard',position,fen,budget,only,result})
    ids.push(id);return result
  }}
}
export const moveKey=(revision:string,ply:number)=>JSON.stringify([revision,ply])
export async function openRevision(g:GameRow,pgn:string,signature:string,source=assessmentConfig){
  const id=await digest(JSON.stringify([g.id,signature,source]))
  await (await db).put('personalGames',{id,gameId:g.id,version:1,signature,source,metadata:g,pgn})
  return id
}
export async function persistMove(game:GameRow,revision:string,ply:number,row:Row,after:string,uci:string,evaluations:string[],checkpoint?:{key:string;job:AnalysisJob}){
  const d=await db,tx=d.transaction([...recordStores,...(checkpoint?['jobs','moveCheckpoints']:[])],'readwrite')
  const moveId=moveKey(revision,ply)
  const ref={moveId,gameId:game.id,revision,ply,number:row.number,side:row.side,fen:row.fen}
  function write(store:RecordStore,kind:string,data:object,version=1){
    const id=JSON.stringify([moveId,kind,version])
    return tx.objectStore(store).put({...ref,id,kind,version,...data})
  }
  const records=[write('moves','played',{san:row.san,uci,after,evaluations}),write('positions','before',{}),write('positions','after',{fen:after,before:row.fen}),write('boardFacts','material',{pieces:row.fen.split(' ')[0].replace(/[^a-z]/gi,'')})]
  const tree=row.investigation
  if(Chess.fromSetup(parseFen(after).unwrap()).unwrap().isCheckmate()){
    records.push(write('chessEvents','checkmate',{}),write('opportunities','mate in one',{}),write('successfulDecisions','mate in one',{}))
  }
  if(tree){
    records.push(write('investigations','comparison',{played:tree.played,alternative:tree.alternative,evaluations},detectorVersion),
      write('boardFacts','legal mates',{available:tree.availableMates,afterPlayed:tree.played.replies},detectorVersion))
    for(const f of tree.findings){
      records.push(write('candidates',f.kind,{fact:f.fact},detectorVersion),write('verdicts',f.kind,{decision:f.decision,proof:f.proof,counter:f.counter},detectorVersion))
      if(f.decision==='supported'){
        records.push(write('explanations',f.kind,{proof:f.proof},detectorVersion),write('findings',f.kind,{rule:f.kind},detectorVersion))
        if(f.kind==='missed mate')records.push(write('opportunities','mate in one',{}),write('missedOpportunities','mate in one',{}))
      }
    }
  }
  if(row.tactic){
    const t=row.tactic
    records.push(write('investigations','tactic',{...t,evaluations},detectorVersion),write('opportunities','tactic',{tags:t.tags},detectorVersion),
      write(t.outcome==='taken'?'successfulDecisions':'missedOpportunities','tactic',{tags:t.tags},detectorVersion),write('findings','tactic',{...t},detectorVersion))
  }
  const evidence=row.material
  if(evidence){
    const {kind,capture,decision,reason}=evidence
    records.push(write('boardFacts',kind,{capture},detectorVersion),write('candidates',kind,{capture},detectorVersion),write('investigations',kind,{evidence,evaluations},detectorVersion),write('verdicts',kind,{decision,reason},detectorVersion))
    if(decision==='supported'){
      records.push(write('findings',kind,{rule:kind,evaluations},detectorVersion),write('explanations',kind,{proof:reason,capture},detectorVersion))
      if(kind==='material win'||kind==='missed material win')records.push(write('opportunities','material win',{capture},detectorVersion),write(kind==='material win'?'successfulDecisions':'missedOpportunities','material win',{capture},detectorVersion))
    }
  }
  if(row.checked&&['Mistake','Blunder'].includes(row.label)){
    records.push(write('chessEvents','evaluation drop',{label:row.label,evaluations}),write('findings','turning point',{rule:'compare lines',evaluations}))
  }
  if(checkpoint){
    const {key,job}=checkpoint
    records.push(tx.objectStore('moveCheckpoints').put(row,[job.id,ply]),tx.objectStore('jobs').put({...job,ply},key))
  }
  await Promise.all([...records,tx.done])
  if(checkpoint)checkpoint.job.ply=ply
}
export async function saveAssessment(id:string,selection:string,gameIds:string[],completed:string[],status:string,focus:ReturnType<typeof playerFocus>,revisions:Map<string,string>){
  const tx=(await db).transaction(['assessments','patterns'],'readwrite')
  const assessments=tx.objectStore('assessments'),previous=await assessments.get(id)
  const now=Date.now()
  const finished=Array.from(new Set<string>([...(previous?.completed||[]),...completed]))
  await assessments.put({id,version:1,selection,gameIds,completed:finished,status,config:assessmentConfig,started:previous?.started??now,updated:now,revisions:{...previous?.revisions,...Object.fromEntries(revisions)}})
  for(const item of focus.filter(f=>f.recurring)){
    const evidence=item.examples.map(e=>({gameId:e.game.id,moveId:moveKey(revisions.get(e.game.id)!,e.ply+1),side:e.row.side,number:e.row.number,fen:e.row.fen}))
    await tx.objectStore('patterns').put({id:JSON.stringify([id,item.kind]),version:1,assessmentId:id,kind:item.kind,games:item.games,evidence})
  }
  await tx.done
}

// Older saved evaluations lack a reproducible search history. Archive their outputs
// for inspection while keeping them outside the history-aware search namespace.
export async function indexSavedReview(g:GameRow,pgn:string,saved:{mode:string;signature:string;rows:Row[]}){
  const game=readGame(pgn),line=Array.from(game.moves.mainline(),n=>n.san)
  if(saved.signature!==JSON.stringify([game.headers.get('FEN')||'',line]))return
  const source='saved-'+saved.mode+'-'+await digest(JSON.stringify(saved.rows))
  const revision=await digest(JSON.stringify([g.id,saved.signature,source]))
  const d=await db
  if((await d.get('personalGames',revision))?.indexed)return
  await openRevision(g,pgn,saved.signature,source)
  const pos=startingPosition(game.headers).unwrap()
  for(const [i,row] of saved.rows.entries()){
    const move=parseSan(pos,line[i]||'')
    if(!move||row.fen!==makeFen(pos.toSetup())||row.san!==line[i])return
    const evaluations:string[]=[]
    for(const role of ['best','played'] as const){
      const id=JSON.stringify([revision,i+1,role])
      await d.put('evaluations',{id,version:1,source:'saved review',fen:row.fen,gameId:g.id,role,result:row[role],reusable:false})
      evaluations.push(id)
    }
    pos.play(move)
    await persistMove(g,revision,i+1,row,makeFen(pos.toSetup()),makeUci(move),evaluations)
  }
  const tx=d.transaction('personalGames','readwrite')
  const record=await tx.store.get(revision)
  await tx.store.put({...record,indexed:true})
  await tx.done
}
