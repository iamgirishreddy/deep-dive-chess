import {startLeela} from './leela'
import {openDB} from 'idb'
export type EnginePack={name:string;max:number;threads?:number;hashMax?:number}&({native:'lc0'}|{native?:undefined;js:File;wasm:File})
const db=openDB('pocket-pgn-engines',1,{upgrade(db){db.createObjectStore('packs')}})
export async function packs():Promise<EnginePack[]> {return (await db).getAll('packs')}
export async function savePack(pack:EnginePack){await (await db).put('packs',pack,pack.name)}
export interface EnginePort {send:(s:string)=>void;close:()=>void}

// Local engines run on an opaque origin. Only UCI strings cross the private port.
export function launch(pack:EnginePack|undefined,line:(s:string)=>void,fail:(reason?:string)=>void,full=false,fullUrl?:string):EnginePort {
  if(pack?.native==='lc0')return startLeela(line,fail)
  if(!pack&&!full&&window.AnalysisHost){
    // Resolve assets on the service document, where Android serves APK assets.
    const pending:string[]=[],urls:string[]=[]
    const loading=new AbortController()
    let worker:Worker|undefined
    async function asset(file:string,type:string){
      const response=await fetch(new URL('engine/'+file,document.baseURI),{signal:loading.signal})
      if(!response.ok)throw Error(file+' returned '+response.status)
      const bytes=await response.arrayBuffer()
      loading.signal.throwIfAborted()
      const url=URL.createObjectURL(new Blob([bytes],{type}));urls.push(url);return url
    }
    void (async()=>{
      const js=await asset('stockfish.js','application/javascript')
      const wasm=await asset('stockfish.wasm','application/wasm')
      loading.signal.throwIfAborted()
      worker=new Worker(js+'#'+encodeURIComponent(wasm))
      worker.onmessage=e=>{if(typeof e.data==='string')line(e.data)}
      worker.onerror=e=>fail(e.message||'Background Stockfish worker stopped')
      for(const msg of pending)worker.postMessage(msg)
      pending.length=0
    })().catch(e=>{if(!loading.signal.aborted)fail('Background Stockfish startup: '+String(e))})
    return {send:msg=>{if(worker)worker.postMessage(msg);else pending.push(msg)},close:()=>{
      loading.abort();worker?.terminate();pending.length=0;for(const url of urls)URL.revokeObjectURL(url)
    }}
  }
  if(!pack){
    const worker=new Worker(new URL(full?(fullUrl??'engine/stockfish-19-single.js'):'engine/stockfish.js',document.baseURI))
    worker.onmessage=e=>{if(typeof e.data==='string')line(e.data)}
    worker.onerror=e=>fail(e.message||'Stockfish worker stopped')
    return {send:s=>worker.postMessage(s),close:()=>worker.terminate()}
  }
  const frame=document.createElement('iframe')
  frame.hidden=true
  frame.sandbox.add('allow-scripts')
  const channel=new MessageChannel()
  channel.port1.onmessage=e=>typeof e.data==='string'?line(e.data):fail()
  frame.onload=()=>frame.contentWindow?.postMessage({js:pack.js,wasm:pack.wasm},'*',[channel.port2])
  frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src blob:"><script>
    onmessage=e=>{
      if(e.source!==parent)return;
      onmessage=null;
      const port=e.ports[0];
      try{
        const js=URL.createObjectURL(new Blob([e.data.js],{type:'text/javascript'}));
        const wasm=URL.createObjectURL(new Blob([e.data.wasm],{type:'application/wasm'}));
        const w=new Worker(js+'#'+encodeURIComponent(wasm));
        w.onmessage=e=>{if(typeof e.data==='string')port.postMessage(e.data)};
        w.onerror=()=>port.postMessage(null);
        port.onmessage=e=>w.postMessage(e.data);
      }catch{port.postMessage(null)}
    }
  </script>`
  document.body.append(frame)
  return {send:s=>channel.port1.postMessage(s),close:()=>{channel.port1.close();frame.remove()}}
}
export function validate(js:File,wasm:File):Promise<EnginePack>{
  return new Promise((resolve,reject)=>{
    let name='',max=1,threads=1,hashMax=0,ready=false
    const done=(error?:string)=>{clearTimeout(timer);port.close();if(error)reject(Error(error));else resolve({name,max,threads,hashMax,js,wasm})}
    const port=launch({js,wasm,name:'',max},s=>{
      if(s.startsWith('id name ')) name=s.slice(8).trim().slice(0,120)
      const option=s.match(/^option name MultiPV type spin .* max (\d+)/i)
      const threadOption=s.match(/^option name Threads type spin .* max (\d+)/i)
      const hashOption=s.match(/^option name Hash type spin .* max (\d+)/i)
      if(hashOption)hashMax=Number(hashOption[1])
      if(threadOption)threads=Number(threadOption[1])
      if(option)max=Math.max(1,Number(option[1]))
      if(s==='uciok'){port.send('isready')}
      if(s==='readyok' && !ready){ready=true;port.send('position startpos');port.send('go depth 1')}
      if(ready && /^bestmove [a-h][1-8][a-h][1-8]/.test(s) && name)done()
    },()=>done('Unable to start this engine package.'))
    const timer=setTimeout(()=>done('Engine did not complete its compatibility test.'),15000)
    port.send('uci')
  })
}

export async function removePack(name:string){await (await db).delete('packs',name)}
