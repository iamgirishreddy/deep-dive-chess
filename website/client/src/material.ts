import {castlingSide,type Position} from 'chessops/chess'
import {attacks} from 'chessops/attacks'
import {makeSan} from 'chessops/san'
import {makeFen} from 'chessops/fen'
import {makeSquare,makeUci,parseUci} from 'chessops/util'
import type {Move,NormalMove,Role} from 'chessops/types'
import type {Analysis,localEngine} from './local-engine'

export function standardUci(p:Position,m:Move){
 const castle=castlingSide(p,m)
 if(castle&&'from' in m)return makeSquare(m.from)+(castle==='h'?'g':'c')+(p.turn==='white'?'1':'8')
 return makeUci(m)
}
const value={pawn:1,knight:3,bishop:3,rook:5,queen:9,king:0}
export function moves(p:Position){
 const result:NormalMove[]=[]
 for(const [from,dests] of p.allDests())for(const to of dests){
  if(p.board.get(from)?.role==='pawn'&&(to<8||to>=56)){
   for(const promotion of ['queen','rook','bishop','knight'] as Role[])result.push({from,to,promotion})
  }else result.push({from,to})
 }
 return result
}
function victimSquare(p:Position,m:Move){
 return 'from' in m&&p.board.get(m.from)?.role==='pawn'&&m.to===p.epSquare?m.to+(p.turn==='white'?-8:8):m.to
}
const promotionGain=(m:Move)=>'promotion' in m&&m.promotion?value[m.promotion]-1:0
function target(p:Position,m:Move){
 const t=p.board.get(victimSquare(p,m))
 return t?.color!==p.turn?t:undefined
}
function recapture(p:Position,to:number,n:{left:number}):number|undefined{
 if(--n.left<0)return
 const replies=moves(p)
 let best=p.isCheck()&&replies.length&&replies.every(m=>m.to===to)?-Infinity:0
 for(const r of replies.filter(m=>m.to===to)){
  const victim=target(p,r)
  if(!victim)return
  const child=p.clone();child.play(r)
  const answer=recapture(child,to,n)
  if(answer===undefined)return
  best=Math.max(best,value[victim.role]+promotionGain(r)-answer)
 }
 return best
}
export function captureFact(p:Position,uci:string){
 const m=parseUci(uci)
 if(!m||!('from' in m)||!p.isLegal(m))return
 const victim=target(p,m)
 if(!victim)return
 const q=p.clone();q.play(m)
 const reply=recapture(q,m.to,{left:128})
 if(reply===undefined)return
 const defenders=moves(q).filter(r=>r.to===m.to)
 const pinned=Array.from(q.ctx().blockers).filter(s=>{
  const piece=q.board.get(s)
  return piece?.color===q.turn&&attacks(piece,s,q.board.occupied).has(m.to)&&!defenders.some(d=>d.from===s)
 }).map(makeSquare)
 return {piece:victim.role,square:makeSquare(victimSquare(p,m)),destination:makeSquare(m.to),uci,san:makeSan(p,m),recaptures:defenders.map(r=>makeSan(q,r)),pinned,gain:value[victim.role]+promotionGain(m)-reply}
}
function balance(p:Position){
 let total=0
 for(const [,piece] of p.board)total+=value[piece.role]*(piece.color==='white'?1:-1)
 return total
}
export function settled(p:Position,a:Analysis){
 const q=p.clone(),start=balance(p),deltas:number[]=[]
 const line=a.pv.trim().split(/\s+/)
 if(line.length<6||line.length>64)return
 for(const [i,u] of line.entries()){
  const m=parseUci(u)
  if(!m||!q.isLegal(m))return
  q.play(m)
  if(i<3||q.isCheck())continue
  const next=line[i+1]?parseUci(line[i+1]):undefined
  if(next&&target(q,next))continue
  if(!next&&moves(q).some(r=>r.to===m.to&&target(q,r)))continue
  deltas.push((balance(q)-start)*(p.turn==='white'?1:-1))
 }
 if(deltas.length>=2&&!q.isEnd())return deltas
}
export function proposesMaterial(p:Position,m:Move,b:Analysis,a:Analysis){
 const q=p.clone();q.play(m)
 return (captureFact(p,b.uci)?.gain??0)>=2||(captureFact(q,a.pv.split(' ')[1]||'')?.gain??0)>=2
}
export type MaterialKind='hanging piece'|'unsafe capture'|'avoidable material loss'|'missed material win'|'material win'
export interface Material {
 kind:MaterialKind;decision:'supported'|'rejected'|'insufficient';reason:string;capture:NonNullable<ReturnType<typeof captureFact>>
 actual:string;alternative:string;opponentReply?:string;playedLine:string;alternativeLine:string;competing?:Analysis
}
export async function investigateMaterial(p:Position,m:Move,quick:Analysis,quickPlayed:Analysis,b:Analysis,a:Analysis,engine:ReturnType<typeof localEngine>,command?:string,previousCapture?:number):Promise<Material|undefined>{
 const uci=standardUci(p,m),alt=parseUci(b.uci)
 if(!alt||!p.isLegal(alt)||b.pv.split(' ')[0]!==b.uci||a.pv.split(' ')[0]!==uci)return
 const child=p.clone();child.play(m)
 const reply=a.pv.split(' ')[1],r=reply?parseUci(reply):undefined
 const resource=reply?captureFact(child,reply):undefined,win=captureFact(p,b.uci),spent=target(p,m)
 const loss=resource&&resource.gain-(spent?value[spent.role]:0)>=2
 const taken=captureFact(p,uci)
 const comparable=taken&&taken.gain>=2&&Math.abs(b.score-a.score)<=45&&Math.abs(quick.score-quickPlayed.score)<=45
 const opportunity=win&&win.gain>=2
 if(!loss&&!opportunity)return
 const fact=loss?resource!:comparable?taken!:win!,kind:MaterialKind=loss?(spent?'unsafe capture':fact.recaptures.length?'avoidable material loss':'hanging piece'):(b.uci===uci||comparable)?'material win':'missed material win'
 const actual=makeSan(p,m),alternative=makeSan(p,alt)
 const base={kind,capture:fact,actual,alternative,opponentReply:r&&child.isLegal(r)?makeSan(child,r):undefined,playedLine:a.pv,alternativeLine:b.pv}
 const unsure=(reason:string):Material=>({...base,decision:'insufficient',reason})
 if([quick,quickPlayed,b,a].some(v=>v.mate!==undefined))return unsure('There is a competing mating continuation.')
 if(!loss&&(alt.to===previousCapture||m.to===previousCapture))return unsure('The capture may restore material taken on the preceding move.')
 if(loss&&opportunity&&uci!==b.uci)return unsure('Avoiding a loss and winning material are competing explanations.')
 if(kind!=='material win'&&(b.score-a.score<140||quick.score-quickPlayed.score<90))return {...base,decision:'rejected',reason:'The two comparisons do not establish a meaningful deterioration.'}
 const x=settled(p,b),y=settled(p,a)
 if(!x||!y)return unsure('The search did not establish a settled material balance.')
 if(loss){
  if(quickPlayed.pv.split(' ')[1]!==reply||Math.max(...y)>-2||Math.min(...x)<-1||Math.min(...x)-Math.max(...y)<2)return unsure('The alternatives did not establish an avoidable net loss.')
  const rivals=moves(child).filter(other=>makeSquare(other.to)!==fact.destination).map(other=>standardUci(child,other))
  let competing:Analysis|undefined
  if(rivals.length){
   const history=command?command+(command.includes(' moves ')?' ':' moves ')+uci:undefined
   competing=await engine.search(makeFen(child.toSetup()),'movetime 650',rivals.join(' '),history)
   if(competing.mate!==undefined||-a.score-competing.score<90)return {...unsure('Another reply may explain the deterioration.'),competing}
  }
  const defence=fact.recaptures.length?'Even after a recapture such as '+fact.recaptures[0]+', the exchange favours your opponent.':'There is no legal immediate recapture on that square.'
  return {...base,competing,decision:'supported',reason:actual+' allowed '+fact.san+' to take the '+fact.piece+' on '+fact.square+'. '+defence+' The line after '+alternative+' avoided this loss.'}
 }
 if((!comparable&&quick.uci!==b.uci)||(comparable&&Math.min(...y)<2)||Math.min(...x)<2||(kind==='missed material win'&&Math.max(...y)>0))return unsure('The lines do not establish a distinct lasting gain.')
 return {...base,decision:'supported',reason:(kind==='material win'?actual:alternative)+' takes the '+fact.piece+' on '+fact.square+' and retains a material gain in the checked line.'+(kind==='missed material win'?' Playing '+actual+' missed that opportunity.':'')}
}
