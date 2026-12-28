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
 click('Scan board')
 for name,corners in [(28795,[(378,276),(1063,284),(1204,979),(254,1004)]),(28796,[(378,212),(1144,223),(1422,920),(72,902)]),(28797,[(346,105),(1167,144),(1184,963),(314,970)])]:
  p.locator('.scan74 select').first.select_option('Guided setup')
  p.get_by_label('Nearest side').select_option('Black')
  p.locator('input[aria-label="Board photo"]').set_input_files(sys.argv[1]+'/'+str(name)+'.jpg')
  p.wait_for_function("document.querySelector('.frame74 img')?.naturalWidth>0")
  for x,y in corners:
   dim=p.locator('.frame74 img').bounding_box()
   p.locator('.frame74 img').click(position=dict(x=x*dim['width']/1536,y=y*dim['height']/1152))
  click('Scan position')
  p.locator('.guided76').wait_for()
  print(name,p.locator('.scan74 p').first.inner_text()[:22])
  assert p.get_by_role('button',name='Check position').is_disabled()
  click('Choose K')
  click('Square g1')
  assert p.locator('.guided76 img').count()==1
  p.screenshot(path='/tmp/set76.png')
  click('Back')
 b.close()
