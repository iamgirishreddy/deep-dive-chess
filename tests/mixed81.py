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
 p.add_init_script("window.showSaveFilePicker=undefined")
 p.goto('http://127.0.0.1:'+str(http.server_port),wait_until='networkidle')
 p.set_default_timeout(4500)
 room=p.locator('.room80:visible')
 def btn(name):return p.get_by_role('button',name=name,exact=True)
 def click(name):btn(name).click()
 def shot(name):
  p.screenshot(path='/tmp/room80-'+name+'.png')
  assert room.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 def sq(name):room.locator('[aria-label="'+name+'"]').click()
 p.set_default_timeout(6500)
 def lib():p.locator('header .folder').click()
 def hold(loc):
  loc.scroll_into_view_if_needed()
  loc.click(delay=640)
 def select_pack(t):
  click('Starter Library');p.locator('.starter-row button').filter(has_text=t).first.click()
  p.locator('.game-row').first.wait_for()
 def menu():click('Selection menu')
 def save(label,file):
  with p.expect_download(timeout=25000) as dl:click(label)
  dl.value.save_as('/tmp/'+file)
 try:
  chunks=[(root/'public'/'starter'/(slug+'.pgn')).read_text().split('\n[Event ')[0].strip() for slug in ['tactics','legends']]
  p.locator('header input[type=file]').set_input_files(dict(name='Mixed81.pgn',mimeType='application/x-chess-pgn',buffer='\n\n'.join(chunks).encode()))
  click('Import games')
  rows=p.locator('.game-row')
  p.get_by_text('2 saved to',exact=False).first.wait_for()
  rows.first.scroll_into_view_if_needed()
  box=rows.first.bounding_box()
  session=p.context.new_cdp_session(p)
  session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+22,'y':box['y']+16}]})
  p.wait_for_timeout(720)
  session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  p.get_by_text('1 selected',exact=True).wait_for()
  rows.nth(1).tap();menu();click('Export as PDF')
  p.locator('.pick81 select').first.wait_for()
  assert p.locator('.pick81 select').count()==1
  p.locator('.pick81 select').select_option('12')
  save('Export PDF','mixed81.pdf')
  assert not errors,errors
  print('Personal mixed PGN, touch selection and export OK')
 finally:
  print(errors,p.locator('body').inner_text()[:440])
  b.close()
