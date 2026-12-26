from h import *
b=B('pc'); pg=b.page('index.html',init="try{localStorage.setItem('alt-bi-lang','en')}catch(e){}"); pg.wait_for_timeout(2500)
print(pg.evaluate("[...document.querySelectorAll('img.art')].slice(0,40).filter(i=>i.complete&&i.naturalWidth).length+' images prêtes'").replace('\n',' | ')); print(b.errs[:3]); b.close()
