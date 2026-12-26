from h import *
import sys
kind=sys.argv[1]
b=B(kind); hook(b.ctx)
pg=b.page('play.html'); 
pg.evaluate("document.getElementById('bTuto').click()"); pg.wait_for_timeout(2600)
k=0; last=''; idle=0; fs=[]
for _ in range(90):
    t=pg.evaluate("(()=>{const b=document.getElementById('tutBox');return b?b.querySelector('h4').textContent+' | '+b.querySelector('.tn').textContent+' | '+(b.dataset.w?'attend':'ok')+' | '+(b.dataset.r?'prêt':'pas prêt'):null})()")
    if t is None: print('fin du tutoriel'); break
    if t!=last:
        last=t; k+=1; pg.wait_for_timeout(250); f=f'out/tu_{kind}_{k:02d}.png'; pg.screenshot(path=f); fs.append(f); print(k,t); idle=0
    nx=pg.query_selector('#tutN')
    if nx: pg.evaluate("document.getElementById('tutN')&&document.getElementById('tutN').click()"); pg.wait_for_timeout(500); continue
    # action demandée
    st=pg.evaluate("()=>{const S=__T.S;if(document.body.dataset.seq||document.querySelector('.fly'))return null;const a=AlteredAI.next(S,0,__T.DB);return a}")
    if st:
        if st['type']=='toManaMany':
            for i in st['ids']: pg.evaluate("id=>document.querySelector(`#hand .c[data-id='${id}']`).click()",i); pg.wait_for_timeout(100)
            pg.evaluate("document.querySelector('#prompt button.pri').click()")
        else:
            pg.evaluate("a=>{const e=__T.act(0,a);if(e)console.error(e);__T.push()}",st)
    pg.wait_for_timeout(700)
print(b.errs[:8]); b.close()
import subprocess
subprocess.run(['python3','sheet.py',f'out/tuto_{kind}.png',str(6 if kind=='ph' else 3),str(300 if kind=='ph' else 600)]+fs[:12])
