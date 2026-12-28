import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {Chess} from 'chessops/chess'
import {makeFen,parseFen} from 'chessops/fen'
import {parseUci} from 'chessops/util'
import {knightAttacks} from 'chessops/attacks'
import {makeSan} from 'chessops/san'
import {parsePgn,makePgn} from 'chessops/pgn'
const rows=JSON.parse(fs.readFileSync(process.argv[2])).sort((a,b)=>a.rating-b.rating)
const seen=new Set(),used=new Set(),pack=[],ends=[]
const render=(h,m,n='')=>makePgn(parsePgn(Object.entries(h).map(([k,v])=>'['+k+' "'+v+'"]').join('\n')+'\n\n'+(n?'{'+n+'} ':'')+m.join(' ')+' *')[0])
function pick(label,tags,num,out,mate){
 const choices=rows.filter(r=>r.pop>=80&&r.plays>=100&&(!tags.length||tags.some(t=>r.tags.includes(t))))
 for(let i=0;i<num;i++){
 let added=false
 for(let j=0;j<choices.length;j++){
  const r=choices[(Math.floor((i+.5)*choices.length/num)+j)%choices.length]
  if(used.has(r.id))continue
  const p=Chess.fromSetup(parseFen(r.fen).unwrap()).unwrap(),moves=r.line.split(' ').map(parseUci),setup=moves.shift()
  if(!p.isLegal(setup))throw Error(r.id)
  p.play(setup)
  const fen=makeFen(p.toSetup()),key=fen.split(' ').slice(0,4).join(' '),solver=p.turn,line=[]
  if(seen.has(key))continue
  let fork=false
  for(const m of moves){
   if(!p.isLegal(m))throw Error(r.id)
   const knight=p.turn===solver&&p.board.getRole(m.from)==='knight'
   line.push(makeSan(p,m));p.play(m)
   if(knight&&knightAttacks(m.to).intersect(p.board[p.turn]).diff(p.board.pawn).size()>=2)fork=true
  }
  if(label==='Knight forks'&&!fork||mate&&(!p.isCheckmate()||moves.length!==2*mate-1))continue
  seen.add(key);used.add(r.id);const h={Event:out===pack?'Tactical exercise '+(out.length+1):label+' · '+(out.length+1),White:'?',Black:'?',Result:'*',FEN:fen,SetUp:'1',Theme:label,Level:r.rating<1400?'Beginner':r.rating<1950?'Intermediate':'Advanced',PuzzleRating:r.rating,Site:'https://lichess.org/training/'+r.id,License:'CC0 1.0'}
  out.push(render(h,line));added=true;break
 }
 if(!added)throw Error(label)
 }
}
for(const [label,tags,n,m] of [['Mate in one',['mateIn1'],20,1],['Mate in two',['mateIn2'],20,2],['Mate in three',['mateIn3'],20,3],['Knight forks',['fork'],20],['Pins and skewers',['pin','skewer'],20],['Discovered attacks',['discoveredAttack'],20],['Deflection and decoy',['deflection','attraction'],20],['Defensive tactics',['defensiveMove'],20],['Mixed tactics',[],40]])pick(label,tags,n,pack,m)
for(const [l,t,n] of [['Pawn endings','pawnEndgame',5],['Rook endings','rookEndgame',6],['Bishop endings','bishopEndgame',4],['Knight endings','knightEndgame',4],['Queen endings','queenEndgame',3]])pick(l,[t],n,ends)
const drills=[
 ['Queen and king','k7/2Q5/1K6/8/8/8/8/8 w - - 0 1','Which escape squares does your king cover?'],
 ['Rook and king','k7/8/1K6/8/8/8/8/7R w - - 0 1','Use your king to guard the escape squares before giving check.'],
 ['Two bishops','k1B5/2K5/8/2B5/8/8/8/8 w - - 0 1','Trace the diagonals of both bishops.'],
 ['Opposition','8/4k3/8/4K3/4P3/8/8/8 b - - 0 1','Which route opens when the defending king steps aside?'],
 ['Outside passer','8/6p1/5k2/P7/8/6K1/8/8 w - - 0 1','Count the moves Black needs to stop the a-pawn.'],
 ['Pawn breakthrough','8/ppp5/8/PPP5/8/7k/8/7K w - - 0 1','Look for a pawn that can escape even if its neighbours are captured.'],
 ['Lucena position','3K4/3P2k1/8/8/8/8/r7/5R2 w - - 0 1','The king must leave the promotion square. Where can the white rook shelter it?'],
 ['Philidor defence','8/4k3/r7/4K3/4P3/8/8/7R b - - 0 1','Black’s rook cuts off the sixth rank. Investigate when checks from behind become useful.']]
const engine=spawn(process.execPath,['node_modules/stockfish/bin/stockfish-19-lite-single.js']),reader=createInterface({input:engine.stdout})[Symbol.asyncIterator](),send=s=>engine.stdin.write(s+'\n')
async function wait(rx){for(;;){const l=await reader.next();if(l.done)throw Error('Engine ended');if(rx.test(l.value))return l.value}}
const original=[]
try{send('uci');await wait(/^uciok/);for(const [i,[event,fen,note]] of drills.entries()){
 send('ucinewgame');send('isready');await wait(/^readyok/);send('position fen '+fen);send('go nodes 250000')
 let pv;for(;;){const l=await wait(/^(info depth|bestmove)/);if(l.startsWith('bestmove'))break;if(l.includes(' pv '))pv=l}
 const p=Chess.fromSetup(parseFen(fen).unwrap()).unwrap(),line=[]
 for(const u of pv.split(' pv ')[1].trim().split(/\s+/).slice(0,16)){const m=parseUci(u);if(!p.isLegal(m))throw Error(event);line.push(makeSan(p,m));p.play(m)}
 if(i<3&&!p.isCheckmate())throw Error(event)
 original.push(render({Event:event,FEN:fen,SetUp:'1',Result:'*',Theme:event,Level:i<3?'Beginner':i<6?'Intermediate':'Advanced',License:'CC BY-SA 4.0',Attribution:'Deep Dive Chess'},line,note))
}}finally{engine.kill()}
for(const [name,games] of [['tactics',pack],['endings',[...original,...ends]]])fs.writeFileSync('public/starter/'+name+'.pgn',games.join('\n\n')+'\n')
