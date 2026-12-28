import {registerPlugin,type PluginListenerHandle} from '@capacitor/core'
import type {EnginePort,EnginePack} from './engines'
export type LeelaState={available:boolean;busy:boolean;installed:boolean;percent:number}
export const leela=registerPlugin<{
 status():Promise<LeelaState>
 install():Promise<void>
 cancel():Promise<void>
 remove():Promise<void>
 command(args:{id:string;text:string}):Promise<void>
 addListener(name:'output',fn:(event:{id:string;line:string})=>void):Promise<PluginListenerHandle>
}>('Leela')
export const lc:EnginePack={name:'Leela Chess Zero',max:3,native:'lc0'}
export function startLeela(line:(s:string)=>void,fail:(reason?:string)=>void):EnginePort{
 const id=crypto.randomUUID()
 let live=true
 const listener=leela.addListener('output',e=>{
   if(live&&e.id===id){
    if(e.line==='failed')fail('Leela stopped')
    else line(e.line)
   }
 })
 let chain=listener.then(()=>{}).catch(()=>{if(live)fail()})
 return {
  send(text){
   chain=chain.then(async()=>{if(live)await leela.command({id,text})}).catch(()=>{if(live)fail()})
  },
  close(){
   if(!live)return
   live=false
   void listener.then(h=>h.remove()).catch(()=>{})
   void leela.command({id,text:'quit'}).catch(()=>{})
  }
 }
}
