import {LeelaDownload} from './LeelaDownload'
import {lc} from './leela'
import {ModelControl,type Model} from './full-model'
import {upgrade} from './pro'
import {Presets} from './Presets'
import {useState} from 'react'
import {isAndroid} from './android'
import {validate,removePack,savePack,type EnginePack} from './engines'
import type {SearchSettings} from './search-settings'
export const bundled='Stockfish 19 Lite'
export function EngineManager({model,primary,more,pro,settings,update,items,active,select,lines,changeLines,installed,removed}:{model:Model;primary:React.ReactNode;more:React.ReactNode;pro:boolean;settings:SearchSettings;update:(s:SearchSettings)=>void;removed:(name:string)=>void;items:EnginePack[];active?:EnginePack;select:(name:string)=>void;lines:number;changeLines:(n:number)=>void;installed:(pack:EnginePack)=>void}){
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  async function install(files:File[]){
    const js=files.find(f=>f.name.endsWith('.js')), wasm=files.find(f=>f.name.endsWith('.wasm'))
    if(files.length!==2 || !js || !wasm){setMessage('Select the matching .js and .wasm files together.');return}
    setBusy(true);setMessage('Testing engine…')
    try{const pack=await validate(js,wasm);await savePack(pack);installed(pack);setMessage('Engine installed.')}
    catch(e){setMessage(e instanceof Error?e.message:String(e))}
    finally{setBusy(false)}
  }
  return <><label className="engine-selector"><span>Analysis engine</span><select aria-label="Analysis engine" value={active?.name??(settings.lite?'__lite':'')} onChange={e=>{if(e.target.value==='__leela'){document.querySelector<HTMLElement>('.leela85')?.focus();return}update({...settings,lite:e.target.value==='__lite'});select(e.target.value==='__lite'?'':e.target.value)}}>
    <option value="" disabled={!model.ready}>Stockfish 19 (Full){!model.ready?" · Download required":""}</option><option value="__lite">{bundled}</option>{isAndroid&&!items.some(p=>p.native==='lc0')&&<option disabled value="__leela">Leela Chess Zero · Download required</option>}{items.map(p=><option key={p.name}>{p.name}</option>)}</select></label>
    {active?.native==='lc0'&&<small className="engine-note">Leela analyses the board. Review and training use Stockfish.</small>}
    {isAndroid&&<div className="leela85" tabIndex={-1}><LeelaDownload ready={items.some(p=>p.native==='lc0')} add={()=>installed(lc)} remove={()=>removed(lc.name)}/></div>}
    {isAndroid&&<details className="engine-downloads">
     <summary>Manage engines{model.busy?' · '+model.percent+'%':model.error?' · Retry download':''}</summary>
     <div className="engine-entry"><strong>{bundled}</strong><small>Included</small></div>
     <ModelControl model={model}/>

    </details>}
    <label className="engine-setting">Candidate lines <select value={lines} onChange={e=>changeLines(+e.target.value)}>
    {[1,2,3,4,5].filter(n=>n<=(active?.max??5)).map(n=><option key={n}>{n}</option>)}</select></label>
    <label className="engine-setting">Search limit<select value={settings.mode} onChange={e=>update({...settings,mode:e.target.value as SearchSettings['mode']})}><option value="time">Time per position</option><option value="depth">Target depth</option><option value="infinite">Until stopped</option></select></label>
    {settings.mode==='time' && <label className="engine-setting">Seconds per position<select value={settings.seconds} onChange={e=>update({...settings,seconds:+e.target.value})}>{[5,15,30,60,120,300].map(n=><option key={n}>{n}</option>)}</select></label>}
    {settings.mode==='depth' && <label className="engine-setting">Target depth<select aria-label="Target depth" value={settings.depth} onChange={e=>update({...settings,depth:+e.target.value})}>{[8,12,16,20,24,28,32,40].map(n=><option key={n}>{n}</option>)}</select></label>}
    {primary}
    {!pro&&<button onClick={upgrade}>Engine presets · Pro</button>}{pro&&<Presets settings={settings} lines={lines} apply={s=>{update({...s.settings,lite:settings.lite});changeLines(Math.min(active?.max??5,s.lines));setMessage(s.name+" applied")}}/>}
    <details className="more-engine"><summary>More engine settings</summary>{more}<div className="hardware"><strong>Engine resources</strong><label>Hash memory (MB)<select value={settings.hash} onChange={e=>{const mb=+e.target.value;if(!pro&&mb>128){upgrade();return}update({...settings,hash:mb})}}>{[8,16,32,64,128,256,512,1024,2048,4096].filter(n=>n<=(active?.hashMax??1024)).map(n=><option key={n} value={n}>{n}{!pro&&n>128?' · Pro':''}</option>)}</select></label>
    {(active?.threads??1)>1&&<label>CPU threads<select disabled={(active?.threads??1)<=1} value={Math.min(settings.threads,active?.threads??1)} onChange={e=>update({...settings,threads:+e.target.value})}>{Array.from({length:Math.min(8,active?.threads??1)},(_,i)=><option key={i}>{i+1}</option>)}</select></label>}</div></details>
    {!isAndroid && <label>Add a single-thread Stockfish.js-compatible engine (.js + .wasm)
    <input type="file" multiple accept=".js,.wasm" disabled={busy} onChange={e=>{void install(Array.from(e.target.files??[]));e.target.value=''}}/></label>}
    {active && !active.native && <button onClick={async()=>{try{await removePack(active.name);removed(active.name);setMessage('Engine removed.')}catch{setMessage('Could not remove engine.')}}}>Remove selected engine</button>}
    {message&&<p role="status">{message}</p>}</>
}
