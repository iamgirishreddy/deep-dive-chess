import {previewInput} from './input-preview'
self.onmessage=async({data}:MessageEvent<Blob>)=>postMessage(await previewInput(data))
