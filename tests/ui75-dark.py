import os, json, pathlib, re, sys
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
root=pathlib.Path(__file__).resolve().parents[1]
os.chdir(root/'dist')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),H)
Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'],timeout=120000)
 p=b.new_page(viewport={'width':360,'height':780},has_touch=True)
 p.set_default_timeout(80000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""localStorage.appTheme='Dark';localStorage.quickStartSeen='1';localStorage.newsSeen='84';
 window.count72=0;window.low=false;window.accelerate=false
 const delay=window.setTimeout;window.setTimeout=(fn,ms,...args)=>delay(fn,(ms===300000&&window.accelerate)?4500:ms,...args)
 const old=window.Worker;window.Worker=class extends old {constructor(...args){super(...args);this.isSF=String(args[0]).includes('stockfish');if(this.isSF)count72++}terminate(){if(this.isSF){count72--;this.isSF=false}super.terminate()}}
 window.androidBridge={};window.Capacitor={PluginHeaders:['PgnFiles','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['powerState','status','consumeReport','fullscreen','takeIncoming'].map(name=>({name,rtype:'promise'}))]})),nativeCallback(){return 1},async nativePromise(plugin,method,args){return method==='powerState'?{low:window.low}:plugin==='Leela'?{available:true,installed:false}:plugin==='FullModel'?{ready:false,busy:false,error:'',percent:0}:{}}}
 """)
 def button(t):return p.get_by_role('button',name=t,exact=True).first
 def click(t):button(t).click()
 def lib():p.locator('header .folder').click()
 p.set_default_timeout(12000)
 p.goto(url,wait_until='networkidle',timeout=90000)
 def style():
  return p.locator('.header-actions>*').evaluate_all("a=>a.map(x=>[getComputedStyle(x).backgroundColor,getComputedStyle(x).outlineStyle])")
 p.add_style_tag(content='html{font-size:125% !important}')
 initial=style()
 p.locator('header .folder').tap()
 assert style()==initial,(initial,style())
 lib()
 button('Help').tap()
 click('Close')
 assert style()==initial,(initial,style())
 with p.expect_file_chooser() as f:p.locator('header .upload').tap()
 f.value.set_files([])
 assert style()==initial,(initial,style())
 print('PASS folder, Help, cancelled import',style())
 def check():
  assert p.evaluate("""()=>{let b=document.querySelector('.toolbox')||document.querySelector('.room80:not([style*="display: none"])'),c=(b.querySelector('.bar80')||b.lastElementChild).getBoundingClientRect(),r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&c.bottom<=innerHeight&&c.top>=0&&[b,...b.querySelectorAll('.extra-packs,.pack-card,.engine-scroll,.engine-entry')].every(e=>e.scrollWidth<=e.clientWidth+1)}""")
 lib();click('Starter Library');p.locator('.extra-download').click()
 card=p.locator('.pack-card').first
 sizes=[(360,780),(320,568),(412,854),(740,360),(1024,720)]
 for x,y in sizes:
  p.set_viewport_size(dict(width=x,height=y));p.wait_for_timeout(220)
  before=card.bounding_box()['width']
  p.get_by_text('Load offline file',exact=True).tap()
  p.locator('.pack-picker').scroll_into_view_if_needed()
  check()
  assert abs(card.bounding_box()['width']-before)<1
  if x==360:p.screenshot(path=str(root.parent/'puzzle75dark.png'))
  p.get_by_text('Load offline file',exact=True).tap()
  print('PASS puzzle',x)
 click('Back to previous board')
 if p.locator('header .folder').get_attribute('aria-pressed')=='true':lib()
 p.set_viewport_size(dict(width=360,height=780))
 click('Analysis engine settings')
 for x,y in sizes:
  p.set_viewport_size(dict(width=x,height=y));p.wait_for_timeout(200)
  check()
  if x==360:p.screenshot(path=str(root.parent/'engine75dark.png'))
  p.get_by_text('Manage engines',exact=True).tap()
  button('Download Leela · 18.6 MB').wait_for()
  check()
  p.get_by_text('Manage engines',exact=True).tap()
  print('PASS engines',x)
 click('Close')
 assert not errors,errors
 b.close()
