  // Effets « À Midi / Au Crépuscule / À la Nuit » : héros, repères, expéditions, puis Soutien des cartes en Réserve non épuisées
  function noonAuto(s, db, ph) {
    use(db); ph = ph || 'noon'; const PH = { noon: 'Midi', dusk: 'Crépuscule', night: 'Nuit' }[ph], manual = [false, false]; s.ap = null; const all = [[], []];
    for (const p of [s.first, 1 - s.first]) {
      const P = s.players[p];
      for (const id of [P.hero, ...P.lm, ...P.exp.H, ...P.exp.C, ...P.reserve]) {
        const c = id && s.cards[id]; if (!c) continue; const d = fiche(s, id), res = P.reserve.includes(id); if (id === P.hero && s.day === 1 && /ignore my abilit/i.test(d.xe || '')) continue;
        const go = (t, sec) => { for (const A of abil(t)) if (A.k === ph) { const y = actsOf(A); if (!y) { manual[p] = true; log(s, '⚠ ' + PH + ' : effet de ' + cname(s, id, DBX) + ' à appliquer à la main.'); continue; } all[p].push({ k: 'asId', id, acts: y, ph: PH, ci: { r: c.ref, s: sec, i: A.i } }); } };
        if (res) { const t = resTxt(c, d); if (t) go(t, 'e'); } else { go(d.xe || '', 'x'); if (c.completed && /^\[\[Completed\]\]/i.test(d.ee || '')) go(d.ee, 'e'); if (c.temple) all[p].push({ k: 'asId', id, ph: PH, only: ph === 'noon', acts: [ask([{ k: 'selfReserve' }])], ci: { r: c.ref, s: 'x', i: 0 } }); }
      }
    }
    for (const p of [s.first, 1 - s.first]) { const L = all[p].filter(x => x.only !== false); if (L.length) runActs(s, p, s.players[p].hero, L, {}); }
    return manual[0] || manual[1] ? manual : false;
  }
  // Expéditions qui avanceraient ce soir : [joueur, 'H' | 'C', terrains gagnés, par Ascension seulement]
  function movesOf(s) {
    const L = active(s), out = [];
    for (let p = 0; p < 2; p++) for (const e of ['H', 'C']) {
      const P = s.players[p], reg = s.adv[P.pos[e]]; if (!reg) continue; const me = totals(s, p, e, DBX), th = totals(s, 1 - p, e, DBX), asc = P.asc && P.asc[e];
      let win = reg.terr.filter(t => (me[t] > th[t] || (asc && me[t] === th[t])) && me[t] > 0); const only = win.length > 0 && win.every(t => me[t] === th[t]); if (!win.length) continue; let why = null;
      if (P.noMove && P.noMove[e]) why = 'un effet bloque l’avancée'; else if (hasDefender(s, p, e, DBX)) why = 'un Défenseur bloque l’avancée';
      for (const a of L) if (a.d.k === 'block' && okCond(s, a)) { const ae = a.e ? (kwOf(s, a.id, 'gigantic') ? ['H', 'C'] : [a.e]) : []; if (a.d.w === 'other' && a.e && a.e !== e) why = cname(s, a.id, DBX) + ' bloque l’avancée'; if (a.d.w === 'except' && a.p !== p && ae.includes(e) && reg.terr.includes(a.d.t) && !win.includes(a.d.t)) why = cname(s, a.id, DBX) + ' bloque l’avancée'; }
      out.push([p, e, win, only, why]);
    }
    return out;
  }
  // Choix à faire avant que les expéditions avancent (se défausser pour piocher, épuiser une Prouesse pour aller plus loin…)
  function askMoves(s) {
    s.dk = { stay: {}, more: {} }; const M = movesOf(s).filter(m => !m[4]), L = active(s);
    for (const p of [s.first, 1 - s.first]) for (const m of M.filter(x => x[0] === p)) {
      const e = m[1], en = e === 'H' ? 'Héros' : 'Compagnon';
      for (const a of L) {
        if (a.d.k === 'stayFor' && a.p === p && a.e === e) s.choices.push({ p, kind: 'option', opt: false, left: 1, src: a.id, ctx: {}, ci: null, label: 'Ton expédition ' + en + ' va avancer. Défausser ' + cname(s, a.id, DBX) + ' à la place pour ' + (a.d.look ? 'choisir une carte parmi les 4 premières de ton deck' : 'piocher deux cartes') + ' ?', opts: [{ label: 'Avancer', acts: [] }, { label: 'Défausser, ne pas avancer', acts: [{ k: 'stayExp', id: a.id, e }].concat(a.d.look ? [{ k: 'revPick', n: 4, pick: 1, hidden: 1, f: {}, toHand: 1 }] : [{ k: 'draw', n: 2 }]) }] });
        if (a.d.k === 'moreAsk' && a.p === p && !s.cards[a.id].ex) s.choices.push({ p, kind: 'option', opt: false, left: 1, src: a.id, ctx: {}, ci: null, label: 'Épuiser ' + cname(s, a.id, DBX) + ' : ton expédition ' + en + ' avance d’une région de plus ?', ifReady: a.id, opts: [{ label: 'Oui', acts: [{ k: 'moreExp', id: a.id, e }] }, { label: 'Non', acts: [] }] });
      }
    }
  }
  function progress(s, db) {
    use(db); refresh(s); if (s.tie) { tieDusk(s, db); return; }
    const M = movesOf(s), K = s.dk || { stay: {}, more: {} }; s.dk = null; const moves = [], L = active(s); s.moved = {}; s.failed = {};
    for (const m of M) { const [p, e, win, only, why] = m, P = s.players[p], lb = e === 'H' ? 'Héros' : 'Compagnon'; if (why) { log(s, P.name + ' (' + lb + ') gagnerait, mais ' + why + '.'); continue; } if (K.stay[p + e]) continue;
      let n = 1 + (K.more[p + e] || 0); let stop = false;
      for (const a of L) if (a.d.k === 'more' && a.p === p && (a.e === e || (a.e && kwOf(s, a.id, 'gigantic'))) && okCond(s, a)) { if (a.d.asc && !only) continue; if (a.d.die) { const R = rollSet(s, p), r = Math.max(...R.out.map(x => x.ex.length ? 0 : x.r)); log(s, '🎲 ' + P.name + ' lance un dé : ' + r + '.'); if (r >= 4) n++; else if (r === 1 && a.d.bad) stop = true; } else n++; }
      if (stop) { log(s, P.name + ' (' + lb + ') n’avance pas.'); continue; } moves.push([p, e, win, only, n]); }
    for (const [p, e, win, only, n] of moves) {
      const P = s.players[p], dir = e === 'H' ? 1 : -1; let k = 0;
      for (let i = 0; i < n; i++) { const q = P.pos[e] + dir; if (q < 0 || q > LAST) break; const reg = s.adv[q]; if (!reg.up) { s.adv.forEach(r => { if (r.card === reg.card) r.up = true; }); log(s, 'Une carte Tumulte est révélée.'); } P.pos[e] = q; k++; }
      if (!k) continue; s.moved[p + e] = win; ev(s, { k: 'fwd', p, e, due: win, asc: only, up: !!(P.asc && P.asc[e]) });
      log(s, 'Crépuscule : l’expédition ' + (e === 'H' ? 'Héros' : 'Compagnon') + ' de ' + P.name + ' avance' + (k > 1 ? ' de ' + k + ' régions' : '') + ' (' + win.map(tl).join(', ') + (only ? ', grâce à l’Ascension' : '') + ').');
    }
    for (let p = 0; p < 2; p++) if (['H', 'C'].every(e => moves.some(m => m[0] === p && m[1] === e && m[3] && s.moved[p + e]))) ev(s, { k: 'fwd2', p });
    refresh(s); step(s, 'dusk', { moves: Object.assign({}, s.moved) });
    for (let p = 0; p < 2; p++) for (const e of ['H', 'C']) if (!s.moved[p + e]) { s.failed[p + e] = 1; }
    for (let p = 0; p < 2; p++) for (const e of ['H', 'C']) if (!s.moved[p + e]) ev(s, { k: 'fail', p, e });
    processEvents(s, db); if (!Object.keys(s.moved).length) log(s, 'Crépuscule : aucune expédition n’avance.');
  }
  const tl = t => ({ F: 'forêt', M: 'montagne', W: 'océan' })[t];
  function rest(s, db) {
    use(db); const L = active(s), go = [];
    for (let p = 0; p < 2; p++) for (const e of ['H', 'C']) for (const id of s.players[p].exp[e]) {
      const c = s.cards[id], W = { p, z: 'exp', e };
      if (!isChar(s, id)) { if ((s.moved || {})[p + e]) go.push(id); continue; }   // le Matos ne reste que si son expédition n'a pas avancé
      if (c.anchored || c.asleep) { c.anchored = false; c.asleep = false; continue; }
      if (kwOf(s, id, 'eternal', L, W)) continue; go.push(id);
    }
    for (const P of s.players) { P.asc = {}; P.noMove = {}; }
    for (const id of go) if (s.cards[id]) moveTo(s, id, 'reserve');
    log(s, 'Nuit : les personnages retournent en Réserve (sauf ancrés, endormis ou éternels ; les fugaces sont défaussés).');
    processEvents(s, db);
  }
