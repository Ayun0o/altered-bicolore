// Moteur de règles Altered (sans DOM). Toutes les fonctions prennent l'état et le modifient.
// L'hôte est l'autorité : il applique les actions des deux joueurs et diffuse l'état.
(function (root) {
  'use strict';
  const TERR = ['F', 'M', 'W'];
  const LAST = 7; // 8 régions : 0 = région Héros, 7 = région Compagnon

  function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const num = v => parseInt(String(v ?? '').replace(/#/g, ''), 10) || 0;

  // ---------- Textes déjà lus ----------
  // Une phrase de carte n'est analysée qu'une fois : l'ordinateur simule des milliers de coups.
  const memo = f => { const M = new Map(); return k => { let v = M.get(k); if (v === undefined) { v = f(k); M.set(k, v === undefined ? null : v); } return v === undefined ? null : v; }; };
  let DBX = {};                                  // base de cartes de l'appel en cours
  const use = db => { if (db) { DBX = db; if (!db.SIG_AX) prep(db); } return DBX; };
  const NOF = { xe: '', ee: '' };
  // Jetons qui ont une capacité
  const TOKF = {
    Aerolith: { t: 'LANDMARK_PERMANENT', n: 'Aérolithe', en: 'Aerolith', xe: "When I'm sacrificed — [Resupply].  {T}, {1} : Sacrifice me.", x: 'Lorsque je suis sacrifié — [Ravitaillez].  {T}, {1} : Sacrifiez-moi.' },
    Manaseed: { t: 'LANDMARK_PERMANENT', n: 'Graine de Mana', en: 'Manaseed', xe: '{T}, Sacrifice me: Ready a Mana Orb.', x: '{T}, Sacrifiez-moi : Redressez un Orbe de Mana.' },
    Maw: { t: 'CHARACTER', n: 'Maw', en: 'Maw', xe: 'When you sacrifice a Character — I gain 2 boosts.', x: 'Lorsque vous sacrifiez un Personnage — Je gagne 2 boosts.' }
  };
  // Jetons Signature des héros du set 7 : ils arrivent en Réserve avec un Coût de Réserve
  const SIGS = {
    AX: { n: 'Oddball', p: [2, 2, 2], rc: 2, ste: ['Robot', 'Companion'], xe: 'I cost {2} less if you played a Construction this Day.', x: 'Je coûte {2} de moins si vous avez joué une Construction ce Jour.' },
    BR: { n: 'Blazing Booda', p: [3, 3, 3], rc: 2, ste: ['Companion'], xe: '', x: '' },
    LY: { n: 'Shift', p: [1, 1, 1], rc: 1, ste: ['Companion'], xe: '{R} Roll a die. On a 4+, I gain 1 boost.', x: '{R} Lancez un dé. Sur 4+, je gagne 1 boost.' },
    MU: { n: 'Toot', p: [1, 1, 1], rc: 1, ste: ['Plant', 'Companion'], xe: '{R} I gain [[Anchored]].', x: '{R} Je gagne [[Ancré]].' },
    OR: { n: 'Echo', p: [1, 1, 1], rc: 1, ste: ['Soldier', 'Companion'], xe: '{R} If you control two or more other Soldiers, I gain 1 boost.', x: '{R} Si vous contrôlez au moins deux autres Soldats, je gagne 1 boost.' },
    YZ: { n: 'Molted Maw', p: [0, 0, 0], rc: 1, ste: ['Companion'], xe: 'When you sacrifice a Character — I gain 1 boost.', x: 'Lorsque vous sacrifiez un Personnage — Je gagne 1 boost.' }
  };
  // Ajoute les fiches des jetons Signature à la base, sans qu'elles apparaissent dans les listes de cartes
  function prep(db) {
    for (const f of Object.keys(SIGS)) { const g = SIGS[f]; Object.defineProperty(db, 'SIG_' + f, { enumerable: false, configurable: true, value: { r: 'SIG_' + f, sig: 1, n: g.n, en: g.n, f, t: 'CHARACTER', y: 'T', c: 0, rc: g.rc, p: g.p.map(String), st: g.ste, ste: g.ste, xe: g.xe, x: g.x, ee: '', e: '' } }); }
    return db;
  }
  function fiche(s, id) { const c = s.cards[id]; return !c ? NOF : c.tok ? (TOKF[c.tok.n] || NOF) : (DBX[c.ref] || NOF); }

  // Mots-clés imprimés (lus dans le texte anglais) : seules les phrases faites uniquement de mots-clés comptent
  const kwText = memo(t => {
    const [a, b] = t.split('\u0001'), low = (a + ' ' + (b || '')).toLowerCase();
    const o = { fleeting: false, cooldown: false, defender: false, eternal: false, gigantic: false, seasoned: false, tough: 0, toughPer: null, scout: null, temple: null, noon: /at noon/.test(low), dusk: /at dusk/.test(low), night: /at night/.test(low) };
    for (const cl of a.replace(/\u00a0/g, ' ').replace(/#/g, '').replace(/\[\](?!\])/g, '').replace(/\s*\([^)]*\)/g, '').split(/\s{2,}/)) {
      const l = cl.trim().replace(/\.$/, '').toLowerCase(); let m;
      if ((m = l.match(/^\[tough x\], where x is the number of (.+)$/))) { o.toughPer = m[1]; continue; }
      if ((m = l.match(/^\[*(scout|temple)\]* ?\{(\d+)\}$/))) { o[m[1]] = +m[2]; continue; }
      if (!/^(?:i am |i'm )?\[*[a-z]+(?: \d+)?\]*(?:, \[*[a-z]+(?: \d+)?\]*)*$/.test(l)) continue;
      for (const w of l.replace(/^(?:i am |i'm )/, '').split(/, /)) { const k = w.match(/^\[*([a-z]+)(?: (\d+))?\]*$/); if (!k) continue; if (k[1] === 'tough') o.tough = +(k[2] || 1); else if (k[1] in o && !['noon', 'dusk', 'night', 'scout', 'temple'].includes(k[1])) o[k[1]] = true; }
    }
    return o;
  });
  const KWC = new WeakMap(); const NOKW = kwText('');
  function kw(card) { if (!card) return NOKW; let k = KWC.get(card); if (!k) { k = kwText(uqn(card.xe || '') + '\u0001' + uqn(card.ee || '')); KWC.set(card, k); } return k; }
  function newGame(opts) {
    const rnd = opts.rnd || Math.random;
    const tum = shuffle([[['F'], ['M', 'W']], [['M'], ['F', 'W']], [['W'], ['F', 'M']]], rnd).map(p => rnd() < 0.5 ? p : p.slice().reverse());
    const adv = [{ terr: TERR.slice(), up: true, kind: 'H' }];
    tum.forEach((p, i) => { adv.push({ terr: p[0].slice(), up: false, kind: 'T', card: i }); adv.push({ terr: p[1].slice(), up: false, kind: 'T', card: i }); });
    adv.push({ terr: TERR.slice(), up: true, kind: 'C' });
    const s = { v: 1, day: 1, phase: 'SETUP', step: 'SETUP_MANA', first: rnd() < 0.5 ? 0 : 1, turn: null, passed: [false, false],
      ready: [false, false], adv, cards: {}, nid: 1, players: [], log: [], winner: null, tie: false, pending: null, choices: [], noonDay: 0 };
    s.turn = s.first;
    return s;
  }

  function addPlayer(s, idx, name, deck, db, rnd) {
    use(db);
    rnd = rnd || Math.random;
    const P = { name: name || ('Joueur ' + (idx + 1)), hero: null, deck: [], hand: [], reserve: [], lm: [], discard: [], mana: [], exp: { H: [], C: [] }, pos: { H: 0, C: LAST }, rl: 2, ll: 2 };
    const h = db[deck.hero];
    if (h) { P.hero = mk(s, deck.hero, idx); P.rl = h.rl ?? 2; P.ll = h.ll ?? 2; const bm = (h.xe || '').match(/I begin the game with (\d+) (\w+) counters/i); if (bm) s.cards[P.hero].ctr = { [bm[2].toLowerCase()]: +bm[1] }; if (/up to three cards in your Landmarks/i.test(h.xe || '')) P.ll = 3; if (/begin the game with one \{V\}, one \{M\} and one \{O\} Terrain Marker/i.test(h.xe || '')) P.markers = ['F', 'M', 'W']; }
    for (const [ref, n] of Object.entries(deck.cards || {})) for (let i = 0; i < n; i++) if (db[ref]) P.deck.push(mk(s, ref, idx));
    shuffle(P.deck, rnd);
    s.players[idx] = P;
    for (let i = 0; i < 6; i++) draw(s, idx);
    log(s, P.name + ' rejoint la partie (' + P.deck.length + ' cartes en deck).');
  }

  function mk(s, ref, owner) { const id = 'c' + (s.nid++); s.cards[id] = { id, ref, owner, boost: 0, ex: false, fleeting: false, anchored: false, asleep: false }; return id; }
  let NAMED = [];   // noms de cartes lus depuis la dernière ligne
  function log(s, m, o) { const x = { d: s.day, m }, r = []; for (const [n, k] of NAMED) if (!r.includes(k) && m.includes(n)) r.push(k); NAMED = []; if (r.length) x.r = r; if (o) x.o = o; s.log.push(x); if (s.log.length > 300) s.log.splice(0, s.log.length - 300); }
  // Étapes intermédiaires (carte posée, Crépuscule, Nuit, Matin) : l'interface peut les montrer une par une ; sans effet sur les règles
  const step = (s, l, x) => { const f = root.AlteredEngine && root.AlteredEngine.onStep; if (f) f(s, l, x); };

  function draw(s, p) {
    const P = s.players[p];
    if (!P.deck.length && P.discard.length) { P.deck = P.discard.splice(0); shuffle(P.deck, Math.random); log(s, P.name + ' remélange sa défausse dans son deck.'); }
    const id = P.deck.shift(); if (id) P.hand.push(id); return id;
  }

  // Trouve la zone qui contient une carte
  function where(s, id) {
    for (let p = 0; p < s.players.length; p++) {
      const P = s.players[p]; if (!P) continue;
      for (const z of ['exp', 'reserve', 'hand', 'lm', 'deck', 'discard', 'limbo']) { if (z === 'exp') { for (const e of ['H', 'C']) { const i = P.exp[e].indexOf(id); if (i >= 0) return { p, z: 'exp', e, i }; } continue; } if (!P[z]) continue; const i = P[z].indexOf(id); if (i >= 0) return { p, z, i }; }
      const mi = P.mana.findIndex(m => m.id === id); if (mi >= 0) return { p, z: 'mana', i: mi };
      if (P.hero === id) return { p, z: 'hero' };
    }
    return null;
  }
  function detach(s, id) {
    const w = where(s, id); if (!w || w.z === 'hero') return w;
    const P = s.players[w.p];
    if (w.z === 'exp') P.exp[w.e].splice(w.i, 1); else if (w.z === 'mana') P.mana.splice(w.i, 1); else P[w.z].splice(w.i, 1);
    return w;
  }
  // Déplace une carte vers une zone de son propriétaire, avec les remplacements écrits sur les cartes.
  // o : { to: joueur qui la contrôle, raw: déplacement à la main, play: 1 si c'est un sort qu'on joue, ready: orbe de mana redressé }
  // Une carte mise en mana par un effet arrive épuisée, sauf si le texte dit « redressé »
  function moveTo(s, id, z, e, top, o) {
    o = o || {}; const c = s.cards[id], W = c && where(s, id); if (!c || !W || W.z === 'hero') return; let bst = 0; const li = W.z === 'exp' || W.z === 'lm' ? info(s, id) : null;
    if (W.z === 'exp' && z !== 'exp' && !o.raw) {
      if (z === 'reserve' && c.fleeting) z = 'discard';
      const own = statics(playTxt(c, fiche(s, id)));
      if (own.some(x => x.k === 'toMana') && c.boost > 0 && z !== 'mana') { z = 'mana'; log(s, '→ ' + cname(s, id, DBX) + ' va dans la zone de Mana de son propriétaire (épuisé).'); }
      if (z === 'reserve' && own.some(x => x.k === 'resDefect')) { setFlag(s, id, 'fleeting', true); defect(s, id); return; }
      if (s.step === 'AFTERNOON' && !o.nosave) for (const a of active(s)) if (a.d.k === 'save' && a.p === W.p && (a.d.my ? a.e === W.e : true) && isChar(s, id) && (a.d.st === 'boosted' ? c.boost > 0 : c[a.d.st])) {
        if (!a.d.sac) { if (a.d.st === 'boosted') c.boost = 0; else c[a.d.st] = false; log(s, '→ ' + cname(s, id, DBX) + ' reste en jeu et perd ' + (a.d.st === 'boosted' ? 'ses boosts' : FN[a.d.st]) + ' (' + cname(s, a.id, DBX) + ').'); return; }
        s.choices.push({ p: W.p, kind: 'option', opt: false, left: 1, src: a.id, ctx: {}, fx: 1, ifHere: a.id, label: 'Sacrifier ' + cname(s, a.id, DBX) + ' pour garder ' + cname(s, id, DBX) + ' en jeu ?', opts: [{ label: 'Oui', acts: [{ k: 'sacId', id: a.id }].concat(a.d.keep ? [] : [{ k: 'unflagId', id, f: a.d.st }]) }, { label: 'Non', acts: [{ k: 'moveId', id, z, top: !!top }] }] }); return;
      }
      if (z === 'reserve' && kwOf(s, id, 'seasoned', null, W)) bst = c.boost;
    }
    const asc = W.e && !!((s.players[W.p].asc || {})[W.e]);
    detach(s, id); const P = s.players[o.to != null ? o.to : c.owner];
    if (W.z === 'exp' && z !== 'exp') ev(s, { k: 'leave', p: W.p, id, e: W.e, to: z, fl: !!c.fleeting, b: li.b, chr: li.t === 'CHARACTER', asc, li });
    if (W.z === 'lm' && z !== 'lm') ev(s, { k: 'lmOut', p: W.p, id, li });
    if (W.z === 'reserve' && z !== 'reserve') ev(s, { k: 'resOut', p: W.p, id });
    if (W.z === 'hand' && z === 'reserve' && !o.play) ev(s, { k: 'handRes', p: c.owner, id });
    if (z === 'reserve' && W.z !== 'reserve' && !o.play && !c.tok) ev(s, { k: 'resIn', p: c.owner, id, from: W.z });
    if (z === 'discard' && !c.tok && !fiche(s, id).sig) ev(s, { k: 'disc', p: c.owner, id, from: W.z, play: o.play ? 1 : 0, li });
    const gone = c.tok ? !(z === 'exp' || z === 'lm') : fiche(s, id).sig ? !['exp', 'reserve'].includes(z) || (W.z === 'exp' && z === 'reserve') : false;
    if (gone) { delete s.cards[id]; return; }
    if (W.z === 'exp' && z !== 'exp') { c.boost = bst; c.anchored = false; c.asleep = false; c.fleeting = false; }
    if (['discard', 'hand', 'deck', 'mana'].includes(z)) { c.boost = 0; c.fleeting = false; c.anchored = false; c.asleep = false; }
    if (W.z !== z) { if (!(W.z === 'hand' && z === 'reserve') && !(W.z === 'reserve' && (z === 'exp' || z === 'lm'))) delete c.ctr; if (W.z === 'exp' || W.z === 'lm') { delete c.ctr; delete c.sub; delete c.temple; delete c.completed; delete c.ctl; } if (!(z === 'reserve' && W.z === 'deck')) c.ex = false; }
    if (z === 'exp') P.exp[e === 'C' ? 'C' : 'H'].push(id); else if (z === 'mana') P.mana.push({ id, ex: !(o.ready || o.raw) }); else if (z === 'deck') { if (top) P.deck.unshift(id); else P.deck.push(id); } else (P[z] = P[z] || []).push(id);
  }
  function readyMana(P) { return P.mana.filter(m => !m.ex).length; }
  function payMana(P, n) { let k = 0; for (const m of P.mana) { if (k >= n) break; if (!m.ex) { m.ex = true; k++; } } return k; }

  function distance(P) { return P.pos.H + (LAST - P.pos.C); }

  // ---------- Conditions (« si… », « sauf si… », « par… ») ----------
  const NW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  const nw = x => NW[x] ?? (+x || 0);
  const SING = w => w.replace(/ies$/, 'y').replace(/s$/, '');
  const subOf = new WeakMap();
  function subtypesOf(s, id, db) {
    const c = s.cards[id]; if (!c) return []; if (c.tok) return String(c.tok.type || '').toLowerCase().split(/\s+/).filter(Boolean).concat('token');
    const d = db[c.ref]; if (!d) return []; let L = subOf.get(d); if (!L) { L = (d.ste || []).map(x => x.replace(/#/g, '').toLowerCase()); if (d.sig) L.push('token'); subOf.set(d, L); }
    return c.sub || c.temple ? L.concat(c.sub || [], c.temple ? ['construction'] : []) : L;
  }
  function typeOf(s, id, db) { const c = s.cards[id]; if (!c) return ''; if (c.tok) return c.tok.lm ? 'LANDMARK_PERMANENT' : 'CHARACTER'; if (c.temple) return 'LANDMARK_PERMANENT'; return (db[c.ref] || {}).t || ''; }
  function controlled(s, p, noun, db, self) {
    const P = s.players[p]; const ids = [...P.exp.H, ...P.exp.C, ...P.lm];
    const n = SING(noun.toLowerCase().trim());
    return ids.filter(id => {
      if (n === 'landmark') return P.lm.includes(id);
      if (n === 'character') return /CHARACTER/.test(typeOf(s, id, db));
      if (n === 'permanent') return /PERMANENT/.test(typeOf(s, id, db));
      if (n === 'token') return !!s.cards[id].tok;
      if (n === 'completed feat' || n === '[[completed]] feat') return subtypesOf(s, id, db).includes('feat') && !!s.cards[id].completed;
      if (n === 'boosted character') return /CHARACTER/.test(typeOf(s, id, db)) && s.cards[id].boost > 0;
      if (n === 'fleeting character') return /CHARACTER/.test(typeOf(s, id, db)) && s.cards[id].fleeting;
      return subtypesOf(s, id, db).includes(n);
    }).filter(id => id !== self || !/^another /.test(noun));
  }
  // Nom compris par « vous contrôlez… » : un type, un sous-type, un jeton
  const NOUN = x => { const n = SING(x.trim()); return ['landmark', 'character', 'permanent', 'token', 'completed feat', '[[completed]] feat', 'boosted character', 'fleeting character'].includes(n) || SUBS.includes(n); };
  const TER = { '{v}': 'F', '{m}': 'M', '{o}': 'W' };
  function regionOf(s, p, e) { return s.adv[s.players[p].pos[e]]; }
  function expOf(s, id) { const w = where(s, id); return w && w.z === 'exp' ? w.e : null; }
  const RES = (s, P) => s.res ? P.reserve.filter(id => id !== s.res) : P.reserve, DIS = (s, P) => s.res ? P.discard.filter(id => id !== s.res) : P.discard;
  function evalCond(s, p, self, c, db, ctx) {
    c = c.trim(); let m; if (/ or if /.test(c)) return evalMore(s, p, self, c, ctx || {});
    const P = s.players[p], O = s.players[1 - p];
    const e = expOf(s, self) || ctx.e;
    // « vous contrôlez… » : compté avec la même lecture des noms que les cibles
    if ((m = c.match(/^you control (?:(another)|(an?|one|two|three|four|five|six|\d+)(?: or more)?) (other )?(.+)$/)) && !/ and /.test(c)) { const n = countNp(s, p, self, (m[1] || m[3] ? 'other ' : '') + m[4] + ' you control', ['exp', 'lm']); if (n !== null) return n >= (m[1] ? 1 : nw(m[2])); }
    if ((m = c.match(/^you control (a|an|one|two|three|four|five|\d+)(?: or more)? (another |other )?(.+)$/)) && NOUN(m[3])) { const n = nw(m[1]); return controlled(s, p, (m[2] ? 'another ' : '') + m[3], db, self).filter(id => !m[2] || id !== self).length >= n; }
    if ((m = c.match(/^you don't control (?:a|an|any) (.+)$/))) return controlled(s, p, m[1], db, self).length === 0;
    if (/^your opponent is first player$/.test(c)) return s.first !== p;
    if ((m = c.match(/^the result is (\d)\+$/))) return ctx && ctx.roll != null ? ctx.roll >= +m[1] : false;
    if ((m = c.match(/^(\w+) or more (characters|animals) in your expeditions have a different (base cost|\{v\} stat)$/))) { const ids = [...P.exp.H, ...P.exp.C].filter(id => /CHARACTER/.test(typeOf(s, id, db)) && (m[2] === 'characters' || subtypesOf(s, id, db).includes('animal'))); const vals = new Set(ids.map(id => { const k = s.cards[id], d = db[k.ref] || {}; return m[3] === 'base cost' ? (k.tok ? 0 : num(d.c)) : num((k.tok ? k.tok.p : (d.p || []))[0]); })); return vals.size >= nw(m[1]); }
    if ((m = c.match(/^i have (\d+) or more (\w+) counters$/))) { const k = s.cards[self]; return !!k && ((k.ctr || {})[m[2]] || 0) >= +m[1]; }
    if (/^you control a feat$/.test(c)) return controlled(s, p, 'feat', db, self).length > 0;
    if (/^my expedition is ascended$/.test(c)) return !!e && !!(P.asc && P.asc[e]);
    if (/^i'm facing only one character$/.test(c)) return !!e && O.exp[e].filter(id => /CHARACTER/.test(typeOf(s, id, db))).length === 1;
    if (/^i'm in a single-terrain region$/.test(c)) { if (!e) return false; const r = regionOf(s, p, e); return !!r && r.terr.length === 1; }
    if (/^your reserve is empty$/.test(c)) return RES(s, P).length === 0;
    if ((m = c.match(/^i have (\w+) boosts? or less$/))) { const k = s.cards[self]; return !k || k.boost <= nw(m[1]); }
    if ((m = c.match(/^you control another (.+)$/))) return controlled(s, p, m[1], db, self).filter(id => id !== self).length > 0;
    if ((m = c.match(/^(?:you have|there are) (\w+) or more base statistics of (\d+) among characters you control$/))) return [...P.exp.H, ...P.exp.C].filter(id => /CHARACTER/.test(typeOf(s, id, db))).reduce((a, id) => a + ((s.cards[id].tok ? s.cards[id].tok.p : (db[s.cards[id].ref] || {}).p) || []).filter(x => num(x) === +m[2]).length, 0) >= nw(m[1]);
    if (/^(?:one or more|at least one) of your expeditions (?:is|are) ascended$/.test(c)) return !!(P.asc && (P.asc.H || P.asc.C));
    if (/^(?:one or more of your expeditions (?:is|are)|any of your expeditions is) \[in contact\]$/.test(c)) return touching(s, p, 'H') || touching(s, p, 'C');
    if (/^there's an exhausted card in your reserve$/.test(c)) return RES(s, P).some(id => s.cards[id].ex);
    if ((m = c.match(/^there are (\w+) or more exhausted cards in reserve$/))) return s.players.reduce((a, X) => a + RES(s, X).filter(id => s.cards[id].ex).length, 0) >= nw(m[1]);
    if (/^you control an exhausted permanent$/.test(c)) return [...P.exp.H, ...P.exp.C, ...P.lm].some(id => /PERMANENT/.test(typeOf(s, id, db)) && s.cards[id].ex);
    if (/^there are no tokens in your landmarks$/.test(c)) return !P.lm.some(id => s.cards[id].tok);
    if (/^there are no other cards in your hand$/.test(c)) return P.hand.filter(id => id !== self).length === 0;
    if (/^it's \[\[completed\]\]$/.test(c)) return controlled(s, p, 'completed feat', db, self).length > 0;
    if ((m = c.match(/^(\w+) cards or more are in your landmarks$/))) return P.lm.length >= nw(m[1]);
    if ((m = c.match(/^there are (\w+) or more mana orbs in your mana zone$/))) return P.mana.length >= nw(m[1]);
    if ((m = c.match(/^the total hand cost of cards in your landmarks is \{(\d+)\} or more$/))) return P.lm.reduce((a, id) => a + (s.cards[id].tok ? 0 : num((db[s.cards[id].ref] || {}).c)), 0) >= +m[1];
    if ((m = c.match(/^you control (\w+) or more \[\[fleeting\]\] characters$/))) return controlled(s, p, 'fleeting character', db, self).length >= nw(m[1]);
    if ((m = c.match(/^i have less than (\w+) boosts?$/))) { const k = s.cards[self]; return !k || k.boost < nw(m[1]); }
    if ((m = c.match(/^neither of my expeditions is in (\{[vmo]\})$/))) return !['H', 'C'].some(x => { const r = regionOf(s, p, x); return r && r.terr.includes(TER[m[1]]); });
    if (/^there's another card in your landmarks$/.test(c)) return P.lm.filter(id => id !== self).length > 0;
    if ((m = c.match(/^there are (\w+) or more cards in your (landmarks|reserve|hand)$/))) return P[{ landmarks: 'lm', reserve: 'reserve', hand: 'hand' }[m[2]]].filter(id => id !== s.res).length >= nw(m[1]);
    if ((m = c.match(/^you have (\w+) or more cards in (?:your )?(reserve|hand|landmarks)$/))) return P[{ landmarks: 'lm', reserve: 'reserve', hand: 'hand' }[m[2]]].filter(id => id !== s.res).length >= nw(m[1]);
    if (/^each of your expeditions is \[in contact\]$/.test(c)) return touching(s, p, 'H') && touching(s, p, 'C');
    if (/^at least one of your expeditions is ascended$/.test(c)) return !!(P.asc && (P.asc.H || P.asc.C));
    if (/^both of your expeditions are \[\[ascended\]\]$/.test(c)) return !!(P.asc && P.asc.H && P.asc.C);
    if ((m = c.match(/^(\w+) or more cards are in your (reserve|hand|landmarks)$/))) return P[{ landmarks: 'lm', reserve: 'reserve', hand: 'hand' }[m[2]]].filter(id => id !== s.res).length >= nw(m[1]);
    if (/^you are (?:the )?first player$/.test(c)) return s.first === p;
    if ((m = c.match(/^i'm facing an expedition in (\{[vmo]\})$/))) { if (!e) return false; const r = regionOf(s, 1 - p, e); return !!r && r.terr.includes(TER[m[1]]); }
    if ((m = c.match(/^i'm in (\{[vmo]\})$/))) return expsOf(s, self, e).some(x => { const r = regionOf(s, p, x); return !!r && r.terr.includes(TER[m[1]]); });
    if ((m = c.match(/^(\w+) or more single-terrain regions are visible$/))) return (s.adv || []).filter(r => r.up && r.terr.length === 1).length >= nw(m[1]);
    if (/^i'm facing a character$/.test(c)) { if (!e) return false; return O.exp[e].some(id => /CHARACTER/.test(typeOf(s, id, db))); }
    if (/^i'm in an ascended expedition$/.test(c)) return !!e && !!(P.asc && P.asc[e]);
    if ((m = c.match(/^an opponent controls (\w+) or more characters$/))) return [...O.exp.H, ...O.exp.C].filter(id => /CHARACTER/.test(typeOf(s, id, db))).length >= nw(m[1]);
    if (/^your hand is empty$/.test(c)) return P.hand.length === 0;
    if (/^there are no other cards in your hand$/.test(c)) return P.hand.filter(id => id !== self).length === 0;
    if (/^you have (?:less|fewer) cards in reserve than target opponent$/.test(c)) return RES(s, P).length < RES(s, O).length;
    if (/^you have more cards in reserve than target opponent$/.test(c)) return RES(s, P).length > RES(s, O).length;
    if ((m = c.match(/^(\w+) or more cards are in your discard pile$/))) return DIS(s, P).length >= nw(m[1]);
    if (/^there are no characters in the expedition facing me$/.test(c)) { if (!e) return false; return !O.exp[e].some(id => /CHARACTER/.test(typeOf(s, id, db))); }
    if (/^i'm \[in contact\]$/.test(c)) return expsOf(s, self, e).some(x => touching(s, p, x));
    if (/^my expedition is behind$/.test(c)) return !!e && behind(s, p, e);
    if (/^my expedition is ahead$/.test(c)) { if (!e) return false; const d = x => e === 'H' ? x.pos.H : LAST - x.pos.C; return d(P) > d(O); }
    if ((m = c.match(/^i have (\w+) or more boosts?$/))) { const k = s.cards[self]; return !!k && k.boost >= nw(m[1]); }
    if (/^i'm boosted$/.test(c)) { const k = s.cards[self]; return !!k && k.boost > 0; }
    if (/^i have no boosts?$/.test(c)) { const k = s.cards[self]; return !k || k.boost === 0; }
    if (/^your hand is empty$/.test(c)) return P.hand.length === 0;
    if ((m = c.match(/^(?:there are )?(\w+) or more cards (?:are )?in your discard pile$/))) return DIS(s, P).length >= nw(m[1]);
    if ((m = c.match(/^(?:there are )?(\w+) or more cards (?:are )?in your reserve$/))) return RES(s, P).length >= nw(m[1]);
    if ((m = c.match(/^there are (\w+) or more exhausted cards in (?:your )?reserve$/))) return RES(s, P).filter(id => s.cards[id].ex).length >= nw(m[1]);
    if ((m = c.match(/^(?:there are )?(\w+) or more mana orbs in your mana zone$/)) || (m = c.match(/^you have (\w+) or more mana orbs$/))) return P.mana.length >= nw(m[1]);
    if (/^there's another character in each of your expeditions$/.test(c)) return ['H', 'C'].every(x => P.exp[x].some(id => id !== self && /CHARACTER/.test(typeOf(s, id, db))));
    if ((m = c.match(/^i'm in (\{[vmo]\})$/))) return expsOf(s, self, e).some(x => { const r = regionOf(s, p, x); return !!r && r.terr.includes(TER[m[1]]); });
    if (/^your opponent's hand is empty$/.test(c)) return O.hand.length === 0;
    if (/^you have no cards in hand$/.test(c)) return P.hand.length === 0;
    if (/^my expedition is in a region with two or more terrains$/.test(c)) { if (!e) return false; const r = regionOf(s, p, e); return !!r && r.terr.length >= 2; }
    return evalMore(s, p, self, c, ctx || {});
  }
  function countPer(s, p, self, what, db, ctx) {
    const P = s.players[p], O = s.players[1 - p]; const e = expOf(s, self) || ctx.e; let m;
    what = what.trim();
    if (/^character in the expeditions? facing me$/.test(what)) return e ? O.exp[e].filter(id => /CHARACTER/.test(typeOf(s, id, db))).length : 0;
    if (/^mana orb in your mana zone$/.test(what)) return P.mana.length;
    if (/^character target opponent controls$/.test(what)) return [...O.exp.H, ...O.exp.C].filter(id => /CHARACTER/.test(typeOf(s, id, db))).length;
    if (/^other character in my expedition$/.test(what)) return e ? P.exp[e].filter(id => id !== self && /CHARACTER/.test(typeOf(s, id, db))).length : 0;
    if (/^card in your discard pile$/.test(what)) return DIS(s, P).length;
    if (/^card in target opponent's reserve$/.test(what)) return RES(s, O).length;
    if (/^card in your hand$/.test(what)) return P.hand.length;
    if (/^card in your reserve$/.test(what)) return RES(s, P).length;
    if (/^card in your landmarks$/.test(what)) return P.lm.length;
    if (/^card in each player's reserve$/.test(what)) return RES(s, P).length + RES(s, O).length;
    if (/^expedition \[in contact\] that you control$/.test(what)) return (touching(s, p, 'H') ? 1 : 0) + (touching(s, p, 'C') ? 1 : 0);
    if (/^exhausted card in reserve$/.test(what)) return s.players.reduce((a, X) => a + RES(s, X).filter(id => s.cards[id].ex).length, 0);
    if ((m = what.match(/^expedition in (\{[vmo]\})$/))) return s.players.reduce((a, X, q) => a + ['H', 'C'].filter(x => { const r = regionOf(s, q, x); return r && r.terr.includes(TER[m[1]]); }).length, 0);
    if ((m = what.match(/^(other )?(.+?) you control$/)) && !/ and /.test(what)) return controlled(s, p, m[2], db, self).filter(id => !m[1] || id !== self).length;
    return perMore(s, p, self, what, ctx || {});
  }
  // Phrase de condition ou de compte comprise ? (essayée une fois sur une partie vide)
  const FAKE = () => ({ players: [0, 1].map(() => ({ exp: { H: [], C: [] }, lm: [], hand: [], discard: [], reserve: [], mana: [], deck: [], hero: null, pos: { H: 0, C: 7 } })), cards: {}, adv: Array.from({ length: 8 }, () => ({ terr: [] })) });
  const condKnown = memo(c => { try { return evalCond(FAKE(), 0, 'x', c, {}, {}) !== null ? 1 : 0; } catch (e) { return 0; } });
  const perKnown = memo(w => { try { return countPer(FAKE(), 0, 'x', w, {}, {}) !== null ? 1 : 0; } catch (e) { return 0; } });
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

  // ---------- Tournures des cartes uniques ----------
  // Les uniques disent la même chose que les autres cartes, mais autrement (« other than me », « If … : », « …, otherwise … ») :
  // on ramène leur texte aux tournures habituelles avant de le lire. Le nombre de paragraphes ne change jamais.
  const UQR = [
    // « sinon il gagne 1 boost » : la cible se choisit aussi quand on ne paie pas
    [/\b([Tt]arget Character) gains (\d+ boosts?), otherwise it gains (\d+ boosts?)/g, '$1 gains $2, otherwise target Character gains $3'],
    // Quelques fiches de la base mélangent les langues
    [/\[Sabotez\]/g, '[Sabotage]'], [/\[Ravitaillez\]/g, '[Resupply]'], [/\[\[Endormi\]\]/g, '[[Asleep]]'], [/\[\[Ancré\]\]/g, '[[Anchored]]'], [/\[\[Fugace\]\]/g, '[[Fleeting]]'], [/\[\[Boostés?\]\]/g, '[[Boosted]]'], [/\[Défenseur\]/g, '[Defender]'], [/\[Aguerri\]/g, '[Seasoned]'], [/\[1\/1\/1 Recrue Ordis\]/g, '[Ordis Recruit 1/1/1]'],
    [/\bone or more of your \[\[Ascended\]\] Expeditions\b/g, 'one or more of your Ascended Expeditions'], [/\bWhen (an? \[\[(?:Boosted|Anchored)\]\] Character would leave my Expedition during the Afternoon), it loses its boosts instead\b/g, 'If $1, it loses all its boosts instead'], [/\bWhen (an? \[\[Anchored\]\] Character would leave my Expedition during the Afternoon, it loses)/g, 'If $1'],
    // « autre que moi »
    [/\bup to (one|two|three) target ((?:(?!\btarget\b)[^.,:;—])*?) other than me\b/gi, 'up to $1 other target $2'],
    [/\btarget (?!an? )((?:(?!\btarget\b|\beach\b|\band\b)[^.,:;—])*?) other than me\b/g, 'another target $1'], [/\bTarget (?!an? )((?:(?!\btarget\b|\beach\b)[^.,:;—])*?) other than me\b/g, 'Another target $1'],
    [/\b(another target .+?) in play or in reserve\b/gi, '$1 in play or in Reserve'],
    [/\b(one|two|three|four|five) or more ((?:(?!\bor\b)[^.,:;—])*?) other than me\b/gi, '$1 or more other $2'],
    [/\b(each|per|all) ((?:(?!\beach\b|\bper\b)[^.,:;—])*?) other than me\b/gi, '$1 other $2'],
    [/\b(a|an) ((?:(?!\ban?\b)[^.,:;—])*?) other than me\b/g, 'another $2'], [/\b(A|An) ((?:(?!\ban?\b)[^.,:;—])*?) other than me\b/g, 'Another $2'],
    [/\b((?:Characters|Plants|Robots|Animals|Artists|Bureaucrats|Soldiers|Permanents|Companions|Cards|[A-Z][a-z]+s)(?: (?!and\b|or\b)[^.,:;—]*?)?) other than me\b/g, 'other $1'],
    // « …, sinon … »
    [/\b((?:If|Unless|On an? \d\+)[^.:]*: [^.]*?), otherwise,? ([^.]+)/g, '$1. Otherwise, $2'],
    [/, draw it, otherwise /g, ', draw it. Otherwise, '], [/\bIf it's (an? [^.,]+), draw it; if not, \[Resupply\] it\b/gi, "If it's $1, draw it. If it's not $1, put it in Reserve"],
    // « Si… : »
    [/\b((?:If|Unless|On an? \d(?:\+|-\d)?|After Rest|For each)\b(?:(?!Signature)[^.:;"])*?): (?=[^\s•])/g, '$1, '],
    // « …, sinon n'en créez qu'un » : le jeton est nommé en toutes lettres
    [/\b(create (an? \[[^\]]+\](?: \w+)? token) in each of your Expeditions)\. Otherwise, create one in (?:mine|my Expedition)\b/gi, '$1. Otherwise, create $2 in my Expedition'],
    [/\b(create (an? \[[^\]]+\](?: \w+)? token) in your Landmarks)\. Otherwise, create one in each player's Landmarks\b/gi, "$1. Otherwise, create $2 in each player's Landmarks"],
    [/\b(create two (\[[^\]]+\](?: \w+)?) tokens in ([^.]+))\. Otherwise, create only one\b/gi, '$1. Otherwise, create a $2 token in $3'],
    // Cibles
    [/\btarget Permanent or target card in Reserve\b/g, 'target Permanent in play or target card in Reserve'], [/\ba Character or an Expedition Permanent\b/g, 'a Character or Expedition Permanent'],
    [/\b(Target a Character facing me\. I gain its) subtype and X\b/g, '$1 subtypes and X'],
    [/\b(Take control of target [^.]*?Permanent[^.]*?)\. If it's an Expedition Permanent, it joins my Expedition\b/g, "$1, putting it in my Expedition if it's an Expedition Permanent"],
    [/\bcreate (an? \[(?:Manaseed|Aerolith)\] token) in their Landmarks\b/g, "create $1 in its owner's Landmarks"], [/ in its owner's Companion Expedition\b/g, ' in the Companion Expedition of its owner'],
    [/\bAn Expedition facing mine moves backwards\b/g, 'The Expedition facing me moves backwards'], [/\bI activate its \{r\} abilities as if they were mine\b/g, 'I activate all of its {r} abilities as if they were mine'],
    [/\bput it into its owner's Mana zone\b/gi, "put it in its owner's Mana zone"],
    [/\b(sacrifice any number of Permanents), I gain that many boosts\b/g, '$1 to give me that many boosts'],
    [/\bTarget up to (one|two|three) Permanents you control, they activate their \{j\} abilities\b/g, 'Activate the {j} abilities of up to $1 target Permanents you control'], [/\bEach (other )?(Permanent|Character) you control may activate its \{j\} abilities\b/g, 'For each $1$2 you control, you may activate its {j} abilities'],
    // Capacités permanentes
    [/, Play me for \{(\d+)\} less(?=\.|$)/g, ', I cost {$1} less'], [/\binstead look at the top two cards of your deck\b/g, 'instead reveal the top two cards of your deck'],
    [/\bI am \[Tough X\], where X\b/g, '[Tough X], where X'], [/\bit can't move forward except due to\b/g, "it can't move forward during Dusk except due to"],
    [/\bCards in play or in Reserve that already have counters can't gain more\b/g, "Cards in play or in Reserve with counters can't gain counters"],
    [/\bother Cards cost \{(\d+)\} (more|less) to play from Reserve\b/gi, 'cards played from Reserve cost {$1} $2'], [/\bpay \{(\d+)\} less to play other (\w+) from your Reserve\b/gi, 'you may play $2 from your Reserve for {$1} less'],
    // Conditions
    [/\byou control no (\w+?)s\b/gi, "you don't control a $1"], [/\bone or more of your Expeditions (?:is|are) \[\[Ascended\]\]/gi, 'one or more of your Expeditions is Ascended'],
    [/\bother ([A-Z]\w+) cost \{(\d+)\} less to play from your Reserve\b/g, 'you may play $1 from your Reserve for {$2} less']
  ];
  const uqn = memo(t => { let x = t.replace(/\u00a0/g, ' '); if (!/other than me|otherwise|: |; if not|target card in|facing m|Tough X|except due|already have|control no|Ascended|sacrifice any|joins my|\bits \{r\}|• On|, it |their Landmarks|owner's|subtype and|less to play|\[Sabotez|\[Ravit|\[Endor|\[Ancr|\[Fugace|\[Boost|\[Défen|\[Aguerri|Recrue|would leave|create one|create only|instead look at|activate |Play me/.test(x)) return t; for (const [re, b] of UQR) x = x.replace(re, b); return x; });

  // ---------- Effets automatiques ----------
  // Découpe le texte anglais en clauses ; chaque clause a ses déclencheurs ({J} joué, {H} depuis la main, {R} depuis la réserve).
  const clausesOf = memo(t00 => {
    const t0 = uqn(t00.replace(/\[\]/g, '')), t = t0.replace(/\u00a0/g, ' ').replace(/#/g, '').replace(/\[\]/g, '').replace(/\s*\([^)]*\)/g, '');
    const out = [];
    for (const x of t.split(/\s{2,}/).map(x => x.trim()).filter(Boolean)) {
      const L = out[out.length - 1];
      if (L && /on a:$/i.test(L.v) && /^•/.test(x)) { L.v = L.v.replace(/\s*on a:$/i, '') + ' On a ' + x.replace(/^•\s*/, '').replace(/^(\d(?:\+|-\d)?):/, '$1,').replace(/\.$/, '') + '. On a:'; continue; }
      if (L && /on a:$/i.test(L.v)) L.v = L.v.replace(/\s*On a:$/, '');
      out.push({ v: x });
    }
    if (out.length) out[out.length - 1].v = out[out.length - 1].v.replace(/\s*On a:$/, '');
    return out.map(o => o.v.replace(/\.\s*$/, '.').replace(/\s+On a /g, ' On a '));
  });
  const clauses = card => clausesOf((card && card.xe) || '');
  const NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 };
  // Traduit une phrase d'effet en action. Renvoie null si on ne sait pas l'automatiser.
  function parseOld(b) {
    b = b.toLowerCase().replace(/\u00a0/g, ' ').replace(/\[\]/g, '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').trim().replace(/\.$/, '');
    if (/^(you may )?activate the \{j\} abilities of target (permanent|character) you control$/.test(b)) return { k: 'choose', kind: /permanent/.test(b) ? 'myperm' : 'mychar', opt: /^you may/.test(b), notSelf: true, act: { k: 'activateJ' }, label: 'Choisis la carte dont les effets {J} se déclenchent à nouveau' };
    if (/^the next character played from your hand this turn activates one of its \{r\} abilities$/.test(b)) return { k: 'nextR' };
    b = b.replace(/^give me (\d+) boosts?$/, 'i gain $1 boosts').replace(/^have me (gain|lose)\b/, 'i $1').replace(/^(you may )?have (another target character|target character)(?: you control)? (gain|lose|switch)\b/, (x, y, w, v) => (y || '') + w + ' ' + (v === 'switch' ? 'switches' : v + 's')).replace(/^sacrifice one /, 'sacrifice a ').replace(/^passa$/, 'pass');
    b = b.replace(/^crea una pedina illusione \[(.+?)\] in una spedizione bersaglio$/, 'create a [$1] illusion token in target expedition');
    b = b.replace(/^pesca una carta$/, 'draw a card').replace(/^ottengo (\d+) rinforz[io]$/, 'i gain $1 boosts');
    let m;
    if ((m = b.match(/^(?:you may )?(?:immediately )?pass(?:\. if you (do|don't), (.+))?$/))) { const t = m[2] ? parseBody(m[2]) : []; if (t) { const forced = !/^you may/.test(b); if (forced) return { k: 'forcePass' }; return { k: 'options', n: 1, opts: [{ label: 'Passer (fin de ton après-midi)', acts: [{ k: 'forcePass' }].concat(m[1] === 'do' ? t : []) }, { label: 'Ne pas passer', acts: m[1] === "don't" ? t : [] }] }; } }
    if ((m = b.match(/^target three expeditions and create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) token in each one$/))) { const tok = { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] }; const all = [[0, 'H'], [0, 'C'], [1, 'H'], [1, 'C']]; const lab = { '0H': 'mon Héros', '0C': 'mon Compagnon', '1H': 'Héros adverse', '1C': 'Compagnon adverse' }; return { k: 'options', n: 1, opts: all.map(([q, e]) => ({ label: 'Partout sauf ' + lab[q + e], acts: all.filter(([q2, e2]) => q2 !== q || e2 !== e).map(([q2, e2]) => ({ k: 'tokenAt', rel: q2, e: e2, tok })) })) }; }
    if ((m = b.match(/^it gains (\d+) boosts?$/))) return { k: 'itBoost', n: +m[1] };
    if ((m = b.match(/^it gains (\d+) boosts? and \[\[(fleeting|anchored|asleep)\]\]$/))) return { k: 'seq', list: [{ k: 'itBoost', n: +m[1] }, { k: 'itFlag', f: m[2] }] };
    if ((m = b.match(/^i gain (\d+) boosts? and \[\[(fleeting|anchored|asleep)\]\]$/))) return { k: 'seq', list: [{ k: 'selfBoostN', n: +m[1] }, { k: 'selfFlag', f: m[2], v: true }] };
    if (/^sacrifice it$/.test(b)) return { k: 'itDiscard' };
    if ((m = b.match(/^the next (spell|character|permanent) you play this (?:turn|afternoon) costs \{(\d+)\} less$/))) return { k: 'disc', t: m[1], n: +m[2], min: 0 };
    if (/^you may return a card from your reserve to your hand$/.test(b)) return { k: 'choose', kind: 'myres', opt: true, act: { k: 'toHand' }, label: 'Tu peux reprendre une carte de ta réserve en main' };
    if (/^(?:you may )?discard any number of cards from your reserve(?: to give me that many boosts|, i gain that many boosts)$/.test(b)) return { k: 'seq', list: [1, 2, 3, 4, 5, 6].map(i => ({ k: 'choose', kind: 'myres', opt: true, notSelf: true, act: { k: 'discard', then: [{ k: 'selfBoostN', n: 1 }] }, label: 'Défausse une carte de ta réserve : je gagne 1 boost (' + i + ') — « Rien » pour arrêter' })) };
    if ((m = b.match(/^target (non-\[\[boosted\]\] )?character in your reserve gains (\d+) boosts?$/))) return { k: 'choose', kind: 'myres', tf: 'CHARACTER', nonBoost: !!m[1], act: { k: 'boost', n: +m[2] }, label: 'Choisis un personnage de ta réserve qui gagne ' + m[2] + ' boost(s)' };
    if (/^your companion expedition \[ascends\], then create an \[ordis recruit 1\/1\/1\] soldier token in it$/.test(b)) return { k: 'seq', list: [{ k: 'ascend', e: 'C' }, { k: 'token', tok: { n: 'Ordis Recruit', p: [1, 1, 1], type: 'soldier' }, where: 'C' }] };
    if (/^you may exhaust me to give it (\d+) boosts?$/.test(b)) { const n = +b.match(/(\d+)/)[1]; return { k: 'options', n: 1, opts: [{ label: 'M’épuiser : le jeton gagne ' + n + ' boost', acts: [{ k: 'selfFlag', f: 'ex', v: true }, { k: 'itBoost', n }] }, { label: 'Non', acts: [] }] }; }
    if ((m = b.match(/^place an? (\{[vmo]\}) terrain marker on target visible region$/))) return { k: 'markerChoice', t: TER[m[1]] };
    if ((m = b.match(/^you may move an? (\{[vmo]\}) terrain marker from any region to my region$/))) return { k: 'markerMove', t: TER[m[1]] };
    if (/^you may place one of my markers on target visible region$/.test(b)) return { k: 'heroMarker' };
    if ((m = b.match(/^draw a card and i gain (\d+) (\w+) counters?$/))) return { k: 'seq', list: [{ k: 'draw', n: 1 }, { k: 'ctr', n: +m[1], name: m[2] }] };
    if ((m = b.match(/^it gains \[\[(asleep|anchored|fleeting)\]\]$/))) return { k: 'itFlag', f: m[1] };
    if ((m = b.match(/^it gains (\d+) boosts?$/))) return { k: 'itBoost', n: +m[1] };
    if ((m = b.match(/^your (hero|companion) expedition \[ascends\]$/))) return { k: 'ascend', e: m[1] === 'hero' ? 'H' : 'C' };
    if ((m = b.match(/^create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\](?: ([a-z]+))? token in target opponent's (hero|companion) expedition(, then draw a card)?$/))) { const tok = { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] || '' }; const L = [{ k: 'tokenAt', rel: 1, e: m[6] === 'hero' ? 'H' : 'C', tok }]; if (m[7]) L.push({ k: 'draw', n: 1 }); return { k: 'seq', list: L }; }
    if ((m = b.match(/^create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\](?: ([a-z]+))? token in your (hero|companion) expedition$/))) return { k: 'token', tok: { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] || '' }, where: m[6] === 'hero' ? 'H' : 'C' };
    if ((m = b.match(/^the next character you play this turn with hand cost \{(\d+)\} or less gains \[\[(anchored|asleep)\]\]$/))) return { k: 'nextFlag', f: m[2], max: +m[1] };
    if (/^ready target permanent in play or target card in reserve$/.test(b)) return { k: 'choose', kind: 'readyable', act: { k: 'flag', f: 'ex', v: false, ready: true }, label: 'Choisis une carte à redresser' };
    if (/^draw a card, then discard a card from your hand$/.test(b)) return { k: 'seq', list: [{ k: 'draw', n: 1 }, { k: 'choose', kind: 'hand', act: { k: 'discard' }, label: 'Défausse une carte de ta main' }] };
    if ((m = b.match(/^i gain (\d+) (\w+) counters?\. then, if i have (\d+) or more \w+ counters, (.+)$/))) { const y = parseBody(m[4]); if (y) return { k: 'seq', list: [{ k: 'ctr', n: +m[1], name: m[2] }, { k: 'if', c: 'i have ' + m[3] + ' or more ' + m[2] + ' counters', t: y, o: [] }] }; }
    if (/^ready me$/.test(b)) return { k: 'selfFlag', f: 'ex', v: false };
    if (/^exhaust all cards in reserve$/.test(b)) return { k: 'exAllRes' };
    if ((m = b.match(/^(?:characters|each ([a-z]+)) in your reserve gains? (\d+) boosts?$/))) return m[1] ? { k: 'resBoost', subs: [SING(m[1])], n: +m[2] } : { k: 'resBoostAll', n: +m[2] };
    if ((m = b.match(/^(you may )?discard target (?:\[\[(fleeting|boosted|asleep)\]\] )?character(?: with (?:hand|base) cost \{(\d+)\} or less)?$/))) return { k: 'choose', kind: 'char', opt: !!m[1], max: m[3] ? +m[3] : null, fb: m[2] === 'boosted', st1: m[2] && m[2] !== 'boosted' ? m[2] : null, act: { k: 'discard' }, label: 'Choisis un personnage à défausser' };
    if ((m = b.match(/^target \[\[(fleeting|asleep|boosted)\]\] character gains \[\[(anchored|asleep|fleeting)\]\]$/))) return { k: 'choose', kind: 'char', fb: m[1] === 'boosted', st1: m[1] !== 'boosted' ? m[1] : null, act: { k: 'flag', f: m[2] }, label: 'Choisis un personnage' };
    if ((m = b.match(/^target character gains (\d+) boosts? and \[\[(fleeting|anchored|asleep)\]\]$/))) return { k: 'choose', kind: 'char', act: { k: 'boost', n: +m[1], then: [{ k: 'itFlag', f: m[2] }] }, label: 'Choisis un personnage' };
    if ((m = b.match(/^up to two target characters in play or in reserve each gain (\d+) boosts?$/))) return { k: 'seq', distinct: true, list: [1, 2].map(i => ({ k: 'choose', kind: 'charres', opt: true, act: { k: 'boost', n: +m[1] }, label: 'Choisis un personnage (' + i + '/2)' })) };
    if (/^target expedition moves backwards one region$/.test(b)) return { k: 'choose', kind: 'anyexp', act: { k: 'expBack' }, label: 'Quelle expédition recule ?' };
    if (/^you become first player$/.test(b)) return { k: 'setFirst', rel: 0 };
    if (/^you may sacrifice a (permanent|character)$/.test(b)) return { k: 'choose', kind: /permanent/.test(b) ? 'myperm' : 'mychar', opt: true, act: { k: 'discard', sac: true }, label: 'Tu peux sacrifier une carte' };
    if ((m = b.match(/^target character in your other expedition gains (\d+) boosts?$/))) return { k: 'choose', kind: 'mychar', otherExp: true, act: { k: 'boost', n: +m[1] }, label: 'Choisis un personnage de ton autre expédition' };
    if (/^(you may )?ready an exhausted card in reserve$/.test(b)) return { k: 'choose', kind: 'reserve', opt: /^you may/.test(b), exOnly: true, act: { k: 'flag', f: 'ex', ready: true }, label: 'Choisis une carte épuisée en réserve à redresser' };
    if ((m = b.match(/^exchange target (character|card|spell) in your reserve with a card from your hand$/))) return { k: 'choose', kind: 'myres', tf: m[1] === 'card' ? null : m[1].toUpperCase(), act: { k: 'toHand', then: [{ k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Choisis la carte de ta main à mettre en réserve' }] }, label: 'Choisis la carte de ta réserve à échanger' };
    if ((m = b.match(/^send target character in (\{[vmo]\}) to reserve$/))) return { k: 'choose', kind: 'char', terr: m[1], act: { k: 'toReserve' }, label: 'Choisis un personnage dans ' + m[1] };
    if ((m = b.match(/^spend (\w+) of my boosts$/))) return { k: 'spendBoost', n: nw(m[1]) };
    if ((m = b.match(/^i gain (\d+) boosts? and lose \[\[fleeting\]\]$/))) return { k: 'seq', list: [{ k: 'selfBoostN', n: +m[1] }, { k: 'selfFlag', f: 'fleeting', v: false }] };
    if ((m = b.match(/^target character gains (\d+) boosts? and loses \[\[fleeting\]\]$/))) return { k: 'choose', kind: 'char', act: { k: 'boost', n: +m[1], then: [{ k: 'itUnflag', f: 'fleeting' }] }, label: 'Choisis un personnage : +' + m[1] + ' boost(s), perd fugace' };
    if ((m = b.match(/^(you may )?(?:have )?another target character lose \[\[fleeting\]\](?: and gain (\d+) boosts?)?$/))) return { k: 'choose', kind: 'char', opt: !!m[1], notSelf: true, act: { k: 'unflag', f: 'fleeting', then: m[2] ? [{ k: 'itBoost', n: +m[2] }] : undefined }, label: 'Choisis un autre personnage qui perd fugace' };
    if ((m = b.match(/^discard target (\[\[fleeting\]\] or \[\[asleep\]\]|\[\[boosted\]\]) character with hand cost \{(\d+)\} or less$/))) return { k: 'choose', kind: 'char', max: +m[2], status: /fleeting/.test(m[1]), fb: /boosted/.test(m[1]), act: { k: 'discard' }, label: 'Choisis un personnage à défausser' };
    if ((m = b.match(/^send to reserve target character with hand cost \{(\d+)\} or less, then exhaust it$/))) return { k: 'choose', kind: 'char', max: +m[1], act: { k: 'toReserve', then: [{ k: 'itFlagEx' }] }, label: 'Choisis un personnage de coût ' + m[1] + ' ou moins à renvoyer (épuisé) en réserve' };
    if (/^double the number of boosts on each character you control and in your reserve$/.test(b)) return { k: 'doubleBoost' };
    if ((m = b.match(/^put the top (a|one|two|three) cards? of your deck in your mana zone$/))) return { k: 'deckToMana', n: nw(m[1]) };
    if ((m = b.match(/^all characters in target expedition gain \[\[(asleep|fleeting|anchored)\]\]$/))) return { k: 'choose', kind: 'anyexp', act: { k: 'expFlag', f: m[1] }, label: 'Quelle expédition ?' };
    if ((m = b.match(/^target character gains \[\[asleep\]\]\. you may give it (\d+) boosts?$/))) return { k: 'choose', kind: 'char', act: { k: 'flag', f: 'asleep', then: [{ k: 'options', n: 1, opts: [{ label: 'Lui donner ' + m[1] + ' boost(s)', acts: [{ k: 'itBoost', n: +m[1] }] }, { label: 'Non', acts: [] }] }] }, label: 'Choisis un personnage qui s’endort' };
    if (/^target character gains \[\[fleeting\]\], \[\[anchored\]\] or \[\[asleep\]\]$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'noop', then: [{ k: 'options', n: 1, opts: ['fleeting', 'anchored', 'asleep'].map(f => ({ label: ({ anchored: 'Ancré', asleep: 'Endormi', fleeting: 'Fugace' })[f], acts: [{ k: 'itFlag', f }] })) }] }, label: 'Choisis un personnage' };
    if ((m = b.match(/^(you may )?discard target card in play with base cost \{(\d+)\} or less$/))) return { k: 'choose', kind: 'any', opt: !!m[1], max: +m[2], act: { k: 'discard' }, label: 'Choisis une carte en jeu de coût ' + m[2] + ' ou moins à défausser' };
    if ((m = b.match(/^you may discard target (permanent|character)\. if you don't, (.+)$/))) { const y = parseBody(m[2]); if (y) return { k: 'options', n: 1, opts: [{ label: 'Défausser une cible', acts: [{ k: 'choose', kind: m[1] === 'permanent' ? 'perm' : 'char', act: { k: 'discard' }, label: 'Choisis la cible à défausser' }] }, { label: 'Non', acts: y }] }; }
    if ((m = b.match(/^(you may )?target (?:a )?permanent you control(?: with base cost \{(\d+)\} or less)?(?:\.|,)?(?: it)? activates its \{j\} abilities$/))) return { k: 'choose', kind: 'myperm', opt: !!m[1], max: m[2] ? +m[2] : null, act: { k: 'activateJ' }, label: 'Choisis un de tes permanents : ses effets {J} se déclenchent' };
    if (/^for each permanent you control, you may activate its \{j\} abilities$/.test(b)) return { k: 'allJ' };
    if ((m = b.match(/^up to one target character gains \[\[asleep\]\]\. you may give it (\d+) boosts?$/))) return { k: 'choose', kind: 'char', opt: true, act: { k: 'flag', f: 'asleep', then: [{ k: 'options', n: 1, opts: [{ label: 'Lui donner ' + m[1] + ' boost(s)', acts: [{ k: 'itBoost', n: +m[1] }] }, { label: 'Non', acts: [] }] }] }, label: 'Choisis jusqu’à un personnage qui s’endort' };
    if (/^ready an exhausted card in reserve$/.test(b)) return { k: 'choose', kind: 'reserve', exOnly: true, act: { k: 'flag', f: 'ex', ready: true }, label: 'Choisis une carte épuisée en réserve à redresser' };
    if (/^each player may put a card from their hand in reserve$/.test(b)) return { k: 'seq', list: [{ k: 'choose', kind: 'hand', opt: true, act: { k: 'toReserve' }, label: 'Tu peux mettre une carte de ta main en réserve' }, { k: 'chooseOpp', kind: 'hand', opt: true, act: { k: 'toReserve' }, label: 'Tu peux mettre une carte de ta main en réserve (effet adverse)' }] };
    if ((m = b.match(/^target character in the expedition facing me gains \[\[(asleep|fleeting|anchored)\]\]$/))) return { k: 'choose', kind: 'char', facing: true, act: { k: 'flag', f: m[1] }, label: 'Choisis un personnage de l’expédition en face' };
    if ((m = b.match(/^(you may )?(another )?target character( you control)? gains? (?:(\d+) boosts?|\[\[(fleeting|asleep|anchored)\]\])$/))) return { k: 'choose', kind: m[3] ? 'mychar' : 'char', opt: !!m[1], notSelf: !!m[2], act: m[4] ? { k: 'boost', n: +m[4] } : { k: 'flag', f: m[5] }, label: 'Choisis ' + (m[2] ? 'un autre' : 'un') + ' personnage' };
    if ((m = b.match(/^(you may )?target another character, it (gains|loses) \[\[(fleeting|asleep|anchored)\]\]$/))) return { k: 'choose', kind: 'char', opt: !!m[1], notSelf: true, act: { k: m[2] === 'gains' ? 'flag' : 'unflag', f: m[3] }, label: 'Choisis un autre personnage' };
    if (/^\[rush\]( a character)?$/.test(b)) return { k: 'rush' };
    if (/^you may \[rush\]( a character)?$/.test(b)) return { k: 'options', n: 1, opts: [{ label: 'Jouer immédiatement une autre carte', acts: [{ k: 'rush' }] }, { label: 'Non', acts: [] }] };
    if ((m = b.match(/^you may \[rush\]\. if you don't, (.+)$/))) { const y = parseBody(m[1]); if (y) return { k: 'options', n: 1, opts: [{ label: 'Jouer immédiatement une autre carte', acts: [{ k: 'rush' }] }, { label: 'Non', acts: y }] }; }
    if ((m = b.match(/^you may \[rush\]\. if you do, (.+)$/))) { const y = parseBody(m[1]); if (y) return { k: 'options', n: 1, opts: [{ label: 'Jouer immédiatement une autre carte', acts: [{ k: 'rush' }].concat(y) }, { label: 'Non', acts: [] }] }; }
    if (/^ready (a|one) mana orb$/.test(b)) return { k: 'readyOrbs', n: 1 };
    if (/^ready two mana orbs$/.test(b)) return { k: 'readyOrbs', n: 2 };
    if (/^you may discard target non-companion token$/.test(b)) return { k: 'choose', kind: 'char', opt: true, tokOnly: true, act: { k: 'discard' }, label: 'Choisis un jeton à défausser' };
    if ((m = b.match(/^create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) token in an opponent's expedition, then draw a card$/))) { const tok = { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] }; return { k: 'seq', list: [{ k: 'options', n: 1, opts: [{ label: 'Héros adverse', acts: [{ k: 'tokenAt', rel: 1, e: 'H', tok }] }, { label: 'Compagnon adverse', acts: [{ k: 'tokenAt', rel: 1, e: 'C', tok }] }] }, { k: 'draw', n: 1 }] }; }
    if ((m = b.match(/^create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) token in the expedition facing me\. it gains \[\[asleep\]\]$/))) return { k: 'tokFacing', tok: { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] }, f: 'asleep' };
    if (/^complete me$/.test(b)) return { k: 'complete' };
    if (/^you win the game$/.test(b)) return { k: 'win' };
    if ((m = b.match(/^(you may )?discard target (character or permanent|character|permanent) with base cost \{(\d+)\} or less$/))) return { k: 'choose', kind: m[2] === 'character' ? 'char' : m[2] === 'permanent' ? 'perm' : 'any', opt: !!m[1], max: +m[3], act: { k: 'discard' }, label: 'Choisis une cible de coût ' + m[3] + ' ou moins à défausser' };
    if ((m = b.match(/^up to one target character (loses|gains) \[\[(fleeting|asleep|anchored)\]\]$/))) return { k: 'choose', kind: 'char', opt: true, act: { k: m[1] === 'loses' ? 'unflag' : 'flag', f: m[2] }, label: 'Choisis jusqu’à un personnage' };
    if ((m = b.match(/^target non-fleeting character gains (\d+) boosts? and \[\[fleeting\]\]$/))) return { k: 'choose', kind: 'char', nonFleet: true, act: { k: 'boost', n: +m[1], then: [{ k: 'itFlag', f: 'fleeting' }] }, label: 'Choisis un personnage non fugace' };
    if (/^return target character to the top of its owner's deck$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'toDeckTop' }, label: 'Choisis un personnage à remettre sur le deck de son propriétaire' };
    if ((m = b.match(/^(you may )?send to reserve up to (two|three) target characters with hand cost \{(\d+)\} or less$/))) return { k: 'seq', distinct: true, list: Array.from({ length: nw(m[2]) }, (x, i) => ({ k: 'choose', kind: 'char', opt: true, max: +m[3], act: { k: 'toReserve' }, label: 'Renvoie en réserve un personnage de coût ≤ ' + m[3] + ' (' + (i + 1) + '/' + nw(m[2]) + ')' })) };
    if (/^target opponent \[exhausted resupplies\]$/.test(b)) return { k: 'oppResupply', ex: true };
    if (/^target opponent \[resupplies\]$/.test(b)) return { k: 'oppResupply' };
    if (/^you may target an opponent, they draw a card$/.test(b)) return { k: 'options', n: 1, opts: [{ label: 'L’adversaire pioche une carte', acts: [{ k: 'oppDraw', n: 1 }] }, { label: 'Non', acts: [] }] };
    if (/^exhaust a permanent you control$/.test(b)) return { k: 'choose', kind: 'myperm', act: { k: 'flag', f: 'ex' }, label: 'Épuise un de tes permanents' };
    if ((m = b.match(/^each ([a-z]+) and ([a-z]+) in your reserve gains (\d+) boosts?$/))) return { k: 'resBoost', subs: [SING(m[1]), SING(m[2])], n: +m[3] };
    if (/^starting with you, each player discards their reserve, then \[resupplies\]$/.test(b)) return { k: 'resetRes' };
    if ((m = b.match(/^you may target (?:a|another) character with base cost \{(\d+)\} or less[.,] it (switches expeditions|gains \[\[(anchored|asleep|fleeting)\]\])$/))) return { k: 'choose', kind: 'char', opt: true, max: +m[1], act: m[3] ? { k: 'flag', f: m[3] } : { k: 'switch' }, label: 'Choisis un personnage de coût ' + m[1] + ' ou moins' };
    if (/^(you may )?return another target character from your reserve to your hand$/.test(b)) return { k: 'choose', kind: 'myres', tf: 'CHARACTER', notSelf: true, opt: /^you may/.test(b), act: { k: 'toHand' }, label: 'Reprends un autre personnage de ta réserve' };
    if (/^exchange another card from your reserve with a card from your hand$/.test(b)) return { k: 'choose', kind: 'myres', notSelf: true, act: { k: 'toHand', then: [{ k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Choisis la carte de ta main à mettre en réserve' }] }, label: 'Choisis une autre carte de ta réserve à échanger' };
    if ((m = b.match(/^(you may )?give (\d+) boosts? to target character in an ascended expedition$/))) return { k: 'choose', kind: 'char', opt: !!m[1], ascOnly: true, act: { k: 'boost', n: +m[2] }, label: 'Choisis un personnage dans une expédition élevée' };
    if ((m = b.match(/^(you may )?target character with base cost \{(\d+)\} or less (switches expeditions|gains \[\[(anchored|asleep|fleeting)\]\])(?:, then gains \[\[(anchored|asleep|fleeting)\]\])?$/))) { const act = m[4] ? { k: 'flag', f: m[4] } : { k: 'switch' }; if (m[5]) act.then = [{ k: 'itFlag', f: m[5] }]; return { k: 'choose', kind: 'char', opt: !!m[1], max: +m[2], act, label: 'Choisis un personnage de coût ' + m[2] + ' ou moins' }; }
    if (/^target \[\[fleeting\]\] or \[\[boosted\]\] character gains \[\[anchored\]\]$/.test(b)) return { k: 'choose', kind: 'char', fb: true, act: { k: 'flag', f: 'anchored' }, label: 'Choisis un personnage fugace ou boosté qui devient ancré' };
    if (/^discard target non-companion token$/.test(b)) return { k: 'choose', kind: 'char', tokOnly: true, act: { k: 'discard' }, label: 'Choisis un jeton (pas un Compagnon) à défausser' };
    if ((m = b.match(/^target up to two expeditions and create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) token in each of them$/))) { const tok = { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] }; return { k: 'seq', distinct: true, list: [1, 2].map(i => ({ k: 'choose', kind: 'exp', opt: true, act: { k: 'token', tok }, label: 'Jeton ' + tok.n + ' ' + i + '/2 : quelle expédition ?' })) }; }
    if ((m = b.match(/^create (an?|two) \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) tokens? in (your other expedition|your companion expedition|your hero expedition|each of your expeditions)$/))) { const tok = { n: m[2].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[3], +m[4], +m[5]], type: m[6] }; const n = m[1] === 'two' ? 2 : 1; const where = /other/.test(m[7]) ? 'other' : /companion/.test(m[7]) ? 'C' : /hero/.test(m[7]) ? 'H' : 'both'; return { k: 'seq', list: Array(n).fill({ k: 'token', tok, where }) }; }
    if ((m = b.match(/^the next character you play this turn gains (\d+) boosts? and \[\[(asleep|anchored)\]\]$/))) return { k: 'seq', list: [{ k: 'nextBoost', t: 'character', n: +m[1] }, { k: 'nextFlag', f: m[2], max: null }] };
    if (/^\[resupply\], then \[resupply\] again$/.test(b)) return { k: 'seq', list: [{ k: 'resupply' }, { k: 'resupply' }] };
    if (/^each player \[resupplies\]$/.test(b)) return { k: 'seq', list: [{ k: 'resupply' }, { k: 'oppResupply' }] };
    if (/^target opponent may \[exhausted resupply\]$/.test(b)) return { k: 'oppMayResup', n: 1 };
    if (/^each player discards their hand, then draws three cards$/.test(b)) return { k: 'wheel', n: 3 };
    if (/^all characters you control switch expeditions$/.test(b)) return { k: 'allSwitch' };
    if ((m = b.match(/^(each other characters? you control gains?|characters you control gain|([a-z]+)s you control gain) (\d+) boosts?$/))) return { k: 'allBoost', n: +m[3], other: /other/.test(m[1]), sub: m[2] && !/^character/.test(m[2]) ? m[2] : null };
    if (/^expeditions can't move forward this day$/.test(b)) return { k: 'noMoveAll' };
    if (/^sacrifice two characters$/.test(b)) return { k: 'seq', list: [1, 2].map(() => ({ k: 'choose', kind: 'mychar', act: { k: 'discard', sac: true }, label: 'Sacrifie un de tes personnages' })) };
    if (/^return target character to its owner's hand$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'toHand' }, label: 'Choisis un personnage à renvoyer dans la main' };
    if (/^return target character or permanent to its owner's hand, then put me in your mana zone$/.test(b)) return { k: 'choose', kind: 'any', act: { k: 'toHand', then: [{ k: 'selfMana' }] }, label: 'Choisis une carte à renvoyer dans la main' };
    if (/^(you may )?put me in my owner's mana zone$/.test(b)) return /^you may/.test(b) ? { k: 'options', n: 1, opts: [{ label: 'Me mettre en mana', acts: [{ k: 'selfMana' }] }, { label: 'Non', acts: [] }] } : { k: 'selfMana' };
    if ((m = b.match(/^(you may )?return an? (spell|character|permanent) from your reserve to your hand$/))) return { k: 'choose', kind: 'myres', tf: m[2].toUpperCase(), opt: !!m[1], act: { k: 'toHand' }, label: 'Reprends un ' + ({ spell: 'sort', character: 'personnage', permanent: 'permanent' })[m[2]] + ' de ta réserve' };
    if (/^discard target exhausted card from a reserve$/.test(b)) return { k: 'choose', kind: 'reserve', exOnly: true, act: { k: 'discard' }, label: 'Choisis une carte épuisée en réserve à défausser' };
    if ((m = b.match(/^another target character in your reserve gains (\d+) boosts?$/))) return { k: 'choose', kind: 'myres', notSelf: true, tf: 'CHARACTER', act: { k: 'boost', n: +m[1] }, label: 'Choisis un autre personnage de ta réserve' };
    if ((m = b.match(/^discard a card from your (reserve|hand)$/))) return { k: 'choose', kind: m[1] === 'hand' ? 'hand' : 'myres', act: { k: 'discard' }, label: 'Défausse une carte de ta ' + (m[1] === 'hand' ? 'main' : 'réserve') };
    if ((m = b.match(/^exhaust a card in your reserve$/))) return { k: 'choose', kind: 'myres', act: { k: 'flag', f: 'ex' }, label: 'Épuise une carte de ta réserve' };
    if ((m = b.match(/^(?:you may )?exhaust target card in reserve$/))) return { k: 'choose', kind: 'reserve', opt: /^you may/.test(b), act: { k: 'flag', f: 'ex' }, label: 'Épuise une carte en réserve' };
    if ((m = b.match(/^put a card from your hand in reserve$/))) return { k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve' };
    if ((m = b.match(/^pay \{(\d+)\}$/))) return { k: 'payMana', n: +m[1] };
    if (/^exhaust me$/.test(b)) return { k: 'selfFlag', f: 'ex', v: true };
    if ((m = b.match(/^spend (\d+) counters? from a card you control or in your reserve$/))) return { k: 'chooseCtr', n: +m[1] };
    if ((m = b.match(/^you may give (\d+) boosts? to another target character in (\{[vmo]\})$/))) return { k: 'choose', kind: 'char', opt: true, notSelf: true, terr: m[2], act: { k: 'boost', n: +m[1] }, label: 'Choisis un autre personnage dans une région ' + m[2] };
    if ((m = b.match(/^target character gains (\d+) boosts?\. if it is \[\[asleep\]\], it gains \[\[anchored\]\] and loses \[\[asleep\]\]\.*$/))) return { k: 'choose', kind: 'char', act: { k: 'boost', n: +m[1], then: [{ k: 'wake' }] }, label: 'Choisis un personnage qui gagne ' + m[1] + ' boost(s)' };
    if ((m = b.match(/^up to (two|three) target characters gain (?:(\d+) boosts?|\[\[(fleeting|asleep|anchored)\]\])$/))) return { k: 'seq', list: Array.from({ length: nw(m[1]) }, (x, i) => ({ k: 'choose', kind: 'char', opt: true, act: m[2] ? { k: 'boost', n: +m[2] } : { k: 'flag', f: m[3] }, label: 'Choisis un personnage (' + (i + 1) + '/' + nw(m[1]) + ')' })) };
    if ((m = b.match(/^you may give target character (\d+) boosts?$/))) return { k: 'choose', kind: 'char', opt: true, act: { k: 'boost', n: +m[1] }, label: 'Choisis un personnage qui gagne ' + m[1] + ' boost(s)' };
    if ((m = b.match(/^target character gains (\d+) boosts? per (.+)$/)) && perKnown(m[2])) return { k: 'choosePer', n: +m[1], per: m[2] };
    if ((m = b.match(/^(you may )?(?:have )?(me|target character) switch expeditions$/))) return m[2] === 'me' ? (m[1] ? { k: 'options', n: 1, opts: [{ label: 'Changer d’expédition', acts: [{ k: 'selfSwitch' }] }, { label: 'Non', acts: [] }] } : { k: 'selfSwitch' }) : { k: 'choose', kind: 'char', opt: !!m[1], act: { k: 'switch' }, label: 'Choisis un personnage qui change d’expédition' };
    if (/^that character switches expeditions$/.test(b)) return { k: 'itSwitch' };
    if (/^my expedition moves backwards one region$/.test(b)) return { k: 'myExpBack' };
    if (/^(both of your expeditions \[ascend\])$/.test(b)) return { k: 'seq', list: [{ k: 'ascend', e: 'H' }, { k: 'ascend', e: 'C' }] };
    if (/^target player becomes first player$/.test(b)) return { k: 'options', n: 1, opts: [{ label: 'Je reste premier joueur', acts: [{ k: 'setFirst', rel: 0 }] }, { label: 'L’adversaire devient premier joueur', acts: [{ k: 'setFirst', rel: 1 }] }] };
    if ((m = b.match(/^create (two|three) \[(aerolith|manaseed)\] tokens in your landmarks$/))) return { k: 'seq', list: Array(nw(m[1])).fill({ k: 'lmToken', n: m[2] === 'aerolith' ? 'Aerolith' : 'Manaseed' }) };
    if (/^discard your hand$/.test(b)) return { k: 'discardHand' };
    if (/^target player puts a card from their hand in reserve$/.test(b)) return { k: 'options', n: 1, opts: [{ label: 'L’adversaire met une carte en réserve', acts: [{ k: 'chooseOpp', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve (effet adverse)' }] }, { label: 'Moi', acts: [{ k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve' }] }] };
    if (/^target character in expedition or in reserve loses all its boosts$/.test(b)) return { k: 'choose', kind: 'charres', act: { k: 'clearBoost' }, label: 'Choisis un personnage qui perd tous ses boosts' };
    if (/^(you may )?return target character( or permanent)? controlled by another player to its owner's hand$/.test(b)) return { k: 'choose', kind: 'oppany', opt: /^you may/.test(b), act: { k: 'toHand' }, label: 'Choisis une carte adverse à renvoyer dans la main' };
    if ((m = b.match(/^(you may )?return target character(?: facing me)? with (hand|base) cost \{(\d+)\} or less to its owner's hand$/))) return { k: 'choose', kind: 'char', opt: !!m[1], max: +m[3], act: { k: 'toHand' }, label: 'Choisis un personnage de coût ' + m[3] + ' ou moins à renvoyer dans la main' };
    if ((m = b.match(/^(you may )?send to reserve target character with base cost \{(\d+)\} or less, then exhaust it$/))) return { k: 'choose', kind: 'char', opt: !!m[1], max: +m[2], act: { k: 'toReserve', then: [{ k: 'itFlagEx' }] }, label: 'Choisis un personnage de coût ' + m[2] + ' ou moins à renvoyer (épuisé) en réserve' };
    if (/^return another character from your reserve to your hand$/.test(b)) return { k: 'choose', kind: 'myres', notSelf: true, act: { k: 'toHand' }, label: 'Reprends un autre personnage de ta réserve en main' };
    if ((m = b.match(/^you may target another character with base cost \{(\d+)\} or less, it gains \[\[(anchored|asleep|fleeting)\]\]$/))) return { k: 'choose', kind: 'char', opt: true, notSelf: true, max: +m[1], act: { k: 'flag', f: m[2] }, label: 'Choisis un autre personnage (coût ≤ ' + m[1] + ')' };
    if ((m = b.match(/^create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\](?: (.+?) token)? in a companion expedition$/))) return { k: 'token', tok: { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] || '' }, where: 'C' };
    if ((m = b.match(/^you may ready target permanent in play or target card in reserve$/))) return { k: 'choose', kind: 'readyable', opt: true, act: { k: 'flag', f: 'ex', v: false, ready: true }, label: 'Choisis une carte à redresser' };
    // « Vous pouvez payer {1} et dépenser 1 de mes compteurs Kélon pour… » (ex. Hub des Scarabots) : proposé en Oui / Non
    if ((m = b.match(/^you may pay \{(\d+)\} and spend (\w+) of my ([a-z]+) counters? to (.+)$/))) { const then = parseBody(m[4]); if (then) return { k: 'options', n: 1, opts: [{ label: 'Oui : payer ' + m[1] + ' et dépenser ' + nw(m[2]) + ' compteur' + (nw(m[2]) > 1 ? 's ' : ' ') + m[3].charAt(0).toUpperCase() + m[3].slice(1), acts: [{ k: 'payCtr', n: +m[1], c: nw(m[2]), name: m[3], then: Array.isArray(then) ? then : [then] }] }, { label: 'Non', acts: [] }] }; }
    if ((m = b.match(/^you may pay \{(\d+)\} to draw a card$/))) return { k: 'options', n: 1, opts: [{ label: 'Payer ' + m[1] + ' pour piocher', acts: [{ k: 'payMana', n: +m[1], then: [{ k: 'draw', n: 1 }] }] }, { label: 'Non', acts: [] }] };
    if ((m = b.match(/^each (other )?character gains \[\[(fleeting|asleep|anchored)\]\]$/))) return { k: 'eachFlag', other: !!m[1], f: m[2] };
    if (/^(you may )?\[augment\] target card in play or in reserve$/.test(b)) return { k: 'choose', kind: 'augm', opt: /^you may/.test(b), act: { k: 'augment' }, label: 'Augmente une carte (+1 de chaque type de compteur)' };
    if (/^\[augment\] any number of target cards in play or in reserve$/.test(b)) return { k: 'seq', list: [1, 2, 3, 4, 5, 6].map(i => ({ k: 'choose', kind: 'augm', opt: true, act: { k: 'augment' }, label: 'Augmente une carte (' + i + ') — « Rien » pour arrêter' })) };
    if ((m = b.match(/^you may target another character, it loses \[\[fleeting\]\] and gains (\d+) boosts?$/))) return { k: 'choose', kind: 'char', opt: true, notSelf: true, act: { k: 'noop', then: [{ k: 'itUnflag', f: 'fleeting' }, { k: 'itBoost', n: +m[1] }] }, label: 'Choisis un autre personnage : il perd fugace et gagne ' + m[1] + ' boost(s)' };
    if (/^exchange target card from your reserve with a card from your hand$/.test(b)) return { k: 'choose', kind: 'myres', act: { k: 'toHand', then: [{ k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Choisis la carte de ta main à mettre en réserve' }] }, label: 'Choisis la carte de ta réserve à échanger' };
    if ((m = b.match(/^send to reserve target character with no statistic over (\d+)$/))) return { k: 'choose', kind: 'char', maxStat: +m[1], act: { k: 'toReserve' }, label: 'Choisis un personnage sans statistique supérieure à ' + m[1] };
    if (/^send to reserve target character with hand cost \{x\} or less, where x is the number of characters you control$/.test(b)) return { k: 'chooseDyn', per: 'character you control', kind: 'char', act: { k: 'toReserve' }, label: 'Choisis un personnage à renvoyer en réserve (coût ≤ nombre de tes personnages)' };
    if ((m = b.match(/^i gain (\d+) boosts? per character target opponent controls$/))) return { k: 'boostPer', n: +m[1], per: 'character target opponent controls' };
    if ((m = b.match(/^remove (up to )?(\d+) counters? from target card in play or in reserve$/))) return { k: 'choose', kind: 'anyres', act: { k: 'rmCtr', n: +m[2] }, label: 'Choisis une carte dont retirer ' + m[2] + ' compteur(s)' };
    if (/^discard all other cards in play and in reserve$/.test(b)) return { k: 'wipe' };
    if ((m = b.match(/^create (two|three) \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) tokens, distributed as you choose among any number of target expeditions$/))) { const tok = { n: m[2].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[3], +m[4], +m[5]], type: m[6] }; const n = nw(m[1]); return { k: 'seq', list: Array.from({ length: n }, (x, i) => ({ k: 'choose', kind: 'exp', act: { k: 'token', tok }, label: 'Jeton ' + tok.n + ' ' + (i + 1) + '/' + n + ' : dans quelle expédition ?' })) }; }
    if ((m = b.match(/^i gain (\d+) boosts? per other character in my expedition, then send them all to reserve$/))) return { k: 'seq', list: [{ k: 'boostPer', n: +m[1], per: 'other character in my expedition' }, { k: 'othersToReserve' }] };
    if (/^you may target an opponent, they draw a card\. if you do, i gain \[\[anchored\]\]$/.test(b)) return { k: 'options', n: 1, opts: [{ label: 'L’adversaire pioche, je deviens ancré', acts: [{ k: 'oppDraw', n: 1 }, { k: 'selfFlag', f: 'anchored', v: true }] }, { label: 'Non', acts: [] }] };
    if ((m = b.match(/^we both gain (\d+) boosts?$/))) return { k: 'seq', list: [{ k: 'itBoost', n: +m[1] }, { k: 'selfBoostN', n: +m[1] }] };
    if ((m = b.match(/^i lose (\d+) boosts?$/))) return { k: 'selfBoostN', n: -m[1] };
    b = b.replace(/, otherwise /, '. otherwise, ').replace(/^you may discard one card/, 'you may discard a card').replace(/^you may give me (\d+) boosts?/, 'you may have me gain $1 boost');
    if ((m = b.match(/^if (.+?), (.+?)(?:\. otherwise, (.+))?$/)) && condKnown(m[1])) { const t = parseBody(m[2]); const o = m[3] ? parseBody(m[3]) : []; if (t && o) return { k: 'if', c: m[1], t, o }; }
    if ((m = b.match(/^unless (.+?), (.+)$/)) && condKnown(m[1])) { const t = parseBody(m[2]); if (t) return { k: 'if', c: m[1], t: [], o: t }; }
    if ((m = b.match(/^(.+?) unless (.+)$/)) && condKnown(m[2])) { const t = parseBody(m[1]); if (t) return { k: 'if', c: m[2], t: [], o: t }; }
    if ((m = b.match(/^i gain (\d+) boosts? per (.+?)(?:, up to a max of (\d+))?$/)) && perKnown(m[2])) return { k: 'boostPer', n: +m[1], per: m[2], max: m[3] ? +m[3] : null };
    if (/^\[resupply\]$/.test(b)) return { k: 'resupply' };
    if ((m = b.match(/^i gain (\w+) ([a-z]+) counters?$/)) && !/boost/.test(m[2])) return { k: 'ctr', n: nw(m[1]), name: m[2] };
    if ((m = b.match(/^i gain (\w+) ([a-z]+) counters? per (.+)$/)) && perKnown(m[3])) return { k: 'ctr', n: nw(m[1]), name: m[2], per: m[3] };
    if (/^(put me in|send me to) reserve$/.test(b)) return { k: 'selfReserve' };
    if (/^sacrifice me$/.test(b)) return { k: 'selfDiscard' };
    if ((m = b.match(/^(?:you may )?discard target (character or permanent|character)(?: in play or in reserve)?$/))) return { k: 'choose', kind: /in play or in reserve/.test(b) ? 'charres' : (m[1] === 'character' ? 'char' : 'any'), opt: /^you may/.test(b), act: { k: 'discard' }, label: 'Choisis une cible à défausser' };
    if (/^discard up to two targets, characters or permanents$/.test(b)) return { k: 'seq', distinct: true, list: [1, 2].map(i => ({ k: 'choose', kind: 'any', opt: true, act: { k: 'discard' }, label: 'Choisis une cible à défausser (' + i + '/2)' })) };
    if ((m = b.match(/^(you may )?send to reserve target character with hand cost \{(\d+)\} or more$/))) return { k: 'choose', kind: 'char', opt: !!m[1], min: +m[2], act: { k: 'toReserve' }, label: 'Choisis un personnage de coût ' + m[2] + ' ou plus à renvoyer en réserve' };
    if ((m = b.match(/^(you may )?discard target permanent with hand cost \{(\d+)\} or more$/))) return { k: 'choose', kind: 'perm', opt: !!m[1], min: +m[2], act: { k: 'discard' }, label: 'Choisis un permanent de coût ' + m[2] + ' ou plus à défausser' };
    if ((m = b.match(/^(another )?target character( in my expedition)? loses \[\[(fleeting|anchored|asleep)\]\]$/))) return { k: 'choose', kind: m[2] ? 'ownchar' : 'char', notSelf: !!m[1], act: { k: 'unflag', f: m[3] }, label: 'Choisis un personnage qui perd ' + ({ anchored: 'ancré', asleep: 'endormi', fleeting: 'fugace' })[m[3]] };
    if ((m = b.match(/^target character in reserve gains (\d+) boosts?$/))) return { k: 'choose', kind: 'reschar', act: { k: 'boost', n: +m[1] }, label: 'Choisis un personnage en réserve qui gagne ' + m[1] + ' boost(s)' };
    if ((m = b.match(/^create (two|three|four) \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) tokens in (target expedition|my expedition)$/))) { const tok = { n: m[2].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[3], +m[4], +m[5]], type: m[6] }; const n = nw(m[1]); if (m[7] === 'my expedition') return { k: 'seq', list: Array.from({ length: n }, () => ({ k: 'token', tok, where: 'mine' })) }; return { k: 'choose', kind: 'exp', act: { k: 'token', tok, count: n }, label: 'Dans quelle expédition créer ' + n + ' jetons ' + tok.n + ' ?' }; }
    if ((m = b.match(/^exhaust up to (two|three) (?:target )?cards in reserve$/))) return { k: 'seq', distinct: true, list: Array.from({ length: nw(m[1]) }, (x, i) => ({ k: 'choose', kind: 'reserve', opt: true, act: { k: 'flag', f: 'ex' }, label: 'Choisis une carte en réserve à épuiser (' + (i + 1) + '/' + nw(m[1]) + ')' })) };
    if (/^each player sacrifices a character$/.test(b)) return { k: 'seq', list: [{ k: 'choose', kind: 'mychar', act: { k: 'discard', sac: true }, label: 'Sacrifie un de tes personnages' }, { k: 'chooseOpp', kind: 'mychar', act: { k: 'discard', sac: true }, label: 'Sacrifie un de tes personnages (effet adverse)' }] };
    if (/^target player sacrifices a character$/.test(b)) return { k: 'options', n: 1, opts: [{ label: 'L’adversaire sacrifie un personnage', acts: [{ k: 'chooseOpp', kind: 'mychar', act: { k: 'discard', sac: true }, label: 'Sacrifie un de tes personnages (effet adverse)' }] }, { label: 'Je sacrifie un personnage', acts: [{ k: 'choose', kind: 'mychar', act: { k: 'discard', sac: true }, label: 'Sacrifie un de tes personnages' }] }] };
    if (/^put target character or permanent in its owner's mana zone$/.test(b)) return { k: 'choose', kind: 'any', act: { k: 'toMana' }, label: 'Choisis une carte en jeu à mettre dans le mana de son propriétaire' };
    if (/^send to reserve each character from target expedition, then exhaust them$/.test(b)) return { k: 'choose', kind: 'anyexp', act: { k: 'expToReserve', ex: true }, label: 'Quelle expédition renvoyer en réserve ?' };
    if (/^target expedition can't move forward this day$/.test(b)) return { k: 'choose', kind: 'anyexp', act: { k: 'noMove' }, label: 'Quelle expédition ne pourra pas avancer aujourd’hui ?' };
    if ((m = b.match(/^sacrifice a (permanent|character)$/))) return { k: 'choose', kind: m[1] === 'permanent' ? 'myperm' : 'mychar', act: { k: 'discard', sac: true }, label: 'Sacrifie un de tes ' + (m[1] === 'permanent' ? 'permanents' : 'personnages') };
    if ((m = b.match(/^discard another card from your reserve$/))) return { k: 'choose', kind: 'myres', notSelf: true, act: { k: 'discard' }, label: 'Défausse une autre carte de ta réserve' };
    if ((m = b.match(/^you may spend (\w+) of my boosts to ready (\w+) mana orbs?$/))) return { k: 'choose', kind: 'yesno', act: { k: 'spendBoostMana', n: nw(m[1]), r: nw(m[2]) }, label: 'Dépenser ' + nw(m[1]) + ' boost(s) pour redresser ' + nw(m[2]) + ' mana ?' };
    if (/^ready all cards in your reserve$/.test(b)) return { k: 'readyRes' };
    if ((m = b.match(/^all characters you control gain (\d+) boosts?$/))) return { k: 'allBoost', n: +m[1] };
    if (/^return a card from your reserve to your hand$/.test(b)) return { k: 'choose', kind: 'myres', act: { k: 'toHand' }, label: 'Reprends une carte de ta réserve en main' };
    if ((m = b.match(/^it gains \[\[(anchored|asleep|fleeting)\]\]$/))) return { k: 'itFlag', f: m[1] };
    if (/^exhaust me$/.test(b)) return { k: 'selfFlag', f: 'ex', v: true };
    if (/^\[after you\]$/.test(b)) return { k: 'afterYou' };
    if ((m = b.match(/^create an? \[(aerolith|manaseed)\] token in target player's landmarks$/))) { const n = m[1] === 'aerolith' ? 'Aerolith' : 'Manaseed'; return { k: 'options', n: 1, opts: [{ label: 'Dans tes repères', acts: [{ k: 'lmToken', n }] }, { label: 'Dans les repères adverses', acts: [{ k: 'lmTokenOpp', n }] }] }; }
    if ((m = b.match(/^create an? \[(aerolith|manaseed)\] token in each player's landmarks$/))) { const n = m[1] === 'aerolith' ? 'Aerolith' : 'Manaseed'; return { k: 'seq', list: [{ k: 'lmToken', n }, { k: 'lmTokenOpp', n }] }; }
    if ((m = b.match(/^target character you control(?: with hand cost \{(\d+)\} or less)? gains \[\[?(anchored|asleep|fleeting)\]?\]$/))) return { k: 'choose', kind: 'mychar', max: m[1] ? +m[1] : null, act: { k: 'flag', f: m[2] }, label: 'Choisis un de tes personnages qui devient ' + ({ anchored: 'ancré', asleep: 'endormi', fleeting: 'fugace' })[m[2]] };
    if ((m = b.match(/^target character you control gains (\d+) boosts?$/))) return { k: 'choose', kind: 'mychar', act: { k: 'boost', n: +m[1] }, label: 'Choisis un de tes personnages qui gagne ' + m[1] + ' boost(s)' };
    if ((m = b.match(/^distribute (\w+) boosts? among (?:any|up to \w+) target characters?(?: in play or in reserve)?$/))) { const n = nw(m[1]); return { k: 'seq', list: Array.from({ length: n }, (x, i) => ({ k: 'choose', kind: 'charres', act: { k: 'boost', n: 1 }, label: 'Répartis tes boosts : choisis un personnage (' + (i + 1) + '/' + n + ')' })) }; }
    if ((m = b.match(/^target character in play or in reserve gains (\d+) boosts?$/))) return { k: 'choose', kind: 'charres', act: { k: 'boost', n: +m[1] }, label: 'Choisis un personnage (en jeu ou en réserve) qui gagne ' + m[1] + ' boost(s)' };
    if ((m = b.match(/^each character in target expedition gains (\d+) boosts?$/))) return { k: 'choose', kind: 'exp', act: { k: 'expBoost', n: +m[1] }, label: 'Quelle expédition reçoit ' + m[1] + ' boost(s) par personnage ?' };
    if ((m = b.match(/^each character in my expedition gains (\d+) boosts?$/))) return { k: 'expBoostMine', n: +m[1] };
    if ((m = b.match(/^up to (two|three) target characters each gain (\d+) boosts?$/))) return { k: 'seq', distinct: true, list: Array.from({ length: nw(m[1]) }, (x, i) => ({ k: 'choose', kind: 'char', opt: true, act: { k: 'boost', n: +m[2] }, label: 'Choisis un personnage qui gagne ' + m[2] + ' boost(s) (' + (i + 1) + '/' + nw(m[1]) + ')' })) };
    if (/^(you may )?put a card from your reserve in your mana zone$/.test(b)) return { k: 'choose', kind: 'myres', opt: /^you may/.test(b), act: { k: 'toMana' }, label: 'Choisis une carte de ta réserve à mettre en mana' };
    if ((m = b.match(/^create an? \[(.+?) (\d+)\/(\d+)\/(\d+)\](?: (.+?) token)? in a hero expedition$/))) return { k: 'token', tok: { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] || '' }, where: 'H' };
    if (/^draw a card, then put a card from your hand in reserve$/.test(b)) return { k: 'seq', list: [{ k: 'draw', n: 1 }, { k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve' }] };
    if (/^each of your expeditions \[ascends\]$/.test(b)) return { k: 'seq', list: [{ k: 'ascend', e: 'H' }, { k: 'ascend', e: 'C' }] };
    if (/^(you may )?return another card from your reserve to your hand$/.test(b)) return { k: 'choose', kind: 'myres', opt: /^you may/.test(b), notSelf: true, act: { k: 'toHand' }, label: 'Choisis une autre carte de ta réserve à reprendre en main' };
    if (/^discard target \[\[fleeting\]\], \[\[anchored\]\] or \[\[asleep\]\] character$/.test(b)) return { k: 'choose', kind: 'char', status: true, act: { k: 'discard' }, label: 'Choisis un personnage fugace, ancré ou endormi à défausser' };
    if (/^the next spell you play this turn loses \[\[fleeting\]\]$/.test(b)) return { k: 'noFleet' };
    if ((m = b.match(/^the next character(?: with base cost \{(\d+)\} or less)? you play this turn gains \[\[(anchored|asleep)\]\]$/))) return { k: 'nextFlag', f: m[2], max: m[1] ? +m[1] : null };
    if ((m = b.match(/^\[sabotage\] after rest$/))) return { k: 'afterRest', act: { k: 'choose', kind: 'reserve', opt: true, act: { k: 'discard' }, label: 'Sabotage (après le repos) : choisis une carte dans une réserve' } };
    if (/^\[exhausted resupply\]$/.test(b)) return { k: 'resupply', ex: true };
    if ((m = b.match(/^i gain \[\[?(anchored|asleep|fleeting)\]?\]$/))) return { k: 'selfFlag', f: m[1], v: true };
    if ((m = b.match(/^i lose \[\[?(anchored|asleep|fleeting)\]?\]$/))) return { k: 'selfFlag', f: m[1], v: false };
    if ((m = b.match(/^i gain (\d+) boosts?(?:, up to a max of (\d+))?$/))) return { k: 'selfBoost', n: +m[1], max: m[2] ? +m[2] : null };
    if ((m = b.match(/^it gains (\d+) boosts?$/))) return { k: 'itBoost', n: +m[1] };
    if (/^my expedition moves forward one region$/.test(b)) return { k: 'myExpFwd' };
    if ((m = b.match(/^draw (a|an|one|two|three|four|\d+) cards?$/))) return { k: 'draw', n: NUMW[m[1]] || +m[1] };
    if (/^\[sabotage\]$/.test(b)) return { k: 'choose', kind: 'reserve', opt: true, act: { k: 'discard' }, label: 'Sabotage : choisis une carte dans une réserve à défausser' };
    if ((m = b.match(/^target character (?:with hand cost \{(\d+)\} or less )?gains (\d+) boosts?$/))) return { k: 'choose', kind: 'char', max: m[1] ? +m[1] : null, act: { k: 'boost', n: +m[2] }, label: 'Choisis un personnage qui gagne ' + m[2] + ' boost(s)' + (m[1] ? ' (coût de main ' + m[1] + ' ou moins)' : '') };
    if ((m = b.match(/^target character (?:with hand cost \{(\d+)\} or less )?gains \[\[?(anchored|asleep|fleeting)\]?\]$/))) return { k: 'choose', kind: 'char', max: m[1] ? +m[1] : null, act: { k: 'flag', f: m[2] }, label: 'Choisis un personnage qui devient ' + ({ anchored: 'ancré', asleep: 'endormi', fleeting: 'fugace' })[m[2]] + (m[1] ? ' (coût de main ' + m[1] + ' ou moins)' : '') };
    if ((m = b.match(/^pay \{(\d+)\} less for the next (character|spell|permanent|card) you play this (?:turn|afternoon), down to a minimum of \{(\d+)\}$/))) return { k: 'disc', t: m[2], n: +m[1], min: +m[3] };
    if (/^exhaust target card in reserve$/.test(b)) return { k: 'choose', kind: 'reserve', act: { k: 'flag', f: 'ex' }, label: 'Choisis une carte en réserve à épuiser' };
    if (/^send target character to reserve$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'toReserve' }, label: 'Choisis un personnage à renvoyer en réserve' };
    if ((m = b.match(/^create (?:a|an) \[(.+?) (\d+)\/(\d+)\/(\d+)\] (.+?) token in (target expedition|my expedition|each of your expeditions)$/))) {
      const tok = { n: m[1].replace(/\b\w/g, c => c.toUpperCase()), p: [+m[2], +m[3], +m[4]], type: m[5] };
      if (m[6] === 'target expedition') return { k: 'choose', kind: 'exp', act: { k: 'token', tok }, label: 'Dans quelle expédition créer le jeton ' + tok.n + ' ?' };
      return { k: 'token', tok, where: m[6] === 'my expedition' ? 'mine' : 'both' };
    }
    if ((m = b.match(/^(you may )?send (?:to reserve )?target character(?: with hand cost \{(\d+)\} or less)?(?: to reserve)?$/))) return { k: 'choose', kind: 'char', opt: !!m[1], max: m[2] ? +m[2] : null, act: { k: 'toReserve' }, label: 'Choisis un personnage à renvoyer en réserve' + (m[2] ? ' (coût de main ' + m[2] + ' ou moins)' : '') };
    if (/^each player draws a card$/.test(b)) return { k: 'drawAll', n: 1 };
    if (/^target opponent draws a card$/.test(b)) return { k: 'drawOpp', n: 1 };
    if (/^put a card from your hand in reserve$/.test(b)) return { k: 'choose', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve' };
    if (/^draw a card, then discard a card from your hand$/.test(b)) return { k: 'seq', list: [{ k: 'draw', n: 1 }, { k: 'choose', kind: 'hand', act: { k: 'discard' }, label: 'Défausse une carte de ta main' }] };
    if (/^target opponent discards a card from their hand$/.test(b)) return { k: 'chooseOpp', kind: 'hand', act: { k: 'discard' }, label: 'Défausse une carte de ta main (effet adverse)' };
    if (/^send me to reserve$/.test(b)) return { k: 'selfReserve' };
    if ((m = b.match(/^target character in my expedition gains (\d+) boosts?$/))) return { k: 'choose', kind: 'char', act: { k: 'boost', n: +m[1] }, label: 'Choisis un personnage de cette expédition qui gagne ' + m[1] + ' boost(s)' };
    if ((m = b.match(/^you may have me gain \[\[?(asleep|fleeting|anchored)\]?\]$/))) return { k: 'choose', kind: 'yesno', act: { k: 'selfFlag', f: m[1], v: true }, label: 'Veux-tu que cette carte devienne ' + ({ anchored: 'ancrée', asleep: 'endormie', fleeting: 'fugace' })[m[1]] + ' ?' };
    if (/^each player puts the top card of their deck in their mana zone$/.test(b)) return { k: 'manaAll' };
    if (/^put the top card of your deck in your mana zone$/.test(b)) return { k: 'manaTop' };
    if ((m = b.match(/^the next (card|character|spell|permanent) you play this (?:turn|afternoon) costs \{(\d+)\} less$/))) return { k: 'disc', t: m[1], n: +m[2] };
    if ((m = b.match(/^the next (card|character|spell|permanent) you play this (?:turn|afternoon) gains (\d+) boosts?$/))) return { k: 'nextBoost', t: m[1], n: +m[2] };
    if ((m = b.match(/^(?:you may )?discard target permanent(?: with hand cost \{(\d+)\} or less)?$/))) return { k: 'choose', kind: 'perm', opt: /^you may/.test(b), max: m[1] ? +m[1] : null, act: { k: 'discard' }, label: 'Choisis un permanent à défausser' + (m[1] ? ' (coût de main ' + m[1] + ' ou moins)' : '') };
    if (/^send target character to reserve, then exhaust it$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'toReserve', ex: true }, label: 'Choisis un personnage à renvoyer en réserve (il sera épuisé)' };
    if (/^return target character or permanent to the top of its owner's deck$/.test(b)) return { k: 'choose', kind: 'any', act: { k: 'toDeck' }, label: 'Choisis un personnage ou un permanent à remettre sur le dessus du deck de son propriétaire' };
    if (/^sacrifice a character in my expedition$/.test(b)) return { k: 'choose', kind: 'ownchar', act: { k: 'discard', sac: true }, label: 'Sacrifie un personnage de ton expédition' };
    if (/^your opponent's expedition facing me moves backwards one region$/.test(b)) return { k: 'oppBack' };
    if (/^target expedition \[ascends\]$/.test(b)) return { k: 'choose', kind: 'exp', act: { k: 'ascend' }, label: 'Quelle expédition s’élève (elle avance aussi en cas d’égalité ce soir) ?' };
    if (/^my expedition \[ascends\]$/.test(b)) return { k: 'ascendMine' };
    if ((m = b.match(/^create an? \[(aerolith|manaseed)\] token in your landmarks$/))) return { k: 'lmToken', n: m[1] === 'aerolith' ? 'Aerolith' : 'Manaseed' };
    if (/^(you may )?exhaust target card in reserve$/.test(b)) return { k: 'choose', kind: 'reserve', opt: /^you may/.test(b), act: { k: 'flag', f: 'ex' }, label: 'Choisis une carte en réserve à épuiser' };
    if ((m = b.match(/^you may have target character gain \[\[?(anchored|asleep|fleeting)\]?\]$/))) return { k: 'choose', kind: 'char', opt: true, act: { k: 'flag', f: m[1] }, label: 'Tu peux choisir un personnage qui devient ' + ({ anchored: 'ancré', asleep: 'endormi', fleeting: 'fugace' })[m[1]] };
    if (/^target expedition moves forward one region$/.test(b)) return { k: 'choose', kind: 'exp', act: { k: 'expFwd' }, label: 'Quelle expédition avance d’une région ?' };
    if (/^target opponent \[resupplies\]$/.test(b)) return { k: 'oppResupply' };
    if (/^discard target character$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'discard' }, label: 'Choisis un personnage à défausser' };
    if ((m = b.match(/^(you may )?send to reserve target character with base cost \{(\d+)\} or less$/))) return { k: 'choose', kind: 'char', opt: !!m[1], max: +m[2], act: { k: 'toReserve' }, label: 'Choisis un personnage à renvoyer en réserve (coût ' + m[2] + ' ou moins)' };
    if (/^target character switches expeditions$/.test(b)) return { k: 'choose', kind: 'char', act: { k: 'switch' }, label: 'Choisis un personnage qui change d’expédition' };
    if ((m = b.match(/^return target character or permanent(?: with hand cost \{(\d+)\} or less)? to its owner's hand$/))) return { k: 'choose', kind: 'any', max: m[1] ? +m[1] : null, act: { k: 'toHand' }, label: 'Choisis une carte en jeu à renvoyer dans la main de son propriétaire' + (m[1] ? ' (coût ' + m[1] + ' ou moins)' : '') };
    if ((m = b.match(/^create an? \[(aerolith|manaseed)\] token in target opponent's landmarks$/))) return { k: 'lmTokenOpp', n: m[1] === 'aerolith' ? 'Aerolith' : 'Manaseed' };
    if (/^you may put a card from your hand in reserve$/.test(b)) return { k: 'choose', kind: 'hand', opt: true, act: { k: 'toReserve' }, label: 'Tu peux mettre une carte de ta main en réserve' };
    if (/^you may put a card from your hand in reserve to draw a card$/.test(b)) return { k: 'choose', kind: 'hand', opt: true, act: { k: 'toReserve', then: { k: 'draw', n: 1 } }, label: 'Tu peux mettre une carte de ta main en réserve pour piocher une carte' };
    return null;
  }
  function parseBodyOld(body) {
    const rb = body.toLowerCase().replace(/\u00a0/g, ' ').replace(/\s*\([^)]*\)/g, '').trim();
    let rv = rb.match(/^(?:if i'm \[\[boosted\]\], )?reveal the top card of your deck\.((?:\s*if it's an? [^.]+?, (?:draw it|put it in reserve)\.)+)(?:\s*otherwise, discard it\.?)?$/);
    if (rv) { const rules = []; const re = /if it's an? ([^.]+?), (draw it|put it in reserve)/g; let q; while ((q = re.exec(rv[1]))) rules.push({ t: q[1], d: q[2] === 'draw it' ? 'hand' : 'reserve' }); const act = { k: 'revealTop', rules, other: /otherwise, discard it/.test(rb) ? 'discard' : 'deck' }; if (/^if i'm \[\[boosted\]\]/.test(rb)) return [{ k: 'if', c: "i'm boosted", t: [act], o: [] }]; return [act]; }
    let tm = rb.match(/^(?:you may )?(?:roll a die, then )?target (?:a |another )?character( you control| in reserve| in play or in reserve)?(?:, then roll a die)?\.\s*(on a [^]*)$/);
    if (tm) { const d = parseBody('roll a die. ' + tm[2]); if (d) { const kind = tm[1] === ' you control' ? 'mychar' : tm[1] === ' in reserve' ? 'reschar' : tm[1] ? 'charres' : 'char'; return [{ k: 'choose', kind, notSelf: /another/.test(rb), act: { k: 'noop', then: d }, label: 'Choisis le personnage visé par le dé' }]; } }
    if (/^roll a die\. target character gains x boosts?, where x is the (?:final )?result\.?$/.test(rb)) return [{ k: 'diceX' }];
    if (/^roll a die\./.test(rb)) {
      const outs = []; const re = /on a (\d)(\+|-(\d))?[,:] ([^]*?)(?=\.\s*on a \d|\.?$)/g; let mm;
      while ((mm = re.exec(rb.replace(/^roll a die\.\s*/, '')))) { const lo = +mm[1], hi = mm[2] === '+' ? 6 : mm[3] ? +mm[3] : lo; const acts = parseBody(mm[4]); if (!acts) return null; outs.push({ lo, hi, acts }); }
      if (outs.length) return [{ k: 'dice', outs }];
    }
    if (/^if .+\. otherwise, /i.test(body.trim())) { const one = parseAction(body); if (one) return [one]; }
    const lb = body.replace(/\u00a0/g, ' ').replace(/\s*\([^)]*\)/g, '').replace(/\[\]/g, '').replace(/\bIf you do:\s*/gi, 'If you do, ').replace(/^(If [^:,.]+):\s*/i, '$1, ').replace(/\.\s+(If [^:,.]+):\s*/gi, '. $1, ').trim();
    const dm = lb.toLowerCase().match(/^(.+?),? then,? (roll a die\..*)$/); if (dm && !/^roll a die/.test(dm[1])) { const a1 = parseBody(dm[1]), a2 = parseBody(dm[2]); if (a1 && a2) return a1.concat(a2); }
    let lbn = lb.toLowerCase().replace(/\.\s+then, /, '. ').replace(/^(you may target (?:another|a) character[^.]*)\. it /, '$1, it ').replace(/^you may discard one card/, 'you may discard a card').replace(/^you may give me (\d+) boosts?/, 'you may have me gain $1 boost'); if (lbn !== lb.toLowerCase()) return parseBody(lbn);
    let my = lb.match(/^you may (.+?)(?:\.\s+if you do,\s+| to )(.+)$/i);
    if (my && !/^(target|choose|send|discard target|return target|have)/i.test(my[1]) || (my && /^have me /i.test(my[1]))) {
      const x = parseBody(my[1].replace(/^have me (gain|lose)/i, 'i $1')), y = parseBody(my[2]);
      if (x && y) {
        let acts;
        if (x.length === 1 && (x[0].k === 'choose' || x[0].k === 'payMana' || x[0].k === 'chooseCtr' || x[0].k === 'spendBoost')) { const f = Object.assign({}, x[0]); if (f.k === 'choose') { f.opt = false; f.act = Object.assign({}, f.act, { then: (f.act.then ? [].concat(f.act.then) : []).concat(y) }); } else f.then = (f.then || []).concat(y); acts = [f]; }
        else if (!x.some(a => a.k === 'choose')) acts = x.concat(y);
        if (acts) return [{ k: 'options', n: 1, ask: 1, opts: [{ label: 'Oui', acts }, { label: 'Non', acts: [] }] }];
      }
    }
    let mi = lb.match(/^(.*?)\.\s+if you do,\s+(.*)$/i);
    if (mi) { const first = parseBody(mi[1]); const rest = parseBody(mi[2]); if (first && rest && first.length === 1) { const f = first[0]; if (f.k === 'choose') { f.act = Object.assign({}, f.act, { then: rest }); f.opt = f.opt; return [f]; } if (f.k === 'yesnoWrap') return [f]; return [f].concat(rest); } }
    const one = parseAction(lb); if (one) return [one];
    const parts = lb.split(/\.\s+|,\s+then\s+/i).map(x => x.trim()).filter(Boolean);
    const acts = parts.map(parseAction);
    return acts.every(Boolean) ? acts : null;
  }
  // ---------- Groupes nominaux (« target Character with Base Cost {3} or less… ») ----------
  const SUBS = 'adventurer animal apprentice artist boon bureaucrat citizen companion conjuration construction corruption deity disruption dragon druid elemental engineer fairy feat gear landmark leviathan mage maneuver merchant messenger noble plant robot rogue scholar scientist site soldier song spirit titan trainer illusion'.split(' ');
  const TYW = { character: 'C', characters: 'C', permanent: 'P', permanents: 'P', spell: 'S', spells: 'S', card: '*', cards: '*', 'landmark permanent': 'L', 'landmark permanents': 'L', 'expedition permanent': 'E' };
  const PLAY = ['exp', 'lm'];
  // Renvoie { f, n, opt } : f = filtre, n = nombre de cibles, opt = facultatif. null si la phrase n'est pas comprise en entier.
  function np(x) {
    x = ' ' + x.trim().replace(/\s+/g, ' '); const f = {}, o = { f, n: 1, opt: false }; let m;
    const cut = re => { const k = x.match(re); if (k) x = ' ' + x.slice(k[0].length).trim(); return k; };
    if ((m = cut(/^ up to (one|two|three|four|five|six|eight|\d+)(?= )/))) { o.n = nw(m[1]); o.opt = true; }
    else if (cut(/^ any number of(?= )/)) { o.n = 12; o.opt = true; o.any = true; }
    else if ((m = cut(/^ (two|three|four)(?= (?:target|other|character|permanent|card))/))) o.n = nw(m[1]);
    for (let i = 0; i < 4; i++) { if (cut(/^ (?:another|other)(?= )/)) f.other = true; else if (cut(/^ targets?(?= )/)) o.tgt = true; else if (cut(/^ (?:an?|one|any|the|each|all)(?= )/)) { } else break; }
    // Adjectifs
    for (;;) {
      if ((m = cut(/^ ((?:\[\[(?:fleeting|anchored|asleep|boosted)\]\](?:, | or | and )?)+)(?= )/))) { f.st = m[1].match(/fleeting|anchored|asleep|boosted/g); continue; }
      if ((m = cut(/^ non-\[\[(fleeting|anchored|asleep|boosted)\]\]/)) || (m = cut(/^ non-(fleeting|anchored|asleep|boosted)(?= )/))) { (f.nst = f.nst || []).push(m[1]); continue; }
      if (cut(/^ non-companion(?= )/)) { f.nsub = ['companion']; continue; }
      if (cut(/^ non-token(?= )/)) { f.tok = false; continue; }
      if (cut(/^ non-illusion(?= )/)) { f.nsub = ['illusion']; continue; }
      if (cut(/^ exhausted(?= )/)) { f.ex = true; continue; }
      if (cut(/^ \[gigantic\](?= )/)) { f.gig = true; continue; }
      if (cut(/^ \[\[completed\]\](?= )/)) { f.done = true; continue; }
      if (cut(/^ token(?= (?:character|permanent))/)) { f.tok = true; continue; }
      break;
    }
    // Nom
    if (cut(/^ landmarks?(?! permanent)(?= |$)/)) { f.any = true; f.z = ['lm']; }
    else if ((m = cut(/^ (?:characters? or permanents?|characters? and permanents?|targets?, characters or permanents)(?= |$)/))) f.ty = 'CP';
    else if (cut(/^ character or expedition permanent(?= |$)/)) f.ty = 'CE';
    else if ((m = cut(/^ (landmark permanents?|expedition permanent|characters?|permanents?|spells?|cards?)(?= |$)/))) { if (TYW[m[1]] !== '*') f.ty = TYW[m[1]]; else f.any = true; }
    else if (cut(/^ tokens?(?= |$)/)) f.tok = true;
    else if ((m = cut(/^ ([a-z]+?s?)(?: (?:or|and) ([a-z]+?s?))?(?= |$)/))) {
      const a = SING(m[1]), b = m[2] && SING(m[2]);
      if (SUBS.includes(a) && (!b || SUBS.includes(b) || TYW[b])) { f.sub = [a]; if (b && SUBS.includes(b)) f.sub.push(b); else if (b) f.ortype = TYW[b]; }
      else return null;
    } else return null;
    // Compléments
    let inPlay = false;
    while (x.trim()) {
      if ((m = cut(/^ (?:in play or in (?:a |any )?reserve|in expedition or in reserve)(?= |$)/))) f.z = f.ty === 'C' || f.sub ? ['exp', 'reserve'] : ['exp', 'lm', 'reserve'];
      else if (cut(/^ in play(?= |$)/)) inPlay = true;
      else if (cut(/^ (?:in|from) your hand or (?:in |from )?your reserve(?= |$)/)) { f.z = ['hand', 'reserve']; f.who = 'me'; }
      else if (cut(/^ (?:in|from) your hand(?= |$)/)) { f.z = ['hand']; f.who = 'me'; }
      else if (cut(/^ (?:in|from) your expeditions or (?:in )?your reserve(?= |$)/)) { f.z = ['exp', 'reserve']; f.who = 'me'; }
      else if (cut(/^ (?:in|from) your reserve(?= |$)/)) { f.z = ['reserve']; f.who = 'me'; }
      else if (cut(/^ (?:in|from) (?:an opponent's|your opponent's|target opponent's|another player's) reserve(?= |$)/)) { f.z = ['reserve']; f.who = 'opp'; }
      else if (cut(/^ (?:in|from) (?:a |any |each |any player's )?reserve(?= |$)/)) f.z = ['reserve'];
      else if (cut(/^ in your landmarks(?= |$)/)) { f.z = ['lm']; f.who = 'me'; }
      else if (cut(/^ in your expeditions(?= |$)/)) { f.z = ['exp']; f.who = 'me'; }
      else if (cut(/^ in my expedition(?= |$)/)) { f.z = ['exp']; f.myexp = true; }
      else if (cut(/^ in your other expedition(?= |$)/)) { f.z = ['exp']; f.oexp = true; }
      else if (cut(/^ you control(?= |$)/)) f.who = 'me';
      else if (cut(/^ (?:they control|target opponent controls|your opponents? controls?|an opponent controls|controlled by (?:an opponent|another player|target opponent|your opponents?))(?= |$)/)) f.who = 'opp';
      else if (cut(/^ facing me(?= |$)/)) f.fac = true;
      else if ((m = cut(/^ in \{([vmo])\}(?= |$)/))) f.terr = TERK[m[1]];
      else if (cut(/^ in a single-terrain region(?= |$)/)) f.single = true;
      else if (cut(/^ in an (?:\[\[)?ascended(?:\]\])? expedition(?= |$)/)) f.asc = true;
      else if ((m = cut(/^ (?:with|and) (?:a )?(hand|base|reserve) cost (?:of )?\{(\d+)\} or (less|more)(?= |$)/))) { const v = +m[2]; if (m[1] === 'reserve') f[m[3] === 'less' ? 'rmax' : 'rmin'] = v; else { if (m[1] === 'base') f.bc = true; f[m[3] === 'less' ? 'max' : 'min'] = v; } }
      else if ((m = cut(/^ with minimum (hand|base) cost \{(\d+)\}(?= |$)/))) { f.min = +m[2]; if (m[1] === 'base') f.bc = true; }
      else if ((m = cut(/^ with (hand|base) cost less than or equal to the hand cost of a character you control(?= |$)/))) f.maxPer = 'HC';
      else if ((m = cut(/^ with (hand|base|reserve) cost less than or equal to the (?:number of (cards in your landmarks)|(die's result)|(revealed card's hand cost))(?= |$)/))) { f[m[1] === 'reserve' ? 'rmaxPer' : 'maxPer'] = m[2] || (m[3] ? 'ROLL' : 'LI'); if (m[1] === 'base') f.bc = true; }
      else if ((m = cut(/^ with (hand|base) cost \{x\}(?:\+\{(\d+)\})? or less, where x is (?:the number of |my number of )?([^,]+)$/))) { f.maxPer = /^the result$/.test(m[3]) ? 'ROLL' : /arcane counters?$/.test(m[3]) ? 'my arcane counters' : m[3]; f.maxAdd = +(m[2] || 0); if (m[1] === 'base') f.bc = true; }
      else if ((m = cut(/^ with no statistic (?:higher than|over) (\d+)(?= |$)/))) f.smax = +m[1];
      else if ((m = cut(/^ with no statistic higher than the number of (.+)$/))) f.smaxPer = m[1];
      else if ((m = cut(/^ with a \{([vmo])\} statistic of (\d+) or less(?= |$)/))) f.skey = [TERK[m[1]], +m[2]];
      else if ((m = cut(/^ with a base statistic of (\d+)(?= |$)/))) f.bst = +m[1];
      else if (cut(/^ with a \{d\} ability(?= |$)/)) f.dab = true;
      else if (cut(/^ with (?:\{v\} less than or equal to mine|equal or lower \{v\})(?= |$)/)) f.vPer = true;
      else if ((m = cut(/^(?: in play or in reserve)?,? where x is (.+)$/))) { f.xp = m[1]; }
      else return null;
    }
    if (!f.z) f.z = f.ty === 'C' ? ['exp'] : f.ty === 'E' || f.ty === 'CE' ? ['exp'] : f.ty === 'L' ? ['lm'] : f.ty === 'S' ? ['reserve'] : f.ty === 'P' || f.ty === 'CP' ? PLAY : f.sub ? (['construction', 'feat', 'landmark', 'site'].includes(f.sub[0]) || f.ortype ? PLAY : ['exp']) : f.tok ? PLAY : inPlay ? PLAY : null;
    if (!f.z) return null;
    return o;
  }
  // La carte `id` convient-elle au filtre f ? null si oui, sinon la raison. W : emplacement déjà connu.
  function fits(s, p, src, f, id, W, quiet) {
    const c = s.cards[id]; W = W || (c && where(s, id)); if (!c || !W) return 'Cible invalide'; if (id === s.res && W.z === 'reserve') return 'Cette carte est en train d’être jouée.'; if (f.ids && !f.ids.includes(id)) return 'Cible invalide'; if (f.elim && !(W.z === 'exp' && (W.e === f.elim || kwOf(s, id, 'gigantic', null, W)))) return 'Choisis une carte de l’expédition en face.';
    if (f.or) { let r = 'Cible invalide'; for (const g of f.or) { r = fits(s, p, src, g, id, W, quiet); if (r === null) return null; } return r; }
    if (!f.z.includes(W.z)) return f.z.includes('hand') ? 'Choisis une carte de ta main.' : f.z.length === 1 && f.z[0] === 'reserve' ? 'Choisis une carte en réserve.' : f.z.includes('reserve') ? 'Choisis une carte en jeu ou en réserve.' : 'Choisis une carte en jeu.';
    if (f.who === 'me' && W.p !== p) return 'Choisis une de tes cartes.';
    if (f.who === 'opp' && W.p === p) return 'Choisis une carte adverse.';
    if (f.other && id === src) return 'Choisis une autre carte.';
    if (f.not && f.not.includes(id)) return 'Cette cible a déjà été choisie : prends-en une autre.';
    const T = typeOf(s, id, DBX), d = fiche(s, id);
    if (f.ty) { const al = alsoT(d); const ok = t => T === t || al === t; const y = f.ty; const good = y === 'C' ? T === 'CHARACTER' : y === 'P' ? /PERMANENT/.test(T) || /PERMANENT/.test(al) : y === 'S' ? ok('SPELL') : y === 'L' ? T === 'LANDMARK_PERMANENT' || T === 'PERMANENT' : y === 'E' ? ok('EXPEDITION_PERMANENT') : y === 'CE' ? T === 'CHARACTER' || ok('EXPEDITION_PERMANENT') : y === 'CP' ? T === 'CHARACTER' || /PERMANENT/.test(T) : true; if (!good) return ({ C: 'Choisis un personnage.', P: 'Choisis un permanent.', S: 'Choisis un sort.', L: 'Choisis un repère.' })[y] || 'Type de carte incorrect.'; }
    if (f.sub || f.nsub) { const S = subtypesOf(s, id, DBX); if (f.sub && !f.sub.some(x => S.includes(x)) && !(f.ortype && (f.ortype === 'P' ? /PERMANENT/.test(T) : T === 'CHARACTER'))) return 'Type de carte incorrect.'; if (f.nsub && f.nsub.some(x => S.includes(x))) return 'Type de carte incorrect.'; }
    if (f.tok != null && !!c.tok !== f.tok && !(f.tok && d.sig)) return f.tok ? 'Choisis un jeton.' : 'Choisis une carte qui n’est pas un jeton.';
    const has = x => x === 'boosted' ? c.boost > 0 : !!c[x];
    if (f.st && !f.st.some(has)) return 'Ce personnage n’a pas le bon statut.';
    if (f.nst && f.nst.some(has)) return 'Ce personnage a déjà ce statut.';
    if (f.ex && !c.ex) return 'Cette carte n’est pas épuisée.';
    if (f.nex && c.ex) return 'Cette carte est déjà épuisée.';
    if (f.done && !c.completed) return 'Cette Prouesse n’est pas accomplie.';
    if (f.dab && !hasD(s, id)) return 'Cette carte n’a pas de capacité de Soutien.';
    if (f.ctr && !(c.boost >= f.ctr || (c.ctr && Object.values(c.ctr).some(v => v >= f.ctr)))) return 'Choisis une carte avec assez de compteurs.';
    if (f.bmin && !(c.boost >= f.bmin)) return 'Choisis un personnage boosté.';
    if (f.max != null || f.min != null) { const v = f.bc ? baseCost(s, id, W) : c.tok ? 0 : num(d.c); if (f.max != null && v > f.max) return 'Coût trop élevé (max ' + f.max + ').'; if (f.min != null && v < f.min) return 'Coût trop faible (min ' + f.min + ').'; }
    if (f.rmax != null && num(d.rc) > f.rmax) return 'Coût de réserve trop élevé (max ' + f.rmax + ').';
    if (f.rmin != null && num(d.rc) < f.rmin) return 'Coût de réserve trop faible (min ' + f.rmin + ').';
    if (f.bst != null && !((c.tok ? c.tok.p : d.p) || []).some(x => num(x) === f.bst)) return 'Aucune statistique de base à ' + f.bst + '.';
    if (W.z === 'exp') {
      const w = src && where(s, src), sp = w && w.z === 'exp' ? w.p : p, se = w && w.z === 'exp' ? w.e : null;
      if (f.myexp && !(W.p === sp && se && (W.e === se || (!quiet && kwOf(s, id, 'gigantic', null, W))))) return 'Choisis une carte de cette expédition.';
      if (f.oexp && !(W.p === sp && se && W.e !== se)) return 'Choisis un personnage de ton autre expédition.';
      if (f.fac && !(W.p !== sp && se && (W.e === se || kwOf(s, id, 'gigantic', null, W) || kwOf(s, src, 'gigantic', null, w)))) return 'Choisis un personnage de l’expédition en face.';
      if (f.asc && !((s.players[W.p].asc || {})[W.e])) return 'Ce personnage n’est pas dans une expédition élevée.';
      if (f.terr || f.single) { const R = (kwOf(s, id, 'gigantic', null, W) ? ['H', 'C'] : [W.e]).map(x => regionOf(s, W.p, x)); if (f.terr && !R.some(r => r.terr.includes(f.terr))) return 'Ce personnage n’est pas dans le bon terrain.'; if (f.single && !R.some(r => r.terr.length === 1)) return 'Ce personnage n’est pas dans une région à un seul terrain.'; }
      if (f.gig && !kwOf(s, id, 'gigantic', null, W)) return 'Choisis un personnage Gigantesque.';
    } else if (f.myexp || f.oexp || f.fac || f.asc || f.terr || f.single || f.gig) return 'Choisis une carte en expédition.';
    if (f.smax != null || f.skey || f.vle != null) { const v = statsOf(s, id, W.z === 'exp' ? active(s) : null, W) || [0, 0, 0]; if (f.smax != null && v.some(x => x > f.smax)) return 'Ce personnage a une statistique trop élevée (max ' + f.smax + ').'; if (f.skey && v[TERR.indexOf(f.skey[0])] > f.skey[1]) return 'Statistique trop élevée (max ' + f.skey[1] + ').'; if (f.vle != null && v[0] > f.vle) return 'Sa Forêt dépasse ' + f.vle + '.'; }
    if (f.bud) { const v = budCost(s, id, f.bud.k, W); if (v > f.bud.n) return 'Il ne reste que ' + f.bud.n + ' pour ce choix.'; }
    if (f.play) { const r = playable(s, p, id, f.play); if (r) return r; }
    return null;
  }
  const alsoT = d => { const l = statics(d.xe || ''); for (const x of l) if (x.k === 'also') return x.t; return ''; };
  function budCost(s, id, k, W) { if (k === 'hand') return s.cards[id].tok ? 0 : num(fiche(s, id).c); const v = statsOf(s, id, active(s), W || where(s, id)) || [0, 0, 0]; return v[TERR.indexOf(k)]; }

  // ---------- Phrases d'effet : lecture générale ----------
  const FL = 'fleeting|anchored|asleep';
  const cap = w => w.replace(/\b\w/g, c => c.toUpperCase());
  const TOKRE = "(?:an? |one |two |three |four |(\\d+) )?\\[([^\\]]+?) (\\d+)\\/(\\d+)\\/(\\d+)\\](?: ([a-z ]+?))?(?: tokens?)?";
  const TOK = (n, a, b, c, t) => ({ n: cap(n), p: [+a, +b, +c], type: t || '' });
  const QTY = x => { const m = x.match(/^(an?|one|two|three|four|\d+) /); return m ? nw(m[1]) || 1 : 1; };
  // Ce que gagne une carte : « 1 boost », « [[Fleeting]] », « 2 boosts and [[Anchored]] »…
  function gain(x, W) { // W : 'it' (la cible) ou 'me' (la carte elle-même)
    x = x.trim(); let m; const B = n => W === 'me' ? { k: 'selfBoostN', n } : { k: 'itB', n }, F = (f, v) => W === 'me' ? { k: 'selfFlag', f, v } : { k: v ? 'itF' : 'itUnflag', f };
    if ((m = x.match(/^(\d+) boosts?$/))) return [B(+m[1])];
    if ((m = x.match(/^(\d+) boosts?,? up to a max of (\d+)(?: boosts? on (?:me|it))?$/))) return [W === 'me' ? { k: 'selfBoost', n: +m[1], max: +m[2] } : { k: 'itB', n: +m[1], max: +m[2] }];
    if ((m = x.match(new RegExp('^\\[\\[(' + FL + ')\\]\\]$')))) return [F(m[1], true)];
    if ((m = x.match(/^x(?:\+(\d+))? boosts?, where x (?:is|equals) (?:the (?:final )?result)$/))) return [{ k: W === 'me' ? 'selfRoll' : 'itRoll', add: +(m[1] || 0) }];
    if ((m = x.match(/^x(?:\+(\d+))? boosts?, where x is my number of (\w+) counters$/))) return [{ k: 'perN', per: 'my ' + m[2] + ' counters', add: +(m[1] || 0), acts: [B('N')] }];
    if ((m = x.match(/^as many boosts as its highest statistic(?:, up to a max of (\d+)(?: boosts on me)?)?$/))) return [{ k: 'boostLi', max: m[1] ? +m[1] : null }];
    if ((m = x.match(/^its subtypes and x boosts, where x equals its highest statistic$/))) return [{ k: 'boostLi', sub: 1 }];
    if ((m = x.match(/^(\d+) boosts? per (.+?)(?:, up to a max of (\d+)(?: boosts? on me)?)?$/)) && perKnown(m[2])) return [W === 'me' ? { k: 'boostPer', n: +m[1], per: m[2], max: m[3] ? +m[3] : null } : { k: 'perN', per: m[2], acts: [B('N')] }];
    if ((m = x.match(/^(\w+) (\w+) counters?(?:, up to a max of (\d+))?$/)) && nw(m[1]) && !/boost/.test(m[2]) && W === 'me') return [{ k: 'ctr', n: nw(m[1]), name: m[2], max: m[3] ? +m[3] : null }];
    if (W === 'it' && (m = x.match(/^\[\[(\w+)\]\], \[\[(\w+)\]\],? or \[\[(\w+)\]\]$/))) return [{ k: 'options', n: 1, opts: [m[1], m[2], m[3]].map(f => ({ label: 'Gagne ' + ({ fleeting: 'Fugace', anchored: 'Ancré', asleep: 'Endormi' })[f], acts: [{ k: 'itF', f }] })) }];
    if ((m = x.match(/^(.+?),? (?:and|then)(?: (gains?|loses?))? (.+)$/))) { const a = gain(m[1], W), b = /^lose/.test(m[2] || '') ? lose(m[3], W) : gain(m[3], W); return a && b ? a.concat(b) : null; }
    return null;
  }
  function lose(x, W) {
    let m; x = x.trim();
    if ((m = x.match(new RegExp('^\\[\\[(' + FL + ')\\]\\]$')))) return [W === 'me' ? { k: 'selfFlag', f: m[1], v: false } : { k: 'itUnflag', f: m[1] }];
    if ((m = x.match(/^all (?:its |my )?boosts$/))) return [W === 'me' ? { k: 'selfBoostN', n: -99 } : { k: 'itB', n: -99 }];
    if ((m = x.match(/^(\d+) boosts?$/))) return [W === 'me' ? { k: 'selfBoostN', n: -m[1] } : { k: 'itB', n: -m[1] }];
    if ((m = x.match(/^(.+?) and gains? (.+)$/))) { const a = lose(m[1], W), b = gain(m[2], W); return a && b ? a.concat(b) : null; }
    return null;
  }
  // Actions sur « il / elle » (la carte visée juste avant)
  function itActs(q) {
    let m; q = q.replace(/^(?:they each|they|that character|that card|it also|the (?:next )?character) (?=gain|lose|switch|defect|activate)/, 'it ').replace(/^it (gain|lose|activate|defect)(?= |$)/, 'it $1s').replace(/^it switch /, 'it switches ');
    if ((m = q.match(/^it gains (.+)$/))) return gain(m[1], 'it');
    if ((m = q.match(/^it loses (.+)$/))) return lose(m[1], 'it');
    if ((m = q.match(/^it is \[\[(\w+)\]\]$/))) return null;
    if (/^it switches expeditions$/.test(q)) return [{ k: 'itSwitch' }];
    if (/^it defects$/.test(q)) return [{ k: 'itDefect' }];
    if ((m = q.match(/^you may (?:have it|have that character) (gain|lose|switch|defect)(.*)$/))) { const y = itActs('it ' + (m[1] === 'switch' ? 'switches' : m[1] + 's') + m[2]); return y && [ask(y)]; }
    if ((m = q.match(/^you may give it (\d+) boosts?$/))) return [ask([{ k: 'itB', n: +m[1] }])];
    if ((m = q.match(/^give it (.+)$/))) return gain(m[1], 'it');
    if (/^(?:exhaust it|then exhaust it)$/.test(q)) return [{ k: 'itEx' }];
    if (/^ready it$/.test(q)) return [{ k: 'itReady' }];
    if (/^(?:discard|sacrifice) it$/.test(q)) return [{ k: 'itOut', sac: /^sac/.test(q) }];
    if (/^send it to reserve$/.test(q)) return [{ k: 'itRes' }];
    if (/^draw it$/.test(q)) return [{ k: 'itHand' }];
    if (/^put it in reserve$/.test(q)) return [{ k: 'itRes' }];
    if (/^you may then put it in your hand$/.test(q)) return [ask([{ k: 'itHand' }])];
    if (/^(?:it|she|he) activates its \{j\} abilities$/.test(q)) return [{ k: 'itJ', tr: 'j' }];
    if (/^it activates (?:its|one of its) \{(d|r)\} abilit(?:y|ies)$/.test(q)) return [Object.assign({ k: 'itJ', tr: q.match(/\{(d|r)\}/)[1] }, /one of its/.test(q) ? { one: 1 } : {})];
    if (/^(?:i activate one of its \{r\} abilities as if it (?:was|were) mine)$/.test(q)) return [{ k: 'asMine' }];
    if (/^its (?:controller|owner) draws a card$/.test(q)) return [{ k: 'whoDraws', own: /owner/.test(q) }];
    if ((m = q.match(/^its (controller|owner) (\[exhausted resupplies\]|\[resupplies\])$/))) return [{ k: 'whoResup', own: m[1] === 'owner', ex: /exhausted/.test(m[2]) }];
    if (/^they \[resupply\]$/.test(q)) return [{ k: 'whoResup' }];
    if (/^(?:you )?take control of it$/.test(q)) return [{ k: 'itTake' }];
    if ((m = q.match(new RegExp('^create ' + TOKRE + ' in (its expedition|the companion expedition of its owner|each of those characters\' expeditions)$')))) return [{ k: 'tokIt', tok: TOK(m[2], m[3], m[4], m[5], m[6]), at: /companion/.test(m[7]) ? 'ownC' : 'its' }];
    if ((m = q.match(/^create an? \[(aerolith|manaseed)\] token in (its controller's|its owner's|that player's) landmarks$/))) return [{ k: 'lmIt', n: cap(m[1]) }];
    if ((m = q.match(/^we both gain (.+)$/)) && !/^\[\[/.test(m[1])) { const a = gain(m[1], 'it'), b = gain(m[1], 'me'); return a && b && a.concat(b); }
    if (/^put it in its owner's mana zone$/.test(q)) return [{ k: 'itMana' }];
    if (/^it activates one of its \{j\} abilities$/.test(q)) return [{ k: 'itJ', tr: 'j', one: 1 }];
    if (/^i activate all of its \{r\} abilities as if they were mine$/.test(q)) return [{ k: 'asMine', all: 1 }];
    if (/^we both gain \[\[(\w+)\]\]$/.test(q)) { const f = q.match(/\[\[(\w+)\]\]/)[1]; return [{ k: 'itF', f }, { k: 'selfFlag', f, v: true }]; }
    if (/^you may (?:immediately )?play it for free(?: and it gains \[\[fleeting\]\])?$/.test(q)) return [ask([{ k: 'playId', free: 1, noH: 1, fl: /fleeting/.test(q) }])];
    if ((m = q.match(/^you may (?:immediately )?play it for \{(\d+)\} less$/))) return [{ k: 'playId', less: +m[1], opt: 1 }];
    if (/^play it for free$/.test(q)) return [{ k: 'playId', free: 1, noH: 1 }];
    if (/^its controller moves their other expedition forward one region$/.test(q)) return [{ k: 'otherFwd' }];
    if (/^you may play it for free or put it into your hand$/.test(q)) return [{ k: 'options', n: 1, opts: [{ label: 'La jouer gratuitement', acts: [{ k: 'playId', free: 1, noH: 1 }] }, { label: 'La mettre dans ma main', acts: [{ k: 'itHand' }] }] }];
    if (/^your opponents can't play cards with that name this day$/.test(q)) return [{ k: 'itBan' }];
    if (/^return it to your reserve$/.test(q)) return [{ k: 'itRes' }];
    return null;
  }
  const ask = (y, n) => ({ k: 'options', n: 1, ask: 1, opts: [{ label: 'Oui', acts: y }, { label: 'Non', acts: n || [] }] });
  // Une phrase « verbe + cible » → [{ k: 'choose', kind: 'flt', f, … }]
  const TG = (o, act, x) => {
    const a = Object.assign({ k: 'choose', kind: 'flt', f: o.f, act }, x || {}); if (o.opt) a.opt = true;
    if (o.n > 1) return { k: 'multi', n: o.n, any: !!o.opt, a: Object.assign(a, { opt: o.opt || a.opt }) };
    return a;
  };
  function verb(x) {
    let m, o;
    const t = (s, act, ex) => { o = np(s); return o ? TG(o, act, ex) : null; };
    if ((m = x.match(/^discard (.+)$/)) && !/ at random|the top|the rest|the other|all other|^discard your hand|^discard (?:each|all)/.test(x)) return t(m[1], { k: 'discard' });
    if ((m = x.match(/^sacrifice (.+)$/)) && !/^sacrifice (?:me|it|all)/.test(x)) { o = np(m[1]); if (!o) return null; o.f = Object.assign({ who: 'me' }, o.f); if (!o.f.ty && o.f.tok && !o.f.sub) o.f.z = PLAY; return TG(o, { k: 'discard', sac: true }); }
    if ((m = x.match(/^exhaust (?:a permanent (?:you|they) control or a card in (?:your|their) reserve)$/))) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', who: 'me', nex: 1 }, { z: ['reserve'], who: 'me', nex: 1 }] }, act: { k: 'flag', f: 'ex' } };
    if (/^ready target permanent in play or target card in reserve$/.test(x)) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', ex: true }, { z: ['reserve'], ex: true }] }, act: { k: 'flag', f: 'ex', ready: true } };
    if (/^exhaust target permanent in play or target card in reserve$/.test(x)) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', nex: 1 }, { z: ['reserve'], nex: 1 }] }, act: { k: 'flag', f: 'ex' } };
    if ((m = x.match(/^exhaust (.+)$/)) && !/^exhaust (?:me|it|all)/.test(x)) { o = np(m[1]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { nex: 1 }) }), { k: 'flag', f: 'ex' }) : null; }
    if ((m = x.match(/^ready (.+)$/)) && !/mana orb|^ready (?:me|it|all)/.test(x)) { o = np(m[1]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { ex: true }) }), { k: 'flag', f: 'ex', ready: true }) : null; }
    if ((m = x.match(/^send to reserve (.+)$/)) || (m = x.match(/^send (.+?) to reserve$/))) return /^(?:me|it|each)/.test(m[1]) ? null : t(m[1], { k: 'toReserve' });
    if ((m = x.match(/^return (.+?) to (?:its owner's|your) hand$/))) return /^(?:me|it)$/.test(m[1]) ? null : t(m[1], { k: 'toHand' });
    if ((m = x.match(/^return (.+?) to the top of its owner's deck$/))) return t(m[1], { k: 'toDeckTop' });
    if ((m = x.match(/^put (.+?) in its owner's mana zone$/))) return t(m[1], { k: 'toMana' });
    if ((m = x.match(/^put (.+?) in your mana zone(, exhausted|,? as a ready mana orb)?$/)) && !/^(?:me|the top)/.test(m[1])) return t(m[1], { k: 'toMana', ready: /ready/.test(m[2] || '') ? 1 : 0 });
    if ((m = x.match(/^put (.+?) on top of your deck$/))) return t(m[1], { k: 'toDeckTop' });
    if ((m = x.match(/^put (.+?) in reserve$/)) && !/^(?:me|it)$/.test(m[1])) return t(m[1], { k: 'toReserve' });
    if ((m = x.match(/^take control of (.+?)(?:, putting it in my expedition if it's an expedition permanent)?$/)) && m[1] !== 'it') return t(m[1], { k: 'take' });
    if ((m = x.match(/^give (\d+) boosts? to (.+)$/))) return t(m[2], { k: 'boost', n: +m[1] });
    if ((m = x.match(/^give (.+?) (\d+) boosts?$/)) && !/^(?:me|it)$/.test(m[1])) return t(m[1], { k: 'boost', n: +m[2] });
    if ((m = x.match(/^\[augment\] (.+)$/))) { o = np(m[1]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { ctr: 1 }) }), { k: 'augment' }) : null; }
    if ((m = x.match(/^activate the \{j\} abilities of (.+)$/))) return t(m[1], { k: 'activateJ' });
    if (/^\[sabotage\]$/.test(x)) return { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'] }, act: { k: 'discard' }, sab: 1 };
    if ((m = x.match(/^\[sabotage\] (.+)$/))) { o = np(/reserve/.test(m[1].replace(/with reserve cost/, '')) ? m[1] : m[1] + ' in reserve'); if (!o) return null; return Object.assign(TG(o, { k: 'discard' }), { opt: true, sab: 1 }); }
    if ((m = x.match(/^remove (?:up to )?(\d+) counters? from (.+)$/))) { o = np(m[2]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { ctr: 1 }) }), { k: 'rmCtr', n: +m[1] }) : null; }
    if ((m = x.match(/^spend (\d+|one|two|three) counters? from (?:a card you control or in your reserve|a card in your reserve or landmarks)$/))) return { k: 'choose', kind: 'flt', f: { z: /landmarks/.test(x) ? ['lm', 'reserve'] : ['exp', 'lm', 'reserve'], who: 'me', ctr: nw(m[1]) }, act: { k: 'rmCtr', n: nw(m[1]) } };
    if ((m = x.match(/^spend (\d+) boosts? from (?:a character you control)$/))) return { k: 'choose', kind: 'flt', f: { z: ['exp'], who: 'me', ty: 'C', bmin: +m[1] }, act: { k: 'boost', n: -m[1] } };
    if ((m = x.match(/^reveal (an? .+? from your hand)$/))) return t(m[1], { k: 'reveal' });
    if ((m = x.match(/^(.+?),? (?:they |it )?(?:each )?(gains?|loses?|switch(?:es)? expeditions|defects?|activates?)(?: (.+))?$/)) && !/^(?:i|we|it|they|that character|each|characters|the next|all|your|my|both|target (?:opponent|player|expedition))\b/.test(m[1])) {
      o = np(m[1]); if (!o) return null; const v = m[2];
      // « Plants you control… gain » : un pluriel sans cible ni nombre, c'est toutes
      if (!o.tgt && !o.opt && o.n === 1 && /^gain|^lose/.test(v)) { const w = m[1].replace(/^(?:other |exhausted |\[\[\w+\]\] |non-\w+ )+/, '').split(' ')[0]; if (w !== SING(w) && (SUBS.includes(SING(w)) || /^(?:characters|permanents|cards|tokens)$/.test(w))) { const y = /^gain/.test(v) ? gain((m[3] || '').replace(/ instead$/, ''), 'it') : lose(m[3] || '', 'it'); return y && { k: 'all', f: o.f, acts: y, ask: null }; } }
      if (/^switch/.test(v)) return TG(o, { k: 'switch' });
      if (/^defect/.test(v)) return TG(o, { k: 'defect' });
      if (/^activate/.test(v)) return /^its \{j\} abilities$/.test(m[3] || '') ? TG(o, { k: 'activateJ' }) : null;
      const a = /^gain/.test(v) ? gain((m[3] || '').replace(/ instead$/, ''), 'it') : lose(m[3] || '', 'it'); if (!a) return null;
      return TG(o, actOf(a));
    }
    return null;
  }
  // La première action devient le geste principal (l'ordinateur s'en sert pour ne pas aider l'adversaire), le reste suit
  function actOf(a) {
    const h = a[0], r = a.slice(1); let act;
    if (h.k === 'itB' && h.max == null && typeof h.n === 'number' && h.n > 0) act = { k: 'boost', n: h.n }; else if (h.k === 'itF') act = { k: 'flag', f: h.f }; else if (h.k === 'itUnflag') act = { k: 'unflag', f: h.f }; else return { k: 'noop', then: a };
    if (r.length) act.then = r; return act;
  }
  // Une phrase complète → liste d'actions, ou null
  const sentence = memo(q0 => {
    let q = q0, m; const one = x => { const a = parseAction(x); return a ? [a] : null; };
    { const a = one(q); if (a) return a; } { const a = itActs(q); if (a) return a; }
    if ((m = q.match(/^after rest, (.+)$/))) { const y = chain(m[1]); return y && [{ k: 'afterRest', acts: y }]; }
    // « Si… »
    if ((m = q.match(/^if (.+?), (.+)$/))) { for (let i = m[1].length; i >= 0;) { const c = q.slice(3, 3 + i); if (condKnown(c)) { const r = q.slice(3 + i + 2), y = chain(r); if (y) return [{ k: 'if', c, t: y, o: [] }]; } const j = q.indexOf(', ', 3 + i + 1); if (j < 0) break; i = j - 3; } return null; }
    if ((m = q.match(/^unless (.+?), (.+)$/)) && condKnown(m[1])) { const y = chain(m[2]); if (y) return [{ k: 'if', c: m[1], t: [], o: y }]; }
    if ((m = q.match(/^(.+?) unless (.+)$/)) && condKnown(m[2])) { const y = chain(m[1]); if (y) return [{ k: 'if', c: m[2], t: [], o: y }]; }
    for (let i = q.indexOf(' if '); i > 0; i = q.indexOf(' if ', i + 1)) { const c = q.slice(i + 4); if (condKnown(c)) { const y = chain(q.slice(0, i)); if (y) return [{ k: 'if', c, t: y, o: [] }]; } }
    // « Vous pouvez… » / « Vous pouvez X pour Y »
    if ((m = q.match(/^you may (.+)$/))) {
      const r = m[1].replace(/^have (?=.+ (?:gain|lose|switch|defect))/, '').replace(/^(.+?) (gain|lose|defect)(?= |$)/, (x, a, v) => /^(?:target|another|up to|me|it|that)/.test(a) ? a + ' ' + v + 's' : x).replace(/ switch expeditions$/, ' switches expeditions');
      let k = r.match(/^(.+?) to (?!reserve$|its owner|your hand|give .+ to )(.+)$/) || r.match(/^(.+?) to (give .+)$/); if (/^give .+ to /.test(r) || /^(?:send|return) /.test(r)) k = r.match(/^((?:send|return) .+? to (?:reserve|its owner's hand|your hand)) to (.+)$/);
      const y1 = k && chain(k[1].replace(/^me gains /, 'i gain ')), y2 = k && y1 && chain(k[2]);
      if (y1 && y2) return [optional(y1, y2)];
      const y = r === m[1] || !/^me /.test(r) ? chain(r) : chain(r.replace(/^me (gain|lose)s? /, 'i $1 ').replace(/^me switches expeditions$/, 'switch my expedition'));
      if (y) return [optional(y, [])];
      return null;
    }
    // Deux actions dans une phrase
    if ((m = q.match(/^(.+?),? then (.+)$/)) || (m = q.match(/^(.+?) and (?=i |my |you |create |draw |its |ready |sacrifice |discard |\[)(.+)$/))) { const y = chain(m[1] + '. then, ' + m[2]); if (y) return y; }
    if ((m = q.match(/^((?:spend|pay|discard|sacrifice|exhaust) .+?) to (.+)$/))) { const a = chain(m[1]), b = a && chain(m[2]); if (a && b) { const z = CP(a); if (z[0].k === 'selfFlag' && z[0].f === 'ex') return [{ k: 'selfEx', then: CP(b) }]; if (isCh(z[z.length - 1])) attach(z[z.length - 1], b); else z.push(...CP(b)); return z; } }
    if ((m = q.match(/^(target .+?), (they .+)$/)) || (m = q.match(/^(.+?), (it .+)$/))) { const y = chain(m[1] + '. ' + m[2]); if (y) return y; }
    return null;
  });
  // Rend facultative une suite d'actions : un choix devient « tu peux », le reste une question Oui / Non
  function optional(y1, y2) {
    const f = y1[0], rest = y1.slice(1).concat(y2);
    if (['choose', 'multi', 'playNow', 'payChoose'].includes(f.k)) { const g = JSON.parse(JSON.stringify(f)); if (g.k === 'multi') { g.a.opt = true; g.min = 1; } else g.opt = true; return rest.length ? then(g, rest) : g; }
    if (f.k === 'payMana' || f.k === 'spendBoost' || f.k === 'spendCtr' || f.k === 'chooseCtr') return ask([then(JSON.parse(JSON.stringify(f)), rest)]);
    return ask(y1.concat(y2));
  }
  // Accroche une suite à une action (elle n'a lieu que si l'action a vraiment été faite)
  function then(f, y) {
    const P = o => { o.then = (o.then ? [].concat(o.then) : []).concat(y); };
    if (f.k === 'choose') { f.act = Object.assign({}, f.act); P(f.act); } else if (f.k === 'multi') f.fin = (f.fin || []).concat(y); else P(f);
    return f;
  }
  // Dernier choix d'une suite, en descendant dans ses conséquences : « il », « si vous le faites » parlent de lui
  const CHK = ['choose', 'multi', 'playNow', 'payMana', 'spendBoost', 'spendCtr', 'chooseCtr', 'resupply', 'oppResupply', 'revTop', 'chooseExp', 'expMove', 'roll', 'oppHandRev', 'dropOrb', 'tok', 'token', 'sig', 'eachChoose', 'chooseOpp', 'oppSac'];
  const isCh = a => CHK.includes(a.k) || (a.k === 'options' && a.ask) || (a.k === 'all' && a.ask === 'exp') || a.k === 'forcePass';
  const tail = a => a.k === 'choose' || a.k === 'eachChoose' || a.k === 'chooseOpp' ? (a.act || {}).then : a.k === 'multi' ? a.fin || (a.a.act || {}).then : a.k === 'options' && a.ask ? a.opts[0].acts : a.k === 'if' || a.k === 'ifR' ? a.t : a.then;
  const deep = a => { const L = [].concat(tail(a) || []), z = L[L.length - 1]; if (z && (isCh(z) || ((z.k === 'if' || z.k === 'ifR') && endCh(z)))) return deep(z); return a; };
  const endCh = a => { const L = [].concat(tail(a) || []), z = L[L.length - 1]; return !!z && (isCh(z) || ((z.k === 'if' || z.k === 'ifR') && endCh(z))); };
  const lastChoice = L => { const a = L[L.length - 1]; if (a && (isCh(a) || (a.k === 'if' && endCh(a)))) return deep(a); for (let i = L.length - 2; i >= 0; i--) if (isCh(L[i])) return deep(L[i]); return null; };
  const ITQ = /\b(?:it|its|they|them|that character|that player|that player's|that card|that expedition|this way|that name|the target|the hand cost|the base cost|we both|each of (?:its|those) characters|those characters'?|an ascended expedition)\b/;
  // Suite de phrases. « Si vous le faites », « Sinon », « il… » se rattachent au choix précédent.
  const chain = memo(t => {
    const L = split(t); let out = [], did = null;
    for (let i = 0; i < L.length; i++) {
      let q = L[i].replace(/^then,? /, '').replace(/^(.+[^,]) instead$/, '$1'), m; const last = lastChoice(out), prev = out[out.length - 1];
      if ((m = q.match(/^if you (?:do|did),? (.+)$/)) || (m = q.match(/^when you do,? (.+)$/)) || (m = q.match(/^if it does,? (.+)$/))) { const y = part(m[1]); if (!y || !last) return null; attach(last, y); did = topChoice(out); continue; }
      if ((m = q.match(/^if you (?:don't|can't|didn't),? (.+)$/))) { const y = part(m[1]); const top = topChoice(out); if (!y || !top) return null; if (top.k === 'options') top.opts[1].acts = top.opts[1].acts.concat(CP(y)); else top.els = (top.els || []).concat(CP(y)); continue; }
      if ((m = q.match(/^otherwise,? (.+)$/)) && did && prev === did) { const y = part(m[1]); if (!y) return null; if (did.k === 'options') did.opts[1].acts = did.opts[1].acts.concat(CP(y)); else did.els = (did.els || []).concat(CP(y)); did = null; continue; }
      if ((m = q.match(/^otherwise,? (.+)$/)) && prev && rollIn([prev])) { const r = [].concat(tail(rollIn([prev])) || []), l = r[r.length - 1]; if (l && l.k === 'ifR' && l.hi === 99 && l.lo > 1) { const y = part(m[1]); if (!y) return null; attach(rollIn(out), [{ k: 'ifR', lo: 1, hi: l.lo - 1, t: y }]); continue; } }
      if ((m = q.match(/^otherwise,? (.+)$/))) { const y = part(m[1]); if (!y || !prev) return null; const g = deepIf(prev); if (!g) return null; g.o = (g.o || []).concat(CP(y)); continue; }
      const R = rollIn(out); if (R && /^on an? \d|\b(?:the|die's)(?: final)? result\b|\{x\}|^when you roll/.test(q)) { const y = sentence(q.replace(/^when you roll an? (\d(?:-\d|\+)?) this way (?:—|,) /, 'on a $1, ')); if (y) { if (/^that opponent targets/.test((q.match(/this way (?:—|,) (.+)$/) || [])[1] || '') && L[i + 1] === 'exhaust it') { y[0].t[0].act = { k: 'flag', f: 'ex' }; i++; } attach(R, y); continue; } }
      // « Ciblez un personnage, puis… » : la suite dépend de cette cible
      if (last && last.k === 'choose' && last.act && last.act.k === 'noop' && !(last.act.then || []).length && !last.opt && /^roll a die/.test(q)) { const y = sentence(q); if (y) { attach(last, y); continue; } }
      const V = prev && prev.k === 'revTop' ? prev : null; if (V && /revealed card/.test(q)) { const y = sentence(q); if (y) { attach(V, y); continue; } }
      if (last && ITQ.test(q) && !/^(?:if i\b|you control)/.test(q)) {
        const y = itActs(q) || itIf(q) || (['chooseExp', 'expMove', 'all', 'lmTok'].includes(last.k) || /^i gain .*\bits\b/.test(q) ? sentence(q) : null); if (y) { attach(last, y); continue; }
      }
      const y = sentence(q); if (!y) return null; if (y[0].handCost && last) { last.hc = 1; continue; } out = out.concat(JSON.parse(JSON.stringify(y)));
    }
    return out.length ? out : null;
  });
  const topChoice = L => { for (let i = L.length - 1; i >= 0; i--) if (isCh(L[i])) return L[i]; return null; };
  const part = q => itActs(q) || itIf(q) || sentence(q) || chain(q);
  // « S'il… » : condition sur la cible, puis une action
  function itIf(q) {
    let m; if ((m = q.match(/^if (.+?), (.+?), otherwise,? (.+)$/)) && condKnown(m[1])) { const y = part(m[2]), z = part(m[3]); if (y && z) return [{ k: 'if', c: m[1], t: y, o: z }]; }
    if ((m = q.match(/^if (.+?), (.+)$/)) && condKnown(m[1])) { const y = part(m[2]); if (y) return [{ k: 'if', c: m[1], t: y, o: [] }]; }
    if ((m = q.match(/^unless (.+?), (.+)$/)) && condKnown(m[1])) { const y = part(m[2]); if (y) return [{ k: 'if', c: m[1], t: [], o: y }]; }
    if ((m = q.match(/^(.+?),? (?:and|then) (.+)$/))) { const a = itActs(m[1]) || itIf(m[1]), b = a && (itActs(m[2].replace(/^(gains?|loses?) /, 'it $1 ')) || sentence(m[2])); if (a && b) return a.concat(b); }
    return null;
  }
  const CP = x => JSON.parse(JSON.stringify(x));
  // Un lancer de dé peut être caché dans la suite d'un choix
  const rollIn = L => { for (const a of [].concat(L || [])) { if (!a) continue; if (a.k === 'roll') return a; const r = rollIn(tail(a)); if (r) return r; } return null; };
  function attach(last, y) {
    y = CP(y);
    // « Vous pouvez l'endormir » après « créez un jeton… » : le jeton est dans la même condition
    const L = [].concat(tail(last) || []), z = L[L.length - 1]; if (z && z.k === 'if' && z.t.length && z.t[z.t.length - 1].k === 'tokIt' && y[0].k === 'options') { z.t = z.t.concat(y); return; }
    if (last.k === 'options') last.opts[0].acts = last.opts[0].acts.concat(y); else if (last.k === 'multi') { last.a.act = Object.assign({}, last.a.act); last.a.act.then = [].concat(last.a.act.then || [], y); } else if (last.k === 'eachChoose' || last.k === 'chooseOpp') { last.act = Object.assign({}, last.act); last.act.then = [].concat(last.act.then || [], y); } else then(last, y);
  }
  // « Sinon » répond à la dernière condition énoncée, même rangée dans la suite d'une autre
  const deepIf = a => { if (!a) return null; const L = [].concat(tail(a) || []), z = L.length ? deepIf(L[L.length - 1]) : null; return z || (a.k === 'if' ? a : null); };
  // Découpe en phrases, sans couper dans les guillemets
  function split(t) { const o = []; let q = false, b = ''; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '"') q = !q; b += c; if (c === '.' && !q && (i + 1 >= t.length || t[i + 1] === ' ')) { o.push(b.slice(0, -1).trim()); b = ''; } } if (b.trim()) o.push(b.trim().replace(/\.$/, '')); return o.filter(Boolean); }

  // ---------- Phrases particulières ----------
  const ATS = { 'target expedition': 'choose', 'my expedition': 'mine', 'each of your expeditions': 'both', 'your expeditions': 'both', 'your other expedition': 'other', 'another target expedition': 'elsewhere', 'another expedition': 'elsewhere', 'each expedition': 'all4', 'the expedition facing me': 'face', 'each of your [[ascended]] expeditions': 'asc', 'each of your ascended expeditions': 'asc', "each of your expeditions that's behind or tied": 'late', 'a companion expedition': 'C', 'your companion expedition': 'C', 'a hero expedition': 'H', 'your hero expedition': 'H', "an opponent's expedition": 'opp', "target opponent's companion expedition": 'oppC', "target opponent's hero expedition": 'oppH', 'target expedition controlled by an opponent': 'opp', "target expedition i'm not in": 'elsewhere', 'that expedition': 'mine', 'it': 'mine', 'each of them': 'choose' };
  const SPEC = [
    // Effets propres aux uniques
    [/^\[sabotage\] any number of characters with total \{([vmo])\} less than or equal to my \{[vmo]\} stat$/, m => ({ k: 'multi', n: 12, any: true, bud: { k: TERK[m[1]], me: 1 }, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], ty: 'C' }, act: { k: 'discard' }, sab: 1 } })],
    [/^the expedition facing me \[ascends\]$/, () => ({ k: 'ascendFace' })],
    [/^discard all other cards from your reserve$/, () => ({ k: 'all', f: { z: ['reserve'], who: 'me', other: true }, acts: [{ k: 'itOut' }] })],
    [/^characters you control lose their boosts$/, () => ({ k: 'all', f: { z: ['exp'], ty: 'C', who: 'me' }, acts: [{ k: 'itB', n: -99 }] })],
    [/^target opponent may put a card from their reserve in their mana zone$/, () => ({ k: 'asOpp', acts: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'toMana' } }] })],
    [/^each player \[resupplies\]$/, () => ({ k: 'seq', list: [{ k: 'resupply' }, { k: 'oppResupply' }] })],
    [/^create an? \[(aerolith|manaseed)\] token in each player's landmarks$/, m => ({ k: 'seq', list: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 }, { k: 'lmTok', n: cap(m[1]), q: 1, opp: 1 }] })],
    [/^target opponent may have me switch expeditions$/, () => ({ k: 'asOpp', acts: [ask([{ k: 'selfSwitch' }])] })],
    [/^target opponent may ready a mana orb$/, () => ({ k: 'asOpp', acts: [{ k: 'readyOrbs', n: 1 }] })],
    [/^target opponent may return a card from their reserve to their hand$/, () => ({ k: 'asOpp', acts: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'toHand' } }] })],
    [/^target player puts a card from their hand in reserve$/, () => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] }, { label: 'L’adversaire', acts: [{ k: 'chooseOpp', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve (effet adverse)' }] }] })],
    [/^discard a card from your hand or sacrifice a character$/, () => ({ k: 'choose', kind: 'flt', f: { or: [{ z: ['hand'], who: 'me' }, { z: ['exp'], ty: 'C', who: 'me' }] }, act: { k: 'discard', sac: true } })],
    [/^discard target card in play with equal or lower hand cost$/, () => ({ k: 'choose', kind: 'flt', f: { z: PLAY, maxPer: 'LI' }, act: { k: 'discard' } })],
    [/^exchange its boosts with target character in play or in reserve$/, () => ({ k: 'choose', kind: 'flt', f: { z: ['exp', 'reserve'], ty: 'C' }, act: { k: 'swapLi' } })],
    [/^move a \{v\}, \{m\},? or \{o\} terrain marker from any region to my region$/, () => ({ k: 'moveMk' })],
    [/^each player may \[resupply\]$/, () => ({ k: 'seq', list: [ask([{ k: 'resupply' }]), { k: 'oppMayResup', n: 1, full: 1 }] })],
    [/^each player exhausts a card in their reserve$/, () => ({ k: 'eachChoose', f: { z: ['reserve'], who: 'me', nex: 1 }, act: { k: 'flag', f: 'ex' } })],
    [/^each player discards their reserve, then \[resupplies\]$/, () => ({ k: 'resetRes', n: 1 })],
    [/^draw (?:one|a) card per (.+)$/, m => perKnown(m[1]) ? { k: 'perN', per: m[1], acts: [{ k: 'draw', n: 'N' }] } : null],
    [/^i gain (\d+) boosts? per other character in my expedition, then send them to reserve$/, m => ({ k: 'seq', list: [{ k: 'boostPer', n: +m[1], per: 'other characters in my expedition', max: null }, { k: 'all', f: { z: ['exp'], ty: 'C', myexp: true, other: true }, acts: [{ k: 'itRes' }] }] })],
    [/^discard all other cards from play and reserve$/, () => ({ k: 'all', f: { z: ['exp', 'lm', 'reserve'], other: true }, acts: [{ k: 'itOut' }] })],
    [/^discard the top (\w+) cards of your deck$/, m => ({ k: 'mill', n: nw(m[1]) })],
    [/^exhaust (one|two|three|\d+) of your mana orbs$/, m => ({ k: 'exOrbs', n: nw(m[1]) })],
    [/^(?:have )?target opponent draws? a card$/, () => ({ k: 'drawOpp' })],
    [/^create an? \[(aerolith|manaseed)\] token in target player's landmarks$/, m => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 }] }, { label: 'L’adversaire', acts: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 1 }] }] })],
    // Jouer une carte tout de suite
    [/^(?:(target opponent|each player|target player|starting with you, each player) may |you may )?(?:immediately )?play (for free )?((?:another |an? |up to (?:two|three) )[^:]+?)(?: for (?:(free)|\{(\d+)\} less(?:, down to a minimum of \{(\d+)\})?))?(?: in (?:your|their) (companion) expedition)?$/, (m, b) => {
      const o = np(m[3]) || np(m[3] + ' from your hand or your reserve'); if (!o) return null; const f = Object.assign({}, o.f); if (!/ from your /.test(m[3])) { f.z = ['hand', 'reserve']; f.who = 'me'; }
      const a = { k: 'playNow', f, n: o.n }; if (/^you may |may immediately|may play/.test(b)) a.opt = true; if (m[2] || m[4]) a.free = 1; if (m[5]) a.less = +m[5]; if (m[6]) a.min = +m[6]; if (m[7]) a.at = 'C';
      if (o.opt) a.opt = true; if (m[1]) a.who = /opponent/.test(m[1]) ? 'opp' : /each/.test(m[1]) ? 'each' : 'ask'; return a;
    }],
    [/^play for free a landmark permanent with a max hand cost of \{2\} more than the sacrificed card$/, () => ({ k: 'playNow', f: { z: ['hand', 'reserve'], who: 'me', ty: 'L', maxPer: 'LI', maxAdd: 2 }, free: 1, n: 1 })],
    [/^(you may )?\[rush\]( a character)?$/, m => ({ k: 'playNow', rush: 1, n: 1, opt: true, f: Object.assign({ z: ['hand', 'reserve'], who: 'me' }, m[2] ? { ty: 'C' } : {}) })],
    [/^if played from your hand, it activates one of its \{r\} abilities$/, () => ({ k: 'if', c: 'played from your hand', t: [{ k: 'itJ', tr: 'r', one: 1 }], o: [] })],
    [/^if you would play a card from reserve this way, you may pay its hand cost instead of its reserve cost$/, () => ({ k: 'noop', handCost: 1 })],
    [/^play me for free$/, () => ({ k: 'playMe' })], [/^also receive it$/, () => ({ k: 'giftMe' })],
    [/^reduce the cost of the next (.+?) you play this (turn|afternoon) by \{(\d+)\}$/, m => { const o = np(m[1] + ' from your hand'); return o && { k: 'next', f: fil(o.f), turn: m[2] === 'turn', less: +m[3], min: 0 }; }],
    [/^exchange (an?|another|target) (?:other )?(card|character|spell|permanent) (?:from|in) your reserve with a card from your hand$/, m => ({ k: 'choose', kind: 'flt', f: Object.assign({ z: ['reserve'], who: 'me' }, m[1] === 'another' ? { other: true } : {}, m[2] === 'card' ? {} : { ty: TYW[m[2]] }), act: { k: 'toHand', then: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] } })],
    // Dés et révélations
    [/^roll a die$/, () => ({ k: 'roll' })],
    [/^roll a die and reveal the top card of your deck$/, () => ({ k: 'roll', rev: 1 })],
    [/^reveal the top card of your deck$/, () => ({ k: 'revTop' })],
    [/^i gain x boosts, where x is the result$/, () => ({ k: 'selfRoll', add: 0 })],
    [/^you may discard a card from your reserve to increase the result by (\d+)$/, m => ({ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'discard', then: [{ k: 'rollAdd', n: +m[1] }] } })],
    [/^spend any number of my luck counters to increase the result by that much$/, () => ({ k: 'rollSpend', name: 'luck' })],
    [/^send target character to the xth position of its owner's deck, where x is the result$/, () => ({ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'toDeckX' } })],
    [/^on a (\d)(?:(\+)|-(\d))?[,:]? (.+)$/, m => { const y = part(m[4]); return y ? { k: 'ifR', lo: +m[1], hi: m[2] ? 99 : +(m[3] || m[1]), t: y } : null; }],
    [/^you may also (.+)$/, m => { const y = sentence('you may ' + m[1]); return y && y.length === 1 ? y[0] : null; }], [/^i also (.+)$/, m => { const y = sentence('i ' + m[1]); return y && y.length === 1 ? y[0] : null; }], [/^also (.+)$/, m => { const y = sentence(m[1]); return y && y.length === 1 ? y[0] : null; }],
    // Jetons
    [new RegExp('^(?:my owner )?creates? ' + TOKRE + ' in (.+?)( after rest)?(?: per (.+))?$'), (m, b) => { const at = ATS[m[7]] || ATS[m[7].replace(/their/, 'your')]; if (!at) return null; const q = b.match(/^(?:my owner )?creates? (an?|one|two|three|four|\d+) /); const a = { k: 'tok', tok: TOK(m[2], m[3], m[4], m[5], (m[6] || '').replace(/ tokens?$/, '')), n: q ? nw(q[1]) || 1 : 1, at }; if (/^my owner/.test(b)) a.own = 1; if (m[9]) { if (!perKnown(m[9])) return null; a.per = m[9]; } return m[8] ? { k: 'afterRest', act: a } : a; }],
    [new RegExp('^create ' + TOKRE + ',? distributed (?:as you choose )?among any(?: number of)?(?: target)? expeditions$'), (m, b) => ({ k: 'tok', tok: TOK(m[2], m[3], m[4], m[5], m[6]), n: QTY(b.replace(/^create /, '')), at: 'each1' })],
    [new RegExp('^target an expedition, then create one ' + TOKRE.replace(/^\(\?:.*?\)\?/, '') + ' in it per card in your landmarks, up to three per activation$'), m => ({ k: 'tok', tok: TOK(m[1], m[2], m[3], m[4], m[5]), n: 1, per: 'card in your landmarks', max: 3, at: 'choose' })],
    [new RegExp('^target (two|three) expeditions and create ' + TOKRE + ' in each one$'), m => ({ k: 'tok', tok: TOK(m[3], m[4], m[5], m[6], m[7]), n: nw(m[1]), at: 'any4' })],
    [/^create your hero's signature token in your reserve$/, () => ({ k: 'sig' })], [/^create my \[?signature token\]?(?:: \[[^\]]+\])? in your reserve$/, () => ({ k: 'sig' })],
    [/^create (an?|one|two|three) \[(aerolith|manaseed)\] tokens? in (your|target opponent's|another target player's|target player's) landmarks$/, m => ({ k: 'lmTok', n: cap(m[2]), q: nw(m[1]) || 1, opp: m[3] === 'your' ? 0 : 1 })],
    [/^create an? \[(aerolith|manaseed)\] token there$/, m => ({ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 })],
    [/^create another one in the same place$/, () => ({ k: 'tokAgain' })],
    // « Le prochain… »
    [/^the next (.+?) (?:you play|played) (?:(from your (?:hand|reserve))? ?(in my expedition|in \{[vmo]\})? ?)?this (turn|afternoon)(?: with (hand|base) cost \{(\d+)\} or less)? (.+)$/, m => nextFx(m[1], m[2], m[3], m[4], m[5], m[6], m[7])],
    [/^the next (.+?) that you play this turn (.+)$/, m => nextFx(m[1], null, null, 'turn', null, null, m[2])],
    [/^the next character that joins my expedition this turn (.+)$/, m => nextFx('character', null, 'in my expedition', 'turn', null, null, m[1])],
    [/^pay \{(\d+)\} less for the next (.+?) you play this (turn|afternoon)(?:, down to a minimum of \{(\d+)\})?$/, m => { const o = np(m[2] + ' from your hand'); return o && { k: 'next', f: fil(o.f), turn: m[3] === 'turn', less: +m[1], min: +(m[4] || 0) }; }],
    [/^if you play it from your hand, it loses \[\[fleeting\]\]$/, () => ({ k: 'nextAlso', noFleet: 1 })],
    [/^the next time a \{([dt])\} ability is activated this turn, (.+)$/, m => { const y = sentence(m[2]); return y && { k: 'nextAb', w: m[1], acts: y }; }],
    // Groupes de cartes
    [/^(?:each |all )?((?:other )?(?:\[\[\w+\]\] )?(?:characters?|companions?|soldiers?|animals?|artists?|robots?|bureaucrats?)(?: .+?)?) (?:also )?(gains?|loses?|switch(?:es)? expeditions)(?: (.+))?$/, m => {
      const own = /controlled by target player/.test(m[1]); const nob = / with no boost/.test(m[1]); let x = m[1].replace(/ controlled by target player/, '').replace(/ with no boost/, ''); const inX = x.match(/^(.+?) in target expedition$/); if (inX) x = inX[1];
      const o = np(x.replace(/^other /, 'other ')); if (!o) return null; if (nob) o.f.nst = ['boosted'];
      const y = /^switch/.test(m[2]) ? [{ k: 'itSwitch' }] : /^gain/.test(m[2]) ? gain(m[3] || '', 'it') : lose(m[3] || '', 'it'); if (!y) return null;
      return { k: 'all', f: o.f, acts: y, ask: own ? 'player' : inX ? 'exp' : null };
    }],
    [/^send to reserve each (.+)$/, m => { const o = np(m[1]); return o && { k: 'all', f: o.f, acts: [{ k: 'itRes' }] }; }],
    [/^each of its characters gains (.+)$/, m => { const y = gain(m[1], 'it'); return y && { k: 'all', f: { z: ['exp'], ty: 'C' }, acts: y, ask: 'li' }; }],
    [/^discard each character from target expedition$/, () => ({ k: 'all', f: { z: ['exp'], ty: 'C' }, acts: [{ k: 'itOut' }], ask: 'exp' })],
    [/^that expedition moves backwards one region$/, () => ({ k: 'liExp', d: -1 })],
    [/^each player chooses a character they control$/, () => ({ k: 'eachChoose', f: { z: ['exp'], ty: 'C', who: 'me' }, act: { k: 'noop' } })],
    [/^each player exhausts a permanent they control or a card in their reserve$/, () => ({ k: 'eachChoose', f: { or: [{ z: PLAY, ty: 'P', who: 'me', nex: 1 }, { z: ['reserve'], who: 'me', nex: 1 }] }, act: { k: 'flag', f: 'ex' } })],
    [/^each player sacrifices a character$/, () => ({ k: 'eachChoose', f: { z: ['exp'], ty: 'C', who: 'me' }, act: { k: 'discard', sac: true } })],
    [/^each player may put a card from their hand in reserve(?: to draw a card)?$/, (m, b) => ({ k: 'eachChoose', opt: true, f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve', then: / to draw/.test(b) ? [{ k: 'draw', n: 1 }] : [] } })],
    [/^each player discards their hand( and their reserve)?,? then draws (\w+) cards$/, m => ({ k: 'wheelR', res: m[1] ? 1 : 0, n: nw(m[2]) })],
    [/^each player with more than (\w+) cards in their (hand|reserve) discards down to \w+ cards in (?:hand|reserve)$/, m => ({ k: 'downTo', n: nw(m[1]), z: m[2] })],
    [/^each player passes$/, () => ({ k: 'allPass' })],
    [/^starting with you, each player discards their reserve, \[resupplies\], then \[resupplies\] again$/, () => ({ k: 'resetRes', n: 2 })],
    [/^target (player|opponent) sacrifices a character(?: that it was facing)?$/, (m, b) => ({ k: 'oppSac', ask: m[1] === 'player' ? 1 : 0, face: /facing/.test(b) ? 1 : 0 })],
    [/^target opponent sacrifices the character( or permanent)? they control with the highest base cost$/, m => ({ k: 'oppSac', top: 1, perm: m[1] ? 1 : 0 })],
    [/^target player chooses their hero or companion expedition, then sacrifices all characters in it$/, () => ({ k: 'oppSacExp' })],
    [/^target opponent puts a card from their hand in reserve$/, () => ({ k: 'chooseOpp', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve (effet adverse)' })],
    [/^target opponent becomes first player$/, () => ({ k: 'setFirst', rel: 1 })],
    [/^target opponent may \[exhausted resupply\], then may do it again$/, () => ({ k: 'oppMayResup', n: 2 })],
    [/^have target opponent \[resupply\]$/, () => ({ k: 'oppResupply' })], [/^target opponent \[?resupply\]?$/, () => ({ k: 'oppResupply' })],
    [/^target player \[(exhausted )?resupplies\]$/, m => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'resupply', ex: !!m[1] }] }, { label: 'L’adversaire', acts: [{ k: 'oppResupply', ex: !!m[1] }] }] })],
    [/^that opponent targets a card in your reserve$/, () => ({ k: 'chooseOpp', kind: 'flt', f: { z: ['reserve'], who: 'opp' }, act: { k: 'noop' } })],
    [/^target opponent reveals a random card from their hand$/, () => ({ k: 'oppHandRev' })],
    // Expéditions
    [/^the expedition facing me moves backwards one region$/, () => ({ k: 'oppBack' })],
    [/^target expedition moves backwards one region$/, () => ({ k: 'expMove', d: -1, any: 1 })],
    [/^(?:target expedition you control|one of your expeditions) moves backwards one region$/, () => ({ k: 'expMove', d: -1 })],
    [/^(?:move your other expedition|your other expedition moves) forward one region$/, () => ({ k: 'otherFwd' })],
    [/^target an expedition(?: that's ahead)?$/, (m, b) => ({ k: 'chooseExp', ahead: /ahead/.test(b) ? 1 : 0 })],
    [new RegExp('^create x ' + TOKRE.replace(/^\(\?:.*?\)\?/, '') + ' in it, where x is the number of (.+)$'), m => perKnown(m[6]) ? { k: 'tok', tok: TOK(m[1], m[2], m[3], m[4], m[5]), n: 1, per: m[6], at: 'li' } : null],
    // La carte elle-même
    [/^i defect$/, () => ({ k: 'selfDefect' })], [/^(?:i switch expeditions|switch my expedition)$/, () => ({ k: 'selfSwitch' })],
    [/^i (?:activate|gain and activate) my \{d\} ability$/, () => ({ k: 'selfD' })], [/^have me activate my \{d\} ability$/, () => ({ k: 'selfD' })], [/^me activates my \{d\} ability$/, () => ({ k: 'selfD' })],
    [/^i gain (.+)$/, m => { const y = gain(m[1], 'me'); return y && (y.length === 1 ? y[0] : { k: 'seq', list: y }); }], [/^i lose (.+)$/, m => { const y = lose(m[1], 'me'); return y && (y.length === 1 ? y[0] : { k: 'seq', list: y }); }],
    [/^give me (.+)$/, m => { const y = gain(m[1], 'me'); return y && (y.length === 1 ? y[0] : { k: 'seq', list: y }); }],
    [/^put me in (?:your|my owner's) mana zone$/, () => ({ k: 'selfMana' })],
    [/^create an? (.+)$/, () => null],
    // Mana, deck, main
    [/^ready (?:up to )?(one|two|three|eight|\d+) mana orbs?$/, m => ({ k: 'readyOrbs', n: nw(m[1]) })],
    [/^discard one of your mana orbs$/, () => ({ k: 'dropOrb' })],
    [/^put the top card of your deck in your mana zone(, exhausted)?$/, () => ({ k: 'manaTop' })],
    [/^discard the top card of your deck$/, () => ({ k: 'mill', n: 1 })],
    [/^discard any number of cards from your reserve to draw that many cards$/, () => ({ k: 'multi', n: 12, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'discard', then: [{ k: 'draw', n: 1 }] } } })],
    [/^sacrifice any number of permanents to give me that many boosts$/, () => ({ k: 'multi', n: 12, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { z: PLAY, ty: 'P', who: 'me' }, act: { k: 'discard', sac: true, then: [{ k: 'selfBoostN', n: 1 }] } } })],
    [/^spend (\w+) of my (\w+) counters$/, m => /boost/.test(m[2]) ? null : { k: 'spendCtr', n: nw(m[1]), name: m[2] }],
    [/^spend 1 of my boosts$/, () => ({ k: 'spendBoost', n: 1 })],
    [/^play another turn$/, () => ({ k: 'again' })], [/^\[after you\]$/, () => ({ k: 'afterYou' })],
    // Répartir, échanger, viser plusieurs cartes
    [/^distribute (\d+) boosts among any (.+)$/, m => { const o = np('any number of ' + m[2]); return o && { k: 'multi', n: +m[1], any: true, rep: true, a: { k: 'choose', kind: 'flt', opt: true, f: o.f, act: { k: 'boost', n: 1 } } }; }],
    [/^send to reserve (up to \w+|any number of) target characters with (?:a )?total (?:(hand cost) \{(\d+)\}|\{([vmo])\}(?: of)? (\d+)) or less$/, m => ({ k: 'multi', n: m[1] === 'any number of' ? 12 : nw(m[1].slice(6)), any: true, bud: { k: m[2] ? 'hand' : TERK[m[4]], n: +(m[3] || m[5]) }, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['exp'], ty: 'C' }, act: { k: 'toReserve' } } })],
    [/^target two (\[\[boosted\]\] )?characters in play or in reserve and exchange their boosts$/, m => ({ k: 'swapBoost', st: m[1] ? ['boosted'] : null })],
    [/^choose one card in each player's reserve$/, () => ({ k: 'keepOne' })], [/^discard all other cards in reserve$/, () => ({ k: 'noop' })],
    [/^remove all boosts from characters in play and in reserve$/, () => ({ k: 'rmAllBoost' })],
    [/^(?:this day, )?characters with hand cost \{(\d+)\} or more (?:you control|that they control) are \[tough (\d+)\]$/, m => ({ k: 'dayTough', min: +m[1], n: +m[2] })], [/^this day, characters with hand cost \{(\d+)\} or more (?:you control|that they control) are \[tough (\d+)\]$/, m => ({ k: 'dayTough', min: +m[1], n: +m[2] })],
    [/^target a player$/, () => ({ k: 'noop' })],
    [/^your opponents can't play cards with that name this day$/, () => ({ k: 'itBan' })],
    [/^put an? \{v\}, \{m\},? or \{o\} terrain marker on target visible region$/, () => ({ k: 'options', n: 1, opts: ['F', 'M', 'W'].map(t => ({ label: ({ F: 'Marqueur Forêt', M: 'Marqueur Montagne', W: 'Marqueur Océan' })[t], acts: [{ k: 'markerChoice', t }] })) })],
    [/^the controller of the expedition facing that (?:illusion|token|character) draws a card$/, () => ({ k: 'drawFace' })],
    [/^each permanent you control activates its \{j\} abilities$/, () => ({ k: 'eachJ', ty: 'P' })], [/^for each (?:other )?(permanent|character) you control, you may activate its \{j\} abilities$/, m => ({ k: 'eachJ', ty: TYW[m[1]], ask: 1 })],
    [/^i activate (?:one|up to two) of (?:its|their) \{r\} abilities as if (?:it was|they were) mine$/, () => ({ k: 'asMine' })],
    [/^(?:target|choose) (.+)$/, m => { const o = np(m[1]); return o && TG(o, { k: 'noop' }); }],
    [/^exhaust me and spend (\d+) of my (\w+) counters$/, m => ({ k: 'spendCtr', n: +m[1], name: m[2], ex: 1 })],
    [/^pay \{(\d+)\} and put a card from your hand in reserve$/, m => ({ k: 'payMana', n: +m[1], then: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] })],
    [/^put one card from (?:them|these) in your hand$/, () => null]
  ];
  // Filtre d'une carte « à jouer » : on oublie la zone
  const fil = f => { const g = Object.assign({}, f); delete g.z; delete g.who; return g; };
  function nextFx(noun, from, where_, span, cw, cn, eff) {
    const o = np(noun + ' from your hand'); if (!o) return null; const a = { k: 'next', f: fil(o.f), turn: span === 'turn' }; let m;
    if (cn) { a.f.max = +cn; if (cw === 'base') a.f.bc = true; } if (from) a.from = /hand/.test(from) ? 'hand' : 'reserve';
    if (where_) { const t = where_.match(/\{([vmo])\}/); if (t) a.terr = TERK[t[1]]; else a.my = 1; }
    if ((m = eff.match(/^costs \{(\d+)\} less(?:, down to a minimum of \{(\d+)\})?$/))) { a.less = +m[1]; a.min = +(m[2] || 0); return a; }
    if (/^is free$/.test(eff)) { a.free = 1; return a; }
    if (/^loses \[\[fleeting\]\]$/.test(eff)) { a.noFleet = 1; return a; }
    if ((m = eff.match(/^activates (one of )?its \{r\} abilities(?:, then (gains .+))?$/))) { a.r = m[1] ? 1 : 2; if (m[2]) { const y = itActs('it ' + m[2]); if (!y) return null; a.acts = y; } return a; }
    if ((m = eff.match(/^gains (.+?) and you may have it gain (.+)$/))) { const y = gain(m[1], 'it'), z = gain(m[2], 'it'); if (!y || !z) return null; a.acts = y.concat(ask(z)); return a; }
    if ((m = eff.match(/^gains (.+)$/))) { const y = gain(m[1], 'it'); if (!y) return null; a.acts = y; return a; }
    return null;
  }
  // Textes à lire en entier (plusieurs phrases qui n'ont de sens qu'ensemble)
  const WHOLE = [
    [/^my expedition moves backwards one region\. if it does, your other expedition moves forward one region$/, () => [{ k: 'mineBack', then: [{ k: 'otherFwd' }] }]],
    [/^the expedition facing me moves backwards one region\. if it does, its controller moves their other expedition forward one region$/, () => [{ k: 'oppBack', swap: 1 }]],
    [/^do this once for each card with my name in your discard pile: (.+)$/, m => { const y = chain(m[1]); return y && [{ k: 'times', per: 'cards with my name in your discard pile', acts: y }]; }],
    [/^sacrifice (another robot or permanent|a plant or permanent)\. if you can't, (.+)$/, m => { const o = np(m[1]), y = chain(m[2]); return o && y && [{ k: 'choose', kind: 'flt', f: Object.assign({}, o.f, { z: PLAY, who: 'me' }), act: { k: 'discard', sac: true }, els: y }]; }],
    [/^roll a die, then target a character\. on a 4\+, it gains \[\[(\w+)\]\]\. on a 1-3, it gains \[\[(\w+)\]\]$/, m => [{ k: 'roll', then: [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'noop', then: [{ k: 'ifR', lo: 4, hi: 99, t: [{ k: 'itF', f: m[1] }] }, { k: 'ifR', lo: 1, hi: 3, t: [{ k: 'itF', f: m[2] }] }] } }] }]],
    [/^if (.+?), target character gains (\d+) boosts?\. otherwise, it gains (\d+) boosts?$/, m => condKnown(m[1]) ? [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'boost', n: +m[3], then: [{ k: 'if', c: m[1], t: [{ k: 'itB', n: m[2] - m[3] }], o: [] }] } }] : null],
    [/^reveal the top (\w+) cards of your deck\. choose up to two characters from these cards and put them in your expeditions\. they gain \[\[fleeting\]\]\. discard the other cards$/, m => [{ k: 'revPick', n: nw(m[1]), pick: 2, f: { ty: 'C' }, fl: 1 }]],
    [/^(?:target opponent|that player) reveals the top (\w+) cards of their deck\. you may play a character(?: with base cost \{(\d+)\} or less)? from these cards for free and it gains \[\[fleeting\]\], then discard the rest$/, (m, b) => [{ k: 'revPick', n: nw(m[1]), pick: 1, who: /^that/.test(b) ? 'that' : 'opp', f: Object.assign({ ty: 'C' }, m[2] ? { max: +m[2] } : {}), fl: 1 }]],
    [/^reveal the top (\w+) cards of your deck\. choose (\w+)(?: and (\w+))? from them with total hand cost \{(\d+)\} or less and play them for free( as if from hand)?\. discard the rest$/, m => [{ k: 'revPick', n: nw(m[1]), pick: 9, bud: +m[4], hand: m[5] ? 1 : 0, f: { sub: [SING(m[2])].concat(m[3] ? [SING(m[3])] : []) } }]],
    [/^target opponent reveals a random card from their hand\. if i'm \[in contact\], you may immediately play it for free and it gains \[\[fleeting\]\]\. if you don't, discard it$/, () => [{ k: 'oppHandRev' }]],
    [/^(?:you may )?discard (?:up to two characters|a character) from your reserve\. if you do, i activate (?:up to two|one) of (?:their|its) \{r\} abilities as if (?:they were|it was) mine$/, (m, b) => /up to two/.test(b) ? [{ k: 'multi', n: 2, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me', ty: 'C' }, act: { k: 'discard', then: [{ k: 'asMine' }] } } }] : [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me', ty: 'C' }, act: { k: 'discard', then: [{ k: 'asMine' }] } }]],
    [/^if there are four or more exhausted cards among permanents you control and cards in your reserve, ready up to two of them$/, () => [{ k: 'if', c: 'there are four or more exhausted cards among permanents you control and cards in your reserve', o: [], t: [{ k: 'multi', n: 2, any: true, a: { k: 'choose', kind: 'flt', opt: true, f: { or: [{ z: PLAY, ty: 'P', who: 'me', ex: true }, { z: ['reserve'], who: 'me', ex: true }] }, act: { k: 'flag', f: 'ex', ready: true } } }] }]],
    [/^send to reserve target character with base cost less than or equal to the number of cards in your landmarks\. if there are three or more cards in your landmarks, discard it instead$/, () => [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', bc: true, maxPer: 'cards in your landmarks' }, act: { k: 'noop', then: [{ k: 'if', c: 'there are three or more cards in your landmarks', t: [{ k: 'itOut' }], o: [{ k: 'itRes' }] }] } }]],
    [/^if you control a feat, (.+?)\. if it's \[\[completed\]\], (.+?) instead$/, m => { const a = chain(m[1]), b = chain(m[2]); return a && b && [{ k: 'if', c: "it's [[completed]]", t: b, o: [{ k: 'if', c: 'you control a feat', t: a, o: [] }] }]; }],
    [/^(.+?)\. if both of your expeditions failed to move forward, create two instead$/, m => { const a = chain(m[1]); return a && a.concat([{ k: 'if', c: 'both of your expeditions failed to move forward', t: JSON.parse(JSON.stringify(a)), o: [] }]); }],
    [/^if (.+?), create two \[(.+?)\] (.+?) tokens in target expedition\. otherwise, create only one$/, m => { const a = chain('create two [' + m[2] + '] ' + m[3] + ' tokens in target expedition'), b = chain('create a [' + m[2] + '] ' + m[3] + ' token in target expedition'); return condKnown(m[1]) && a && b && [{ k: 'if', c: m[1], t: a, o: b }]; }],
    [/^sacrifice another robot or permanent\. (?:if its hand cost was \{3\} or more, i gain 3 boosts\. )?if you can't, sacrifice me$/, (m, b) => [{ k: 'choose', kind: 'flt', f: { z: PLAY, sub: ['robot'], ortype: 'P', who: 'me', other: true }, act: { k: 'discard', sac: true, then: /3 boosts/.test(b) ? [{ k: 'if', c: 'its hand cost was {3} or more', t: [{ k: 'selfBoostN', n: 3 }], o: [] }] : [] }, els: [{ k: 'selfDiscard' }] }]],
    [/^you may spend 1 boost from a character you control to give it 1 boost$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['exp'], ty: 'C', who: 'me', bmin: 1 }, act: { k: 'boost', n: -1, then: [{ k: 'itB', n: 1, org: 1 }] } }]],
    [/^if i'm facing one or more characters, target one of them and we both gain \[\[anchored\]\]$/, () => [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', fac: true }, act: { k: 'flag', f: 'anchored', then: [{ k: 'selfFlag', f: 'anchored', v: true }] } }]],
    [/^(create .+?)\. then, if i'm facing one or more characters, target one of them and we both gain \[\[anchored\]\]$/, m => { const a = chain(m[1]); return a && a.concat([{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', fac: true }, act: { k: 'flag', f: 'anchored', then: [{ k: 'selfFlag', f: 'anchored', v: true }] } }]); }],
    [/^target character you control gains 1 boost\. then, target another character with equal or lower \{v\} and send it to reserve$/, () => [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', who: 'me' }, act: { k: 'boost', n: 1, then: [{ k: 'lowerV' }] } }]],
    [/^choose an? (.+?) you control, then target another character with equal or lower \{v\} and send it to reserve$/, m => { const o = np(m[1] + ' you control'); return o && [{ k: 'choose', kind: 'flt', f: o.f, act: { k: 'noop', then: [{ k: 'lowerV' }] } }]; }],
    [/^(.+?)\. then, target a character facing it with no statistic higher than the number of soldiers in your expeditions\. send it to reserve$/, m => { const a = chain(m[1]); return a && attachAll(a, [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', who: 'opp', smaxPer: 'soldiers in your expeditions', eLi: 1 }, act: { k: 'toReserve' } }]); }],
    [/^target (.+?)\. your opponents can't play cards with that name this day$/, () => null],
    [/^draw two cards, then you may put a card from your hand in your mana zone, as a ready mana orb$/, () => [{ k: 'draw', n: 2 }, { k: 'choose', kind: 'flt', opt: true, f: { z: ['hand'], who: 'me' }, act: { k: 'toMana', ready: 1 } }]],
    [/^if there are three or more cards in your landmarks, you may sacrifice one\. if you do, play for free a landmark permanent with a max hand cost of \{2\} more than the sacrificed card$/, () => [{ k: 'if', c: 'there are three or more cards in your landmarks', o: [], t: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['lm'], who: 'me' }, act: { k: 'discard', sac: true, then: [{ k: 'playNow', n: 1, free: 1, opt: true, f: { z: ['hand', 'reserve'], who: 'me', ty: 'L', maxPer: 'LI', maxAdd: 2 } }] } }] }]],
    [/^look at the top four cards of your deck\. put one in your hand and discard the others$/, () => [{ k: 'revPick', n: 4, pick: 1, hidden: 1, f: {}, toHand: 1 }]],
    [/^if it's in an ascended expedition, you may exhaust me to give it 1 boost$/, () => [{ k: 'if', c: "it's in an ascended expedition", o: [], t: [ask([{ k: 'selfFlag', f: 'ex', v: true }, { k: 'itB', n: 1 }])] }]],
    [/^you may exhaust target card in any player's reserve\. if it was the only card in their reserve, they \[resupply\]$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], nex: 1 }, act: { k: 'flag', f: 'ex', then: [{ k: 'if', c: 'it was the only card in their reserve', t: [{ k: 'whoResup' }], o: [] }] } }]],
    [/^you may give me \[\[fleeting\]\] to give 1 boost to another target character$/, () => [ask([{ k: 'selfFlag', f: 'fleeting', v: true }, { k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C', other: true }, act: { k: 'boost', n: 1 } }])]],
    [/^you may have target character gain (\[\[\w+\]\])\. if you do, i gain \1$/, () => null],
    [/^you may have target character facing me gain \[\[anchored\]\]\. if you do, i gain \[\[anchored\]\]$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['exp'], ty: 'C', fac: true }, act: { k: 'flag', f: 'anchored', then: [{ k: 'selfFlag', f: 'anchored', v: true }] } }]],
    [/^you may pay \{1\} to have target character gain 1 boost or lose \[\[fleeting\]\]$/, () => [ask([{ k: 'payMana', n: 1, then: [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'noop', then: [{ k: 'options', n: 1, opts: [{ label: 'Gagne 1 boost', acts: [{ k: 'itB', n: 1 }] }, { label: 'Perd Fugace', acts: [{ k: 'itUnflag', f: 'fleeting' }] }] }] } }] }])]],
    [/^target player may immediately play a character for free in their companion expedition\. it gains \[\[anchored\]\]$/, () => [{ k: 'playNow', n: 1, free: 1, opt: true, at: 'C', f: { z: ['hand', 'reserve'], who: 'me', ty: 'C' }, then: [{ k: 'itF', f: 'anchored' }] }]],
    [/^(you may )?reveal an? (spell|permanent) with hand cost \{(\d+)\} or more from your hand\. if you don't, i gain \[\[fleeting\]\]\. if the hand cost is \{(\d+)\} or more, draw a card$/, m => [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['hand'], who: 'me', ty: TYW[m[2]], min: +m[3] }, act: { k: 'reveal', then: [{ k: 'if', c: 'its hand cost is {' + m[4] + '} or more', t: [{ k: 'draw', n: 1 }], o: [] }] }, els: [{ k: 'selfFlag', f: 'fleeting', v: true }] }]],
    [/^i gain (\d+) (\w+) counters?\. then, you may exhaust me and spend (\d+) of my \w+ counters to (create .+)$/, m => { const y = chain(m[4]); return y && [{ k: 'ctr', n: +m[1], name: m[2] }, { k: 'if', c: 'i have ' + m[3] + ' or more ' + m[2] + ' counters', o: [], t: [ask([{ k: 'spendCtr', n: +m[3], name: m[2], ex: 1, then: y }])] }]; }],
    [/^if i have no boosts, i gain 1 boost and you create an \[aerolith\] token in your landmarks$/, () => [{ k: 'if', c: 'i have no boosts', o: [], t: [{ k: 'selfBoostN', n: 1 }, { k: 'lmTok', n: 'Aerolith', q: 1, opp: 0 }] }]],
    [/^if the result is 6\+, i gain 1 boost\. if the result is 1, send me to reserve$/, () => [{ k: 'if', c: 'the result is 6+', t: [{ k: 'selfBoostN', n: 1 }], o: [] }, { k: 'if', c: 'the result is 1', t: [{ k: 'selfReserve' }], o: [] }]],
    [/^\[sabotage\]\. if you discarded a character this way, i gain 2 boosts, otherwise i gain 1 boost$/, () => [{ k: 'choose', kind: 'flt', opt: true, sab: 1, f: { z: ['reserve'] }, act: { k: 'discard', then: [{ k: 'if', c: 'you discarded a character this way', t: [{ k: 'selfBoostN', n: 2 }], o: [{ k: 'selfBoostN', n: 1 }] }] }, els: [{ k: 'selfBoostN', n: 1 }] }]],
    [/^you may sacrifice a token or discard a token from your reserve to \[sabotage\]$/, () => [{ k: 'choose', kind: 'flt', opt: true, f: { or: [{ z: PLAY, tok: true, who: 'me' }, { z: ['reserve'], tok: true, who: 'me' }] }, act: { k: 'discard', sac: true, then: [{ k: 'choose', kind: 'flt', opt: true, sab: 1, f: { z: ['reserve'] }, act: { k: 'discard' } }] } }]]
  ];
  const attachAll = (a, y) => { const l = a[a.length - 1]; if (l.k === 'tok') { l.then = (l.then || []).concat(y); return a; } attach(l, y); return a; };

  // ---------- Une phrase, un paragraphe, une liste à puces ----------
  const NORM = b => b.toLowerCase().replace(/\u00a0/g, ' ').replace(/#/g, '').replace(/\[\]/g, '').replace(/\s*\([^)]*\)/g, '').replace(/\[mana_moth\]/g, '[mana moth 2/2/2]').replace(/ with "when [^"]*"/, '').replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').replace(/\.\.+/g, '.').trim().replace(/\.$/, '');
  // « Coût de base » : même règle que le Coût de Main, sauf pour les cartes Fugaces ou en Réserve
  const markBase = (o, single) => { if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) { o.forEach(x => markBase(x, single)); return o; } if ((o.max != null || o.min != null) && o.kind) o.bc = true; if (single && o.fb) o.bo = 1; for (const k of ['act', 'then', 'list', 'opts', 'acts', 't', 'o']) if (o[k]) markBase(o[k], single); return o; };
  const NEWF = /\[rush\]|^the next |^pay \{\d+\} less for the next|^(?:my owner )?creates? |^each player sacrifices|^target player sacrifices|^exchange |another character with|character facing me|character you control gain|non-companion token|return another character|character in my expedition gains|\[\[fleeting\]\] or \[\[asleep\]\] character|any number of target cards/;
  const parseAction = memo(b0 => {
    const b = NORM(b0); if (!b || /^you may exhaust me to /.test(b)) return null; if (NEWF.test(b)) { const r = spec(b); if (r) return r; }
    let r = parseOld(b); if (r) { r = JSON.parse(JSON.stringify(r)); if (r.k === 'options' && r.n === 1 && r.opts.length === 2 && !r.opts[1].acts.length) r.ask = 1; if (/base cost/.test(b) || /\[\[boosted\]\]/.test(b)) { const one = /\[\[boosted\]\]/.test(b) && !/\[\[fleeting\]\]/.test(b); if (/base cost/.test(b)) markBase(r, one); else if (one) markBo(r); } return r; }
    return spec(b);
  });
  const markBo = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(markBo); return; } if (o.fb) o.bo = 1; for (const k of ['act', 'then', 'list', 'opts', 'acts', 't', 'o']) if (o[k]) markBo(o[k]); };
  function spec(b) {
    for (const [re, f] of SPEC) { const m = b.match(re); if (m) { const r = f(m, b); if (r) return r; } }
    const v = verb(b); if (v) return v; const y = b.match(/^you may (.+)$/); if (y) { const w = verb(y[1].replace(/^have (.+?) (gain|lose|defect)(?= |$)/, '$1 $2s').replace(/^have (.+?) switch expeditions$/, '$1 switches expeditions')); if (w) { if (w.k === 'multi') w.a.opt = true; else w.opt = true; return w; } } return null;
  }
  // Phrases que l'ancienne lecture comprenait mal ou en deux étapes : la nouvelle passe d'abord
  const NEWB = /^you may |\[rush\]|the next |^create |creates? an? \[|\bdefects?\b|, then |\. then,? |if you do|if you don't|\binstead\b|\bit gains\b|\bit loses\b|\bthis way\b/;
  const parseBody = memo(body => {
    const b = NORM(body); if (!b) return null;
    for (const [re, f] of WHOLE) { const m = b.match(re); if (m) { const r = f(m, b); if (r) return r; } }
    if ((NEWB.test(b) || /[a-z\]}\d]\. /.test(b)) && !/^(?:if i'm \[\[boosted\]\], )?(?:roll a die(?:\. on an? [^.]+)+$|reveal the top card of your deck\. if it's an? [^.]+, (?:draw it|put it in reserve)(?!.*if it's not))/.test(b)) { const r = chain(b); if (r) return r; }
    const o = parseBodyOld(body); if (o) { const r = JSON.parse(JSON.stringify(o)); if (/base cost/.test(b)) markBase(r, /\[\[boosted\]\]/.test(b) && !/\[\[fleeting\]\]/.test(b)); else if (/\[\[boosted\]\]/.test(b) && !/\[\[fleeting\]\]/.test(b)) markBo(r); return r; }
    return chain(b);
  });
  // Listes à puces : « Choisissez… », « selon le nombre… », « répétez… »
  function bullets(A) {
    const h = NORM(A.b).replace(/:$/, ''); let m, tk = ''; const B = A.bl.map(x => { const k = x.t.match(/^Create an? (\[[^\]]+\])(?: (\w+ token))?/i); if (k) tk = k[1] + ' ' + (k[2] || 'Soldier token'); const t = x.t.replace(/^Create one in /i, () => 'Create a ' + tk + ' in ').replace(/^(Create an? \[[^\]]+ \d\/\d\/\d\]) in /i, '$1 Soldier token in '); return { bi: x.i, t, b: NORM(t) }; });
    const each = f => { const L = []; for (const x of B) { const y = f(x); if (!y) return null; L.push(y); } return L; };
    const one = x => { const k = x.b.match(/^\{t\} ?: ?(.+)$/); if (k) { const y = parseBody(k[1]); return y && [{ k: 'selfFlag', f: 'ex', v: true }].concat(y); } return parseBody(x.t); };
    if (/(?:^|[.,] |then,? )roll a die$/.test(h) && B.every(x => /^on an? \d/.test(x.b))) return chain(h + '. ' + B.map(x => x.b).join('. '));
    if ((m = h.match(/^(.+?),? you may choose both\. otherwise, choose one$/))) {
      const o = each(x => { const y = one(x); return y && { label: x.t.replace(/[\[\]#]/g, ''), bi: x.bi, acts: y }; }); if (!o) return null; const both = [{ k: 'options', n: 2, opts: o, upto: 1 }], un = [{ k: 'options', n: 1, opts: o }], pre = m[1].replace(/,$/, ''); let k;
      if ((k = pre.match(/^if (.+)$/)) && condKnown(k[1])) return [{ k: 'if', c: k[1], t: both, o: un }];
      if ((k = pre.match(/^(.+)\. if you do$/))) { const y = chain(k[1]), Y = y && CP(y), l = Y && lastChoice(Y), t0 = Y && topChoice(Y); if (!l || !t0) return null; attach(l, both); if (t0.k === 'options') t0.opts[1].acts = t0.opts[1].acts.concat(un); else t0.els = (t0.els || []).concat(un); return Y; }
      return null;
    }
    const opts = () => each(x => { const y = one(x); return y && { label: x.t.replace(/[\[\]#]/g, ''), bi: x.bi, acts: y }; });
    const rep = /(?:pick|choose) the same option multiple times/.test(h); const head = h.replace(/[.,] you may (?:pick|choose) the same option multiple times/, '');
    if ((m = head.match(/^choose (up to )?(one|two|three)$/))) { const o = opts(); return o && [{ k: 'options', n: nw(m[2]), opts: o, rep, upto: m[1] ? 1 : 0 }]; }
    if ((m = head.match(/^choose x\+1, where x is my number of (\w+) counters$/))) { const o = opts(); return o && [{ k: 'options', per: 'my ' + m[1] + ' counters', add: 1, opts: o, rep }]; }
    if (/^choose up to the number of cards in your landmarks$/.test(head)) { const o = opts(); return o && [{ k: 'options', per: 'cards in your landmarks', opts: o, upto: 1 }]; }
    if ((m = head.match(/^choose one\. if (.+), you may choose both$/)) && condKnown(m[1])) { const o = opts(); return o && [{ k: 'if', c: m[1], t: [{ k: 'options', n: 2, opts: o, upto: 1 }], o: [{ k: 'options', n: 1, opts: o }] }]; }
    if (/^choose one, or exhaust a permanent you control to choose both$/.test(head)) { const o = opts(); return o && [{ k: 'choose', kind: 'flt', opt: true, f: { z: PLAY, ty: 'P', who: 'me', nex: true }, act: { k: 'flag', f: 'ex', then: [{ k: 'options', n: 2, opts: o }] }, els: [{ k: 'options', n: 1, opts: o }], label: 'Épuiser un de tes permanents pour avoir les deux effets ?' }]; }
    if (/^roll a die\. on a 6\+, you may choose both, otherwise choose one$/.test(head)) { const o = opts(); return o && [{ k: 'dice', outs: [{ lo: 6, hi: 6, acts: [{ k: 'options', n: 2, opts: o, upto: 1 }] }, { lo: 1, hi: 5, acts: [{ k: 'options', n: 1, opts: o }] }] }]; }
    if (/^sacrifice a feat to choose one, or sacrifice a \[\[completed\]\] feat to choose two$/.test(head)) { const o = opts(); return o && [{ k: 'choose', kind: 'flt', opt: true, f: { z: PLAY, sub: ['feat'], who: 'me' }, act: { k: 'discard', sac: true, then: [{ k: 'if', q: 1, c: 'it was done', t: [{ k: 'options', n: 2, opts: o }], o: [{ k: 'options', n: 1, opts: o }] }] } }]; }
    if ((m = head.match(/^do the following x\+1 times, where x is my number of (\w+) counters$/))) { const y = one(B[0]); return y && B.length === 1 ? [{ k: 'times', per: 'my ' + m[1] + ' counters', add: 1, acts: y }] : null; }
    if (/^do this for each player, starting with you$/.test(head)) { const y = one(B[0]); return y && [{ k: 'eachP', acts: y }]; }
    if ((m = head.match(/^do this once for each (".+?" in your discard pile)$/))) { const y = one(B[0]); return y && [{ k: 'times', per: m[1], acts: y }]; }
    if ((m = head.match(/^(.+)\. then,? (?:depending on the number of boosts removed this way|if the number of cards discarded this way is)$/))) {
      const pre = chain(m[1]), cum = /discarded/.test(head); const o = each(x => { const k = x.b.match(/^(\d+)(\+|-(\d+))?[,:]? (.+)$/); if (!k) return null; const y = parseBody(k[4]); return y && { lo: +k[1], hi: k[2] === '+' ? 999 : +(k[3] || k[1]), acts: y }; }); if (!pre || !o) return null; if (cum) o.forEach(z => z.hi = 999); return pre.concat([{ k: 'sw', outs: o }]);
    }
    if ((m = head.match(/^(.+)\. then,? depending on the number of characters in your expeditions$/))) { const pre = chain(m[1]), o = each(x => { const k = x.b.match(/^(\d+)\+: (.+)$/); const y = k && parseBody(k[2].replace(/^i also /, 'i ').replace(/^each other character in your expeditions also gains/, 'each other character in your expeditions gains')); return y && { lo: +k[1], acts: y }; }); return pre && o && attachTail(pre, [{ k: 'cum', per: 'characters you control', outs: o }]); }
    if (/^reveal the top card of your deck\. if its hand cost is$/.test(head)) { const o = each(x => { const k = x.b.match(/^\{(\d+)\} or (more|less), (.+)$/); const y = k && parseBody(k[3]); return y && { k: 'if', q: 1, c: 'its hand cost is {' + k[1] + '} or ' + k[2], t: y, o: [] }; }); return o && [{ k: 'revTop', then: o }]; }
    return null;
  }
  const attachTail = (a, y) => a.concat(y);

  // ---------- Capacités d'un texte ----------
  // Chaque capacité : k = 'play' ({J}/{H}/{R}), 'when' (« Lorsque… »), 'noon' / 'dusk' / 'night', 'sup' ({D} :), 'tap' ({T} :), 'txt' (effet d'un sort ou capacité permanente)
  const abil = memo(t => {
    const cls = clausesOf(t), out = [];
    for (let i = 0; i < cls.length; i++) {
      if (/^•/.test(cls[i])) continue;
      const bl = []; for (let j = i + 1; j < cls.length && /^•/.test(cls[j]); j++) bl.push({ i: j, t: cls[j].replace(/^•\s*/, '').replace(/\.$/, '') });
      const A = { i, t: cls[i], bl, res: /^\{i\}/i.test(cls[i]) }; let x = cls[i].replace(/^\{i\}\s*/i, ''), m;
      if ((m = x.match(/^\[\[completed\]\]\s*[:,]\s*(.*)$/i))) x = m[1];
      if ((m = x.match(/^at (noon|dusk|night)(?:\s*(?:—|–|-)\s*|, (?=if ))(.*)$/i))) { A.k = m[1].toLowerCase(); A.b = m[2].replace(/^(if .+?) — /i, '$1, '); }
      else if ((m = x.match(/^(when .+?|the first time you roll a die each day)\s*(?:—|–|\s-\s)\s*(.*)$/i))) { A.k = 'when'; A.h = m[1].toLowerCase(); A.b = m[2]; }
      else if ((m = x.match(/^((?:\{[jhr]\}\s*)+)(.*)$/i))) { A.k = 'play'; A.tr = m[1].toLowerCase(); A.b = m[2]; }
      else if ((m = x.match(/^\{d\}\s*:\s*(.*)$/i))) { A.k = 'sup'; A.b = m[1]; }
      else if ((m = x.match(/^((?:\{\d+\},\s*)?\{t\}(?:,[^:]*)?)\s*:\s*(.*)$/i))) { A.k = 'tap'; A.cost = m[1]; A.b = m[2]; }
      else { A.k = 'txt'; A.b = x; }
      out.push(A);
    }
    return out;
  });
  const NONE = [];
  // Texte actif d'une carte en jeu (les Prouesses accomplies ajoutent leur seconde capacité)
  const doneTxt = memo(t => { const [a, b] = t.split('\u0001'); return a + '  ' + b.replace(/^\[\[Completed\]\]\s*:\s*/i, ''); });
  const playTxt = (c, d) => c.completed && /^\[\[Completed\]\]/i.test(d.ee || '') ? doneTxt((d.xe || '') + '\u0001' + d.ee) : (d.xe || '');
  // Texte actif d'une carte en Réserve : seulement ses capacités de Soutien, et seulement si elle n'est pas épuisée
  const resTxt = (c, d) => c.ex || !d.ee || /^\[\[Completed\]\]/i.test(d.ee) ? '' : d.ee;
  // Actions d'une capacité (puces comprises). null : à appliquer à la main.
  function actsOf(A) { if (A.acts === undefined) A.acts = A.bl.length ? bullets(A) : parseBody(A.b); return A.acts; }

  // ---------- Capacités permanentes ----------
  // Phrase → descripteur(s). null si la phrase n'est pas comprise.
  const KWS = 'tough|gigantic|defender|eternal|seasoned';
  const subj = x => /^(?:i|me)$/.test(x) ? { me: 1 } : x === 'it' ? { f: { z: ['exp'], myexp: 1, ty: 'C' } } : (() => { const o = np(x); return o ? { f: Object.assign({ z: ['exp'] }, o.f) } : null; })();
  const HI = "(?:\\{v\\}, \\{m\\},? and \\{o\\})";
  const STAT = [
    // Mots-clés donnés ou sous condition
    [new RegExp('^(.+?) (?:is|are|am|\'m) \\[(' + KWS + ')(?: (\\d+))?\\]$'), m => { const S = subj(m[1].replace(/^i$/, 'i')); return S && Object.assign({ k: 'kw', w: m[2], n: +(m[3] || 1) }, S); }],
    [new RegExp('^(?:i am|i\'m) \\[(' + KWS + ')(?: (\\d+))?\\]$'), m => ({ k: 'kw', w: m[1], n: +(m[2] || 1), me: 1 })],
    [new RegExp('^(?:i am|i\'m) \\[(' + KWS + ')(?: (\\d+))?\\] and \\[(' + KWS + ')(?: (\\d+))?\\]$'), m => [{ k: 'kw', w: m[1], n: +(m[2] || 1), me: 1 }, { k: 'kw', w: m[3], n: +(m[4] || 1), me: 1 }]],
    [/^\[tough x\], where x is the number of (.+)$/, () => ({ k: 'ok' })],
    [/^\[(?:scout|temple)\] \{\d+\}$/, () => ({ k: 'ok' })],
    // Statistiques égales à la plus haute
    [new RegExp('^my ' + HI + ' are equal to my highest statistic$'), () => ({ k: 'hi', me: 1 })],
    [new RegExp('^the ' + HI + ' of (.+) are equal to their highest statistic$'), m => { const S = subj(m[1]); return S && Object.assign({ k: 'hi' }, S); }],
    // Régions
    [/^my region and the region of the expedition facing me are \{([vmo])\} and lose their other terrains$/, m => ({ k: 'terr', sc: 'face', t: TERK[m[1]] })],
    [/^all regions are \{([vmo])\} and lose their other terrains$/, m => ({ k: 'terr', sc: 'all', t: TERK[m[1]] })],
    [/^my region is \{([vmo])\} in addition to its other terrains$/, m => ({ k: 'terr', sc: 'me', t: TERK[m[1]], add: 1 })],
    // Jouer cette carte
    [/^i can't be played unless (.+)$/, m => condKnown(m[1]) ? { k: 'need', q: m[1] } : null],
    [/^i can't be played if (.+)$/, m => condKnown(m[1]) ? { k: 'need', q: m[1], no: 1 } : null],
    [/^i can't be played in a starting region$/, () => ({ k: 'noStart' })],
    [/^pay \{(\d+)\} more to play me in a starting region$/, m => ({ k: 'startPay', n: +m[1] })],
    [/^you may play me for \{(\d+)\} less in an expedition that's \[in contact\]$/, m => ({ k: 'self', n: +m[1], w: 'contact' })],
    [/^you may (discard a card from your reserve|exhaust a card from your reserve|sacrifice a permanent|sacrifice a character|spend 2 boosts from characters in your expeditions) to (?:reduce my cost by \{(\d+)\}|play me for \{(\d+)\} less)$/, m => ({ k: 'alt', pay: m[1], n: +(m[2] || m[3]) })],
    [/^you may play me for \{(\d+)\} less\. if you do, i can only target a (?:\[gigantic\] character|character in \{([vmo])\})$/, m => ({ k: 'alt', only: m[2] ? { terr: TERK[m[2]] } : { gig: 1 }, n: +m[1] })],
    [/^(?:i cost|play me for) \{\d+\} less .+$/, m => selfCost(m[0]) ? { k: 'ok' } : null],
    [/^(?:if|unless) .+, i cost \{\d+\} less$/, m => selfCost(m[0]) ? { k: 'ok' } : null],
    // Coût des autres cartes
    [/^you play (permanents|characters|spells) for \{(\d+)\} less(?:, down to a minimum of \{(\d+)\})?$/, m => ({ k: 'cost', to: 'me', ty: TYW[m[1]], n: -m[2], min: +(m[3] || 0) })],
    [/^pay \{(\d+)\} more to play cards from your hand if your reserve isn't empty$/, m => ({ k: 'cost', to: 'me', ty: '*', from: 'hand', n: +m[1], c: 'there are one or more cards in your reserve' })],
    [/^(characters|cards) your opponents play can't cost less than \{(\d+)\}$/, m => ({ k: 'floor', ty: TYW[m[1]], n: +m[2] })],
    [/^cards played from reserve cost \{(\d+)\} (more|less)(?:, down to a minimum of \{(\d+)\})?$/, m => ({ k: 'cost', to: 'all', ty: '*', from: 'reserve', n: m[2] === 'more' ? +m[1] : -m[1], min: +(m[3] || 0) })],
    [/^you may play (other )?([a-z]+) from your reserve for \{(\d+)\} less(?:, down to a minimum of \{(\d+)\})?$/, m => { const w = SING(m[2]); return { k: 'cost', to: 'me', ty: TYW[m[2]] || '*', sub: TYW[m[2]] ? null : [w], from: 'reserve', n: -m[3], min: +(m[4] || 0) }; }],
    [/^you may play (spells|characters|permanents) with hand cost \{(\d+)\} or more for \{(\d+)\} less$/, m => ({ k: 'cost', to: 'me', ty: TYW[m[1]], hmin: +m[2], n: -m[3], min: 0 })],
    [/^you may play (spells|characters|permanents) for \{(\d+)\} less if their base cost is \{(\d+)\} or more$/, m => ({ k: 'cost', to: 'me', ty: TYW[m[1]], bmin: +m[3], n: -m[2], min: 0 })],
    // Réserve
    [/^you may play exhausted cards from your reserve$/, () => ({ k: 'playEx', ty: '*' })], [/^you may play exhausted characters from your reserve$/, () => ({ k: 'playEx', ty: 'C' })],
    [/^other characters you control can't gain boosts$/, () => ({ k: 'noCtr', w: 'mine' })],
    [/^you may play exhausted characters from your reserve in my expedition$/, () => ({ k: 'playEx', ty: 'C', my: 1 })],
    [/^you may keep one more card in reserve during night if it's exhausted$/, () => ({ k: 'rlim', n: 1, c: "there's an exhausted card in your reserve" })],
    [/^your reserve limit is increased by one$/, () => ({ k: 'rlim', n: 1 })],
    [/^i don't count towards your reserve limit$/, () => ({ k: 'rlim', n: 1 })],
    [/^all reserve limits are reduced by one$/, () => ({ k: 'rlim', n: -1, all: 1 })],
    [/^your landmarks limit is (\w+)$/, m => ({ k: 'llim', v: nw(m[1]) })],
    [/^exhausted characters in reserve remain exhausted during morning$/, () => ({ k: 'stayEx' })],
    [/^cards in your opponent's reserve can't gain counters$/, () => ({ k: 'noCtr', w: 'opp' })],
    [/^cards in play or in reserve with counters can't gain counters$/, () => ({ k: 'noCtr', w: 'has' })],
    [/^the support abilities of cards in reserve can give them (counters beyond their maximum|1 more counter than their maximum)$/, m => ({ k: 'supMax', n: /1 more/.test(m[1]) ? 1 : 99 })],
    // Avancer
    [/^your other expedition and the expedition facing it can't move forward$/, () => ({ k: 'block', w: 'other' })],
    [/^if an expedition facing me is in \{([vmo])\}, it can't move forward during dusk except due to \{\1\}$/, m => ({ k: 'block', w: 'except', t: TERK[m[1]] })],
    [/^\[defender\] characters don't prevent (?:it|my expedition) from moving forward$/, () => ({ k: 'noDef' })],
    [/^if my expedition would move forward during dusk, it moves forward one more region instead$/, () => ({ k: 'more' })],
    [/^if my expedition would move forward \[due to ascension\], it moves forward one more region instead$/, () => ({ k: 'more', asc: 1 })],
    [/^if my expedition would move forward during dusk, roll a die\. on a 4\+[,:] it moves forward one more region instead(\. on a 1, it doesn't move instead)?$/, m => ({ k: 'more', die: 1, bad: m[1] ? 1 : 0 })],
    [/^if one of your expeditions would move forward during dusk, you may exhaust me to make it move forward one more region instead$/, () => ({ k: 'moreAsk' })],
    [/^if my expedition would move forward, you may discard me instead to (draw two cards|look at the top four cards of your deck\. put one in your hand and discard the others)$/, m => ({ k: 'stayFor', look: /look/.test(m[1]) ? 1 : 0 })],
    [/^my expedition is considered behind$/, () => ({ k: 'behind' })],
    [/^my expedition and its characters are considered \[in contact\]$/, () => ({ k: 'contact' })],
    // Remplacements
    [/^if i would leave the expedition zone while i'm \[\[boosted\]\], put me in my owner's mana zone instead$/, () => ({ k: 'toMana', c: "i'm [[boosted]]" })],
    [/^if i would leave the expedition zone, you may put me in my owner's mana zone instead$/, () => ({ k: 'ok' })],
    [/^if you don't, draw a card$/, () => ({ k: 'ok' })],
    [/^if i would go to reserve from the expedition zone, i gain \[\[fleeting\]\] and defect instead$/, () => ({ k: 'resDefect' })],
    [/^if i would gain \[\[fleeting\]\], i gain 1 boost instead$/, () => ({ k: 'rep', f: 'fleeting', to: 'boost' })],
    [/^if i would gain \[\[asleep\]\], i gain \[\[anchored\]\] instead$/, () => ({ k: 'rep', f: 'asleep', to: 'anchored' })],
    [/^i can gain \[\[fleeting\]\] even if i was already \[\[fleeting\]\]$/, () => ({ k: 'again', f: 'fleeting' })],
    [/^if an \[\[anchored\]\] character would leave my expedition during the afternoon, it loses \[\[anchored\]\] instead$/, () => ({ k: 'save', st: 'anchored', my: 1 })],
    [/^if a \[\[boosted\]\] character would leave my expedition during the afternoon, it loses all its boosts instead$/, () => ({ k: 'save', st: 'boosted', my: 1 })],
    [/^if an \[\[(anchored|asleep)\]\] character would leave your expeditions during the afternoon, you may sacrifice me (?:to have it lose \[\[\1\]\] )?instead$/, m => ({ k: 'save', st: m[1], sac: 1, keep: / to have it lose /.test(m[0]) ? 0 : 1 })],
    [/^if you would create a token, create two in the same place instead$/, () => ({ k: 'twoTok' })],
    [/^if you would \[resupply\], instead reveal the top two cards of your deck\. put one in reserve, and discard the other$/, () => ({ k: 'resup2' })],
    [/^if you would roll a die, you may add 1 to its result$/, () => ({ k: 'die', add: 1 })],
    [/^if you would roll a die, you may exhaust me to add 1 to its result$/, () => ({ k: 'die', add: 1, ex: 1 })],
    [/^if you would roll one or more dice, instead roll that many dice plus one and ignore the roll of your choice$/, () => ({ k: 'die', more: 1 })],
    [/^if you would roll one or more dice, also reveal the top card of your deck$/, () => ({ k: 'dieRev' })],
    [/^if one of your (?:\[\[)?ascended(?:\]\])? expeditions would attempt to \[ascend\] again, \[resupply\] instead$/, () => ({ k: 'asc2', a: 'resupply' })],
    [/^if one of your (?:\[\[)?ascended(?:\]\])? expeditions would attempt to \[ascend\] again, i also gain 1 boost$/, () => ({ k: 'asc2', a: 'boost' })],
    [/^if i'm sacrificed while i wasn't \[\[fleeting\]\], send me to reserve instead of the discard pile$/, () => ({ k: 'sacRes' })],
    // Capacités données à d'autres cartes
    [/^your (other )?(characters|companions) have ?: ?"\s*\{r\} (.+?)\.?"?$/, m => parseBody(m[3]) ? { k: 'give', tr: 'r', b: m[3], sub: m[2] === 'companions' ? 'companion' : null } : null],
    [/^the \{j\}, \{h\} and \{r\} abilities of characters facing me can't activate$/, () => ({ k: 'mute' })],
    [/^i(?:'m| am) also considered an? (spell|expedition permanent), even when not in play$/, m => ({ k: 'also', t: m[1] === 'spell' ? 'SPELL' : 'EXPEDITION_PERMANENT' })],
    // Héros
    [/^the first character you play each afternoon gains 1 boost$/, () => ({ k: 'first1' })],
    [/^spells you play with hand cost \{1\} or less have \[\[fleeting\]\]$/, () => ({ k: 'ok' })],
    [/^i begin the game with .+$/, () => ({ k: 'ok' })], [/^ignore my abilit(?:y|ies) during the first day$/, () => ({ k: 'ok' })],
    [/^there can be up to three cards in your landmarks$/, () => ({ k: 'ok' })],
    [/^during morning, draw only one card\. then, put the top card of your deck in your mana zone instead of a card from your hand$/, () => ({ k: 'fen' })],
    [/^if i have (\d+) or more (\w+) counters, i gain "\{t\} ?: (.+?)\.?"$/, m => parseBody(m[3]) ? { k: 'tap', min: +m[1], ctr: m[2], b: m[3] } : null],
    [/^as soon as six cards or more are in your discard pile, i permanently gain:$/, () => ({ k: 'six' })],
    [/^"when you discard a card from your hand — return it to your reserve\."$/, () => ({ k: 'ok' })]
  ];
  const TERK = { v: 'F', m: 'M', o: 'W' };
  function statOne(l) {
    let m;
    for (const [re, f] of STAT) if ((m = l.match(re))) { const d = f(m); if (d) return [].concat(d); }
    if ((m = l.match(/^(if|unless) (.+?), (?!it moves|you may discard)(.+)$/)) && condKnown(m[2])) { const d = statOne(m[3]); if (d) return d.map(x => Object.assign({ c: m[2], neg: m[1] === 'unless' }, x)); }
    if ((m = l.match(/^(.+?) unless (.+)$/)) && condKnown(m[2])) { const d = statOne(m[1]); if (d) return d.map(x => Object.assign({ c: m[2], neg: true }, x)); }
    return null;
  }
  // Tous les descripteurs d'un texte (liste vide le plus souvent)
  const statics = memo(t => {
    const L = []; for (const A of abil(t)) if (A.k === 'txt' && !A.bl.length) { const l = A.b.toLowerCase().replace(/\.$/, '').trim(); if (/^\[*[a-z]+(?: \d+)?\]*(?:, \[*[a-z]+(?: \d+)?\]*)*$/.test(l)) continue; const d = statOne(l); if (d) for (const x of d) if (x.k !== 'ok') L.push(x); }
    return L.length ? L : NONE;
  });
  // Capacités permanentes en vigueur : { d, id, p, z, e }
  function active(s) {
    const L = [];
    for (let p = 0; p < 2; p++) {
      const P = s.players[p]; if (!P) continue;
      const add = (id, z, e) => { const c = s.cards[id]; if (!c) return; const d = fiche(s, id), t = z === 'reserve' ? resTxt(c, d) : playTxt(c, d); if (!t) return; for (const x of statics(t)) L.push({ d: x, id, p, z, e }); };
      if (P.hero && !(s.day === 1 && /ignore my abilit/i.test(fiche(s, P.hero).xe || ''))) add(P.hero, 'hero');
      for (const id of P.lm) add(id, 'lm'); for (const id of P.exp.H) add(id, 'exp', 'H'); for (const id of P.exp.C) add(id, 'exp', 'C'); for (const id of P.reserve) add(id, 'reserve');
    }
    return L;
  }
  const okCond = (s, a) => !a.d.c || (evalCond(s, a.p, a.id, a.d.c, DBX, { e: a.e }) === true) !== !!a.d.neg;
  const okSubj = (s, a, id, W) => a.d.me ? a.id === id : !!a.d.f && fits(s, a.p, a.id, a.d.f, id, W, 1) === null && (!!a.d.f.who || !!a.d.f.myexp || W.p === a.p);
  function kwOf(s, id, w, L, W) {
    const c = s.cards[id]; if (!c) return 0; const k = kw(fiche(s, id)); W = W || where(s, id); let v = 0;
    if (W && (W.z === 'exp' || W.z === 'lm')) v = w === 'tough' ? k.tough + (k.toughPer ? countPer(s, W.p, id, k.toughPer, DBX, { e: W.e }) || 0 : 0) : k[w] ? 1 : 0;
    if (v && w !== 'tough') return v;
    for (const a of L || active(s)) if (a.d.k === 'kw' && a.d.w === w && W && okSubj(s, a, id, W) && okCond(s, a)) v += a.d.n || 1;
    if (w === 'tough' && W && s.dayFx) for (const x of s.dayFx) if (x.k === 'tough' && x.p === W.p && W.z === 'exp' && !c.tok && num(fiche(s, id).c) >= x.min) v += x.n;
    return v;
  }
  // Statistiques réelles d'une carte en jeu (boosts et capacités comprises). null pour ce qui n'en a pas.
  function statsOf(s, id, L, W) {
    const c = s.cards[id]; if (!c) return null; const pw = c.tok ? c.tok.p : fiche(s, id).p; if (!pw || !pw.length) return null;
    let v = [num(pw[0]) + c.boost, num(pw[1]) + c.boost, num(pw[2]) + c.boost];
    if (L) for (const a of L) if (a.d.k === 'hi' && okSubj(s, a, id, W || (W = where(s, id))) && okCond(s, a)) { const h = Math.max(...v); v = [h, h, h]; }
    return v;
  }
  function totals(s, p, e, db) {
    use(db); const P = s.players[p], t = { F: 0, M: 0, W: 0 }, L = active(s), o = e === 'H' ? 'C' : 'H';
    const add = (id, x) => { const c = s.cards[id]; if (!c || c.asleep) return; const v = statsOf(s, id, L, { p, z: 'exp', e: x }); if (v) { t.F += v[0]; t.M += v[1]; t.W += v[2]; } };
    for (const id of P.exp[e]) add(id, e);
    for (const id of P.exp[o]) if (kwOf(s, id, 'gigantic', L, { p, z: 'exp', e: o })) add(id, o);
    return t;
  }
  // Un Défenseur retient son expédition (les deux s'il est Gigantesque), même endormi
  function hasDefender(s, p, e, db) {
    use(db); const P = s.players[p], L = active(s);
    if (L.some(a => a.d.k === 'noDef' && a.p === p && a.e === e && okCond(s, a))) return false;
    return ['H', 'C'].some(x => P.exp[x].some(id => { const W = { p, z: 'exp', e: x }; return kwOf(s, id, 'defender', L, W) && (x === e || kwOf(s, id, 'gigantic', L, W)); }));
  }
  // Terrains réels de chaque région (marqueurs et cartes comprises) et limites de Réserve et de Repères : recalculés après chaque action
  function refresh(s) {
    if (!s.players[0] || !s.players[1]) return; const L = active(s);
    for (const r of s.adv) { if (!r.b) r.b = (r.mk ? (r.orig || r.terr) : r.terr).slice(); delete r.orig; const t = r.mk ? [r.mk] : r.b; if (r.terr.join() !== t.join()) r.terr = t.slice(); }
    for (const a of L) if (a.d.k === 'terr' && okCond(s, a)) {
      const I = a.d.sc === 'all' ? s.adv.map((r, i) => i) : a.e ? [s.players[a.p].pos[a.e]].concat(a.d.sc === 'face' ? [s.players[1 - a.p].pos[a.e]] : []) : [];
      for (const i of I) { const r = s.adv[i]; if (!r) continue; r.terr = a.d.add ? (r.terr.includes(a.d.t) ? r.terr : TERR.filter(t => t === a.d.t || r.terr.includes(t))) : [a.d.t]; }
    }
    // Sam & Spook : dès six cartes en défausse, la capacité est acquise pour de bon
    for (const a of L) if (a.d.k === 'six' && !s.cards[a.id].six && s.players[a.p].discard.length >= 6) { s.cards[a.id].six = true; log(s, '→ ' + cname(s, a.id, DBX) + ' : six cartes en défausse, nouvelle capacité acquise pour toute la partie.'); }
    s.players.forEach((P, p) => {
      if (P.rl0 == null) { P.rl0 = P.rl; P.ll0 = P.ll; }
      let r = P.rl0, l = P.ll0;
      for (const a of L) { if (a.d.k === 'rlim' && (a.p === p || a.d.all) && okCond(s, a)) r += a.d.n; if (a.d.k === 'llim' && a.p === p) l = Math.max(l, a.d.v); }
      P.rl = Math.max(0, r); P.ll = Math.max(0, l);
    });
  }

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

  function doAction(s, p, self, a, db, ctx) {
    ctx = ctx || {}; if (s.winner !== null && s.winner !== undefined) return;
    const P = s.players[p], O = s.players[1 - p], c = s.cards[self], nm = () => c ? cname(s, self, DBX) : '', T = ctx.target, tn = () => cname(s, T, DBX), run = (acts, x) => runActs(s, p, self, acts, x || ctx);
    const EN = e => e === 'H' ? 'Héros' : 'Compagnon'; const chars = X => X.exp.H.concat(X.exp.C).filter(id => isChar(s, id));
    const boost = (id, n, max) => { const k = addBoost(s, id, n, max); if (k) log(s, '→ ' + cname(s, id, DBX) + (k > 0 ? ' gagne ' : ' perd ') + Math.abs(k) + ' boost(s).'); return k; };
    switch (a.k) {
      case 'noop': break;
      case 'ab': { const o = CI; CI = a.ci || null; runActs(s, p, self, a.acts, ctx); CI = o; break; }
      case 'afterPlay': { const x = a.x; if (s.cards[x.ctx.target]) runActs(s, x.p, x.self, x.acts, Object.assign({}, x.ctx, { li: info(s, x.ctx.target) })); break; }
      case 'tapX': { const r = tapX(s, p, a.a); if (r) log(s, '→ ' + r); break; }
      case 'stayExp': (s.dk = s.dk || { stay: {}, more: {} }).stay[p + a.e] = 1; if (s.cards[a.id]) { log(s, '→ ' + cname(s, a.id, DBX) + ' est défaussée : l’expédition reste sur place.'); moveTo(s, a.id, 'discard'); } break;
      case 'moreExp': if (s.cards[a.id] && !s.cards[a.id].ex) { s.cards[a.id].ex = true; const k = p + a.e; (s.dk = s.dk || { stay: {}, more: {} }).more[k] = (s.dk.more[k] || 0) + 1; } break;
      case 'sacId': if (s.cards[a.id] && where(s, a.id)) sacrifice(s, a.id); break;
      case 'unflagId': if (s.cards[a.id]) s.cards[a.id][a.f] = false; break;
      case 'moveId': if (s.cards[a.id] && where(s, a.id)) moveTo(s, a.id, a.z, null, a.top, { nosave: 1 }); break;
      // Cartes
      case 'resupply': { const id = resupply(s, p, a.ex); if (a.then) run(a.then, Object.assign({}, ctx, id ? { target: id, li: info(s, id) } : { target: null, li: null })); break; }
      case 'oppResupply': resupply(s, 1 - p, a.ex); if (a.then) run(a.then); break;
      case 'draw': { const n = drawN(s, p, a.n); log(s, '→ ' + P.name + ' pioche ' + n + ' carte' + (n > 1 ? 's' : '') + '.'); break; }
      case 'drawAll': for (const q of [p, 1 - p]) drawN(s, q, 1); log(s, '→ chaque joueur pioche une carte.'); break;
      case 'drawFace': { const q = s.ltq != null ? 1 - s.ltq : 1 - p, n = drawN(s, q, 1); log(s, '→ ' + s.players[q].name + ' pioche ' + n + ' carte.'); break; }
      case 'drawOpp': case 'oppDraw': { const n = drawN(s, 1 - p, a.n || 1); log(s, '→ ' + O.name + ' pioche ' + n + ' carte' + (n > 1 ? 's' : '') + '.'); break; }
      case 'wheel': ctx.cnt = P.hand.length + O.hand.length; for (const q of [p, 1 - p]) s.players[q].hand.slice().forEach(id => moveTo(s, id, 'discard')); for (const q of [p, 1 - p]) drawN(s, q, a.n); log(s, '→ chaque joueur défausse sa main et pioche ' + a.n + ' cartes.'); break;
      case 'discardHand': P.hand.slice().forEach(id => moveTo(s, id, 'discard')); log(s, '→ ' + P.name + ' défausse sa main.'); break;
      case 'resetRes': for (const q of [p, 1 - p]) s.players[q].reserve.slice().forEach(id => { if (id !== s.res) moveTo(s, id, 'discard'); }); log(s, '→ chaque joueur défausse sa réserve.'); for (const q of [p, 1 - p]) for (let i = 0; i < (a.n || 1); i++) resupply(s, q); break;
      case 'revealTop': {
        deckFill(s, P); const id = P.deck[0]; if (!id) break; const d = fiche(s, id), t0 = (d.t || '').toLowerCase(), subs = subtypesOf(s, id, DBX);
        const fit = t => t.split(/ or /).some(w => { w = w.trim(); const mm = w.match(/^character with a base statistic of (\d+)$/); if (mm) return t0 === 'character' && (d.p || []).some(x => num(x) === +mm[1]); const sw = SING(w); return t0 === sw || (sw === 'permanent' && /permanent/.test(t0)) || subs.includes(sw); });
        const r = a.rules.find(x => fit(x.t)), to = r ? r.d : a.other; log(s, '→ ' + P.name + ' révèle ' + cname(s, id, DBX) + (to === 'hand' ? ' et la pioche.' : to === 'reserve' ? ' et la met en réserve.' : to === 'discard' ? ' et la défausse.' : ' (elle reste sur le deck).'));
        if (to === 'hand') { P.deck.shift(); P.hand.push(id); ev(s, { k: 'draw', p, n: 1 }); } else if (to !== 'deck') moveTo(s, id, to); break;
      }
      case 'deckToMana': for (let i = 0; i < a.n; i++) { deckFill(s, P); if (P.deck[0]) moveTo(s, P.deck[0], 'mana'); } log(s, '→ ' + a.n + ' carte(s) du deck de ' + P.name + ' vont dans son mana (épuisées).'); break;
      case 'manaTop': deckFill(s, P); if (P.deck[0]) { moveTo(s, P.deck[0], 'mana'); log(s, '→ ' + P.name + ' met la carte du dessus de son deck en mana (épuisée).'); } break;
      case 'manaAll': for (const X of s.players) { deckFill(s, X); if (X.deck[0]) moveTo(s, X.deck[0], 'mana'); } log(s, '→ chaque joueur met la carte du dessus de son deck en mana (épuisée).'); break;
      case 'readyOrbs': { let r = 0; for (const mo of P.mana) { if (r >= a.n) break; if (mo.ex) { mo.ex = false; r++; } } log(s, '→ ' + r + ' mana redressé(s).'); break; }
      case 'payMana': if (readyMana(P) < a.n) { log(s, '→ pas assez de mana.'); if (a.els) run(a.els); break; } payMana(P, a.n); log(s, '→ ' + P.name + ' paie ' + a.n + '.'); if (a.then) run(a.then); break;
      case 'payCtr': { const h = ((c && c.ctr) || {})[a.name] || 0; if (h < a.c) { log(s, '→ pas assez de compteurs ' + ctn(a.name) + '.'); break; } if (readyMana(P) < a.n) { log(s, '→ pas assez de mana.'); break; } payMana(P, a.n); c.ctr[a.name] = h - a.c; log(s, '→ ' + P.name + ' paie ' + a.n + ' et dépense ' + a.c + ' compteur(s) ' + ctn(a.name) + ' de ' + nm() + '.'); if (a.then) run(a.then); break; }
      // Cette carte
      case 'selfFlag': if (!c || !where(s, self)) break; if (a.f === 'ex') { if (a.v === false) c.ex = false; else exhaust(s, self, p); log(s, '→ ' + nm() + (c.ex ? ' s’épuise.' : ' se redresse.')); break; } if (a.v === false) { if (setFlag(s, self, a.f, false)) log(s, '→ ' + nm() + ' perd ' + FN[a.f] + '.'); } else if (setFlag(s, self, a.f, true)) log(s, '→ ' + nm() + ' devient ' + FN[a.f] + '.'); break;
      case 'selfEx': if (c && !c.ex && where(s, self)) { exhaust(s, self, p); log(s, '→ ' + nm() + ' s’épuise.'); if (a.then) run(a.then); } break;
      case 'selfBoost': if (c) { const w = where(s, self); if (w) boost(self, a.n, a.max != null ? a.max + supMax(s, self, w) : null); } break;
      case 'selfBoostN': if (c) boost(self, a.n); break;
      case 'boostPer': { const n = (countPer(s, p, self, a.per, DBX, ctx) || 0) * a.n; if (c && n > 0) boost(self, n, a.max); break; }
      case 'spendBoost': if (c && c.boost >= a.n) { c.boost -= a.n; log(s, '→ ' + nm() + ' dépense ' + a.n + ' boost(s).'); if (a.then) run(a.then); } else log(s, '→ pas assez de boosts.'); break;
      case 'spendBoostMana': if (c && c.boost >= a.n) { c.boost -= a.n; let r = 0; for (const mo of P.mana) { if (r >= a.r) break; if (mo.ex) { mo.ex = false; r++; } } log(s, '→ ' + nm() + ' dépense ' + a.n + ' boost(s) : ' + r + ' mana redressé(s).'); } else log(s, '→ pas assez de boosts.'); break;
      case 'ctr': if (c) { const n = a.per ? (countPer(s, p, self, a.per, DBX, ctx) || 0) * a.n : a.n, k = addCtr(s, self, a.name, n, a.max); if (k) log(s, '→ ' + nm() + ' gagne ' + k + ' compteur(s) ' + ctn(a.name) + ' (' + c.ctr[a.name] + ').'); } break;
      case 'selfDiscard': if (c && where(s, self)) sacrifice(s, self); break;
      case 'selfReserve': if (c && where(s, self)) { log(s, '→ ' + nm() + ' va en réserve.'); moveTo(s, self, 'reserve'); } break;
      case 'selfMana': if (c && where(s, self)) { log(s, '→ ' + nm() + ' va dans la zone de mana (épuisée).'); if (s.res === self) s.res = null; moveTo(s, self, 'mana'); } break;
      case 'selfSwitch': switchExp(s, self); break;
      case 'complete': if (c && !c.completed) { c.completed = true; log(s, '🏅 ' + nm() + ' est accomplie : nouvelle capacité débloquée.'); refresh(s); } break;
      case 'jinnMana': { const x = s.cards[a.id]; if (!x || !where(s, a.id)) break; const X = s.players[x.owner]; if (X.mana.some(m => m.id === a.id)) break; moveTo(s, a.id, 'mana'); log(s, '→ ' + cname(s, a.id, DBX) + ' va dans la zone de Mana (épuisé).'); break; }
      // La carte visée
      case 'itBoost': boost(T, a.n); break;
      case 'itFlag': if (setFlag(s, T, a.f, true)) log(s, '→ ' + tn() + ' devient ' + FN[a.f] + '.'); break;
      case 'itUnflag': if (setFlag(s, T, a.f, false)) log(s, '→ ' + tn() + ' perd ' + FN[a.f] + '.'); break;
      case 'itFlagEx': if (s.cards[T] && (where(s, T) || {}).z === 'reserve') exhaust(s, T, p); break;
      case 'itSwitch': switchExp(s, T); break;
      case 'itDiscard': if (T && s.cards[T] && where(s, T)) sacrifice(s, T); break;
      case 'wake': { const t = s.cards[T]; if (t && t.asleep) { t.asleep = false; setFlag(s, T, 'anchored', true); log(s, '→ ' + tn() + ' se réveille et devient ancré.'); } break; }
      // Groupes
      case 'readyRes': P.reserve.forEach(id => s.cards[id].ex = false); log(s, '→ toutes les cartes de la réserve de ' + P.name + ' se redressent.'); break;
      case 'allBoost': chars(P).forEach(id => { if (!(a.other && id === self) && (!a.sub || subtypesOf(s, id, DBX).includes(a.sub))) boost(id, a.n); }); break;
      case 'exAllRes': for (const X of s.players) X.reserve.forEach(id => { if (id !== s.res) exhaust(s, id, p); }); log(s, '→ toutes les cartes en réserve sont épuisées.'); break;
      case 'resBoostAll': case 'resBoost': P.reserve.forEach(id => { if (id !== s.res && (a.k === 'resBoost' && !a.subs.includes('character') ? subtypesOf(s, id, DBX).some(x => a.subs.includes(x)) : isChar(s, id))) boost(id, a.n); }); break;
      case 'doubleBoost': chars(P).concat(P.reserve.filter(id => isChar(s, id))).forEach(id => boost(id, s.cards[id].boost)); break;
      case 'eachFlag': for (const X of s.players) for (const id of chars(X)) if (!a.other || id !== self) setFlag(s, id, a.f, true); log(s, '→ chaque ' + (a.other ? 'autre ' : '') + 'personnage devient ' + FN[a.f] + '.'); break;
      case 'wipe': for (const X of s.players) for (const id of [...X.exp.H, ...X.exp.C, ...X.lm, ...X.reserve]) if (id !== self && id !== s.res && s.cards[id]) moveTo(s, id, 'discard'); log(s, '→ toutes les autres cartes en jeu et en réserve sont défaussées.'); break;
      case 'othersToReserve': { const e = expOf(s, self); if (e) P.exp[e].slice().forEach(id => { if (id !== self && isChar(s, id)) moveTo(s, id, 'reserve'); }); log(s, '→ les autres personnages de l’expédition retournent en réserve.'); break; }
      case 'allSwitch': { const H = P.exp.H.filter(id => isChar(s, id)), C = P.exp.C.filter(id => isChar(s, id)); H.concat(C).forEach(id => switchExp(s, id)); break; }
      case 'expBoost': case 'expBoostMine': { const e = a.k === 'expBoostMine' ? (expOf(s, self) || ctx.e) : (a.e === 'C' ? 'C' : 'H'); if (e) { const X = a.k === 'expBoost' && a.opp ? O : P; chars(X).forEach(id => { const w = where(s, id); if (w.e === e || kwOf(s, id, 'gigantic', null, w)) boost(id, a.n); }); } break; }
      // Expéditions
      case 'myExpFwd': { const e = expOf(s, self) || ctx.e; if (e) moveExp(s, p, e, 1); break; }
      case 'myExpBack': { const e = expOf(s, self) || ctx.e; if (e) moveExp(s, p, e, -1); break; }
      case 'expFwd': moveExp(s, p, a.e === 'C' ? 'C' : 'H', 1); break;
      case 'oppBack': { const e = expOf(s, self) || ctx.e, b = e && O.pos[e]; if (e) { moveExp(s, 1 - p, e, -1); if (a.swap && O.pos[e] !== b) moveExp(s, 1 - p, e === 'H' ? 'C' : 'H', 1); } break; }
      case 'ascend': ascend(s, p, a.e === 'C' ? 'C' : 'H', self); break;
      case 'ascendMine': { const e = expOf(s, self) || ctx.e; if (e) ascend(s, p, e, self); break; }
      case 'noMoveAll': for (const X of s.players) X.noMove = { H: true, C: true }; log(s, '→ aucune expédition ne peut avancer aujourd’hui.'); break;
      case 'setFirst': s.first = a.rel === 0 ? p : 1 - p; log(s, '→ ' + s.players[s.first].name + ' est premier joueur.'); break;
      case 'win': s.winner = p; s.phase = 'END'; s.step = 'END'; log(s, '🏆 ' + P.name + ' remporte la partie (effet de ' + nm() + ') !'); break;
      case 'forcePass': if (s.step === 'AFTERNOON' && !s.passed[p]) { ev(s, { k: 'pass', p, first: !s.passed[1 - p] }); s.passed[p] = true; log(s, '→ ' + P.name + ' passe (fin de son après-midi).'); if (a.then) run(a.then); } break;
      case 'afterYou': if (s.step === 'AFTERNOON' && s.turn === p && !s.passed[1 - p]) { s.turn = 1 - p; s.nt = true; log(s, '→ « Après vous » : ' + P.name + ' termine son tour sans passer.'); } else log(s, '→ « Après vous » : sans effet, l’adversaire a déjà passé.'); break;
      // Marqueurs de terrain
      case 'markerChoice': {
        const N = { F: 'Forêt', M: 'Montagne', W: 'Océan' }, opts = s.adv.map((r, i) => r.up ? { label: 'Région ' + (i + 1) + ' (' + r.terr.map(x => N[x]).join(' + ') + ') → ' + N[a.t], acts: [{ k: 'setMarker', i, t: a.t, hero: !!a.hero }] } : null).filter(Boolean);
        if (!opts.length) { log(s, '→ aucune région visible.'); break; } if (a.opt || a.hero) opts.push({ label: 'Ne pas poser de marqueur', acts: [] });
        s.choices.push({ p, kind: 'option', opt: false, opts, left: 1, label: 'Où poser le marqueur ' + N[a.t] + ' ?', src: self, ctx: {}, ci: CI }); break;
      }
      case 'setMarker': { const r = s.adv[a.i]; if (!r) break; if (!r.b) r.b = r.terr.slice(); r.mk = a.t; if (a.hero) { const i = (P.markers || []).indexOf(a.t); if (i >= 0) P.markers.splice(i, 1); } refresh(s); log(s, '→ marqueur de terrain posé : la région ' + (a.i + 1) + ' devient ' + ({ F: 'Forêt', M: 'Montagne', W: 'Océan' })[a.t] + '.'); break; }
      case 'liftMarker': { const r = s.adv[a.i]; if (r && r.mk) { delete r.mk; refresh(s); } break; }
      case 'markerMove': {
        const N = { F: 'Forêt', M: 'Montagne', W: 'Océan' }, e = expOf(s, self); if (!e) break; const to = P.pos[e], from = s.adv.map((r, i) => r.mk === a.t && i !== to ? i : -1).filter(i => i >= 0); if (!from.length) { log(s, '→ aucun marqueur ' + N[a.t] + ' à déplacer.'); break; }
        s.choices.push({ p, kind: 'option', opt: false, left: 1, label: 'Déplacer un marqueur vers ma région ?', src: self, ctx: {}, ci: CI, opts: from.map(i => ({ label: 'Depuis la région ' + (i + 1), acts: [{ k: 'liftMarker', i }, { k: 'setMarker', i: to, t: a.t }] })).concat([{ label: 'Non', acts: [] }]) }); break;
      }
      case 'heroMarker': { const N = { F: 'Forêt', M: 'Montagne', W: 'Océan' }, L = P.markers || []; if (!L.length) break; s.choices.push({ p, kind: 'option', opt: false, left: 1, label: 'Poser un de tes marqueurs de terrain ?', src: self, ctx: {}, ci: CI, opts: [...new Set(L)].map(t => ({ label: 'Marqueur ' + N[t], acts: [{ k: 'markerChoice', t, hero: true }] })).concat([{ label: 'Pas maintenant', acts: [] }]) }); break; }
      // Jetons
      case 'token': { const e0 = expOf(s, self) || ctx.e || 'H', at = a.where === 'both' ? ['H', 'C'] : a.where === 'H' || a.where === 'C' ? [a.where] : a.where === 'other' ? [(expOf(s, self) || 'C') === 'H' ? 'C' : 'H'] : [a.e || e0]; let ids = []; for (const e of at) ids = ids.concat(putTok(s, p, e, a.tok, a.count || 1, p)); if (a.then) run(a.then, Object.assign({}, ctx, { target: ids[0], li: null })); break; }
      case 'tokIn': { const ids = putTok(s, a.q != null ? a.q : p, a.e, a.tok, a.n || 1, p); if (a.then) run(a.then, Object.assign({}, ctx, { target: ids[0], e: a.e, li: null })); break; }
      case 'tokenAt': putTok(s, a.rel === 0 ? p : 1 - p, a.e, a.tok, 1, p); break;
      case 'tokFacing': { const e = expOf(s, self) || ctx.e; if (e) { const ids = putTok(s, 1 - p, e, a.tok, 1, p); if (a.f) ids.forEach(id => setFlag(s, id, a.f, true)); } break; }
      case 'lmToken': putLmTok(s, p, a.n, 1, p); break; case 'lmTokenOpp': putLmTok(s, 1 - p, a.n, 1, p); break;
      // Suite, choix, conditions
      case 'seq': { if (a.distinct) { const f = a.list[0]; if (f && f.k === 'choose' && f.kind !== 'exp') { doMore(s, p, self, { k: 'multi', n: a.list.length, any: true, a: toFlt(f) }, ctx); break; } const g = 'g' + (s.nid++); (s.picked = s.picked || {})[g] = []; run(a.list.map(x => Object.assign({}, x, { grp: g }))); break; } run(a.list); break; }
      case 'if': { const r = evalCond(s, p, self, a.c, DBX, ctx); if (!a.q && !r && !(a.o || []).length) log(s, '→ ' + nm() + ' : condition non remplie.'); run(r ? a.t : a.o || []); break; }
      case 'choose': {
        if (a.kind === 'exp' || a.kind === 'anyexp' || a.kind === 'yesno') { s.choices.push({ p, kind: a.kind, opt: !!a.opt || a.kind === 'yesno', act: a.act, label: a.label, src: self, ctx: ctxOf(ctx), ci: CI, grp: a.grp || null }); break; }
        const ch = mkCh(s, p, self, a, ctx); if (a.xtra) ch.xtra = a.xtra; if (hasTargets(s, ch, DBX)) s.choices.push(ch); else { log(s, '→ aucune cible possible, effet ignoré.'); if (a.els) run(a.els); } break;
      }
      case 'chooseOpp': { const ch = mkCh(s, 1 - p, self, a, ctx); ch.fx = 1; if (hasTargets(s, ch, DBX)) s.choices.push(ch); break; }
      case 'chooseCtr': doAction(s, p, self, { k: 'choose', kind: 'flt', f: { z: ['exp', 'lm', 'reserve'], who: 'me', ctr: a.n }, act: { k: 'rmCtr', n: a.n, then: a.then } }, DBX, ctx); break;
      case 'choosePer': { const n = (countPer(s, p, self, a.per, DBX, ctx) || 0) * a.n; if (n > 0) doAction(s, p, self, { k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'boost', n } }, DBX, ctx); else log(s, '→ aucun boost à donner.'); break; }
      case 'chooseDyn': { const mx = countPer(s, p, self, a.per, DBX, ctx) || 0; doAction(s, p, self, Object.assign(toFlt({ k: 'choose', kind: a.kind, act: a.act, max: mx })), DBX, ctx); break; }
      case 'options': {
        // Une question Oui / Non dont le « Oui » est impossible ne se pose pas
        if (a.ask) { const f = a.opts[0].acts[0]; let no = !f; if (f) { if (f.k === 'selfFlag' && f.f === 'ex' && f.v !== false && c && c.ex) no = true; if (f.k === 'payMana' && readyMana(P) < f.n) no = true; if (f.k === 'spendBoost' && !(c && c.boost >= f.n)) no = true; if (f.k === 'spendCtr' && (ctrOf(s, self, f.name) < f.n || (f.ex && c && c.ex))) no = true; if (f.k === 'chooseCtr' && !hasTargets(s, mkCh(s, p, self, { k: 'choose', kind: 'flt', f: { z: ['exp', 'lm', 'reserve'], who: 'me', ctr: f.n }, act: { k: 'noop' } }, ctx), DBX)) no = true; if (f.k === 'payMana' && f.then && f.then[0] && f.then[0].k === 'choose' && !NOZ.includes(f.then[0].kind) && !hasTargets(s, mkCh(s, p, self, f.then[0], ctx), DBX)) no = true; }
          if (no) { if (a.opts[1].acts.length) run(a.opts[1].acts); break; } }
        else if (a.opts[0] && a.opts[0].acts[0] && a.opts[0].acts[0].k === 'selfFlag' && a.opts[0].acts[0].f === 'ex' && c && c.ex) break;
        let n = a.n || 1; if (a.per) n = Math.max(0, (countPer(s, p, self, a.per, DBX, ctx) || 0) + (a.add || 0)); if (n <= 0) break;
        const opts = a.opts.map(o => { const x = Object.assign({}, o); if (o.bi != null && CI && c) { const d = fiche(s, self), fr = clausesOf((CI.s === 'e' ? d.e : d.x) || ''); if (fr.length === clausesOf((CI.s === 'e' ? d.ee : d.xe) || '').length && fr[o.bi]) x.label = fr[o.bi].replace(/^•\s*/, '').replace(/[\[\]#]/g, ''); } return x; }); if (a.upto) opts.push({ label: n > 1 ? 'Rien de plus' : 'Aucune', acts: [], stop: 1 });
        s.choices.push({ p, kind: 'option', opt: false, opts, left: n, rep: a.rep ? 1 : 0, ask: a.ask ? 1 : 0, label: a.label || (a.ask ? 'Utiliser cet effet ?' : n > 1 ? 'Choisis ' + n + ' effets (un à la fois)' : 'Choisis un effet'), src: self, ctx: ctxOf(ctx), ci: CI }); break;
      }
      case 'afterRest': (s.afterRest = s.afterRest || []).push({ p, self, act: a.act, acts: a.acts, ctx: Object.assign(ctxOf(ctx), { e: expOf(s, self) || ctx.e }) }); log(s, '→ effet prévu après le repos de cette nuit.'); break;
      // « Le prochain… » (ancien vocabulaire)
      case 'disc': doMore(s, p, self, { k: 'next', f: { ty: { character: 'C', spell: 'S', permanent: 'P' }[a.t] }, turn: true, less: a.n, min: a.min || 0 }, ctx); break;
      case 'nextBoost': doMore(s, p, self, { k: 'next', f: { ty: { character: 'C', spell: 'S', permanent: 'P' }[a.t] }, turn: true, acts: [{ k: 'itB', n: a.n }] }, ctx); break;
      case 'nextFlag': doMore(s, p, self, { k: 'next', f: Object.assign({ ty: 'C' }, a.max != null ? { max: a.max } : {}), turn: true, acts: [{ k: 'itF', f: a.f }] }, ctx); break;
      case 'nextR': doMore(s, p, self, { k: 'next', f: { ty: 'C' }, turn: true, from: 'hand', r: 1 }, ctx); break;
      case 'noFleet': doMore(s, p, self, { k: 'next', f: { ty: 'S' }, turn: true, noFleet: 1 }, ctx); break;
      case 'rush': doMore(s, p, self, { k: 'playNow', rush: 1, n: 1, opt: true, f: { z: ['hand', 'reserve'], who: 'me' }, then: a.then }, ctx); break;
      case 'allJ': doMore(s, p, self, { k: 'eachJ', ty: 'P' }, ctx); break;
      default: if (doMore(s, p, self, a, ctx) === false) log(s, '⚠ action inconnue : ' + a.k);
    }
  }
  function tapX(s, p, a) { const o = s.choices.splice(0), t = s.turn; const r = tap(s, p, a); s.choices.push(...o); return r; }
  function cname(s, id, db) { const c = s.cards[id], n = c ? (c.tok ? c.tok.n : ((db[c.ref] || {}).n || '?')) : '?'; if (c) { if (NAMED.length > 60) NAMED = NAMED.slice(-20); NAMED.push([n, c.tok ? '_' + c.tok.n : c.ref]); } return n; }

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

  // ---------- Capacités déclenchées (« Lorsque… ») ----------
  function ev(s, e) { const c = e.id && s.cards[e.id]; if (c && e.ref === undefined) { e.ref = c.ref; if (c.tok) e.tk = { n: c.tok.n }; } (s.ev = s.ev || []).push(e); }
  // La carte jouée, sacrifiée… correspond-elle à la description ? (elle peut avoir déjà quitté le jeu)
  function cardIs(s, e, f) {
    const d = e.tk ? (TOKF[e.tk.n] || NOF) : DBX[e.ref] || NOF, li = e.li, T = li ? li.t : e.tk ? 'CHARACTER' : d.t, sub = li ? li.sub : e.tk && s.cards[e.id] ? subtypesOf(s, e.id, DBX) : (d.ste || []).map(x => x.replace(/#/g, '').toLowerCase()), al = alsoT(d);
    if (f.ty && !(f.ty === 'C' ? T === 'CHARACTER' : f.ty === 'S' ? T === 'SPELL' || al === 'SPELL' : f.ty === 'P' ? /PERMANENT/.test(T) || /PERMANENT/.test(al) : f.ty === 'CP' ? T === 'CHARACTER' || /PERMANENT/.test(T) : true)) return false;
    if (f.sub && !f.sub.some(x => sub.includes(x))) return false; if (f.nsub && f.nsub.some(x => sub.includes(x))) return false; if (f.tok === false && e.tk) return false; if (f.tok === true && !e.tk) return false;
    if (f.terr || f.single || f.asc) { const r = e.e && regionOf(s, e.p, e.e); if (!r || (f.terr && !r.terr.includes(f.terr)) || (f.single && r.terr.length !== 1) || (f.asc && !((s.players[e.p].asc || {})[e.e]))) return false; }
    const hc = num(d.c), bc = e.bc != null ? e.bc : hc, v = f.bc ? bc : hc; if (f.min != null && v < f.min) return false; if (f.max != null && v > f.max) return false; if (f.bst != null && !(d.p || []).some(x => num(x) === f.bst)) return false; return true;
  }
  const sameExp = (s, e, id, w) => w.z === 'exp' && (w.e === e.e || !!kwOf(s, id, 'gigantic', null, w) || (!!s.cards[e.id] && !!kwOf(s, e.id, 'gigantic')));
  // [en-tête, événements, condition(s, e, id, w, m)]
  const TRIG = [
    [/^when (another|an?) (non-token )?([a-z]+)(?: or (a token|[a-z]+))? joins (your expeditions|my expedition|your other expedition|the expedition facing me|one of your expeditions that(?:'s| is) behind)$/, ['join', 'join1'], (s, e, id, w, m) => {
      if (e.k === 'join1' && m[5] === 'your expeditions') return false; if (e.ref === undefined || (e.id === id && m[1] === 'another')) return false; const sub = e.tk && s.cards[e.id] ? subtypesOf(s, e.id, DBX) : cardSubs(e);
      const is = x => x === 'character' ? true : x === 'a token' ? !!e.tk || !!(DBX[e.ref] || {}).sig : sub.includes(x); if (!(is(m[3]) || (m[4] && is(m[4])))) return false; if (m[2] && (e.tk || (DBX[e.ref] || {}).sig)) return false;
      if (m[5] === 'the expedition facing me') return w.p !== e.p && sameExp(s, e, id, w); if (w.p !== e.p) return false; if (/behind/.test(m[5])) return e.k !== 'join1' && behind(s, w.p, e.e); if (m[5] === 'your expeditions') return true; if (m[5] === 'my expedition') return id !== e.id && sameExp(s, e, id, w); return w.z === 'exp' && w.e !== e.e && id !== e.id;
    }],
    [/^when you play (another |an? )(.+?)( from reserve)?$/, ['card'], (s, e, id, w, m, h) => { if (w.p !== e.p) return false; if (id === e.id) return false; if (m[3] && e.from !== 'reserve') return false; const g = m[2].match(/^character with hand cost greater than or equal to my number of (\w+) counters$/); if (g) return (DBX[e.ref] || {}).t === 'CHARACTER' && num(DBX[e.ref].c) >= ((s.cards[id].ctr || {})[g[1]] || 0); const f = nounF(m[2]); return !!f && cardIs(s, e, f); }],
    [/^when an opponent plays (an? )(.+?)( from reserve)?$/, ['card'], (s, e, id, w, m) => { if (w.p === e.p || (m[3] && e.from !== 'reserve')) return false; const f = nounF(m[2]); return !!f && cardIs(s, e, f); }],
    [/^when i gain (?:1|one) or more boosts$/, ['boost'], (s, e, id) => id === e.id], [/^when a character( you control| in your reserve)? gains (?:1|one) or more boosts$/, ['boost'], (s, e, id, w, m) => !m[1] ? true : w.p === e.p && (m[1] === ' you control' ? e.z === 'exp' : e.z === 'reserve')],
    [/^when i gain \[\[(\w+)\]\]$/, ['flag'], (s, e, id, w, m) => id === e.id && e.f === m[1]], [/^when (a|another) character you control gains \[\[(\w+)\]\]$/, ['flag'], (s, e, id, w, m) => w.p === e.p && e.f === m[2] && (m[1] === 'a' || id !== e.id)], [/^when a non-token character you control gains (?:1|one) or more boosts$/, ['boost'], (s, e, id, w) => w.p === e.p && e.z === 'exp' && !!s.cards[e.id] && !s.cards[e.id].tok && !(DBX[s.cards[e.id].ref] || {}).sig],
    [/^when an opponent draws one or more cards or (?:does \[resupply\]|\[resupplies\])$/, ['draw', 'resup'], (s, e, id, w) => w.p !== e.p], [/^when you draw one or more cards$/, ['draw'], (s, e, id, w) => w.p === e.p],
    [/^when a card leaves your reserve during the afternoon$/, ['resOut'], (s, e, id, w) => w.p === e.p && s.step === 'AFTERNOON' && id !== e.id], [/^when a card goes from your deck or hand to reserve$/, ['resIn'], (s, e, id, w) => w.p === e.p && ['deck', 'hand'].includes(e.from)], [/^when you put a card from your hand in reserve$/, ['resIn'], (s, e, id, w) => w.p === e.p && e.from === 'hand'],
    [/^when you exhaust a card in reserve$/, ['exRes'], (s, e, id, w) => w.p === e.p], [/^when you make a \[gift\]$/, ['gift'], (s, e, id, w) => w.p === e.p],
    [/^when a (non-token )?character leaves your expeditions$/, ['leave', 'xout'], (s, e, id, w, m) => w.p === e.p && id !== e.id && (e.k === 'xout' || e.chr) && !(m[1] && e.tk)],
    [/^when a card (?:joins|goes to) the discard pile$/, ['disc'], (s, e, id) => id !== e.id], [/^when you discard a card from your hand( or your reserve)?$/, ['disc'], (s, e, id, w, m) => w.p === e.p && id !== e.id && !e.play && (e.from === 'hand' || (!!m[1] && e.from === 'reserve'))], [/^when a card is discarded from your hand$/, ['disc'], (s, e, id, w) => w.p === e.p && !e.play && e.from === 'hand'], [/^when a card goes directly from your hand to reserve$/, ['resIn'], (s, e, id, w) => w.p === e.p && e.from === 'hand'], [/^when i'm discarded from your hand$/, ['disc'], (s, e, id) => id === e.id && e.from === 'hand'],
    [/^when you sacrifice (another |an? )(.+)$/, ['sac'], (s, e, id, w, m) => { if (w.p !== e.p || (m[1] === 'another ' && id === e.id)) return false; const f = nounF(m[2]); return !!f && cardIs(s, e, f); }],
    [/^when i'm sacrificed(?:, if i was (not )?\[\[fleeting\]\])?$/, ['sac'], (s, e, id, w, m, h) => id === e.id && (!/if i was/.test(h) || (m[1] ? !e.fl : !!e.fl))],
    [/^when i leave the expedition zone(?:, if i was \[\[fleeting\]\])?$/, ['leave'], (s, e, id, w, m, h) => id === e.id && (!/if i was/.test(h) || !!e.fl)], [/^when i leave the expedition zone, for each of my boosts$/, ['leave'], (s, e, id) => id === e.id && e.b > 0], [/^when i leave an \[\[ascended\]\] expedition$/, ['leave'], (s, e, id) => id === e.id && !!e.asc], [/^when i leave your landmark zone$/, ['lmOut'], (s, e, id) => id === e.id],
    [/^when i go to (?:your )?reserve from (the expedition zone|your expeditions|your hand|anywhere)(?:, if i had (\d+) or more boosts)?$/, ['leave', 'handRes'], (s, e, id, w, m) => id === e.id && (e.k === 'handRes' ? /hand|anywhere/.test(m[1]) : /exped|anywhere/.test(m[1]) && e.to === 'reserve') && (!m[2] || (e.b || 0) >= +m[2])],
    [/^when any player passes$/, ['pass'], () => true], [/^when you create one or more tokens$/, ['tokc'], (s, e, id, w) => w.p === e.p && !e.copy && !e.i], [/^when a \{([dt])\} ability is activated on your turn$/, ['ab'], (s, e, id, w, m) => s.ap === w.p && e.w === m[1]], [/^when i leave the expedition zone, if i was \[\[boosted\]\]$/, ['leave'], (s, e, id) => id === e.id && (e.b || 0) > 0],
    [/^when you pass( first| after your opponents?)?$/, ['pass'], (s, e, id, w, m) => w.p === e.p && (!m[1] || (m[1] === ' first' ? e.first : !e.first))], [/^when an opponent passes$/, ['pass'], (s, e, id, w) => w.p !== e.p],
    [/^when you create a token( character)?$/, ['tokc'], (s, e, id, w, m) => w.p === e.p && !e.copy && (!m[1] || !e.lm)], [/^when another permanent joins your expeditions or landmarks$/, ['permIn'], (s, e, id, w) => w.p === e.p && id !== e.id],
    [/^when you roll one or more dice$/, ['dice'], (s, e, id, w) => w.p === e.p], [/^the first time you roll a die each day$/, ['dice'], (s, e, id, w) => w.p === e.p && e.first], [/^when you reveal a card this way$/, ['rev'], (s, e, id, w) => w.p === e.p],
    [/^when i gain my third trial counter$/, ['trial3'], (s, e, id) => id === e.id], [/^when (two|three) \{([dt])\} abilities are activated on one of your turns$/, ['ab'], (s, e, id, w, m) => w.p === e.p && s.ap === w.p && e.w === m[2] && e.n === nw(m[1])],
    [/^when (my expedition|one of your expeditions|one or more of your ascended expeditions) moves forward(?: due to \{([vmo])\}| (\[due to ascension\]))?$/, ['fwd'], (s, e, id, w, m) => w.p === e.p && (m[1] !== 'my expedition' || (w.z === 'exp' && (w.e === e.e || !!kwOf(s, id, 'gigantic', null, w)))) && (!/ascended/.test(m[1]) || !!e.up) && (!m[2] || (e.due || []).includes(TERK[m[2]])) && (!m[3] || !!e.asc)],
    [/^when both of your expeditions move forward \[due to ascension\]$/, ['fwd2'], (s, e, id, w) => w.p === e.p], [/^when my expedition fails to move forward during dusk$/, ['fail'], (s, e, id, w) => w.p === e.p && w.z === 'exp' && (w.e === e.e || !!kwOf(s, id, 'gigantic', null, w))]
  ];
  const cardSubs = e => e.tk ? [] : ((DBX[e.ref] || {}).ste || []).map(x => x.replace(/#/g, '').toLowerCase());
  const nounF = memo(x => { const o = np(x + ' from your hand'); return o ? o.f : null; });
  const headOf = memo(h => { const L = []; for (const [re, k, who] of TRIG) { const m = h.match(re); if (m) L.push({ k, who, m }); } return L.length ? L : NONE; });
  // Capacités déclenchées d'un texte, déjà reliées à leurs événements
  const trigs = memo(t => { const L = []; for (const A of abil(t)) if (A.k === 'when') for (const h of headOf(A.h)) L.push({ A, k: h.k, who: h.who, m: h.m, h: A.h }); return L.length ? L : NONE; });
  function processEvents(s, db) {
    use(db); let guard = 0;
    while (s.ev && s.ev.length && guard++ < 300) {
      const e = s.ev.shift(); if (s.winner !== null) { s.ev = []; return; }
      // Puissant Djinn : « Si je devais quitter la zone d'Expédition, vous pouvez me mettre dans la zone de Mana à la place »
      if (e.k === 'leave' && e.to !== 'mana' && s.cards[e.id] && !e.tk && /if i would leave the expedition zone, you may put me in my owner's mana zone instead/i.test(fiche(s, e.id).xe || '')) {
        const dj = fiche(s, e.id), nm = cname(s, e.id, DBX), dr = /if you don't, draw a card/i.test(dj.xe || '');
        s.choices.push({ p: s.cards[e.id].owner, kind: 'option', opt: false, left: 1, src: e.id, label: nm + ' quitte l’expédition : le mettre dans ta zone de Mana à la place ?', opts: [{ label: 'Oui, en Mana (épuisé)', acts: [{ k: 'jinnMana', id: e.id }] }, { label: dr ? 'Non, je pioche une carte' : 'Non', acts: dr ? [{ k: 'draw', n: 1 }] : [] }] });
      }
      // Sam & Spook, une fois six cartes en défausse
      if (e.k === 'disc' && e.from === 'hand' && !e.play) { const h = s.cards[s.players[e.p].hero]; if (h && h.six && s.cards[e.id] && (where(s, e.id) || {}).z === 'discard') { moveTo(s, e.id, 'reserve'); log(s, '→ ' + cname(s, e.id, DBX) + ' retourne dans la Réserve de ' + s.players[e.p].name + '.'); } }
      const run = (id, w, txt, sec, ref, ctl) => {
        for (const t of trigs(txt)) {
          if (!t.k.includes(e.k) || !t.who(s, e, id, w, t.m, t.h)) continue;
          const acts = actsOf(t.A), n0 = s.cards[id] ? cname(s, id, DBX) : (TOKF[(e.tk || {}).n] || DBX[ref] || {}).n || '?'; if (!acts) { log(s, '⚠ ' + n0 + ' : capacité déclenchée à appliquer à la main.'); continue; }
          const ctx = { target: e.id, e: w.z === 'exp' ? w.e : e.e, roll: e.r, fl: e.fl, b: e.b }; if (e.li) ctx.li = e.li; if (e.k === 'tokc') ctx.tok = { q: e.q, e: e.e, tok: e.tok || null, lm: e.lm || null, res: e.res ? 1 : 0 }; if (e.k === 'gift') ctx.tok = { gift: e.w, ex: e.ex, e: e.e, tok: e.tok || null, lm: e.lm || null };
          if (e.k === 'fwd') ctx.e = e.e; const o = CI; CI = { r: ref, s: sec, i: t.A.i }; const times = /for each of my boosts$/.test(t.h) ? e.b : 1; const L = []; for (let i = 0; i < times; i++) L.push(...acts); casting(s, id, () => runActs(s, ctl, id, L, ctx)); CI = o;
        }
      };
      const ids = []; for (const X of s.players) if (X) ids.push(...(X.hero ? [X.hero] : []), ...X.exp.H, ...X.exp.C, ...X.lm, ...X.reserve);
      for (const id of ids) {
        const c = s.cards[id]; if (!c) continue; const d = fiche(s, id); if (!d.xe && !d.ee) continue; if (['leave', 'sac', 'handRes', 'lmOut'].includes(e.k) && id === e.id) continue; const w = where(s, id); if (!w) continue;
        if (w.z === 'hero' && s.day === 1 && /ignore my abilit/i.test(d.xe || '')) continue;
        if (w.z === 'reserve') { const t = resTxt(c, d); if (t) run(id, w, t, 'e', c.ref, w.p); } else { run(id, w, d.xe || '', 'x', c.ref || '__token', w.p); if (c.completed && /^\[\[Completed\]\]/i.test(d.ee || '')) run(id, w, d.ee, 'e', c.ref, w.p); }
      }
      // La carte qui vient de partir (elle n'est plus en jeu, mais sa capacité compte)
      if (['leave', 'sac', 'handRes', 'lmOut', 'disc'].includes(e.k)) { const d = e.tk ? TOKF[e.tk.n] : DBX[e.ref]; if (d && d.xe) run(e.id, { p: e.p, z: 'gone', e: e.e }, d.xe, 'x', e.ref, e.p); }
    }
    refresh(s);
  }
  // Choisir : applique la réponse d'un joueur
  function toughCost(s, ch, id, W) { let t = 0; if (W && W.p !== ch.p && !ch.fx && ['exp', 'lm', 'reserve'].includes(W.z)) t = kwOf(s, id, 'tough', null, W); if (ch.xtra && ['exp', 'lm'].includes(W.z) && !s.cards[id].tok && num(fiche(s, id).c) >= ch.xtra.min) t += ch.xtra.n; return t; }
  function targetErr(s, ch, id) {
    const W = s.cards[id] && where(s, id); const r = fits(s, ch.p, ch.src, ch.f, id, W); if (r) return r;
    if (ch.grp && ((s.picked || {})[ch.grp] || []).includes(id)) return 'Cette cible a déjà été choisie : prends-en une autre.';
    if (s.only && s.only.id === ch.src && !ch.fx) { const q = fits(s, ch.p, ch.src, Object.assign({ z: ['exp'], ty: 'C' }, s.only.f), id, W); if (q) return q; }
    const t = toughCost(s, ch, id, W); if (t > readyMana(s.players[ch.p])) return 'Coriace ' + t + ' : il faut ' + t + ' mana pour cibler cette carte.'; return null;
  }
  function canTarget(s, ch, id, db) { use(db); if (ch.kind === 'pick') return (ch.can || ch.ids).includes(id) ? null : 'Choisis une des cartes montrées.'; return ch.kind === 'flt' ? targetErr(s, ch, id) : 'x'; }
  function hasTargets(s, ch, db) {
    if (ch.kind === 'pick') return (ch.can || ch.ids).length > 0; if (ch.kind !== 'flt') return true;
    const z = ch.f.or ? [...new Set([].concat(...ch.f.or.map(x => x.z)))] : ch.f.z; for (const q of [0, 1]) if (s.players[q]) for (const id of pool(s, q, z)) if (targetErr(s, ch, id) === null) return true; return false;
  }
  function nbTargets(s, ch) { let n = 0; const z = ch.f.or ? [...new Set([].concat(...ch.f.or.map(x => x.z)))] : ch.f.z; for (const q of [0, 1]) for (const id of pool(s, q, z)) if (targetErr(s, ch, id) === null) n++; return n; }
  function applyChoice(s, ch, target, db) {
    use(db); const p = ch.p, P = s.players[p], a = ch.act || {}, ctx = Object.assign({}, ch.ctx || {}), src = ch.src, none = target === null || target === undefined; CI = ch.ci || null; const run = (acts, x) => runActs(s, p, src, acts, x || ctx);
    if (ch.kind === 'yesno') { if (target === 'yes') run([a]); else log(s, '→ ' + P.name + ' refuse.'); return null; }
    if (none) { if (ch.multi && ch.multi.done > 1) { if (ch.multi.fin && ch.multi.any) run(ch.multi.fin); return null; } if (!ch.quiet) log(s, '→ ' + P.name + ' ne choisit rien.'); if (ch.els) run(ch.els); return null; }
    if (ch.kind === 'option') {
      const i = +target, o = ch.opts[i]; if (!o) return 'Option invalide'; log(s, '→ ' + P.name + ' choisit : ' + o.label, o.bi != null && ch.ci ? { ci: ch.ci, bi: o.bi } : null);
      const rest = ch.rep ? ch.opts : ch.opts.filter((x, k) => k !== i); run(o.acts);
      if (ch.left > 1 && rest.length && !o.stop) s.choices.push(Object.assign({}, ch, { opts: rest, left: ch.left - 1 })); return null;
    }
    if (ch.kind === 'exp') { const far = ch.any && String(target).match(/^([01])([HC])$/); if (far) { run([Object.assign({}, a, { e: far[2], q: +far[1], where: 'one' })]); return null; } if (target !== 'H' && target !== 'C') return 'Choisis une expédition.'; if (a.k === 'playGo') { const r = playable(s, p, a.id, a.o, target); if (r) return r; } run([Object.assign({}, a, { e: target, where: 'one' })]); return null; }
    if (ch.kind === 'anyexp') {
      const mm = String(target).match(/^([01])([HC])$/); if (!mm || (ch.only && !ch.only.includes(target))) return 'Choisis une expédition.'; const tp = +mm[1], te = mm[2], X = s.players[tp], en = te === 'H' ? 'Héros' : 'Compagnon', cx = Object.assign({}, ctx, { e: te, q: tp }), chars = () => X.exp[te].concat(X.exp[te === 'H' ? 'C' : 'H'].filter(id => kwOf(s, id, 'gigantic'))).filter(id => isChar(s, id));
      if (a.k === 'expToReserve') { log(s, '→ les personnages de l’expédition ' + en + ' de ' + X.name + ' retournent en réserve.'); chars().forEach(id => { moveTo(s, id, 'reserve'); if (s.cards[id] && a.ex) s.cards[id].ex = true; }); }
      else if (a.k === 'expBack' || a.k === 'moveBack') { if (moveExp(s, tp, te, -1)) { if (a.then) run(a.then, cx); } return null; }
      else if (a.k === 'expFlag') { chars().forEach(id => setFlag(s, id, a.f, true)); log(s, '→ les personnages de cette expédition deviennent ' + ({ anchored: 'ancrés', asleep: 'endormis', fleeting: 'fugaces' })[a.f] + '.'); }
      else if (a.k === 'noMove') { (X.noMove = X.noMove || {})[te] = true; log(s, '→ l’expédition ' + en + ' de ' + X.name + ' ne pourra pas avancer aujourd’hui.'); }
      else if (a.k === 'expBoost') { chars().forEach(id => addBoost(s, id, a.n)); log(s, '→ chaque personnage de cette expédition gagne ' + a.n + ' boost(s).'); }
      else if (a.k === 'tokAt4') { const ids = putTok(s, tp, te, a.tok, a.n, p); if (a.then) run(a.then, Object.assign(cx, { target: ids[0] })); const L = a.L.filter(x => x[0] + x[1] !== target); if (a.more > 0 && L.length) s.choices.push(Object.assign({}, ch, { only: L.map(x => x[0] + x[1]), act: Object.assign({}, a, { L, more: a.more - 1 }) })); return null; }
      else if (a.k === 'allIn') { doMore(s, p, src, Object.assign({}, a.a, { ask: null, q: tp, e: te }), cx); if (a.a.then) run(a.a.then, cx); return null; }
      if (a.then) run(a.then, cx); return null;
    }
    if (ch.kind === 'pick') {
      if (!(ch.can || ch.ids).includes(target)) return 'Choisis une des cartes montrées.'; const W = where(s, target); if (!W) return 'Cible invalide';
      if (a.k === 'resupPick') { const X = s.players[W.p]; X.limbo = X.limbo.filter(x => !a.ids.includes(x)); X.reserve.push(target); if (a.ex) s.cards[target].ex = true; log(s, '→ ' + X.name + ' se ravitaille : ' + cname(s, target, DBX) + '.'); ev(s, { k: 'resup', p: W.p, id: target }); ev(s, { k: 'resIn', p: W.p, id: target, from: 'deck' }); for (const x of a.ids) if (x !== target) { X.discard.push(x); ev(s, { k: 'disc', p: W.p, id: x, from: 'deck' }); log(s, '→ ' + cname(s, x, DBX) + ' est défaussée.'); } return null; }
      if (a.k === 'limHand') { log(s, '→ ' + P.name + ' prend une carte en main.'); moveTo(s, target, 'hand'); limRest(s, a.rest); return null; }
      if (a.k === 'limPlay') { const nx = a.again ? Object.assign({}, a.again, { left: a.again.left - 1, bud: a.again.a.bud != null ? (a.again.bud != null ? a.again.bud : a.again.a.bud) - num(fiche(s, target).c) : null }) : { k: 'limRest', ids: a.rest || [] }; run([{ k: 'playGo', id: target, o: { free: 1, noH: a.noH, fl: a.fl } }, nx]); return null; }
      return null;
    }
    if (ch.kind !== 'flt') return 'Choix inconnu';
    const er = targetErr(s, ch, target); if (er) return er; const W = where(s, target), c = s.cards[target], nm = cname(s, target, DBX), t = toughCost(s, ch, target, W); if (t) { payMana(P, t); log(s, '→ ' + P.name + ' paie ' + t + ' de plus pour cibler ' + nm + '.'); }
    const li = info(s, target), cx = Object.assign({}, ctx, { target, li, t0: ctx.t0 || ctx.target }); let bud = null; if (ch.multi) { cx.just = (ch.f.not || []).concat(target); if (ch.multi.bud) bud = budCost(s, target, ch.multi.bud.k, W); }
    let go = true;
    switch (a.k) {
      case 'noop': break;
      case 'reveal': log(s, '→ ' + P.name + ' révèle ' + nm + '.'); break;
      case 'switch': switchExp(s, target); break; case 'defect': defect(s, target); break;
      case 'take': doMore(s, p, src, { k: 'itTake' }, cx); break;
      case 'swapLi': { const L = ctx.li, X = L && s.cards[L.id], Y = s.cards[target]; if (X && Y && X !== Y) { const b = X.boost; X.boost = Y.boost; Y.boost = b; log(s, '→ ' + L.n + ' et ' + nm + ' échangent leurs boosts.'); } break; }
      case 'toDeckTop': case 'toDeck': log(s, '→ ' + nm + ' retourne sur le dessus du deck de son propriétaire.'); moveTo(s, target, 'deck', null, true); break;
      case 'toDeckX': { const X = s.players[c.owner], r = rollOf(s, ctx) || 1; log(s, '→ ' + nm + ' va en ' + r + (r === 1 ? 're' : 'e') + ' position du deck de ' + X.name + '.'); moveTo(s, target, 'deck', null, true); const i = X.deck.indexOf(target); if (i >= 0) { X.deck.splice(i, 1); X.deck.splice(Math.min(r - 1, X.deck.length), 0, target); } break; }
      case 'clearBoost': c.boost = 0; log(s, '→ ' + nm + ' perd tous ses boosts.'); break;
      case 'augment': { if (c.boost > 0) addBoost(s, target, 1); if (c.ctr) for (const k of Object.keys(c.ctr)) if (c.ctr[k] > 0) addCtr(s, target, k, 1); log(s, '→ ' + nm + ' est augmentée.'); break; }
      case 'rmCtr': { let n = a.n; if (c.ctr) for (const k of Object.keys(c.ctr)) { const r = Math.min(n, c.ctr[k]); c.ctr[k] -= r; n -= r; } if (n > 0 && c.boost > 0) { const r = Math.min(n, c.boost); c.boost -= r; n -= r; } log(s, '→ ' + (a.n - n) + ' compteur(s) retiré(s) de ' + nm + '.'); break; }
      case 'activateJ': log(s, '→ les effets {J} de ' + nm + ' se déclenchent.'); doMore(s, p, src, { k: 'itJ', tr: 'j' }, cx); break;
      case 'unflag': c[a.f] = false; log(s, '→ ' + nm + ' perd ' + FN[a.f] + '.'); break;
      case 'toMana': log(s, '→ ' + (W.z === 'hand' ? 'une carte de ' + P.name : nm) + ' va dans le mana de son propriétaire' + (a.ready ? '' : ' (épuisée)') + '.'); moveTo(s, target, 'mana', null, false, { ready: a.ready }); break;
      case 'toHand': log(s, '→ ' + nm + ' retourne dans la main de son propriétaire.'); moveTo(s, target, 'hand'); break;
      case 'discard': if (a.sac && ['exp', 'lm'].includes(W.z)) sacrifice(s, target); else { log(s, '→ ' + (W.z === 'hand' ? s.players[W.p].name + ' défausse ' + nm + ' de sa main.' : nm + ' est défaussée.')); moveTo(s, target, 'discard'); } break;
      case 'boost': { const n = addBoost(s, target, a.n); if (n) log(s, '→ ' + nm + (n > 0 ? ' gagne ' : ' perd ') + Math.abs(n) + ' boost(s).'); break; }
      case 'flag': if (a.ready) { c.ex = false; log(s, '→ ' + nm + ' se redresse.'); } else if (a.f === 'ex') { exhaust(s, target, p); log(s, '→ ' + nm + ' est épuisée.'); } else if (setFlag(s, target, a.f, true)) log(s, '→ ' + nm + ' devient ' + FN[a.f] + '.'); break;
      case 'toReserve': log(s, '→ ' + (W.z === 'hand' ? 'une carte de la main de ' + s.players[W.p].name + ' va en réserve : ' + nm : c.tok ? 'le jeton ' + nm + ' quitte le jeu' : c.fleeting && W.z === 'exp' ? nm + ' est fugace : défaussée' : nm + ' va en réserve') + (a.ex ? ' (épuisée)' : '') + '.'); moveTo(s, target, 'reserve'); if (a.ex && s.cards[target] && (where(s, target) || {}).z === 'reserve') s.cards[target].ex = true; break;
      case 'swap1': s.choices.push(mkCh(s, p, src, { k: 'choose', kind: 'flt', f: Object.assign({}, a.f, { not: [target] }), act: { k: 'swap2', a: target }, label: 'Avec quel personnage échanger les boosts ?' }, ctx)); break;
      case 'swap2': { const d = s.cards[a.a]; if (d) { const x = d.boost, y = c.boost; d.boost = y; c.boost = x; if (y > x) ev(s, { k: 'boost', p: (where(s, a.a) || W).p, id: a.a, n: y - x, z: (where(s, a.a) || W).z }); if (x > y) ev(s, { k: 'boost', p: W.p, id: target, n: x - y, z: W.z }); log(s, '→ ' + cname(s, a.a, DBX) + ' et ' + nm + ' échangent leurs boosts.'); } break; }
      case 'keepOnly': { const X = s.players[W.p]; for (const x of X.reserve.slice()) if (x !== target && x !== s.res) moveTo(s, x, 'discard'); log(s, '→ ' + X.name + ' ne garde que ' + nm + ' en réserve.'); break; }
      case 'playIt': go = false; run([{ k: 'playGo', id: target, o: { free: a.free, less: a.less, min: a.min, at: a.at, hc: a.hc }, then: a.then }].concat(a.again ? [a.again] : [])); break;
      case 'payPlay': { go = false; if (a.pay.k === 'discard') { if (a.pay.sac) sacrifice(s, target); else { log(s, '→ ' + nm + ' est défaussée.'); moveTo(s, target, 'discard'); } } else if (a.pay.k === 'flag') exhaust(s, target, p); else c.boost -= 1; if (a.n > 1) { s.choices.push(Object.assign({}, ch, { opt: false, act: Object.assign({}, a, { n: a.n - 1 }) })); break; } startPlay(s, p, a.id, a.e, a.m); break; }
      default: return 'Action inconnue (' + a.k + ')';
    }
    const L = [].concat(go && a.then ? a.then : []); if (ch.multi) L.push(Object.assign({}, ch.multi, bud != null ? { bud: { k: ch.multi.bud.k, n: ch.multi.bud.n - bud } } : {}));
    if (L.length) run(L, cx); return null;
  }
  // Paie et joue une carte (tour normal)
  function startPlay(s, p, id, e, m, forced) {
    const cs = forced != null ? forced : costFor(s, p, id, e === 'C' ? 'C' : 'H', m || '').n; if (readyMana(s.players[p]) < cs) return 'Pas assez de mana (' + readyMana(s.players[p]) + ' / ' + cs + ').'; const alt = /^alt/.test(m || '') ? statics(fiche(s, id).xe || '').filter(x => x.k === 'alt')[+m.slice(3)] : null;
    payMana(s.players[p], cs); playCard(s, p, id, e, { cost: cs, mode: m || '', only: alt && alt.only }); endTurn(s, p); return null;
  }
  // Fin du tour de p : à l'autre, sauf s'il a déjà passé (ou « jouez un tour de plus »)
  function endTurn(s, p) { if (s.step !== 'AFTERNOON') return; if (s.again === p) { s.again = null; s.turn = p; } else s.turn = s.passed[1 - p] ? p : 1 - p; s.nt = true; }
  // Actions en attente derrière un choix : on les exécute dès que leur tour vient
  function flush(s) { let g = 0; while (s.choices.length && s.choices[0].kind === 'auto' && g++ < 200) { const x = s.choices.shift(), rest = s.choices.splice(0); CI = x.ci || null; runActs(s, x.p, x.src, x.acts, Object.assign({}, x.ctx)); s.choices.push(...rest); CI = null; if (s.winner !== null) { s.choices = []; return; } } }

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

  // Fait avancer la partie jusqu'à la prochaine décision des joueurs
  function advance(s, db) {
    use(db);
    for (let guard = 0; guard < 40; guard++) {
      if (s.winner !== null) return;
      if (s.choices && s.choices.length) flush(s); if (s.winner !== null || (s.choices && s.choices.length)) return;
      if (s.players.length < 2 || !s.players[0] || !s.players[1]) return;
      s.res = null; s.only = null; if (s.ev && s.ev.length) { processEvents(s, db); if (s.choices.length) continue; if (s.winner !== null) return; }
      refresh(s);
      switch (s.step) {
        case 'SETUP_MANA': if (s.ready[0] && s.ready[1]) { s.ready = [false, false]; s.phase = 'NOON'; s.step = 'NOON'; log(s, 'Jour 1 — la première matinée est sautée.'); continue; } return;
        case 'MORNING': {
          s.first = 1 - s.first; s.ap = null; s.ban = []; s.dayFx = []; s.dd = {}; s.moved = {}; s.failed = {}; const L = active(s), stay = L.some(a => a.d.k === 'stayEx');
          for (const P of s.players) { P.mana = P.mana.filter(m => { if (m.tmp) { delete s.cards[m.id]; return false; } return true; }); P.mana.forEach(m => m.ex = false); P.pd = []; P.nx = []; P.nab = []; [P.hero, ...P.lm, ...P.exp.H, ...P.exp.C].forEach(id => { if (id && s.cards[id]) s.cards[id].ex = false; }); P.reserve.forEach(id => { if (!(stay && isChar(s, id))) s.cards[id].ex = false; }); }
          const fen = [0, 1].map(p => L.some(a => a.d.k === 'fen' && a.p === p)); for (const p of [s.first, 1 - s.first]) drawN(s, p, fen[p] ? 1 : 2);
          log(s, 'Jour ' + s.day + ' — Matin : ' + s.players[s.first].name + ' devient premier joueur, tout se redresse, chacun pioche 2 cartes.');
          s.step = 'EXPAND'; s.ready = [false, false];
          for (let p = 0; p < 2; p++) if (fen[p]) { const P = s.players[p]; deckFill(s, P); if (P.deck[0]) moveTo(s, P.deck[0], 'mana', null, false, { ready: 1 }); s.ready[p] = true; log(s, '→ ' + P.name + ' pioche une seule carte et met la première carte de son deck en mana (héros).'); }
          step(s, 'morning'); continue;
        }
        case 'EXPAND': if (s.ready[0] && s.ready[1]) { s.ready = [false, false]; s.phase = 'NOON'; s.step = 'NOON'; continue; } return;
        case 'NOON':
          s.phase = 'NOON';
          if (s.noonDay !== s.day) { s.noonDay = s.day; s.noonManual = noonAuto(s, db); if (s.choices.length) return; }
          if (s.noonManual && !(s.ready[0] && s.ready[1])) { if (!s.pending) { s.pending = 'noon'; if (Array.isArray(s.noonManual)) s.ready = [!s.noonManual[0], !s.noonManual[1]]; log(s, 'Midi : appliquez les effets « À Midi », puis validez.'); } return; }
          s.pending = null; s.ready = [false, false]; s.phase = 'AFTERNOON'; s.step = 'AFTERNOON'; s.turn = s.first; s.passed = [false, false]; s.played = 0; s.nt = true;
          log(s, 'Après-midi : ' + s.players[s.first].name + ' commence.'); continue;
        case 'AFTERNOON':
          if (s.passed[0] && s.passed[1]) { s.phase = 'DUSK'; s.step = 'DUSK'; continue; }
          if (s.passed[s.turn]) { s.turn = 1 - s.turn; s.nt = true; }
          if (s.nt) { s.nt = false; s.tn = (s.tn || 0) + 1; s.tc = {}; for (const X of s.players) { X.nx = (X.nx || []).filter(x => !x.turn); X.nab = []; } }
          s.ap = s.turn; return;
        case 'DUSK':
          if (s.duskDay !== s.day) { s.duskDay = s.day; s.duskManual = noonAuto(s, db, 'dusk'); if (s.choices.length) return; }
          if (s.duskManual && !(s.ready[0] && s.ready[1])) { if (s.pending !== 'dusk') { s.pending = 'dusk'; if (Array.isArray(s.duskManual)) s.ready = [!s.duskManual[0], !s.duskManual[1]]; log(s, 'Crépuscule : appliquez les effets « Au Crépuscule », puis validez.'); } return; }
          s.pending = null; s.ready = [false, false];
          for (const X of s.players) { X.nx = []; X.nab = []; } s.ap = null;
          if (s.duskAsk !== s.day) { s.duskAsk = s.day; if (!s.tie) askMoves(s); if (s.choices.length) return; }
          // Victoire vérifiée dès la fin du Crépuscule : pas de Nuit ni de défausse de réserve si la partie est gagnée
          progress(s, db); if (s.winner === null) checkVictory(s); if (s.winner !== null) return; s.phase = 'NIGHT'; s.step = 'NIGHT'; if (s.choices.length) return; continue;
        case 'NIGHT':
          if (s.nightDay !== s.day) { s.nightDay = s.day; s.nightManual = noonAuto(s, db, 'night'); if (s.choices.length) return; }
          if (s.nightManual && !(s.ready[0] && s.ready[1]) && s.pending !== 'night-done') { if (s.pending !== 'night') { s.pending = 'night'; if (Array.isArray(s.nightManual)) s.ready = [!s.nightManual[0], !s.nightManual[1]]; log(s, 'Nuit : appliquez les effets « À la Nuit », puis validez.'); } return; }
          s.pending = null; s.ready = [false, false];
          rest(s, db); step(s, 'night');
          if (s.afterRest && s.afterRest.length) { const L = s.afterRest; s.afterRest = []; L.forEach(x => runActs(s, x.p, x.self, x.acts || [x.act], Object.assign({}, x.ctx))); }
          s.step = 'CLEANUP'; if (s.choices.length) return; continue;
        case 'CLEANUP': {
          if (s.cleanDay !== s.day) { s.cleanDay = s.day; s.ready = [false, false]; }
          const need = s.players.map(P => P.reserve.length > P.rl || P.lm.length > P.ll);
          for (let p = 0; p < 2; p++) if (!need[p]) s.ready[p] = true;
          if (!(s.ready[0] && s.ready[1])) return;
          s.ready = [false, false];
          checkVictory(s); if (s.winner !== null) return;
          s.day++; s.phase = 'MORNING'; s.step = 'MORNING'; continue;
        }
        default: return;
      }
    }
  }

  function checkVictory(s) {
    if (s.tie) return;
    const d = s.players.map(distance);
    if (d[0] <= 6 && d[1] <= 6) return;
    if (d[0] >= 7 && d[0] > d[1]) { s.winner = 0; } else if (d[1] >= 7 && d[1] > d[0]) { s.winner = 1; }
    else { s.tie = true; log(s, 'Égalité : départage dans l’Arène (forêt, montagne, océan ; les expéditions ne bougent plus).'); return; }
    s.phase = 'END'; s.step = 'END'; log(s, s.players[s.winner].name + ' remporte la partie !');
  }
  function tieDusk(s, db) {
    const sum = p => { const a = totals(s, p, 'H', db), b = totals(s, p, 'C', db); return { F: a.F + b.F, M: a.M + b.M, W: a.W + b.W }; };
    const A = sum(0), B = sum(1); let a = 0, b = 0;
    for (const t of ['F', 'M', 'W']) { if (A[t] > B[t]) a++; else if (B[t] > A[t]) b++; }
    if (a !== b) { s.winner = a > b ? 0 : 1; s.phase = 'END'; s.step = 'END'; log(s, 'Arène : ' + s.players[s.winner].name + ' gagne ' + Math.max(a, b) + ' terrain(s) et remporte la partie !'); }
    else log(s, 'Arène : toujours à égalité, la partie continue.');
  }

  // Actions des joueurs. Renvoie un message d'erreur (texte) ou null.
  function act(s, p, a, db) {
    const P = s.players[p]; if (!P) return 'Joueur inconnu';
    use(db); CI = null; const c = a.id ? s.cards[a.id] : null;
    if (!s.choices) s.choices = [];
    if (s.choices.length && ['play', 'pass', 'ready', 'toManaMany', 'toMana', 'cleanup', 'support', 'heroT', 'tap'].includes(a.type)) return 'Termine d’abord le choix en cours (' + s.choices[0].label + ').';
    const name = id => cname(s, id, db);
    switch (a.type) {
      case 'ready': {
        if (s.step === 'SETUP_MANA') { if (P.mana.length < 3) return 'Choisis 3 cartes à mettre en mana.'; }
        s.ready[p] = true; break;
      }
      case 'toMana': {
        if (!c || c.owner !== p) return 'Carte invalide';
        const w = where(s, a.id); if (!w || w.z !== 'hand') return 'La carte doit être en main.';
        if (s.step === 'SETUP_MANA') { if (P.mana.length >= 3) return 'Tu as déjà 3 mana.'; }
        else if (s.step === 'EXPAND') { if (s.ready[p]) return 'Tu as déjà fait ton choix ce matin.'; s.ready[p] = true; }
        else if (!a.free) return 'Pas maintenant (seulement au matin).';
        moveTo(s, a.id, 'mana', null, false, { ready: 1 }); log(s, P.name + ' met une carte en mana.'); break;
      }
      case 'choose': {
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
      case 'toManaMany': {
        const ids = Array.isArray(a.ids) ? a.ids.filter((id, i, arr) => arr.indexOf(id) === i) : [];
        if (!ids.every(id => s.cards[id] && s.cards[id].owner === p && P.hand.includes(id))) return 'Choisis des cartes de ta main.';
        if (s.step === 'SETUP_MANA') { if (ids.length !== 3 - P.mana.length) return 'Choisis exactement ' + (3 - P.mana.length) + ' carte(s).'; }
        else if (s.step === 'EXPAND') { if (s.ready[p]) return 'Tu as déjà fait ton choix ce matin.'; if (ids.length > 1) return 'Une seule carte au matin.'; }
        else return 'Pas maintenant.';
        for (const id of ids) moveTo(s, id, 'mana', null, false, { ready: 1 });
        if (ids.length) log(s, P.name + ' met ' + ids.length + ' carte(s) en mana.');
        s.ready[p] = true; break;
      }
      case 'play': {
        if (s.step !== 'AFTERNOON') return 'On ne joue des cartes que l’après-midi.';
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
      case 'pass': {
        if (s.step !== 'AFTERNOON' || s.turn !== p) return 'Ce n’est pas ton tour.';
        s.ap = p; ev(s, { k: 'pass', p, first: !s.passed[1 - p] }); s.passed[p] = true; log(s, P.name + ' passe.'); s.turn = 1 - p; s.nt = true; break;
      }
      case 'cleanup': {
        if (s.step !== 'CLEANUP') return 'Pas maintenant';
        const keepR = (a.keepR || []).filter(id => P.reserve.includes(id)).slice(0, P.rl);
        const keepL = (a.keepL || []).filter(id => P.lm.includes(id)).slice(0, P.ll);
        const out = [];
        if (P.reserve.length > P.rl) for (const id of P.reserve.slice()) if (!keepR.includes(id)) { out.push(name(id)); moveTo(s, id, 'discard'); }
        if (P.lm.length > P.ll) for (const id of P.lm.slice()) if (!keepL.includes(id)) { out.push(name(id)); sacrifice(s, id); }
        s.ready[p] = true; if (out.length) log(s, P.name + ' défausse ' + out.join(', ') + ' (fin de journée).'); break;
      }
      // Outils manuels pour appliquer les effets des cartes
      case 'move': {
        if (!c) return 'Carte invalide';
        const w = where(s, a.id); if (!w || w.z === 'hero') return 'Impossible';
        if (w.z === 'hand' && c.owner !== p) return 'Main adverse cachée';
        if (a.to === 'mana' && c.owner !== p) return 'Impossible';
        const nm = (w.z === 'deck' || (w.z === 'hand' && c.owner !== p)) ? 'une carte' : name(a.id);
        moveTo(s, a.id, a.to, a.e, a.top, { raw: 1, to: a.to === 'exp' ? w.p : undefined });
        if (a.to === 'exp' && a.fl) c.fleeting = true; s.ev = [];
        log(s, P.name + ' déplace ' + nm + ' vers ' + zl(a.to, a.e) + (c.owner !== p ? ' (carte adverse)' : '') + '.'); break;
      }
      case 'boost': if (!c) return 'Carte invalide'; c.boost = Math.max(0, c.boost + (a.n || 1)); log(s, P.name + ' : ' + name(a.id) + ' ' + (a.n > 0 ? '+' : '') + a.n + ' boost (' + c.boost + ').'); break;
      case 'flag': if (!c || !['fleeting', 'anchored', 'asleep', 'ex'].includes(a.f)) return 'Invalide'; c[a.f] = !c[a.f]; log(s, P.name + ' : ' + name(a.id) + ' ' + fl(a.f) + (c[a.f] ? ' activé' : ' retiré') + '.'); break;
      case 'manaEx': { const m = P.mana[a.i]; if (!m) return 'Invalide'; m.ex = !m.ex; break; }
      case 'heroT': case 'tap': { const e = tap(s, p, Object.assign({}, a, { id: a.id || P.hero })); if (e) return e; break; }
      // Outils mana : +1 redresse un mana épuisé (sinon mana en plus jusqu'au prochain Matin) ; −1 épuise un mana disponible. Le nombre d'orbes ne change pas.
      case 'manaAdd': { const m = P.mana.find(x => x.ex); if (m) { m.ex = false; log(s, P.name + ' redresse un mana (outil).'); break; } const id = 'mana' + (s.nid++); s.cards[id] = { id, ref: '__mana', owner: p, boost: 0, ex: false }; P.mana.push({ id, ex: false, tmp: true }); log(s, P.name + ' gagne un mana jusqu’à la fin du jour (outil).'); break; }
      case 'manaDel': { const L = P.mana.filter(x => !x.ex), m = L.find(x => x.tmp) || L[L.length - 1]; if (!m) return 'Aucun mana disponible à épuiser.'; if (m.tmp) { P.mana.splice(P.mana.indexOf(m), 1); delete s.cards[m.id]; } else m.ex = true; log(s, P.name + ' épuise un mana (outil).'); break; }
      case 'draw': { const n = Math.max(1, Math.min(10, a.n || 1)); for (let i = 0; i < n; i++) draw(s, p); log(s, P.name + ' pioche ' + n + ' carte(s).'); break; }
      case 'resupply': { if (!P.deck.length && P.discard.length) { P.deck = P.discard.splice(0); shuffle(P.deck, Math.random); } const id = P.deck.shift(); if (id) { P.reserve.push(id); log(s, P.name + ' se ravitaille : ' + name(id) + ' va en réserve.'); } break; }
      case 'shuffle': shuffle(P.deck, Math.random); log(s, P.name + ' mélange son deck.'); break;
      case 'pos': { const t = s.players[a.p ?? p]; const e = a.e === 'C' ? 'C' : 'H'; const dir = (e === 'H' ? 1 : -1) * (a.n || 1); t.pos[e] = Math.max(0, Math.min(LAST, t.pos[e] + dir)); const r = s.adv[t.pos[e]]; if (!r.up) s.adv.forEach(x => { if (x.card === r.card) x.up = true; }); log(s, P.name + ' déplace l’expédition ' + (e === 'H' ? 'Héros' : 'Compagnon') + ' de ' + t.name + ' (' + (a.n > 0 ? 'avance' : 'recule') + ').'); break; }
      case 'token': {
        const id = 't' + (s.nid++);
        s.cards[id] = { id, ref: '__token', owner: p, boost: 0, ex: false, fleeting: false, anchored: false, asleep: false, tok: { n: String(a.n || 'Jeton').slice(0, 40), p: [a.f | 0, a.m | 0, a.w | 0] } };
        P.exp[a.e === 'C' ? 'C' : 'H'].push(id); log(s, P.name + ' crée un jeton ' + s.cards[id].tok.n + '.'); break;
      }
      case 'note': log(s, P.name + ' : ' + String(a.m || '').slice(0, 200)); break;
      default: return 'Action inconnue';
    }
    refresh(s); processEvents(s, db);
    advance(s, db);
    // Un événement de la dernière étape peut encore faire avancer la partie
    for (let i = 0; i < 6 && s.winner === null && s.ev && s.ev.length; i++) { processEvents(s, db); advance(s, db); }
    s.ev = []; refresh(s); return null;
  }
  const zl = (z, e) => ({ hand: 'la main', reserve: 'la réserve', discard: 'la défausse', lm: 'les repères', mana: 'le mana', deck: 'le deck', exp: 'l’expédition ' + (e === 'C' ? 'Compagnon' : 'Héros') })[z] || z;
  const fl = f => ({ fleeting: 'fugace', anchored: 'ancré', asleep: 'endormi', ex: 'épuisé' })[f];

  // Vue d'un joueur : on cache la main et le deck de l'adversaire
  function view(s, p) {
    const v = JSON.parse(JSON.stringify(s));
    v.me = p;
    const O = v.players[1 - p];
    if (O) {
      O.handCount = O.hand.length; O.deckCount = O.deck.length;
      for (const id of O.hand.concat(O.deck)) delete v.cards[id];
      if (O.limbo && v.choices.some(x => x.p !== p && x.act && x.act.k === 'limHand')) for (const id of O.limbo) delete v.cards[id];
      O.hand = []; O.deck = [];
      O.mana = O.mana.map(m => ({ ex: m.ex }));
    }
    const M = v.players[p]; if (M) { M.deckCount = M.deck.length; for (const id of M.deck) delete v.cards[id]; M.deck = []; }
    return v;
  }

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
