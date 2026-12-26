# Dessin des uniques : tout le texte doit tenir, dans les deux langues
from h import *
import json,random
L=[json.loads(l) for l in open('uqall.jsonl')]
random.seed(4); L.sort(key=lambda c:-(len(c['x'])+len(c['e']))); big=L[:150]; S=big+random.sample(L,250)
b=B('pc'); hook(b.ctx); pg=b.page('play.html')
r=pg.evaluate("""S=>{const o=[];const box=document.createElement('div');box.id='uqt';box.style.cssText='position:fixed;left:0;top:0;width:360px;z-index:9999';document.body.append(box);for(const c of S)for(const lg of ['fr','en']){box.innerHTML='<span class="uqw" style="width:360px;height:502px">'+AltUniques.overlay(c,lg)+'</span>';const m=box.querySelector('.uqm'),t=box.querySelector('.uqt'),s=box.querySelector('.uqs');if(!t)continue;const fs=parseFloat(t.style.fontSize);const over=Math.max(m.scrollHeight-m.clientHeight,t.scrollHeight-t.clientHeight);const free=m.clientHeight-[...m.children].reduce((a,x)=>Math.max(a,x.offsetTop+x.offsetHeight),0);o.push([over,fs,Math.round(free),c.r,lg,(c.x+c.e).length])}box.remove();return o}""",S)
bad=[x for x in r if x[0]>1]; print('dessins',len(r),'qui débordent',len(bad)); print(sorted(bad,reverse=True)[:10])
from collections import Counter
print('tailles',sorted(Counter(x[1] for x in r).items()))
f=[x for x in r if x[1]<4.3]; print('place perdue médiane quand la taille est réduite',sorted(x[2] for x in f)[len(f)//2] if f else 0)
pick=[big[0],big[40]]+[c for c in L if '{V}' in c['x'] and '{O}' in c['x']][:1]+[c for c in L if '•' in c['x']][:1]+random.sample(L,4)
pg.evaluate("""S=>{document.body.innerHTML='<div style="display:grid;grid-template-columns:repeat(4,340px);gap:14px;padding:12px;background:#223">'+S.map(c=>'<span class="uqw" style="width:340px"><img style="width:100%;display:block" src="img/fr-hd/'+encodeURIComponent(c.r.replace('COREKS','CORE').replace(/_U_\\d+$/,'_R1'))+'.webp">'+AltUniques.overlay(c,'fr')+'</span>').join('')+'</div>'}""",pick); pg.wait_for_timeout(1500); pg.set_viewport_size({'width':1440,'height':1000}); pg.wait_for_timeout(300); pg.screenshot(path='out/uqdraw.png')
for c in pick: print(c['r'],c['x'][:200],'|',c['e'])
print(b.errs[:4]); b.close()
