import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
p=F('js/play.js')
p.r("""    return m.replace(new RegExp(' (sa|son|ses)""","""    m = m.replace(new RegExp('l’expédition (Héros|Compagnon) de ' + E1 + '(?= )', 'g'), 'ton expédition $1').replace(new RegExp(' (de|chez|à) ' + E1 + '(?=[ .,)]|$)', 'g'), (x, a) => a === 'de' ? ' (toi)' : ' ' + a + ' toi');
    return m.replace(new RegExp(' (sa|son|ses)""")
p.r("""m = toi(m);""","""m = toi(m); if (LANG !== 'en') for (const t of TOKENS) if (m.includes(t.en)) m = m.split(t.en).join(t.fr);""")
p.save()
e=F('js/engine.js')
e.r("""        if (P.reserve.length > P.rl) for (const id of P.reserve.slice()) if (!keepR.includes(id)) moveTo(s, id, 'discard');
        if (P.lm.length > P.ll) for (const id of P.lm.slice()) if (!keepL.includes(id)) moveTo(s, id, 'discard');
        s.ready[p] = true; log(s, P.name + ' fait le ménage de fin de journée.'); break;""","""        const out = [];
        if (P.reserve.length > P.rl) for (const id of P.reserve.slice()) if (!keepR.includes(id)) { out.push(name(id)); moveTo(s, id, 'discard'); }
        if (P.lm.length > P.ll) for (const id of P.lm.slice()) if (!keepL.includes(id)) { out.push(name(id)); moveTo(s, id, 'discard'); }
        s.ready[p] = true; if (out.length) log(s, P.name + ' défausse ' + out.join(', ') + ' (fin de journée).'); break;""")
e.save()
