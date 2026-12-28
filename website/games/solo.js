'use strict'
const tour=location.pathname.includes('knight-tour'),get=id=>document.getElementById(id)
let path=[],hints=true
function attacks(a,b){
 const x=Math.abs(a%8-b%8),y=Math.abs((a>>3)-(b>>3))
 return tour?x*y===2:a!==b&&(!x||!y||x===y)
}
function redraw(){
 const last=path.at(-1),bad=path.filter(a=>path.some(b=>attacks(a,b)))
 const moves=Array.from({length:64},(_,i)=>i).filter(i=>!path.includes(i)&&(!path.length||attacks(last,i)))
 const done=tour?path.length===64:path.length===8&&!bad.length
 get('status').textContent=done?'★ Brilliant! Challenge complete.':tour?path.length+' / 64 visited · '+(!path.length?'Pick a starting square':moves.length?moves.length+' moves available':'No moves left. Try Undo.'):path.length+' / 8 placed · '+(bad.length?bad.length+' queens under attack':'All safe')
 for(const [i,b] of [...get('grid').children].entries()){
  const at=path.indexOf(i),placed=at>=0,show=tour?last===i:placed
  b.className=[(i+(i>>3))%2?'dark':'',tour&&placed?'visited':'',tour&&last===i?'current':'',!tour&&bad.includes(i)?'bad':'',hints&&tour&&path.length&&moves.includes(i)?'good':''].join(' ')
  b.innerHTML=show?'<img alt="" src="/games/up-to-the-castle/pieces/w'+(tour?'N':'Q')+'.svg">':placed?at+1:''
  b.setAttribute('aria-label','abcdefgh'[i%8]+(8-(i>>3))+(show?tour?' knight':' queen':placed?' visited':'')+(tour&&moves.includes(i)?' available':''))
 }
}
for(let i=0;i<64;i++){
 const b=document.createElement('button')
 b.onclick=()=>{
 if(!tour&&path.includes(i))path.splice(path.indexOf(i),1)
 else if(tour?(!path.length||attacks(path.at(-1),i))&&!path.includes(i):path.length<8)path.push(i)
 else{get('status').textContent=tour?'Move in an L to a new square.':'Tap a queen to remove it.';return}
 redraw()
 }
 get('grid').append(b)
}
get('undo').onclick=()=>{path.pop();redraw()}
get('reset').onclick=()=>{path=[];redraw()}
get('hint').hidden=!tour
get('hint').onclick=()=>{hints=!hints;get('hint').textContent=hints?'Hide moves':'Show moves';redraw()}
redraw()
