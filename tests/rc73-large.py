import os,json,re
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
base=Path.cwd()
os.chdir(base/'production73')
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/tmp/chromium'),args=['--no-sandbox','--disable-gpu'],timeout=120000)
 p=b.new_page(viewport={'width':360,'height':780},has_touch=True)
 p.set_default_timeout(75000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""localStorage.quickStartSeen='1';localStorage.newsSeen='74'
 window.androidBridge={};window.requests=[];window.online=false
 window.Capacitor={convertFileSrc:s=>s,PluginHeaders:['PgnFiles','PgnMentor','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['request','release','status','consumeReport','powerState','fullscreen','takeIncoming','cancel'].map(name=>({name,rtype:'promise'}))]})),
 nativeCallback(){return 1},
 async nativePromise(plugin,method,args){
   if(plugin==='PgnMentor'&&method==='request'){
    requests.push(args.path)
    if(!online)throw Error('Check connection')
    if(args.path==='files.html')return {html:await (await fetch('/catalogue')).text()}
    return {path:location.origin+'/mentor-file'}
   }
   return {}
 }}""")
 p.route('**/catalogue',lambda route:route.fulfill(path=str(base/'mentor.html'),content_type='text/plain'))
 p.route('**/mentor-file',lambda route:route.fulfill(path=str(base/'match73.pgn'),content_type='application/x-chess-pgn'))
 def btn(name):return p.get_by_role('button',name=name,exact=True).first
 def click(name):btn(name).click()
 try:
  p.goto('http://127.0.0.1:'+str(server.server_port),wait_until='networkidle',timeout=120000)
  p.locator('header .folder').click();click('Import');click('PGN Mentor')
  p.get_by_text('Check connection',exact=True).wait_for();p.evaluate('online=true');click('Retry')
  btn('Refresh').wait_for()
  search=p.get_by_placeholder('Anand, Sicilian, Linares 2010')
  for word,title,source,name,total in [('Anand','Viswanathan Anand','Anand73.zip.checked','Anand.pgn',4310),('Scotch Gambit','Scotch Gambit','ScotchGambit73.zip.checked','ScotchGambit.pgn',13458)]:
   p.unroute('**/mentor-file')
   p.route('**/mentor-file',lambda r:r.fulfill(path=str(base/source),content_type='application/x-chess-pgn'))
   search.fill(word)
   click('Download '+title)
   p.locator('.file-trigger').filter(has_text=name).wait_for(timeout=400000)
   p.wait_for_function('n=>document.querySelector(".library .section-heading span").innerText.replace(/[^0-9]/g,"")===String(n)',arg=total,timeout=40000)
   print('PASS',title,total,'imported',flush=True)
   assert p.locator('.game-row').count()>0
   click('Import');click('PGN Mentor')
  assert not errors,errors
 finally:b.close()
