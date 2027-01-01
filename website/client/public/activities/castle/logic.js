'use strict'
const presets={Balanced:[300,120],Fun:[800,300],Training:[200,100]}
const baseRules={initial:300,reward:120,jump:20,extra:0,coin:0,cap:0,wrong:0,hintAt:2,hintReward:60}
let rules={...baseRules},soloRules={...baseRules},soloPack=null,playingPack=null,coach=false
function addEnergy(n){let old=energy;energy=Math.min(energy+n,rules.cap||Infinity);return energy-old}
function boardOf(pos){
 const a=Array(64).fill('.')
 for(let [sq,piece] of pos.board){let c=ChessKit.roleToChar(piece.role);a[sq]=piece.color==='white'?c.toUpperCase():c}
 return a.join('')
}
function chessAt(f){return ChessKit.Chess.fromSetup(ChessKit.fen.parseFen(f).unwrap()).unwrap()}
function uciAt(pos,m){
 let u=ChessKit.makeUci(m)
 if(pos.board.get(m.from)?.role==='king'&&Math.floor(m.to/8)===Math.floor(m.from/8)&&Math.abs(m.to-m.from)>1)u=u.slice(0,2)+(m.to>m.from?'g':'c')+u[1]
 return u
}
function legalList(pos){
 const list=[]
 for(let [from,dests] of pos.allDests())for(let to of dests){
 const promos=pos.board.get(from).role==='pawn'&&(to<8||to>=56)?['queen','rook','bishop','knight']:[undefined]
 for(let promotion of promos)list.push(uciAt(pos,{from,to,promotion}))
 }
 return list
}
function makeCard(q){
 const pos=chessAt(q.fen),moves={},choices=legalList(pos)
 for(const u of choices){const {from,to}=ChessKit.parseUci(u);(moves[from]??=[]).push(to)}
 const paths=q.answers.map(a=>a.split(' ')).filter(line=>choices.includes(line[0]))
 const answers=[...new Set(paths.map(a=>a[0]))],m=ChessKit.parseUci(answers[0])
 return {mode:'pgn',fen:q.fen,a:boardOf(pos),black:pos.turn==='black',moves,choices,answers,paths,ans:[m.from,m.to]}
}
function continuation(card,u){
 const p=chessAt(card.fen),move=ChessKit.parseUci(u)
 if(!move||!p.isLegal(move))return null
 p.play(move)
 if(p.isCheckmate())return {complete:true}
 const lines=card.paths.filter(a=>a[0]===u)
 if(!lines.length)return null
 const line=lines.reduce((best,a)=>best.length===1&&a.length>1?a:best)
 if(line.length===1)return {complete:true}
 const reply=line[1],taken=boardOf(p)
 p.play(ChessKit.parseUci(reply))
 const tails=lines.filter(a=>a[1]===reply&&a.length>2).map(a=>a.slice(2).join(' '))
 return {complete:!tails.length,reply,taken,after:boardOf(p),next:tails.length?makeCard({fen:ChessKit.fen.makeFen(p.toSetup()),answers:tails}):null}
}
