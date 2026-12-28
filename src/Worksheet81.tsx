import {useEffect,useRef,useState} from 'react'
import {startingPosition} from 'chessops/pgn'
import {makeFen,INITIAL_FEN} from 'chessops/fen'
import {parseSan} from 'chessops/san'
import {readGame} from './chess'
import {pieceImages} from './pieces'
import {isAndroid,pgnFiles,saveAndroid} from './android'
import {deliver} from './Export80'
import {Piece} from './Piece'
import './worksheet81.css'

const pause=()=>new Promise<void>(r=>setTimeout(r,16))
function parse(text:string){
 if(text.length>500000)throw Error('Game too large')
 const game=readGame(text),p=startingPosition(game.headers).unwrap(),fens=[makeFen(p.toSetup())],moves:string[]=[]
 for(const {san} of game.moves.mainline()){
   if(moves.length>=1500)throw Error("Move limit")
   const move=parseSan(p,san)
   if(!move){if(!moves.length)throw Error("Invalid first move");break}
   moves.push(san);p.play(move);fens.push(makeFen(p.toSetup()))
 }
 const title=['White','Black'].map(k=>game.headers.get(k)).filter(x=>x&&x!=='?').join(' – ')||game.headers.get('Event')||'Position'
 const standard=fens[0].split(' ')[0]===INITIAL_FEN.split(' ')[0]
 const credit=/CC BY-SA 4.0/i.test(game.headers.get('License')||'')?
  [game.headers.get('Attribution'),game.headers.get('Source')].filter(Boolean).join(' · '):''
 return {credit,title,fens,moves,at:standard&&moves.length?-1:0,game:standard&&moves.length>0}
}
type Item=ReturnType<typeof parse>
const defaults={title:'Chess Assignment',size:4,orientation:'Side to move',colour:false,coords:true,turn:true,name:true,space:true}
type Options=typeof defaults
const cells=(fen:string)=>fen.split(' ')[0].replaceAll('/','').replace(/[1-8]/g,n=>'.'.repeat(+n)).split('')
const cache=new Map<string,Promise<HTMLImageElement>>()
function image(code:string){
 if(!cache.has(code)){
  const pic=new Image();pic.src=pieceImages[(code===code.toUpperCase()?'w':'b')+code.toUpperCase()]
  cache.set(code,pic.decode().then(()=>pic))
 }
 return cache.get(code)!
}
async function render(canvas:HTMLCanvasElement,items:Item[],o:Options,page:number,key:boolean){
 canvas.width=1240;canvas.height=1754
 const c=canvas.getContext('2d')!
 c.fillStyle='#fff';c.fillRect(0,0,1240,1754)
 function text(t:string,x:number,y:number,size=26,width=1100,bold=false){
  c.fillStyle='#162e43';c.font=(bold?'bold ':'')+size+'px sans-serif';c.fillText(t,x,y,width)
 }
 function rule(x:number,y:number,w:number){c.fillStyle='#9caebb';c.fillRect(x,y,w,2)}
 text(o.title.trim()||'Chess Assignment',70,90,46,850,true)
 text(key?'ANSWER SHEET':'WORKSHEET',905,86,25,262,true)
 rule(70,118,1100)
 if(!key&&o.name){text('Name',70,170);rule(160,173,555);text('Date',765,170);rule(840,173,330)}
 const per=key?10:o.size
 const credits=items.slice(page*per,(page+1)*per).map((t,i)=>t.credit?(page*per+i+1)+'. '+t.credit:'').filter(Boolean)
 const bottom=credits.length?1600-credits.length*18:1655
 const cols=key||per===2?1:2,top=key||!o.name?150:206
 const h=Math.floor((bottom-top)/(per/cols))
 for(const [i,item] of items.slice(page*per,(page+1)*per).entries()){
  const n=page*per+i+1,fen=item.fens[item.at],black=fen.split(' ')[1]==='b'
  const x=70+(i%cols)*564,y=top+Math.floor(i/cols)*h
  if(key){
   text(n+'.  '+(item.game?'Game continuation':'Recorded line'),x,y+27,25,920,true)
   const line=item.moves.slice(item.at,item.at+18).map((s,k)=>{
    const offset=k+Number(black)
    return (offset%2===0||!k?String(Number(fen.split(' ')[5])+Math.floor(offset/2))+(offset%2?'... ':'. '):'')+s
   })
   if(!line.length)line.push('No continuation supplied')
   if(item.moves.length>item.at+18)line.push('…')
   for(let j=0;j<3;j++)text(line.slice(j*6,j*6+6).join('  '),x,y+59+j*30,24,1070)
   continue
  }
  const flip=o.orientation==='Black'||o.orientation==='Side to move'&&black
  const arr=cells(fen);if(flip)arr.reverse()
  const side=8*Math.floor(Math.min(cols===1?850:484,h-92-(o.space?50:0))/8)
  const l=x+Math.floor(((cols===1?1100:536)-side)/2),t=y+50,a=side/8
  text(String(n)+'.'+(o.turn?(black?'  Black to move':'  White to move'):''),l,y+31,27,side,true)
  for(let j=0;j<64;j++){
   const col=j%8,r=j>>3,u=l+col*a,v=t+r*a
   c.fillStyle=(col+r)%2?(o.colour?'#829db7':'#bec2c5'):(o.colour?'#e2eff7':'white')
   c.fillRect(u,v,a,a)
   if(arr[j]!=='.')c.drawImage(await image(arr[j]),u+1,v+1,a-2,a-2)
   if(o.coords&&!col)text(String(flip?r+1:8-r),l-22,v+a/2+7,20)
   if(o.coords&&r===7)text((flip?'hgfedcba':'abcdefgh')[col],u+a/2-5,t+side+23,20)
  }
  c.strokeStyle='#273a4a';c.lineWidth=2;c.strokeRect(l,t,side,side)
  if(o.space)rule(x+18,y+h-15,cols===1?1064:500)
 }
 if(credits.length){
   text('Adapted from the following sources · CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/',70,bottom+22,17)
   credits.forEach((s,i)=>text(s,70,bottom+44+i*18,16,1095))
 }
 rule(70,1667,1100);text('Deep Dive Chess',70,1710,23);text((page+1)+' / '+Math.ceil(items.length/per),1070,1710,23)
}
// Each compressed page goes into its own PDF image object. Retain only one raster canvas.
async function pdf(items:Item[],o:Options,key:boolean,signal:AbortSignal,progress:(s:string)=>void){
 const pages=Math.ceil(items.length/(key?10:o.size)),parts:BlobPart[]=[],offsets:number[]=[]
 const c=document.createElement('canvas')
 let length=0
 function add(s:string){parts.push(s);length+=s.length}
 function obj(s:string){offsets.push(length);add(offsets.length+' 0 obj\n'+s+'\nendobj\n')}
 add('%PDF-1.4\n');obj('<< /Type /Catalog /Pages 2 0 R >>')
 obj('<< /Type /Pages /Count '+pages+' /Kids ['+Array.from({length:pages},(_,i)=>(3*i+3)+' 0 R').join(' ')+'] >>')
 for(let i=0;i<pages;i++){
  progress('Preparing page '+(i+1)+' of '+pages);await pause();signal.throwIfAborted()
  await render(c,items,o,i,key)
  const jpg=await new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Could not render page.')),'image/jpeg',.92))
  signal.throwIfAborted()
  obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /B '+(5+i*3)+' 0 R >> >> /Contents '+(4+i*3)+' 0 R >>')
  const draw='q 595 0 0 842 0 0 cm /B Do Q\n'
  obj('<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream')
  offsets.push(length);add(offsets.length+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.size+' >>\nstream\n')
  parts.push(jpg);length+=jpg.size;add('\nendstream\nendobj\n')
 }
 c.width=c.height=1
 const x=length,total=offsets.length+1;add('xref\n0 '+total+'\n0000000000 65535 f \n')
 for(const n of offsets)add(String(n).padStart(10,'0')+' 00000 n \n')
 add('trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF\n')
 return new Blob(parts,{type:'application/pdf'})
}
export function Worksheet({input,back}:{input:string[];back:{current:(()=>boolean)|null}}){
 const [items,set]=useState<Item[]>([]),[msg,say]=useState('Reading positions…'),[o,update]=useState(defaults)
 const [preview,show]=useState(-1),[busy,work]=useState(false),[key,coach]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null),job=useRef<AbortController|null>(null)
 useEffect(()=>{
  let live=true
  void (async()=>{
   if(input.length<2||input.length>24)throw Error()
   const list:Item[]=[]
   for(const pgn of input){if(!live)return;list.push(parse(pgn));await pause()}
   if(live){set(list);say('')}
  })().catch(()=>{if(live)say('Check for invalid positions or very large games. Export supports up to 1,500 half-moves and 500,000 characters per entry.')})
  return ()=>{live=false;job.current?.abort()}
 },[input])
 useEffect(()=>{
  if(preview<0||!ref.current)return
  const c=document.createElement('canvas');let live=true
  render(c,items,o,preview,false).then(()=>{if(live&&ref.current){ref.current.width=c.width;ref.current.height=c.height;ref.current.getContext('2d')!.drawImage(c,0,0)}}).catch(()=>say('Preview unavailable.'))
  return ()=>{live=false}
 },[preview])
 const [saved,setSaved]=useState(''),[writing,write]=useState(false)
 useEffect(()=>{
  back.current=()=>{
    if(job.current){if(!writing)job.current.abort();return true}
    if(preview>=0){show(-1);return true}
    return false
  }
  return ()=>{back.current=null}
 },[preview,writing,back])
 async function save(answer:boolean){
  if(job.current)return
  const token=new AbortController();job.current=token;work(true);setSaved('')
  try{
   const file=await pdf(items,o,answer,token.signal,say)
   const name=answer?'Answer-sheet.pdf':'Chess-assignment.pdf'
   token.signal.throwIfAborted()
   if(isAndroid){
     say('Preparing your PDF…')
     const id=await saveAndroid(name,file,token.signal,()=>{write(true);say('Choose a location. Saving and checking the PDF…')})
     setSaved(id!);say(answer?'Answer sheet saved successfully.':'PDF saved successfully.')
   }else{await deliver(name,file,true);say('PDF download started.')}
  }catch(e){
    say(token.signal.aborted||e instanceof DOMException&&e.name==='AbortError'?'Cancelled.':'Could not verify the PDF. Try saving to Downloads and check free space.')
  }finally{job.current=null;write(false);work(false)}
 }
 function openSaved(share:boolean){
   void pgnFiles.pdfAction({id:saved,share}).catch(()=>say('Open the saved PDF from your Files app.'))
 }
 const pages=Math.ceil(items.length/o.size),ready=items.length>=2&&items.length<=24&&items.every(i=>i.at>=0)
 return <div className="worksheet81">
 {items.length>0&&<><strong>{items.length} positions · {pages} {pages===1?'page':'pages'}</strong>
 {preview>=0?<><canvas ref={ref}/><div className="controls"><button disabled={busy||!preview} onClick={()=>show(preview-1)}>Previous</button><span>{preview+1} / {pages}</span><button disabled={busy||preview+1>=pages} onClick={()=>show(preview+1)}>Next</button></div><button disabled={busy} onClick={()=>show(-1)}>Edit worksheet</button></>:<>
 <fieldset className="settings81" disabled={busy} onChange={()=>{setSaved("");say("")}}>{items.some(i=>i.game)&&<small>Choose a move for each game. The diagram shows the position after that move.</small>}
 {items.map((item,i)=>item.game&&<div key={i} className="pick81"><label>{i+1}. {item.title}<select aria-label={'Position for game '+(i+1)} value={item.at} onChange={e=>set(items.map((it,j)=>i===j?{...it,at:+e.target.value}:it))}><option value="-1">Choose position</option>
 {item.moves.map((m,k)=>{const f=item.fens[k].split(' ');return <option key={k} value={k+1}>{f[5]}{f[1]==='b'?'… ':'. '}{m}</option>})}</select></label>
 {item.at>=0&&<div className="mini78">{cells(item.fens[item.at]).map((p,k)=><span key={k} style={{background:(k%8+(k>>3))%2?'#829cb5':'#e0edf6'}}>{p!=='.'&&<Piece code={p} style="Standard"/>}</span>)}</div>}</div>)}
 <label>Worksheet title<input value={o.title} maxLength={60} onChange={e=>update({...o,title:e.target.value})}/></label>
 <label>Positions per page<select value={o.size} onChange={e=>update({...o,size:+e.target.value})}>{[2,4,6].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Board orientation<select value={o.orientation} onChange={e=>update({...o,orientation:e.target.value})}>{['Side to move','White','Black'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Board colour<select value={Number(o.colour)} onChange={e=>update({...o,colour:!!+e.target.value})}><option value="0">Black and white</option><option value="1">Blue</option></select></label>
 <details><summary>More options</summary>
 {(['coords','turn','name','space'] as const).map((k,i)=><label key={k}><input type="checkbox" checked={o[k]} onChange={()=>update({...o,[k]:!o[k]})}/>{['Coordinates','Side to move label','Name and date','Answer space'][i]}</label>)}
 <label><input type="checkbox" checked={key} onChange={()=>coach(!key)}/>Separate answer sheet</label>
 {key&&<small>Answers go in a second PDF. It shows up to 18 recorded half-moves per position. Check the moves before sharing.</small>}</details>
 <button disabled={!ready||busy} onClick={()=>show(0)}>Preview PDF</button></fieldset></>}
 <small>Use only material you have permission to share.</small>
 {!busy&&<><button className="primary" disabled={!ready} onClick={()=>save(false)}>Export PDF</button>
 {key&&<button disabled={!ready} onClick={()=>save(true)}>Save answer sheet separately</button>}</>}</>}
 <div ref={el=>{if(el&&msg&&saved)el.scrollIntoView({block:"nearest"})}} className="receipt82">
 {busy?<div className="working81"><span role="status">{msg}</span>{!writing&&<button onClick={()=>job.current?.abort()}>Cancel export</button>}</div>:msg&&<span role="status">{msg}</span>}
 {saved&&<div className="controls"><button onClick={()=>openSaved(false)}>Open PDF</button><button onClick={()=>openSaved(true)}>Share PDF</button></div>}
 </div></div>
}
