import {makeFen} from "chessops/fen"
import type {Position} from 'chessops/chess'
import {parseUci} from 'chessops/util'
import {makeSan} from 'chessops/san'
import type {Move,NormalMove,Role} from 'chessops/types'

function matingReplies(position:Position){
 const replies:string[]=[]
 for(const [from,dests] of position.allDests())for(const to of dests){
  const promotes=position.board.get(from)?.role==='pawn'&&(to<8||to>=56)
  const promotions:(Role|undefined)[]=promotes?['queen','rook','bishop','knight']:[undefined]
  for(const promotion of promotions){
   const move:NormalMove={from,to,promotion}
   const after=position.clone();after.play(move)
   if(after.isCheckmate())replies.push(makeSan(position,move))
  }
 }
 return replies
}
type Verdict='board fact'|'possible factor'|'supported'|'rejected'|'insufficient'
interface Proposal {kind:'missed mate'|'allowed mate';fact:string}
interface Comparison {counter?:string;proof?:string}
function branch(p:Position,m:Move){
 const child=p.clone();child.play(m)
 return {move:makeSan(p,m),fen:makeFen(child.toSetup()),mate:child.isCheckmate(),replies:matingReplies(child)}
}
type Branch=ReturnType<typeof branch>
function propose(mates:string[],played:Branch){
 const hypotheses:Proposal[]=[]
 if(mates.length)hypotheses.push({kind:'missed mate',fact:'Available mate: '+mates.join(', ')})
 if(played.replies.length)hypotheses.push({kind:'allowed mate',fact:'Mating replies: '+played.replies.join(', ')})
 return hypotheses
}
function examine(h:Proposal,played:Branch,alt:Branch|undefined,nextSan?:string):Comparison{
 if(h.kind==='missed mate'){
  if(played.mate)return {counter:played.move+' also delivers mate.'}
  if(alt?.mate)return {proof:alt.move+' would have ended the game immediately. '+played.move+' did not deliver mate.'}
  return {}
 }
 if(!alt)return {}
 if(alt.replies.length)return {counter:alt.move+' also allows '+alt.replies.join(', ')}
 const reply=played.replies.find(m=>m===nextSan)||played.replies[0]
 return {proof:played.move+' allowed '+reply+'. '+(reply===nextSan?'Your opponent played it. ':'It was available in the position. ')+alt.move+' avoided an immediate mate.'}
}
function judge(h:Proposal,comparison:Comparison,confirmedDrop:boolean):{decision:Verdict;evidence:string}{
 if(comparison.counter)return {decision:'rejected',evidence:comparison.counter}
 if(!confirmedDrop)return {decision:'board fact',evidence:h.fact}
 if(comparison.proof)return {decision:'supported',evidence:comparison.proof}
 return {decision:'insufficient',evidence:h.fact}
}
export function investigate(position:Position,move:Move,alternativeUci:string,confirmedDrop:boolean,nextSan?:string){
 const alternativeMove=parseUci(alternativeUci)
 const played=branch(position,move)
 const alternative=alternativeMove&&position.isLegal(alternativeMove)?branch(position,alternativeMove):undefined
 const availableMates=matingReplies(position)
 const findings=propose(availableMates,played).map(h=>{
  const comparison=examine(h,played,alternative,nextSan)
  return {...h,...comparison,...judge(h,comparison,confirmedDrop)}
 })
 return {version:1,fen:makeFen(position.toSetup()),played,alternative,availableMates,findings,explanation:findings.find(f=>f.decision==='supported')?.evidence}
}
