import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import *
f=F('/home/claude/altered-bicolore/js/ai.js')
i=f.t.index("  function bestChoice(s, p, db) {"); j=f.t.index("  // Règles d'or de l'ordinateur :")
f.t=f.t[:i]+"""  // Cibles possibles d'un choix : seulement celles que les règles acceptent
  function candidates(s, ch, db) {
    if (ch.kind === 'option') return ch.opts.map((o, i) => i);
    if (ch.kind === 'exp') return ['H', 'C'];
    if (ch.kind === 'anyexp') return ch.only || ['0H', '0C', '1H', '1C'];
    if (ch.kind === 'yesno') return ['yes'];
    if (ch.kind === 'pick') return ch.can || ch.ids;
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

"""+f.t[j:]
f.r("""    const ids = P.hand.concat(P.reserve.filter(id => !s.cards[id].ex));
    const base = score(s, p, db);
    const opts = [];
    for (const id of ids) for (const e of ['H', 'C']) {
      const c = clone(s); const before = E.readyMana(c.players[p]);
      const err = E.act(c, p, { type: 'play', id, e }, db); if (err) continue;
      opts.push({ id, e, spent: before - E.readyMana(c.players[p]), gain: score(c, p, db) - base, wasted: P.hand.includes(id) && playFx(s, id, db) && !fxDone(s, c, id, p, db) });
    }
""","""    const ids = P.hand.concat(P.reserve);
    const base = score(s, p, db);
    const opts = [];
    // Chaque carte, chaque façon de la jouer (Repérage, Temple, coût réduit contre une carte…), chaque expédition
    for (const id of ids) for (const md of E.modes(s, p, id, db)) { if (md.err) continue; const d = db[s.cards[id].ref] || {}; for (const e of (d.t === 'CHARACTER' || d.t === 'EXPEDITION_PERMANENT') && md.m !== 'temple' ? ['H', 'C'] : ['H']) {
      const c = clone(s); const before = E.readyMana(c.players[p]);
      if (E.act(c, p, { type: 'play', id, e, m: md.m }, db)) continue;
      if (c.choices.length && c.choices[0].act && c.choices[0].act.k === 'payPlay') { let g = 0; while (g++ < 3 && c.choices.length && c.choices[0].act && c.choices[0].act.k === 'payPlay') { const a = bestChoice(c, p, db, 0); if (!a || a.target == null || E.act(c, p, a, db)) break; } if (c.choices.length && c.choices[0].act && c.choices[0].act.k === 'payPlay') continue; }
      opts.push({ id, e, m: md.m, spent: before - E.readyMana(c.players[p]), gain: score(c, p, db) - base, wasted: P.hand.includes(id) && playFx(s, id, db) && !fxDone(s, c, id, p, db) });
    } }
""")
f.r("    return { type: 'play', id: top.id, e: top.e };","    return top.m ? { type: 'play', id: top.id, e: top.e, m: top.m } : { type: 'play', id: top.id, e: top.e };")
f.save()
