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
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda e:e.accept())
 p.goto('http://127.0.0.1:'+str(http.server_port),wait_until='networkidle')
 p.set_default_timeout(4500)
 room=p.locator('.room80:visible')
 def btn(name):return p.get_by_role('button',name=name,exact=True)
 def click(name):btn(name).click()
 def shot(name):
  p.screenshot(path='/tmp/room80-'+name+'.png')
  assert room.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 def sq(name):room.locator('[aria-label="'+name+'"]').click()
 p.set_default_timeout(8500)
 def puzzles():
  click('App menu');click('Challenges');click('Puzzles')
 try:
  puzzles()
  click('Offline starter puzzles')
  room.get_by_text('Load pack',exact=False).click()
  click('Hint');click('Solution');click('All puzzle levels')
  p.get_by_label('Load puzzle file').set_input_files(str(root.parent/'Deep-Dive-10000-Puzzles.json'))
  room.get_by_role('button',name='Practise',exact=True).nth(5).wait_for()
  room.get_by_role('button',name='Practise',exact=True).first.click()
  room.locator('select').first.select_option('mateIn1')
  room.get_by_text('Practise ·',exact=False).click()
  click('Skip');click('Hint')
  before=room.locator('.practice-board').inner_html()
  p.reload(wait_until='networkidle')
  p.locator('header .folder').click();click('Starter Library');p.locator('.extra-download').click()
  click('Continue')
  assert room.locator('.practice-board').inner_html()==before
  click('End session');assert room.locator('select').first.input_value()=='mateIn1'
  room.locator('select').nth(1).select_option('mistakes')
  assert 'Practise · 1' in room.inner_text()
  click('Back to previous board')
  click('Board tools')
  assert btn('Play from this position').count()==1 and 'Play & share' not in p.locator('.toolbox').inner_text()
  assert not errors,errors
  print('Shared packs, filters and cross-launch continuation passed')
 finally:
  print(errors,p.locator('body').inner_text()[:340]);b.close()
