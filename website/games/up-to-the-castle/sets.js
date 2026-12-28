'use strict'
let sets=[]
const setsKey='knightAscentSets1'
const validTitle=t=>typeof t==='string'&&/^[a-z0-9][a-z0-9 _-]{0,27}$/i.test(t)
try{
 sets=JSON.parse(localStorage.getItem(setsKey)||'[]').filter(s=>s&&validTitle(s.title)&&Array.isArray(s.ids)&&s.ids.length&&s.ids.every(i=>Number.isInteger(i)&&i>=0&&i<160))
}catch{}
function installSets(form){
 const select=$('raceMode'),tools=document.createElement('div')
 tools.className='setTools'
 tools.innerHTML='<button type="button" id="buildSet">+ New puzzle set</button><button type="button" id="editSet">Edit set</button>'
 form.querySelector('.pair').after(tools)
 function refresh(index){
  const extra=[...select.options].filter(o=>isNaN(+o.value));extra.forEach(o=>o.remove());select.length=3
  sets.forEach((s,i)=>select.add(new Option(s.title+' · '+s.ids.length,3+i)))
  extra.forEach(o=>select.add(o));select.value=index;select.dispatchEvent(new Event("change"))
  $('editSet').hidden=!(+select.value>=3)
 }
 select.onchange=()=>$('editSet').hidden=!(+select.value>=3)
 refresh(select.value)
 async function open(index){
  try{await loading}catch{$('err').textContent='Reload the page to get puzzles.';return}
  if(!form.isConnected)return
  const heading=box.querySelector('h2'),intro=box.querySelector('p')
  heading.textContent=index<0?'New puzzle set':'Edit puzzle set'
  intro.hidden=form.hidden=true
  const panel=document.createElement('div')
  panel.className='builder'
  box.append(panel)
  panel.innerHTML=`
   <input aria-label="Set name" id="setTitle" placeholder="Set name, e.g. Rook mates" maxlength="28">
   <div class="pair"><select aria-label="Theme" id="theme"><option value="">All themes</option><option value="capture">Safe captures</option><option value="mate">Mate in one</option></select>
   <select aria-label="Solving piece" id="piece"><option value="">All pieces</option><option value="R">Rook</option><option value="Q">Queen</option><option value="N">Knight</option><option value="B">Bishop</option><option value="P">Pawn</option></select></div>
   <div class="setTools"><button id="addAll"></button><button id="review">Review picks</button><button id="clearSet">Clear</button></div>
   <div id="sample"><div id="example"></div><div><small id="cursor"></small><div id="goal"></div><small>White to move</small>
   <div><button aria-label="Previous puzzle" id="prev">‹</button><button aria-label="Next puzzle" id="next">›</button></div>
   <button id="reveal">Answer</button><br><button id="pick"></button></div></div>
   <p id="setInfo" role="status"></p>
   <div><button id="cancelSet">Back</button><button class="gold" id="saveSet"></button></div>
   <small>Saved in this browser. Puzzles repeat after a full round.</small>
   <div><button id="deleteSet">Delete set</button></div>`
  box.scrollTop=0
  const old=sets[index],picked=new Set(old?.ids||[])
  $('setTitle').value=old?.title||''
  let list=[],at=0,review=false
  function filter(){
   list=bank.map((q,i)=>i).filter(i=>{
    const q=bank[i]
    return review?picked.has(i):(!$('theme').value||q.mode===$('theme').value)&&(!$('piece').value||q.a[q.ans[0]]===$('piece').value)
   })
   at=0;draw()
  }
  function draw(){
   let id=list[at],q=bank[id]
   $('review').textContent=review?'Browse all':'Review picks'
   $('piece').disabled=$('theme').disabled=review
   $('addAll').disabled=!list.length||review
   $('addAll').textContent='Add all ('+list.length+')'
   $('sample').hidden=!q
   $('saveSet').textContent='Save set · '+picked.size
   $('saveSet').disabled=!picked.size
   $('setInfo').textContent=q?'':review?'No puzzles selected.':'No matches. Try a different piece.'
   if(!q)return
   $('cursor').textContent=(at+1)+' of '+list.length
   $('goal').textContent=q.mode==='mate'?'Mate in one':'Win the queen'
   $('pick').textContent=picked.has(id)?'✓ Remove':'+ Add'
   $('pick').className=picked.has(id)?'chosen':'gold'
   $('example').replaceChildren()
   for(let n=0;n<64;n++){
    const i=n^56,v=q.a[i],tile=document.createElement('span')
    tile.className=(n+(n>>3))%2?'shade':''
    if(v!=='.'){
     const img=new Image()
     img.src='pieces/'+(v===v.toUpperCase()?'w':'b')+v.toLowerCase()+'.svg'
     img.alt=file(i)+' '+v
     tile.append(img)
    }
    $('example').append(tile)
   }
   $('reveal').textContent='Answer'
   $('reveal').onclick=()=>{
    $('reveal').textContent=q.ans.map(file).join(' → ')
    q.ans.forEach(i=>$('example').children[i^56].classList.add('mark'))
   }
  }
  $('theme').onchange=$('piece').onchange=filter
  $('next').onclick=()=>{at=(at+1)%list.length;draw()}
  $('prev').onclick=()=>{at=(at+list.length-1)%list.length;draw()}
  $('review').onclick=()=>{review=!review;filter()}
  $('addAll').onclick=()=>{list.forEach(i=>picked.add(i));draw()}
  $('clearSet').onclick=()=>{picked.clear();review=false;filter()}
  $('pick').onclick=()=>{
   let id=list[at]
   if(picked.has(id)){picked.delete(id);if(review){list.splice(at,1);at=Math.max(0,Math.min(at,list.length-1))}}
   else{picked.add(id);at=(at+1)%list.length}
   draw()
  }
  function close(){
   panel.remove();heading.textContent='Host a race';intro.hidden=form.hidden=false;box.scrollTop=0
  }
  function commit(next,value){
   try{localStorage.setItem(setsKey,JSON.stringify(next))}catch{$('setInfo').textContent='Storage unavailable. Enable browser storage and retry.';return}
   sets=next;close();refresh(value)
  }
  $('cancelSet').onclick=close
  $('deleteSet').hidden=!old
  $('deleteSet').onclick=()=>{
   if($('deleteSet').textContent==='Delete set'){$('deleteSet').textContent='Confirm deletion';return}
   commit(sets.filter((_,i)=>i!==index),0)
  }
  $('saveSet').onclick=()=>{
   const title=$('setTitle').value.trim()
   if(!validTitle(title)){$('setInfo').textContent='Start with a letter or number. Use letters, numbers, spaces, - or _.';return}
   if(sets.some((s,i)=>i!==index&&s.title.toLowerCase()===title.toLowerCase())){$('setInfo').textContent='Choose another name for this set.';return}
   const next=sets.slice(),i=old?index:next.length
   next[i]={title,ids:[...picked]}
   commit(next,3+i)
  }
  filter()
 }
 $('buildSet').onclick=()=>open(-1)
 $('editSet').onclick=()=>open(+select.value-3)
}
