import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
R='/home/claude/altered-bicolore/'
f=F(R+'js/cloud.js')
f.r("  async function games() {","  // Aventures terminées de ce compte, tous appareils confondus\n  async function runs() { const c = client(); if (!c || !user) return null; const { data, error } = await c.from('games').select('data').eq('user_id', user.id).eq('data->>kind', 'run').limit(1000); return error ? null : (data || []).map(r => r.data).filter(d => d && d.kind === 'run'); }\n  async function games() {",1)
f.r("addGame, games, user:","addGame, games, runs, user:",1)
f.save()
f=F(R+'js/rogue.js')
f.r("  function statsView() { const S = loadStats(), rows = [];","""  // Avec un compte, les aventures jouées sur les autres appareils comptent aussi (par faction : le plus grand des deux totaux, appareil ou compte)
  let CLOUDR = null;
  async function cloudRuns() {
    const C = window.AltCloud; if (!C || !C.runs || !C.user()) return; const G = await C.runs().catch(() => null); if (!G) return; const S = {};
    for (const g of G) { if (!FAC.includes(g.f)) continue; const k = (g.tal ? 't:' : '') + g.f, o = S[k] = S[k] || { runs: 0, wins: 0, best: 0, fights: 0 }; o.runs++; if (g.result === 'win') o.wins++; o.best = Math.max(o.best, g.wins | 0); o.fights += g.wins | 0; }
    CLOUDR = S; const el = document.querySelector('#rogue .rgmine'); if (el) el.outerHTML = statsView();
  }
  function allStats() { const S = loadStats(), O = {}; for (const k of Object.keys(Object.assign({}, S, CLOUDR))) { const a = S[k] || {}, b = (CLOUDR || {})[k] || {}; O[k] = {}; for (const f of ['runs', 'wins', 'best', 'fights']) O[k][f] = Math.max(a[f] | 0, b[f] | 0); } return O; }
  function statsView() { const S = allStats(), rows = [];""",1)
f.r("    if (!rows.length) return '';\n    return '<div class=\"rgbox\"><h3","    if (!rows.length) return '<div class=\"rgmine\"></div>';\n    return '<div class=\"rgbox rgmine\"><h3",1)
i=f.t.index("  function choose() {"); j=f.t.index("  function chooseSec(f) {",i)
b=f.t[i:j]; assert b.count("+ statsView());\n  }")==1
f.t=f.t[:i]+b.replace("+ statsView());\n  }","+ statsView()); cloudRuns();\n  }",1)+f.t[j:]
f.save()
