from h import *
b=B('ph'); hook(b.ctx)
pg=b.page('play.html'); pg.wait_for_timeout(600); pg.screenshot(path='out/b0.png',full_page=True)
start_run(pg,'LY',2)
pg.evaluate("(()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));r.reward=null;r.org=true;r.orgAuto=true;localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen()})()"); pg.wait_for_timeout(1200)
pg.screenshot(path='out/b1.png'); pg.evaluate("window.scrollTo(0,900)"); pg.wait_for_timeout(700); pg.screenshot(path='out/b2.png')
pg.evaluate("(()=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));r.org=false;localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen()})()"); pg.wait_for_timeout(900); pg.screenshot(path='out/b3.png')
pg.click('[data-rg=quit]'); pg.wait_for_timeout(500); pg.screenshot(path='out/b4.png'); pg.click('.askno'); pg.wait_for_timeout(300)
print('reste', pg.evaluate("!!localStorage.getItem('alt-bi-rogue')")); pg.click('[data-rg=quit]'); pg.wait_for_timeout(400); pg.click('.askyes'); pg.wait_for_timeout(500); print('effacée', pg.evaluate("!localStorage.getItem('alt-bi-rogue')"))
print(b.errs[:5]); b.close()
from PIL import Image
a=Image.open('out/b0.png').convert('RGB'); h=1328; L=[a.crop((0,i*h,a.width,min(a.height,(i+1)*h))) for i in range(4)]+[Image.open('out/b%d.png'%i).convert('RGB') for i in (1,2,3,4)]
o=Image.new('RGB',(sum(x.width+10 for x in L),h)); x0=0
for x in L: o.paste(x,(x0,0)); x0+=x.width+10
o=o.resize((o.width//3,o.height//3),Image.LANCZOS); print(o.size); o.save('out/m1.png')
