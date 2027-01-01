import {registerPlugin} from '@capacitor/core'
import {isAndroid} from './android'
import type {GameRow} from './library'
import {runBatch,type BatchStatus} from './batch-runner'
const native=registerPlugin<{consumeReport():Promise<{id?:string}>;addListener(name:string,fn:()=>void):Promise<{remove():Promise<void>}>;start():Promise<void>;status():Promise<{alive:boolean}>}>('BatchAnalysis')
const stateKey='analysis-service-state',requestKey='analysis-service-request',stopKey='analysis-service-pause'
type State=BatchStatus&{key:string;id:string}
let launching=false
let local:State|undefined,controller:AbortController|undefined
declare global {interface Window {AnalysisHost?:{ready?:(id:string)=>void;finish:()=>void;progress:(message:string)=>void}}}
function read():State|undefined{
 if(!isAndroid&&!window.AnalysisHost)return local
 try{return JSON.parse(localStorage.getItem(stateKey)||'null')||undefined}catch{return}
}
function publish(state:State){
 local=state
 if(isAndroid||window.AnalysisHost)localStorage.setItem(stateKey,JSON.stringify(state))
 window.dispatchEvent(new Event(stateKey))
}
export function activeBatch(key:string){const s=read();return s?.key===key?s:undefined}
export function subscribeBatch(key:string,fn:(s:State)=>void){
 const notify=()=>{const s=activeBatch(key);if(s)fn(s)}
 const storage=(e:StorageEvent)=>{if(e.key===stateKey)notify()}
 window.addEventListener(stateKey,notify);window.addEventListener('storage',storage)
 notify()
 return ()=>{window.removeEventListener(stateKey,notify);window.removeEventListener('storage',storage)}
}
type Request={state:State;games:GameRow[]}
async function execute({state,games}:Request){
 const token=new AbortController();controller=token
 const stop=()=>{if(localStorage.getItem(stopKey)===state.id)token.abort()}
 window.addEventListener('storage',stop);stop()
 const systemPause=()=>token.abort()
 window.addEventListener('pause-service',systemPause)
 let lastNotice=0
 try{
  const completedId=await runBatch(state.key,games,token,change=>{
   Object.assign(state,change);publish(state)
   if(Date.now()-lastNotice>3000){lastNotice=Date.now();window.AnalysisHost?.progress(state.message)}
  })
  if(completedId)window.AnalysisHost?.ready?.(completedId)
 }finally{
  publish({...state,running:false});controller=undefined;window.removeEventListener('storage',stop);window.removeEventListener('pause-service',systemPause)
  window.AnalysisHost?.finish()
 }
}
export async function startBatch(key:string,games:GameRow[],completed:number){
 if(!games.length||games.length>50)throw Error('Select 1 to 50 games.')
 await navigator.locks.request('batch-launch',async()=>{
  if(read()?.running&&(!isAndroid||(await native.status()).alive))throw Error('Another analysis is running. Open its report to pause it.')
  const state={key,id:crypto.randomUUID(),completed,estimate:'',message:'Starting analysis…',running:true}
  publish(state)
  if(isAndroid){
   try{launching=true;localStorage.setItem(requestKey,JSON.stringify({state,games}));await native.start()}catch(e){publish({...state,running:false,message:String(e)});throw e}finally{launching=false}
  }else void execute({state,games})
 })
}
export function clearBatchStatus(key:string){
 if(read()?.key!==key)return
 local=undefined
 if(isAndroid)localStorage.removeItem(stateKey)
}
export function pauseBatch(key:string){
 const state=activeBatch(key);if(!state)return
 localStorage.setItem(stopKey,state.id);controller?.abort()
}
export async function serviceMain(){
 try{const request=JSON.parse(localStorage.getItem(requestKey)||'null');if(!request)throw Error('Missing analysis request');await execute(request)}
 catch(e){const s=read();if(s)publish({...s,running:false,message:String(e)});window.AnalysisHost?.finish()}
}
export async function reconnectBatch(){
 if(!isAndroid||launching)return
 const state=read()
 if(state?.running&&!(await native.status()).alive&&read()?.id===state.id)publish({...state,running:false,message:'Interrupted · resume from the last saved move'})
}

export function listenForReport(open:(id:string)=>void){
 if(!isAndroid)return ()=>{}
 let live=true
 const consume=async()=>{if(live){const {id}=await native.consumeReport();if(id&&live)open(id)}}
 const listener=native.addListener('reportTap',()=>void consume()).then(async sub=>{await consume();return sub})
 return ()=>{live=false;void listener.then(s=>s.remove())}
}
