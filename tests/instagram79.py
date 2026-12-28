import sys
from pathlib import Path
root=Path.cwd()
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
import os
os.chdir('dist')
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
http=ThreadingHTTPServer(('127.0.0.1',0), Quiet)
Thread(target=http.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--no-zygote'])

 p=b.new_page(viewport={'width':360,'height':700},is_mobile=True,has_touch=True)
 p.set_default_timeout(50000)
 p.add_init_script("localStorage.setItem('quickStartSeen','yes');localStorage.setItem('newsSeen','84')")
 p.add_init_script("""window.ig=0;window.androidBridge={};window.Capacitor={convertFileSrc:s=>s,PluginHeaders:['ExplorerLogin','PgnFiles','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['removeListener','session','connect','disconnect','powerState','consumeReport','status','fullscreen','engineDefault','takeIncoming','openInstagram'].map(name=>({name,rtype:'promise'}))]})),nativeCallback(){return 1},async nativePromise(plugin,method,args){if(plugin==='PgnFiles' && method==='openInstagram'){window.ig++;if(window.ig===3)throw Error('missing browser')}if(plugin==='ExplorerLogin')return {token:'mock'};return {}}}""")
 errors=[]; alerts=[]; outside=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:(alerts.append(d.message),d.dismiss()))
 p.route('**/*instagram.com/**',lambda r:(outside.append(r.request.url),r.abort()))
 p.goto('http://127.0.0.1:'+str(http.server_port),timeout=120000,wait_until='networkidle')
 p.get_by_role('button',name='Help',exact=True).click()
 link=p.get_by_role('link',name='Instagram · @deepdivechess ↗')
 assert link.get_attribute('href')=='https://www.instagram.com/deepdivechess/'
 assert p.evaluate('window.ig')==0
 for n,(x,y) in enumerate([(320,640),(1200,800),(360,740)]):
  p.set_viewport_size(dict(width=x,height=y))
  link.click()
  p.wait_for_timeout(200)
  assert p.evaluate('window.ig')==n+1
  assert link.bounding_box()['x']+link.bounding_box()['width']<=x
  print(x,'OK')
 assert not errors and not outside and len(alerts)==1,(errors,outside,alerts)
 print('PASS no auto launch, external intent request, fallback')
 b.close()
