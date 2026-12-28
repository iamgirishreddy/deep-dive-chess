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
 p.set_default_timeout(4500)
 p.add_init_script("localStorage.setItem('quickStartSeen','yes');localStorage.setItem('newsSeen','70')")
 p.goto('http://127.0.0.1:'+str(http.server_port),wait_until='networkidle')
 p.get_by_role('button',name='Board tools',exact=True).click()
 p.locator('.toolbox button').filter(has_text='Edit position').first.click()
 p.locator('.editor-footer').wait_for()
 def actions():return p.locator('.editor-actions button').all_text_contents()
 legal=['Cancel','Free Analysis','Analyse Position']
 assert actions()==legal
 for x,y in [(320,568),(360,700),(740,360),(1024,680)]:
  p.set_viewport_size(dict(width=x,height=y))
  p.wait_for_timeout(120)
  assert p.locator('.editor-actions').evaluate("e=>e.scrollWidth<=e.clientWidth&&e.getBoundingClientRect().bottom<=innerHeight")
 p.set_viewport_size(dict(width=360,height=700))
 p.locator('.palette button').last.click()
 p.locator('[aria-label="Edit e8"]').click()
 assert actions()==legal[:2]
 assert 'Black king is missing' in p.locator('.editor-footer').inner_text()
 p.screenshot(path=str(root/'illegal.png'))
 p.locator('.palette button').nth(6).click()
 p.locator('[aria-label="Edit e8"]').click()
 assert actions()==legal
 p.locator('.position-options summary').click()
 def fill(fen,expected):
  p.locator('[aria-label="FEN"]').fill(fen)
  assert actions()==legal[:expected],(fen,actions())
  print(fen,actions())
 fill('nonsense',1)
 fill('8/8/8/8/8/8/8/8 wrong',1)
 fill('8/8/8/8/8/8/4k3/4K3 w - - 0 1',2)
 fill('P6k/8/8/8/8/8/8/K7 w - - 0 1',2)
 fill('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',3)
 fill('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',3)
 fill('8/8/8/8/8/8/8/4K3 w - - 0 1',2)
 p.get_by_role('button',name='Free Analysis',exact=True).click()
 p.locator('.editor-actions').wait_for(state='hidden')
 print(p.locator('body').inner_text()[:220])
 assert p.get_by_title('Start analysis').is_disabled()
 print('editor passed')
 q=b.new_page(viewport={'width':1024,'height':700})
 q.add_init_script("""localStorage.setItem('quickStartSeen','yes');localStorage.setItem('newsSeen','70');
 window.androidBridge={};window.Capacitor={PluginHeaders:[{name:'PgnFiles',methods:['engineDefault','fullscreen','takeIncoming'].map(name=>({name,rtype:'promise'}))}],nativePromise:async(_,method)=>method==='engineDefault'?{lite:false}:{},nativeCallback:()=>1}""")
 q.goto('http://127.0.0.1:'+str(http.server_port),wait_until='networkidle')
 print('initial',q.evaluate("localStorage.getItem('initialEngine68')"))
 assert q.locator('strong[title="Stockfish 19"]').count()
 q.set_viewport_size({'width':360,'height':700})
 assert q.locator('strong[title="Stockfish 19"]').count()
 q.route('**/stockfish-19-single.js',lambda r:r.abort())
 q.get_by_title('Start analysis').click()
 q.wait_for_selector('.engine-suggestion',timeout=30000)
 assert 'Full unavailable' in q.locator('body').inner_text()
 print('live fallback passed')
 q.get_by_title("Stop analysis").click()
 q.get_by_role("button",name="Review",exact=True).first.click()
 q.get_by_role("button",name="Analyse full game").click()
 q.get_by_text("review complete · Full unavailable",exact=False).first.wait_for(timeout=65000)
 print("review fallback passed")
 q.get_by_role("button",name="Moves",exact=True).first.click()
 q.get_by_role('button',name='Analysis engine settings').click()
 q.locator('select[aria-label="Analysis engine"]').select_option(label='Stockfish 19 Lite')
 q.reload(wait_until='networkidle')
 assert q.locator('strong[title="Stockfish 19 Lite"]').count()
 print('saved Lite choice passed')
 b.close()
