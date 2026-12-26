# Partie en ligne : l'hôte recharge sa page, puis l'invité ; chacun revient, la partie est la même
from h import *
import subprocess,sys
srv=subprocess.Popen(['node','-e',"const {PeerServer}=require('peer');PeerServer({port:9000,path:'/',host:'0.0.0.0'});"],cwd=T); time.sleep(1.5)
src=open('/home/claude/t/online.py').read(); W=re.search(r'W="""(.*?)"""',src,re.S).group(1)
b=B('pc'); hook(b.ctx); b2=B.__new__(B); 
# deux appareils : deux contextes séparés
ctx2=b.br.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True); routes(ctx2); hook(ctx2)
def page2(url,init):
    p=ctx2.new_page(); p.on('pageerror',lambda e:b.errs.append('JS2: '+str(e)[:200])); p.add_init_script(init); p.goto(BASE+'/'+url,wait_until='domcontentloaded'); p.wait_for_timeout(1500); return p
A=b.page('play.html',init=W); A.evaluate("document.getElementById('pname').value='Alice'"); A.click('#bHost'); A.wait_for_timeout(1800)
code=A.evaluate("(document.getElementById('conn').textContent.match(/code (\\w{6})/)||[])[1]"); print('code',code)
C=page2('play.html',W); C.evaluate("document.getElementById('pname').value='Bob'"); C.fill('#jcode',code); C.click('#bJoin'); C.wait_for_timeout(2500)
def step():
    return A.evaluate("""()=>{const T=__T,S=T.S;if(!S)return null;if(S.winner!=null)return{win:S.winner,day:S.day};for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a)return{p,a,day:S.day}}return null}""")
def go(n):
    k=0
    for _ in range(n*3):
        s=step()
        if not s: A.wait_for_timeout(100); continue
        if 'win' in s: return s
        if s['p']==0: A.evaluate("a=>{const e=__T.act(0,a);if(e)console.error(e);__T.push()}",s['a'])
        else: C.evaluate("a=>{const b=document.createElement('button');b.dataset.act=JSON.stringify(a);document.getElementById('game').appendChild(b);if(document.body.dataset.seq)document.body.click();b.click();b.remove()}",s['a'])
        k+=1; A.wait_for_timeout(170)
        if k>=n: break
    return s
SIG="(()=>{const S=__T.S;return S&&JSON.stringify([S.day,S.step,S.players.map(p=>[p.name,p.hand.length,p.mana.length,p.pos.H,p.pos.C]),S.log.length])})()"
GV="document.getElementById('phase').textContent+' / '+document.getElementById('conn').textContent"
go(14); s1=A.evaluate(SIG); print('avant',s1,'| invité',C.evaluate(GV))
# l'hôte recharge
A.reload(wait_until='domcontentloaded'); A.wait_for_timeout(2500); C.screenshot(path='out/keepnet_lost.png'); print('invité pendant ce temps :',C.evaluate(GV)); print('salon hôte',A.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' | ')"))
A.click('[data-resume]'); A.wait_for_timeout(1500); print('hôte',A.evaluate(SIG)==s1,A.evaluate("document.getElementById('conn').textContent"))
for k in range(20):
    C.wait_for_timeout(1000)
    if 'Connecté' in C.evaluate(GV): break
print('invité revenu après',k+1,'s :',C.evaluate(GV),'| hôte',A.evaluate("document.getElementById('conn').textContent"))
r=go(10); print('la partie continue jour',r and r.get('day'))
# l'invité recharge
s3=A.evaluate(SIG); C.reload(wait_until='domcontentloaded'); C.wait_for_timeout(2200); A.screenshot(path='out/keepnet_lost_pc.png'); print('hôte pendant ce temps :',A.evaluate("document.getElementById('conn').textContent")); print('salon invité',C.evaluate("document.getElementById('resumeBox').innerText.replace(/\\n/g,' | ')")); C.screenshot(path='out/keepnet_c1.png')
C.query_selector('[data-resume]').tap(); C.wait_for_timeout(2500); print('invité',C.evaluate(GV),'main',C.evaluate("document.querySelectorAll('#hand .c').length"),'hôte inchangé',A.evaluate(SIG)==s3)
# jusqu'au bout
t0=time.time()
while time.time()-t0<100:
    r=go(12)
    if r and 'win' in r: break
A.wait_for_timeout(1500); print('fini',r,'| gardées ?',A.evaluate("Object.keys(localStorage).filter(k=>/alt-bi-game/.test(k))"),C.evaluate("Object.keys(localStorage).filter(k=>/alt-bi-game/.test(k))"),'| invité',C.evaluate("document.getElementById('prompt').textContent"))
print(b.errs[:8]); b.close(); srv.terminate()
