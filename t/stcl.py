from h import *
b=B('ph'); hook(b.ctx); pg=b.page('play.html'); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
pg.evaluate("""()=>{localStorage.setItem('alt-bi-rogue-stats',JSON.stringify({BR:{runs:2,wins:0,best:6,fights:9}}));localStorage.removeItem('alt-bi-rogue');
 const R=[{kind:'run',f:'BR',result:'lose',wins:4},{kind:'run',f:'BR',result:'win',wins:10},{kind:'run',f:'BR',result:'lose',wins:3},{kind:'run',f:'LY',tal:true,result:'lose',wins:7}];
 window.AltCloud=Object.assign({},window.AltCloud,{user:()=>({id:'x'}),runs:async()=>{await new Promise(r=>setTimeout(r,250));return R}})}""")
pg.evaluate("AltRogue.screen()"); pg.wait_for_timeout(100); print('avant',pg.evaluate("document.querySelector('.rgmine').innerText.replace(/\\s+/g,' ')")); pg.wait_for_timeout(700); print('après',pg.evaluate("document.querySelector('.rgmine').innerText.replace(/\\s+/g,' ')"))
pg.evaluate("localStorage.removeItem('alt-bi-rogue-stats');AltCloud.user=()=>null;AltRogue.screen()"); pg.wait_for_timeout(300); print('sans compte ni stats :',repr(pg.evaluate("document.querySelector('.rgmine').innerText"))); print(b.errs); b.close()
