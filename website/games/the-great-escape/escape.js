'use strict'
const $=id=>document.getElementById(id)
const names={K:'King',Q:'Queen',R:'Rook',B:'Bishop',N:'Knight',P:'Pawn'}
const lessons={K:'One square in any direction.',Q:'Slide straight or diagonally.',R:'Slide along rows or columns.',B:'Slide diagonally and stay on your colour.',N:'Jump in an L, even over walls.',P:'Move one step upwards, or two from your starting row.'}
const pieces='KRN BQP NRBKQP'.replaceAll(' ','')
const ids=Array.from({length:64},(_,i)=>i),xy=i=>[i%8,i>>3]
let level,position,historyList,escapeBoard,won,advice,until=0,cleared=0,done=false
function targets(piece,at,blocks,enemy=false){
 const [x,y]=xy(at),out=[]
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
 if(!dx&&!dy)continue
 if(piece==='N'||piece==='P')continue
 if(piece==='R'&&dx&&dy||piece==='B'&&(!dx||!dy))continue
 for(let k=1;k<8;k++){
 const a=x+dx*k,b=y+dy*k,j=b*8+a
 if(a<0||a>=8||b<0||b>=8||blocks.has(j))break
 out.push(j);if(piece==='K')break
 }
 }
 if(piece==='N')return ids.filter(i=>!blocks.has(i)&&Math.abs(i%8-x)*Math.abs((i>>3)-y)===2)
 if(piece==='P'){
 if(enemy)return ids.filter(i=>Math.abs(i%8-x)===1&&(i>>3)===y+1&&!blocks.has(i))
 if(y>0&&!blocks.has(at-8)){out.push(at-8);if(y===6&&!blocks.has(at-16))out.push(at-16)}
 }
 return out
}
function solve(b,start){
 const q=[[start,[]]],seen=new Set()
 for(let k=0;k<q.length;k++){
 const [s,path]=q[k],key=s.at+':'+s.mask
 if(seen.has(key))continue
 seen.add(key)
 if(s.at===b.goal&&s.mask===3)return path
 for(const at of b.moves[s.at])q.push([{at,mask:s.mask|b.bits[at]},path.concat(at)])
 }
 return null
}
function makeRoom(index){
 let seed=187+index*173
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 const hero=pieces[index]
 for(let trial=0;trial<4000;trial++){
 const pawn=hero==='P',x=rand(8),first=48+x,goal=pawn?x:rand(8)
 if(hero==='B'&&((first%8+6+goal)%2))continue
 const reserve=new Set(pawn?ids.filter(i=>i%8===x):[first,goal])
 const blocks=new Set(),guards=new Map()
 const pool=ids.filter(i=>!reserve.has(i))
 const pick=()=>pool.splice(rand(pool.length),1)[0]
 for(let j=0;j<7+index%4;j++)blocks.add(pick())
 for(let j=0;j<2+(index>>2);j++){
 const g=pick();guards.set(g,'RBNPKQ'[(j+index)%6]);blocks.add(g)
 }
 const danger=new Set([...guards].flatMap(([g,type])=>targets(type,g,blocks,true)))
 const safe=i=>!danger.has(i)&&!blocks.has(i)
 if([...reserve].some(i=>!safe(i)))continue
 const pool2=ids.filter(i=>safe(i)&&i!==first&&i!==goal&&(!pawn||i%8===x&&i<first))
 if(pool2.length<2)continue
 const gems=[pool2.splice(rand(pool2.length),1)[0],pool2[rand(pool2.length)]]
 const bits=ids.map(i=>i===gems[0]?1:i===gems[1]?2:0)
 const moves=ids.map(i=>targets(hero,i,blocks).filter(safe))
 const board={hero,first,goal,bits,blocks,guards,danger,moves}
 const solution=solve(board,{at:first,mask:0})
 if(solution&&solution.length>=(index<6?4:5)&&solution.length<=18){board.par=solution.length;return board}
 }
 throw Error('No route found')
}
const levels=Array.from(pieces,(_,i)=>makeRoom(i)),grid=$('grid')
function refresh(message){
 const b=escapeBoard,s=position
 $('mission').textContent=names[b.hero]+' · '+lessons[b.hero]+' Land on both stars, then the gate. Guards cannot be captured.'
 $('steps').textContent=historyList.length+' moves · par '+b.par
 $('stars').textContent=(s.mask&1?'★':'☆')+(s.mask&2?'★':'☆')
 $('stage').textContent=until?'⏱ '+Math.max(0,Math.ceil((until-Date.now())/1000))+'s':'Room '+(level+1)+' / 12'
 $('status').textContent=message||(won?'You escaped!':b.moves[s.at].length?($('sight').checked?'Avoid the striped squares. Dots show safe moves.':'Find a safe square without the guide.'):'Trapped! Undo your last move.')
 $('rooms').value=level;$('rooms').disabled=!!until
 $('next').hidden=!won||!!until;$('next').textContent=level===11?'Play again':'Next room →'
 $('undo').disabled=won||done||!historyList.length;$('hint').disabled=won||done||!!until
 grid.classList.toggle('won',won)
 for(const i of ids){
 const cell=grid.children[i],guard=b.guards.get(i),piece=s.at===i?'w'+b.hero:guard?'b'+guard:''
 const danger=b.danger.has(i)&&$('sight').checked,star=b.bits[i]&&!(s.mask&b.bits[i])
 cell.className=[(i%8+(i>>3))%2?'dark':'',guard?'guard':b.blocks.has(i)?'wall':danger?'risk':'',star?'gem':'',i===b.goal?'exit':'',i===s.at?'hero':'',$('sight').checked&&b.moves[s.at].includes(i)&&!won?'option':'',advice===i?'suggest':''].join(' ')
 cell.innerHTML=piece?'<img alt="" draggable="false" src="/games/up-to-the-castle/pieces/'+piece+'.svg">':star?'★':i===b.goal?'⇧':''
 cell.setAttribute('aria-label','abcdefgh'[i%8]+(8-(i>>3))+' '+(piece?names[piece[1]]:star?'star':i===b.goal?'exit':b.blocks.has(i)?'wall':danger?'under attack':''))
 }
}
function openRoom(i){
 level=i;escapeBoard=levels[i];position={at:escapeBoard.first,mask:0};historyList=[];won=false;done=false;advice=-1;refresh()
}
function move(i){
 if(won||done||until&&Date.now()>=until)return
 const b=escapeBoard
 if(b.blocks.has(i))return refresh('Blocked. Find another landing square.')
 if(!b.moves[position.at].includes(i)){
 const attacker=[...b.guards].find(([at,p])=>targets(p,at,b.blocks,true).includes(i))
 return refresh(attacker?'The '+names[attacker[1]].toLowerCase()+' on '+'abcdefgh'[attacker[0]%8]+(8-(attacker[0]>>3))+' attacks that square.':lessons[b.hero])
 }
 historyList.push(position);position={at:i,mask:position.mask|b.bits[i]};advice=-1
 won=i===b.goal&&position.mask===3
 if(won&&until){cleared++;openRoom((level+1)%12);return}
 if(won){try{const k='escapeRoom'+level;localStorage[k]=Math.min(+localStorage[k]||999,historyList.length);$('rooms').options[level].textContent=(level+1)+' · '+names[b.hero]+' ✓ '+localStorage[k]}catch{}}
 refresh(won?'★ Escaped in '+historyList.length+' moves!':i===b.goal?'Find both stars before escaping.':null)
}
for(const i of ids){const btn=document.createElement('button');btn.onclick=()=>move(i);grid.append(btn)}
levels.forEach((b,i)=>{let best;try{best=localStorage['escapeRoom'+i]}catch{}$('rooms').add(new Option((i+1)+' · '+names[b.hero]+(best?' ✓ '+best:''),i))})
$('rooms').onchange=e=>openRoom(+e.target.value)
$('sight').onchange=()=>refresh()
$('undo').onclick=()=>{position=historyList.pop();advice=-1;refresh()}
$('hint').onclick=()=>{const path=solve(escapeBoard,position);advice=path?.[0];refresh(path?'Gold marks one move on the shortest route.':'Undo to find a way back.')}
$('reset').onclick=()=>openRoom(level)
$('next').onclick=()=>openRoom((level+1)%12)
function record(){try{$('record').textContent='Best · '+(localStorage.escapeRecord||0)+' rooms'}catch{}}
$('survive').onclick=()=>{until=until?0:Date.now()+60000;cleared=0;$('survive').textContent=until?'End run':'60s survival';openRoom(0)}
setInterval(()=>{if(until){if(Date.now()>=until){until=0;done=true;try{localStorage.escapeRecord=Math.max(cleared,+localStorage.escapeRecord||0)}catch{}record();$('survive').textContent='60s survival';refresh('Time! '+cleared+' rooms cleared. Tap Retry to practice.')}else $('stage').textContent='⏱ '+Math.ceil((until-Date.now())/1000)+'s'}},250)
openRoom(0);record()
if('serviceWorker' in navigator)navigator.serviceWorker.register('/games/the-great-escape/sw.js').catch(()=>{})
