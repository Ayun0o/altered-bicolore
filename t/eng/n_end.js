  function supportBody(d) { const A = abil((d && d.ee) || '').find(x => x.k === 'sup'); return A ? { text: A.t, auto: !!actsOf(A) } : null; }
  // Ce que le moteur ne sait pas appliquer sur une carte : liste de phrases (vide = tout est automatique)
  function missing(d) {
    const out = [], look = (t, res) => {
      for (const A of abil(t || '')) {
        if (A.k === 'txt') { if (d.t === 'SPELL' && !res) { if (!isStat(A) && !actsOf(A)) out.push(A.t); } else if (!isStat(A)) out.push(A.t); continue; }
        if (A.k === 'when') { if (!headOf(A.h).length) out.push('[décl.] ' + A.t); else if (!actsOf(A)) out.push(A.t + A.bl.map(x => ' • ' + x.t).join('')); continue; }
        if (A.k === 'tap') { const B = quickBody(A.b), C = parseCost(A.cost); let t2 = B.t; if (C && C.some(k => k.k === 'X' || k.k === 'CX')) t2 = t2.replace(/\bthe same number of target\b/i, 'up to 2 target').replace(/\bcreate X \[/i, 'create 2 [').replace(/\bX\b/g, 2); const y = A.bl.length ? bullets(Object.assign({}, A, { b: B.t })) : parseBody(t2); if (!C || !y) out.push('[T] ' + A.t); continue; }
        if (!actsOf(A)) out.push(A.t + A.bl.map(x => ' • ' + x.t).join(''));
      }
    };
    look(d.xe); if (d.ee) look(d.ee, true); return out;
  }
  // Mots-clés qu'une carte tient d'une autre (ou d'un effet du jour) : { carte: [{ w, n (total), by: [cartes] }] }, pour les montrer sur elle
  function given(s) {
    const out = {}; if (!s.players[0] || !s.players[1]) return out; const L = active(s), A = L.filter(a => a.d.k === 'kw' && !a.d.me), T = (s.dayFx || []).filter(x => x.k === 'tough'); if (!A.length && !T.length) return out;
    for (let p = 0; p < 2; p++) for (const [z, e, ids] of [['exp', 'H', s.players[p].exp.H], ['exp', 'C', s.players[p].exp.C], ['lm', null, s.players[p].lm]]) for (const id of ids) {
      const W = { p, z, e }, c = s.cards[id], own = c && kw(fiche(s, id)); if (!c) continue; const g = [];
      for (const a of A) if (a.id !== id && !(a.d.w !== 'tough' && own[a.d.w]) && okSubj(s, a, id, W) && okCond(s, a)) { let x = g.find(y => y.w === a.d.w); if (!x) g.push(x = { w: a.d.w, by: [] }); if (!x.by.includes(a.id)) x.by.push(a.id); }
      if (T.some(x => x.p === p && z === 'exp' && !c.tok && num(fiche(s, id).c) >= x.min) && !g.some(y => y.w === 'tough')) g.push({ w: 'tough', by: [] });
      for (const x of g) x.n = x.w === 'tough' ? kwOf(s, id, 'tough', L, W) : 1; if (g.length) out[id] = g;
    }
    return out;
  }
  // Lecture d'une carte, pour les contrôles : ses capacités et ce que le moteur en fera
  const reading = d => [d.xe, d.ee].map(t => ({ a: abil(t || '').map(A => ({ k: A.k, h: A.h, tr: A.tr, cost: A.cost, y: A.k === 'txt' && d.t !== 'SPELL' ? null : actsOf(A) })), st: statics(t || ''), self: selfCosts(t || '') }));
  const api = { reading, CTN, tokFiche: n => TOKF[n] || null, onStep: null, playCost: (s, p, id, db) => playCost(s, p, id, db), modes, quicks, playable: (s, p, id, db, e, m) => { use(db); return playable(s, p, id, null, e, m); }, canTarget, toughOf: (s, ch, id, db) => { use(db); return ch.kind === 'flt' ? toughCost(s, ch, id, where(s, id)) : 0; }, supportBody, parseBody, clauses, missing, newGame, addPlayer, advance, act, view, totals, statsOf: (s, id, db) => { use(db); return statsOf(s, id, active(s)); }, hasDefender, blocked: (s, p, e, db) => { use(db); const m = movesOf(s).find(x => x[0] === p && x[1] === e); return m ? m[4] : null; }, hasKw: (s, id, w, db) => { use(db); return kwOf(s, id, w); }, given: (s, db) => { use(db); return given(s); }, prep, kw, num, distance, readyMana, LAST };
  root.AlteredEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
