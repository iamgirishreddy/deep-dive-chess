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
 p.add_init_script("""
 window.mode='ok';window.actions=[];window.androidBridge={};
 window.Capacitor={PluginHeaders:['PgnFiles','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['beginExport','appendExport','discardExport','save','pdfAction','powerState','status','consumeReport','fullscreen','takeIncoming'].map(name=>({name,rtype:'promise'}))]})),nativeCallback(){return 1},async nativePromise(plugin,method,args){
 if(method==='beginExport'){window.bytes='';return {token:'small'}}
 if(method==='appendExport'){if(bytes.length!==args.offset||args.content.length>65536)throw Error();window.bytes+=atob(args.content);return {}}
 if(method==='save'){
 if(JSON.stringify(args).length>150||bytes.length!==args.size||!bytes.startsWith('%PDF-')||!bytes.endsWith('%%EOF\\n'))throw Error();
 return mode==='cancel'?{cancelled:true}:{id:'small',bytes:mode==='empty'?0:bytes.length}}
 if(method==='pdfAction')actions.push(args.share)
 return method==='powerState'?{low:false}:plugin==='Leela'?{available:true,installed:false}:plugin==='FullModel'?{ready:false,busy:false,error:'',percent:0}:{}
 }}
 """)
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
 def back():
  assert not p.evaluate("window.dispatchEvent(new Event('deep-dive-back',{cancelable:true}))")
  p.wait_for_timeout(200)
 def status(t):p.get_by_text(t,exact=True).wait_for(timeout=18000)
 try:
  lib();select_pack('Tactical Training')
  rows=p.locator('.game-row');hold(rows.first)
  prev=1
  for n in [2,6,12,20]:
   for i in range(prev,n):rows.nth(i).click()
   prev=n
   menu();click('Export as PDF')
   click('Preview PDF');p.wait_for_timeout(300);back();btn('Preview PDF').wait_for()
   if n==2:
    p.evaluate("mode='cancel'");click('Export PDF');status('Cancelled.')
    p.evaluate("mode='empty'");click('Export PDF');status('Could not verify the PDF. Try saving to Downloads and check free space.')
    p.evaluate("mode='ok'")
   p.get_by_text('More options',exact=True).click();p.get_by_label('Separate answer sheet').check()
   for label,msg,kind in [('Export PDF','PDF saved successfully.','problems'),('Save answer sheet separately','Answer sheet saved successfully.','answers')]:
    click(label);status(msg)
    import base64
    Path('/tmp/test82-'+kind+str(n)+'.pdf').write_bytes(base64.b64decode(p.evaluate('btoa(bytes)')))
    click('Open PDF');click('Share PDF');assert p.evaluate('actions.slice(-2)')==[False,True]
    print(n,kind,'passed')
   back()
  click('Cancel selection');click('Starter Library');back();rows.first.wait_for()
  assert not errors,errors
 finally:
  print(errors,p.locator('body').inner_text()[-450:]);b.close()
