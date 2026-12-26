# À deux : le sort de l'hôte est montré chez l'invité, et l'inverse ; jamais chez celui qui le joue
from h import *
import subprocess
srv=subprocess.Popen(['node','-e',"const {PeerServer}=require('peer');PeerServer({port:9000,path:'/',host:'0.0.0.0'});"],cwd=T); time.sleep(1.5)
W=re.search(r'W="""(.*?)"""',open('/home/claude/t/online.py').read(),re.S).group(1)%'1'
b=B('pc'); hook(b.ctx); ctx2=b.br.new_context(viewport={'width':375,'height':664},is_mobile=True,has_touch=True,device_scale_factor=2); routes(ctx2); hook(ctx2)
A=b.page('play.html',init=W); C=ctx2.new_page(); C.on('pageerror',lambda e:b.errs.append('JS2 '+str(e)[:200])); C.add_init_script(W); C.goto(BASE+'/play.html',wait_until='domcontentloaded'); C.wait_for_timeout(1500)
for p,k in ((A,2),(C,5)): p.evaluate("k=>{const s=document.getElementById('pdeck');s.value=AltPlay.STARTERS[k].id;s.dispatchEvent(new Event('change'))}",k)
A.evaluate("document.getElementById('pname').value='Alice'"); C.evaluate("document.getElementById('pname').value='Bob'")
A.click('#bHost'); A.wait_for_timeout(1800); code=A.evaluate("(document.getElementById('conn').textContent.match(/code (\\w{6})/)||[])[1]"); C.fill('#jcode',code); C.click('#bJoin'); C.wait_for_timeout(2500)
seen={0:0,1:0}; t0=time.time(); mine=0
while time.time()-t0<150 and min(seen.values())<2:
    s=A.evaluate("""()=>{const T=__T,S=T.S;if(!S||S.winner!=null)return {win:1};for(const p of[0,1]){const a=AlteredAI.next(S,p,T.DB);if(a){const d=a.type==='play'&&T.DB[S.cards[a.id].ref];return{p,a,sp:!!d&&d.t!=='CHARACTER',n:d&&d.n}}}return null}""")
    if not s: A.wait_for_timeout(120); continue
    if 'win' in s: A.evaluate("document.querySelector('[data-do=rematch]').click()"); A.wait_for_timeout(1200); continue
    if s['p']==0: A.evaluate("a=>{const e=__T.act(0,a);if(e)console.error(e);__T.push()}",s['a'])
    else: C.evaluate("a=>{const b=document.createElement('button');b.dataset.act=JSON.stringify(a);document.getElementById('game').appendChild(b);if(document.body.dataset.seq)document.body.click();b.click();b.remove()}",s['a'])
    if s['sp']:
        o=C if s['p']==0 else A; m=A if s['p']==0 else C; o.wait_for_timeout(700); v=o.evaluate("(document.getElementById('cast')||{}).textContent||''"); w=m.evaluate("!!document.getElementById('cast')"); seen[s['p']]+=1 if v else 0; mine+=w
        print('joue',s['p'],s['n'],'| chez l’autre :',v,'| chez lui :',w)
        if s['p']==0 and v: C.screenshot(path='out/netcast.png')
        A.wait_for_timeout(1500)
    else: A.wait_for_timeout(260)
print(seen,'chez soi',mine,b.errs[:5]); b.close(); srv.terminate()
