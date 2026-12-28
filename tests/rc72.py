import os, json, pathlib, re, sys
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
root=pathlib.Path(__file__).resolve().parents[1]
os.chdir(root/'dist')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'],timeout=120000)
 p=b.new_page(viewport={'width':360,'height':780},has_touch=True)
 p.set_default_timeout(80000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""localStorage.quickStartSeen='1';localStorage.newsSeen='84';
 window.count72=0;window.low=false;window.accelerate=false
 const delay=window.setTimeout;window.setTimeout=(fn,ms,...args)=>delay(fn,(ms===300000&&window.accelerate)?4500:ms,...args)
 const old=window.Worker;window.Worker=class extends old {constructor(...args){super(...args);this.isSF=String(args[0]).includes('stockfish');if(this.isSF)count72++}terminate(){if(this.isSF){count72--;this.isSF=false}super.terminate()}}
 window.androidBridge={};window.Capacitor={PluginHeaders:['PgnFiles','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['powerState','status','consumeReport','fullscreen','takeIncoming'].map(name=>({name,rtype:'promise'}))]})),nativeCallback(){return 1},async nativePromise(plugin,method,args){return method==='powerState'?{low:window.low}:plugin==='Leela'?{available:true,installed:false}:plugin==='FullModel'?{ready:false,busy:false,error:'',percent:0}:{}}}
 """)
 def button(t):return p.get_by_role('button',name=t,exact=True).first
 def click(t):button(t).click()
 def lib():p.locator('header .folder').click()
 def shot(name):p.screenshot(path=str(root.parent/(name+'.png')),timeout=60000)
 try:
  p.goto(url,wait_until='networkidle',timeout=100000)
  for width,height in [(360,780),(320,660),(412,915),(1200,810)]:
   p.set_viewport_size(dict(width=width,height=height))
   click('Board tools');p.wait_for_timeout(260)
   broken=p.locator('.tool-grid button').evaluate_all('(a)=>a.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.innerText)')
   shot('tools'+str(width))
   assert not broken,broken
   click('Close');lib();button('Create').wait_for()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   shot('library'+str(width));click('Create');button('New position').wait_for()
   click('Import');button('Paste PGN').wait_for();click('Import')
   lib();print('layout',width,'OK',flush=True)
  p.set_viewport_size(dict(width=360,height=780))
  lib();click('Starter Library');p.locator('.extra-download').click()
  p.route('**/puzzles/v1/*',lambda route:route.fulfill(body='[]',headers={'Access-Control-Allow-Origin':'*'}))
  button('Download').click();p.get_by_text('Download unavailable.',exact=False).wait_for()
  p.unroute('**/puzzles/v1/*')
  p.route('**/puzzles/v1/*',lambda route:route.fulfill(path=str(root.parent/'publish72/puzzles/v1'/route.request.url.split('/')[-1]),headers={'Access-Control-Allow-Origin':'*'}))
  button('Download').click();button('Practise').wait_for();click('Practise')
  p.get_by_role('button',name=re.compile('Practise ·')).click()
  row=json.loads((root.parent/'Deep-Dive-10000-Puzzles.json').read_text())[0][0]
  for move in row[2].split()[1::2]:
   for sq in (move[:2],move[2:4]):p.locator('[data-name="'+sq+'"]').click()
   if len(move)==5:click(move[-1].upper())
  p.get_by_text('Solved!',exact=True).wait_for()
  click('End session');click('All levels')
  p.get_by_label('Load puzzle file').set_input_files(str(root.parent/'Deep-Dive-10000-Puzzles.json'))
  p.wait_for_function("document.querySelectorAll('.pack-card button').length===6 && [...document.querySelectorAll('.pack-card button')].every(b=>b.innerText==='Practise'&&!b.disabled)")
  shot('packs72');p.reload(wait_until='networkidle'); 
  if not button('Create').is_visible():lib()
  click('Starter Library');p.locator('.extra-download').click()
  p.get_by_text('1 solved',exact=True).first.wait_for()
  assert p.locator('.pack-card button').count()==6
  click('Back to previous board');print('puzzle validation, download, solve, import, restore OK',flush=True)
  p.get_by_title('Start analysis').click();p.wait_for_function('count72===1')
  lib();p.wait_for_function('count72===0');lib();p.wait_for_function('count72===1')
  click('Analysis engine settings');p.get_by_text('More engine settings',exact=True).click()
  box=p.get_by_role('checkbox',name='Continue analysis while navigating')
  assert not box.is_checked()
  box.check();click('Close');p.wait_for_function('count72===1')
  p.evaluate('accelerate=true');lib();p.wait_for_timeout(200);assert p.evaluate('count72')==1
  p.wait_for_function('count72===0');lib();p.get_by_title('Start analysis').wait_for()
  p.evaluate('low=true');p.get_by_title('Start analysis').click()
  p.get_by_text('Low battery',exact=True).wait_for()
  p.wait_for_function('count72===0')
  assert not errors,errors
  print('engine default, resume, opt-in, accelerated five-minute limit, low battery OK',flush=True)
 except Exception:
  print(errors,p.locator('body').inner_text()[:540],flush=True);shot('failure72');raise
 finally:b.close()
