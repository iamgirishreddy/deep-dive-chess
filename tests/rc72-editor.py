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
 p.goto('http://127.0.0.1:'+str(http.server_port),timeout=120000,wait_until='networkidle')
 p.get_by_role('button',name='Board tools',exact=True).click()
 p.locator('.toolbox button').filter(has_text='Edit board').first.click()
 for x,y in [(360,700),(360,640),(320,568),(384,746),(412,824),(740,360),(1024,680)]:
  p.set_viewport_size(dict(width=x,height=y))
  p.wait_for_timeout(140)
  assert p.evaluate("()=>{const b=document.querySelector('.editor-board').getBoundingClientRect(),q=document.querySelector('.palette').getBoundingClientRect();return b.bottom<=q.top||b.right<=q.left}")
  print(x,y,p.evaluate('''()=>{let b=document.querySelector('.editor-board').getBoundingClientRect(),a=document.querySelector('.palette').getBoundingClientRect();return [b.width,b.height,b.bottom,a.top,a.height, document.querySelector('.editor-body').scrollHeight]}'''))
  if x==360 and y==700:p.screenshot(path=str(root/('editor-preview.png')))
 if True:
  for i in range(12):
   btn=p.locator('.palette button').nth(i)
   btn.tap()
   assert btn.get_attribute('aria-pressed')=='true'
  p.locator('.palette button').first.tap()
  p.locator('[aria-label="Edit e4"]').tap()
  assert p.locator('[aria-label="Edit e4"] img').count()==1
  print('palette taps OK')
 b.close()
