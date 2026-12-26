  // ---------- Conditions et comptes complémentaires ----------
  const isChar = (s, id) => typeOf(s, id, DBX) === 'CHARACTER';
  const isPerm = (s, id) => /PERMANENT/.test(typeOf(s, id, DBX));
  // Coût de base : Coût de Réserve si la carte est Fugace ou en Réserve, sinon Coût de Main
  function baseCost(s, id, W) { const c = s.cards[id]; if (!c || c.tok) return 0; const d = fiche(s, id); W = W || where(s, id); return num(c.fleeting || (W && W.z === 'reserve') ? d.rc : d.c); }
  // Photo d'une carte au moment où un effet la vise (elle peut quitter le jeu ensuite)
  function info(s, id) {
    const c = s.cards[id]; if (!c) return null; const W = where(s, id) || {}, d = fiche(s, id), r = W.e ? regionOf(s, W.p, W.e) : null;
    return { id, p: W.p, z: W.z, e: W.e || null, t: typeOf(s, id, DBX), sub: subtypesOf(s, id, DBX), hc: c.tok ? 0 : num(d.c), rc: c.tok ? 0 : num(d.rc), bc: baseCost(s, id, W), b: c.boost, fl: !!c.fleeting, done: !!c.completed, an: !!c.anchored, as: !!c.asleep, tok: !!c.tok, st: statsOf(s, id, W.z === 'exp' ? active(s) : null, W), terr: r ? r.terr.slice() : [], n: cname(s, id, DBX), own: c.owner, only: W.z === 'reserve' && s.players[W.p].reserve.length === 1, done: !!c.completed };
  }
  const dist = (P, e) => e === 'H' ? P.pos.H : LAST - P.pos.C;
  function behind(s, p, e) { if (dist(s.players[p], e) < dist(s.players[1 - p], e)) return true; return active(s).some(a => a.d.k === 'behind' && a.p === p && a.e === e); }
  const tied = (s, p, e) => dist(s.players[p], e) === dist(s.players[1 - p], e);
  // Au contact : dans la même région qu'une expédition adverse, laquelle que ce soit
  function touching(s, p, e) { const O = s.players[1 - p], i = s.players[p].pos[e]; if (i === O.pos.H || i === O.pos.C) return true; return active(s).some(a => a.d.k === 'contact' && a.p === p && a.e === e); }
  // Expéditions où se trouve une carte (les deux si elle est Gigantesque)
  function expsOf(s, id, dflt) { const w = where(s, id); if (!w || w.z !== 'exp') return dflt ? [dflt] : []; return kwOf(s, id, 'gigantic', null, w) ? ['H', 'C'] : [w.e]; }
  const hasD = (s, id) => /\{D\}\s*:/i.test(fiche(s, id).ee || '');
  function pool(s, p, z) { const P = s.players[p]; return [].concat(z.includes('exp') ? P.exp.H.concat(P.exp.C) : [], z.includes('lm') ? P.lm : [], z.includes('reserve') ? P.reserve : [], z.includes('hand') ? P.hand : []); }
  const countNp = (s, p, self, x, z) => { const o = np(x); if (!o) return null; if (o.f.any && o.f.z) z = o.f.z; const f = Object.assign({}, o.f, { z }); return pool(s, p, z).filter(id => fits(s, p, self, f, id, null, 1) === null).length; };

  // Résultat du dernier dé : une carte a pu l'augmenter depuis le lancer
  const rollOf = (s, ctx) => s.rolled != null ? s.rolled : (ctx && ctx.roll) || 0;
  function evalMore(s, p, self, c, ctx) {
    const P = s.players[p], O = s.players[1 - p]; let m; const C = s.cards[self], e = expOf(s, self) || ctx.e || null;
    const I = ctx.li || (ctx.target && info(s, ctx.target)) || null;
    if ((m = c.match(/^(?!you (?:put|discarded))(.+?) or if (.+)$/))) { const a = evalCond(s, p, self, m[1], DBX, ctx), b = evalCond(s, p, self, m[2], DBX, ctx); return a === null || b === null ? null : a || b; }
    if (/^you(?:'re| are) (?:the )?first player$/.test(c)) return s.first === p; if (/^played from your hand$/.test(c)) return !!ctx.fromHand;
    if ((m = c.match(/^you control a \[\[fleeting\]\] character, another \[\[anchored\]\] character and yet another \[\[asleep\]\] character$/))) { const L = pool(s, p, ['exp']).filter(id => isChar(s, id)), g = k => L.filter(id => s.cards[id][k]); return g('fleeting').some(a => g('anchored').some(b => b !== a && g('asleep').some(d => d !== a && d !== b))); }
    if ((m = c.match(/^you control (\w+) or more (.+)$/)) && nw(m[1])) { const n = countNp(s, p, self, m[2] + ' you control', ['exp', 'lm']); if (n !== null) return n >= nw(m[1]); }
    if ((m = c.match(/^you control an? (.+)$/))) { const n = countNp(s, p, self, m[1] + ' you control', ['exp', 'lm']); if (n !== null) return n > 0; }
    if (/^you(?:'re| are) not (?:the )?first player$/.test(c)) return s.first !== p;
    if ((m = c.match(/^you have (?:less|fewer) than (\w+) mana orbs$/))) return P.mana.length < nw(m[1]);
    if ((m = c.match(/^i(?:'m| am) (not )?\[\[(boosted|fleeting|anchored|asleep)\]\]$/))) { const v = !!C && (m[2] === 'boosted' ? C.boost > 0 : !!C[m[2]]); return m[1] ? !v : v; }
    if (/^i was \[\[fleeting\]\]$/.test(c)) return !!ctx.fl; if (/^i was not \[\[fleeting\]\]$/.test(c)) return !ctx.fl;
    if ((m = c.match(/^(?:i'm|my expedition is) (not )?\[in contact\]$/))) { const v = expsOf(s, self, e).some(x => touching(s, p, x)); return m[1] ? !v : v; }
    if ((m = c.match(/^i'm (not )?in (\{[vmo]\})$/))) { const v = expsOf(s, self, e).some(x => { const r = regionOf(s, p, x); return !!r && r.terr.includes(TER[m[2]]); }); return m[1] ? !v : v; }
    if (/^my expedition is \[\[ascended\]\]$/.test(c) || /^i'm in an \[\[ascended\]\] expedition$/.test(c)) return expsOf(s, self, e).some(x => !!(P.asc && P.asc[x]));
    if (/^one of your expeditions is \[\[ascended\]\]$/.test(c)) return !!(P.asc && (P.asc.H || P.asc.C));
    if (/^(?:each|both) of your expeditions (?:is|are) behind or tied$/.test(c)) return ['H', 'C'].every(x => behind(s, p, x) || tied(s, p, x));
    if (/^there's an exhausted card in reserve$/.test(c)) return s.players.some(X => X.reserve.some(id => s.cards[id].ex));
    if ((m = c.match(/^there(?:'s| are| is) (\w+) or more (.+?) (in your reserve|among your reserve and expeditions|in your expeditions|in your landmarks)$/)) && NW[m[1]] !== undefined || (m && /^\d+$/.test(m[1]))) {
      const z = { 'in your reserve': ['reserve'], 'among your reserve and expeditions': ['reserve', 'exp'], 'in your expeditions': ['exp'], 'in your landmarks': ['lm'] }[m[3]]; const n = m[2] === 'cards' ? pool(s, p, z).length : countNp(s, p, self, m[2], z); if (n !== null) return n >= nw(m[1]); }
    if ((m = c.match(/^there's an? (.+?) in your reserve$/))) { const n = countNp(s, p, self, m[1], ['reserve']); if (n !== null) return n > 0; }
    if ((m = c.match(/^there's an? (.+?) in (your|an opponent's) expeditions?$/))) { const n = countNp(s, m[2] === 'your' ? p : 1 - p, self, m[1], ['exp']); if (n !== null) return n > 0; }
    if ((m = c.match(/^there's an? "(.+?)" in your discard pile$/))) return P.discard.some(id => (fiche(s, id).en || '').toLowerCase() === m[1]);
    if ((m = c.match(/^an? \{([dt])\} ability was activated this turn$/))) return ((s.tc || {})[m[1]] || 0) > 0;
    if ((m = c.match(/^an?(other)? card in your expeditions or your reserve has a \{d\} ability$/))) return pool(s, p, ['exp', 'reserve']).some(id => (!m[1] || id !== self) && hasD(s, id));
    if ((m = c.match(/^you discarded a card from your hand( or your reserve)? this turn$/))) { const t = (s.tc || {})['x' + p] || {}; return !!(t.hand || (m[1] && t.reserve)); }
    if ((m = c.match(/^i'm facing (\w+) or more characters$/))) return expsOf(s, self, e).reduce((a, x) => a + O.exp[x].filter(id => isChar(s, id)).length, 0) >= nw(m[1]);
    if ((m = c.match(/^there are (\w+) or more exhausted cards among permanents you control and cards in your reserve$/))) return pool(s, p, ['exp', 'lm']).filter(id => isPerm(s, id) && s.cards[id].ex).length + P.reserve.filter(id => s.cards[id].ex).length >= nw(m[1]);
    if ((m = c.match(/^there are (\w+) or more base statistics of (\d+) among characters you control and in your reserve$/))) return pool(s, p, ['exp', 'reserve']).filter(id => isChar(s, id)).reduce((a, id) => a + ((s.cards[id].tok ? s.cards[id].tok.p : fiche(s, id).p) || []).filter(x => num(x) === +m[2]).length, 0) >= nw(m[1]);
    if ((m = c.match(/^there are (\w+) or more boosts among characters you control and in your reserve$/))) return pool(s, p, ['exp', 'reserve']).filter(id => isChar(s, id)).reduce((a, id) => a + s.cards[id].boost, 0) >= nw(m[1]);
    if ((m = c.match(/^i have less than (\w+) (\w+) counters$/))) return !C || ((C.ctr || {})[m[2]] || 0) < nw(m[1]);
    if ((m = c.match(/^(\w+) or more characters are in your expeditions$/))) return pool(s, p, ['exp']).filter(id => isChar(s, id)).length >= nw(m[1]);
    if (/^there's at most one card in your hand$/.test(c)) return P.hand.length <= 1;
    if (/^there's another card in your hand$/.test(c)) return P.hand.some(id => id !== self);
    if (/^there is only one character in my expedition$/.test(c)) return !!e && P.exp[e].filter(id => isChar(s, id)).length === 1;
    if ((m = c.match(/^you played an? (\w+) this day$/))) return (P.pd || []).some(x => x.includes(m[1]));
    if (/^both of your expeditions failed to move forward$/.test(c)) return !!(s.failed && s.failed[p + 'H'] && s.failed[p + 'C']);
    if (/^there is no character facing it$/.test(c)) return !!ctx.e && !O.exp[ctx.e].some(id => isChar(s, id));
    if ((m = c.match(/^the result is (\d)$/))) return rollOf(s, ctx) === +m[1];
    if (/^x is higher than the hand cost of the target$/.test(c)) return !!I && rollOf(s, ctx) > I.hc;
    if (/^its hand cost is equal to the die's result$/.test(c)) return !!I && I.hc === rollOf(s, ctx);
    // « il / elle » : la carte visée par l'effet
    if ((m = c.match(/^its expedition is behind$/))) return !!I && !!I.e && behind(s, I.p, I.e);
    if ((m = c.match(/^(?:its|the) (hand|base|reserve) cost (?:is|was) \{(\d+)\} or (more|less)$/))) { if (!I) return false; const v = { hand: I.hc, base: I.bc, reserve: I.rc }[m[1]]; return m[3] === 'more' ? v >= +m[2] : v <= +m[2]; }
    if (/^you control it$/.test(c)) return !!I && I.p === p; if (/^it was done$/.test(c)) return !!I && !!I.done;
    if ((m = c.match(/^you (?:put|discarded) an? (.+?)(?: in reserve)? this way$/))) { const L = ctx.li; const x = m[1].match(/^(.+?)(?: with reserve cost \{(\d+)\} or less)?$/), w = x[1]; if (!(w in TYW) && !SUBS.includes(w)) return null; return !!L && (w === 'card' || (TYW[w] === 'C' ? L.t === 'CHARACTER' : TYW[w] === 'S' ? L.t === 'SPELL' : TYW[w] === 'P' ? /PERMANENT/.test(L.t) : L.sub.includes(w))) && (x[2] == null || L.rc <= +x[2]); }
    if ((m = c.match(/^it(?:( wasn't| isn't|'s not| is not)|'s| is| was) (.+)$/))) {
      const w = m[2]; let v = null, k;
      if ((k = w.match(/^in (\{[vmo]\})$/))) v = !!I && I.terr.includes(TER[k[1]]);
      else if (w === 'facing me') v = !!I && I.z === 'exp' && I.p !== p && expsOf(s, self, e).includes(I.e);
      else if ((k = w.match(/^\[\[(asleep|anchored|fleeting|boosted)\]\]$/))) v = !!I && { asleep: I.as, anchored: I.an, fleeting: I.fl, boosted: I.b > 0 }[k[1]];
      else if (/^in an (?:\[\[)?ascended(?:\]\])? expedition$/.test(w)) v = !!I && !!I.e && !!((s.players[I.p].asc || {})[I.e]);
      else if (w === 'in a terrain where its base statistic is 0') v = !!I && I.terr.some(t => num(((s.cards[I.id] && s.cards[I.id].tok ? s.cards[I.id].tok.p : fiche(s, I.id).p) || [1, 1, 1])[TERR.indexOf(t)]) === 0);
      else if (w === 'in your reserve') v = !!I && I.z === 'reserve' && I.p === p;
      else if (w === 'the only card in their reserve') v = !!I && I.only;
      else if ((k = w.match(/^an? (.+)$/)) && (k[1] in TYW || SUBS.includes(k[1]))) { const y = TYW[k[1]]; v = !!I && (y === 'C' ? I.t === 'CHARACTER' : y === 'S' ? I.t === 'SPELL' : y === 'P' ? /PERMANENT/.test(I.t) : I.sub.includes(k[1])); }
      if (v === null && (k = w.match(/^an? (.+)$/))) v = isA(s, I, k[1]);
      return v === null ? null : m[1] ? !v : v;
    }
    // Tournures des uniques
    if ((m = c.match(/^(.+?) or (you (?:control|have) .+|there's .+|i'm .+)$/))) { const a = evalCond(s, p, self, m[1], DBX, ctx), b = evalCond(s, p, self, m[2], DBX, ctx); if (a !== null && b !== null) return a || b; }
    if (/^i'm facing zero or one character$/.test(c)) return expsOf(s, self, e).reduce((a, x) => a + O.exp[x].filter(id => isChar(s, id)).length, 0) <= 1;
    if ((m = c.match(/^you have at most (\w+) mana orbs$/))) return P.mana.length <= nw(m[1]);
    if (/^there's a card with no \{d\} ability in your reserve$/.test(c)) return P.reserve.some(id => id !== s.res && !hasD(s, id));
    if ((m = c.match(/^there's (an?|another) (.+?) in your expeditions or your reserve$/))) { const n = countNp(s, p, self, (m[1] === 'another' ? 'other ' : '') + m[2], ['exp', 'reserve']); if (n !== null) return n > 0; }
    if ((m = c.match(/^there are at most (\w+) cards in your discard pile$/))) return P.discard.filter(id => id !== s.res).length <= nw(m[1]);
    if (/^there are no characters in the expedition i'm played in$/.test(c)) return !!ctx.e && !P.exp[ctx.e].some(id => id !== self && isChar(s, id));
    if (/^none of your expeditions (?:is|are) (?:\[\[)?ascended(?:\]\])?$/.test(c)) return !(P.asc && (P.asc.H || P.asc.C));
    if (/^an opponent is first player$/.test(c)) return s.first !== p;
    if ((m = c.match(/^an opponent controls (\w+) characters or more$/))) return pool(s, 1 - p, ['exp']).filter(id => isChar(s, id)).length >= nw(m[1]);
    if ((m = c.match(/^an opponent controls an? (.+)$/))) { const n = countNp(s, 1 - p, self, m[1] + ' you control', ['exp', 'lm']); if (n !== null) return n > 0; }
    if (/^no \{d\} abilities were activated this turn$/.test(c)) return !((s.tc || {}).d > 0);
    if ((m = c.match(/^i have (\d+) or more boosts$/))) return !!C && C.boost >= +m[1];
    if (/^there's a card in your landmarks$/.test(c)) return P.lm.length > 0; if (/^there's at most one card in your landmarks$/.test(c)) return P.lm.length <= 1;
    if (/^your hand is empty$/.test(c)) return P.hand.filter(id => id !== s.res).length === 0;
    if (/^i'm the only character in my expedition$/.test(c)) return !!e && !pool(s, p, ['exp']).some(id => id !== self && isChar(s, id) && expsOf(s, id).includes(e));
    if ((m = c.match(/^there's (a|another) character in each of your expeditions$/))) return ['H', 'C'].every(x => pool(s, p, ['exp']).some(id => (m[1] === 'a' || id !== self) && isChar(s, id) && expsOf(s, id).includes(x)));
    if ((m = c.match(/^an opponent's (hand|reserve) contains more cards than yours$/))) { const L = X => X[m[1]].filter(id => id !== s.res).length; return (O.handCount != null && m[1] === 'hand' ? O.handCount : L(O)) > L(P); }
    if ((m = c.match(/^your (hero|companion) expedition is behind$/))) return behind(s, p, m[1] === 'hero' ? 'H' : 'C');
    if ((m = c.match(/^there are (\w+) or more cards in your discard pile$/))) return P.discard.filter(id => id !== s.res).length >= nw(m[1]);
    if ((m = c.match(/^it(?:'s| is)( not)? an? (.+)$/))) { const v = isA(s, I, m[2]); if (v !== null) return m[1] ? !v : v; }
    return null;
  }
  // La carte regardée (révélée, visée, défaussée…) correspond-elle à « un Robot ou un Permanent », « un Personnage avec une statistique de base de 0 »… ?
  function isA(s, I, x) {
    const o = np(x); if (!o) return null; if (!I) return false; const f = o.f, c = s.cards[I.id], T = I.t, ty = y => y === 'C' ? T === 'CHARACTER' : y === 'P' ? /PERMANENT/.test(T) : y === 'S' ? T === 'SPELL' : y === 'L' ? T === 'LANDMARK_PERMANENT' || T === 'PERMANENT' : y === 'E' ? T === 'EXPEDITION_PERMANENT' : true;
    if (f.ty && !ty(f.ty)) return false; if (f.sub && !f.sub.some(y => I.sub.includes(y)) && !(f.ortype && ty(f.ortype))) return false; if (f.nsub && f.nsub.some(y => I.sub.includes(y))) return false;
    if (f.bst != null && !((c && c.tok ? c.tok.p : fiche(s, I.id).p) || []).some(v => num(v) === f.bst)) return false;
    const v = f.bc ? I.bc : I.hc; if (f.max != null && v > f.max) return false; if (f.min != null && v < f.min) return false; if (f.rmax != null && I.rc > f.rmax) return false; if (f.rmin != null && I.rc < f.rmin) return false; return true;
  }
  function perMore(s, p, self, w, ctx) {
    const P = s.players[p], O = s.players[1 - p]; let m; const e = expOf(s, self) || ctx.e || null;
    if (/^regions? between your hero and companion$/.test(w)) return Math.max(0, Math.abs(P.pos.C - P.pos.H) - 1);
    if (/^exhausted cards in reserve$/.test(w)) return s.players.reduce((a, X) => a + X.reserve.filter(id => s.cards[id].ex).length, 0);
    if (/^exhausted permanent you control and per exhausted card in your reserve$/.test(w)) return pool(s, p, ['exp', 'lm']).filter(id => isPerm(s, id) && s.cards[id].ex).length + P.reserve.filter(id => s.cards[id].ex).length;
    if (/^exhausted cards in reserve and other exhausted permanents you control$/.test(w)) return s.players.reduce((a, X) => a + X.reserve.filter(id => s.cards[id].ex).length, 0) + pool(s, p, ['exp', 'lm']).filter(id => id !== self && isPerm(s, id) && s.cards[id].ex).length;
    if (/^visible single-terrain region$/.test(w)) return s.adv.filter(r => r.up && r.terr.length === 1).length;
    if (/^cards? in target player's reserve$/.test(w)) return Math.max(P.reserve.length, O.reserve.length);
    if ((m = w.match(/^cards? in your (landmarks|reserve|hand|discard pile)$/))) return P[{ landmarks: 'lm', reserve: 'reserve', hand: 'hand', 'discard pile': 'discard' }[m[1]]].length;
    if ((m = w.match(/^my (\w+) counters?$/)) || (m = w.match(/^my number of (\w+) counters$/))) return ctrOf(s, self, m[1]);
    if (/^cards? with my name in your discard pile$/.test(w)) { const n = (fiche(s, self).en || '?'); return P.discard.filter(id => id !== self && fiche(s, id).en === n).length; }
    if (/^mana orbs? in your mana zone$/.test(w)) return P.mana.length;
    if ((m = w.match(/^"(.+?)" in your discard pile$/))) return P.discard.filter(id => (fiche(s, id).en || '').toLowerCase() === m[1]).length;
    if ((m = w.match(/^(other )?(.+?) in your expeditions$/))) { const n = countNp(s, p, self, (m[1] || '') + m[2], ['exp']); if (n !== null) return n; }
    if ((m = w.match(/^(.+?) in your landmarks$/))) { const n = countNp(s, p, self, m[1], ['lm']); if (n !== null) return n; }
    if ((m = w.match(/^(other )?(.+?) in my expedition$/)) && e) { const o = np(m[2]); if (o) return P.exp[e].filter(id => (!m[1] || id !== self) && fits(s, p, self, Object.assign({}, o.f, { z: ['exp'] }), id, null, 1) === null).length; }
    return null;
  }
  // Compteurs d'une carte (ou ceux qu'elle avait en étant jouée : un sort quitte la Réserve avant d'agir)
  function ctrOf(s, id, n) { const c = s.cards[id]; if (!c) return 0; return (c.ctr && c.ctr[n]) || (s.was && s.was.id === id && s.was.ctr && s.was.ctr[n]) || 0; }
