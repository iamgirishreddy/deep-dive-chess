'use strict'
let catalog=[]
let catalogReady
function loadCatalog(){return catalogReady??=fetch('lichess.json').then(r=>r.json()).then(rows=>{
 catalog=rows.map(([id,fen,path,rating,theme])=>({id,fen,path,rating,tags:theme.split(' '),side:fen.split(' ')[1],count:(path.split(' ').length+1)/2}))
}).catch(()=>{catalogReady=null})}
const topics={mateIn1:'Mate in 1',mateIn2:'Mate in 2',mateIn3:'Mate in 3',fork:'Fork',pin:'Pin',skewer:'Skewer',hangingPiece:'Hanging piece',trappedPiece:'Trapped piece',backRankMate:'Back rank mate',smotheredMate:'Smothered mate',arabianMate:'Arabian mate',anastasiaMate:'Anastasia’s mate',hookMate:'Hook mate',doubleCheck:'Double check',discoveredAttack:'Discovered attack',attraction:'Attraction',deflection:'Deflection',sacrifice:'Sacrifice',capturingDefender:'Remove defender',quietMove:'Quiet move',promotion:'Promotion',defensiveMove:'Defence',endgame:'Endgame',pawnEndgame:'Pawn ending',rookEndgame:'Rook ending',middlegame:'Middlegame',opening:'Opening'}
function matches(q,s){
 return q.rating>=s.low&&q.rating<=s.high&&q.count>=s.few&&q.count<=s.many&&(!s.side||q.side===s.side)&&(s.tags.length===Object.keys(topics).length||s.tags.some(t=>q.tags.includes(t)))
}
function collect(s){
 const found=catalog.filter(q=>matches(q,s))
 if(!found.length)throw Error('No matching puzzles. Widen your filters.')
 if(s.shuffle)for(let i=found.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[found[i],found[j]]=[found[j],found[i]]}
 return found.slice(0,s.number).map(({id,fen,path,rating})=>({id,fen,rating,answers:[path]}))
}
function selectionUI(form,useLibrary){
 const source=$('raceMode')
 source.add(new Option('Lichess · 10,000','lc'),0)
 if(!useLibrary)source.value='lc'
 const panel=document.createElement('div');panel.className='finder'
 panel.innerHTML=`<div class="pair"><label>Adventure<select id="terrain"><option>Easy</option><option selected>Normal</option><option>Hard</option><option>Extreme</option></select></label><label>Saved setup<select id="saved"><option value="">Choose preset</option></select></label></div>
 <div id="filters">
 <div class="pair"><label>Rating from<input type="number" id="low" min="0" max="4000" value="400"></label><label>Rating to<input type="number" id="highRating" min="0" max="4000" value="1300"></label></div>
 <div class="pair"><label>My moves · min<input type="number" id="few" min="1" max="5" value="1"></label><label>My moves · max<input type="number" id="many" min="1" max="5" value="3"></label></div>
 <div class="pair"><label>Play as<select id="side"><option value="">Both</option><option value="w">White</option><option value="b">Black</option></select></label><label>Positions<input type="number" id="quantity" min="1" max="500" value="50"></label></div>
 <details class="ruleCard"><summary id="tally">Loading puzzles…</summary><p>Pick any number of themes. Matching one is enough.</p><input type="search" id="searchTags" placeholder="Find a theme" aria-label="Find a theme"><div class="tagActions">${['Select all','Clear all','Invert','Checkmates','Tactics','Endgames'].map((t,i)=>'<button type="button" data-tags="'+i+'">'+t+'</button>').join('')}</div><div class="tagGrid">${Object.entries(topics).map(([id,label])=>'<label><input type="checkbox" checked value="'+id+'">'+label+'</label>').join('')}</div></details>
 </div><div class="tickRow"><label><input type="checkbox" id="mix" checked> Shuffle</label><label><input type="checkbox" id="once" checked> No repeats</label></div>
 <label class="jumpOption"><input type="checkbox" checked id="skipPad"> Allow landing two platforms ahead</label><details class="ruleCard"><summary>Castle Guardian · final battle</summary>
 <label><input type="checkbox" checked id="boss"> Battle the dragon at 95%</label>
 <p>Each completed puzzle takes one heart. The reserve keeps final positions out of the climb. After all reserved positions are used, review begins.</p>
 <label><input id="reserve" type="checkbox" checked> Reserve fresh dragon positions</label>
 <label><input id="progressive" type="checkbox" checked> Increase Lichess difficulty</label>
 <label><input id="common" type="checkbox" checked> Same dragon order for everyone</label>
 <label><input id="bossHint" type="checkbox"> Allow delayed hints in battle</label>
 <div class="pair"><label>Hearts<select id="hearts"><option value="0">By difficulty</option>${[1,2,3,4,5,6,7,8,9,10].map(n=>'<option>'+n+'</option>').join('')}</select></label>
 <label>Seconds per puzzle<select id="seconds"><option value="-1">By difficulty</option><option value="0">No limit</option>${[15,20,25,30,45,60,90,120].map(n=>'<option>'+n+'</option>').join('')}</select></label></div>
 <p>Easy 3 ♥ / 45s · Normal 4 ♥ / 35s · Hard 5 ♥ / 25s · Extreme 7 ♥ / 20s. The race clock always runs.</p>
 <label><input type="checkbox" id="regen" checked> Heal 1 heart after 3 consecutive wrong moves</label>
 <label><input type="checkbox" id="streaks" checked> Show streak effects</label></details>
 <p id="endNote">When the deck ends, keep climbing with your remaining energy.</p>
 <details class="ruleCard"><summary>Save or remove preset</summary><input id="presetName" maxlength="35" placeholder="e.g. Monday forks" aria-label="Preset name"><button type="button" id="storeSet">Save setup</button><button type="button" id="forgetSet">Remove</button><p id="savedMsg"></p></details>`
 form.querySelector('.pair').after(panel)
 const switches=['boss','regen','streaks','reserve','progressive','common','bossHint','skipPad'];const fields=['hearts','seconds','low','highRating','few','many','quantity','terrain','side','raceTime','raceMode','hostRole']
 const tags=()=>[...panel.querySelectorAll('.tagGrid input:checked')].map(x=>x.value)
 const snapshot=()=>({...Object.fromEntries(switches.map(id=>[id,$(id).checked])),low:+$('low').value,high:+$('highRating').value,few:+$('few').value,many:+$('many').value,number:+$('quantity').value,side:$('side').value,tags:tags(),shuffle:$('mix').checked,unique:$('once').checked,terrain:$('terrain').selectedIndex})
 function refresh(){
 if(!panel.isConnected)return
 $('filters').hidden=source.value!=='lc';$('endNote').hidden=!$('once').checked
 $('editSet').hidden=!(+source.value>=3)
 const s=snapshot(),n=catalog.filter(q=>matches(q,s)).length
 $('tally').textContent=(s.tags.length===Object.keys(topics).length?'All themes':s.tags.length+' themes')+' · '+n.toLocaleString()+' matches · '+Math.min(n,s.number)+' selected'
 }
 panel.addEventListener('input',refresh);source.addEventListener('change',refresh)
 const choices=[...panel.querySelectorAll('.tagGrid input')]
 $('searchTags').oninput=e=>choices.forEach(x=>x.parentElement.hidden=!x.parentElement.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase()))
 panel.querySelectorAll('[data-tags]').forEach(b=>b.onclick=()=>{
  const n=+b.dataset.tags
  for(const x of choices){
   const group=/mate/i.test(x.value)?3:/endgame/i.test(x.value)?5:/opening|middlegame/.test(x.value)?6:4
   x.checked=n===0||n===2&&!x.checked||n>=3&&n===group
  }
  refresh()
 })
 let saved=[]
 try{saved=JSON.parse(localStorage.kaPresets||'[]')}catch{}
 const menu=()=>{let el=$('saved');el.length=1;saved.forEach((s,i)=>el.add(new Option(s.name,String(i))))}
 menu()
 $('saved').onchange=e=>{
 const p=saved[e.target.value];if(!p)return
 for(let id of switches)$(id).checked=p[id]??(id!=='bossHint');for(let id of fields)if(p.fields[id]!=null)$(id).value=p.fields[id]
 if(!source.value||source.selectedOptions[0]?.text!==p.label){source.value='lc';$('err').textContent='Original set unavailable. Please reselect your puzzles.'}
 $('presetName').value=p.name;$('mix').checked=p.shuffle;$('once').checked=p.unique
 panel.querySelectorAll('.tagGrid input').forEach(x=>x.checked=(!p.tags.length||p.tags.includes(x.value)))
 form.querySelectorAll('[data-rule]').forEach(x=>{x.value=p.rules[x.dataset.rule];x.dispatchEvent(new Event('input',{bubbles:true}))})
 refresh()
 }
 function store(remove){
 const name=$('presetName').value.trim()
 if(!name){$('savedMsg').textContent='Enter a preset name.';return}
 const next=saved.filter(p=>p.name!==name)
 if(!remove)next.push({name,...snapshot(),label:source.selectedOptions[0].text,fields:Object.fromEntries(fields.map(k=>[k,$(k).value])),rules:Object.fromEntries([...form.querySelectorAll('[data-rule]')].map(x=>[x.dataset.rule,x.value]))})
 try{localStorage.kaPresets=JSON.stringify(next);saved=next;menu();$('saved').value=remove?'':String(saved.length-1);$('savedMsg').textContent=remove?'Removed':'Saved in this browser'}catch{$('savedMsg').textContent='Storage unavailable.'}
 }
 $('storeSet').onclick=()=>store(false);$('forgetSet').onclick=()=>store(true)
 function refreshCatalog(){if(source.value==='lc')loadCatalog().then(refresh)}
 source.addEventListener('change',refreshCatalog);refreshCatalog();refresh()
 return data=>{
 const s=snapshot();Object.assign(data.rules,{terrain:s.terrain,unique:s.unique,shuffle:s.shuffle})
 if(source.value==='lc'){
 if([...$('filters').querySelectorAll('input[type=number]')].some(x=>!x.value||!x.checkValidity()))throw Error('Use valid rating, move and position limits.')
 data.mode=4;data.pack=collect(s);data.source='Lichess'
 }
 for(const id of switches)data.rules[id]=s[id]
 if(s.boss){
 data.rules.hearts=+$('hearts').value||[3,4,5,7][s.terrain]
 data.rules.seconds=+$('seconds').value<0?[45,35,25,20][s.terrain]:+$('seconds').value
 }
 }
}
