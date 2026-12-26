# Partie en ligne à deux navigateurs (serveur PeerJS local)
from h import *
import subprocess,sys
srv=subprocess.Popen(['node','-e',"const {PeerServer}=require('peer');PeerServer({port:9000,path:'/',host:'0.0.0.0'});"],cwd=T); time.sleep(1.5)
W="""(()=>{const w=()=>{if(!window.Peer||window.Peer.__w){setTimeout(w,5);return}const P=window.Peer;const Q=function(a,b){let id=typeof a==='string'?a:undefined,o={host:'127.0.0.1',port:9000,path:'/',config:{iceServers:[]}};return id?new P(id,o):new P(o)};Q.__w=1;window.Peer=Q};w();try{localStorage.setItem('alt-bi-speed','%s')}catch(e){}})()"""%(sys.argv[1] if len(sys.argv)>1 else '2')
b=B('pc'); hook(b.ctx); b2=None
A=b.page('play.html',init=W); 
A.evaluate("document.getElementById('pname').value='Alice'"); A.click('#bHost'); A.wait_for_timeout(1500)
code=A.evaluate("(document.getElementById('conn').textContent.match(/code (\\w{6})/)||[])[1]"); print('code',code)
C=b.page('play.html',init=W); C.set_viewport_size({'width':390,'height':700})
C.evaluate("document.getElementById('pname').value='Bob'"); C.fill('#jcode',code); C.click('#bJoin'); C.wait_for_timeout(2500)
print('invité',C.evaluate("document.getElementById('phase').textContent+' / '+document.getElementById('prompt').textContent"),'| hôte',A.evaluate("document.getElementById('conn').textContent"))
# joue : l'hôte décide pour les deux avec l'ordinateur ; l'invité passe par sa propre connexion
def step():
    s=A.evaluate("""()=>{const T=__T,S=T.S;if(S.winner!=null)return{win:S.winner,day:S.day};for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a)return{p,a,day:S.day}}return null}""")
    return s
n=0;t0=time.time();bad=0
while time.time()-t0<100:
    s=step()
    if not s: A.wait_for_timeout(100); continue
    if 'win' in s: print('fini',s,'coups',n); break
    pg=A if s['p']==0 else C
    if s['p']==0: A.evaluate("a=>{const e=__T.act(0,a);if(e)console.error(e);__T.push()}",s['a'])
    else: C.evaluate("a=>{const b=document.createElement('button');b.dataset.act=JSON.stringify(a);document.getElementById('game').appendChild(b);if(document.body.dataset.seq)document.body.click();b.click();b.remove()}",s['a'])
    n+=1; A.wait_for_timeout(160)
A.wait_for_timeout(2500)
print('hôte',A.evaluate("document.getElementById('prompt').textContent"),'| invité',C.evaluate("document.getElementById('prompt').textContent"))
A.screenshot(path='out/on_a.png'); C.screenshot(path='out/on_c.png'); print(b.errs[:10]); b.close(); srv.terminate()
