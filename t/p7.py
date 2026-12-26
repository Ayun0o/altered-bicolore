import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
f=F('js/fx.js')
f.r("""        if (a.zone === z || el.dataset.k) slide(el, a, p, el.dataset.k ? ms * 1.7 : ms * .8);""","""        if (el.dataset.k) fly(id, el, a, p, { ms: ms * 1.9, real: el, z: 8 });   // jeton d'expédition : il saute d'une région à l'autre
        else if (a.zone === z) slide(el, a, p, ms * .8);""")
f.save()
