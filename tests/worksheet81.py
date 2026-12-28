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
  lib();click('Starter Library')
  hold(p.locator('.starter-row button').first)
  p.get_by_text('1 collection selected').wait_for()
  p.locator('.starter-row').nth(1).locator('button').first.click()
  save('Export PGN','starter81.pgn')
  assert Path('/tmp/starter81.pgn').read_text().count('[Event "')==311
  click('Clear');click('Close')
  select_pack('Tactical Training')
  rows=p.locator('.game-row')
  hold(rows.first);menu();assert not btn('Export as PDF').count()
  click('Close');rows.nth(1).click();menu();click('Export as PDF')
  click('Preview PDF');p.wait_for_timeout(300);p.screenshot(path='/tmp/preview81.png')
  click('Close');btn('Preview PDF').wait_for();click('Close')
  click('Next page');p.wait_for_timeout(300);rows.first.click()
  p.get_by_text('3 selected',exact=True).wait_for()
  for i in range(1,18):rows.nth(i).click()
  p.get_by_text('20 selected',exact=True).wait_for()
  menu();click('Export as PDF')
  p.get_by_text('More options',exact=True).click();p.get_by_label('Separate answer sheet').check()
  save('Export PDF','twenty81.pdf');save('Save answer sheet separately','answers81.pdf')
  p.get_by_label('Positions per page').select_option('2')
  click('Export PDF');click('Cancel export');p.get_by_text('Cancelled.',exact=True).wait_for()
  save('Export PDF','tenpages81.pdf')
  p.get_by_label('Positions per page').select_option('6')
  save('Export PDF','six81.pdf')
  click('Close');rows.nth(18).click();menu();assert btn('Export as PDF').is_enabled()
  save('Export selected PGN','selected81.pgn');assert Path('/tmp/selected81.pgn').read_text().count('[Event "')==21
  click('Close');click('Cancel selection')
  p.set_viewport_size({'width':1280,'height':800})
  select_pack('Legendary Players')
  p.wait_for_timeout(400);hold(rows.first);rows.nth(1).click();menu();click('Export as PDF')
  assert btn('Export PDF').is_disabled()
  p.get_by_label('Position for game 1').select_option('5')
  p.get_by_label('Position for game 2').select_option('8')
  save('Export PDF','games81.pdf');click('Close');menu();click('Copy to PGN')
  p.get_by_text('2 detected',exact=False).first.wait_for()
  assert not errors,errors
  print('Worksheet tests passed')
 finally:
  print(errors,p.locator('body').inner_text()[:400]);p.screenshot(path='/tmp/end81.png');b.close()
