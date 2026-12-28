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
 p.on("pageerror",lambda e:print('error',e))
 p.on("console",lambda m:print('console',m.text[:140]) if m.type=='error' else None)
 p.set_default_timeout(30000)
 def click(label):p.get_by_role('button',name=label,exact=True).click()
 for file in sys.argv[1:]:
  click('Scan board')
  if 'lichess' in file or 'chesscom' in file:p.locator('.scan74 select').select_option('Screenshot')
  p.locator('input[aria-label="Board photo"]').set_input_files(file)
  p.wait_for_timeout(300)
  if 'manual' in file:
   for x,y in [(36,26),(276,26),(276,265),(36,265)]:
    dim=p.locator('.frame74 img').bounding_box()
    p.mouse.click(dim['x']+x*dim['width']/292,dim['y']+y*dim['height']/292)
  click('Scan position')
  p.locator('.scan74 [role=alert],.read74').first.wait_for()
  if p.locator('.read74').count():
   print(file,'flags',p.locator('.check74').count())
   if 'image(' in file:p.screenshot(path='/tmp/scan74.png')
   click('Use in editor')
   print(p.locator('textarea[aria-label=FEN]').input_value())
  else:
   print(file,p.locator('.scan74 [role=alert]').inner_text());click('Back')
 b.close()
