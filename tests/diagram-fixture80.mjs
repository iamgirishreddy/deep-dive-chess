import {readFileSync,writeFileSync} from 'node:fs'
const pieces=Object.fromEntries([...readFileSync('src/pieces.ts','utf8').matchAll(/"([wb]\w)": "(data:[^"]+)"/g)].map(m=>[m[1],m[2]]))
const rows=['8','4P3','3P4','2P5','1P6','5P2'].map(row=>[0,'4k3/8/8/8/'+row+'/8/8/4K2R'])
let html='<style>body{display:grid;width:1100px;margin:0;grid-template-columns:auto auto;gap:60px;padding:60px}div{display:grid;grid-template-columns:repeat(8,64px);border:4px solid #222;width:512px}span,img{width:64px;height:64px}</style>'
for(const [,fen] of rows){
 const cells=fen.split(' ')[0].replaceAll('/','').replace(/[1-8]/g,n=>'.'.repeat(+n))
 html+='<div>'+[...cells].map((p,i)=>'<span style="background:'+((i%8+(i>>3))%2?'#ccc':'white')+'">'+(p==='.'?'':'<img src="'+pieces[(p===p.toUpperCase()?'w':'b')+p.toUpperCase()]+'">')+'</span>').join('')+'</div>'
}
writeFileSync('/tmp/six80.html',html)
