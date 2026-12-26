import subprocess,time,sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/home/claude/t'); import h
subprocess.Popen(['python3','-m','http.server','8790','-d','/home/claude/t/propo'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True); time.sleep(1)
pw=sync_playwright().start(); br=pw.chromium.launch()
for name,vp,mob in (('ph',(375,717),True),('pc',(1440,900),False)):
    c=br.new_context(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=2 if mob else 1,is_mobile=mob,has_touch=mob); h.routes(c); pg=c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.on('response',lambda r: er.append('%d %s'%(r.status,r.url)) if r.status>=400 and 'localhost' in r.url else None)
    pg.goto('http://localhost:8790/index.html'); pg.wait_for_timeout(1500); pg.screenshot(path=f'/home/claude/t/out/pp_{name}_0.png')
    print(name,'largeur',pg.evaluate("[document.documentElement.scrollWidth,innerWidth]"),pg.evaluate("document.querySelectorAll('article').length"))
    H=pg.evaluate("document.documentElement.scrollHeight"); print('hauteur',H)
    k=0
    for y in range(0,H,vp[1]-90):
        pg.evaluate("y=>scrollTo(0,y)",y); pg.wait_for_timeout(250); k+=1; pg.screenshot(path=f'/home/claude/t/out/pp_{name}_s{k}.png')
    print('écrans',k)
    # clics
    pg.evaluate("scrollTo(0,0)"); pg.click('#nx'); pg.wait_for_timeout(700); pg.click('#a-foe [data-v=ok]'); pg.click('#a-uq [data-c="1"]'); pg.click('#a-end [data-v=non]'); pg.keyboard.type('Boutons plus gros'); pg.wait_for_timeout(300); print(pg.evaluate("[document.getElementById('cnt').textContent,localStorage.getItem('altered-propo-2612')]"))
    pg.click('#a-end .pic'); pg.wait_for_timeout(500); pg.screenshot(path=f'/home/claude/t/out/pp_{name}_z.png'); pg.click('#z'); pg.wait_for_timeout(200); print('fermé',pg.evaluate("!document.getElementById('z').open"))
    pg.reload(); pg.wait_for_timeout(800); print('gardé',pg.evaluate("[document.querySelector('#a-foe [data-v=ok]').getAttribute('aria-pressed'),document.getElementById('n-end').value,document.getElementById('cnt').textContent]")); print(er); c.close()
br.close(); pw.stop()
