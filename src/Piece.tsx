import {pieceImages} from './pieces'
const letters='KQRBNPkqrbnp'
export function Piece({code,style,board=false}:{code:string;style:string;board?:boolean}){
 if(board && style==='Blindfold')return null
 if(board && style==='Checkers')return <span aria-hidden className={'checker-disc '+(code===code.toUpperCase()?'white':'black')}/>
 if(style==='Classic type')return <span aria-hidden className={'type-piece '+(code===code.toUpperCase()?'ivory':'ebony')}>{'♚♛♜♝♞♟♚♛♜♝♞♟'[letters.indexOf(code)]}</span>
 return <img draggable={false} alt="" className={board?'board-piece':undefined} src={pieceImages[(code===code.toUpperCase()?'w':'b')+code.toUpperCase()]}/>
}
