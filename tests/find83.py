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
 import time
 p.evaluate("""async()=>{const db=await new Promise(r=>{let o=indexedDB.open('pocket-pgn');o.onsuccess=()=>r(o.result)})
 const t=db.transaction(['catalog','games'],'readwrite'),s=t.objectStore('catalog')
 for(let i=0;i<30000;i++){
 let source='School '+(i%100)+'.pgn',white=i===29999?'UniquePlayer':'Common',id=String(i).padStart(6,'0')
 s.put({id,white,black:'Opponent',event:'Tournament',folder:'Coach',source,result:'1-0',terms:[white.toLowerCase(),'opponent','tournament','school']})
 if(i===29999)t.objectStore('games').put('[White "UniquePlayer"]\\n[Black "Opponent"]\\n\\n1. e4 e5 *',id)
 }
 await new Promise(r=>t.oncomplete=r);db.close()}""")
 p.reload(wait_until='networkidle')
 click('App menu');click('Search My Database')
 p.evaluate("window.lags=[];window.last=performance.now();window.tid=setInterval(()=>{const now=performance.now();lags.push(now-last);last=now},25)")
 for term,expected in [('Common','More results'),('Nothingatall','No matches found.'),('Coach School 99','Coach / School 99.pgn'),('UniquePlayer','UniquePlayer vs Opponent')]*2:
  t=time.monotonic()
  p.get_by_label('Search files and games').fill(term)
  p.get_by_text(expected,exact=True).first.wait_for()
  ms=int((time.monotonic()-t)*1000)
  print(term,ms)
  assert ms<2500
 gap=p.evaluate('Math.max(...lags)');print('max timer gap',gap);assert gap<180
 p.locator('.find83 button').filter(has_text='UniquePlayer').click()
 p.get_by_text('UniquePlayer vs Opponent',exact=True).first.wait_for()
 click('App menu');click('Search My Database')
 p.get_by_label('Search files and games').fill('School 99')
 click('Coach / School 99.pgn');p.locator('.game-row').first.wait_for()
 assert 'School 99.pgn' in p.get_by_label('Active PGN').inner_text()
 assert not errors,errors
 print('File and game passed')
