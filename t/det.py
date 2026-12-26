from h import *
b=B('ph'); pg=b.page('index.html',init="try{localStorage.setItem('alt-bi-txt','0')}catch(e){}"); pg.wait_for_timeout(1500)
pg.evaluate("(()=>{const e=document.querySelector('.hb');if(e)e.scrollIntoView({block:'center'})})()"); pg.wait_for_timeout(1500); pg.screenshot(path='out/det1.png'); print(pg.evaluate("document.querySelectorAll('.dtx .asy').length"),b.errs); b.close()
