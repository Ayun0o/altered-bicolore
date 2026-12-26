import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
e=F('js/engine.js')
e.r("""    step(s, 'dusk', { moves: moves.map(m => m[0] + m[1]) });""","""    step(s, 'dusk', { moves: moves.reduce((o, m) => { o[m[0] + m[1]] = m[2]; return o; }, {}) });""")
e.r("""log(s, '→ condition « ' + a.c + ' » : ' + (r ? 'remplie' : 'non remplie') + '.');""","""log(s, r ? '→ condition remplie.' : '→ condition non remplie.');""")
e.save()
p=F('js/play.js')
p.r("""      const adv2 = SEQ && SEQ.l === 'dusk' && SEQ.x && (SEQ.x.moves || []).includes(p + e);""","""      const adv2 = dusk && dusk[p + e];""")
p.r("""      const winT = V.tie ? [] : terr.filter(k => (t[k] > ot[k] || (asc && t[k] === ot[k])) && t[k] > 0);
      const blocked""","""      // Pendant le Crépuscule on montre les terrains qui viennent de faire avancer l'expédition (elle est déjà dans sa nouvelle région)
      const dusk = SEQ && SEQ.l === 'dusk' && SEQ.x ? SEQ.x.moves || {} : null;
      const winT = V.tie ? [] : dusk ? dusk[p + e] || [] : terr.filter(k => (t[k] > ot[k] || (asc && t[k] === ot[k])) && t[k] > 0);
      const blocked""")
p.r("""      const will = winT.length && !blocked;
      const tot = totPills(t, terr, winT);""","""      const will = winT.length && !blocked;
      const tot = totPills(t, dusk ? winT : terr, winT);""")
p.r("""  function logLine(m) {
    let cls = 'lg';""","""  // En français, mes propres lignes sont à la deuxième personne (« Tu joues… » et pas « Toi joue… »)
  const TUV = { joue: 'joues', passe: 'passes', pioche: 'pioches', met: 'mets', 'crée': 'crées', commence: 'commences', rejoint: 'rejoins', fait: 'fais', 'défausse': 'défausses', active: 'actives', annule: 'annules', choisit: 'choisis', refuse: 'refuses', lance: 'lances', 'déplace': 'déplaces', paie: 'paies', gagne: 'gagnes', 'mélange': 'mélanges', 'remélange': 'remélanges', 'épuise': 'épuises', redresse: 'redresses', 'révèle': 'révèles', remporte: 'remportes', devient: 'deviens', prend: 'prends', sacrifie: 'sacrifies', reprend: 'reprends', montre: 'montres' };
  function toi(m) { const n = V.players[me] && V.players[me].name; if (!n || LANG === 'en') return m; const E1 = n.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&');
    m = m.replace(new RegExp('^(\\\\s*→\\\\s*|🎲\\\\s*|[^:]{0,24}: )?' + E1 + ' (ne |se |s’)?([a-zà-ÿ]+)'), (x, a, b, v) => { const w = TUV[v] || (b && v === 'choisit' ? 'choisis' : null) || (v === 'ravitaille' ? 'ravitailles' : null); return w ? (a || '') + (a && !/^\\s*→|🎲/.test(a) ? 'tu ' : 'Tu ') + (b ? (b === 'ne ' ? 'ne ' : b === 's’' ? 't’' : 'te ') : '') + w : x; });
    return m.replace(new RegExp(' (sa|son|ses) (main|deck|réserve|défausse|dernière|repères|tour|après-midi|mana)', 'g'), (x, a, b) => /^(\\s*→\\s*|🎲\\s*)?Tu |: tu /.test(m) ? ' ' + ({ sa: 'ta', son: 'ton', ses: 'tes' })[a] + ' ' + b : x); }
  function logLine(m) {
    let cls = 'lg'; const mine0 = V.players[me] && m.indexOf(V.players[me].name) === 0; m = toi(m);""")
p.r("""    const mine = V.players[me] && m.indexOf(V.players[me].name) === 0, theirs""","""    if (LANG !== 'en') t = t.replace(/^(\\s*→\\s*|🎲\\s*)?(Tu)(?= )/, '$1<b class="who-me">$2</b>');
    const mine = mine0, theirs""")
p.r("""    if (/^\\s*→/.test(m)) t = t.replace(/^\\s*→\\s*/, '');""","""    if (/^\\s*→/.test(m)) t = t.replace(/^\\s*→\\s*/, '').replace(/^(<b[^>]*>)?([a-zà-ÿ])/, (x, a, b) => (a || '') + b.toUpperCase());
    t = t.replace(/(\\d+) (carte|boost|compteur|mana|terrain)\\(s\\)/g, (x, n, w) => n + ' ' + w + (+n > 1 && w !== 'mana' ? 's' : '')).replace(/\\bredressé\\(s\\)/g, 'redressé');""")
p.save()
