"""UI and UCI bridge integration test using a simulated native engine, no live download."""
from playwright.sync_api import sync_playwright
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
os.chdir('dist')
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),H)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
 for x,y in [(360,740),(1180,830)]:
  p=b.new_page(viewport={'width':x,'height':y},has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(65000)
  p.add_init_script("""localStorage.quickStartSeen='1';localStorage.newsSeen='84';
  window.androidBridge={}; window.commands=[];window.connected=false
  window.Capacitor={PluginHeaders:['PgnFiles','BatchAnalysis','FullModel','Leela'].map(name=>({name,methods:[{name:'addListener',rtype:'callback'},...['removeListener','status','consumeReport','engineDefault','fullscreen','takeIncoming','install','remove','cancel','command'].map(name=>({name,rtype:'promise'}))]})),
   nativeCallback(plugin,method,opts,callback){if(plugin==='Leela')window.emitLC=callback;return 1},
   async nativePromise(plugin,method,args){
    if(plugin!=='Leela')return method==='engineDefault'?{lite:true}:{}
    if(method==='status')return {available:!window.unsupported,busy:false,percent:0,installed:!!localStorage.lc}
    if(method==='install'){if(!connected)throw Error('Network unavailable');localStorage.lc='1'}
    if(method==='remove')localStorage.removeItem('lc')
    if(method==='command'){
     let {id,text}=args;commands.push(text)
     const send=line=>setTimeout(()=>emitLC({id,line}),25)
     if(text==='uci')send('uciok')
     if(text==='isready')send('readyok')
     if(text.startsWith('go'))send('info depth 8 time 200 nodes 400 score cp 25 multipv 1 pv e2e4 e7e5')
     if(text==='stop')send('bestmove e2e4')
    }return {}
   }}
  """)
  p.set_default_navigation_timeout(120000);p.goto('http://127.0.0.1:'+str(server.server_port),wait_until='networkidle')
  def btn(t):return p.get_by_role('button',name=t,exact=True).first
  def settings():btn('Analysis engine settings').click();p.get_by_text('Manage engines',exact=True).click()
  def download():btn('Download Leela · 18.6 MB').click()
  settings();btn('Download Stockfish 19 Full · 99 MB').wait_for();download();p.get_by_text('Network unavailable').wait_for()
  p.evaluate('connected=true');download()
  p.get_by_text('Ready offline',exact=False).wait_for()
  assert p.get_by_label('Analysis engine',exact=True).input_value()=='Leela Chess Zero'
  btn('Close').click()
  p.get_by_title('Start analysis').click()
  p.locator('.engine-suggestion').first.wait_for()
  assert any(a.startswith('position fen ') for a in p.evaluate('commands'))
  p.get_by_title('Stop analysis').click()
  p.reload(wait_until='networkidle')
  p.locator('strong[title="Leela Chess Zero"]').wait_for()
  settings()
  p.get_by_text('Manage download').click()
  p.once('dialog',lambda d:d.accept())
  btn('Remove Leela data · 18.6 MB').click()
  btn('Download Leela · 18.6 MB').wait_for()
  assert p.get_by_label('Analysis engine',exact=True).input_value()!='Leela Chess Zero'
  btn('Close').click();p.evaluate('window.unsupported=true');settings()
  p.get_by_text('Leela needs',exact=False).wait_for()
  assert not errors,errors
  print('PASS offline error, retry, UCI commands, evaluation, reload, removal, incompatible-device state',x,flush=True)
  p.close()
 b.close()
