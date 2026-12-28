import {Chess,type Position} from 'chessops/chess'
import {makeSan} from 'chessops/san'
import {makeSquare,parseUci} from 'chessops/util'
import {moves} from './material'
import type {Analysis} from './local-engine'
import type {Tactic} from './tactical'

type Branch={reply:string;mate:string;tags:Tactic['tags'];king:string;checker:string}
function backRank(p:Position){
 const k=p.board.kingOf(p.turn)
 if(k===undefined)return false
 const rank=p.turn==='white'?0:7
 if((k>>3)!==rank)return false
 if(!Array.from(p.ctx().checkers).some(s=>(s>>3)===rank&&['rook','queen'].includes(p.board.get(s)!.role)))return false
 const step=p.turn==='white'?8:-8
 return [-1,0,1].some(dx=>Math.abs(((k+step+dx)&7)-(k&7))<=1&&p.board.get(k+step+dx)?.color===p.turn)
}
// Exhaustively refute every legal defence to the proposed first move. Bound the work;
// search exhaustion leaves the candidate open.
export function verifyShortMate(p:Position,actual:string,quick:Analysis,quickPlayed:Analysis,best:Analysis,played:Analysis):Tactic|undefined{
 if(quick.mate!==2||best.mate!==2||quick.uci!==best.uci||played.uci!==actual||p.halfmoves>=96)return
 const missed=actual!==best.uci
 if(missed&&[quickPlayed,played].some(a=>a.mate!==undefined?a.mate>=0:a.score>100))return
 const first=parseUci(best.uci)
 if(!first||!('from' in first)||!p.isLegal(first))return
 const attacker=p.board.get(first.from)!,captured=p.board.get(first.to)
 const q=p.clone();q.play(first)
 if(q.isEnd())return
 const replies=moves(q),branches:Branch[]=[]
 let budget=4000
 for(const response of replies){
  const after=q.clone();after.play(response)
  if(after.isEnd())return
  const wins:Branch[]=[]
  for(const m of moves(after)){
   if(--budget<0)return
   const end=after.clone();end.play(m)
   if(!end.isCheckmate())continue
   const tags:Tactic['tags']=['mate in two']
   // A restored or unblocked defender must have a legal reply that actually answers check.
   if(end.ctx().checkers.has(m.to)){
    const recaptures=(test:Position,from:number)=>{
     const restored=Chess.fromSetup(test.toSetup())
     return restored.isOk&&restored.value.isLegal({from,to:m.to})
    }
    if(captured&&captured.role!=='king'&&captured.color===q.turn&&!end.board.has(first.to)){
     const test=end.clone();test.board.set(first.to,captured)
     if(recaptures(test,first.to))tags.push('removal of defender')
    }
    const defender=q.board.get(response.from)
    if(defender&&defender.role!=='king'&&defender.role!=='pawn'&&response.to===first.to&&!end.board.has(response.from)){
     const test=end.clone()
     if(test.board.get(response.to)?.color===defender.color)test.board.take(response.to)
     test.board.set(response.from,defender)
     if(recaptures(test,response.from))tags.push('deflection')
    }

   }
   if(backRank(end))tags.push('back-rank mate')
   if(m.to===first.from&&m.from!==first.to&&end.ctx().checkers.has(m.to))tags.push('clearance')
   const took=first.to===response.to&&after.board.get(response.to)?.color===q.turn
   if(took&&['rook','queen'].includes(attacker.role)&&(!captured||captured.role==='pawn'))tags.push('sacrificial combination')
   if(took&&q.board.get(response.from)?.role==='king'&&q.isCheck())tags.push('decoy')
   wins.push({reply:makeSan(q,response),mate:makeSan(after,m),tags,king:makeSquare(end.board.kingOf(end.turn)!),checker:makeSquare(m.to)})
  }
  if(!wins.length)return
  // Alternative mates can disprove a claim that a particular mechanism was necessary.
  branches.push({...wins[0],tags:wins[0].tags.filter(t=>wins.every(w=>w.tags.includes(t)))})
 }
 if(!branches.length)return
 const tags=branches[0].tags.filter(t=>branches.every(b=>b.tags.includes(t)))
 if(missed){
  const move=parseUci(actual)
  if(!move||!p.isLegal(move))return
  const other=p.clone();other.play(move)
  if(other.isCheckmate())return
  if(!other.isEnd()){
   let escape=false
   for(const response of moves(other)){
    const next=other.clone();next.play(response)
    let mate=false
    for(const finish of moves(next)){
     if(--budget<0)return
     const end=next.clone();end.play(finish)
     if(end.isCheckmate()){mate=true;break}
    }
    if(!mate){escape=true;break}
   }
   if(!escape)return
  }
 }
 const san=makeSan(p,first),sample=branches[0],line=[san,sample.reply,sample.mate].join(' ')
 const reasons=[(missed?'You could play ':'You played ')+san+'. Every legal reply permits mate on the next move.']
 if(tags.includes('back-rank mate'))reasons.push('The king is mated on its home rank, with its own pieces restricting escape.')
 if(tags.includes('clearance'))reasons.push('The '+attacker.role+' clears '+makeSquare(first.from)+' for the mating piece.')
 if(tags.includes('sacrificial combination'))reasons.push('Every legal reply takes the offered '+attacker.role+' on '+makeSquare(first.to)+'.')
 if(tags.includes('decoy'))reasons.push('The check forces the king to capture on '+makeSquare(first.to)+', where it is mated.')
 if(tags.includes('removal of defender'))reasons.push('Capturing the '+captured!.role+' on '+makeSquare(first.to)+' removes a legal recapture of the mating piece.')
 if(tags.includes('deflection'))reasons.push('The forced capture on '+makeSquare(first.to)+' draws a defender away from the mating square.')
 reasons.push('One line is '+line+'.')
 return {outcome:missed?'missed':'taken',tags,reason:reasons.join(' '),line,replies:branches.length,branches}
}
