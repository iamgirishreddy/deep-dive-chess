import {deliver} from './Export80'
import {readGame,positionAt,type Path} from './chess'
import {newId,progressKey,readProgress,type Line,type Progress} from './review86'
import {INITIAL_FEN} from 'chessops/fen'
const colours=['white','black'] as const
const max=64*1024*1024
export async function backup91(lines:Line[]){
 const data=lines.map(l=>({name:l.name,side:l.side,both:!!l.both,pgn:l.pgn,white:readProgress(l,'white'),black:readProgress(l,'black')}))
 const blob=new Blob([JSON.stringify({format:'deep-dive-openings-1',data})],{type:'application/json'})
 if(blob.size>max)throw Error('Backup exceeds 64 MB.')
 await deliver('Deep-Dive-Openings.json',blob,true)
}
export async function restore91(file:File,existing:Line[]){
 if(file.size>max)throw Error()
 const {format,data}=JSON.parse(await file.text())
 if(format!=='deep-dive-openings-1'||!Array.isArray(data))throw Error()
 const fresh:Line[]=[], writes:[string,string][]=[]
 const key=(l:Line)=>JSON.stringify([l.side,!!l.both,l.name,l.pgn])
 const seen=new Set(existing.map(key))
 for(let i=0;i<data.length;i++){
  if(i%40===39)await new Promise(r=>setTimeout(r,0))
  const l=data[i]
  if(typeof l.name!=='string'||typeof l.pgn!=='string'||!colours.includes(l.side)||typeof l.both!=='boolean')throw Error()
  if(seen.has(key(l)))continue
  seen.add(key(l))
  const game=readGame(l.pgn)
  if(positionAt(game,[]).fen!==INITIAL_FEN)throw Error()
  const valid=(p:Path)=>Array.isArray(p)&&p.every(k=>Number.isSafeInteger(k)&&k>=0)&&!positionAt(game,p).blocked
  const item:Line={name:l.name,id:newId(),pgn:l.pgn,side:l.side,both:l.both,misses:{white:[],black:[]}}
  for(const c of colours){
   const v:Progress=l[c]
   if(!v?.cards||v.resume&&!valid(v.resume))throw Error()
   const cards:Progress['cards']={}
   for(const card of Object.values(v.cards)){
    if(!valid(card.path)||!Number.isFinite(card.due)||!Number.isInteger(card.step)||card.step<0||card.step>5)throw Error()
    cards[card.path.join()]=card
   }
   if(Object.keys(cards).length||v.resume)writes.push([progressKey(item,c),JSON.stringify({cards,resume:v.resume})])
  }
  fresh.push(item)
 }
 try{for(const [k,v] of writes)localStorage.setItem(k,v)}
 catch(err){for(const [k] of writes)localStorage.removeItem(k);throw err}
 return fresh
}
export function prune91(line:Line,cut:Path,promote=false){
 const g=readGame(line.pgn),root=cut.slice(0,-1),index=cut[cut.length-1]
 const parent=positionAt(g,root).node
 if(!parent.children[index])throw Error()
 const [branch]=parent.children.splice(index,1);if(promote)parent.children.unshift(branch)
 const remap=(p:Path)=>{
  if(p.length<=root.length||!root.every((n,i)=>p[i]===n))return p
  if(promote)return p.map((n,i)=>i!==root.length?n:n===index?0:n<index?n+1:n)
  if(p[root.length]===index)return undefined
  const copy=[...p];if(copy[root.length]>index)copy[root.length]--
  return copy
 }
 const next:Line={...line,id:newId(),misses:{white:[],black:[]}}
 for(const side of colours){
  const old=readProgress(line,side),cards:Progress['cards']={}
  for(const card of Object.values(old.cards)){
   const path=remap(card.path)
   if(path)cards[path.join()]={...card,path}
  }
  const resume=old.resume&&remap(old.resume)
  if(resume||Object.keys(cards).length)localStorage.setItem(progressKey(next,side),JSON.stringify({cards,resume}))
 }
 return {g,next}
}
