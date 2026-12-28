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
 p.evaluate("window.showSaveFilePicker=undefined")
 click('Scan board')
 p.locator('.scan74 select').select_option('Book page')
 assert p.locator('.rights76').is_visible()
 assert not p.locator('input[aria-label="Board photo"]').count()
 click('I understand and agree')
 click('Back')
 click('Scan board')
 p.locator('.scan74 select').select_option('Book page')
 assert not p.get_by_text('I understand and agree').count()
 p.locator('input[aria-label="Board photo"]').set_input_files(sys.argv[1])
 p.wait_for_function("document.querySelector('.frame74 img')?.naturalWidth>0")
 click('Scan page')
 click('Cancel')
 p.get_by_text('Scan cancelled.').wait_for()
 click('Scan page')
 p.locator('.card76').first.wait_for(timeout=120000)
 print('diagrams',p.locator('.card76').count())
 p.get_by_text('Compare original').first.click()
 p.locator('img[alt="Original diagram"]').first.wait_for()
 p.get_by_text('Compare original').first.click()
 click('Add missed diagram')
 click('Back')
 assert p.locator('.card76').count()==6
 assert p.get_by_role('button',name='Export PGN').is_disabled()
 for i,s in enumerate(['both','b','w','both','w','w']):
  p.get_by_label('Turn '+str(i+1)).select_option(s)
 print(p.locator('.scan74').inner_text()[-240:])
 click('Edit diagram 1')
 click('Apply changes')
 assert p.get_by_text('8 entries in one PGN file').is_visible()
 for x,y in [(320,620),(360,740),(820,1060)]:
  p.set_viewport_size(dict(width=x,height=y))
  assert p.locator('.scan74').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
 p.set_viewport_size(dict(width=360,height=740))
 p.locator('.scan74').evaluate('e=>e.scrollTop=0')
 p.screenshot(path='/tmp/review76.png')
 with p.expect_download() as info:click('Export PGN')
 import re
 fens=re.findall(r'\[FEN "([^"]+)',info.value.path().read_text())
 assert len(fens)==8
 if len(sys.argv)>2:assert fens==re.findall(r'\[FEN "([^"]+)',Path(sys.argv[2]).read_text())[:8]
 print('export OK')
 click('Preview in Library')
 p.wait_for_timeout(1500)
 print(p.locator('section').last.inner_text()[-450:])
 p.get_by_text('8 detected · 8 eligible',exact=False).wait_for(timeout=5000)
 click('Import games')
 p.wait_for_timeout(1300)
 print(p.locator('body').inner_text()[-360:])
 p.get_by_text('8 saved to',exact=False).wait_for()
 b.close()
