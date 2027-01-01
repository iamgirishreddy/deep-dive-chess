import {useState} from 'react'
import {defaults,type SearchSettings} from './search-settings'
type Setup={name:string;settings:SearchSettings;lines:number}
export function Presets({settings,lines,apply}:{settings:SearchSettings;lines:number;apply:(s:Setup)=>void}){
  const [name,setName]=useState('')
  const [saved,save]=useState<Setup[]>(()=>JSON.parse(localStorage.getItem('enginePresets')||'[]'))
  const deviceDefaults={...defaults,lite:settings.lite}
  const builtins:Setup[]=[{name:'Quick Review',settings:{...deviceDefaults,seconds:5},lines:1},{name:'Deep Analysis',settings:{...deviceDefaults,seconds:120},lines:1},{name:'Compare 3 Lines',settings:deviceDefaults,lines:3}]
  return <details className="engine-presets"><summary>Engine presets</summary><div className="preset-list">{[...builtins.filter(b=>!saved.some(s=>s.name===b.name)),...saved].map(s=><button key={s.name} onClick={()=>apply(s)}>{s.name}</button>)}
  </div>{saved.length>0&&<button onClick={()=>{save([]);localStorage.removeItem('enginePresets');setName('')}}>Clear saved presets</button>}<label>Preset name<input value={name} maxLength={48} onChange={e=>setName(e.target.value)}/></label><button disabled={!name.trim()} onClick={()=>{const next=[...saved.filter(s=>s.name!==name.trim()),{name:name.trim(),settings,lines}];localStorage.setItem('enginePresets',JSON.stringify(next));save(next);setName('')}}>Save current setup</button></details>
}
