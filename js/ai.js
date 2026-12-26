// Adversaire contrôlé par l'ordinateur, trois niveaux (opt.lv) :
//  0 Facile    : il pose ses Personnages, s'arrête vite de faire du mana et oublie ses sorts et ses Permanents
//  1 Normal    : il fait du mana toute la partie, joue ses sorts et ses Permanents, garde les bonnes cartes en Réserve
//  2 Difficile : en plus, il juge mieux la course (une expédition avance avec UN seul terrain gagné) et déroule la fin de son tour avant de jouer
// Principes communs : dépenser un maximum de mana en priorité sur les cartes chères, les placer là où elles font gagner
// le plus de terrains, et choisir chaque cible en simulant le résultat sur une copie de la partie.
(function (root) {
  'use strict';
  const E = root.AlteredEngine;
  const clone = s => JSON.parse(JSON.stringify(s));
  let LV = 1, T0 = 0;   // niveau du joueur qui réfléchit, et début de sa réflexion

  // Valeur de la position pour le joueur p : terrains gagnés dans chaque expédition, avance, cartes en main
  const prog = P => P.pos.H + (7 - P.pos.C);   // avance totale des deux expéditions
  // Valeur de la position pour p. En avance : il pousse pour finir (aggro). En retard : il freine l'autre (contrôle).
  function score(s, p, db, mode) {
    const P = s.players[p], O = s.players[1 - p]; if (!P || !O) return 0;
    if (s.winner === p) return 1e6; if (s.winner === 1 - p) return -1e6;
    mode = mode || (prog(P) >= prog(O) ? 'aggro' : 'control');
    const wMe = mode === 'aggro' ? 6 : 3, wBlock = mode === 'aggro' ? 2.5 : 6;
    let v = 0;
    if (LV < 2) for (const e of ['H', 'C']) {
      const t = E.totals(s, p, e, db), o = E.totals(s, 1 - p, e, db);
      const mine = (s.adv[P.pos[e]] || {}).terr || [], theirs = (s.adv[O.pos[e]] || {}).terr || [];
      for (const k of ['F', 'M', 'W']) {
        if (mine.includes(k)) { v += 1.2 * Math.max(-4, Math.min(4, t[k] - o[k])); if (t[k] > o[k]) v += wMe; }
        if (theirs.includes(k)) { if (o[k] > t[k]) v -= wBlock; else v += 0.6 * wBlock; }
        if (!mine.includes(k) && !theirs.includes(k)) v += 0.3 * Math.max(-3, Math.min(3, t[k] - o[k]));
      }
    }
    else {
      // Une expédition avance si elle gagne AU MOINS un terrain de sa région : c'est la meilleure marge qui compte, un second terrain gagné ne sert que de réserve
      for (const e of ['H', 'C']) {
        const t = E.totals(s, p, e, db), o = E.totals(s, 1 - p, e, db);
        const mine = (s.adv[P.pos[e]] || {}).terr || [], theirs = (s.adv[O.pos[e]] || {}).terr || [];
        const a = mine.map(k => t[k] > 0 ? t[k] - o[k] : -Math.max(1, o[k])).sort((x, y) => y - x), b = theirs.map(k => o[k] > 0 ? o[k] - t[k] : -Math.max(1, t[k])).sort((x, y) => y - x);
        if (a.length) v += (a[0] > 0 ? (mode === 'aggro' ? 9 : 7.65) + 0.8 * Math.min(4, a[0]) : 1.2 * Math.max(-5, a[0])) + (a.length > 1 ? 0.5 * Math.max(-3, Math.min(3, a[1])) : 0);
        if (b.length) v -= (b[0] > 0 ? (mode === 'aggro' ? 6.4 : 8) + 0.8 * Math.min(4, b[0]) : 1.2 * Math.max(-5, b[0])) + (b.length > 1 ? 0.5 * Math.max(-3, Math.min(3, b[1])) : 0);
      }
    }
    v += 8 * prog(P) - 8 * prog(O);
    v += 0.8 * P.hand.length + 0.5 * P.reserve.length - 0.6 * O.hand.length - 0.4 * O.reserve.length + 0.3 * P.mana.length;
    if (LV) v += perms(s, P, db) - perms(s, O, db);
    return v;
  }
  // Repères en jeu : ils comptent jusqu'à la limite gardée la nuit
  function perms(s, X, db) { return X.lm.map(id => { const c = s.cards[id]; return c.tok ? 1 : 0.9 * E.num((db[c.ref] || {}).c) + 1.0; }).sort((a, b) => b - a).slice(0, X.ll || 2).reduce((a, b) => a + b, 0); }
  // Meilleure dépense possible : la plus grande somme de coûts ≤ mana (cartes de la main et de la réserve)
  function bestSum(costs, m) { let reach = new Set([0]); for (const c of costs) { if (c <= 0) continue; const n = new Set(reach); for (const r of reach) if (r + c <= m) n.add(r + c); reach = n; } return Math.max(...reach); }
  function bestSet(items, m) { // items: [{id,c}] → sous-ensemble dont la somme est maximale
    let best = { sum: 0, ids: [] }; const n = Math.min(items.length, 14);
    const rec = (i, sum, ids) => { if (sum > m) return; if (sum > best.sum || (sum === best.sum && ids.length < best.ids.length)) best = { sum, ids: ids.slice() }; if (i >= n) return; ids.push(items[i].id); rec(i + 1, sum + items[i].c, ids); ids.pop(); rec(i + 1, sum, ids); };
    rec(0, 0, []); return best;
  }
  const costOf = (s, id, db) => { const c = s.cards[id], d = db[c.ref] || {}; return E.num(d.c); };

  // Mise en place (3 cartes en mana) : il choisit d'abord les 3 cartes à GARDER, le reste part en mana.
  // Règle d'or : toujours garder un Personnage jouable au tour 1 (coût 3, sinon 2, sinon 1).
  // Idéal : Personnage à 3, puis à 4, puis à 5 (un par tour). Les sorts partent en mana en priorité :
  // en début de partie ils ne font presque rien. Ensuite, ce qui coûte 5 ou plus part en mana.
  function setupPick(s, p, db) {
    const P = s.players[p], cost = id => costOf(s, id, db), isChar = id => (db[s.cards[id].ref] || {}).t === 'CHARACTER';
    const keep = [], take = f => { const id = P.hand.find(x => !keep.includes(x) && f(x)); if (id) keep.push(id); return !!id; };
    take(id => isChar(id) && cost(id) === 3) || take(id => isChar(id) && cost(id) === 2) || take(id => isChar(id) && cost(id) === 1) || take(id => isChar(id) && cost(id) === 0);
    take(id => isChar(id) && cost(id) === 4); take(id => isChar(id) && cost(id) === 5);
    // Places restantes : Personnages les moins chers d'abord, puis le reste (sorts et cartes chères en dernier)
    const rank = id => (isChar(id) ? 0 : 20) + (cost(id) >= 5 ? 10 : 0) + cost(id);
    for (const id of P.hand.slice().sort((a, b) => rank(a) - rank(b))) { if (keep.length >= Math.max(0, P.hand.length - 3)) break; if (!keep.includes(id)) keep.push(id); }
    return P.hand.filter(id => !keep.includes(id)).slice(0, 3);
  }
  // Matin : à partir du jour 2 il met plutôt une petite carte (1-2), sauf si elle sert à dépenser tout son mana au prochain tour
  function morningPick(s, p, db) {
    const P = s.players[p], m = P.mana.length + 1;
    let best = null, bv = -Infinity;
    for (const id of P.hand) {
      const rest = P.hand.filter(x => x !== id).map(x => costOf(s, x, db)).concat(P.reserve.map(x => E.num((db[s.cards[x].ref] || {}).rc)));
      const c = costOf(s, id, db);
      const d = db[s.cards[id].ref] || {}, st = (d.p || []).reduce((q, y) => q + E.num(y), 0), dup = P.hand.filter(x => s.cards[x].ref === s.cards[id].ref).length > 1 ? 1 : 0;
      const worth = d.t === 'CHARACTER' ? st / (c + 1) + (/\{[JHR]\}/.test(d.xe || '') ? .5 : 0) + (c <= m + 1 ? .6 : -1.2) : d.t === 'SPELL' ? 1.1 : 1.9;
      // Garder de quoi dépenser son mana, puis jeter petit (ou gros au jour 1) ; au niveau 2, jeter ce qui rapporte le moins
      const v = LV < 2 ? bestSum(rest, m) * 10 + (s.day >= 2 ? -c : c) : bestSum(rest, m) * 3 - 2 * worth + dup * .4;
      if (v > bv) { bv = v; best = id; }
    }
    return best;
  }
  // Cibles possibles d'un choix : seulement celles que les règles acceptent
  function candidates(s, ch, db) {
    if (ch.kind === 'option') return ch.opts.map((o, i) => i);
    if (ch.kind === 'exp') return ['H', 'C'];
    if (ch.kind === 'anyexp') return (ch.only || ['0H', '0C', '1H', '1C']).slice();   // toujours une copie : la liste vit dans la partie
    if (ch.kind === 'yesno') return ['yes'];
    if (ch.kind === 'pick') return (ch.can || ch.ids).slice();
    const L = []; for (const X of s.players) L.push(...X.exp.H, ...X.exp.C, ...X.lm, ...X.reserve); L.push(...s.players[ch.p].hand);
    return L.filter(id => E.canTarget(s, ch, id, db) === null);
  }
  // Va au bout d'un enchaînement (quelle carte, puis quelle expédition, puis quel effet…) avant de juger
  function settle(s, p, db, depth) {
    for (let g = 0; depth > 0 && g < 3 && s.winner == null && s.choices.length && s.choices[0].p === p; g++) {
      const ch = s.choices[0]; if (!['exp', 'option', 'anyexp', 'pick'].includes(ch.kind) && !(ch.src === s.lastPlayed?.id)) break;
      const a = bestChoice(s, p, db, depth - 1) || { type: 'choose', target: null }; if (E.act(s, p, a, db)) break;
    }
    return s;
  }
  function bestChoice(s, p, db, depth) {
    depth = depth == null ? 1 : depth;
    const ch = s.choices[0], cand = candidates(s, ch, db); cand.push(null);
    let best = null, bv = -Infinity;
    for (const pass of [0, 1]) { if (best) break; for (const t of cand) {
      if (pass === 0 && t != null && typeof t === 'string' && s.cards[t] && s.cards[t].owner !== p && ch.act && ch.act.k === 'boost' && ch.act.n > 0 && ch.kind === 'flt') continue; // jamais de boost à l'adversaire
      const c = clone(s); const err = E.act(c, p, { type: 'choose', target: t }, db); if (err) continue;
      settle(c, p, db, depth);
      const v = score(c, p, db); if (v > bv) { bv = v; best = { type: 'choose', target: t }; }
    } }
    return best;
  }

  // Règles d'or de l'ordinateur :
  //  0. Mise en place : garder un Personnage jouable au tour 1 (idéalement 3, puis 4, puis 5) ; les sorts vont en mana (voir setupPick).
  // Effet « quand je suis joué » (➜ / {J}) sur une carte
  const playFx = (s, id, db) => { const d = db[s.cards[id].ref] || {}; return /\{[JH]\}|when i'm played|when i am played/i.test(d.xe || ''); };
  // L'effet a-t-il servi ? Un choix créé par la carte, ou un changement ailleurs sur le plateau (cartes déplacées, boosts, pioche)
  function sig(s, id) { return s.players.map(X => X ? [X.hand.length, X.deck.length, X.reserve.join(), X.exp.H.join(), X.exp.C.join(), X.lm.join(), X.discard.length, X.mana.length].join('|') : '').join('#') + '#' + Object.keys(s.cards).filter(k => k !== id).map(k => (s.cards[k].boost | 0) + (s.cards[k].ex ? 'x' : '') + (s.cards[k].anchored ? 'a' : '') + (s.cards[k].asleep ? 's' : '') + (s.cards[k].fleeting ? 'f' : '')).join(''); }
  // L'effet a servi s'il touche l'adversaire (cartes, boosts, main…) ou s'il me rapporte (boosts, pioche, mana).
  // Renvoyer un de ses propres personnages en réserve ne compte pas.
  const side = (s, q, id) => { const X = s.players[q]; if (!X) return ''; return [X.hand.length, X.deck.length, X.reserve.filter(x => x !== id).join(), X.exp.H.filter(x => x !== id).join(), X.exp.C.filter(x => x !== id).join(), X.lm.join(), X.discard.filter(x => x !== id).length, X.mana.length].join('|') + '#' + X.exp.H.concat(X.exp.C).filter(x => x !== id).map(k => (s.cards[k].boost | 0) + (s.cards[k].ex ? 'x' : '') + (s.cards[k].asleep ? 's' : '') + (s.cards[k].anchored ? 'a' : '')).join(); };
  const mine = (s, q, id) => { const X = s.players[q]; return { b: X.exp.H.concat(X.exp.C).filter(x => x !== id).reduce((a, k) => a + (s.cards[k].boost | 0), 0), h: X.hand.filter(x => x !== id).length, m: X.mana.length }; };
  const useful = (a, b, p, id) => { if (side(a, 1 - p, id) !== side(b, 1 - p, id)) return true; const x = mine(a, p, id), y = mine(b, p, id); return y.b > x.b || y.h > x.h || y.m > x.m; };
  function fxDone(s0, s1, id, p, db) {
    if (s1.choices.some(ch => ch.src === id)) {
      const run = pickNull => { const t = clone(s1); let g = 0; while (t.choices.length && t.choices[0].p === p && g++ < 6) { const ch = t.choices[0]; const a = pickNull && ch.src === id && ch.opt ? { type: 'choose', target: null } : (bestChoice(t, p, db) || { type: 'choose', target: null }); if (E.act(t, p, a, db)) return null; } return t; };
      const best = run(false), none = run(true); if (!best || !none) return true;
      return useful(none, best, p, id);
    }
    return useful(s0, s1, p, id); }
  // Règle n°1 : dépenser tout son mana. Il cherche la combinaison de cartes qui utilise le plus de mana
  // (main + réserve), et ne joue que des cartes de cette combinaison, la plus chère d'abord, au meilleur endroit.
  // Fin de tour imaginée : après ce coup, il enchaîne ses meilleurs coups tant qu'il a du mana
  function finish(s, p, db, o) {
    const c = clone(s); if (E.act(c, p, { type: 'play', id: o.id, e: o.e, m: o.m }, db)) return -Infinity;
    for (let k = 0; k < 4 && c.winner == null; k++) {
      let g = 0; while (c.choices.length && g++ < 6) { const q = c.choices[0].p, a = q === p ? bestChoice(c, p, db, 0) || { type: 'choose', target: null } : { type: 'choose', target: null }; if (E.act(c, q, a, db)) { if (E.act(c, q, { type: 'choose', target: (c.choices[0].opts ? 0 : 'H') }, db)) return score(c, p, db); } }
      if (c.step !== 'AFTERNOON' || !E.readyMana(c.players[p])) break;
      c.turn = p; c.passed = c.passed.map((x, i) => i !== p); const a = bestPlay(c, p, db, 1); if (!a) break; if (E.act(c, p, a, db)) break;
    }
    return score(c, p, db);
  }
  function bestPlay(s, p, db, fast) {
    const P = s.players[p], mana = E.readyMana(P);
    const ids = P.hand.concat(P.reserve);
    const base = score(s, p, db);
    const opts = [];
    // Chaque carte, chaque façon de la jouer (Repérage, Temple, coût réduit contre une carte…), chaque expédition
    for (const id of ids) for (const md of E.modes(s, p, id, db)) { if (md.err) continue; const d = db[s.cards[id].ref] || {}; for (const e of (d.t === 'CHARACTER' || d.t === 'EXPEDITION_PERMANENT') && md.m !== 'temple' ? ['H', 'C'] : ['H']) {
      const c = clone(s); const before = E.readyMana(c.players[p]);
      if (E.act(c, p, { type: 'play', id, e, m: md.m }, db)) continue;
      if (c.choices.length && c.choices[0].act && c.choices[0].act.k === 'payPlay') { let g = 0; while (g++ < 3 && c.choices.length && c.choices[0].act && c.choices[0].act.k === 'payPlay') { const a = bestChoice(c, p, db, 0); if (!a || a.target == null || E.act(c, p, a, db)) break; } if (c.choices.length && c.choices[0].act && c.choices[0].act.k === 'payPlay') continue; }
      const wasted = P.hand.includes(id) && playFx(s, id, db) && !fxDone(s, c, id, p, db);
      // Un sort ne vaut que par ce qu'il fait : on répond à ses choix avant de juger (sinon il paraît toujours inutile)
      for (let g = 0; LV && g < 6 && c.choices.length && c.choices[0].p === p; g++) { const a = bestChoice(c, p, db, 0) || { type: 'choose', target: null }; if (E.act(c, p, a, db)) break; }
      opts.push({ id, e, m: md.m, spent: before - E.readyMana(c.players[p]), gain: score(c, p, db) - base, wasted });
    } }
    if (!opts.length) return null;
    // Règle d'or : un Personnage dont l'effet en arrivant (➜) ne ferait rien maintenant (aucune cible chez l'adversaire,
    // aucun allié à booster…) n'est pas joué tant qu'il a autre chose d'utile à jouer : il le garde pour le bon moment.
    { const keep = opts.filter(o => !o.wasted && o.gain > 0.01); if (keep.length) { opts.length = 0; opts.push(...keep); } else if (P.hand.length > 2) { const k2 = opts.filter(o => !o.wasted); opts.length = 0; opts.push(...k2); if (!opts.length) return null; } }
    // Ne pas dépenser son mana pour rien : une carte qui ne change rien au plateau (sort sans cible, effet manuel) n'est pas jouée
    { const useful = opts.filter(o => o.gain > 0.01); if (!useful.length) return null; opts.length = 0; opts.push(...useful); }
    const per = {}; for (const o of opts) per[o.id] = Math.min(per[o.id] ?? 99, o.spent);
    const set = bestSet(Object.entries(per).map(([id, c]) => ({ id, c })).sort((a, b) => b.c - a.c), mana);
    const pool = opts.filter(o => set.ids.includes(o.id) || (set.ids.length === 0 && o.spent === 0));
    const L = pool.length ? pool : opts;
    L.sort((a, b) => (b.spent - a.spent) || (b.gain - a.gain) || ((P.hand.includes(b.id) ? 1 : 0) - (P.hand.includes(a.id) ? 1 : 0)));
    let top = L.filter(o => o.spent === L[0].spent).sort((a, b) => b.gain - a.gain)[0];
    // Deux idées de coup ou plus : il déroule la fin de son tour dans sa tête (l'autre passe) et garde l'idée qui finit le mieux
    if (LV > 1 && opts.length > 1 && !fast) {
      const seen = new Set(), C = []; const val = o => o.gain + 0.8 * o.spent;
      for (const o of [top].concat(opts.slice().sort((a, b) => val(b) - val(a)))) { const k = o.id + o.e + (o.m || ''); if (seen.has(k)) continue; seen.add(k); C.push(o); if (C.length >= 6) break; }
      let bv = -Infinity; for (const o of C) { if (Date.now() - T0 > 160) break; const v = finish(s, p, db, o); if (v > bv + 0.01) { bv = v; top = o; } }
    }
    return top.m ? { type: 'play', id: top.id, e: top.e, m: top.m } : { type: 'play', id: top.id, e: top.e };
  }

  // Capacités rapides : {T} du héros, des Permanents et des Personnages, soutiens 🗑 de la Réserve.
  // Elles ne coûtent pas son tour : il les utilise quand elles lui rapportent assez, et juste avant de passer sinon.
  function bestQuick(s, p, db, last) {
    const P = s.players[p], base = score(s, p, db); let best = null, bv = last ? 0.4 : 2.5;
    for (const id of [P.hero].concat(P.lm, P.exp.H, P.exp.C, P.reserve)) for (const q of E.quicks(s, p, id, db)) {
      if (q.err || !q.auto) continue;
      const a = q.q === 'sup' ? { type: 'support', id, i: q.i } : { type: 'tap', id, i: q.i, s: q.s };
      const c = clone(s), m0 = E.readyMana(c.players[p]); if (E.act(c, p, a, db)) continue;
      let g = 0; while (c.winner == null && c.choices.length && c.choices[0].p === p && g++ < 6) { const b = bestChoice(c, p, db, 0) || { type: 'choose', target: null }; if (E.act(c, p, b, db)) break; }
      const spent = Math.max(0, m0 - E.readyMana(c.players[p]));
      const v = score(c, p, db) - base - (q.q === 'sup' ? (last ? 1 : 2.5) : 0) - (last ? 0 : 2 * spent);
      if (v > bv) { bv = v; best = a; }
    }
    return best;
  }

  // Renvoie la prochaine action de l'IA (joueur p), ou null s'il n'a rien à faire
  function next(s, p, db, opt) {
    LV = opt && opt.lv != null ? opt.lv : 1; T0 = Date.now();
    if (s.winner != null) return null;
    if (s.choices.length) return s.choices[0].p === p ? (bestChoice(s, p, db) || { type: 'choose', target: null }) : null;
    const P = s.players[p]; if (!P) return null;
    switch (s.step) {
      case 'SETUP_MANA': return s.ready[p] ? null : { type: 'toManaMany', ids: setupPick(s, p, db) };
      case 'EXPAND': {
        if (s.ready[p]) return null;
        const maxCost = Math.max(0, ...P.hand.map(id => costOf(s, id, db)));
        // Du mana chaque matin tant qu'il lui reste des cartes pour s'en servir (niveau 0 : seulement jusqu'à sa carte la plus chère)
        if (LV ? P.hand.length > 1 && P.mana.length < 6 || P.hand.length > 4 && P.mana.length < 10 : P.hand.length > 1 && P.mana.length < Math.max(4, Math.min(9, maxCost))) return { type: 'toMana', id: morningPick(s, p, db) };
        return { type: 'ready' };
      }
      case 'AFTERNOON': {
        if (s.turn !== p) return null;
        const play = bestPlay(s, p, db);
        if (!opt || opt.quick !== false) { const q = bestQuick(s, p, db, !play); if (q) return q; }
        if (play) return play;
        return s.inRush === p ? { type: 'skipRush' } : { type: 'pass' };
      }
      case 'CLEANUP': {
        if (s.ready[p]) return null;
        const keep = (arr, f, n) => arr.slice().sort((a, b) => f(b) - f(a)).slice(0, n), m = P.mana.length + 1;
        // Réserve : ce qui rapportera le plus rejoué demain (stats, effets ⤺, soutien), à un coût payable
        const vr = id => { const c = s.cards[id], d = db[c.ref] || {}, rc = E.num(d.rc), x = String(d.xe || ''), st = (d.p || []).reduce((q, y) => q + E.num(y), 0); return (d.t === 'CHARACTER' ? st + 3 * (c.boost | 0) : 2.2 * rc) + (/\{R\}/.test(x) ? 2.5 : 0) + (/\{J\}/.test(x) ? 1.5 : 0) + (/\{[DI]\}/.test(String(d.ee || '')) ? 1 : 0) - 1.1 * rc - (rc > m ? 6 : 0) - (c.ex ? 2.5 : 0); };
        return { type: 'cleanup', keepR: keep(P.reserve, LV ? vr : id => costOf(s, id, db), P.rl), keepL: keep(P.lm, id => costOf(s, id, db), P.ll) };
      }
      default: return s.pending && !s.ready[p] ? { type: 'ready' } : null;
    }
  }

  root.AlteredAI = { next, score };
})(typeof window !== 'undefined' ? window : globalThis);
