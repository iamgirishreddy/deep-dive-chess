import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export const isAndroid = Capacitor.getPlatform() === 'android'
export const pgnFiles = registerPlugin<{
  addListener(event: 'incoming', listener: () => void): Promise<PluginListenerHandle>
  fullscreen(options:{enabled:boolean}):Promise<void>
  powerState():Promise<{low:boolean}>
  openInstagram():Promise<void>
  openPgnMentor():Promise<void>
  exitStudy():Promise<void>
  feedback():Promise<void>
  takeIncoming(): Promise<{ name?: string; path?: string }>
  release(options: { path: string }): Promise<void>
  readClipboard():Promise<{text:string}>
  shareText(options:{text:string}):Promise<void>
  share(options:{name:string;content?:string;token?:string;size?:number}):Promise<void>
  beginExport():Promise<{token:string}>
  appendExport(options:{token:string;offset:number;content:string}):Promise<void>
  discardExport(options:{token:string}):Promise<void>
  save(options:{token:string;name:string;size:number}):Promise<{cancelled?:boolean;id?:string;bytes?:number}>
  pdfAction(options:{id:string;share:boolean}):Promise<void>
}>('PgnFiles')

export async function readIncoming() {
  const { name, path } = await pgnFiles.takeIncoming() ?? {}
  if (!path) return
  try {
    const response = await fetch(Capacitor.convertFileSrc(path))
    if (!response.ok) throw new Error('Unable to open the shared PGN.')
    return new File([await response.blob()], name ?? 'shared-game.pgn')
  } finally {
    await pgnFiles.release({ path })
  }
}

export async function saveAndroid(name:string,blob:Blob,signal?:AbortSignal,onPicker?:()=>void,shareGif=false){
  if(!blob.size)throw Error('The document is empty.')
  const {token}=await pgnFiles.beginExport()
  try{
    // Keep the ActivityResult request small even when Android saves the activity state.
    for(let offset=0;offset<blob.size;offset+=49152){
      signal?.throwIfAborted()
      const bytes=new Uint8Array(await blob.slice(offset,offset+49152).arrayBuffer())
      let raw=''
      for(let i=0;i<bytes.length;i+=4096)raw+=String.fromCharCode(...bytes.subarray(i,i+4096))
      await pgnFiles.appendExport({token,offset,content:btoa(raw)})
    }
    signal?.throwIfAborted()
    if(shareGif){await pgnFiles.share({name,token,size:blob.size});return}
    onPicker?.()
    const reply=await pgnFiles.save({name,token,size:blob.size})
    if(reply.cancelled)throw new DOMException('Save cancelled','AbortError')
    if(reply.bytes!==blob.size||name.endsWith('.pdf')&&!reply.id)throw Error('Unable to verify the saved file.')
    return reply.id
  }finally{await pgnFiles.discardExport({token}).catch(()=>{})}
}

export async function readClipboardText(){
  const value=isAndroid?(await pgnFiles.readClipboard()).text:await navigator.clipboard.readText()
  if(!value.trim())throw Error('Clipboard contains no text.')
  return value
}
