import {makePgn} from 'chessops/pgn'
import {readGame} from './chess'

const fields=[['White','White'],['WhiteElo','White Elo'],['Black','Black'],['BlackElo','Black Elo'],['Event','Tournament'],['Site','Place'],['ECO','ECO'],['Round','Round'],['Date','Date']] as const
export type Details=Record<string,string>
export function readDetails(pgn:string){
  const headers=readGame(pgn).headers
  return Object.fromEntries([...fields.map(([key])=>[key,headers.get(key)?.replace(/^[?.]+$/,'')??'']),['Result',headers.get('Result')??'*']])
}
export function withDetails(pgn:string,details:Details){
  const game=readGame(pgn)
  for(const [key,raw] of Object.entries(details)){
    const value=raw.trim().replace(/[\r\n]+/g,' ')
    if(key==='Date' && value && !/^[\d?]{4}[.-][\d?]{2}[.-][\d?]{2}$/.test(value))throw Error('Enter the date as YYYY.MM.DD. Use ? for unknown digits.')
    if(value)game.headers.set(key,key==='Date'?value.replaceAll('-','.'):value)
    else if(['WhiteElo','BlackElo','ECO'].includes(key))game.headers.delete(key)
    else game.headers.set(key,key==='Date'?'????.??.??':'?')
  }
  return makePgn(game)
}
export function GameDetails({details,change}:{details:Details;change:(d:Details)=>void}){
  return <div className="tag-fields">{fields.map(([key,label])=><label key={key}>{label}<input value={details[key]??''} placeholder={key==='Date'?'YYYY.MM.DD':undefined} onChange={e=>change({...details,[key]:e.target.value})}/></label>)}<label>Result<select aria-label="Result" value={details.Result??'*'} onChange={e=>change({...details,Result:e.target.value})}>{['1-0','0-1','1/2-1/2','*'].map(r=><option key={r} value={r}>{r==='*'?'Ongoing':r==='1-0'?'1-0':r==='0-1'?'0-1':'½–½'}</option>)}</select></label></div>
}
