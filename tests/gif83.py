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
 from PIL import Image
 try:
  chunks=[]
  for n in (15,55,102):
   moves=' '.join(str(i+1)+'. '+('Nf3 Nf6' if not i%2 else 'Ng1 Ng8') for i in range(n))
   chunks.append('[Event "Replay"]\n[White "Coach'+str(n)+'"]\n[Black "Test"]\n[Result "*"]\n\n'+moves+' *')
  p.locator('header input[type=file]').set_input_files(dict(name='Replay83.pgn',mimeType='application/x-chess-pgn',buffer='\n\n'.join(chunks).encode()))
  click('Import games')
  for n,side in [(15,720),(55,544),(102,384)]:
   p.locator('.game-row').filter(has_text='Coach'+str(n)).first.click()
   click('App menu')
   save('Share game as GIF','game83.gif')
   g=Image.open('/tmp/game83.gif')
   assert g.size==(side,side) and g.n_frames==n*2+1
   g.seek(g.n_frames-1);g.load();assert g.info['duration']==3000
   print(n,g.size,g.n_frames,Path('/tmp/game83.gif').stat().st_size)
   click('Close');lib()
  assert not errors,errors
 finally:
  print(errors,p.locator('body').inner_text()[:160]);b.close()
