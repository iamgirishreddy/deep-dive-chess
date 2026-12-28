import type {BoardCorners,GrayImage} from './detect'

// Connected ink regions on a reduced page. Keep square frames and shaded
// checkerboards, ignoring captions, lines of text and nested regions.
export function frames(img:GrayImage){
 const step=Math.max(1,Math.ceil(Math.max(img.width,img.height)/1050))
 const w=Math.floor(img.width/step),h=Math.floor(img.height/step)
 const ink=new Uint8Array(w*h),queue=new Int32Array(w*h)
 for(let y=0;y<h*step;y++)for(let x=0;x<w*step;x++){
  if(img.data[y*img.width+x]<145)ink[Math.floor(y/step)*w+Math.floor(x/step)]=1
 }
 const boxes:BoardCorners[]=[]
 for(let i=0;i<ink.length;i++){
  if(!ink[i])continue
  let l=w,r=0,t=h,b=0,end=1
  queue[0]=i;ink[i]=0
  for(let k=0;k<end;k++){
   const index=queue[k],x=index%w,y=Math.floor(index/w)
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)
    for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++){
     const j=v*w+u
     if(ink[j]){ink[j]=0;queue[end++]=j}
    }
  }
  const size=r-l
  if(size<Math.max(94/step,Math.min(w,h)*.125)||Math.abs(size-b+t)>size*.08||end<3*size)continue
  const box={x0:l*step,y0:t*step,x1:(r+1)*step,y1:(b+1)*step}
  if(!boxes.some(a=>a.x0<=box.x0&&a.y0<=box.y0&&a.x1>=box.x1&&a.y1>=box.y1))boxes.push(box)
 }
 return boxes.sort((a,b)=>Math.abs(a.y0-b.y0)<(a.y1-a.y0)*.35?a.x0-b.x0:a.y0-b.y0)
}
