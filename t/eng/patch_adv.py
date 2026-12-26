# retouches de advance / checkVictory / act
adv=rep(adv,"  function advance(s, db) {\n","  function advance(s, db) {\n    use(db);\n")
adv=rep(adv,"      if (s.winner !== null) return;\n      if (s.choices && s.choices.length) return;\n      if (s.players.length < 2 || !s.players[0] || !s.players[1]) return;\n",
"""      if (s.winner !== null) return;
      if (s.choices && s.choices.length) flush(s); if (s.winner !== null || (s.choices && s.choices.length)) return;
      if (s.players.length < 2 || !s.players[0] || !s.players[1]) return;
      s.res = null; s.only = null; if (s.ev && s.ev.length) { processEvents(s, db); if (s.choices.length) continue; if (s.winner !== null) return; }
      refresh(s);
""")
a=adv.index("        case 'MORNING': {"); b=adv.index("        case 'EXPAND':")
adv=adv[:a]+"""        case 'MORNING': {
          s.first = 1 - s.first; s.ap = null; s.ban = []; s.dayFx = []; s.dd = {}; s.moved = {}; s.failed = {}; const L = active(s), stay = L.some(a => a.d.k === 'stayEx');
          for (const P of s.players) { P.mana = P.mana.filter(m => { if (m.tmp) { delete s.cards[m.id]; return false; } return true; }); P.mana.forEach(m => m.ex = false); P.pd = []; P.nx = []; P.nab = []; [P.hero, ...P.lm, ...P.exp.H, ...P.exp.C].forEach(id => { if (id && s.cards[id]) s.cards[id].ex = false; }); P.reserve.forEach(id => { if (!(stay && isChar(s, id))) s.cards[id].ex = false; }); }
          const fen = [0, 1].map(p => L.some(a => a.d.k === 'fen' && a.p === p)); for (const p of [s.first, 1 - s.first]) drawN(s, p, fen[p] ? 1 : 2);
          log(s, 'Jour ' + s.day + ' — Matin : ' + s.players[s.first].name + ' devient premier joueur, tout se redresse, chacun pioche 2 cartes.');
          s.step = 'EXPAND'; s.ready = [false, false];
          for (let p = 0; p < 2; p++) if (fen[p]) { const P = s.players[p]; deckFill(s, P); if (P.deck[0]) moveTo(s, P.deck[0], 'mana', null, false, { ready: 1 }); s.ready[p] = true; log(s, '→ ' + P.name + ' pioche une seule carte et met la première carte de son deck en mana (héros).'); }
          step(s, 'morning'); continue;
        }
"""+adv[b:]
adv=rep(adv,"s.passed = [false, false]; s.played = 0;","s.passed = [false, false]; s.played = 0; s.nt = true;")
adv=rep(adv,"          if (s.passed[s.turn]) s.turn = 1 - s.turn;\n          return;","          if (s.passed[s.turn]) { s.turn = 1 - s.turn; s.nt = true; }\n          if (s.nt) { s.nt = false; s.tn = (s.tn || 0) + 1; s.tc = {}; for (const X of s.players) { X.nx = (X.nx || []).filter(x => !x.turn); X.nab = []; } }\n          s.ap = s.turn; return;")
adv=rep(adv,"          for (const X of s.players) { X.disc = []; X.nb = []; X.nf = []; X.noFleet = false; X.nextR = false; }\n","          for (const X of s.players) { X.nx = []; X.nab = []; } s.ap = null;\n          if (s.duskAsk !== s.day) { s.duskAsk = s.day; if (!s.tie) askMoves(s); if (s.choices.length) return; }\n")
adv=rep(adv,"progress(s, db); if (s.winner === null) checkVictory(s); if (s.winner !== null) return; s.phase = 'NIGHT'; s.step = 'NIGHT'; continue;","progress(s, db); if (s.winner === null) checkVictory(s); if (s.winner !== null) return; s.phase = 'NIGHT'; s.step = 'NIGHT'; if (s.choices.length) return; continue;")
adv=rep(adv,"L.forEach(x => doAction(s, x.p, x.self, x.act, db)); }","L.forEach(x => runActs(s, x.p, x.self, x.acts || [x.act], Object.assign({}, x.ctx))); }")
adv=rep(adv,"          const need = s.players.map(P => P.reserve.length > P.rl || P.lm.length > P.ll);\n","          if (s.cleanDay !== s.day) { s.cleanDay = s.day; s.ready = [false, false]; }\n          const need = s.players.map(P => P.reserve.length > P.rl || P.lm.length > P.ll);\n")
# actions
act=rep(act,"    const c = a.id ? s.cards[a.id] : null;\n    if (!s.choices) s.choices = [];\n    if (s.choices.length && ['play', 'pass', 'ready', 'toManaMany', 'toMana', 'cleanup'].includes(a.type))","    use(db); CI = null; const c = a.id ? s.cards[a.id] : null;\n    if (!s.choices) s.choices = [];\n    if (s.choices.length && ['play', 'pass', 'ready', 'toManaMany', 'toMana', 'cleanup', 'support', 'heroT', 'tap'].includes(a.type))")
i=act.index("      case 'choose': {"); j=act.index("      case 'toManaMany': {")
act=act[:i]+"""      case 'choose': {
        const ch = s.choices[0]; if (!ch) return 'Aucun choix en cours.';
        if (ch.p !== p) return 'C’est à l’adversaire de choisir.';
        if ((a.target === null || a.target === undefined) && !ch.opt && hasTargets(s, ch, db)) return 'Ce choix est obligatoire.';
        if (ch.grp && a.target && ((s.picked || {})[ch.grp] || []).includes(a.target)) return 'Cette cible a déjà été choisie : prends-en une autre.';
        // La suite de ce choix passe avant les choix qui attendaient déjà
        const wait = s.choices.splice(0); wait.shift(); const err = applyChoice(s, ch, a.target, db); CI = null; if (err) { s.choices = [ch].concat(wait); return err; }
        if (ch.grp && a.target) { s.picked = s.picked || {}; (s.picked[ch.grp] = s.picked[ch.grp] || []).push(a.target); }
        s.choices.push(...wait); break;
      }
      case 'support': { const e = tap(s, p, { id: a.id }); if (e) return e; break; }
"""+act[j:]
i=act.index("        if (s.step !== 'AFTERNOON') return 'On ne joue des cartes que l’après-midi.';"); j=act.index("      case 'pass': {")
act=act[:i]+"""        if (s.step !== 'AFTERNOON') return 'On ne joue des cartes que l’après-midi.';
        if (s.turn !== p) return 'Ce n’est pas ton tour.';
        if (!c) return 'Carte invalide';
        const w = where(s, a.id); if (!w || w.p !== p || (w.z !== 'hand' && w.z !== 'reserve')) return 'Joue depuis ta main ou ta réserve.';
        const e = a.e === 'C' ? 'C' : 'H', m = a.m || ''; if (!db[c.ref]) return 'Carte inconnue'; const free = Number.isFinite(a.cost);
        if (!free) { const r = playable(s, p, a.id, null, e, m); if (r) return r; } else if (readyMana(P) < Math.max(0, a.cost)) return 'Pas assez de mana (' + readyMana(P) + ' / ' + a.cost + ').';
        s.ap = p; const alt = /^alt/.test(m) ? statics(fiche(s, a.id).xe || '').filter(x => x.k === 'alt')[+m.slice(3)] : null;
        if (alt && alt.pay) { const y = PAYF[alt.pay], ch = { p, kind: 'flt', f: Object.assign({}, y.f, { not: [a.id] }), opt: true, quiet: 1, src: a.id, ctx: {}, ci: null, act: { k: 'payPlay', id: a.id, e, m, pay: y.act, n: y.n || 1 }, label: alt.pay.startsWith('discard') ? 'Quelle carte de ta Réserve défausser ?' : alt.pay.startsWith('exhaust') ? 'Quelle carte de ta Réserve épuiser ?' : alt.pay.startsWith('spend') ? 'Sur quel personnage dépenser un boost ?' : 'Que sacrifier ?' }; if (!hasTargets(s, ch, db)) return 'Rien à payer.'; s.choices.push(ch); break; }
        const r = startPlay(s, p, a.id, e, m, free ? Math.max(0, a.cost) : null); if (r) return r;
        break;
      }
"""+act[j:]
act=rep(act,"ev(s, { k: 'pass', p, first: !s.passed[1 - p] }); s.passed[p] = true; log(s, P.name + ' passe.'); s.turn = 1 - p; break;","s.ap = p; ev(s, { k: 'pass', p, first: !s.passed[1 - p] }); s.passed[p] = true; log(s, P.name + ' passe.'); s.turn = 1 - p; s.nt = true; break;")
act=rep(act,"for (const id of P.lm.slice()) if (!keepL.includes(id)) { out.push(name(id)); moveTo(s, id, 'discard'); }","for (const id of P.lm.slice()) if (!keepL.includes(id)) { out.push(name(id)); sacrifice(s, id); }")
act=rep(act,"        moveTo(s, a.id, a.to, a.e, a.top);\n        if (a.to === 'exp' && a.fl) c.fleeting = true;","        moveTo(s, a.id, a.to, a.e, a.top, { raw: 1, to: a.to === 'exp' ? w.p : undefined });\n        if (a.to === 'exp' && a.fl) c.fleeting = true; s.ev = [];")
act=rep(act,"const nm = (w.z === 'deck' ||","const nm = (w.z === 'deck' ||")
i=act.index("      case 'heroT': {"); j=act.index("      // Outils mana :")
act=act[:i]+"""      case 'heroT': case 'tap': { const e = tap(s, p, Object.assign({}, a, { id: a.id || P.hero })); if (e) return e; break; }
"""+act[j:]
act=rep(act,"      case 'draw': { const n = Math.max(1, Math.min(10, a.n || 1)); for (let i = 0; i < n; i++) draw(s, p);","      case 'draw': { const n = Math.max(1, Math.min(10, a.n || 1)); for (let i = 0; i < n; i++) draw(s, p);")
act=rep(act,"if (!r.up) s.adv.forEach(x => { if (x.card === r.card) x.up = true; });","if (!r.up) s.adv.forEach(x => { if (x.card === r.card) x.up = true; });")
act=rep(act,"    processEvents(s, db);\n    advance(s, db);\n    processEvents(s, db);\n    return null;","    refresh(s); processEvents(s, db);\n    advance(s, db);\n    // Un événement de la dernière étape peut encore faire avancer la partie\n    for (let i = 0; i < 6 && s.winner === null && s.ev && s.ev.length; i++) { processEvents(s, db); advance(s, db); }\n    s.ev = []; refresh(s); return null;")
act=rep(act,"      for (const id of O.hand.concat(O.deck)) delete v.cards[id];","      for (const id of O.hand.concat(O.deck)) delete v.cards[id];\n      if (O.limbo && v.choices.some(x => x.p !== p && x.act && x.act.k === 'limHand')) for (const id of O.limbo) delete v.cards[id];")

act=rep(act,"moveTo(s, a.id, 'mana'); log(s, P.name + ' met une carte en mana.');","moveTo(s, a.id, 'mana', null, false, { ready: 1 }); log(s, P.name + ' met une carte en mana.');")
act=rep(act,"for (const id of ids) moveTo(s, id, 'mana');","for (const id of ids) moveTo(s, id, 'mana', null, false, { ready: 1 });")
