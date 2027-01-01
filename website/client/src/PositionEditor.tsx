import type {ScanActions} from './PageReview'
import {Photo} from './Photo'
import {BoardAxes} from './BoardAxes'
import {useState} from 'react'
import {parseFen, INITIAL_FEN} from 'chessops/fen'
import {Chess,isStandardMaterial,isImpossibleCheck} from 'chessops/chess'


import {flipPlacement} from './scan/fen'
import {Piece} from './Piece'

export function diagramCells(fen:string) {
  const rows=fen.trim().split(/\s+/)[0].split('/').map(row=>row.replace(/[1-8]/g,n=>'.'.repeat(+n)))
  return rows.length===8 && rows.every(row=>/^[prnbqkPRNBQK.]{8}$/.test(row)) ? rows.join('').split('') : []
}
export function positionIssue(fen:string){
  const cells=diagramCells(fen)
  const setup=parseFen(fen.trim())
  if(!cells.length || !setup.isOk || setup.value.remainingChecks || /[1-8]{2}/.test(fen.trim().split(/\s+/)[0]))
    return {malformed:true,reason:'Check the FEN or clear the board to start again.'}
  const white=cells.indexOf('K'),black=cells.indexOf('k')
  if(white<0 && black<0)return {reason:'Both kings are missing.'}
  if(white<0)return {reason:'White king is missing.'}
  if(black<0)return {reason:'Black king is missing.'}
  if(cells.lastIndexOf('K')!==white||cells.lastIndexOf('k')!==black)return {reason:'Keep one king of each colour.'}
  if(Math.abs(white%8-black%8)<=1&&Math.abs((white>>3)-(black>>3))<=1)return {reason:'The kings cannot be next to each other.'}
  if(/[Pp]/.test([...cells.slice(0,8),...cells.slice(-8)].join('')))return {reason:'Pawns cannot be on rank 1 or 8.'}
  const result=Chess.fromSetup(setup.value)
  if(!result.isOk)return {reason:'The side that just moved is in check. Check whose turn it is.'}
  if(!isStandardMaterial(result.value))return {reason:'Too many pieces for a standard game.'}
  if(isImpossibleCheck(result.value))return {reason:'This check cannot follow a legal move.'}
  return undefined
}

export function PositionEditor({startScan=false,actions,review,coordinates,initialFlipped,pro,initial,analyze,close,pieceStyle,message}:{startScan?:boolean;actions?:ScanActions;review?:boolean;coordinates:string;initialFlipped:boolean;pro:boolean;pieceStyle:string;message:string;initial:string;analyze:(fen:string,manual?:boolean)=>void;close:()=>void}) {
  const [fen,setFen]=useState(initial)
  const [scanning,scan]=useState(startScan)
  const [flipped,setFlipped]=useState(initialFlipped)
  const [brush,setBrush]=useState('P')
  const fields=fen.trim().split(/\s+/)
  const cells=diagramCells(fen)
  const issue=positionIssue(fen)
  const clean=fields.join(' ')
  const malformed=!!issue?.malformed
  const field=(index:number,value:string)=>{const next=[...fields];next[index]=value;setFen(next.join(' '))}
  function place(index:number) {
    cells[index]=cells[index]===brush?'.':brush
    const ranks=Array.from({length:8},(_,i)=>cells.slice(i*8,i*8+8).join('').replace(/\.+/g,run=>String(run.length)))
    field(0,ranks.join('/'))
  }
  if(scanning&&actions)return <Photo actions={actions} style={pieceStyle} close={()=>scan(false)} read={value=>{setFen(value);setFlipped(false);scan(false)}}/>
  return <><div className="dialog-heading"><h2>Edit board</h2>{!review&&<button onClick={()=>scan(true)}>Scan board</button>}</div><div className="dialog-body editor-body">
    <div className="board editor-board" data-coordinates={coordinates}>{cells.map((_,visual)=>{const i=flipped?63-visual:visual;const p=cells[i];return <button key={i} aria-label={'Edit '+'abcdefgh'[i%8]+(8-Math.floor(i/8))} onClick={()=>place(i)}>{coordinates==='Inside' && visual%8===0 && <small className="editor-rank">{8-Math.floor(i/8)}</small>}{coordinates==='Inside' && visual>=56 && <small className="editor-file">{'abcdefgh'[i%8]}</small>}{p!=='.' && <Piece code={p} style={pieceStyle} board/>}</button>})}<BoardAxes coordinates={coordinates} flipped={flipped}/></div>
    <div className="palette">{'KQRBNPkqrbnp.'.split('').map(p=><button key={p} aria-label={'Place '+p} aria-pressed={brush===p} onClick={()=>setBrush(p)}>{p==='.'?'Erase':<Piece code={p} style={pieceStyle}/>}</button>)}</div>
    <div className="controls"><button onClick={()=>setFlipped(!flipped)}>Flip board</button><button onClick={()=>field(0,flipPlacement(fields[0]))}>Rotate position 180°</button><button onClick={()=>setFen(INITIAL_FEN)}>Starting position</button><button onClick={()=>setFen('8/8/8/8/8/8/8/8 w - - 0 1')}>Clear board</button></div>
    <label>Side to move <select value={fields[1]} onChange={e=>field(1,e.target.value)}><option value="w">White</option><option value="b">Black</option></select></label>
    <details className="position-options"><summary>Position details and FEN</summary><label>FEN<textarea aria-label="FEN" value={fen} onChange={e=>setFen(e.target.value)}/></label><fieldset><legend>Castling rights</legend>{'KQkq'.split('').map((v,i)=><label key={v}><input type="checkbox" checked={fields[2]?.includes(v)??false} onChange={e=>field(2,'KQkq'.split('').filter(c=>c===v?e.target.checked:fields[2]?.includes(c)).join('')||'-')}/>{['White O-O','White O-O-O','Black O-O','Black O-O-O'][i]} </label>)}</fieldset>
    <div className="controls">{['En passant','Halfmove clock','Move number'].map((name,i)=><label key={name}>{name} <input size={4} value={fields[i+3]??''} onChange={e=>field(i+3,e.target.value)}/></label>)}</div>
    </details>{message && <p role="alert">{message}</p>} 
    </div><footer className="dialog-footer editor-footer">
      {issue && <small role="status">{issue.reason}{!review&&!malformed && ' Explore position only.'}</small>}
      <div className="editor-actions">
        <button onClick={close}>Cancel</button>
        {!review&&!malformed && <button className={issue?'dialog-primary':''} onClick={()=>analyze(clean,true)}>Explore position</button>}
        {!issue && <button className="dialog-primary" onClick={()=>analyze(clean)}>{review?'Apply changes':'Analyse Position'}</button>}
      </div>
    </footer></>
}
