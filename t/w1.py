# Attente de l'adversaire : le code en grand (téléphone, PC, anglais)
from lib import *
import fakesb, fakert
base=fakesb.Base(); rt=fakert.RT(); out=[]
for kind,lg,fmt in (('ph','fr',''),('ph','en','seal'),('pc','fr','std')):
    b=B(kind); hook(b.ctx); b.ctx.route(re.compile(r'supabase\.co/(rest|auth)'),lambda r: base.handle(r)); rt.attach(b.ctx); b.ctx.add_init_script("Object.defineProperty(window,'Peer',{get(){return undefined},set(){}});navigator.share=navigator.share||(async()=>{})")
    pg=b.page('play.html',init=lang(lg)); pg.wait_for_function(READY); pg.wait_for_timeout(600)
    if fmt: pg.select_option('#hostFmt',fmt)
    pg.click('#bHost'); pg.wait_for_timeout(1800); pg.screenshot(path=f'out/w1_{kind}_{lg}.png'); out.append(f'out/w1_{kind}_{lg}.png'); pg.click('[data-w=copy]'); pg.wait_for_timeout(200); print(kind,lg,pg.evaluate("document.querySelector('[data-w=copy]').textContent")); pg.click('[data-w=quit]'); pg.wait_for_timeout(300); print('  salon',pg.evaluate("[!document.getElementById('lobby').classList.contains('hidden'),!!document.getElementById('waitBox'),__T.mode]"),b.errs[:3]); b.close()
strip(out,'out/w1.png')
