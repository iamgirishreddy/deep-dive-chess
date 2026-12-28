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
 import base64
 blob="data:image/webp;base64,"+base64.b64encode(Path(sys.argv[1]).read_bytes()).decode()
 p.add_init_script("""window.androidBridge={};window.calls=[];window.Capacitor={convertFileSrc:s=>s,PluginHeaders:[{name:'BoardScan',methods:['camera','pick','page','clear'].map(name=>({name,rtype:'promise'}))}],nativeCallback(){return 1},async nativePromise(plugin,method,args){if(plugin==='BoardScan'){calls.push([method,args]);return {pages:method==='camera'?0:12,image:'"""+blob+"""'}}return {}}}""")
 p.goto('http://127.0.0.1:'+str(http.server_port),timeout=120000,wait_until='networkidle')
 p.get_by_role('button',name='Board tools',exact=True).click()
 p.locator('.toolbox button').filter(has_text='Edit board').first.click()
 p.on("pageerror",lambda e:print('error',e))
 p.on("console",lambda m:print('console',m.text[:140]) if m.type=='error' else None)
 p.set_default_timeout(30000)
 def click(label):p.get_by_role('button',name=label,exact=True).click()

 click("Scan board")
 click("Camera")
 p.locator(".frame74 img").wait_for()
 click("PDF")
 p.get_by_label("Page",exact=True).fill("8")
 click("Go")
 p.wait_for_timeout(300)
 assert p.evaluate("calls[2][1].number")==8
 click("Scan position")
 p.locator(".read74").wait_for(timeout=30000)
 p.locator(".scan74 select").select_option("b")
 click("Use in editor")
 assert p.locator("textarea[aria-label=FEN]").input_value()==sys.argv[2]+" b - - 0 1"
 print("PASS simulated Android camera and PDF page 8, choose black, use in editor")
 b.close()
