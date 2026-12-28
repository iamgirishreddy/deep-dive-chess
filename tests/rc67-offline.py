from pathlib import Path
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
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e:print('page error',e))
 p.on('request',lambda r:print('engine request',r.url) if 'engine/' in r.url else None)
 p.route('**/*',lambda route:route.continue_() if route.request.url.startswith('http://127.0.0.1:') else route.abort())
 p.add_init_script("localStorage.setItem('quickStartSeen','yes');localStorage.setItem('newsSeen','70')")
 p.goto('http://127.0.0.1:'+str(http.server_port),wait_until='networkidle')
 cd=p.context.new_cdp_session(p)
 def pinch(label):
  cd.send('Input.synthesizePinchGesture',{'x':175,'y':300,'scaleFactor':1.8,'gestureSourceType':'touch'})
  p.wait_for_timeout(240)
  print(label,p.evaluate('visualViewport.scale'))
  assert p.evaluate('visualViewport.scale')==1
 def btn(name):p.get_by_role('button',name=name,exact=True).first.tap()
 pinch('board')
 btn('Board tools')
 pinch('tools')
 p.locator('.toolbox button').filter(has_text='Edit position').first.tap()
 pinch('editor')
 btn('Cancel')
 p.reload(wait_until='networkidle')
 p.locator('.folder').tap()
 pinch('library')
 p.reload(wait_until='networkidle')
 btn('Analysis engine settings')
 pinch('manager')
 p.locator('select[aria-label="Analysis engine"]').select_option(label='Stockfish 19 (Full)')
 btn('Close')
 p.reload(wait_until='networkidle')
 p.get_by_title('Start analysis').tap()
 p.wait_for_selector('.engine-suggestion',timeout=40000)
 print(p.locator('body').inner_text()[-180:])
 assert p.locator('strong[title="Stockfish 19"]').count()
 p.get_by_title('Stop analysis').tap()
 btn('Analysis engine settings')
 p.locator('select[aria-label="Analysis engine"]').select_option(label='Stockfish 19 Lite')
 btn('Close')
 p.get_by_title('Start analysis').tap()
 p.wait_for_selector('.engine-suggestion',timeout=12000)
 assert p.locator('strong[title="Stockfish 19 Lite"]').count()
 print('Lite and Full passed')
 b.close()
