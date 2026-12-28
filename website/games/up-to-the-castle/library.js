'use strict'
const libKey='knight-library-v1'
let books=[],chosenBooks=new Set()
try{books=JSON.parse(localStorage.getItem(libKey)||'[]')}catch{}
function saveBooks(next){
 try{localStorage.setItem(libKey,JSON.stringify(next));books=next;return true}
 catch{alert('Could not save. Browser storage is full or disabled. Export a backup and free space.');return false}
}
function safeText(s){return String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')}
function downloadText(name,data){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function racePack(){
 const map=new Map()
 for(let b of books)if(chosenBooks.has(b.id))for(let q of b.items)if(q.answers.length&&q.enabled!==false){
 const key=q.fen.split(' ').slice(0,4).join(' ')
 if(!map.has(key))map.set(key,{fen:q.fen,answers:[...q.answers]})
 else{const a=map.get(key);a.answers=[...new Set([...a.answers,...q.answers])]}
 }
 return [...map.values()]
}
function library(){
 if(!coach)return
 roomBox('Puzzle library',`<div class="upload"><label>Import PGN files<input type="file" multiple accept=".pgn,.txt" id="pgnInput"></label>
 <select id="kind" aria-label="Import type"><option>Puzzles · complete variations</option><option>Full games · choose positions</option></select>
 <details><summary>Paste PGN or FEN</summary><textarea rows="4" id="pastePGN" aria-label="PGN or FEN"></textarea><button id="readPGN">Import text</button></details></div>
 <p id="importStatus" role="status">Saved in this browser. Export a backup before clearing site data.</p>
 <input placeholder="Search collection or folder" aria-label="Search collections" id="searchBooks"><div id="shelf"></div>
 <p id="selection"></p><button id="exitLib">Back</button><button id="practice">Practise</button><button id="useBooks" class="gold">Host race</button>
 <p><a href="/credits.txt" target="_blank">Engine and chess software credits</a></p>`)
 box.classList.add('library')
 function list(){
 $('shelf').replaceChildren()
 for(let b of books){
 if(!(b.folder+' '+b.name).toLowerCase().includes($('searchBooks').value.toLowerCase()))continue
 const row=document.createElement('div');row.className='book'
 const ready=b.items.filter(q=>q.answers.length&&q.enabled!==false).length
 row.innerHTML='<label><input type="checkbox" '+(chosenBooks.has(b.id)?'checked':'')+'><span>'+safeText(b.name)+'<small>'+safeText(b.folder||'Unfiled')+' · '+ready+'/'+b.items.length+' ready</small></span></label><button>Review</button>'
 row.querySelector('input').onchange=e=>{if(e.target.checked)chosenBooks.add(b.id);else chosenBooks.delete(b.id);refresh()}
 row.querySelector('button').onclick=()=>reviewBook(b)
 $('shelf').append(row)
 }
 refresh()
 }
 function refresh(){
 const n=racePack().length
 $('selection').textContent=books.length?n+' unique puzzles selected · 500 max per race':'Import a collection to get started.'
 $('practice').disabled=$('useBooks').disabled=!n||n>500
 }
 async function read(files){
 let notes=[]
 for(const f of files){
 try{
 if(f.size>4000000)throw Error('File exceeds 4 MB')
 let raw=(await f.text()).trim()
 if(!raw.includes('[')&&raw.split(' ')[0].split('/').length===8)raw='[FEN "'+raw+'"]\n\n*'
 const {items,invalid,duplicates,full}=importGames(raw,$('kind').selectedIndex===1)
 if(items.length){
 const b={name:f.name.replace(/\.pgn$/i,'').slice(0,60),folder:'',items,id:crypto.randomUUID()}
 if(!saveBooks([...books,b]))return
 chosenBooks.add(b.id)
 }
 notes.push(f.name+': '+items.length+' positions, '+duplicates+' duplicates, '+invalid+' invalid, '+full+' full games skipped.'+(items.length>=2000?' Limit reached. Split this file.':'')+(!items.length?' Check format or switch import type.':' Review before play.'))
 }catch(e){notes.push(f.name+' · '+e.message)}
 }
 if($('importStatus')){$('importStatus').textContent=notes.join(' ');list()}
 }
 $('pgnInput').onchange=e=>{read([...e.target.files]);e.target.value=''}
 $('readPGN').onclick=()=>read([new File([$('pastePGN').value],'Pasted puzzles.pgn')])
 $('searchBooks').oninput=list
 $('exitLib').onclick=home
 $('useBooks').onclick=()=>setup(true,'',true)
 $('practice').onclick=()=>{soloPack=racePack();start()}
 list()
}
function reviewBook(original){
 const book=JSON.parse(JSON.stringify(original))
 let at=0,busy=false,cancel=false
 roomBox('Review puzzles',`<div class="pair"><input id="bookName" aria-label="Collection name" maxlength="60"><input id="folder" maxlength="32" aria-label="Folder" placeholder="Folder"></div>
 <div class="navPuzzle"><button id="previous">‹</button><input type="number" id="pageNo" min="1" aria-label="Position number"><span>of ${book.items.length}</span><button id="forward">›</button><button id="unready">Next draft</button></div>
 <div id="inspection"><div id="example"></div><div><strong id="side"></strong><p>Check complete solutions. Engine and manual moves alone are one-step answers. The first approved defence is played.</p><div id="answers"></div><select id="legal" aria-label="Add a legal move"></select>
 <button id="mates">All mates in 1</button><button id="engine">Stockfish Lite</button></div></div>
 <label><input type="checkbox" id="enabled"> Include in races</label>
 <p id="analysis" role="status"></p>
 <details><summary>Batch analysis &amp; collection tools</summary><p>Stockfish suggests up to four moves at depth 12. Review suggestions before accepting. No automatic grading of unapproved alternatives.</p>
 <button id="batch">Analyse drafts</button><button id="copyBook">Duplicate</button><button id="backup">Export PGN</button><button id="removeBook">Delete collection</button></details>
 <button id="discard">Cancel</button><button class="gold" id="keep">Save collection</button>`)
 box.classList.add('library')
 $('bookName').value=book.name;$('folder').value=book.folder
 function display(){
 const q=book.items[at],pos=chessAt(q.fen),a=boardOf(pos)
 $('pageNo').value=at+1;$('enabled').checked=q.enabled!==false
 $('side').textContent=(pos.turn==='white'?'White':'Black')+' to move'
 $('example').replaceChildren()
 for(let n=0;n<64;n++){
 const i=n^(pos.turn==='white'?56:7),v=a[i],el=document.createElement('span')
 if((n+(n>>3))%2)el.className='shade'
 if(v!=='.'){let img=new Image();img.src='pieces/'+(v===v.toUpperCase()?'w':'b')+v.toLowerCase()+'.svg';img.alt=file(i)+' '+v;el.append(img)}
 $('example').append(el)
 }
 const multi=q.suggested.some(u=>u.includes(' '))
 const drawAnswers=()=>{
 $('answers').replaceChildren()
 for(const u of new Set([...q.suggested,...q.answers,...(q.lines||[]).map(l=>l.uci)])){
 if(multi&&!u.includes(' ')&&!q.suggested.includes(u)&&!q.answers.includes(u)&&!allMates(pos).includes(u))continue
 const label=document.createElement('label'),input=document.createElement('input')
 input.type='checkbox';input.checked=q.answers.includes(u)
 input.onchange=()=>{if(input.checked)q.answers.push(u);else q.answers=q.answers.filter(x=>x!==u);drawAnswers()}
 label.append(input,' '+variationSAN(pos,u)+' '+(q.lines?.find(l=>l.uci===u)?.score||''));$('answers').append(label)
 }
 $('analysis').textContent=q.answers.length?q.answers.length+' accepted · '+book.items.filter(x=>x.answers.length&&x.enabled!==false).length+' ready':'Draft · select an answer to include this position'
 }
 drawAnswers()
 const pick=$('legal');pick.replaceChildren(new Option('+ Legal move',''))
 for(const u of legalList(pos))pick.add(new Option(describeUci(pos,u),u))
 pick.onchange=()=>{if(multi&&pick.value&&!allMates(pos).includes(pick.value)){pick.value='';$('analysis').textContent='Import a full PGN variation for an alternative solution.';return}if(pick.value&&!q.answers.includes(pick.value)){q.answers.push(pick.value);q.suggested.push(pick.value)};pick.value='';drawAnswers()}
 $('mates').onclick=()=>{const a=allMates(pos);if(!a.length){$('analysis').textContent='No mate in one here.';return}q.answers=a;drawAnswers()}
 $('enabled').onchange=e=>{q.enabled=e.target.checked;drawAnswers()}
 }
 async function analyse(batch){
 if(busy){cancel=true;return}
 busy=true;cancel=false;const id=original.id,node=$('analysis')
 $('batch').textContent='Stop after this position';$('engine').disabled=true
 try{
 const qs=batch?book.items.filter(q=>!q.answers.length&&!q.lines):[book.items[at]]
 for(const [i,q] of qs.entries()){
 if(cancel||!node.isConnected)break
 node.textContent='Stockfish Lite · '+(i+1)+' / '+qs.length
 q.lines=await analysePosition(q.fen)
 if(node.isConnected&&book.items[at]===q)display()
 }
 if(node.isConnected)node.textContent=cancel?'Stopped. Review available moves.':'Review the suggestions and check accepted moves.'
 }catch(e){if(node.isConnected)node.textContent=e.message}
 finally{busy=false;if(node.isConnected){$('batch').textContent='Analyse drafts';$('engine').disabled=false}}
 }
 $('engine').onclick=()=>analyse(false);$('batch').onclick=()=>analyse(true)
 $('previous').onclick=()=>{at=(at+book.items.length-1)%book.items.length;display()}
 $('forward').onclick=()=>{at=(at+1)%book.items.length;display()}
 $('pageNo').onchange=e=>{at=Math.max(0,Math.min(book.items.length-1,Math.floor(+e.target.value)-1));display()}
 $('unready').onclick=()=>{for(let i=1;i<=book.items.length;i++){let j=(at+i)%book.items.length;if(!book.items[j].answers.length){at=j;display();return}}$('analysis').textContent='No drafts left'}
 $('discard').onclick=library
 function save(copy){
 book.name=$('bookName').value.trim()||original.name;book.folder=$('folder').value.trim()
 if(copy){book.id=crypto.randomUUID();book.name+=' copy'}
 if(saveBooks(copy?[...books,book]:books.map(b=>b.id===book.id?book:b))){chosenBooks.add(book.id);library()}
 }
 $('keep').onclick=()=>save(false);$('copyBook').onclick=()=>save(true)
 $('removeBook').onclick=()=>{if(confirm('Delete this local collection?')&&saveBooks(books.filter(x=>x.id!==original.id))){chosenBooks.delete(original.id);library()}}
 $('backup').onclick=()=>downloadText(book.name+'.pgn',book.items.map(q=>{
 const p=chessAt(q.fen),prefix=p.fullmoves+(p.turn==='white'?'. ':'... ')
 if(!q.answers.length)return '[SetUp "1"]\n[FEN "'+q.fen+'"]\n\n*'
 const first=variationSAN(p,q.answers[0].split(' ')[0])
 const line=first+' '+q.answers.slice(1).map(u=>'('+variationSAN(p,u)+')').join(' ')+variationSAN(p,q.answers[0]).slice(first.length)
 return '[SetUp "1"]\n[FEN "'+q.fen+'"]\n\n'+line+' *'
 }).join('\n\n'))
 display()
}
