# Interface : nouveau moteur (choix, façons de jouer, capacités rapides, jetons Signature, journal)
import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
R='/home/claude/altered-bicolore/'
f=F(R+'js/play.js')
f.r("  const E = window.AlteredEngine, NET = window.AlteredNet;","  const E = window.AlteredEngine, NET = window.AlteredNet, LG = window.AltLang;")
f.r("for (const c of await r.json()) DB[c.r] = c; const rs = await fetch('starters.json');","for (const c of await r.json()) DB[c.r] = c; E.prep(DB); LG.use(DB); const rs = await fetch('starters.json');")
# --- jetons
f.r("const tokName = n => { const t = TOKENS.find(x => x.en.toLowerCase() === String(n).toLowerCase()); return t ? (LANG === 'en' ? t.en : t.fr) : n; };","const tokName = n => { const t = TOKENS.find(x => x.en.toLowerCase() === String(n).toLowerCase()), k = t ? null : E.tokFiche(n); return t ? (LANG === 'en' ? t.en : t.fr) : k ? (LANG === 'en' ? k.en : k.n) : n; };")
f.r("  function img(c) {\n","""  // Jeton Signature d'un héros (set 7) : pas d'image officielle, on la compose avec l'illustration du héros
  const sigHero = f => Object.keys(DB).find(r => DB[r].t === 'HERO' && DB[r].f === f && DB[r].s === 'FUGUE');
  function sigCard(d, big) { const h = sigHero(d.f), sy = (LANG === 'en' ? d.ste : d.st.map(x => LG.subFr(String(x).toLowerCase()))).join(' · ');
    return '<span class="sigc' + (big ? ' big' : '') + '" style="--fc:' + (FC[d.f] || '#555') + (h ? ';--art:url(\\'' + esc(IMG(h, big)) + '\\')' : '') + '"><b class="sgc">' + d.rc + '</b><b class="sgn">' + esc(NM(d)) + '</b><span class="sgt"><i>' + esc((LANG === 'en' ? 'Token' : 'Jeton') + ' · ' + sy) + '</i>' + LG.rich(TX(d)) + '</span><span class="sgp">' + d.p.map((x, i) => '<b class="p' + 'FMW'[i] + '">' + esc(x) + '</b>').join('') + '</span></span>'; }
  function img(c) {
    if (!c.tok && DB[c.ref] && DB[c.ref].sig) return sigCard(DB[c.ref]);
""")
f.r("function imgOld(c) { return c.tok ? '<div class=\"tok\"><b>' + esc(tokName(c.tok.n)) + '</b><span>' + c.tok.p.join(' / ')","function imgOld(c) { return c.tok ? '<div class=\"tok\"><b>' + esc(tokName(c.tok.n)) + '</b><span>' + (c.tok.p || []).join(' / ')")
# --- cibles
a=f.t.index("  function isTarget(id) {\n"); b=f.t.index("  let GLOW = new Set();\n",a)
f.t=f.t[:a]+"""  // C'est le moteur qui dit si une carte est une cible permise : l'interface et les règles ne peuvent pas se contredire
  function isTarget(id) {
    const ch = CH(); if (!ch || ch.p !== me || (ch.kind !== 'flt' && ch.kind !== 'pick') || !card(id)) return false;
    try { return E.canTarget(V, ch, id, DB) === null; } catch (e) { return false; }
  }
"""+f.t[b:]
# --- carte à l'écran : statistiques réelles, compteurs nommés, surcoût de Coriace, capacité prête
f.r("if (c.ctr) for (const [k, v] of Object.entries(c.ctr)) if (v) b.push(v + ' ' + k);","if (c.ctr) for (const [k, v] of Object.entries(c.ctr)) if (v) b.push(v + ' ' + (LANG === 'en' ? k.charAt(0).toUpperCase() + k.slice(1) : E.CTN[k] || k));")
f.r("""if (L && (L.z === 'exp' || (d.u && isChar))) { const pw = c.tok ? c.tok.p : (d.p || []); stats = '<div class="pw">' + ['F', 'M', 'W'].map((k, i) => { const base = E.num(pw[i]); const v = base + (c.boost || 0); return '<b class="p' + k + (c.boost ? ' up' : '') + (c.asleep ? ' zz' : '') + '">' + v + '</b>'; }).join('') + '</div>'; } }""","""if (L && (L.z === 'exp' || (d.u && isChar))) { const pw = (c.tok ? c.tok.p : d.p) || [], now = L.z === 'exp' && isChar ? E.statsOf(V, id, DB) : null;
        stats = '<div class="pw">' + ['F', 'M', 'W'].map((k, i) => { const base = E.num(pw[i]), v = now ? now[i] : base + (c.boost || 0); return '<b class="p' + k + (v > base ? ' up' : v < base ? ' dn' : '') + (c.asleep ? ' zz' : '') + '">' + v + '</b>'; }).join('') + '</div>'; } }""")
f.r("""    const Z = locate(id);
    return '<div class="c' + (c.ex ? ' ex' : '')""","""    const Z = locate(id), tg = isTarget(id), more = tg && CH().kind === 'flt' ? E.toughOf(V, CH(), id, DB) : 0;
    const qk = Z && Z.p === me && ['hero', 'lm', 'exp'].includes(Z.z) && myTurn() && E.quicks(V, me, id, DB).some(q => !q.err && q.auto);
    return '<div class="c' + (c.ex ? ' ex' : '') + (qk ? ' qk' : '')""")
f.r("(isTarget(id) ? ' tgt' : '')","(tg ? ' tgt' : '')")
f.r("esc(x) + '</b>').join('') + '</div>' : '') + '</div>';\n  }\n  const cardsEl","esc(x) + '</b>').join('') + '</div>' : '') + (more ? '<span class=\"tcost\" title=\"' + (LANG === 'en' ? 'Tough: ' + more + ' more mana to target it' : 'Coriace : ' + more + ' mana de plus pour la cibler') + '\">+' + more + '</span>' : '') + '</div>';\n  }\n  // À moi de jouer une carte, rien d'autre en cours\n  const myTurn = () => !!(V && V.step === 'AFTERNOON' && V.turn === me && !(V.passed && V.passed[me]) && !CH() && V.winner == null);\n  const cardsEl")
# --- expédition bloquée
f.r("""      const blocked = X.exp[e].some(id => { const c = card(id); return c && !c.tok && !c.asleep && E.kw(DB[c.ref]).defender; });
      const will = winT.length && !blocked;""","""      const why = winT.length && !V.tie && !dusk && V.players[o] ? E.blocked(V, p, e, DB) : null, blocked = !!why;
      const will = winT.length && !blocked;""")
f.r("""'<span class="nowill" title="Bloquée par un Défenseur">🛡</span>'""","""'<span class="nowill" title="' + esc(LANG === 'en' ? LG.tr(why) : why) + '" data-noi18n>🛡</span>'""")
# --- journal
f.r("montre: 'montres' };","montre: 'montres', 'dépense': 'dépenses', 'prépare': 'prépares', 'reçoit': 'reçois', jouera: 'joueras', garde: 'gardes', 'sacrifient': 'sacrifient', perd: 'perds', retourne: 'retournes', termine: 'termines', peut: 'peux', 'échange': 'échanges' };")
f.r("m = toi(m); if (LANG !== 'en')","m = LANG === 'en' ? LG.tr(m, V.players[me] && V.players[me].name) : toi(m); if (LANG !== 'en')")
f.r("else if (/^(Matin|Midi|Après-midi|Crépuscule|Nuit|Arène|Fin de partie|🏆)/.test(m)) cls += ' phase';","else if (/^(Matin|Midi|Après-midi|Crépuscule|Nuit|Arène|Fin de partie|Morning|Noon|Afternoon|Dusk|Night|Arena|🏆)/.test(m)) cls += ' phase';")
f.r("if (/^Jour \\d+/.test(m)) cls += ' day';","if (/^(Jour|Day) \\d+/.test(m)) cls += ' day';")
f.r("return '<div class=\"' + cls + '\">' + t + '</div>';\n  }\n  // ---------- Statistiques","return '<div class=\"' + cls + '\"' + (LANG === 'en' ? ' data-noi18n' : '') + '>' + t + '</div>';\n  }\n  // ---------- Statistiques")
# --- téléphone : la Réserve s'ouvre quand toutes les cibles y sont
f.r("(CH() && CH().p === me && ['myres', 'reschar'].includes(CH().kind) && P.reserve.some(id => isTarget(id)) && !(V.players[1 - me] || { reserve: [] }).reserve.some(id => isTarget(id))));","(CH() && CH().p === me && CH().kind === 'flt' && P.reserve.some(isTarget) && !Object.keys(V.cards).some(id => !P.reserve.includes(id) && isTarget(id))));")
f.save()
