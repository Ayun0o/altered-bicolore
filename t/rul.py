from lib import *
out=[]
for kind,lg in (('ph','fr'),('pc','en')):
    b,pg=table(kind,lg); pg.evaluate("AltRogue.close()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('rgHelp').click()"); pg.wait_for_timeout(500); n=f'out/rul_{kind}.png'; pg.screenshot(path=n); out.append(n)
    pg.evaluate("(()=>{const d=document.getElementById('rgHelpDlg');d.scrollTop=99999;[...d.querySelectorAll('*')].forEach(e=>{if(e.scrollHeight>e.clientHeight+20)e.scrollTop=99999})})()"); pg.wait_for_timeout(300); n=f'out/rul_{kind}2.png'; pg.screenshot(path=n); out.append(n); print(kind,b.errs[:3]); b.close()
strip(out[:2],'out/rul_ph.png',375); strip(out[2:],'out/rul_pc.png',900,2)
