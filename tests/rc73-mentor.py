import os,json,re
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]
os.chdir(base/'app/dist')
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
 p.add_init_script("""localStorage.quickStartSeen='1';localStorage.newsSeen='84'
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
  for q,title in [('Anand','Viswanathan Anand'),('Scotch Gambit','Scotch Gambit'),('Linares 2010','Linares 2010'),('Candidates 2024','Candidates 2024'),('Gukesh Ding','World Championship 2024')]:
   search.fill(q)
   btn('Download '+title).wait_for()
   assert p.locator('.mentor-search').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   print('PASS',q,title,flush=True)
   if q=='Scotch Gambit':p.screenshot(path=str(base/'mentor-phone73.png'))
  assert p.evaluate('requests')==['files.html','files.html']
  click('Download World Championship 2024')
  p.locator('.file-trigger').filter(has_text='WorldChamp2024.pgn').wait_for()
  p.wait_for_function("document.querySelectorAll('.game-row').length===14")
  print('PASS imported 14 games from real match file in simulated Android download',flush=True)
  p.locator('.game-row').first.click()
  p.locator('.board-title').filter(has_text='Gukesh').wait_for()
  p.set_viewport_size(dict(width=1200,height=800))
  click('App menu');click('Search PGN Mentor');search.fill('Alapin')
  p.locator('.mentor-row').first.wait_for()
  assert p.evaluate('requests.length')==3
  assert not errors,errors
  print('PASS open game and cached tablet search',flush=True)
 except Exception:
  print(errors,p.locator('body').inner_text()[:620]);p.screenshot(path=str(base/'mentor-fail.png'));raise
 finally:b.close()
