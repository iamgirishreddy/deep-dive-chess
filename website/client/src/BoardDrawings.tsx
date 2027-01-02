import {useId,useLayoutEffect,useRef,useState,type PointerEvent} from 'react'
import {ChildNode,makeComment,makePgn,parseComment,type CommentShape} from 'chessops/pgn'
import {positionAt,readGame,type Path} from './chess'

export type {CommentShape}
export function savedShapes(comments:string[]=[]){
  return comments.flatMap(comment=>parseComment(comment).shapes)
}
export function withShapes(pgn:string,path:Path,shapes:CommentShape[]){
  const game=readGame(pgn),node=positionAt(game,path).node
  const owner:{comments?:string[]}=node instanceof ChildNode?node.data:game
  const comments=(owner.comments??[]).map(comment=>comment.replace(/\[%(?:csl|cal)\s(?:[RGYB][a-h][1-8](?:[a-h][1-8])?,?)+\]/g,'').trim()).filter(Boolean)
  if(shapes.length)comments.push(makeComment({shapes}))
  owner.comments=comments
  return makePgn(game)
}
const colors={green:'#08794e',red:'#c03847',blue:'#2567ae',yellow:'#b78415'}
export type DrawColour='green'|'red'|'yellow'
function point(square:number,flipped:boolean){
  const x=square%8,y=7-Math.floor(square/8)
  return [(flipped?7-x:x)+0.5,(flipped?7-y:y)+0.5]
}
export function BoardDrawings({look,shapes,flipped,enabled,change,transient=false,colour='green',best,others,onlyStrongMove=false}:{transient?:boolean;look?:string;shapes:CommentShape[];flipped:boolean;enabled:boolean;colour?:DrawColour;best?:string;others?:string[];onlyStrongMove?:boolean;change:(shapes:CommentShape[])=>void}){
  const [drag,setDrag]=useState<CommentShape>()
  const layer=useRef<SVGSVGElement>(null)
  const rectCache=useRef<DOMRect|undefined>(undefined)
  function square(event:{clientX:number;clientY:number}){
    const rect=rectCache.current??layer.current!.getBoundingClientRect()
    const x=Math.floor((event.clientX-rect.left)*8/rect.width),y=Math.floor((event.clientY-rect.top)*8/rect.height)
    if(x<0||x>7||y<0||y>7)return undefined
    return flipped?(7-x)+8*y:x+8*(7-y)
  }
  const latest=useRef({shapes,change})
  latest.current={shapes,change}
  useLayoutEffect(()=>{
    const board=layer.current?.parentElement
    if(!board)return
    let start:number|undefined,pointer:number|undefined
    let pen=colour,prior:number|undefined
    const prevent=(e:Event)=>e.preventDefault()
    const puzzleRoom=transient&&!enabled&&board.closest('.puzzle96')
      ?board.closest<HTMLElement>('.room80'):null
    function clearBeside(e:MouseEvent){
      const target=e.target
      if(e.button!==0||!latest.current.shapes.length||!(target instanceof Element))return
      if(board?.contains(target)||target.closest('button,a,select,input,textarea,summary,dialog,[role=separator],.panel96,.bar80'))return
      latest.current.change([])
    }
    puzzleRoom?.addEventListener('click',clearBeside)
    board.addEventListener('contextmenu',prevent)
    function down(e:globalThis.PointerEvent){
      if(transient&&!enabled&&e.button===0&&latest.current.shapes.length)latest.current.change([])
      if(e.pointerType!=='mouse'||e.button!==2)return
      rectCache.current=layer.current!.getBoundingClientRect()
      pen=e.shiftKey?'red':e.ctrlKey?'yellow':colour
      prior=start=square(e)
      if(start===undefined)return
      e.preventDefault();pointer=e.pointerId;board!.setPointerCapture(pointer)
      setDrag({from:start,to:start,color:pen})
    }
    function move(e:globalThis.PointerEvent){
      if(start===undefined||pointer!==e.pointerId)return
      const to=square(e)
      if(to===prior)return;prior=to;setDrag(to===undefined?undefined:{from:start,to,color:pen})
    }
    function cancel(){rectCache.current=undefined;start=undefined;pointer=undefined;setDrag(undefined)}
    function up(e:globalThis.PointerEvent){
      if(start===undefined||pointer!==e.pointerId)return
      const from=start,to=square(e)
      cancel()
      if(to===undefined)return
      const {shapes,change}=latest.current
      const match=(s:CommentShape)=>s.from===from && s.to===to
      change(shapes.some(match)?shapes.filter(s=>!match(s)):[...shapes,{color:pen,from,to}])
    }
    function touched(event:TouchEvent){if(event.touches.length>1)cancel()}
    document.addEventListener('touchstart',touched,{capture:true,passive:true})
    board.addEventListener('pointerdown',down)
    board.addEventListener('pointermove',move)
    board.addEventListener('pointerup',up)
    board.addEventListener('pointercancel',cancel)
    board.addEventListener('lostpointercapture',cancel)
    return ()=>{
      document.removeEventListener('touchstart',touched,true)
      puzzleRoom?.removeEventListener('click',clearBeside)
      board.removeEventListener('contextmenu',prevent)
      board.removeEventListener('pointerdown',down);board.removeEventListener('pointermove',move)
      board.removeEventListener('pointerup',up);board.removeEventListener('pointercancel',cancel)
      board.removeEventListener('lostpointercapture',cancel)
    }
  },[flipped,colour,enabled,transient])
  return <svg ref={layer} className="drawing-layer" aria-hidden="true" data-enabled={enabled} viewBox="0 0 8 8"
    onPointerDown={event=>{
      rectCache.current=layer.current!.getBoundingClientRect();const from=square(event)
      if(!event.isPrimary || event.button!==0 || from===undefined)return
      event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);setDrag({color:colour,from,to:from})
    }}
    onPointerMove={event=>{const to=square(event);if(event.isPrimary && drag && to!==undefined && to!==drag.to)setDrag({...drag,to})}}
    onPointerUp={event=>{
      if(event.button!==0 || !event.isPrimary || !drag)return
      const to=square(event);rectCache.current=undefined;setDrag(undefined)
      if(to===undefined)return
      const match=(shape:CommentShape)=>shape.from===drag.from && shape.to===to
      change(shapes.some(match)?shapes.filter(shape=>!match(shape)):[...shapes,{...drag,to}])
    }} onPointerCancel={()=>setDrag(undefined)} onLostPointerCapture={()=>setDrag(undefined)}>
    {best && others?.map((uci,i)=>uci!==best && <Suggestion key={i} uci={uci} flipped={flipped} onlyStrongMove={false} rank={i+2}/>)}
    {best&&<Suggestion look={look} uci={best} flipped={flipped} onlyStrongMove={onlyStrongMove}/>}
    {[...shapes,...(drag?[drag]:[])].map((shape,i)=>{
      const [x,y]=point(shape.from,flipped),[endX,endY]=point(shape.to,flipped)
      if(shape.from===shape.to)return <circle key={i} cx={x} cy={y} r=".4" fill="none" stroke={colors[shape.color]} strokeWidth=".09"/>
      const length=Math.hypot(endX-x,endY-y),angle=Math.atan2(endY-y,endX-x)*180/Math.PI
      return <path key={i} transform={`translate(${x} ${y}) rotate(${angle})`} fill={colors[shape.color]} d={`M0 -.065 H${length-.32} V-.18 L${length} 0 L${length-.32} .18 V.065 H0 Z`}/>
    })}
  </svg>
}

export function Suggestion({uci,flipped,onlyStrongMove,look='auto',rank=1}:{look?:string;rank?:number;uci:string;flipped:boolean;onlyStrongMove:boolean}){
  const id='arrow'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
  if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci))return null
  const square=(offset:number)=>uci.charCodeAt(offset)-97+(Number(uci[offset+1])-1)*8
  const [x,y]=point(square(0),flipped),[endX,endY]=point(square(2),flipped)
  const length=Math.hypot(endX-x,endY-y)
  if(!length)return null
  const angle=Math.atan2(endY-y,endX-x)*180/Math.PI
  const style=rank>1?'precision':look==='auto'?(onlyStrongMove?'gradient':'minimal'):look
  const short=length<1.1
  const tip=length-(short?.245:.30), start=short?.24:.30
  const color=onlyStrongMove?'var(--critical,#1545ff)':rank===1?'#007e5a':rank===2?'#ad5c00':'#6634ad'
  const head=short?.19:rank>1?.205:.265
  const neck=tip-head,wing=head*.61
  const width=rank>1?.061:style==='precision'?.077:onlyStrongMove?.122:.107
  const shaft='M'+start+' 0 H'+tip
  const chevron='M'+neck+' '+(-wing)+' L'+tip+' 0 L'+neck+' '+wing
  const solid='M'+start+' '+(-width/2)+' H'+(neck+.04)+' Q'+(neck+.09)+' '+(-width/2)+' '+neck+' '+(-wing+.03)+' Q'+(neck-.02)+' '+(-wing-.02)+' '+(neck+.036)+' '+(-wing+.01)+' L'+(tip-.01)+' -.023 Q'+(tip+.034)+' 0 '+(tip-.01)+' .023 L'+(neck+.036)+' '+(wing-.01)+' Q'+(neck-.02)+' '+(wing+.02)+' '+neck+' '+(wing-.03)+' Q'+(neck+.09)+' '+(width/2)+' '+(neck+.04)+' '+(width/2)+' H'+start+' a'+width/2+' '+width/2+' 0 0 1 0 '+(-width)+' Z'
  const precise=style==='precision'
  const dash=rank>1&&!short?'.29 .14':undefined
  return <g className="engine-suggestion" pointerEvents="none" transform={`translate(${x} ${y}) rotate(${angle})`} strokeLinecap="round" strokeLinejoin="round">
    {style==='gradient'&&<defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={start} x2={tip} y1="0" y2="0">
      <stop stopColor={color} stopOpacity=".58"/><stop offset=".68" stopColor={color}/><stop offset="1" stopColor={color}/>
    </linearGradient></defs>}
    {onlyStrongMove&&<g className="arrow-halo" fill="none" stroke={color}>
      {[.19,.11,.055].map(pad=><path key={pad} d={precise?shaft+' '+chevron:solid} strokeWidth={precise?width+pad:pad} opacity=".38"/>)}
    </g>}
    {precise?<g stroke={color} strokeWidth={width} fill="none"><path d={shaft} strokeDasharray={dash}/><path d={chevron}/></g>:
      <path d={solid} fill={style==='gradient'?'url(#'+id+')':color} opacity={onlyStrongMove?1:.9}/>}
  </g>
}
