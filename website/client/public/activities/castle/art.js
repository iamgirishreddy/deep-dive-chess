const $=id=>document.getElementById(id),sky=$('sky')
let g=sky.getContext('2d')
let ctx=g,W,H,back,seed=42
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function blob(x,y,r,c,h=r){for(let j=-h;j<=h;j++){let a=Math.round(Math.sqrt(1-j*j/h/h)*r);rect(x-a,y+j,2*a,1,c)}}
const glyph={K:'1100110/1101100/1111000/1111100/1101110/1100110/1100111',N:'1100011/1110011/1111011/1111111/1101111/1100111/1100011',I:'1111/0110/0110/0110/0110/0110/1111',G:'0111110/1100011/1100000/1101111/1100011/1100011/0111110',H:'110011/110011/110011/111111/110011/110011/110011',T:'111111/111111/001100/001100/001100/001100/001100',A:'0011100/0110110/1100011/1100011/1111111/1100011/1100011',S:'0111110/1100011/1100000/0111110/0000011/1100011/0111110',C:'0111110/1100011/1100000/1100000/1100000/1100011/0111110',E:'111111/110000/110000/111110/110000/110000/111111'}
Object.assign(glyph,{U:'110011/110011/110011/110011/110011/110011/011110',P:'111110/110011/110011/111110/110000/110000/110000',O:'011110/110011/110011/110011/110011/110011/011110',L:'110000/110000/110000/110000/110000/110000/111111','!':'11/11/11/11/11/00/11',' ':'00/00/00/00/00/00/00'})
function logo(){
 let el=$('logo');el.width=208;el.height=64;ctx=el.getContext('2d')
 for(let [word,top,gold] of [['UP TO THE',3,0],['CASTLE!',32,1]]){
 let rows=[...word].map(c=>glyph[c].split('/')),width=rows.reduce((n,row)=>n+row[0].length*3+4,-4)
 for(let [pad,y,c] of [[3,4,'#121939'],[3,0,'#121939'],[1,4,'#44336d'],[1,2,gold?'#c24c19':'#6391d4'],[0,0,'']]){
 let x=Math.round((208-width)/2)
 for(let row of rows){
 row.forEach((s,j)=>[...s].forEach((v,k)=>{if(+v){let X=x+3*k,Y=top+3*j+y;rect(X-pad,Y-pad,3+pad*2,3+pad*2,c||(gold?['#fff59e','#ffe866','#ffdf43','#ffcd24','#ffbc1c','#ffac21','#fa9226'][j]:j<5?'#fffef0':'#c6efff'))}}));x+=row[0].length*3+4
 }
 }}
 ctx=g
}
const armor=['       .........      ','     ..rrrrrrroo.     ','    .roorrrrrrro.     ','   .roorr....rr.      ','   .rrr..    ..       ','   .rr.  ..gg..       ','    .. ..wwwwww..     ','      .wwwwwwwwbb.    ','     .wwwbbbbbbbbs.   ','     .wwb..wwwwwww..  ','     .wbb..........   ','     .wbs.   c  c .   ','     .bbs.   c  c .   ','     .bss..      ..   ','     .bssbb......b.   ','    .rrrrrrrrrroo.    ','  ..rrroo......rr.    ',' .roorr..wwbb.wb.     ','.rrr.. .wwbbs.bb.     ','.rr.   .sssss.gg.     ',' ..    ..bbb.bbb.     ','      .bbbbs.bbbs.    ','      ...... .....    ']
function knight(x,y,s,face=1,walk=0,jump=false,style=0){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face*s,s)
 const palette={'.':'#101634',w:'#fffef1',b:'#b3d7f8',s:'#6083bf',c:'#89edff',r:'#f53645',o:'#ff8150',g:'#ffcf39'}
 const paint=[null,['#38ec9a','#157761','#bdffe7'],['#42cdff','#3242ca','#e7fbff'],['#ec8efd','#8735cb','#f2dbff'],['#876bff','#443994','#6476a5'],['#ffbc23','#d35500','#fff399']][style]
 if(paint)[palette.o,palette.r,palette.w]=paint
 armor.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=' ')rect(i-11+(j>=20?(i<12?-walk:walk):0),j-23+(i<5&&j>=16?(jump?-3:walk):0),1,1,palette[v])}))
 ctx.restore()
}
logo();ctx=$('crest').getContext('2d');knight(14,26,1);ctx=g
function pine(x,y,h,c,l){rect(x-1,y-h,3,h,c);for(let i=0;i<h-3;i++){let a=Math.floor(i*.23)+i%5*.45;rect(x-a,y-h+i,a*2,1,c);rect(x-a,y-h+i,a*.85,1,l)}}
function tower(x,y,h,r){
 rect(x-r,y-h,r*2,h,'#9a9fda');rect(x-r,y-h,r*1.3,h,'#fff0dc')
 for(let a=0;a<h-5;a+=12)rect(x-2,y-h+4+a,2,6,'#5c70ac')
 rect(x-1,y-h-2*r-9,1,14,'#455d9b')
 for(let a=0;a<6;a++)rect(x,y-h-2*r-9+a,11-a,1,'#ff5858')
 for(let a=0;a<r*2+2;a++){rect(x-a*.65,y-h-r*2+a,a*1.3,1,'#4551a4');rect(x-a*.65,y-h-r*2+a,a*.8,1,'#5c83d7')}
 rect(x-r-2,y-h+1,r*2+4,2,'#748ed9')
}
function scenery(){
 seed=65;back=document.createElement('canvas');back.width=W;back.height=H;ctx=back.getContext('2d')
 let grad=ctx.createLinearGradient(0,0,0,H);['#3676de','#4abcf5','#a5effd','#fff7d2','#72b3df'].forEach((c,i)=>grad.addColorStop(i/4,c));rect(0,0,W,H,grad)
 for(let i=0;i<130;i++)rect(random()*W,random()*H*.6,1,1,'#ffffff80')
 for(let i=0;i<18;i++){
 let x=random()*W,y=H*(.12+random()*.54),r=5+random()*15
 if(Math.abs(x-W/2)<74&&y<H*.42)continue
 for(let [off,c] of [[4,'#ace7ff'],[0,'#fffef2']]){
 blob(x,y+off,2.8*r,c,5)
 for(let k=-2;k<=2;k++)blob(x+k*r,y+off-3,r*(k===0?1.2:.8),c,Math.max(3,Math.floor(r*(1-.27*Math.abs(k)))))
 }}
 for(let i=0;i<3;i++){
 let c=['#91cdeb','#69add7','#5285c1'][i]
 for(let n=-1;n<=W/55+1;n++){
 let x=n*55+random()*20,y=H*(.45+i*.13+random()*.17)
 for(let j=0;j<H-y;j++){let w=j*.85+random()*2;rect(x-w,y+j,w*2,1,c);rect(x-w,y+j,w*(.85+Math.sin(j*.18)*.15),1,j<16&&i===0?'#dbf4ff':['#b6e0f1','#80c3e4','#67a4cd'][i])}
 }}
 let cx=W*.82,cy=H*.57
 if(W>300){for(let i=-3;i<=3;i++)tower(cx+i*10,cy,18+14*(3-Math.abs(i)),i===0?8:6)
 for(let i=0;i<44;i++)rect(cx-44+i*2,cy-4+random()*5,2,H,'#6287bd')
 for(let i=-48;i<48;i+=4)pine(cx+i,cy+4,7+random()*12,'#3e86a7','#6db7bc')}
 for(let j=0;j<3;j++){
 for(let x=0;x<W;x+=3){
 let d=Math.abs(x-W/2)/(W/2),y=H*(.94+.08*j-d*d*.38)+9*Math.sin(x*.063+j*2)
 let c=['#347ca2','#245884','#16355d'][j],l=['#4a9aab','#2e7798','#204976'][j]
 rect(x,y,3,H,c);pine(x,y+5,10+random()*(10+22*j),c,l)
 }}
 ctx=g
}
function resize(){
 let scale=Math.min(innerHeight/300,innerWidth/214)
 W=sky.width=Math.round(innerWidth/scale);H=sky.height=Math.round(innerHeight/scale)
 scenery()
}
resize();window.addEventListener('resize',resize)
function star(x,y,r,c='#fff9b2'){rect(x,y-r,1,r*2+1,c);rect(x-r,y,r*2+1,1,c);if(r>2)rect(x-1,y-1,3,3,c)}
function island(x,y,w,d,idx=0){
 seed=682+idx;let a=x-w/2
 for(let i=0;i<w;i+=5){
 let z=Math.floor((1-Math.abs(i/w-.5)*1.2)*d+random()*d*.45)
 rect(a+i,y+3,5,z,'#19264b');rect(a+i,y+4,4,z*.7,'#493e68')
 for(let j=5;j<z*.68;j+=6)rect(a+i,y+j,4,4,random()<.5?'#745576':'#58476b')
 }
 for(let i=0;i<w;i+=5){
 let z=3+random()*5
 rect(a+i,y,5,z+3,'#194553');rect(a+i,y,5,z,'#279056');rect(a+i,y,4,z*.6,'#73c645')
 if(random()<.24){let n=4+random()*d;for(let j=0;j<n;j+=3)rect(a+i+j%2,y+j+5,2,3,j%2?'#2ca46a':'#187769')}
 }
 rect(a-1,y-1,w+2,4,'#92db48');rect(a,y-1,w,2,'#dbf55a')
 for(let i=0;i<w;i+=3)if(random()>.5)rect(a+i,y-3,1,2,'#91dd4a')
}
function flag(x,y,t){
 rect(x-1,y-29,2,29,'#35314f');rect(x-2,y-31,4,4,'#ffbf31')
 for(let i=0;i<17;i++)rect(x+1+i,y-26+Math.sin(i*.35+t*3)*1.5,1,11-Math.max(0,i-11),'#ed394f')
 rect(x+5,y-23,3,4,'#fffce0')
}
function crystal(x,y,r=1){
 for(let i=0;i<12;i++){let w=Math.min(5,i+1,12-i);rect(x-w*r,y+i*r,w*r*2,r,'#8a450c');if(w>1){rect(x-(w-1)*r,y+i*r,(w-1)*2*r,r,'#ffb111');rect(x-(w-1)*r,y+i*r,(w-1)*r,r,'#ffef55')}}
 rect(x-2*r,y+3*r,2*r,3*r,'#fffad6')
}
function scene(t){
 g.drawImage(back,0,0)
 for(let i=0;i<24;i++){let x=(i*147+5*t)%W,y=(i*67)%H;star(x,y,Math.sin(i+t*3)>.75?2:0,'#fffce9')}
}
function cover(t){
 scene(t);balloon(W*.15,H*.29,t);rainbow(W*.8,H*.49);let x=W/2,y=H*.62
 for(let side of [-1,1]){
 let a=x+side*Math.min(W*.37,140),b=y+(side===1?-.115:.062)*H
 island(a,b,50,23,side+2);pine(a+side*14,b-1,27,'#126669','#189876');crystal(a-side*6,b-21+Math.sin(t*3))
 island(a+side*60,b-70,35,17,8)
 }
 let s=innerHeight<580?2:Math.min(3,Math.max(2,Math.floor(H/145)))
 if(W<285)s=2
 let w=W<285?90:130
 island(x,y,w,65,10)
 for(let i of [-1,1])for(let j=0;j<4;j++){
 let a=x+i*(w/2-6-j*5);rect(a,y-6,1,5,'#198753');rect(a-1,y-7,3,3,j%2?'#fff76a':'#fff7e9')}
 flag(x+w*.28,y-2,t)
 knight(x,y-2+Math.sin(t*3),s,1,0)
 for(let j of [-1,1])star(x+j*23,y-30+Math.sin(t*2)*3,3)
}
