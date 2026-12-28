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
 try:
  click('App menu');click('Play against computer')
  p.get_by_label('Start from').select_option(label='Starting position')
  click('Start practice');shot('phone')
  sq('e2');sq('e4');click('Take back')
  p.wait_for_timeout(1200)
  assert room.locator('.score80').inner_text()==''
  sq('e2');sq('e4');room.locator('.score80 span').nth(1).wait_for(timeout=20000)
  shot('reply')
  click('Take back');click('Hint');room.get_by_text('Try ',exact=False).first.wait_for(timeout=17000)
  room.locator('summary').click()
  assert not btn('Save position PDF').count() and not btn('Share board image').count()
  room.locator('summary').click()
  sq('g1');sq('f3');click('Boards')
  p.locator('.entry78').first.locator('button').first.click()
  click('App menu');click('Challenges');click('Eight Queens');sq('d4');shot('queens')
  click('Boards');p.locator('.entry78').filter(has_text='Computer').locator('button').first.click()
  assert 'Nf3' in room.inner_text()
  p.set_viewport_size({'width':1280,'height':800});shot('tablet')
  click('Boards');p.locator('.entry78').filter(has_text='Eight Queens').locator('button').first.click()
  assert '1 / 8' in room.inner_text()
  click('Undo');click('Back to previous board')
  click('App menu');click('Challenges');click('Knight’s Tour');shot('tour')
  click('Back to previous board');click('App menu');click('Challenges');click('Puzzles');click('Offline starter puzzles')
  room.get_by_text('Load pack',exact=False).click()
  click('Hint');click('Solution');shot('puzzle');click('Retry');click('Retry mistakes')
  click('Back to previous board');click('Board tools')
  click('Play from this position')
  click('Start practice');shot('from')
  assert not errors,errors
  print('RC80 boards passed')
 finally:
  print(errors,p.locator('body').inner_text()[:450])
  p.screenshot(path='/tmp/room80-last.png')
  b.close()
