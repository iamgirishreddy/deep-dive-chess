function rng(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
function roomBox(title,info=''){
 screen('room');box.className='room';box.innerHTML='<h2>'+title+'</h2>'+info
}

function preparePuzzle(row){
 const board=chessAt(row[1]),line=row[2].split(' '),first=ChessKit.parseUci(line.shift())
 if(!board.isLegal(first)||!line.length)throw Error('Invalid setup')
 board.play(first)
 return {fen:ChessKit.fen.makeFen(board.toSetup()),answers:[line.join(' ')],rating:row[3]}
}
addEventListener('message',async e=>{
 if(e.source!==parent||e.origin!==location.origin)return
 if(e.data==='pause-game'){away();return}
 if(bank.length||!Array.isArray(e.data?.cards)||e.data.cards.length!==10000)return
 const source=e.data.cards,out=[]
 try{
 for(let i=0;i<source.length;i+=300){
 for(const r of source.slice(i,i+300))out.push(preparePuzzle(r))
 $('start').textContent='Preparing '+Math.round(100*out.length/source.length)+'%'
 await new Promise(done=>setTimeout(done,0))
 }
 bank=out;soloPack=bank
 $('start').textContent='Start climb';$('start').disabled=false
 }catch(err){$('start').textContent='Puzzle error · Reopen game';console.error(err)}
})
$('start').onclick=()=>{
 minutes=Number($('duration').value)
 soloRules={...baseRules,terrain:Number($('difficulty').value),boss:true,hearts:3,seconds:0,regen:false,shuffle:true,reserve:true,progressive:false,bossHint:true,unique:true,skipPad:true}
 soloPack=bank;primeSound();soloIntro()
}
