import {attacks,between} from 'chessops/attacks'
import {castlingSide,type Position} from 'chessops/chess'
import {makeSan} from 'chessops/san'
import {makeSquare,parseUci} from 'chessops/util'
import type {NormalMove,Square} from 'chessops/types'
import type {Analysis} from './local-engine'
import {captureFact,moves,settled,standardUci} from './material'

type Kind='fork'|'absolute pin'|'relative pin'|'skewer'|'discovered attack'|'discovered check'
type Fact={kind:Kind;actor:Square;targets:Square[];captures:[Square,Square][]}
const value={pawn:1,knight:3,bishop:3,rook:5,queen:9,king:100}
const describe=(p:Position,s:number)=>p.board.get(s)!.role+' on '+makeSquare(s)
function victims(p:Position,s:number){
 return Array.from(attacks(p.board.get(s)!,s,p.board.occupied).intersect(p.board[p.turn])).filter(t=>p.board.get(t)!.role!=='pawn')
}
export function geometry(p:Position,uci:string):Fact[]{
 const m=parseUci(uci)
 if(!m||!('from'in m)||!p.isLegal(m)||p.board.has(m.to)||m.promotion||castlingSide(p,m)||p.board.get(m.from)?.role==='pawn'&&m.to===p.epSquare)return []
 const q=p.clone();q.play(m)
 const facts:Fact[]=[],hit=victims(q,m.to),actor=q.board.get(m.to)!
 const prior=attacks(actor,m.from,p.board.occupied)
 if(hit.length>=2&&hit.some(t=>!prior.has(t)))facts.push({kind:'fork',actor:m.to,targets:hit,captures:hit.map(t=>[m.to,t])})
 const sliders=q.board.rooksAndQueens().union(q.board.bishopsAndQueens()).intersect(q.board[p.turn])
 for(const s of sliders){
  const piece=q.board.get(s)!
  for(const front of victims(q,s)){
   const uncovered=s!==m.to&&between(s,front).has(m.from)
   if(s!==m.to&&!uncovered)continue
   const target=q.board.get(front)!
   if(uncovered){
    const check=target.role==='king'
    facts.push({kind:check?'discovered check':'discovered attack',actor:s,targets:[front],captures:check?hit.filter(t=>!prior.has(t)).map(t=>[m.to,t]):[[s,front]]})
   }
   const through=attacks(piece,s,q.board.occupied.without(front)).intersect(q.board[q.turn])
   for(const back of through){
    if(!between(s,back).has(front))continue
    const rear=q.board.get(back)!
    if(rear.role==='pawn'||value[target.role]===value[rear.role])continue
    if(s===m.to&&prior.has(front)&&between(m.from,back).has(front))continue
    const kind=rear.role==='king'?'absolute pin':value[target.role]<value[rear.role]?'relative pin':'skewer'
    facts.push({kind,actor:s,targets:[front,back],captures:[[s,front],[s,back]]})
   }
  }
 }
 return facts
}
function gainAfter(q:Position,reply:NormalMove,f:Fact,only?:string){
 const cost=q.board.get(reply.to),ep=q.board.get(reply.from)?.role==='pawn'&&reply.to===q.epSquare
 const debit=(ep?1:cost&&cost.color!==q.turn?value[cost.role]:0)+(reply.promotion?value[reply.promotion]-1:0)
 const p=q.clone();p.play(reply)
 if(p.isEnd())return false
 return f.captures.some(([from,to])=>{
  if(reply.from===to||p.board.get(from)?.color!==p.turn||p.board.get(from)?.role!==q.board.get(from)?.role)return false
  const uci=makeSquare(from)+makeSquare(to)
  if(only&&only!==uci)return false
  const exchange=captureFact(p,uci)
  return !!exchange&&exchange.gain-debit>=2
 })
}
export function candidate(p:Position,a:Analysis){
 const [first,,third]=a.pv.split(' ')
 return first===a.uci&&!!third&&geometry(p,first).some(f=>f.captures.some(([s,t])=>makeSquare(s)+makeSquare(t)===third))
}
export type Tactic={outcome:'taken'|'missed';tags:(Kind|'mate in two'|'back-rank mate'|'clearance'|'decoy'|'sacrificial combination'|'removal of defender'|'deflection')[];reason:string;line:string;replies:number;branches?:{reply:string;mate:string}[]}
export function verifyTactic(p:Position,actual:string,quick:Analysis,quickPlayed:Analysis,best:Analysis,played:Analysis):Tactic|undefined{
 if([quick,quickPlayed,best,played].some(a=>a.mate!==undefined)||quick.uci!==best.uci||played.uci!==actual)return
 const missed=actual!==best.uci
 if(missed&&(best.score-played.score<140||quick.score-quickPlayed.score<90))return
 const net=settled(p,best),actualNet=missed?settled(p,played):net
 if(!net||!actualNet||Math.min(...net)<2||(missed&&Math.max(...actualNet)>0))return
 const [first,second,third]=best.pv.split(' '),m=parseUci(first)
 if(first!==best.uci||!m||!('from'in m)||!p.isLegal(m))return
 const q=p.clone();q.play(m)
 const reply=parseUci(second),take=parseUci(third)
 if(!reply||!('from'in reply)||!q.isLegal(reply)||!take)return
 const replies=moves(q)
 const facts=geometry(p,first).filter(f=>{
  const [front,back]=f.targets
  if(moves(p).some(old=>old.to===take.to&&(captureFact(p,standardUci(p,old))?.gain??0)>=2))return false
  if(f.kind==='skewer'&&(reply.from!==front||take.to!==back))return false
  if(f.kind==='relative pin'&&!replies.some(r=>r.from===front&&gainAfter(q,r,{...f,captures:[[f.actor,back]]})))return false
  if(f.kind==='discovered check'&&q.ctx().checkers.size()!==1)return false
  return gainAfter(q,reply,f,third)&&replies.every(r=>gainAfter(q,r,f))
 })
 if(!facts.length)return
 const after=q.clone();after.play(reply)
 const tags=Array.from(new Set(facts.map(f=>f.kind)))
 const line=[makeSan(p,m),makeSan(q,reply),makeSan(after,take)].join(' ')
 const descriptions=facts.map(f=>{
  const actor=describe(q,f.actor),[front,back]=f.targets.map(t=>describe(q,t))
  switch(f.kind){
   case 'fork': return 'The '+actor+' forks the '+f.targets.map(t=>describe(q,t)).join(' and the ')+'.'
   case 'absolute pin': case 'relative pin': return 'The '+actor+' pins the '+front+' to the '+back+'.'
   case 'skewer': return 'The '+actor+' attacks the '+front+'. When it moves, the '+back+' is exposed.'
   case 'discovered attack': return 'Moving the '+describe(p,m.from)+' opens the '+actor+'’s attack on the '+front+'.'
   case 'discovered check': return 'Moving the '+describe(p,m.from)+' uncovers check from the '+actor+'.'
  }
 })
 return {outcome:missed?'missed':'taken',tags,line,replies:replies.length,reason:(missed?'An alternative was ':'You played ')+makeSan(p,m)+'. '+descriptions.join(' ')+' One verified line is '+line+'.'}
}
