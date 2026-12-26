  // ---------- Coût et conditions pour jouer une carte ----------
  const selfCost = memo(l => {
    let m, k; if ((m = l.match(/^(if|unless) (.+), i cost \{(\d+)\} less$/))) return condKnown(m[2]) ? { n: +m[3], c: m[2], neg: m[1] === 'unless' ? 1 : 0 } : null;
    if (!(m = l.match(/^(?:i cost|play me for) \{(\d+)\} less (.+)$/))) return null; const n = +m[1], r = m[2];
    if (/^to play in an expedition with no characters$/.test(r)) return { n, w: 'empty' };
    if (/^for each of your ascended expeditions$/.test(r)) return { n, w: 'asc' };
    if (/^per other card you played this turn$/.test(r)) return { n, w: 'turn' };
    if ((k = r.match(/^per (.+)$/))) return perKnown(k[1]) ? { n, per: k[1] } : null;
    if ((k = r.match(/^if (.+)$/))) return condKnown(k[1]) ? { n, c: k[1] } : null; return null;
  });
  const selfCosts = memo(t => { const L = []; for (const A of abil(t)) if (A.k === 'txt') { const x = selfCost(A.b.toLowerCase().replace(/\.$/, '').trim()); if (x) L.push(x); } return L.length ? L : NONE; });
  const less = (n, k, min) => Math.max(Math.min(n, min || 0), n - k);
  // Une carte convient-elle à un effet « la prochaine carte que vous jouez » ?
  function nxOk(s, p, id, e, x) {
    if (x.turn && x.tn !== (s.tn || 0)) return false; const d = fiche(s, id), W = where(s, id) || {}, f = x.f || {}, T = typeOf(s, id, DBX), al = alsoT(d);
    if (x.from && x.from !== W.z) return false; if (x.terr && !(['CHARACTER', 'EXPEDITION_PERMANENT'].includes(d.t) && regionOf(s, p, e).terr.includes(x.terr))) return false; if (x.my && !(d.t === 'CHARACTER' && x.e === e)) return false;
    if (f.ty && !(f.ty === 'C' ? T === 'CHARACTER' : f.ty === 'S' ? T === 'SPELL' || al === 'SPELL' : f.ty === 'P' ? /PERMANENT/.test(T) || /PERMANENT/.test(al) : true)) return false;
    if (f.sub && !f.sub.some(w => subtypesOf(s, id, DBX).includes(w))) return false;
    if (f.max != null && (f.bc ? num(W.z === 'reserve' ? d.rc : d.c) : num(d.c)) > f.max) return false;
    if (f.bst != null && !(d.p || []).some(v => num(v) === f.bst)) return false; return true;
  }
  // Coût pour jouer une carte dans l'expédition e. mode : '' (normal), 'scout' (Repérage), 'temple', 'alt0'…
  function costFor(s, p, id, e, mode, o) {
    o = o || {}; const P = s.players[p], d = fiche(s, id), k = kw(d), W = where(s, id) || {}, fromRes = W.z === 'reserve'; if (o.free) return { n: 0 };
    const real = num(fromRes ? d.rc : d.c); let n = mode === 'scout' ? k.scout : mode === 'temple' ? k.temple : o.hc && fromRes ? Math.min(real, num(d.c)) : real;
    for (const x of selfCosts(d.xe || '')) {
      if (x.w === 'empty') { if (!P.exp[e].some(q => isChar(s, q))) n = less(n, x.n); } else if (x.w === 'asc') n = less(n, x.n * ((P.asc && P.asc.H ? 1 : 0) + (P.asc && P.asc.C ? 1 : 0))); else if (x.w === 'turn') n = less(n, x.n * (((s.tc || {}).play || [])[p] || 0));
      else if (x.per) n = less(n, x.n * (countPer(s, p, id, x.per, DBX, { e }) || 0)); else if ((evalCond(s, p, id, x.c, DBX, { e }) === true) !== !!x.neg) n = less(n, x.n);
    }
    const own = statics(d.xe || ''); for (const x of own) { if (x.k === 'self' && touching(s, p, e)) n = less(n, x.n); if (x.k === 'startPay' && [0, LAST].includes(P.pos[e])) n += x.n; }
    if (/^alt/.test(mode || '')) { const a = own.filter(x => x.k === 'alt')[+mode.slice(3)]; if (a) n = less(n, a.n); }
    const L = active(s), T = mode === 'temple' ? 'LANDMARK_PERMANENT' : typeOf(s, id, DBX), al = alsoT(d);
    const ty = x => x.ty === '*' ? !x.sub || x.sub.some(w => subtypesOf(s, id, DBX).includes(w)) : x.ty === 'C' ? T === 'CHARACTER' : x.ty === 'S' ? T === 'SPELL' || al === 'SPELL' : /PERMANENT/.test(T) || /PERMANENT/.test(al);
    for (const a of L) { const x = a.d; if (x.k !== 'cost' || (x.to === 'me' && a.p !== p) || a.id === id || !ty(x) || (x.from && x.from !== W.z) || (x.hmin && num(d.c) < x.hmin) || (x.bmin && real < x.bmin) || !okCond(s, a)) continue; n = x.n > 0 ? n + x.n : less(n, -x.n, x.min); }
    for (const x of P.nx || []) if ((x.less || x.free) && nxOk(s, p, id, e, x)) n = x.free ? 0 : less(n, x.less, x.min);
    if (o.less) n = less(n, o.less, o.min);
    for (const a of L) if (a.d.k === 'floor' && a.p !== p && ty(a.d)) n = Math.max(n, a.d.n);
    return { n: Math.max(0, n) };
  }
  const bodyT = t => t === 'CHARACTER' || t === 'EXPEDITION_PERMANENT';
  // Peut-on jouer cette carte ? null si oui, sinon la raison
  function playable(s, p, id, o, e, mode) {
    o = o || {}; const P = s.players[p], c = s.cards[id], d = fiche(s, id), W = where(s, id); if (!W || !d.t) return 'Carte invalide'; const k = kw(d);
    if (mode === 'scout' && (k.scout == null || W.z !== 'hand')) return 'Repérage : seulement depuis ta main.'; if (mode === 'temple' && k.temple == null) return 'Cette carte n’a pas Temple.';
    if (s.ban && s.ban.some(b => b.p === p && b.n === cname(s, id, DBX))) return 'Un effet t’empêche de jouer cette carte aujourd’hui.';
    const own = statics(d.xe || ''); for (const x of own) if (x.k === 'need' && (evalCond(s, p, id, x.q, DBX, { e }) === true) === !!x.no) return 'Condition pour la jouer non remplie.';
    const body = bodyT(d.t) && mode !== 'temple', es = body ? (o.at ? [o.at] : e ? [e] : ['H', 'C']) : ['H']; let best = Infinity, err = null;
    const exOk = x => !(W.z === 'reserve' && c.ex) || o.exOk || active(s).some(a => a.d.k === 'playEx' && a.p === p && (a.d.ty === '*' || (d.t === 'CHARACTER' && a.e === x)));
    for (const x of es) { if (body && own.some(z => z.k === 'noStart') && [0, LAST].includes(P.pos[x])) { err = 'Elle ne peut pas être jouée dans une région de départ.'; continue; } if (!exOk(x)) { err = err || 'Cette carte est épuisée en réserve.'; continue; } best = Math.min(best, costFor(s, p, id, x, mode, o).n); }
    if (best === Infinity) return err || 'Impossible'; if (readyMana(P) < best) return 'Pas assez de mana (' + readyMana(P) + ' / ' + best + ').'; return null;
  }
  // Façons de jouer une carte : [{ m, cost, err }]. Une seule le plus souvent.
  const PAYF = { 'discard a card from your reserve': { f: { z: ['reserve'], who: 'me' }, act: { k: 'discard' } }, 'exhaust a card from your reserve': { f: { z: ['reserve'], who: 'me', nex: true }, act: { k: 'flag', f: 'ex' } }, 'sacrifice a permanent': { f: { z: PLAY, who: 'me', ty: 'P' }, act: { k: 'discard', sac: true } }, 'sacrifice a character': { f: { z: ['exp'], who: 'me', ty: 'C' }, act: { k: 'discard', sac: true } }, 'spend 2 boosts from characters in your expeditions': { f: { z: ['exp'], who: 'me', ty: 'C', bmin: 1 }, act: { k: 'boost', n: -1 }, n: 2 } };
  function modes(s, p, id, db) {
    use(db); const d = fiche(s, id), W = where(s, id); if (!d.t || !W || W.p !== p || !['hand', 'reserve'].includes(W.z)) return []; const k = kw(d), out = [];
    const one = (m, x, ex) => { let best = Infinity, r = null; const body = bodyT(d.t) && m !== 'temple'; for (const e of body ? ['H', 'C'] : ['H']) best = Math.min(best, costFor(s, p, id, e, m).n); r = playable(s, p, id, null, null, m); if (!r && x) r = x(); out.push(Object.assign({ m, cost: best, err: r }, ex || {})); };
    one(''); if (k.scout != null && W.z === 'hand') one('scout'); if (k.temple != null) one('temple');
    statics(d.xe || '').filter(x => x.k === 'alt').forEach((a, i) => { if (a.pay) { const y = PAYF[a.pay]; one('alt' + i, () => { const L = pool(s, p, y.f.z).filter(q => q !== id && fits(s, p, id, y.f, q) === null); return (y.n ? L.reduce((t, q) => t + s.cards[q].boost, 0) >= y.n : L.length) ? null : 'Rien à payer.'; }, { pay: a.pay }); } else one('alt' + i, () => pool(s, 0, ['exp']).concat(pool(s, 1, ['exp'])).some(q => fits(s, p, id, Object.assign({ z: ['exp'], ty: 'C' }, a.only), q) === null) ? null : 'Aucune cible possible.', { only: 'gig' }); });
    return out;
  }
  // Coût réel le plus bas pour jouer une carte (null si injouable en ce moment, hors mana)
  function playCost(s, p, id, db) { use(db); const c = s.cards[id]; if (!c || !fiche(s, id).t) return null; let best = null; for (const m of modes(s, p, id)) if ((!m.err || /^Pas assez/.test(m.err)) && (best === null || m.cost < best)) best = m.cost; return best; }

  // Joue vraiment une carte (le coût est déjà payé). o : { cost, mode, noH, fl, after, only }
  function playCard(s, p, id, e, o) {
    o = o || {}; const P = s.players[p], c = s.cards[id], d = fiche(s, id), W = where(s, id), k = kw(d), from = W.z, fromRes = from === 'reserve', T = o.mode === 'temple' ? 'LANDMARK_PERMANENT' : d.t, body = bodyT(T); e = e === 'C' ? 'C' : 'H';
    const nx = (P.nx || []).filter(x => nxOk(s, p, id, e, x)); if (P.nx) P.nx = P.nx.filter(x => !nx.includes(x) && !(x.turn && x.tn !== (s.tn || 0)));
    s.was = { id, ctr: Object.assign({}, c.ctr), b: c.boost }; const noF = nx.some(x => x.noFleet || (x.noFleetHand && from === 'hand')); const heroX = (fiche(s, P.hero).xe || '').toLowerCase();
    let fl = fromRes || k.fleeting || !!o.fl; if (T === 'SPELL' && num(d.c) <= 1 && /spells you play with hand cost \{1\} or less have \[\[fleeting\]\]/.test(heroX)) fl = true; if (noF) fl = false;
    s.res = null; const boost = c.boost;
    if (body) { moveTo(s, id, 'exp', e, false, { to: p }); c.ex = false; c.fleeting = false; if (T === 'CHARACTER') c.boost = boost; if (fl) setFlag(s, id, 'fleeting', true); }
    else if (T === 'SPELL') { moveTo(s, id, fl ? 'discard' : 'reserve', null, false, { play: 1 }); c.ex = !fl && k.cooldown; s.res = id; }
    else { moveTo(s, id, 'lm', null, false, { to: p }); c.ex = false; if (o.mode === 'temple') c.temple = true; }
    log(s, P.name + ' joue ' + cname(s, id, DBX) + ({ reserve: ' depuis la réserve', limbo: '' }[from] || '') + (o.free ? ' (gratuitement)' : ' (' + (o.cost || 0) + ' mana)') + (o.mode === 'scout' ? ' en Repérage' : o.mode === 'temple' ? ' en Temple' : '') + (body ? ' dans l’expédition ' + (e === 'C' ? 'Compagnon' : 'Héros') : '') + '.');
    (P.pd = P.pd || []).push(subtypesOf(s, id, DBX).concat(String(T).toLowerCase())); s.tc = s.tc || {}; (s.tc.play = s.tc.play || [0, 0])[p]++;
    const al = alsoT(d);
    if (T === 'CHARACTER') {
      const f1 = (heroX.match(/the first character you play each afternoon gains 1 boost/g) || []).length;   // deux fois : un héros Muna avec la bénédiction « Bonnes bottes »
      if (f1 && s.step === 'AFTERNOON' && P.firstCharDay !== s.day && !(s.day === 1 && /ignore my abilit/.test(heroX))) { P.firstCharDay = s.day; const n = addBoost(s, id, f1); if (n) log(s, '→ héros : premier personnage de l’après-midi, ' + cname(s, id, DBX) + ' gagne ' + n + ' boost' + (n > 1 ? 's' : '') + '.'); }
      ev(s, { k: 'join', p, id, e }); ev(s, { k: 'char', p, id, e });
    }
    if (/PERMANENT/.test(T) || /PERMANENT/.test(al)) { ev(s, { k: 'perm', p, id }); ev(s, { k: 'permIn', p, id }); }
    if (T === 'SPELL' || al === 'SPELL') ev(s, { k: 'spell', p, id });
    ev(s, { k: 'card', p, id, from, e: body ? e : null, bc: num(fromRes ? d.rc : d.c) });
    s.played = (s.played || 0) + 1; refresh(s); step(s, 'play', { id });
    // Effets : d'abord ceux de la carte, puis ceux qu'on lui a préparés
    const A = [], ctx = { e: body ? e : null, fromHand: from === 'hand' }, rs = nx.some(x => x.r) && from === 'hand' && T === 'CHARACTER', r1 = rs && !nx.some(x => x.r > 1); let manual = 0;
    for (const x of nx) if (x.acts) for (const y of x.acts) doAction(s, p, id, y, DBX, { target: id, e });
    const muted = body && active(s).some(a => a.d.k === 'mute' && a.p === 1 - p && (a.e === e || kwOf(s, a.id, 'gigantic')));
    if (muted) log(s, '→ ses capacités sont bloquées par la carte en face.');
    else {
      let first = true;
      for (const x of abil(d.xe || '')) {
        let ok = false, y = null; if (x.k === 'play') { ok = x.tr.includes('{j}') || (x.tr.includes('{h}') && from !== 'reserve' && !o.noH) || (x.tr.includes('{r}') && (fromRes || rs)); }
        else if (x.k === 'txt' && T === 'SPELL') ok = !isStat(x);
        if (!ok) continue; y = actsOf(x); if (!y) { manual++; log(s, '⚠ ' + cname(s, id, DBX) + ' : une partie de l’effet est à appliquer à la main.'); continue; }
        const Y = { k: 'ab', acts: y, ci: { r: c.ref, s: 'x', i: x.i } };
        if (r1 && x.k === 'play' && x.tr.includes('{r}') && !x.tr.includes('{j}') && !x.tr.includes('{h}')) { if (!A.r1) A.push(A.r1 = { k: 'pick1', L: [] }); A.r1.L.push(Y); } else A.push(Y);
      }
      if (A.r1 && A.r1.L.length < 2) A[A.indexOf(A.r1)] = A.r1.L[0];
      if (T === 'CHARACTER' && (fromRes || rs)) for (const a of active(s)) if (a.d.k === 'give' && a.p === p && (!a.d.sub || subtypesOf(s, id, DBX).includes(a.d.sub))) A.push({ k: 'ab', acts: parseBody(a.d.b), ci: null });
    }
    if (o.mode === 'scout') A.push({ k: 'selfReserve' });
    if (o.after) A.push({ k: 'afterPlay', x: o.after });
    if (o.only) s.only = { id, f: o.only };
    runActs(s, p, id, A, ctx); s.lastPlayed = { id, by: p }; return manual;
  }
  const isStat = A => { const l = A.b.toLowerCase().replace(/\.$/, '').trim(); return !A.bl.length && (/^\[+[a-z]+(?: \d+)?\]+(?:,\s*\[+[a-z]+(?: \d+)?\]+)*$/.test(l) && !/^\[(?:resupply|exhausted resupply|sabotage|after you|rush)\]$/.test(l) || /^\[(?:scout|temple)\]/.test(l) || !!statOne(l)); };

  // ---------- Capacités rapides : {T}, {D}, coûts en compteurs… ----------
  const parseCost = memo(t => {
    const out = []; for (let x of t.toLowerCase().split(/,\s*/)) {
      x = x.trim(); let m; if (x === '{t}') out.push({ k: 'T' }); else if ((m = x.match(/^\{(\d+)\}$/))) out.push({ k: 'M', n: +m[1] }); else if (x === '{x}') out.push({ k: 'X' });
      else if ((m = x.match(/^spend (\d+) of my (\w+) counters?$/))) out.push({ k: 'C', n: +m[1], name: m[2] }); else if ((m = x.match(/^spend any number of my (\w+) counters?$/))) out.push({ k: 'CX', name: m[1] });
      else { const y = chain(x); if (!y) return null; out.push({ k: 'do', acts: y }); }
    } return out;
  });
  const quickBody = memo(b => { let t = b, first = false, more = 0, xtra = null, m; t = t.replace(/\s*\([^)]*\)/g, '');
    if (/you can only activate this if you are (?:the )?first player\.?/i.test(t)) { first = true; t = t.replace(/\s*you can only activate this if you are (?:the )?first player\.?/i, ''); }
    if ((m = t.match(/\s*this action costs \{(\d+)\} more if you are not the first player\.?/i))) { more = +m[1]; t = t.replace(m[0], ''); }
    if ((m = t.match(/\s*this costs \{(\d+)\} more to target a permanent in play with hand cost \{(\d+)\} or more\.?/i))) { xtra = { n: +m[1], min: +m[2] }; t = t.replace(m[0], ''); }
    let capX = null; if ((m = t.match(/\s*x can't be higher than the (?:total )?number of ([^.]+)\.?/i))) { capX = m[1].toLowerCase(); t = t.replace(m[0], ''); }
    return { t: t.trim(), first, more, xtra, capX }; });
  function quicks(s, p, id, db) {
    use(db); const c = s.cards[id], W = c && where(s, id), out = []; if (!W || W.p !== p) return out; const d = fiche(s, id), P = s.players[p];
    const my = s.step === 'AFTERNOON' && s.turn === p && !s.passed[p] && !s.choices.length;
    const add = (A, sec, cost, body, x) => {
      const C = parseCost(cost), B = quickBody(body); let err = my ? null : 'Seulement pendant ton tour, avant de jouer une carte.'; let mx = null;
      if (!err && !C) err = 'Coût à appliquer à la main.';
      if (!err) for (const k of C) {
        if (k.k === 'T' && c.ex) err = 'Déjà épuisée.'; if (k.k === 'M' && readyMana(P) < k.n + B.more) err = 'Pas assez de mana.'; if (k.k === 'C' && ((c.ctr || {})[k.name] || 0) < k.n) err = 'Pas assez de compteurs.';
        if (k.k === 'X') { mx = readyMana(P); if (B.capX) mx = Math.min(mx, countPer(s, p, id, B.capX, DBX, {}) || 0); if (mx < 1) err = 'X vaudrait 0.'; } if (k.k === 'CX') { mx = (c.ctr || {})[k.name] || 0; if (mx < 1) err = 'Pas assez de compteurs.'; }
        if (k.k === 'do') for (const y of k.acts) if (y.k === 'choose' && !NOZ.includes(y.kind) && !hasTargets(s, mkCh(s, p, id, y, {}), DBX)) err = 'Rien à payer.';
      }
      if (!err && B.more && s.first !== p && readyMana(P) < B.more) err = 'Pas assez de mana.'; if (!err && B.first && s.first !== p) err = 'Seulement si tu es premier joueur.';
      out.push(Object.assign({ id, i: A.i, s: sec, err, mx, auto: sec === 'sup' || !!C }, x || {}));
    };
    if (W.z === 'reserve') { for (const A of abil(d.ee || '')) if (A.k === 'sup') out.push({ id, i: A.i, s: 'e', q: 'sup', err: c.ex ? 'Épuisée : pas de capacité de Soutien.' : my ? null : 'Seulement pendant ton tour, avant de jouer une carte.', auto: !!actsOf(A) }); return out; }
    if (!['hero', 'lm', 'exp'].includes(W.z) || (W.z === 'hero' && s.day === 1 && /ignore my abilit/i.test(d.xe || ''))) return out;
    for (const A of abil(d.xe || '')) if (A.k === 'tap') add(A, 'x', A.cost, A.b, { q: 'tap' });
    if (c.completed) for (const A of abil(d.ee || '')) if (A.k === 'tap') add(A, 'e', A.cost, A.b, { q: 'tap' });
    for (const x of statics(playTxt(c, d))) if (x.k === 'tap' && ((c.ctr || {})[x.ctr] || 0) >= x.min) { const i = abil(d.xe || '').findIndex(A => /i gain "\{t\}/i.test(A.b)); add({ i: i < 0 ? 0 : abil(d.xe)[i].i }, 'x', '{T}', x.b, { q: 'tap', given: x.b }); }
    return out;
  }
  // Active une capacité rapide
  function tap(s, p, a) {
    const Q = quicks(s, p, a.id), q = Q.find(x => x.i === (a.i == null ? x.i : a.i) && x.s === (a.s || x.s)); if (!q) return 'Pas de capacité à activer.'; if (q.err) return q.err;
    const c = s.cards[a.id], d = fiche(s, a.id), P = s.players[p], nm = cname(s, a.id, DBX); s.ap = p; CI = { r: c.ref || '__' + nm, s: q.s, i: q.i };
    if (q.q === 'sup') {
      const A = abil(d.ee || '').find(x => x.i === q.i), y = actsOf(A); s.was = { id: a.id, ctr: Object.assign({}, c.ctr), b: c.boost }; const li = info(s, a.id); moveTo(s, a.id, 'discard'); log(s, P.name + ' défausse ' + nm + ' de sa réserve pour utiliser sa capacité.'); abUsed(s, 'd', p);
      if (y) runActs(s, p, a.id, y, { li0: li }); else log(s, '⚠ Effet à appliquer à la main.'); CI = null; return null;
    }
    const A = abil((q.s === 'e' ? d.ee : d.xe) || '').find(x => x.i === q.i && (x.k === 'tap' || q.given)); const B = quickBody(q.given || A.b), C = parseCost(q.given ? '{T}' : A.cost);
    const X = C.find(k => k.k === 'X' || k.k === 'CX');
    if (X && a.x == null) { s.choices.push({ p, kind: 'option', opt: false, left: 1, src: a.id, ctx: {}, ci: CI, label: 'Choisis X', opts: Array.from({ length: Math.min(q.mx, 8) }, (x, i) => ({ label: 'X = ' + (i + 1), acts: [{ k: 'tapX', a: Object.assign({}, a, { x: i + 1 }) }] })).concat([{ label: 'Annuler', acts: [] }]) }); CI = null; return null; }
    let t = B.t; if (X) t = t.replace(/\bthe same number of target\b/i, 'up to ' + a.x + ' target').replace(/\bcreate X \[/i, 'create ' + a.x + ' [').replace(/\bX\b/g, a.x);
    const y = A && A.bl.length && !q.given ? bullets(Object.assign({}, A, { b: B.t })) : parseBody(t); const P0 = [];
    for (const k of C) { if (k.k === 'T') { c.ex = true; } else if (k.k === 'M') payMana(P, k.n); else if (k.k === 'X') payMana(P, a.x); else if (k.k === 'C') c.ctr[k.name] -= k.n; else if (k.k === 'CX') c.ctr[k.name] -= a.x; else P0.push(...k.acts); }
    if (B.more && s.first !== p) payMana(P, B.more);
    log(s, P.name + ' active ' + nm + '.'); if (C.some(k => k.k === 'T')) abUsed(s, 't', p);
    if (!y) { log(s, '⚠ effet à appliquer à la main.'); runActs(s, p, a.id, P0, {}); CI = null; return null; }
    let L = JSON.parse(JSON.stringify(y)); if (B.xtra) L.forEach(z => { if (z.k === 'choose') z.xtra = B.xtra; });
    if (P0.length) { const Z = JSON.parse(JSON.stringify(P0)), l = Z[Z.length - 1]; if (['choose', 'multi'].includes(l.k)) { then(l, L); L = Z; } else L = Z.concat(L); }
    casting(s, a.id, () => runActs(s, p, a.id, L, { e: expOf(s, a.id) })); CI = null; return null;
  }
