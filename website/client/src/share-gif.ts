import {startingPosition} from 'chessops/pgn'
import {parseSan} from 'chessops/san'
import {readGame,boardCells} from './chess'
import {pieceImages} from './pieces'
import {isAndroid,saveAndroid} from './android'
export async function shareGif(pgn:string,flip:boolean,tell:(v:string)=>void){
 const game=readGame(pgn),pos=startingPosition(game.headers).unwrap(),moves=[...game.moves.mainline()]
 if(!moves.length)throw Error('Open a game with moves first.')
 if(moves.length>500)throw Error('For games over 500 half-moves, share the PGN.')
 const side=moves.length>200?48:moves.length>100?68:90
 const c=document.createElement('canvas');c.width=c.height=side
 const ctx=c.getContext('2d',{willReadFrequently:true})!,images=new Map<string,HTMLImageElement>()
 const style=getComputedStyle(document.querySelector('.app-shell')||document.body)
 const colours=[style.getPropertyValue('--sq-light').trim()||'#e1edf5',style.getPropertyValue('--sq-dark').trim()||'#839ebb','#f6df8d','#d7b65c']
 const palette=[...colours.map(v=>{ctx.fillStyle=v;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data.slice(0,3))}),...Array.from({length:28},(_,i)=>Array(3).fill(Math.round(255*i/27)))]
 await Promise.all(Object.entries(pieceImages).map(async([id,src])=>{const img=new Image();img.src=src;await img.decode();images.set(id,img)}))
 const tiles:Record<string,Uint8ClampedArray>={},boards:string[][]=[]
 for(let i=0;i<=moves.length;i++){
  let from=-1,to=-1
  if(i){const m=parseSan(pos,moves[i-1].san);if(!m)throw Error('Illegal main-line move');if('from' in m)from=m.from;to=m.to;pos.play(m)}
  const board:string[]=[]
  boardCells(pos).forEach((p,s)=>{
   const n=flip?63-s:s,x=n%8,y=n>>3,idx=(x+y)%2+((s^56)===from||(s^56)===to?2:0)
   const rank=x===0?String(flip?y+1:8-y):'',file=y===7?(flip?'hgfedcba':'abcdefgh')[x]:''
   const k=board[n]=idx+p+rank+file
   if(tiles[k])return
   ctx.fillStyle=colours[idx];ctx.fillRect(0,0,side,side)
   if(p!=='.')ctx.drawImage(images.get((p.toUpperCase()===p?'w':'b')+p.toUpperCase())!,side*.045,side*.045,side*.91,side*.91)
   ctx.fillStyle='#222222';ctx.font='bold '+Math.round(side*.16)+'px sans-serif'
   ctx.fillText(rank,2,side*.16);ctx.fillText(file,side*.87,side-2)
   tiles[k]=ctx.getImageData(0,0,side,side).data
  })
  boards.push(board)
  if(i%16===0)await new Promise(r=>setTimeout(r,0))
 }
 const worker=new Worker(new URL('./gif83.worker.ts',import.meta.url),{type:'module'})
 let file:File
 try{
  const bytes=await new Promise<Uint8Array<ArrayBuffer>>((resolve,reject)=>{
   worker.onerror=()=>reject(Error('Cannot create GIF.'))
   worker.onmessage=({data})=>{if(data.error)reject(Error('Cannot encode GIF.'));else if(data.bytes)resolve(data.bytes);else tell('Creating GIF · '+data.i+'/'+moves.length)}
   worker.postMessage({side,palette,boards,tiles})
  })
  file=new File([bytes],'Deep-Dive-game.gif',{type:'image/gif'})
 }finally{worker.terminate()}
 if(isAndroid)await saveAndroid(file.name,file,undefined,undefined,true)
 else if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]})
 else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
}
