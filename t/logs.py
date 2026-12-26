from h import *
import collections,sys
lang=sys.argv[1] if len(sys.argv)>1 else 'fr'
b=B('pc'); hook(b.ctx)
pg=b.page('play.html',init="try{localStorage.setItem('alt-bi-speed','0');localStorage.setItem('alt-bi-lang','%s')}catch(e){}"%lang)
C=collections.Counter()
for f in ['LY','YZ','AX','OR','BR','MU']:
    start_run(pg,f,3 if f!='LY' else 8); fight(pg)
    for d in range(2,9):
        r=auto(pg,"S.day>=%d"%d); pg.wait_for_timeout(120)
        for t in pg.evaluate("[...document.querySelectorAll('#log .lg')].map(e=>e.className+'|'+e.textContent)"): C[t]+=1
        if r['win'] is not None: break
    pg.evaluate("AltRogue.screen()")
import re
seen=collections.OrderedDict()
for t in C:
    k=re.sub(r'\d+','N',t); k=re.sub(r'(joue|plays|play) .*? \(N mana\)',r'\1 X (N mana)',k)
    seen.setdefault(k,t)
open(f'out/log_{lang}.txt','w').write('\n'.join(sorted(seen.values())))
print(len(seen), b.errs[:5]); b.close()
