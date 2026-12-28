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
  p.get_by_label('Your colour').select_option(label='Black')
  click('Start practice')
  room.locator('.score80 span').first.wait_for(timeout=15000)
  assert btn('Take back').is_disabled()
  assert room.locator('.practice-board button').first.get_attribute('data-name')=='h1'
  sq('e7');sq('e5');room.locator('.score80 span').nth(2).wait_for(timeout=15000)
  click('Take back')
  assert room.locator('.score80 span').count()==1
  click('Practice full screen');click('Exit practice full screen')
  room.locator('.options80 summary').click();click('Flip board')
  assert room.locator('.practice-board button').first.get_attribute('data-name')=='a8'
  click('Resign')
  assert '1-0' in room.inner_text()
  with p.expect_download() as dl:click('Share PGN')
  game=dl.value.path().read_text()
  assert '[Result "1-0"]' in game and game.strip().endswith('1-0'),game
  click('Save game');room.get_by_text('Saved to Computer games.pgn.').wait_for()
  click('Rematch')
  assert room.locator('.score80 span').count()==0
  click('Back to previous board')
  click('App menu');click('Challenges');click('Puzzles');click('Offline starter puzzles')
  room.get_by_text('Load pack',exact=False).click()
  room.locator('.options80 summary').click()
  with p.expect_download() as dl:click('Share PGN')
  initial=dl.value.path().read_text()
  assert '[FEN "' in initial and '#' not in initial,initial
  click('Solution')
  with p.expect_download() as dl:click('Share PGN')
  assert '#' in dl.value.path().read_text()
  click('Play from puzzle start')
  click('Start practice');assert 'Your move' in room.inner_text()
  click('Back to previous board');click('App menu');click('Challenges');click('Knight’s Tour')
  for n in [5,6,8]:
   click(str(n)+'×'+str(n));assert room.locator('button.square').count()==n*n
   sq('a1');sq('b3');click('Undo')
   room.locator('.options80 summary').click()
   assert not btn('Share board image').count()
   room.locator('.options80 summary').click()
  assert not errors,errors
  print('Black, rematch, share, save, puzzle spoiler protection, Knight’s Tour passed')
 finally:
  print(errors,room.inner_text()[:320])
  b.close()
