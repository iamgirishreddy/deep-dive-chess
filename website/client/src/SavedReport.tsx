import {betaNotice} from './public-insights'
import {useEffect,useState} from 'react'
import {db} from './intelligence-db'
type Snapshot={completed:string[];timing:{seconds:number};report:{publicVersion?:number;player:string;focus:{title:string;advice:string;games:number}[];examples:{san:string;reason:string;white:string;black:string}[]}}
export function SavedReport({id}:{id:string}){
 const [saved,show]=useState<Snapshot>(),[message,tell]=useState('Loading report…')
 useEffect(()=>{let live=true;show(undefined);tell('Loading report…')
  void db.then(d=>d.get('assessments',id)).then(r=>{if(live){if(r?.report)show(r);else tell('This saved report is unavailable.')}}).catch(()=>live&&tell('Unable to load the saved report.'))
  return ()=>{live=false}
 },[id])
 if(!saved)return <p role="status">{message}</p>
 return <div className="insight-dash"><header className="report-title"><div><h2>Deep Dive Insights · Beta</h2><p>{betaNotice}</p><p>{saved.report.player} · {saved.completed.length} games reviewed · {Math.floor(saved.timing.seconds/60)}m {saved.timing.seconds%60}s</p></div></header>
 {saved.report.publicVersion!==1?<p>This earlier report used experimental coaching labels. Open this collection in Insights to review the saved analysis.</p>:saved.report.focus.length?saved.report.focus.map(f=><article className="report-card" key={f.title}><h3>{f.title}</h3><p>{f.advice}</p><small>{f.games} affected games</small></article>):<p>No recurring coaching focus was established in this assessment.</p>}
 {saved.report.examples.length>0&&<details><summary>Evidence from your games</summary>{saved.report.examples.map((m,i)=><p key={i}>{m.white} – {m.black} · {m.san}{saved.report.publicVersion===1?' · '+m.reason:''}</p>)}</details>}</div>
}
