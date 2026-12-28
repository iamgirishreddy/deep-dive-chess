from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
new=Path('dist').resolve()
old=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
root=old or new
class Handler(SimpleHTTPRequestHandler):
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(root),**kw)
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
 for width in [390,1200]:
  p=b.new_page(viewport={'width':width,'height':820})
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(85000)
  p.add_init_script("""localStorage.quickStartSeen='1';localStorage.newsSeen=location.search==='?old'?'69':'83'
  window.androidBridge={};window.ratingCalls=[]
  window.Capacitor={PluginHeaders:['PgnFiles','BatchAnalysis'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['removeListener','status','consumeReport','engineDefault','fullscreen','takeIncoming'].map(name=>({name,rtype:'promise'}))]})).concat([{name:'PlayRating',methods:['prepare','launch'].map(name=>({name,rtype:'promise'}))}]),nativePromise:async(plugin,method)=>{if(plugin==='PlayRating')ratingCalls.push(method);return method==='engineDefault'?{lite:true}:{}},nativeCallback:()=>1}
  """)
  def worlds():
   p.locator('.folder').click()
   p.locator('.file-trigger').click()
   p.get_by_label('Choose PGN').get_by_text('Starter Library',exact=True).click()
   p.locator('.starter-row button').filter(has_text='World Championships').click()
  if old and width==390:
   p.goto(url+'/?old');worlds()
   p.locator('.game-row').filter(has_text='2026').first.click()
   p.get_by_label('Next move',exact=True).click()
   p.wait_for_timeout(900)
   print('old study saved',flush=True)
  root=new
  p.goto(url+'/?new',timeout=120000,wait_until='networkidle')
  if old and width==390:
   assert 'Sindarov' in p.locator('.board-title').inner_text(),p.locator('.board-title').inner_text()
   p.get_by_role('img',name='Black to move').wait_for()
   print('PASS retained RC68 round 5 and current move',flush=True)
  worlds()
  p.get_by_text("of 37 games",exact=False).wait_for()
  p.get_by_label('Collection topic').select_option('Geneva 2026')
  p.get_by_text('of 13 games',exact=False).wait_for()
  rows=p.locator('.game-row')
  assert len(rows.all())==13
  for n,t in enumerate(rows.all_inner_texts(),1):assert 'Round '+str(n)+' ' in t,t
  rows.first.click()
  assert not p.get_by_text('Save changes?',exact=True).count()
  p.locator('.board-title').filter(has_text='Sindarov').wait_for()
  print('PASS 13 rounds in order',width,flush=True)
  if width==390:
   p.evaluate("""localStorage.ratingStudyDays=JSON.stringify(['2025-1-1','2025-1-2'])""")
   p.get_by_role('button',name='Review',exact=True).first.click()
   p.get_by_role('button',name='Analyse full game',exact=True).click()
   p.get_by_text('review complete',exact=False).first.wait_for(timeout=360000)
   p.wait_for_timeout(400)
   assert p.evaluate('ratingCalls')==['prepare','launch'],p.evaluate("JSON.stringify([ratingCalls,localStorage.ratingStudyDays])")
   print('PASS completed review requested rating with simulated Android bridge',flush=True)
  assert not errors,errors
  p.close()
 b.close()
