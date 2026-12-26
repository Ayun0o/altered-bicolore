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
