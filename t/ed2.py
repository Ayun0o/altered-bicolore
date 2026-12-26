import sys
class F:
    def __init__(s,p): s.p=p; s.t=open(p,encoding='utf8').read()
    def r(s,a,b,n=1):
        c=s.t.count(a)
        if c!=n: print('!! ',s.p.split('/')[-1],'trouvé',c,'fois :',a[:110]); sys.exit(1)
        s.t=s.t.replace(a,b); return s
    def save(s): open(s.p,'w',encoding='utf8').write(s.t)
E='/home/claude/t/eng/'
