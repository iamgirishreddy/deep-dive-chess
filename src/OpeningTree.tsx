import {useEffect,useState} from 'react'
import {makeFen} from 'chessops/fen'
import {parseSan} from 'chessops/san'
import {makeUci} from 'chessops/util'
import type {Position} from 'chessops/chess'
import {loadOpeningIndex} from './opening'

type Tree = Record<string,[string,number][]>
let extras:Promise<Tree>|undefined
function loadExamples(){
 return extras??=fetch(new URL('tree-examples.json',document.baseURI)).then(r=>{
  if(!r.ok)throw Error('Missing examples')
  return r.json() as Promise<Tree>
 }).catch(()=>{extras=undefined;return {} as Tree})
}
let pending:Promise<Tree>|undefined
function loadTree(){
  return pending??=fetch(new URL('opening-tree.json',document.baseURI)).then(r=>{
    if(!r.ok)throw Error('Opening tree unavailable')
    return r.json() as Promise<Tree>
  }).catch(error=>{pending=undefined;throw error})
}
export function OpeningTree({position,onMove}:{position?:Position;onMove:(uci:string)=>void}){
  const [data,setData]=useState<[Tree,Awaited<ReturnType<typeof loadOpeningIndex>>,Tree]>()
  const [failed,setFailed]=useState(false),[attempt,retry]=useState(0)
  useEffect(()=>{
    let live=true
    Promise.all([loadTree(),loadOpeningIndex(),loadExamples()]).then(value=>{if(live)setData(value)}).catch(()=>{if(live)setFailed(true)})
    return ()=>{live=false}
  },[attempt])
  if(!position)return <p>Open a legal study position to explore its opening moves.</p>
  if(failed)return <p>Opening tree unavailable. <button onClick={()=>{setFailed(false);retry(attempt+1)}}>Retry</button></p>
  if(!data)return <p role="status">Loading openings…</p>
  const [tree,{positions},examples]=data,key=makeFen(position.toSetup(),{epd:true}),name=positions[key]
  const choices=tree[key]??[],other=examples[key]??[]
  const render=(rows:[string,number][])=>rows.map(([san,count])=>{
        const move=parseSan(position,san)
        if(!move)return null
        const child=position.clone();child.play(move)
        const label=positions[makeFen(child.toSetup(),{epd:true})]
        return <button key={san} onClick={()=>onMove(makeUci(move))}><b>{san}</b><span>{label&&label[1]+' · '+label[2]}</span><small>{count}</small></button>
      })
  return <div className="opening-tree">
    {name&&<strong>{name[1]} · {name[2]}</strong>}
    {!choices.length&&!other.length?<p>No opening-book continuation from this position. Step back a move to explore another line.</p>:<>
      <p>{position.turn==='white'?'White':'Black'} to move · Tap a move to follow it. New branches appear in Moves.</p>
      {!!choices.length&&<><div className="tree-head"><span>Book move</span><span>Opening lines</span></div>
      {render(choices)}
      <p>Counts show named lines in the offline opening book.</p></>}
      {!!other.length&&<><div className="tree-head"><span>From Starter Library</span><span>Games</span></div>
      {render(other)}
      <p>Moves played in example games. These can include mistakes.</p></>}
    </>}
  </div>
}
