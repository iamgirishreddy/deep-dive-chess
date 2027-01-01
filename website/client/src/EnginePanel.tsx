import {ControlIcon} from './ControlIcon'
import {useEffect} from 'react'
import type {EnginePack} from './engines'
import {useEngine} from './engine'
import {EngineLine} from './EngineLine'

import type {SearchSettings} from './search-settings'
interface Props {
  compare:boolean
  onBest:(suggestion?:{fen:string;uci:string;others:string[];onlyStrongMove:boolean})=>void
  settings:SearchSettings
  fullUrl?:string
  fen: string
  paused?: boolean
  enabled: boolean
  lines: number
  pack?: EnginePack
  onSettings: () => void
  onToggle: () => void
  onLines: (count:number) => void
  onMove: (uci:string) => void
}

export function EnginePanel({paused,compare,onBest,fen,enabled,lines,pack,settings,fullUrl,onSettings,onToggle,onLines,onMove}:Props){
  const {result,lite,deeper,fallback}=useEngine(fen,enabled,lines,settings,pack,fullUrl,compare)
  const best=result?.best
  const second=result?.moves?.[1],third=result?.moves?.[2]
  useEffect(()=>{
    onBest(best?{fen,uci:best,others:second?[second,...(third?[third]:[])]:[],onlyStrongMove:!!result?.onlyStrongMove}:undefined)
    return ()=>onBest(undefined)
  },[fen,best,second,third,result?.onlyStrongMove,onBest])
  const engineName=pack?'Engine':'Stockfish'
  return <section className="card engine-pane" aria-label="Engine analysis">
    {enabled && <div style={{visibility:result?.share===undefined?'hidden':'visible'}} className="eval-meter" role="meter" aria-label="Engine advantage"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(result?.share??50)} aria-valuetext={result?.text.split(' · ')[0]}>
      <span style={{width:(result?.share??50)+'%'}}/>
    </div>}
    <div className="engine-bar">
      <button aria-label="Analysis engine settings" onClick={onSettings}><ControlIcon name="menu"/></button>
      <strong title={pack?.name??(lite?'Stockfish 19 Lite':'Stockfish 19')}>{paused?'Low battery':pack?.native?'Leela':pack?.name??(lite?'SF 19 Lite':'SF 19')}</strong>
      <button disabled={!fen} aria-label={paused?'Stop analysis paused for low battery':engineName+(enabled?' on':' off')} title={paused?'Stop paused analysis':enabled?'Stop analysis':'Start analysis'} aria-pressed={enabled||paused} onClick={onToggle}><ControlIcon name={enabled||paused?'stop':'play'}/></button>
      <button aria-label="Fewer lines" disabled={lines<=1} onClick={()=>onLines(lines-1)}>−</button>
      <small>{lines} {lines===1?'line':'lines'}</small>
      <button aria-label="More lines" disabled={lines>=Math.min(5,pack?.max??5)} onClick={()=>onLines(lines+1)}>+</button>
    </div>
    {enabled && fallback && <small role="status">Full unavailable. Using Lite for this session.</small>}
    {enabled && <div className="evaluation" style={{height:`min(calc(${lines} * 32px + 4px), 24dvh, 180px)`}}>{result?.moves
      ? result.text.split('\n').map((line,index)=><EngineLine key={index} line={line} play={()=>onMove(result.moves![index])}/>)
      : result?.text || (fen?'Analyzing…':'Position unavailable.')}</div>}
    {enabled && (result?.depth||result?.done) ? <div className="search-progress"><small>{result?.depth ? "Depth "+result.depth : ""}{result?.done?' · Complete':''}</small>{result?.done && result.moves && <button onClick={deeper}>Go deeper</button>}</div> : null}
  </section>
}
