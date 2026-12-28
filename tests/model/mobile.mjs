import {chromium,expect} from '@playwright/test'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/tmp/chromium',args:['--no-sandbox']})
try{
for(const [width,height] of [[393,852],[1280,800],[800,1280]]){
const page=await browser.newPage({viewport:{width,height},hasTouch:true})
page.setDefaultTimeout(60000)
page.on('pageerror',e=>console.log(e.message))
await page.addInitScript(()=>{
 localStorage.quickStartSeen='1';localStorage.newsSeen='81'
 localStorage.searchSettings=JSON.stringify({lite:false})
 window.androidBridge={}
 let state={busy:false,percent:0,ready:false,error:''},count=0
 window.Capacitor={PluginHeaders:[{name:"BatchAnalysis",methods:["consumeReport","status","addListener"].map(name=>({name,rtype:"promise"}))},{name:'FullModel',methods:['download','stop','status'].map(name=>({name,rtype:'promise'}))}],nativeCallback:()=>1,nativePromise:async(name,method)=>{
 if(name!=='FullModel')return {}
 if(method==='download'){
 state={busy:true,percent:45,ready:false,error:''}
 count++
 setTimeout(()=>{state={busy:false,percent:0,ready:count===2,error:count===1?'Network error':''}},1000)
 }
 return state
 }}
})
await page.goto('http://localhost:8052')
const button=name=>page.getByRole('button',{name})
await button('Analysis engine settings').click()
const select=page.locator('select[aria-label="Analysis engine"]')
await expect(select).toHaveValue('__lite')
await button(/Download Stockfish/).click()
await expect(button(/Cancel download/)).toBeVisible()
await button(/Retry download/).click()
await expect(page.getByText(/Full is installed/)).toBeVisible()
await select.selectOption('')
await page.getByRole('button',{name:'Close',exact:true}).click()
for(const version of ['stockfish','stockfish-19-single']){
 console.log(width,version,await page.evaluate(v=>new Promise((resolve,reject)=>{
 const w=new Worker('/engine/'+v+'.js')
 const id=setTimeout(()=>reject('engine timeout'),120000)
 w.onerror=e=>reject(e.message)
 w.onmessage=e=>{if(String(e.data).startsWith('bestmove')){clearTimeout(id);w.terminate();resolve(e.data)}}
 for(const cmd of ['uci','isready','position startpos','go depth 5'])w.postMessage(cmd)
 }),version))
}
await page.close()
}
}finally{await browser.close()}
