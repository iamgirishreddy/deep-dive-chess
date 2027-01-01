export function BoardAxes({coordinates,flipped}:{coordinates:string;flipped:boolean}){
  if(coordinates==='Inside')return null
  const sides=coordinates==='Four sides'?['left','bottom','right','top']:['left','bottom']
  return <>{sides.map(side=>{
    const vertical=side==='left'||side==='right'
    const labels=vertical?(flipped?'12345678':'87654321'):(flipped?'hgfedcba':'abcdefgh')
    return <div key={side} className={'axis '+(vertical?'ranks ':'files ')+side} aria-hidden>{[...labels].map(v=><span key={v}>{v}</span>)}</div>
  })}</>
}
