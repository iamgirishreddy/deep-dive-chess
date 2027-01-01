import {useRef,useState,useEffect,type ReactNode} from 'react'
import type {Node,PgnNodeData} from 'chessops/pgn'
import type {Path} from './chess'
import {glyph} from './annotations'
export const words=(comments?:string[])=>comments?.join(' ').replace(/\[%[^\]]+\]/g,'').trim()||''
export function Tree92({node,cursor,jump,actions}:{node:Node<PgnNodeData>,cursor:Path,jump:(p:Path)=>void,actions:(p:Path)=>void}){
 const timer=useRef<number|undefined>(undefined),held=useRef(false)
 const [fold,set]=useState<string[]>([])
 const [limit,more]=useState(180)
 function stop(){clearTimeout(timer.current)}
 useEffect(()=>stop,[])
 let remaining=limit
 function walk(parent:Node<PgnNodeData>,route:Path,which=0,nested=0):ReactNode[]{
  const out:ReactNode[]=[]
  while(parent.children[which]&&remaining>0){
   const n=parent.children[which],path=[...route,which],id=path.join('.'),ply=route.length
   if(!cursor.every((x,i)=>i>=path.length||path[i]===x)||path.length>cursor.length)remaining--
   const label=(ply%2?(which?((ply+1)/2)+'… ':''):1+ply/2+'. ')+n.data.san
   out.push(<span key={id}><em>{words(n.data.startingComments)}</em><button aria-current={id===cursor.join('.')?'step':undefined}
   onPointerDown={e=>{held.current=false;stop();if(e.button===0)timer.current=window.setTimeout(()=>{held.current=true;actions(path)},480)}}
   onPointerLeave={stop} onPointerCancel={stop} onPointerUp={stop}
   onContextMenu={e=>{e.preventDefault();stop();held.current=true;actions(path)}}
   onClick={()=>{if(!held.current)jump(path);held.current=false}}>{label}{n.data.nags?.map(glyph).join('')}</button>
   {words(n.data.comments)&&<em>{words(n.data.comments)}</em>}</span>)
   if(!which&&parent.children.length>1){
    const key='v'+id,closed=fold.includes(key)
    out.push(<button key={key} aria-label="Toggle variations" aria-expanded={!closed} onClick={()=>set(closed?fold.filter(x=>x!==key):[...fold,key])}>{closed?'▸ '+(parent.children.length-1):'▾'}</button>)
    if(!closed&&nested<60)for(let i=1;i<parent.children.length&&remaining>0;i++)out.push(<div key={key+'-'+i} className="alt92">{walk(parent,route,i,nested+1)}</div>)
   }
   parent=n;route=path;which=0
  }
  return out
 }
 const tree=walk(node,[])
 return <div className="tree92 record88">{tree}{remaining<=0&&<button onClick={()=>more(limit+180)}>Show more moves</button>}</div>
}
