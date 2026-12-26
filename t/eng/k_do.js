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
