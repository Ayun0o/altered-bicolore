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
