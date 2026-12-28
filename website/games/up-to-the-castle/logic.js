'use strict'
const presets={Balanced:[300,120],Fun:[800,300],Training:[200,100]}
const baseRules={initial:300,reward:120,jump:20,extra:0,coin:0,cap:0,wrong:0,hintAt:2,hintReward:60}
let rules={...baseRules},soloRules={...baseRules},soloPack=null,playingPack=null,coach=false
function installRules(where,source=baseRules){
 const labels={initial:'Start energy',reward:'Correct answer',jump:'First jump cost',extra:'Second jump cost',cap:'Limit · 0 unlimited',hintAt:'Hint after · 0 off',hintReward:'With hint'}
 const d=document.createElement('details')
 d.className='ruleCard'
 d.innerHTML='<summary>⚡ Energy &amp; hints</summary><div class="ruleGrid">'+Object.entries(labels).map(([k,label])=>'<label>'+label+'<input type="number" required min="'+(['reward','jump'].includes(k)?1:0)+'" max="'+(k==='hintAt'?10:10000)+'" inputmode="numeric" data-rule="'+k+'" value="'+source[k]+'"></label>').join('')+'</div><p>Cap 0 lets players bank energy. Rewards after hints cannot exceed the correct reward.</p>'
 const presetsBar=document.createElement('div')
 presetsBar.className='setTools'
 for(const [label,[initial,reward]] of Object.entries(presets)){
  const b=document.createElement('button');b.type='button';b.textContent=label
  b.onclick=()=>{const vals={...baseRules,initial,reward,hintReward:reward/2};for(const field of d.querySelectorAll('input'))field.value=vals[field.dataset.rule];describe()}
  presetsBar.append(b)
 }
 d.querySelector('summary').after(presetsBar)
 function describe(){const r=read();d.querySelector('summary').textContent='⚡ '+r.initial+' start · +'+r.reward+' correct · '+(r.hintAt?'Hint after '+r.hintAt:'Hints off')}
 function read(){return Object.fromEntries([...d.querySelectorAll('input')].map(f=>[f.dataset.rule,+f.value]))}
 d.oninput=describe;describe();where.before(d)
 return ()=>{const r=read();r.wrong=0;r.coin=0
 if([...d.querySelectorAll('input')].some(f=>!f.checkValidity())||r.wrong>r.reward||r.hintReward>r.reward||(r.cap&&r.cap<Math.max(r.initial,r.jump+r.extra))){d.open=true;throw Error('Check energy values, rewards and limit.')}
 return r}
}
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
function solutionPaths(root,pos){
 let out=[],nodes=0
 function visit(node,p,path){
  if(++nodes>512||path.length>60)throw Error('Solution too long')
  if(!node.children.length){if(path.length)out.push(path.join(' '));return}
  for(const child of node.children){
   const move=ChessKit.san.parseSan(p,child.data.san)
   if(!move)throw Error('Invalid continuation')
   const next=p.clone();next.play(move)
   visit(child,next,[...path,uciAt(p,move)])
  }
 }
 visit(root,pos,[])
 return [...new Set(out)]
}
function variationSAN(pos,path){
 const p=pos.clone()
 return path.split(' ').map((u,i)=>{
 const m=ChessKit.parseUci(u),label=(p.turn==='white'?p.fullmoves+'. ':!i?p.fullmoves+'... ':'')+ChessKit.san.makeSan(p,m)
 p.play(m);return label
 }).join(' ')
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
function importGames(text,whole=false){
 const {pgn,fen,san}=ChessKit,items=[],seen=new Map()
 let invalid=0,duplicates=0,full=0
 for(const game of pgn.parsePgn(text.replace(/^\uFEFF/,''))){
  try{
   if(!game.moves.children.length&&!game.headers.has('FEN')){invalid++;continue}
   let pos=pgn.startingPosition(game.headers).unwrap(),node=game.moves
   if(!game.headers.has('FEN')&&node.children[0]?.children[0]?.children[0]?.children[0]?.children[0]?.children[0]?.children[0]&&!whole){full++;continue}
   do{
    if(pos.isEnd()){invalid++;break}
    const f=fen.makeFen(pos.toSetup()),key=f.split(' ').slice(0,4).join(' ')
    const main=node.children[0],moves=node.children.map(c=>san.parseSan(pos,c.data.san))
    if(main&&!moves[0]){invalid++;break}
    const suggested=whole?[...new Set(moves.filter(Boolean).map(m=>uciAt(pos,m)))]:solutionPaths(node,pos)
    if(seen.has(key)){duplicates++;const prev=seen.get(key);prev.suggested=[...new Set(prev.suggested.concat(suggested))]}
    else{
     const q={fen:f,answers:!whole&&suggested.length?[suggested[0]]:[],suggested}
     seen.set(key,q);items.push(q)
    }
    if(!whole||!main)break
    pos.play(moves[0]);node=main
   }while(node.children.length&&items.length<2000)
  }catch{invalid++}
  if(items.length>=2000)break
 }
 return {items,invalid,duplicates,full}
}
function describeUci(pos,u){return ChessKit.san.makeSan(pos,ChessKit.parseUci(u))}
function allMates(pos){return legalList(pos).filter(u=>{let next=pos.clone();next.play(ChessKit.parseUci(u));return next.isCheckmate()})}
function analysePosition(fen,depth=12){
 return new Promise((resolve,reject)=>{
 const worker=new Worker('stockfish-19-lite-single.js'),lines=new Map()
 const timeout=setTimeout(()=>done(null),45000)
 function done(out){clearTimeout(timeout);worker.terminate();if(out?.length)resolve(out);else reject(Error('Analysis unavailable. Retry or choose moves manually.'))}
 worker.onerror=()=>done(null)
 worker.onmessage=e=>{
 const line=String(e.data)
 if(line==='uciok'){worker.postMessage('setoption name MultiPV value 4');worker.postMessage('isready')}
 if(line==='readyok'){worker.postMessage('position fen '+fen);worker.postMessage('go depth '+depth)}
 const m=line.match(/multipv (\d+) score (cp|mate) (-?\d+).*? pv ([a-h][1-8][a-h][1-8][qrbn]?)/)
 if(m)lines.set(+m[1],{uci:m[4],score:m[2]==='mate'?'M'+m[3]:(+m[3]/100).toFixed(2)})
 if(line.startsWith('bestmove'))done([...lines.values()])
 }
 worker.postMessage('uci')
 })
}
