import fs from 'node:fs'
import {Chess} from 'chessops/chess'
import {makeFen} from 'chessops/fen'
import {makeSan,parseSan} from 'chessops/san'
import {parsePgn,makePgn} from 'chessops/pgn'
const names={Morphy:'Paul Morphy',Anderssen:'Adolf Anderssen',Löwenthal:'Johann Löwenthal',Polgar:'Judit Polgár',Knaak:'Rainer Knaak',Capablanca:'José Raúl Capablanca',Alekhine:'Alexander Alekhine',Botvinnik:'Mikhail Botvinnik',Tal:'Mikhail Tal',Petrosian:'Tigran Petrosian',Fischer:'Bobby Fischer',Karpov:'Anatoly Karpov',Kasparov:'Garry Kasparov',Carlsen:'Magnus Carlsen',Anand:'Viswanathan Anand',Gukesh:'Gukesh Dommaraju',Ding:'Ding Liren',Sindarov:'Javokhir Sindarov',Nepomniachtchi:'Ian Nepomniachtchi',Caruana:'Fabiano Caruana',Topalov:'Veselin Topalov',Karjakin:'Sergey Karjakin',Gelfand:'Boris Gelfand',Kramnik:'Vladimir Kramnik',Spassky:'Boris Spassky',Smyslov:'Vasily Smyslov',Korchnoi:'Viktor Korchnoi',Lasker:'Emanuel Lasker',Euwe:'Max Euwe',Steinitz:'Wilhelm Steinitz',Chigorin:'Mikhail Chigorin'}
const book=JSON.parse(fs.readFileSync('dist/openings.json')).positions,seen=new Set(),pool=[],used=new Set()
for(const g of JSON.parse(fs.readFileSync(process.argv[2]))){
 if(!names[g.white]||!names[g.black])continue
 const p=Chess.default(),line=[],tokens=g.moves.replace(/\d+\.(?:\.\.)?/g,' ').trim().split(/\s+/)
 if(tokens.pop()!==g.result)continue
 let opening=''
 for(const token of tokens){
 const s=token.replace(/^([a-h])([a-h][1-8])/,'$1x$2'),m=parseSan(p,s)
 if(!m)break
 const san=makeSan(p,m),norm=t=>t.replace(/[+#x]/g,'')
 if(norm(san)!==norm(s))break
 line.push(san);p.play(m)
 if(line.length<=36)opening=book[makeFen(p.toSetup(),{epd:true})]?.[2]||opening
 }
 const key=line.join(' ')
 if(line.length!==tokens.length||line.length<16||seen.has(key))continue
 seen.add(key);pool.push({...g,key,opening})
}
function record(g,topic='',note=''){
 used.add(g.key)
 const historic=g.year===1858,h={Event:g.event||'World Chess Championship '+g.year,Site:g.site||'?',Date:g.date||g.year+'.??.??',Round:g.round,White:names[g.white],Black:names[g.black],Result:g.result,Opening:g.opening,Source:g.source,Attribution:historic?"J. Löwenthal, Morphy's Games of Chess (1860)":'Wikipedia contributors',License:historic?'Public domain':'CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/',...(topic?{Theme:topic}:{})}
 return makePgn(parsePgn(Object.entries(h).map(([k,v])=>'['+k+' "'+v+'"]').join('\n')+'\n\n'+(note?'{'+note+'} ':'')+g.key+' '+g.result)[0])
}
const worlds=[],legends=[fs.readFileSync('src/opera.pgn','utf8')],openings=[]
for(const [year,round] of [[1889,7],[1921,10],[1935,26],[1957,6],[1958,15],[1960,6],[1966,10],[1972,6],[1978,17],[1986,16],[1990,20],[2008,3],[2008,6],[2010,12],[2012,7],[2013,9],[2014,6],[2016,10],[2018,8],[2021,6],[2023,6],[2023,12],[2024,3],[2024,14],[2026,5]]){
 const options=pool.filter(g=>g.year===year&&!g.event&&!used.has(g.key))
 const g=options.find(g=>g.round===round)||options.find(g=>g.result!=='1/2-1/2')||options[0]
 if(g)worlds.push(record(g))
}
for(const g of pool){if(worlds.length===25)break;if(!g.event&&!used.has(g.key))worlds.push(record(g))}
for(const [name,pattern,note] of [
 ['Italian Game',/Italian Game|Evans Gambit/,'Follow the light-squared bishop. When can White play d4?'],
 ['Ruy Lopez',/Ruy Lopez/,'Which pieces defend e5, and what changes when White plays d4?'],
 ['Scotch Game',/Scotch Game/,'Compare development after the exchange of central pawns.'],
 ['London System',/London System/,'Follow the bishop before White commits the e-pawn.'],
 ['Queen’s Gambit',/Queen.s Gambit/,'Watch what changes when either player releases the tension on d5.'],
 ['Sicilian Defence',/Sicilian Defense/,'Compare pressure on the c-file with White’s activity in the centre.'],
 ['French Defence',/French Defense/,'How does Black challenge White’s centre?'],
 ['Caro-Kann Defence',/Caro-Kann/,'Follow the route of Black’s light-squared bishop.'],
 ['Scandinavian Defence',/Scandinavian Defense/,'How does Black complete development after challenging e4 immediately?'],
 ['Open Games',/Italian Game|Ruy Lopez|Scotch Game|Petrov|Four Knights/,'Which pieces help Black control the centre after e4 e5?'],
 ['King’s Indian Defence',/King.s Indian Defense/,'Which pawn break does Black choose against White’s centre?'],
 ['Nimzo-Indian Defence',/Nimzo-Indian/,'What does Black gain or give up by exchanging on c3?'],
 ['Slav Defence',/^(?:Semi-)?Slav Defense/,'When does Black hold d5, and when does Black take on c4?'],
 ['Queen’s Gambit Declined',/Queen.s Gambit Declined/,'How does Black activate the queenside pieces?'],
 ['Grünfeld Defence',/Grünfeld|Grunfeld/,'How does Black challenge the white pawn centre?']]){
 const games=pool.filter(g=>!used.has(g.key)&&pattern.test(g.opening)&&g.white!=='Polgar'&&g.black!=='Polgar').sort((a,b)=>Number(a.result==='1/2-1/2')-Number(b.result==='1/2-1/2'))
 for(const g of games.slice(0,2))openings.push(record(g,name,note))
}
for(const who of ['Morphy','Capablanca','Alekhine','Tal','Petrosian','Fischer','Kasparov','Karpov','Botvinnik','Carlsen','Anand','Polgar']){
 const score=g=>g.white===who&&g.result==='1-0'||g.black===who&&g.result==='0-1'?2:g.result==='1/2-1/2'?1:0
 const options=pool.filter(g=>!used.has(g.key)&&(g.white===who||g.black===who)).sort((a,b)=>score(b)-score(a))
 const limit=who==='Morphy'?9:10,chosen=[]
 for(const g of options){if(chosen.length===limit)break;if(!chosen.some(x=>x.opening===g.opening))chosen.push(g)}
 for(const g of options){if(chosen.length===limit)break;if(!chosen.includes(g))chosen.push(g)}
 for(const g of chosen)legends.push(record(g,names[who]))
}
for(const [k,data] of Object.entries({legends,worlds,openings}))fs.writeFileSync('public/starter/'+k+'.pgn',data.join('\n\n')+'\n')
const manifest={}
for(const [k,name] of Object.entries({legends:'Legendary Players',tactics:'Tactical Training',endings:'Essential Endgames',worlds:'World Championships',openings:'Opening Fundamentals'}))manifest[k]={name,count:parsePgn(fs.readFileSync('public/starter/'+k+'.pgn','utf8')).length}
fs.writeFileSync('public/starter/counts.json',JSON.stringify(manifest,null,2));console.log(manifest)
