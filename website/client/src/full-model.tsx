import {useState,useEffect} from 'react'
import {registerPlugin} from '@capacitor/core'
import {isAndroid} from './android'
type State={ready:boolean;busy:boolean;percent:number;error:string}
const plugin=registerPlugin<{status():Promise<State>;download():Promise<State>;stop():Promise<void>}>('FullModel')
export function useFullModel(open:boolean){
  const [state,set]=useState<State>({ready:!isAndroid,busy:false,percent:0,error:''})
  const failed=()=>set(s=>({...s,busy:false,error:'Could not reach the downloader. Reopen Engine Manager or restart the app.'}))
  useEffect(()=>{
    if(!isAndroid)return
    let live=true
    const refresh=()=>plugin.status().then(s=>{if(live)set(s)}).catch(()=>{if(live)failed()})
    void refresh()
    const timer=state.busy?setInterval(refresh,700):undefined
    document.addEventListener('visibilitychange',refresh)
    return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[open,state.busy])
  return {...state,start:()=>{set(s=>({...s,busy:true,error:'',percent:0}));void plugin.download().then(set).catch(failed)},stop:()=>void plugin.stop().catch(failed)}
}
export type Model=ReturnType<typeof useFullModel>
export function ModelControl({model:m}:{model:Model}){
  if(!isAndroid)return <small>Engine files load from this site when needed.</small>
  if(m.ready)return <div className="engine-entry"><strong>Stockfish 19 Full</strong><small role="status">Installed</small></div>
  return <div className="engine-entry">
    {(m.busy||m.error)&&<strong>Stockfish 19 Full</strong>}
    {m.busy?<><small>Keep the app open.</small><progress aria-label="Stockfish download" max={100} value={m.percent} style={{width:'100%'}}/>
      <button onClick={m.stop}>Cancel download · {m.percent}%</button></>:
      <button onClick={m.start}>{m.error?'Retry download':'Download Stockfish 19 Full'} · 99 MB</button>}
    {m.error&&<small role="alert">{m.error}</small>}
  </div>
}
