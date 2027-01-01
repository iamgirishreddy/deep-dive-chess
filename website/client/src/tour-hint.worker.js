
self.onmessage = function(event) {
 const {size, path, nodeLimit, timeLimit} = event.data;
 const started = Date.now(); let nodes = 0, timedOut = false;
 const offsets = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
 const name=(r,c)=>String.fromCharCode(97+c)+(size-r);
 const coords=s=>({r:size-Number(s.slice(1)),c:s.charCodeAt(0)-97});
 const targets=s=>{const p=coords(s),out=[];for(const [dr,dc] of offsets){const r=p.r+dr,c=p.c+dc;if(r>=0&&r<size&&c>=0&&c<size)out.push(name(r,c));}return out;};
 const initialLength=path.length; const visited=new Set(path); let solution=null;
 function search(current){
  if(visited.size===size*size){solution=path.concat();return true;}
  if(++nodes>nodeLimit || Date.now()-started>timeLimit){timedOut=true;return false;}
  const options=targets(current).filter(s=>!visited.has(s)).map(s=>({s,degree:targets(s).filter(n=>!visited.has(n)).length})).sort((a,b)=>a.degree-b.degree);
  for(const option of options){visited.add(option.s);path.push(option.s);if(search(option.s))return true;path.pop();visited.delete(option.s);if(timedOut)return false;}
  return false;
 }
 const ok=search(path[path.length-1]);
 if(ok) self.postMessage({result:'found', path:solution, next:solution[initialLength], nodes});
 else if(timedOut) self.postMessage({result:'limited', nodes});
 else self.postMessage({result:'impossible', nodes});
};