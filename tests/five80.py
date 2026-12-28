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
 p.add_init_script("""window.androidBridge={};window.Capacitor={convertFileSrc:s=>s,PluginHeaders:['ExplorerLogin','PgnFiles','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['removeListener','session','connect','disconnect','powerState','consumeReport','status','fullscreen','engineDefault','takeIncoming'].map(name=>({name,rtype:'promise'}))]})),nativeCallback(){return 1},async nativePromise(plugin,method,args){if(plugin==='ExplorerLogin')return {token:'mock'};return {}}}""")
 def serve(route):
  url=route.request.url
  if '/pgn/' in url or '/export/' in url:
   route.fulfill(content_type='application/x-chess-pgn',body='[Event "Sample"]\n[White "Alpha"]\n[Black "Bravo"]\n\n1. e4 e5 2. Nf3 Nc6 *')
  else:
   uci,san=('e7e5','e5') if '%20b%20' in url or '+b+' in url else ('e2e4','e4')
   route.fulfill(json={'moves':[dict(uci=uci,san=san,white=2,black=1,draws=1)],'topGames':[dict(id=str(j)*8,white=dict(name='Alpha'+str(j)),black=dict(name='Bravo'),year=2024) for j in range(1,4)]})
 p.route('https://explorer.lichess.org/**',serve)
 p.route('https://lichess.org/game/export/**',serve)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:'+str(http.server_port),timeout=120000,wait_until='networkidle')
 p.set_default_timeout(25000)
 def click(label):p.get_by_role('button',name=label,exact=True).click()
 def shot(t):p.screenshot(path='/tmp/b78'+t+'.png')
 def example(i):
  if not p.locator('.example-games').evaluate('e=>e.open'):p.locator('.example-games summary').click()
  p.locator('.example-game').nth(i).click()
 click('Database')
 p.locator('.database-moves button').click()
 p.locator('.boards78').wait_for()
 assert p.locator('.previewNav78 strong').inner_text()=='1. e4'
 click('Previous move');click('Next move')
 click('Lichess games')
 p.locator('.example-games').wait_for()
 example(0)
 p.locator('.preview78').wait_for()
 assert p.locator('.previewNav78 strong').inner_text()=='1. e4'
 click('Next move')
 assert 'e5' in p.locator('.previewNav78 strong').inner_text()
 click('Preview tools');click('Play from this position')
 click('Start practice')
 room=p.locator('.room80:visible')
 assert room.locator('[data-name=e4] img').count()==1 and room.locator('[data-name=e5] img').count()==1
 click('Back to previous board')
 assert 'e5' in p.locator('.previewNav78 strong').inner_text()
 click('App menu');click('Challenges');click('Eight Queens')
 room.locator('[aria-label=d4]').click()
 click('Boards')
 assert p.locator('.entry78').count()==5
 for w,h in [(320,568),(360,780),(800,1100),(1200,800)]:
  p.set_viewport_size(dict(width=w,height=h))
  assert p.locator('dialog').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  shot('five-'+str(w))
 p.locator('.entry78 button:first-child').nth(2).click()
 assert 'e5' in p.locator('.previewNav78 strong').inner_text()
 click('Boards · 5');p.locator('.entry78 button:first-child').nth(3).click()
 assert room.locator('[data-name=e4] img').count()==1
 click('Boards');p.locator('.entry78 button:first-child').nth(4).click()
 assert '1 / 8' in room.inner_text()
 click('Boards');p.locator('.entry78 button:first-child').first.click()
 assert 'Morphy' in p.locator('.board-title h2').inner_text()
 assert not errors, errors
 print('Five boards passed')
 b.close()
