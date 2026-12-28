'use strict'
const $=id=>document.getElementById(id),board=$('grid'),cells=[]
let n,route,links,start,elapsed,suggestion=-1,won
const fmt=sec=>Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
function clock(){
 if(start&&!won)elapsed=Math.floor((performance.now()-start)/1000)
 $('clock').textContent=fmt(elapsed)
}
function advise(){
 const seen=new Set(route)
 let budget=35000
 function search(i){
 if(--budget<0)return false
 if(seen.size===n*n)return true
 const degree=a=>links[a].filter(x=>!seen.has(x)).length
 const list=links[i].filter(x=>!seen.has(x)).sort((a,b)=>degree(a)-degree(b))
 for(const x of list){seen.add(x);if(search(x)){suggestion=x;return true}seen.delete(x)}
 return false
 }
 suggestion=-1
 if(!route.length)suggestion=0
 else if(!won)search(route.at(-1))
 render(suggestion<0?'Try undoing one or two moves.':'Try the gold square. It leaves a route to the finish.')
}
function render(note){
 const end=route.at(-1),next=end==null?[]:links[end].filter(x=>!route.includes(x))
 clock()
 if(route.length===n*n&&!won){
 won=true
 try{const k='tourBest'+n;if(!localStorage[k]||+localStorage[k]>elapsed)localStorage[k]=elapsed}catch{}
 }
 board.classList.toggle('won',won)
 $('score').textContent=route.length+' / '+n*n
 $('best').textContent='Best —'
 try{if(localStorage['tourBest'+n])$('best').textContent='Best '+fmt(+localStorage['tourBest'+n])}catch{}
 $('status').textContent=won?'★ Tour complete! Every square visited.':note||(!route.length?(n===5?'Start on a light square. A 5 × 5 tour must start on this colour.':'Pick a starting square.'):next.length?next.length+' legal moves left here.':'No moves left here. Tap Undo to try a different path.')
 cells.forEach((b,i)=>{
 const k=route.indexOf(i),dark=((i%n)+(i/n|0))%2
 b.className=[dark?'dark':'',!route.length&&n===5&&dark?'blocked':'',k>=0?'visited':'',i===end?'current':'',next.includes(i)&&$('moves').checked?'good':'',i===suggestion?'suggest':''].join(' ')
 b.innerHTML=i===end?'<img draggable="false" src="/games/up-to-the-castle/pieces/wN.svg" alt="">':k>=0?'<span>'+(k+1)+'</span>':''
 b.setAttribute('aria-label','abcdefgh'[i%n]+(n-(i/n|0))+(k>=0?' step '+(k+1):next.includes(i)?' available':''))
 })
 board.querySelector('svg')?.remove()
 if($('lines').checked&&route.length>1)board.insertAdjacentHTML('beforeend','<svg class="trail" aria-hidden="true" viewBox="0 0 '+n+' '+n+'"><polyline stroke="#68ffd7" opacity=".40" fill="none" stroke-width=".047" points="'+route.map(i=>(i%n+.5)+','+((i/n|0)+.5)).join(' ')+'"/></svg>')
 $('undo').disabled=!route.length||won;$('hint').disabled=won
}
function begin(size){
 n=size;route=[];won=false;start=elapsed=0;suggestion=-1;cells.length=0
 board.replaceChildren();board.style.setProperty('--n',n)
 const ids=Array.from({length:n*n},(_,i)=>i)
 links=ids.map(i=>ids.filter(j=>Math.abs(i%n-j%n)*Math.abs((i/n|0)-(j/n|0))===2))
 for(const i of ids){
 const b=document.createElement('button');cells.push(b);board.append(b)
 b.onclick=()=>{
 if(won)return
 if(!route.length&&n===5&&i%2)return render('Start on a light square to reach all 25 squares.')
 if(route.includes(i)||route.length&&!links[route.at(-1)].includes(i))return render('Choose an unvisited square one knight move away.')
 if(!route.length)start=performance.now()
 route.push(i);suggestion=-1;render()
 }
 }
 for(const b of $('sizes').children)b.setAttribute('aria-pressed',String(parseInt(b.textContent)===n))
 render()
}
for(const b of $('sizes').children)b.onclick=()=>{if(n!==parseInt(b.textContent))begin(parseInt(b.textContent))}
$('undo').onclick=()=>{route.pop();suggestion=-1;if(!route.length)start=elapsed=0;render()}
$('reset').onclick=()=>begin(n);$('hint').onclick=advise
$('moves').onchange=$('lines').onchange=()=>render()
begin(5);setInterval(clock,300)
