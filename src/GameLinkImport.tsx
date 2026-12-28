import {useEffect,useRef,useState} from 'react'
import {readClipboardText} from './android'
import {loadGameLink,parseGameLink} from './game-link'

export function GameLinkImport({busy,onImport,pastePgn}:{busy:boolean;onImport:(file:File)=>void;pastePgn:()=>void}) {
  const [url,setUrl]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const request=useRef<AbortController | undefined>(undefined)
  useEffect(()=>()=>{request.current?.abort();request.current=undefined},[])
  async function submit(){
    if(request.current || busy)return
    const controller=new AbortController()
    request.current=controller
    setLoading(true);setError('')
    const timer=setTimeout(()=>controller.abort(),18000)
    try {
      const file=await loadGameLink(parseGameLink(url),controller)
      if (!controller.signal.aborted) onImport(file)
    } catch(cause){
      if(request.current === controller && !controller.signal.aborted)
        setError(cause instanceof Error?cause.message:'Could not import this game.')
      else if(request.current === controller)setError('The request timed out. Try again or paste the PGN.')
    } finally {
      clearTimeout(timer)
      if(request.current === controller){request.current=undefined;setLoading(false)}
    }
  }
  return <form className="link-import" onSubmit={e=>{e.preventDefault();void submit()}}>
    <label>Game link<input autoFocus type="url" required value={url} disabled={loading} onChange={e=>setUrl(e.target.value)} placeholder="Paste a Lichess game link"/></label>
    <button type="button" disabled={loading} onClick={async()=>{try{setUrl((await readClipboardText()).trim());setError('')}catch{setError('Touch and hold the game link field and choose Paste.')}}}>Paste link from clipboard</button>
    {error && <p role="alert">{error}</p>}
    <div className="controls"><button type="button" onClick={pastePgn}>Paste PGN</button><button type="submit" className="dialog-primary" disabled={loading || busy}>{loading?'Fetching game…':'Import game'}</button></div>
  </form>
}
