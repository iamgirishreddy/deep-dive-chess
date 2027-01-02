import {useState} from 'react'
const choices=[
 ['Analyse a game','Enter moves or import','M3 20V4M3 20H21M6 15l5-6 4 3 6-8'],
 ['My Library','Games and PGNs','M3 6h7l2 2h9v12H3zM3 11h18'],
 ['Solve puzzles','Practise tactics','M3 4h7a2 2 0 1 1 4 0h6v7a2 2 0 1 0 0 4v6H3z'],
 ['Train openings','Practise your lines','M5 3v18M5 7h13M5 16h13M15 4l3 3-3 3M15 13l3 3-3 3'],
 ['Explore position','Move pieces freely','M4 4h16v16H4zM12 4v16M4 12h16M5 5h6v6H5zM13 13h6v6h-6z'],
 ['Scan a board','Photo or diagram','M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M7 7h10v10H7z'],
 ['Play computer','Any position','M3 4h18v13H3zM8 21h8M12 17v4M10 8l4 3-4 3z'],
 ['Endgame practice','160 positions','M5 3h3v3h3V3h3v3h3V3h2v6l-3 3v5l3 2v2H5v-2l3-2v-5L5 9zM8 12h8M8 17h8']
]
export function Start84({run,current,kind}:{kind:string,run:(n:number)=>void,current:string}){
 const [direct,set]=useState(localStorage.start84==='board')
 return <div className="start84"><small>DEEP DIVE CHESS<button className="policyLink99" onClick={()=>run(9)}>Privacy policy</button></small><h2>What would you like to study today?</h2>
 {current&&<button className="resume84" onClick={()=>run(6)}>Continue {kind} <span>{current} ›</span></button>}
 <div>{choices.map(([name,hint,d],i)=><button key={name} onClick={()=>run(i<6?i:i+1)}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={d}/></svg><strong>{name}</strong><small>{hint}</small></button>)}</div>
 <label><input type="checkbox" checked={direct} onChange={e=>{set(e.target.checked);localStorage.start84=e.target.checked?'board':'home'}}/> Start on the board next time</label>
 {!current&&<button onClick={()=>run(6)}>Open board</button>}</div>
}
export function meta84(event?:string,date?:string,round?:string,result?:string){
 const valid=(s?:string)=>s&&/[^?.*\s-]/.test(s)?s:''
 return [valid(event),valid(date)?.replace(/(\.\?\?)+$/,''),valid(round)&&'Rd '+round,valid(result)].filter(Boolean).join(' · ')
}