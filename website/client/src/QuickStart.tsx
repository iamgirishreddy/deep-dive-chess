import {useLayoutEffect,useRef,useState} from 'react'
import counts from '../public/starter/counts.json'

export function firstVisit(){
 return !['quickStartSeen','appTheme','deepDiveStudy','activeCollection','deepDiveDraft'].some(k=>localStorage.getItem(k)!==null)
}
type Props={step:number;detail:boolean;engineVisible:boolean;change:(step:number,detail?:boolean)=>void;exit:()=>void;finish:(library:boolean)=>void}
export function QuickStart({step,detail,engineVisible,change,exit,finish}:Props){
 const dialog=useRef<HTMLDialogElement>(null)
 const [spot,setSpot]=useState<DOMRect>()
 const total=Object.values(counts).reduce((n,item)=>n+item.count,0)
 const steps=[
  ['Your offline chess library','Open the folder, then Starter Library. '+total+' games, puzzles and positions are ready to study.','.folder'],
  ['Files first, then games',detail?'Tap a game or position in the current file to open it.':'One PGN file can hold many games or positions. Current PGN is open now. Recently added and All PGNs help you find personal files.',detail?'.library .game-row':'.toolbox .file-results'],
  ['Bring your own games','Tap Create in the Library to start a collection. Choose Import to load a file or paste PGN. Check the destination, then save.','header .upload'],
  ['Navigate the board','From an empty square or the frame, swipe left for the next game, right for the previous game, or down to flip. The arrow buttons step through moves within one game.','.workspace .board'],
  ['Explore at your pace',detail?'Choose Training in Board tools, then choose your colour.':engineVisible?'Press ▶ in the engine panel to analyse the current position with Stockfish.':'Open Board tools to add the engine panel or start Training.',detail?'.tool-grid button':engineVisible?'.engine-bar button[title="Start analysis"],.engine-bar button[title="Stop analysis"]':'button[aria-label="Board tools"]']
 ]
 const [title,body,selector]=steps[step]
 useLayoutEffect(()=>{const d=dialog.current!;d.showModal();return ()=>d.close()},[])
 useLayoutEffect(()=>{
  let raf=0
  const find=()=>detail&&step===4?Array.from(document.querySelectorAll('.tool-grid button')).find(el=>el.textContent?.includes('Training')):document.querySelector(selector)
  const update=()=>{const el=find();setSpot(el?.getBoundingClientRect())}
  const el=find()
  if(el){const r=el.getBoundingClientRect();if(r.bottom>innerHeight||r.top<0)el.scrollIntoView({block:'center',behavior:'instant'})}
  update();const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(update)}
  const observer=new ResizeObserver(schedule);observer.observe(document.body)
  const mutation=new MutationObserver(schedule);const area=document.querySelector('main');if(area)mutation.observe(area,{childList:true,subtree:true})
  window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true)
  return ()=>{cancelAnimationFrame(raf);observer.disconnect();mutation.disconnect();window.removeEventListener('resize',schedule);window.removeEventListener('scroll',schedule,true)}
 },[step,detail,selector])
 return <dialog className="quick-guide" ref={dialog} aria-labelledby="guide-title" onCancel={e=>{e.preventDefault();exit()}}>
  {spot&&spot.width>0&&<div aria-hidden className="guide-focus" style={{left:spot.left-2,top:spot.top-2,width:spot.width+4,height:spot.height+4}}>{step===3&&<span className="gesture-demo">←　→　↓</span>}</div>}
  <section className={'guide-card '+(spot&&spot.top+spot.height/2>innerHeight*.55?'guide-top':'guide-bottom')}>
   <header><small>Quick Start · {step+1}/5</small><button onClick={exit}>Skip</button></header>
   <h2 id="guide-title">{title}</h2><p>{body}</p>
   {step===1&&<button onClick={()=>change(step,!detail)}>{detail?'Show files':'Show games'}</button>}
   {step===4&&<button onClick={()=>change(step,!detail)}>{detail?'Show Stockfish':'Show Training'}</button>}
   <footer><button disabled={step===0} onClick={()=>change(step-1)}>Back</button>{step===4?<><button onClick={()=>finish(true)}>Explore Library</button><button className="primary" onClick={()=>finish(false)}>Get Started</button></>:<button className="primary" onClick={()=>change(step+1)}>Next</button>}</footer>
  </section>
 </dialog>
}
