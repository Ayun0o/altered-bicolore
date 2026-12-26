from h import *
st=json.load(open('/home/claude/altered-bicolore/starters.json'))
decks={}
import time
for k,i in (('d1',2),('d2',1),('d3',4)):
    s=st[i]; decks[k]={'name':['','Rouge test','Mon Lyra préféré','','Ordis Wing'][i],'hero':s['hero'],'sec':'','cards':s['cards'],'updated':int(time.time()*1000)}
init="try{localStorage.setItem('alt-bi-decks',%s);localStorage.setItem('alt-bi-cur','d1')}catch(e){}"%json.dumps(json.dumps(decks))
for kind in ['pc','ph']:
    b=B(kind)
    pg=b.page('index.html',init=init); pg.wait_for_timeout(2500)
    pg.screenshot(path=f'out/d1_{kind}.png')
    pg.evaluate("window.scrollTo(0,900)"); pg.wait_for_timeout(1200); pg.screenshot(path=f'out/d2_{kind}.png'); pg.evaluate("window.scrollTo(0,0)")
    print(pg.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.id+'|'+b.textContent.trim().slice(0,30)).slice(0,30)"))
    pg.evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Voir mon deck/.test(b.textContent));b&&b.click()})()"); pg.wait_for_timeout(1500); pg.screenshot(path=f'out/d3_{kind}.png')
    pg.evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Mes decks/.test(b.textContent));b&&b.click()})()"); pg.wait_for_timeout(1500); pg.screenshot(path=f'out/d4_{kind}.png')
    print(kind,b.errs[:10]); b.close()
