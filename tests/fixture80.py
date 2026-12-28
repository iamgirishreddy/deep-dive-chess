from playwright.sync_api import sync_playwright
import subprocess,os
subprocess.run(['node','tests/diagram-fixture80.mjs'],check=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu','--no-zygote'])
 p=b.new_page(viewport={'width':1220,'height':1800})
 p.goto('file:///tmp/six80.html')
 p.screenshot(path='/tmp/six80.png',full_page=True)
 b.close()
