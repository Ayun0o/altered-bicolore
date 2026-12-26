# Remplacements exacts, nombre d'occurrences vérifié
import sys
class F:
    def __init__(s, path): s.p = '/home/claude/altered-bicolore/' + path; s.t = open(s.p, encoding='utf-8').read(); s.n = 0
    def r(s, a, b, k=1):
        c = s.t.count(a)
        assert c == k, f'{s.p}: {c} occurrence(s) au lieu de {k} pour : {a[:140]!r}'
        s.t = s.t.replace(a, b); s.n += 1; return s
    def save(s): open(s.p, 'w', encoding='utf-8').write(s.t); print(s.p.split('/')[-1], s.n, 'remplacements')
