import sys,json
for fn in sys.argv[1:]:
    for l in open(fn):
        if l.startswith('{'):
            i=l.rindex('}'); d=json.loads(l[:i+1]); print(d['i'],d['f'],'lv',d['lv'],d['nr'],d['nu'],'|',(d.get('pw') or '-')[:60],'| moi',d['dr'],d['up'],d.get('uq'),(d.get('me') or '')[:44],d.get('bm') or '','→',d['win'],'%')
        else: print(l.rstrip()[:300])
