# Temps de rendu : ancienne version (8767) contre nouvelle (8766), processeur ralenti ×4 (téléphone moyen)
from h import *
import h as H
for name,base in (('avant','http://localhost:8767'),('après','http://localhost:8766')):
    b=B('ph')
    def mkf(base):
     def f(route):
      src=open(('/home/claude/t/old' if '8767' in base else '/home/claude/altered-bicolore')+'/js/play.js',encoding='utf-8').read()
      hk=H.HOOK if '8766' in base else H.HOOK.replace("noFR(){FR=[]},seqEnd(){while(SEQ)skipSeq()},","noFR(){},seqEnd(){},")
      route.fulfill(body=src.replace('window.AltPlay = {',hk),content_type='text/javascript; charset=utf-8')
     return f
    b.ctx.route(re.compile(r'/js/play\.js'),mkf(base)); H.BASE=base
    pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','1')}catch(e){}"); start_run(pg,'LY',2); fight(pg)
    r=auto(pg,"S.day>=5&&S.step==='AFTERNOON'&&S.turn===0&&!(S.choices||[]).length&&S.players[0].hand.length>=4"); pg.wait_for_timeout(3000)
    cdp=b.ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    m=pg.evaluate("""async()=>{const T=__T;const t=[];for(let i=0;i<12;i++){const a=performance.now();T.render();document.body.offsetHeight;t.push(performance.now()-a);await new Promise(r=>setTimeout(r,60))}
      t.sort((a,b)=>a-b);const before=[...document.querySelectorAll('#game .main img,#hand img')];T.render();const kept=before.filter(i=>document.contains(i)).length;return {rendu_ms:t[6].toFixed(1),max:t[11].toFixed(1),images_gardees:kept+'/'+before.length}}""")
    # un vrai coup : images par seconde pendant l'animation
    fps=pg.evaluate("""async()=>{const T=__T;const a=AlteredAI.next(T.S,0,T.DB);let n=0,mx=0,l=performance.now(),go=1;const f=()=>{const x=performance.now();mx=Math.max(mx,x-l);l=x;n++;if(go)requestAnimationFrame(f)};requestAnimationFrame(f);const t0=performance.now();T.act(0,a);T.push();T.stopAI();const sync=performance.now()-t0;await new Promise(r=>setTimeout(r,1100));go=0;return {coup:a.type,bloque_ms:sync.toFixed(0),images_par_s:(n/1.1).toFixed(0),pire_image_ms:mx.toFixed(0)}}""")
    print(name,r['day'],m,fps); b.close()
H.BASE='http://localhost:8766'
