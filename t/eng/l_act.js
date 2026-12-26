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
