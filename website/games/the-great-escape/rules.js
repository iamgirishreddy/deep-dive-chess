'use strict'
// On this scrolling board, increasing rank means heading towards the pass.
const names={K:'King',N:'Knight',B:'Bishop',R:'Rook',Q:'Queen',P:'Pawn'}
const lessons={K:'One square in any direction.',N:'Jump two squares and one across.',B:'Stay on your colour. Move diagonally.',R:'Move straight along a rank or file.',Q:'Move straight or diagonally.',P:'Move ahead one. Capture diagonally. Two steps allowed on your first move.'}
const stages=[
 ['Saffron Bay','Pawn diagonals','Pawns attack diagonally towards you. Walk past their sides.','PPPPPP',.68],
 ['Violet Ridge','Bishop lines','Follow the diagonal back to the bishop. Pieces block its ray.','PBPBPBP',.79],
 ['Lantern Cliffs','Knight forks','Knights jump over cover. Count two and one.','PNPBNPNP',.91],
 ['Emerald Reach','Rook files','A rook sees down an open file. Use blockers.','RPNBRPNBP',1.02],
 ['Frost Pass','Queen pressure','Combine straight and diagonal threats. Check every capture.','PBPQPPNP',1.12],
 ['Crown Summit','Mixed defences','A tempting capture may expose a rook or bishop behind it.','BNPQRPPNPP',1.24]
]
const end=18, file=s=>s%8,rank=s=>Math.floor(s/8),sq=(x,y)=>8*y+x
function reach(t,a,b,men,enemy=false){
 if(a===b||b<0||b>=8*(end+1))return false
 const dx=file(b)-file(a),dy=rank(b)-rank(a),x=Math.abs(dx),y=Math.abs(dy)
 if(t==='P')return enemy?dy===-1&&x===1:men.has(b)?dy===1&&x===1:x===0&&(dy===1||dy===2&&rank(a)===0&&!men.has(a+8))
 if(t==='K')return Math.max(x,y)===1
 if(t==='N')return x*y===2
 if(!(x===y&&t!=='R'||(!x||!y)&&t!=='B'))return false
 const step=Math.sign(dx)+Math.sign(dy)*8
 for(let i=a+step;i!==b;i+=step)if(men.has(i))return false
 return true
}
function danger(b,men){
 for(const [i,t] of men)if(i!==b&&reach(t,i,b,men,true))return i
 return -1
}
function moveList(piece,pos,men){
 const out=[]
 for(let i=0;i<8*(end+1);i++)if(reach(piece,pos,i,men))out.push([i,danger(i,men)])
 return out
}
function route(piece,pos,men,seen=new Set()){
 if(rank(pos)===end)return [pos]
 const key=pos+':'+[...men.keys()]
 if(seen.has(key)||seen.size>450)return null
 seen.add(key)
 for(const [i,d] of moveList(piece,pos,men).filter(([i,d])=>d<0&&rank(i)>=rank(pos)&&rank(i)<=rank(pos)+4).sort(([a],[b])=>rank(b)-rank(a))){
  const next=new Map(men);next.delete(i)
  const path=route(piece,i,next,seen)
  if(path)return [pos,...path]
 }
 return null
}
if(typeof module!=='undefined')module.exports={route,rank,reach,danger,stages,names}
