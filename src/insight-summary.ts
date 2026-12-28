import type {GameRow} from './library'
import {phase,ending,accuracy,type Row} from './review-core'
export type Evidence={game:GameRow;ply:number;san:string;label:string;phase:string;row:Row}
export type Stat={moves:number;errors:number;lostEdge:number;lostEdgeGames:Set<string>;games:Set<string>;errorGames:Set<string>;evidence:Evidence[];sum:number;n:number}
export type Stats=Record<string,Stat>
const pieces:Record<string,string>={N:'Knight',B:'Bishop',K:'King',Q:'Queen',R:'Rook'}
export function add(stats:Stats,game:GameRow,rows:Row[],side:string,checkedMoves?:Evidence[]){
 const phases=new Set<string>()
 rows.forEach((r,i)=>{
   if(r.side!==side)return
   const stage=phase(r.fen),piece=r.san.startsWith('O')?'King':pieces[r.san[0]]||'Pawn'
   phases.add(stage)
   if(r.tactic||r.material?.decision==='supported'||(r.checked&&['Mistake','Blunder'].includes(r.label)))checkedMoves?.push({game,ply:i,san:r.number+(side==='white'?'. ':'… ')+r.san,label:r.label,phase:stage,row:r})
   for(const key of [piece,stage,...(stage==='Endgame'?[ending(r.fen)]:[])]){
     const v=stats[key]??={moves:0,errors:0,lostEdge:0,lostEdgeGames:new Set(),games:new Set(),errorGames:new Set(),sum:0,n:0,evidence:[]}
     v.moves++;v.games.add(game.id)
     // Scores in each row are measured from the mover's perspective.
     if(r.best.score>=-50&&r.played.score<=-150){v.lostEdge++;v.lostEdgeGames.add(game.id)}
     if(['Mistake','Blunder'].includes(r.label)){
       v.errors++;v.errorGames.add(game.id);const existing=v.evidence.findIndex(e=>e.game.id===game.id);if(r.cause&&existing>=0&&!v.evidence[existing].row.cause)v.evidence.splice(existing,1);if(!v.evidence.some(e=>e.game.id===game.id))v.evidence.push({game,ply:i,san:r.number+(side==='white'?'. ':'… ')+r.san,label:r.label,phase:stage,row:r})
     }
   }
 })
 for(const key of phases){stats[key].sum+=parseFloat(accuracy(rows.filter(r=>phase(r.fen)===key),side));stats[key].n++}
}
