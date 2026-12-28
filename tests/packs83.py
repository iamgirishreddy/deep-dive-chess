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
  lib();click('Starter Library');p.locator('.extra-download').click()
  p.get_by_label('Load puzzle file').set_input_files(str(root.parent/'Deep-Dive-10000-Puzzles.json'))
  room.get_by_role('button',name='Practise',exact=True).nth(5).wait_for(timeout=20000)
  p.reload(wait_until='networkidle')
  click('App menu');click('Search My Database')
  p.get_by_label('Include Starter Library').check()
  p.get_by_label('Search files and games').fill('02OEe')
  p.locator('.find83 button').filter(has_text='02OEe').first.wait_for(timeout=12000)
  click('Close')
  lib();select_pack('Lichess · Beginner')
  rows=p.locator('.game-row')
  p.get_by_text('Showing 1–40 of 1,500 games').wait_for()
  hold(rows.first)
  for i in range(1,24):rows.nth(i).click()
  menu();save('Export selected PGN','puzzles83.pgn')
  if not btn('Export as PDF').count():menu()
  click('Export as PDF')
  p.get_by_text('More options',exact=True).click();p.get_by_label('Separate answer sheet').check()
  p.get_by_label('Positions per page').select_option('6')
  save('Export PDF','puzzles83.pdf');save('Save answer sheet separately','solutions83.pdf')
  click('Close');rows.nth(24).click();menu();assert btn('Export as PDF').is_disabled()
  click('Close');click('Cancel selection')
  rows.first.click();click('App menu')
  save('Share game as GIF','puzzle83.gif')
  assert not errors,errors
  print('Passed')
 finally:
  print(errors,p.locator('body').inner_text()[:360]);b.close()
