  // ---------- Gestes de base : un seul endroit par geste, avec ses événements ----------
  // Un effet appartient au joueur dont c'est le tour quand il est lancé (s.ap), même s'il se termine après un choix
  const noCtr = (s, id, W) => { for (const a of active(s)) if (a.d.k === 'noCtr') { const c = s.cards[id]; if (a.d.w === 'opp' && W.z === 'reserve' && W.p !== a.p) return true; if (a.d.w === 'mine' && W.z === 'exp' && W.p === a.p && id !== a.id && isChar(s, id) && okCond(s, a)) return true; if (a.d.w === 'has' && ['exp', 'lm', 'reserve'].includes(W.z) && (c.boost > 0 || (c.ctr && Object.values(c.ctr).some(v => v > 0)))) return true; } return false; };
  function addBoost(s, id, n, max) {
    const c = s.cards[id], W = c && where(s, id); if (!c || !W || !n || !['exp', 'reserve'].includes(W.z)) return 0;
    if (n > 0 && noCtr(s, id, W)) { log(s, '→ ' + cname(s, id, DBX) + ' ne peut pas gagner de compteur.'); return 0; }
    const b = c.boost; c.boost = Math.max(0, b + n); if (max != null && n > 0) c.boost = Math.max(b, Math.min(max, c.boost)); const d = c.boost - b;
    if (d > 0) ev(s, { k: 'boost', p: W.p, id, n: d, z: W.z }); return d;
  }
  function addCtr(s, id, name, n, max) {
    const c = s.cards[id], W = c && where(s, id); if (!c || !W || !n) return 0; if (n > 0 && noCtr(s, id, W)) return 0;
    c.ctr = c.ctr || {}; const b = c.ctr[name] || 0; let v = Math.max(0, b + n); if (max != null && n > 0) v = Math.max(b, Math.min(max + supMax(s, id, W), v)); c.ctr[name] = v;
    if (name === 'trial' && b < 3 && v >= 3) ev(s, { k: 'trial3', p: W.p, id }); return v - b;
  }
  // « Les capacités de Soutien peuvent donner plus de compteurs que leur maximum »
  const supMax = (s, id, W) => W.z !== 'reserve' ? 0 : active(s).reduce((a, x) => x.d.k === 'supMax' && x.p === W.p ? Math.max(a, x.d.n) : a, 0);
  const FN = { anchored: 'ancré', asleep: 'endormi', fleeting: 'fugace', boosted: 'boosté' };
  // Noms français des compteurs (dans l'état de la partie ils portent leur nom anglais)
  const CTN = { scrap: 'Ferraille', kelon: 'Kélon', heroism: 'Héroïsme', performance: 'Spectacle', trial: 'Épreuve', food: 'Nourriture', sap: 'Sève', morale: 'Moral', arcane: 'Arcane', quest: 'Quête', move: 'Déplacement', luck: 'Chance', mirage: 'Mirage' }, ctn = k => CTN[k] || k;
  function setFlag(s, id, f, v) {
    const c = s.cards[id], W = c && where(s, id); if (!c || !W) return false;
    if (v === false) { if (!c[f]) return false; c[f] = false; return true; }
    if (W.z !== 'exp') return false;
    const own = statics(playTxt(c, fiche(s, id))), rep = own.find(x => x.k === 'rep' && x.f === f);
    if (rep) { if (rep.to === 'boost') { addBoost(s, id, 1); log(s, '→ ' + cname(s, id, DBX) + ' gagne 1 boost au lieu de devenir ' + FN[f] + '.'); return false; } return setFlag(s, id, rep.to, true); }
    const had = c[f]; c[f] = true; if (!had || own.some(x => x.k === 'again' && x.f === f)) { ev(s, { k: 'flag', p: W.p, id, f }); return true; } return false;
  }
  function exhaust(s, id, p) { const c = s.cards[id], W = c && where(s, id); if (!c || !W || c.ex) return false; c.ex = true; if (W.z === 'reserve') ev(s, { k: 'exRes', p, id }); return true; }
  const gift = (s, q, w, x) => { if (s.ap != null && s.ap !== q) ev(s, Object.assign({ k: 'gift', p: 1 - q, w }, x || {})); };
  function drawN(s, p, n) { let k = 0; for (let i = 0; i < n; i++) if (draw(s, p)) { k++; gift(s, p, 'draw'); } if (k) ev(s, { k: 'draw', p, n: k }); return k; }
  function deckFill(s, P) { if (!P.deck.length && P.discard.length) { P.deck = P.discard.splice(0); shuffle(P.deck, Math.random); log(s, P.name + ' remélange sa défausse dans son deck.'); } }
  function resupply(s, p, ex, src) {
    const P = s.players[p]; deckFill(s, P); if (!P.deck.length) return null;
    if (src !== 'raw' && active(s).some(a => a.d.k === 'resup2' && a.p === p) && P.deck.length > 1) {
      const two = P.deck.splice(0, 2); P.limbo = (P.limbo || []).concat(two); log(s, '→ ' + P.name + ' révèle ' + two.map(x => cname(s, x, DBX)).join(' et ') + '.');
      s.choices.push({ p, kind: 'pick', ids: two, opt: false, act: { k: 'resupPick', ids: two, ex }, label: 'Ravitaillement : quelle carte va en Réserve ? (l’autre est défaussée)', src: null, ctx: {} }); return null;
    }
    const id = P.deck.shift(); P.reserve.push(id); if (ex) s.cards[id].ex = true;
    log(s, '→ ' + P.name + ' se ravitaille' + (ex ? ' (carte épuisée)' : '') + ' : ' + cname(s, id, DBX) + '.');
    ev(s, { k: 'resup', p, id }); ev(s, { k: 'resIn', p, id, from: 'deck' }); gift(s, p, 'resup', { ex: !!ex }); return id;
  }
  const newTok = (s, owner, t) => { const id = 't' + (s.nid++); s.cards[id] = { id, ref: '__token', owner, boost: 0, ex: false, fleeting: false, anchored: false, asleep: false, tok: t }; return id; };
  // Crée n jetons dans une expédition du joueur q (deux fois plus avec « créez-en deux à la place »)
  function putTok(s, q, e, tok, n, by) { if (!tok.type || tok.type === 'token') { const ty = { 'Ordis Recruit': 'soldier', Brassbug: 'robot', 'Mana Moth': 'illusion', Woollyback: 'animal', Booda: 'companion', Maw: 'companion' }[tok.n]; if (ty) tok = Object.assign({}, tok, { type: ty }); }
    s.ltq = q; const mul = active(s).filter(a => a.d.k === 'twoTok' && a.p === (by == null ? q : by)).length; n = n * Math.pow(2, mul); const ids = [];
    for (let i = 0; i < n; i++) { const id = newTok(s, q, { n: tok.n, p: tok.p.slice(), type: tok.type || '' }); ids.push(id); s.players[q].exp[e].push(id); ev(s, { k: 'tokc', p: by == null ? q : by, id, q, e, tok, i }); ev(s, { k: 'join', p: q, id, e }); gift(s, q, 'tok', { e, tok }); }
    log(s, '→ ' + (n > 1 ? n + ' jetons ' : 'jeton ') + tok.n + ' ' + tok.p.join('/') + (n > 1 ? ' créés' : ' créé') + ' chez ' + s.players[q].name + ' (' + (e === 'H' ? 'Héros' : 'Compagnon') + ').'); return ids;
  }
  function putLmTok(s, q, name, n, by) { const mul = active(s).filter(a => a.d.k === 'twoTok' && a.p === (by == null ? q : by)).length; n *= Math.pow(2, mul); for (let i = 0; i < n; i++) { const id = newTok(s, q, { n: name, p: null, lm: true }); s.players[q].lm.push(id); ev(s, { k: 'tokc', p: by == null ? q : by, id, q, lm: name, i }); ev(s, { k: 'permIn', p: q, id }); gift(s, q, 'tok', { lm: name }); } log(s, '→ ' + (n > 1 ? n + ' jetons ' : 'jeton ') + name + ' dans les repères de ' + s.players[q].name + '.'); }
  function sigTok(s, p) { const h = fiche(s, s.players[p].hero), r = 'SIG_' + (h.f || ''); if (!DBX[r]) return null; const n = active(s).some(a => a.d.k === 'twoTok' && a.p === p) ? 2 : 1; let id = null; for (let i = 0; i < n; i++) { id = mk(s, r, p); s.players[p].reserve.push(id); ev(s, { k: 'tokc', p, id, q: p, res: 1, i }); } log(s, '→ ' + DBX[r].n + ' rejoint la Réserve de ' + s.players[p].name + '.'); return id; }
  function defect(s, id) { const W = where(s, id); if (!W || W.z !== 'exp') return false; ev(s, { k: 'xout', p: W.p, id, tok: !!s.cards[id].tok }); s.players[W.p].exp[W.e].splice(W.i, 1); s.players[1 - W.p].exp[W.e].push(id); ev(s, { k: 'join', p: 1 - W.p, id, e: W.e }); log(s, '→ ' + cname(s, id, DBX) + ' change de camp et rejoint l’expédition de ' + s.players[1 - W.p].name + '.'); return true; }
  function switchExp(s, id) { const W = where(s, id); if (!W || W.z !== 'exp') return false; const X = s.players[W.p], ne = W.e === 'H' ? 'C' : 'H'; X.exp[W.e].splice(W.i, 1); X.exp[ne].push(id); if (!kwOf(s, id, 'gigantic')) ev(s, { k: 'join1', p: W.p, id, e: ne }); log(s, '→ ' + cname(s, id, DBX) + ' change d’expédition.'); return true; }
  function moveExp(s, p, e, d) {
    const P = s.players[p], np_ = P.pos[e] + (e === 'H' ? d : -d); if (np_ < 0 || np_ > LAST) return false; P.pos[e] = np_; const r = s.adv[np_];
    if (r && !r.up) { s.adv.forEach(x => { if (x.card === r.card) x.up = true; }); log(s, 'Une carte Tumulte est révélée.'); }
    log(s, '→ l’expédition ' + (e === 'H' ? 'Héros' : 'Compagnon') + ' de ' + P.name + (d > 0 ? ' avance.' : ' recule.')); if (d > 0) ev(s, { k: 'fwd', p, e, due: [], asc: false, fx: 1 }); return true;
  }
  function ascend(s, p, e, src) {
    const P = s.players[p]; P.asc = P.asc || {}; const L = ['H', 'C'].includes(e) ? [e] : [];
    for (const x of L) {
      if (P.asc[x]) { for (const a of active(s)) if (a.d.k === 'asc2' && a.p === p) { if (a.d.a === 'resupply') resupply(s, p); else { addBoost(s, a.id, 1); log(s, '→ ' + cname(s, a.id, DBX) + ' gagne 1 boost.'); } } continue; }
      P.asc[x] = true; log(s, '→ l’expédition ' + (x === 'H' ? 'Héros' : 'Compagnon') + ' de ' + P.name + ' s’élève.');
    }
  }
  function sacrifice(s, id) {
    const c = s.cards[id], W = c && where(s, id); if (!W) return false; const pl = info(s, id);
    ev(s, { k: 'sac', p: W.p, id, fl: !!c.fleeting, perm: isPerm(s, id), chr: isChar(s, id), sub: subtypesOf(s, id, DBX), tk: c.tok ? { n: c.tok.n } : null, li: pl });
    const res = !c.fleeting && !c.tok && statics(playTxt(c, fiche(s, id))).some(x => x.k === 'sacRes');
    log(s, '→ ' + cname(s, id, DBX) + ' est sacrifiée.'); moveTo(s, id, res ? 'reserve' : 'discard'); return true;
  }

  // ---------- Dés ----------
  // Tous les résultats possibles d'un lancer, une fois les modificateurs du joueur pris en compte : [{ r, ex }]
  function rollSet(s, p) {
    const L = active(s).filter(a => a.p === p && a.d.k === 'die'); const n = 1 + L.filter(a => a.d.more).length, plus = L.filter(a => a.d.add && !a.d.ex).length, tap = L.filter(a => a.d.ex && !s.cards[a.id].ex);
    const dice = []; for (let i = 0; i < n; i++) dice.push(1 + Math.floor(Math.random() * 6)); const out = [];
    for (const d of dice) for (let k = 0; k <= plus; k++) { out.push({ r: d + k, ex: [] }); if (tap.length) out.push({ r: d + k + 1, ex: [tap[0].id] }); }
    return { dice, out };
  }
  // Lance un dé, laisse choisir si ça change quelque chose, puis fait l'action `a` avec le résultat (ctx.roll)
  function roll(s, p, self, a, ctx, same) {
    const R = rollSet(s, p); log(s, '🎲 ' + s.players[p].name + ' lance ' + (R.dice.length > 1 ? R.dice.length + ' dés' : 'un dé') + ' : ' + R.dice.join(' et ') + '.');
    const seen = [], U = []; for (const o of R.out.sort((x, y) => y.r - x.r || x.ex.length - y.ex.length)) { const g = same(o.r) + (o.ex.length ? 'x' : ''); const g0 = same(o.r); if (seen.includes(g0)) continue; seen.push(g0); U.push(o); }
    if (U.length === 1) { rollDone(s, p, self, a, ctx, U[0]); return; }
    s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx, label: 'Quel résultat gardes-tu ?', opts: U.map(o => ({ label: 'Résultat ' + o.r + (o.ex.length ? ' (en épuisant ta Prouesse)' : ''), acts: [{ k: 'rolled', a, o }] })) });
  }
  function rollDone(s, p, self, a, ctx, o) {
    for (const id of o.ex) if (s.cards[id]) s.cards[id].ex = true; ctx.roll = o.r; s.lastRoll = o.r; ev(s, { k: 'dice', p, r: o.r, first: !((s.dd || {})[p]) }); (s.dd = s.dd || {})[p] = 1;
    let rev = a.rev || active(s).some(x => x.d.k === 'dieRev' && x.p === p);
    if (rev) { const P = s.players[p]; deckFill(s, P); const id = P.deck[0]; if (id) { log(s, '→ ' + P.name + ' révèle ' + cname(s, id, DBX) + '.'); ev(s, { k: 'rev', p, id, r: o.r, li: info(s, id) }); } }
    if (a.k === 'dice') { const x = a.outs.find(y => o.r >= y.lo && o.r <= (y.hi >= 6 ? 99 : y.hi)); if (x) runActs(s, p, self, x.acts, ctx); return; }
    if (a.then) runActs(s, p, self, a.then, ctx);
  }

  // Exécute une suite d'actions dans l'ordre : si l'une demande un choix, le reste attend ce choix
  let CI = null;   // capacité en cours : { r: carte, s: 'x' | 'e', i: numéro de la phrase } — l'interface montre la phrase
  function runActs(s, p, self, acts, ctx) {
    acts = Array.isArray(acts) ? acts : acts ? [acts] : [];
    for (let i = 0; i < acts.length; i++) {
      const n = s.choices.length; doAction(s, p, self, acts[i], DBX, ctx);
      if (s.choices.length > n && i < acts.length - 1) { s.choices.push({ p, kind: 'auto', acts: acts.slice(i + 1), src: self, ctx: Object.assign({}, ctx), ci: CI }); return; }
      if (s.winner !== null) return;
    }
  }
  // Les dernières cartes dont un effet vient de s'appliquer : l'écran les fait luire un instant
  function casting(s, id, f) {
    const n = s.choices.length, m = s.log[s.log.length - 1]; f();
    if (s.cards[id] && (s.choices.length > n || s.log.slice(m ? s.log.lastIndexOf(m) + 1 : 0).some(l => !/condition non remplie/.test(l.m)))) { const c = s.cast || { n: 0, l: [] }; s.cast = { n: c.n + 1, l: c.l.concat(id).slice(-8) }; }
  }
  const CTXK = ['target', 't0', 'li', 'e', 'roll', 'fl', 'b', 'fromHand', 'cnt', 'handCost', 'tok', 'just'];
  const ctxOf = c => { const o = {}; for (const k of CTXK) if (c && c[k] !== undefined) o[k] = c[k]; return o; };
  // Ancien vocabulaire des cibles → filtre commun
  function toFlt(a) {
    const K = { reserve: { z: ['reserve'] }, hand: { z: ['hand'], who: 'me' }, char: { z: ['exp'], ty: 'C' }, perm: { z: PLAY, ty: 'P' }, any: { z: PLAY }, ownchar: { z: ['exp'], myexp: true, ty: 'C' }, mychar: { z: ['exp'], who: 'me', ty: 'C' }, charres: { z: ['exp', 'reserve'], ty: 'C' }, myres: { z: ['reserve'], who: 'me' }, reschar: { z: ['reserve'], ty: 'C' }, oppany: { z: PLAY, who: 'opp' }, myperm: { z: PLAY, who: 'me', ty: 'P' }, augm: { z: ['exp', 'lm', 'reserve'], ctr: 1 }, anyres: { z: ['exp', 'lm', 'reserve'], ctr: 1 } };
    if (a.kind === 'flt') return a; let f = K[a.kind]; if (a.kind === 'readyable') f = { or: [{ z: PLAY, ty: 'P', ex: true }, { z: ['reserve'], ex: true }] }; if (a.kind === 'myctr') f = { z: ['exp', 'lm', 'reserve'], who: 'me', ctr: a.act.n || 1 }; if (!f) return a;
    f = Object.assign({}, f); if (a.max != null) f.max = a.max; if (a.min != null) f.min = a.min; if (a.bc) f.bc = true; if (a.maxStat != null) f.smax = a.maxStat; if (a.notSelf) f.other = true; if (a.status) f.st = ['fleeting', 'anchored', 'asleep']; if (a.fb) f.st = a.bo ? ['boosted'] : ['fleeting', 'boosted']; if (a.st1) f.st = [a.st1]; if (a.nonBoost) f.nst = ['boosted']; if (a.nonFleet) f.nst = ['fleeting'];
    if (a.otherExp) f.oexp = true; if (a.facing) f.fac = true; if (a.ascOnly) f.asc = true; if (a.tokOnly) { f.tok = true; f.nsub = ['companion']; } if (a.exOnly) f.ex = true; if (a.tf) f.ty = { CHARACTER: 'C', SPELL: 'S', PERMANENT: 'P' }[a.tf]; if (a.terr) f.terr = TER[a.terr] || a.terr; if (a.act && a.act.k === 'flag' && a.act.f === 'ex' && !a.act.ready) f.nex = true;
    return Object.assign({}, a, { kind: 'flt', f });
  }
  // Remplace les nombres variables d'un filtre par leur valeur du moment
  function fixF(s, p, self, f, ctx) {
    f = Object.assign({}, f); if (f.or) { f.or = f.or.map(x => fixF(s, p, self, x, ctx)); return f; }
    const val = q => q === 'HC' ? Math.max(-1, ...pool(s, p, ['exp']).filter(id => isChar(s, id)).map(id => s.cards[id].tok ? 0 : num(fiche(s, id).c))) : q === 'ROLL' ? rollOf(s, ctx) : q === 'LI' ? (ctx.li ? ctx.li.hc : 0) : countPer(s, p, self, q, DBX, ctx) || 0;
    if (f.maxPer) { f.max = val(f.maxPer) + (f.maxAdd || 0); delete f.maxPer; } if (f.rmaxPer) { f.rmax = val(f.rmaxPer); delete f.rmaxPer; } if (f.smaxPer) { f.smax = val(f.smaxPer); delete f.smaxPer; }
    if (f.vPer) { const v = statsOf(s, self, active(s)); f.vle = v ? v[0] : 0; f.other = true; delete f.vPer; }
    if (f.eLi) { f.elim = ctx.e; delete f.eLi; } return f;
  }
  // « une de ses capacités » : c'est le joueur qui dit laquelle
  function pick1(s, p, self, L, ctx) {
    s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx: ctx || {}, ci: CI, label: 'Quelle capacité activer ?', opts: L.map(o => ({ label: String((o.d[o.sec] ? clausesOf(o.d[o.sec])[o.i] : '') || clausesOf(o.d[o.sec + 'e'])[o.i] || '').replace(/[\[\]#]/g, ''), acts: o.acts })) });
  }
  function doMore(s, p, self, a, ctx) {
    const P = s.players[p], O = s.players[1 - p], c = s.cards[self], nm = () => cname(s, self, DBX); const T = a.org ? ctx.t0 : ctx.target, tn = () => cname(s, T, DBX);
    const run = (acts, x) => runActs(s, p, self, acts, x || ctx);
    switch (a.k) {
      case 'itB': { const n = a.max != null ? addBoost(s, T, a.n, a.max) : addBoost(s, T, a.n); if (n) log(s, '→ ' + tn() + (n > 0 ? ' gagne ' : ' perd ') + Math.abs(n) + ' boost(s).'); break; }
      case 'itF': if (setFlag(s, T, a.f, true)) log(s, '→ ' + tn() + ' devient ' + FN[a.f] + '.'); break;
      case 'itRoll': { const n = addBoost(s, T, rollOf(s, ctx) + (a.add || 0)); if (n) log(s, '→ ' + tn() + ' gagne ' + n + ' boost(s).'); break; }
      case 'selfRoll': { const n = addBoost(s, self, rollOf(s, ctx) + (a.add || 0)); if (n) log(s, '→ ' + nm() + ' gagne ' + n + ' boost(s).'); break; }
      case 'rollAdd': ctx.roll = rollOf(s, ctx) + a.n; s.rolled = ctx.roll; log(s, '→ le résultat passe à ' + ctx.roll + '.'); break;
      case 'rollSpend': { const h = ctrOf(s, self, a.name); if (!h) break; s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx, label: 'Résultat ' + ctx.roll + ' : dépenser des compteurs pour l’augmenter ?', opts: Array.from({ length: Math.min(h, 6) + 1 }, (x, i) => ({ label: i ? 'Dépenser ' + i + ' → ' + (ctx.roll + i) : 'Garder ' + ctx.roll, acts: i ? [{ k: 'spendCtr', n: i, name: a.name }, { k: 'rollAdd', n: i }] : [] })) }); break; }
      case 'itMana': if (s.cards[T] && where(s, T)) { log(s, '→ ' + tn() + ' va dans le mana de son propriétaire (épuisée).'); moveTo(s, T, 'mana'); } break;
      case 'ascendFace': { const e = expOf(s, self) || ctx.e; if (e) ascend(s, 1 - p, e, self); break; }
      case 'asOpp': runActs(s, 1 - p, self, a.acts, ctx); break;
      case 'moveMk': {
        const e = expOf(s, self) || ctx.e, to = e && P.pos[e], from = s.adv.map((r, i) => r.mk && i !== to ? i : -1).filter(i => i >= 0); if (!e || !from.length) { log(s, '→ aucun marqueur de terrain à déplacer.'); break; }
        s.choices.push({ p, kind: 'option', opt: false, left: 1, label: 'Déplacer un marqueur vers ma région ?', src: self, ctx: {}, ci: CI, opts: from.map(i => ({ label: 'Depuis la région ' + (i + 1), acts: [{ k: 'liftMarker', i }, { k: 'setMarker', i: to, t: s.adv[i].mk }] })).concat([{ label: 'Non', acts: [] }]) }); break;
      }
      case 'exOrbs': { let n = a.n; for (const o of P.mana) if (!o.ex && n > 0) { o.ex = true; n--; } if (a.n - n) log(s, '→ ' + P.name + ' épuise ' + (a.n - n) + ' Orbe' + (a.n - n > 1 ? 's' : '') + ' de Mana.'); break; }
      case 'mineBack': { const e = expOf(s, self) || ctx.e, b = e && P.pos[e]; if (e) { moveExp(s, p, e, -1); if (P.pos[e] !== b) run(a.then, Object.assign({}, ctx, { e })); } break; }
      case 'ifR': { const r = rollOf(s, ctx); if (r >= a.lo && r <= a.hi) run(a.t); break; }
      case 'perN': { const n = (countPer(s, p, self, a.per, DBX, ctx) || 0) + (a.add || 0); run(JSON.parse(JSON.stringify(a.acts).replace(/"N"/g, n))); break; }
      case 'boostLi': { const L = ctx.li; if (!L || !c) break; const h = Math.max(...(L.st || [0])); const n = addBoost(s, self, a.max != null ? Math.min(h, Math.max(0, a.max - c.boost)) : h); if (a.sub) c.sub = [...new Set((c.sub || []).concat(L.sub.filter(x => x !== 'token')))]; if (n) log(s, '→ ' + nm() + ' gagne ' + n + ' boost(s).'); break; }
      case 'itDefect': defect(s, T); break;
      case 'selfDefect': defect(s, self); break;
      case 'itEx': if (s.cards[T] && exhaust(s, T, p)) log(s, '→ ' + tn() + ' est épuisée.'); break;
      case 'itReady': if (s.cards[T]) { s.cards[T].ex = false; log(s, '→ ' + tn() + ' se redresse.'); } break;
      case 'itOut': if (s.cards[T] && where(s, T)) { if (a.sac) sacrifice(s, T); else { log(s, '→ ' + tn() + ' est défaussée.'); moveTo(s, T, 'discard'); } } break;
      case 'itRes': if (s.cards[T] && where(s, T)) { log(s, '→ ' + tn() + ' va en réserve.'); moveTo(s, T, 'reserve'); } break;
      case 'itHand': if (s.cards[T] && where(s, T)) { log(s, '→ ' + tn() + ' va dans la main de ' + s.players[s.cards[T].owner].name + '.'); moveTo(s, T, 'hand'); } break;
      case 'itJ': case 'eachJ': {
        const L = a.k === 'itJ' ? [T] : pool(s, p, PLAY).filter(id => id !== self && !s.cards[id].tok && (a.ty === 'C' ? isChar(s, id) : isPerm(s, id)));
        const out = []; for (const id of L) { const d = fiche(s, id); if (!s.cards[id]) continue; const A = a.tr === 'd' ? abil(d.ee || '').filter(x => x.k === 'sup') : abil(d.xe || '').filter(x => x.k === 'play' && x.tr.includes('{' + (a.tr || 'j') + '}')); for (const x of A) { const y = actsOf(x); if (y) out.push({ k: 'asId', id, acts: y, ci: { r: s.cards[id].ref, s: a.tr === 'd' ? 'e' : 'x', i: x.i } }); } }
        if (a.tr === 'd' && out.length) abUsed(s, 'd', p); if (a.one && out.length > 1) pick1(s, p, self, out.map(o => ({ d: fiche(s, o.id), i: o.ci.i, sec: o.ci.s, acts: [o] })), ctx); else run(out); break;
      }
      case 'pick1': pick1(s, p, self, a.L.map(o => ({ d: DBX[c.ref], i: o.ci.i, sec: 'x', acts: [o] })), ctx); break;
      case 'asId': { const o = CI; CI = a.ci || CI; if (s.cards[a.id]) log(s, a.ph ? a.ph + ' : effet de ' + cname(s, a.id, DBX) + '.' : '→ capacité de ' + cname(s, a.id, DBX) + '.'); casting(s, a.id, () => runActs(s, p, a.id, a.acts, { e: expOf(s, a.id) })); CI = o; break; }
      case 'asMine': { const L = ctx.li, d = L && DBX[(s.cards[L.id] || {}).ref]; if (!d) break; const A = abil(d.xe || '').filter(x => x.k === 'play' && x.tr.includes('{r}')).map(x => ({ x, y: actsOf(x) })).filter(o => o.y); if (!A.length) { log(s, '→ aucune capacité à activer.'); break; } if (A.length === 1 || a.all) { run([].concat(...A.map(x => x.y)), { e: ctx.e }); break; } pick1(s, p, self, A.map(o => ({ d, i: o.x.i, sec: 'x', acts: o.y })), ctx); break; }
      case 'selfD': { const d = fiche(s, self), A = abil(d.ee || '').find(x => x.k === 'sup'); if (!A) break; const y = actsOf(A); abUsed(s, 'd', p); if (y) run(y, { e: ctx.e }); else log(s, '⚠ ' + nm() + ' : capacité {D} à appliquer à la main.'); break; }
      case 'whoDraws': case 'whoResup': { const L = ctx.li; if (!L) break; const q = a.own ? L.own != null ? L.own : (s.cards[L.id] || {}).owner != null ? s.cards[L.id].owner : L.p : L.p; if (a.k === 'whoDraws') { const n = drawN(s, q, 1); if (n) log(s, '→ ' + s.players[q].name + ' pioche une carte.'); } else resupply(s, q, a.ex); break; }
      case 'itTake': { const W = where(s, T); if (!W || W.p === p || !['exp', 'lm'].includes(W.z)) break; const ct = s.cards[T], e = W.z === 'exp' ? (expOf(s, self) || W.e) : null; log(s, '→ ' + P.name + ' prend le contrôle de ' + tn() + '.'); if (W.z === 'exp') { s.players[W.p].exp[W.e].splice(W.i, 1); P.exp[e].push(T); ev(s, { k: 'join', p, id: T, e }); } else { s.players[W.p].lm.splice(W.i, 1); P.lm.push(T); } ct.ctl = p; break; }
      case 'tokIt': { const L = ctx.li || info(s, T); if (!L) break; const q = a.at === 'ownC' ? ((s.cards[L.id] || {}).owner != null ? s.cards[L.id].owner : L.p) : L.p; const e = a.at === 'ownC' ? 'C' : L.e || 'H'; const ids = putTok(s, q, e, a.tok, 1, p); ctx.target = ids[0]; ctx.li = null; break; }
      case 'lmIt': { const L = ctx.li || info(s, T); if (L && L.p != null) putLmTok(s, L.p, a.n, 1, p); break; }
      case 'otherFwd': { const e = ctx.e || (ctx.li && ctx.li.e), q = ctx.q != null ? ctx.q : p; if (e) moveExp(s, q, e === 'H' ? 'C' : 'H', 1); break; }
      case 'liExp': { const q = ctx.q, e = ctx.e; if (q != null && e) moveExp(s, q, e, a.d); break; }
      case 'multi': {
        const g = Object.assign({}, a.a, { k: 'choose' }); const f = fixF(s, p, self, g.f, ctx); f.not = (a.rep ? [] : (ctx.just || [])); if (a.bud) { if (a.bud.me) { const v = statsOf(s, self, active(s)) || [0, 0, 0]; a = Object.assign({}, a, { bud: { k: a.bud.k, n: v[TERR.indexOf(a.bud.k)] } }); } f.bud = { k: a.bud.k, n: a.bud.n }; }
        const left = a.left != null ? a.left : a.n, done = a.done || 0; const strict = !a.any && !a.rep; const nx = Object.assign({}, a, { left: left - 1, done: done + 1 });
        const ch = mkCh(s, p, self, Object.assign({}, g, { f }), ctx); ch.multi = nx; ch.opt = !!g.opt && !(strict && done > 0); ch.cnt = [done + 1, a.n > 9 ? null : a.n];
        if (left > 0 && hasTargets(s, ch, DBX) && !(strict && a.fin && !done && nbTargets(s, ch) < left)) s.choices.push(ch); else { if (!done) { log(s, '→ aucune cible possible, effet ignoré.'); if (a.els) run(a.els); } else if (a.fin && (!strict || done >= a.n)) run(a.fin); } break;
      }
      case 'all': {
        const go = (q, e) => { const f = fixF(s, p, self, a.f, ctx); let n = 0; for (const id of [...pool(s, 0, f.z), ...pool(s, 1, f.z)]) { const W = where(s, id); if (!W || fits(s, p, self, f, id, W) !== null) continue; if (q != null && W.p !== q) continue; if (e && !(W.e === e || kwOf(s, id, 'gigantic', null, W))) continue; n++; for (const x of a.acts) doMoreOr(s, p, self, x, { target: id, li: info(s, id), e: W.e }); } if (!n) log(s, '→ aucune carte concernée.'); };
        if (a.ask === 'player') s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx, label: 'Quel joueur ?', opts: [{ label: 'L’adversaire', acts: [{ k: 'allOf', a, q: 1 - p }] }, { label: 'Moi', acts: [{ k: 'allOf', a, q: p }] }] });
        else if (a.ask === 'exp') s.choices.push({ p, kind: 'anyexp', opt: false, src: self, ctx: ctxOf(ctx), act: { k: 'allIn', a }, label: 'Quelle expédition ?', ci: CI });
        else if (a.ask === 'li') { if (ctx.e) go(ctx.q != null ? ctx.q : null, ctx.e); } else if (a.q !== undefined) go(a.q, a.e); else go(null, null); break;
      }
      case 'allOf': doMore(s, p, self, Object.assign({}, a.a, { ask: null, q: a.q }), ctx); break;
      case 'eachChoose': for (const q of [p, 1 - p]) { const ch = mkCh(s, q, self, { k: 'choose', kind: 'flt', f: a.f, act: a.act, opt: !!a.opt }, ctx); if (q !== p) ch.fx = 1; if (hasTargets(s, ch, DBX)) s.choices.push(ch); } break;
      case 'wheelR': { let cnt = 0; for (const q of [p, 1 - p]) { const X = s.players[q]; const L = X.hand.concat(a.res ? X.reserve : []); cnt += L.length; L.forEach(id => moveTo(s, id, 'discard')); } for (const q of [p, 1 - p]) drawN(s, q, a.n); ctx.cnt = cnt; log(s, '→ chaque joueur défausse sa main' + (a.res ? ' et sa réserve' : '') + ' et pioche ' + a.n + ' cartes.'); break; }
      case 'downTo': for (const q of [p, 1 - p]) { const k = s.players[q][a.z].length - a.n; if (k > 0) doMore(s, q, self, { k: 'multi', n: k, a: { k: 'choose', kind: 'flt', f: { z: [a.z], who: 'me' }, act: { k: 'discard' } } }, {}); } break;
      case 'allPass': if (s.step === 'AFTERNOON') { for (const q of [p, 1 - p]) if (!s.passed[q]) { ev(s, { k: 'pass', p: q, first: q === p && !s.passed[1 - q] }); s.passed[q] = true; } log(s, '→ chaque joueur passe.'); } break;
      case 'oppSac': {
        const f = { z: a.perm ? PLAY : ['exp'], ty: a.perm ? 'CP' : 'C', who: 'me' };
        const go = q => { let L = pool(s, q, f.z).filter(id => fits(s, q, self, f, id) === null); if (a.face) { const li = ctx.li; L = L.filter(id => li && li.e && (expOf(s, id) === li.e || kwOf(s, id, 'gigantic'))); } if (a.top) { const m = Math.max(-1, ...L.map(id => baseCost(s, id))); L = L.filter(id => baseCost(s, id) === m); } if (!L.length) { log(s, '→ rien à sacrifier.'); return; } if (L.length === 1) { sacrifice(s, L[0]); return; } const ch = mkCh(s, q, self, { k: 'choose', kind: 'flt', f: Object.assign({}, f, { ids: L }), act: { k: 'discard', sac: true } }, ctx); if (q !== p) ch.fx = 1; s.choices.push(ch); };
        if (a.ask) s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx, label: 'Quel joueur sacrifie un personnage ?', opts: [{ label: 'L’adversaire', acts: [{ k: 'oppSac' }] }, { label: 'Moi', acts: [{ k: 'choose', kind: 'flt', f, act: { k: 'discard', sac: true } }] }] }); else go(1 - p); break;
      }
      case 'oppSacExp': { const q = 1 - p, X = s.players[q]; if (!X.exp.H.length && !X.exp.C.length) { log(s, '→ rien à sacrifier.'); break; } s.choices.push({ p: q, kind: 'option', opt: false, left: 1, src: self, ctx: {}, fx: 1, label: 'Quelle expédition sacrifier (tous ses personnages) ?', opts: [['H', 'Héros'], ['C', 'Compagnon']].map(([e, n]) => ({ label: n + ' (' + X.exp[e].filter(id => isChar(s, id)).length + ' personnage(s))', acts: [{ k: 'sacAll', e }] })) }); break; }
      case 'sacAll': P.exp[a.e].slice().forEach(id => { if (isChar(s, id)) sacrifice(s, id); }); break;
      case 'oppMayResup': s.choices.push({ p: 1 - p, kind: 'option', opt: false, left: 1, src: self, ctx: {}, fx: 1, label: a.full ? 'Te ravitailler ?' : 'Te ravitailler (carte épuisée) ?', opts: [{ label: 'Oui', acts: [{ k: 'resupply', ex: !a.full }].concat(a.n > 1 ? [{ k: 'meMayResup', n: a.n - 1 }] : []) }, { label: 'Non', acts: [] }] }); break;
      case 'meMayResup': s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx: {}, fx: 1, label: 'Te ravitailler encore une fois (carte épuisée) ?', opts: [{ label: 'Oui', acts: [{ k: 'resupply', ex: true }] }, { label: 'Non', acts: [] }] }); break;
      case 'oppHandRev': { const L = O.hand; if (!L.length) { log(s, '→ la main adverse est vide.'); break; } const id = L[Math.floor(Math.random() * L.length)]; log(s, '→ ' + O.name + ' révèle ' + cname(s, id, DBX) + '.'); L.splice(L.indexOf(id), 1); (O.limbo = O.limbo || []).push(id); if (evalCond(s, p, self, "i'm [in contact]", DBX, ctx)) s.choices.push({ p, kind: 'pick', ids: [id], opt: true, src: self, ctx: ctxOf(ctx), label: 'La jouer gratuitement (elle devient fugace) ? Sinon elle est défaussée.', act: { k: 'limPlay', noH: 1, fl: 1, rest: [id] }, els: [{ k: 'limRest', ids: [id] }] }); else limRest(s, [id]); break; }
      case 'expMove': if (a.any) s.choices.push({ p, kind: 'anyexp', opt: false, src: self, ctx: ctxOf(ctx), act: { k: 'moveBack', then: a.then }, label: 'Quelle expédition recule ?', ci: CI }); else s.choices.push({ p, kind: 'exp', opt: false, src: self, ctx: ctxOf(ctx), act: { k: 'expBackMine', then: a.then }, label: 'Laquelle de tes expéditions recule ?', ci: CI }); break;
      case 'expBackMine': if (moveExp(s, p, a.e, -1)) run(a.then || [], Object.assign({}, ctx, { e: a.e, q: p })); break;
      case 'chooseExp': { const ok = q => ['H', 'C'].filter(e => !a.ahead || dist(s.players[q], e) > dist(s.players[1 - q], e)); const L = [].concat(ok(p).map(e => p + e), ok(1 - p).map(e => (1 - p) + e)); if (!L.length) { log(s, '→ aucune expédition possible.'); break; } s.choices.push({ p, kind: 'anyexp', opt: false, only: L, src: self, ctx: ctxOf(ctx), act: { k: 'expThen', then: a.then || [] }, label: 'Quelle expédition ?', ci: CI }); break; }
      case 'tok': {
        if (a.own && ctx.li && ctx.li.own != null && ctx.li.own !== p) { doMore(s, ctx.li.own, self, Object.assign({}, a, { own: 0 }), ctx); break; }
        let n = a.n; if (a.per) { const k = countPer(s, p, self, a.per, DBX, ctx) || 0; n = Math.min(a.max || 99, k) * a.n; } if (n <= 0) { log(s, '→ aucun jeton à créer.'); break; }
        const my = expOf(s, self) || ctx.e, at = a.at; const put = (q, e, k) => { const ids = putTok(s, q, e, a.tok, k, p); if (a.then) run(a.then, Object.assign({}, ctx, { target: ids[0], e, li: null })); };
        const EX = [[p, 'H'], [p, 'C'], [1 - p, 'H'], [1 - p, 'C']], LB = { [p + 'H']: 'Mon Héros', [p + 'C']: 'Mon Compagnon', [(1 - p) + 'H']: 'Héros adverse', [(1 - p) + 'C']: 'Compagnon adverse' };
        const pickExp = (L, k, more) => s.choices.push({ p, kind: 'anyexp', opt: false, only: L.map(x => x[0] + x[1]), src: self, ctx: ctxOf(ctx), act: { k: 'tokAt4', tok: a.tok, n: k, more, L, then: a.then }, label: 'Jeton ' + a.tok.n + (k > 1 ? ' ×' + k : '') + ' : quelle expédition ?', ci: CI });
        if (at === 'choose') s.choices.push({ p, kind: 'exp', any: 1, opt: false, src: self, ctx: ctxOf(ctx), act: { k: 'tokIn', tok: a.tok, n, then: a.then }, label: n > 1 ? 'Dans quelle expédition créer ' + n + ' jetons ' + a.tok.n + ' ?' : 'Dans quelle expédition créer le jeton ' + a.tok.n + ' ?', ci: CI });
        else if (at === 'mine') put(p, my || 'H', n); else if (at === 'li') { const e = ctx.e || 'H'; put(ctx.q != null ? ctx.q : p, e, n); } else if (at === 'both') { put(p, 'H', n); put(p, 'C', n); } else if (at === 'other') put(p, (my || 'C') === 'H' ? 'C' : 'H', n); else if (at === 'H' || at === 'C') put(p, at, n); else if (at === 'face') put(1 - p, my || 'H', n);
        else if (at === 'oppC') put(1 - p, 'C', n); else if (at === 'oppH') put(1 - p, 'H', n); else if (at === 'all4') EX.forEach(([q, e]) => put(q, e, n)); else if (at === 'asc') ['H', 'C'].forEach(e => { if (P.asc && P.asc[e]) put(p, e, n); }); else if (at === 'late') ['H', 'C'].forEach(e => { if (behind(s, p, e) || tied(s, p, e)) put(p, e, n); });
        else if (at === 'opp') pickExp(EX.slice(2), n, 0); else if (at === 'elsewhere') pickExp(EX.filter(([q, e]) => !(q === p && e === my)), n, 0); else if (at === 'any4') pickExp(EX, 1, n - 1);
        else if (at === 'each1') { const list = Array.from({ length: n }, () => ({ k: 'tok', tok: a.tok, n: 1, at: 'choose' })); run(list); }
        break;
      }
      case 'tokAgain': { const t = ctx.tok; if (!t) break; if (t.lm) putLmTok(s, t.q, t.lm, 1, p); else if (t.tok) putTok(s, t.q, t.e, t.tok, 1, p); else if (t.res) sigTok(s, p); break; }
      case 'sig': { const id = sigTok(s, p); if (id) { ctx.target = id; ctx.li = null; if (a.then) run(a.then); } break; }
      case 'lmTok': putLmTok(s, a.opp ? 1 - p : p, a.n, a.q || 1, p); if (a.opp) ctx.q = 1 - p; break;
      case 'next': (P.nx = P.nx || []).push(Object.assign({}, a, { k: undefined, tn: s.tn || 0, e: a.my ? expOf(s, self) : null, by: self })); { const g = a.f || {}, o = Object.keys(g).filter(x => x !== 'ty' && x !== 'any' && g[x] != null).length, W = o ? 'prochaine carte visée' : g.ty === 'C' ? 'prochain personnage' : g.ty === 'S' ? 'prochain sort' : g.ty === 'P' ? 'prochain Permanent' : 'prochaine carte';
          log(s, a.less ? '→ ' + W + ' de ' + P.name + ' : coûte ' + a.less + ' de moins.' : a.free ? '→ ' + W + ' de ' + P.name + ' : gratuit' + (/carte/.test(W) ? 'e' : '') + '.' : '→ ' + P.name + ' prépare sa prochaine carte.'); } break;
      case 'nextAlso': { const L = P.nx || []; if (L.length) L[L.length - 1].noFleetHand = 1; break; }
      case 'nextAb': (P.nab = P.nab || []).push({ w: a.w, acts: a.acts, by: self, tn: s.tn || 0 }); log(s, '→ effet prêt pour la prochaine capacité activée ce tour.'); break;
      case 'dropOrb': { if (!P.mana.length) break; const i = P.mana.findIndex(m => m.ex), m = P.mana[i >= 0 ? i : P.mana.length - 1]; if (s.cards[m.id]) { moveTo(s, m.id, 'discard'); log(s, '→ ' + P.name + ' défausse un de ses mana (' + cname(s, m.id, DBX) + ').'); if (a.then) run(a.then); } break; }
      case 'mill': for (let i = 0; i < a.n; i++) { deckFill(s, P); const id = P.deck[0]; if (id) { log(s, '→ ' + P.name + ' défausse la première carte de son deck : ' + cname(s, id, DBX) + '.'); moveTo(s, id, 'discard'); } } break;
      case 'spendCtr': { const h = (c && c.ctr && c.ctr[a.name]) || 0; if (!c || h < a.n) { log(s, '→ pas assez de compteurs ' + ctn(a.name) + '.'); break; } if (a.ex) { if (c.ex) { log(s, '→ ' + nm() + ' est déjà épuisée.'); break; } c.ex = true; } c.ctr[a.name] = h - a.n; log(s, '→ ' + nm() + ' dépense ' + a.n + ' compteur(s) ' + ctn(a.name) + '.'); if (a.then) run(a.then); break; }
      case 'again': s.again = p; log(s, '→ ' + P.name + ' jouera un tour de plus.'); break;
      case 'swapBoost': { const f = { z: ['exp', 'reserve'], ty: 'C' }; if (a.st) f.st = a.st; const ch = mkCh(s, p, self, { k: 'choose', kind: 'flt', f, act: { k: 'swap1', f } }, ctx); if (hasTargets(s, ch, DBX)) s.choices.push(ch); break; }
      case 'keepOne': for (const q of [p, 1 - p]) { const X = s.players[q]; if (X.reserve.length > 1) s.choices.push(mkCh(s, p, self, { k: 'choose', kind: 'flt', f: { z: ['reserve'], who: q === p ? 'me' : 'opp' }, act: { k: 'keepOnly' }, label: q === p ? 'Quelle carte de ta Réserve garder ? (les autres sont défaussées)' : 'Quelle carte de la Réserve adverse garder ? (les autres sont défaussées)' }, ctx)); } break;
      case 'rmAllBoost': { let n = 0; for (const X of s.players) for (const id of [...X.exp.H, ...X.exp.C, ...X.reserve]) { n += s.cards[id].boost; s.cards[id].boost = 0; } ctx.cnt = n; log(s, '→ tous les boosts sont retirés (' + n + ').'); break; }
      case 'sw': { const n = ctx.cnt || 0; for (const o of a.outs) if (n >= o.lo && n <= o.hi) run(o.acts); break; }
      case 'cum': { const n = countPer(s, p, self, a.per, DBX, ctx) || 0; const L = []; for (const o of a.outs) if (n >= o.lo) L.push(...o.acts); run(L); break; }
      case 'dayTough': (s.dayFx = s.dayFx || []).push({ k: 'tough', p, n: a.n, min: a.min }); log(s, '→ ses personnages de coût ' + a.min + ' ou plus sont Coriaces ' + a.n + ' aujourd’hui.'); break;
      case 'itBan': { const L = ctx.li; if (L) (s.ban = s.ban || []).push({ p: 1 - p, n: L.n }); log(s, '→ ' + O.name + ' ne peut plus jouer ' + (L ? L.n : 'cette carte') + ' aujourd’hui.'); break; }
      case 'times': { const n = (countPer(s, p, self, a.per, DBX, ctx) || 0) + (a.add || 0); const L = []; for (let i = 0; i < n; i++) L.push(...a.acts); run(L); break; }
      case 'eachP': run(a.acts, Object.assign({}, ctx, { q: p })); runActs(s, p, self, [{ k: 'withQ', q: 1 - p, acts: a.acts }], ctx); break;
      case 'withQ': run(a.acts, Object.assign({}, ctx, { q: a.q })); break;
      case 'lowerV': { const v = statsOf(s, T, active(s)); if (!v) break; const ch = mkCh(s, p, self, { k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', vle: v[0], not: [T] }, act: { k: 'toReserve' } }, ctx); if (hasTargets(s, ch, DBX)) s.choices.push(ch); else log(s, '→ aucune cible possible, effet ignoré.'); break; }
      case 'roll': s.rolled = null; roll(s, p, self, a, ctx, r => 'r' + r); break;
      case 'dice': s.rolled = null; roll(s, p, self, a, ctx, r => { const i = a.outs.findIndex(y => r >= y.lo && r <= (y.hi >= 6 ? 99 : y.hi)); return 'o' + i; }); break;
      case 'diceX': s.rolled = null; roll(s, p, self, { k: 'roll', then: [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'noop', then: [{ k: 'itRoll', add: 0 }] } }] }, ctx, r => 'r' + r); break;
      case 'rolled': rollDone(s, p, self, a.a, ctx, a.o); break;
      case 'revTop': { deckFill(s, P); const id = P.deck[0]; if (!id) break; log(s, '→ ' + P.name + ' révèle ' + cname(s, id, DBX) + '.'); if (a.then) run(a.then, Object.assign({}, ctx, { target: id, li: info(s, id) })); break; }
      case 'revPick': {
        const q = a.who === 'opp' ? 1 - p : a.who === 'that' ? (ctx.q != null ? ctx.q : p) : p, X = s.players[q]; const ids = []; for (let i = 0; i < a.n; i++) { deckFill(s, X); const id = X.deck.shift(); if (id) ids.push(id); } if (!ids.length) break;
        X.limbo = (X.limbo || []).concat(ids); if (!a.hidden) log(s, '→ ' + X.name + ' révèle ' + ids.map(id => cname(s, id, DBX)).join(', ') + '.');
        run([{ k: 'limPick', ids, left: a.pick, a }]); break;
      }
      case 'limPick': {
        const L = a.ids.filter(id => where(s, id) && where(s, id).z === 'limbo'); const ok = id => { const d = fiche(s, id), f = a.a.f; if (f.ty === 'C' && d.t !== 'CHARACTER') return false; if (f.max != null && num(d.c) > f.max) return false; if (f.sub && !f.sub.some(x => subtypesOf(s, id, DBX).includes(x))) return false; if (a.a.bud != null && num(d.c) > (a.bud != null ? a.bud : a.a.bud)) return false; return a.a.toHand ? true : ['CHARACTER', 'EXPEDITION_PERMANENT', 'SPELL', 'LANDMARK_PERMANENT', 'PERMANENT'].includes(d.t); };
        const can = L.filter(ok); if (!can.length || a.left <= 0) { limRest(s, L); break; }
        s.choices.push({ p, kind: 'pick', ids: L, can, opt: !a.a.toHand, src: self, ctx: ctxOf(ctx), ci: CI, label: a.a.toHand ? 'Quelle carte prendre en main ? (les autres sont défaussées)' : a.a.bud != null ? 'Jouer gratuitement une carte (coût total restant : ' + (a.bud != null ? a.bud : a.a.bud) + ')' : 'Choisis un personnage à jouer gratuitement' + (a.left > 1 ? ' (encore ' + a.left + ')' : ''), act: a.a.toHand ? { k: 'limHand', rest: L } : { k: 'limPlay', noH: !a.a.hand, fl: a.a.fl, again: a }, els: [{ k: 'limRest', ids: L }] }); break;
      }
      case 'limRest': limRest(s, a.ids); break;
      case 'playNow': {
        const go = q => { const f = fixF(s, q, self, a.f, ctx); f.play = { free: a.free, less: a.less, min: a.min, at: a.at, hc: a.hc }; const ch = mkCh(s, q, self, { k: 'choose', kind: 'flt', f, opt: !!a.opt, act: { k: 'playIt', free: a.free, less: a.less, min: a.min, at: a.at, hc: a.hc, then: a.then, again: a.n > 1 ? Object.assign({}, a, { n: a.n - 1 }) : null } }, ctx); if (q !== p) ch.fx = 1; if (a.els && q === p) ch.els = a.els; if (hasTargets(s, ch, DBX)) s.choices.push(ch); else { log(s, '→ aucune carte jouable, effet ignoré.'); if (a.els && q === p) run(a.els); } };
        if (a.who === 'opp') go(1 - p); else if (a.who === 'each') { go(p); go(1 - p); } else go(p); break;
      }
      case 'playMe': { const W = c && where(s, self); if (!W || !['hand', 'reserve'].includes(W.z)) break; doMore(s, p, self, { k: 'playGo', id: self, o: { free: 1 } }, ctx); break; }
      case 'giftMe': { const t = ctx.tok; if (!t) break; if (t.gift === 'draw') { drawN(s, p, 1); log(s, '→ ' + P.name + ' reçoit aussi le Don : une carte piochée.'); } else if (t.gift === 'resup') resupply(s, p, t.ex); else if (t.lm) putLmTok(s, p, t.lm, 1, p); else if (t.tok) putTok(s, p, t.e || 'H', t.tok, 1, p); break; }
      case 'playId': { const id = T; if (!id || !where(s, id)) break; const o = { free: a.free, less: a.less, noH: a.noH, fl: a.fl }; if (playable(s, p, id, o)) { log(s, '→ ' + cname(s, id, DBX) + ' ne peut pas être jouée.'); break; } if (a.opt) s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx: ctxOf(ctx), label: 'Jouer ' + cname(s, id, DBX) + ' tout de suite (' + costFor(s, p, id, 'H', '', o).n + ' mana) ?', opts: [{ label: 'Oui', acts: [{ k: 'playGo', id, o }] }, { label: 'Non', acts: [] }] }); else doMore(s, p, self, { k: 'playGo', id, o }, ctx); break; }
      case 'playGo': { const W = where(s, a.id); if (!W) break; const t = typeOf(s, a.id, DBX); if ((t === 'CHARACTER' || t === 'EXPEDITION_PERMANENT') && !a.o.at && !a.e) { s.choices.push({ p, kind: 'exp', opt: false, src: self, ctx: ctxOf(ctx), act: { k: 'playGo', id: a.id, o: a.o, then: a.then }, label: cname(s, a.id, DBX) + ' : dans quelle expédition ?', ci: CI }); break; } const e = a.o.at || a.e; const cs = a.o.free ? 0 : costFor(s, p, a.id, e, '', a.o).n; if (!a.o.free && readyMana(P) < cs) { log(s, '→ pas assez de mana.'); break; } const fromHand = W.z === 'hand'; payMana(P, cs); playCard(s, p, a.id, e, { cost: cs, free: !!a.o.free, noH: a.o.noH, fl: a.o.fl, extra: 1, after: a.then ? { p, self, acts: a.then, ctx: Object.assign(ctxOf(ctx), { target: a.id, fromHand }) } : null }); break; }
      case 'unlimbo': break;
      default: return false;
    }
    return true;
  }
  const doMoreOr = (s, p, self, a, ctx) => doAction(s, p, self, a, DBX, ctx);
  function limRest(s, ids) { const L = ids.filter(id => { const W = where(s, id); return W && W.z === 'limbo'; }); for (const id of L) moveTo(s, id, 'discard'); if (L.length) log(s, '→ défaussée' + (L.length > 1 ? 's' : '') + ' : ' + L.map(id => cname(s, id, DBX)).join(', ') + '.'); }
  // Prépare un choix de cible
  const NOZ = ['exp', 'anyexp', 'yesno']; // choix qui ne visent pas une carte
  function mkCh(s, p, self, a, ctx) { const g = toFlt(a); const ch = { p, kind: 'flt', f: fixF(s, p, self, g.f, ctx || {}), opt: !!g.opt, act: g.act, src: self, ctx: ctxOf(ctx), ci: CI }; if (g.els) ch.els = g.els; if (g.sab) ch.sab = 1; if (g.label) ch.label = g.label; if (g.grp) ch.grp = g.grp; return ch; }
  function abUsed(s, w, p) {
    s.tc = s.tc || {}; s.tc[w] = (s.tc[w] || 0) + 1; ev(s, { k: 'ab', w, p, n: s.tc[w] }); const P = s.players[p];
    if (P.nab && P.nab.length) { const L = P.nab.filter(x => x.w === w); P.nab = P.nab.filter(x => x.w !== w); for (const x of L) runActs(s, p, x.by, x.acts, {}); }
  }
