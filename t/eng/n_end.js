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
  // Lecture d'une carte, pour les contrôles : ses capacités et ce que le moteur en fera
  const reading = d => [d.xe, d.ee].map(t => ({ a: abil(t || '').map(A => ({ k: A.k, h: A.h, tr: A.tr, cost: A.cost, y: A.k === 'txt' && d.t !== 'SPELL' ? null : actsOf(A) })), st: statics(t || ''), self: selfCosts(t || '') }));
  const api = { reading, CTN, tokFiche: n => TOKF[n] || null, onStep: null, playCost: (s, p, id, db) => playCost(s, p, id, db), modes, quicks, playable: (s, p, id, db, e, m) => { use(db); return playable(s, p, id, null, e, m); }, canTarget, toughOf: (s, ch, id, db) => { use(db); return ch.kind === 'flt' ? toughCost(s, ch, id, where(s, id)) : 0; }, supportBody, parseBody, clauses, missing, newGame, addPlayer, advance, act, view, totals, statsOf: (s, id, db) => { use(db); return statsOf(s, id, active(s)); }, hasDefender, blocked: (s, p, e, db) => { use(db); const m = movesOf(s).find(x => x[0] === p && x[1] === e); return m ? m[4] : null; }, hasKw: (s, id, w, db) => { use(db); return kwOf(s, id, w); }, prep, kw, num, distance, readyMana, LAST };
  root.AlteredEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
