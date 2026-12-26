/* Textes de la table de jeu : titre de chaque choix (FR / EN), phrase de la carte en cours, journal en anglais. */
(function (root) {
  'use strict';
  const EN = () => { try { return localStorage.getItem('alt-bi-lang') === 'en'; } catch (e) { return false; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let DB = {}, NFR = null, SUBFR = null;
  function use(db) { if (db !== DB) { DB = db; NFR = null; SUBFR = null; } }
  // Nom français d'une carte ou d'un jeton → nom anglais
  const TOKN = { 'Recrue Ordis': 'Ordis Recruit', 'Aérolithe': 'Aerolith', 'Graine de Mana': 'Manaseed' };
  function nameEn(n) { if (!NFR) { NFR = Object.assign({}, TOKN); for (const k in DB) { const c = DB[k]; if (c.n && c.en && !NFR[c.n]) NFR[c.n] = c.en; } } return NFR[n] || n; }
  const subFr = w => { if (!SUBFR) { SUBFR = {}; for (const k in DB) { const c = DB[k], a = c.st || [], b = c.ste || []; if (a.length === b.length) b.forEach((x, i) => { const q = String(x).toLowerCase(); if (!SUBFR[q]) SUBFR[q] = a[i]; }); } } return SUBFR[w] || { companion: 'Compagnon', token: 'jeton' }[w] || w.charAt(0).toUpperCase() + w.slice(1); };
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);

  // ---------- Texte d'une carte ----------
  // Même découpage que le moteur : une phrase par capacité, les puces d'un dé réunies avec leur titre
  function paras(t) {
    const o = [];
    for (const x of String(t || '').replace(/\u00a0/g, ' ').replace(/#/g, '').replace(/\[\](?!\])/g, '').replace(/\s*\([^)]*\)/g, '').split(/\s{2,}/).map(x => x.trim()).filter(Boolean)) {
      const i = o.length - 1; if (i >= 0 && /(?:\bon a|\bsur(?: un résultat de)?)\s*:(?:\s*•|$)/i.test(o[i]) && /^•/.test(x)) o[i] += ' ' + x; else o.push(x);
    }
    return o;
  }
  const SY = { J: '➜', H: '✋', R: '⤺', D: '🗑', T: '⟳', I: '∞' }, TE = { V: 'forest', M: 'mountain', O: 'water' };
  function rich(t) {
    return esc(t).replace(/\{([A-Za-z0-9])\}/g, (m, k) => { const K = k.toUpperCase(); return TE[K] ? '<i class="sy te" style="background-image:url(img/ui/' + TE[K] + '.svg)"></i>' : SY[K] ? '<i class="sy">' + (root.AltUniques && root.AltUniques.sym ? root.AltUniques.sym(K) : SY[K]) + '</i>' : '<i class="sy co">' + K + '</i>'; })
      .replace(/\[\[([^\]]+)\]\]/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, '<b>$1</b>').replace(/ • /g, '<br>• ');
  }
  // Phrase de la carte qui demande ce choix : ci = { r: carte, s: 'x' | 'e', i: numéro }
  function ciPara(ci, i, en) {
    if (!ci) return ''; const E = root.AlteredEngine, d = /^__/.test(ci.r) ? E.tokFiche(ci.r.slice(2)) : DB[ci.r]; if (!d) return '';
    const L = paras(ci.s === 'e' ? d.ee : d.xe), F = paras(ci.s === 'e' ? d.e : d.x), T = en || F.length !== L.length ? L : F; return T[i] || '';
  }
  function ciText(ci, en, head) {
    if (!ci) return ''; let t = ciPara(ci, ci.i, en); if (!t || head) return t || ''; for (let i = ci.i + 1; i < ci.i + 7; i++) { const b = ciPara(ci, i, en); if (/^•/.test(b)) t += ' ' + b; else break; }
    return t.replace(/^\{[A-Z]\}(?:,? \{[A-Z]\})* (?=\S)/, m => m);
  }

  // ---------- Titre d'un choix de cible ----------
  const ST = { fr: { fleeting: 'Fugace', anchored: 'Ancré', asleep: 'Endormi', boosted: 'boosté' }, en: { fleeting: 'Fleeting', anchored: 'Anchored', asleep: 'Asleep', boosted: 'boosted' } };
  const TR = { fr: { F: 'en Forêt', M: 'en Montagne', W: 'en Océan' }, en: { F: 'in a Forest', M: 'in a Mountain', W: 'in an Ocean' } };
  function noun(f, en) {
    if (f.or) return f.or.map(x => noun(x, en)).join(en ? ' or ' : ' ou ');
    if (!f.ty && !f.tok && !f.sub && (f.z || []).every(z => z === 'exp' || z === 'lm')) f = Object.assign({}, f, { ty: 'CP' });
    const Z = f.z || [], has = z => Z.includes(z), play = has('exp') || has('lm'), my = f.who === 'me', op = f.who === 'opp'; let n, fem = false, post = '';
    if (en) {
      n = f.ty ? { C: 'Character', P: 'Permanent', S: 'Spell', L: 'Landmark', E: 'Expedition Permanent', CE: 'Character or Expedition Permanent', CP: 'Character or Permanent' }[f.ty] : f.tok ? 'token' : 'card';
      if (f.tok && f.ty) n = 'token ' + n; if (f.sub) n = f.sub.map(cap).join(' or ') + (f.ty && f.ty !== 'C' || !f.ty && !f.tok ? '' : ' ' + n); if (f.nsub) n = 'non-' + cap(f.nsub[0]) + ' ' + n;
      if (f.st) n = f.st.map(x => ST.en[x]).join(' or ') + ' ' + n; if (f.nst) n = f.nst.map(x => 'non-' + ST.en[x]).join(', ') + ' ' + n; if (f.ex) n = 'exhausted ' + n; if (f.done) n = 'Completed ' + n; if (f.gig) n = 'Gigantic ' + n;
      if (f.max != null) post += ' with ' + (f.bc ? 'Base' : 'Hand') + ' Cost ' + f.max + ' or less'; if (f.min != null) post += ' with ' + (f.bc ? 'Base' : 'Hand') + ' Cost ' + f.min + ' or more'; if (f.rmax != null) post += ' with Reserve Cost ' + f.rmax + ' or less'; if (f.smax != null) post += ' with no statistic over ' + f.smax;
      if (f.myexp) post += ' in this Expedition'; else if (f.oexp) post += ' in your other Expedition'; else if (f.fac) post += ' facing this card'; if (f.terr) post += ' ' + TR.en[f.terr]; if (f.asc) post += ' in an Ascended Expedition';
      if (has('hand')) post += has('reserve') ? ' from your hand or Reserve' : ' from your hand'; else if (has('reserve')) post += play ? (my ? ' in play or in your Reserve' : ' in play or in Reserve') : my ? ' from your Reserve' : op ? ' in your opponent’s Reserve' : ' in Reserve'; else if (my && !f.myexp && !f.oexp) post += ' you control'; else if (op) post += ' your opponent controls';
      if (f.other) return 'another ' + n + post; return (/^[aeiou]/i.test(n) && !/^u/i.test(n) ? 'an ' : 'a ') + n + post;
    }
    n = f.ty ? { C: 'personnage', P: 'permanent', S: 'sort', L: 'Repère', E: 'permanent d’Expédition', CE: 'personnage ou permanent d’Expédition', CP: 'personnage ou permanent' }[f.ty] : f.tok ? 'jeton' : 'carte'; fem = n === 'carte';
    if (f.sub) { if (f.sub.length === 1 && f.sub[0] === 'feat') { n = 'Prouesse'; fem = true; } else n += ' ' + f.sub.map(subFr).join(' ou '); } if (f.tok && f.ty) n += ' jeton'; if (f.nsub) n += ' (pas un ' + subFr(f.nsub[0]) + ')';
    if (f.st) n += ' ' + f.st.map(x => ST.fr[x] + (fem && x !== 'fleeting' ? 'e' : '')).join(' ou '); if (f.nst) n += ' ' + f.nst.map(x => 'non ' + ST.fr[x]).join(', '); if (f.ex) n += fem ? ' épuisée' : ' épuisé'; if (f.done) n += ' accomplie'; if (f.gig) n += ' Gigantesque';
    if (f.max != null) post += ' de coût ' + (f.bc ? 'de base ' : '') + f.max + ' ou moins'; if (f.min != null) post += ' de coût ' + (f.bc ? 'de base ' : '') + f.min + ' ou plus'; if (f.rmax != null) post += ' de coût de Réserve ' + f.rmax + ' ou moins'; if (f.smax != null) post += ' sans statistique au-dessus de ' + f.smax;
    if (f.myexp) post += ' de cette expédition'; else if (f.oexp) post += ' de ton autre expédition'; else if (f.fac) post += ' en face de cette carte'; if (f.terr) post += ' ' + TR.fr[f.terr]; if (f.asc) post += ' dans une expédition élevée';
    if (has('hand')) post += has('reserve') ? ' de ta main ou de ta Réserve' : ' de ta main'; else if (has('reserve')) post += play ? (my ? ' en jeu ou dans ta Réserve' : ' en jeu ou en Réserve') : my ? ' de ta Réserve' : op ? ' de la Réserve adverse' : ' en Réserve'; else if (my && !f.myexp && !f.oexp) post += ' que tu contrôles'; else if (op) post += ' adverse';
    return (f.other ? (fem ? 'une autre ' : 'un autre ') : fem ? 'une ' : 'un ') + n + post;
  }
  const bo = (n, en) => en ? (n > 0 ? '+' + n : n) + (Math.abs(n) > 1 ? ' boosts' : ' boost') : (n > 0 ? '+' + n : n) + (Math.abs(n) > 1 ? ' boosts' : ' boost');
  function verb(a, en) {
    switch (a.k) {
      case 'boost': return a.n > 0 ? (en ? ': ' : ' : ') + bo(a.n, en) : en ? ' that spends ' + bo(-a.n, en).slice(1) : ' qui dépense ' + bo(-a.n, en).slice(1);
      case 'discard': return a.sac ? (en ? ' to sacrifice' : ' à sacrifier') : (en ? ' to discard' : ' à défausser');
      case 'toReserve': return en ? ' to send to Reserve' : ' à envoyer en Réserve'; case 'toHand': return en ? ' to return to hand' : ' à renvoyer en main'; case 'toDeckTop': case 'toDeck': case 'toDeckX': return en ? ' to put back in its owner’s deck' : ' à remettre dans le deck de son propriétaire';
      case 'toMana': return en ? ' to put into Mana' : ' à mettre en mana'; case 'take': return en ? ' to take control of' : ' à prendre à ton compte'; case 'switch': return en ? ' that switches Expeditions' : ' qui change d’expédition'; case 'defect': return en ? ' that changes sides' : ' qui change de camp';
      case 'flag': return a.f === 'ex' ? (a.ready ? (en ? ' to ready' : ' à redresser') : (en ? ' to exhaust' : ' à épuiser')) : en ? ' that gains ' + ST.en[a.f] : ({ fleeting: ' qui devient Fugace', anchored: ' à ancrer', asleep: ' à endormir' })[a.f]; case 'unflag': return en ? ' that loses ' + ST.en[a.f] : ' qui perd ' + ST.fr[a.f];
      case 'clearBoost': return en ? ' that loses its boosts' : ' qui perd ses boosts'; case 'augment': return en ? ' to augment (+1 of each counter)' : ' à augmenter (+1 de chaque compteur)'; case 'rmCtr': return en ? ' losing ' + a.n + ' counter' + (a.n > 1 ? 's' : '') : ' qui perd ' + a.n + ' compteur' + (a.n > 1 ? 's' : '');
      case 'activateJ': return en ? ' whose ➜ effect triggers again' : ' dont l’effet ➜ se redéclenche'; case 'reveal': return en ? ' to reveal' : ' à révéler'; case 'playIt': return a.free ? (en ? ' to play for free' : ' à jouer gratuitement') : a.less ? (en ? ' to play for ' + a.less + ' less' : ' à jouer pour ' + a.less + ' de moins') : en ? ' to play' : ' à jouer';
      case 'swap1': return en ? ' (first of the two)' : ' (le premier des deux)'; case 'swap2': return en ? ' (second of the two)' : ' (le second des deux)'; case 'keepOnly': return en ? ' to keep (the others are discarded)' : ' à garder (les autres sont défaussées)'; case 'payPlay': return verb(a.pay || {}, en);
    }
    return '';
  }
  function title(ch) {
    const en = EN();
    if (ch.kind === 'flt') { const f = ch.f || {}, a = ch.act || {}; let t = (a.k === 'payPlay' ? (en ? 'To pay: ' : 'Pour payer : ') : ch.sab ? (en ? 'Sabotage: ' : 'Sabotage : ') : (en ? (ch.opt ? 'You may choose ' : 'Choose ') : (ch.opt ? 'Tu peux choisir ' : 'Choisis '))) + noun(f, en) + verb(a, en); if (a.k === 'boost' && a.n < 0 && f.ty !== 'C') t = t.replace(' : ', ' '); const c = ch.cnt; return cap(t) + (c && c[1] > 1 ? ' (' + Math.min(c[0], c[1]) + '/' + c[1] + ')' : c && c[0] > 1 ? ' (' + c[0] + ')' : ''); }
    return en ? tr(ch.label) : ch.label;
  }
  // Libellé d'une option : la phrase de la carte dans la langue choisie, sinon le libellé du moteur
  function option(ch, o) { if (o.bi != null && ch.ci) { const t = ciPara(ch.ci, o.bi, EN()); if (t) return rich(t.replace(/^•\s*/, '')); } return esc(EN() ? tr(o.label) : o.label); }
  function sentence(ch, head) { return rich(ciText(ch.ci, EN(), head)); }

  // ---------- Journal et libellés en anglais ----------
  const S2 = { ancré: 'Anchored', endormi: 'Asleep', fugace: 'Fleeting', boosté: 'boosted', ancrés: 'Anchored', endormis: 'Asleep', fugaces: 'Fleeting', épuisé: 'exhausted', ancrée: 'Anchored', endormie: 'Asleep' };
  const K2 = { Ferraille: 'Scrap', Kélon: 'Kelon', Héroïsme: 'Heroism', Spectacle: 'Performance', Épreuve: 'Trial', Nourriture: 'Food', Sève: 'Sap', Moral: 'Morale', Arcane: 'Arcane', Quête: 'Quest', Déplacement: 'Move', Chance: 'Luck', Mirage: 'Mirage' };
  const X2 = { Héros: 'Hero', Compagnon: 'Companion' }, T2 = { Forêt: 'Forest', Montagne: 'Mountain', Océan: 'Ocean', forêt: 'forest', montagne: 'mountain', océan: 'ocean' };
  const Z2 = { 'la main': 'hand', 'la réserve': 'Reserve', 'la défausse': 'discard', 'le deck': 'deck', 'le mana': 'Mana' };
  // {p} joueur · {c} carte · {n} nombre · {s} statut · {k} compteur · {e} expédition · {t} terrain · {r} reste traduit ; [a|b] : b si le sujet est « toi »
  const T = `
{p} rejoint la partie ({n} cartes en deck).=>{1} joined the game ({2} cards in deck).
{p} remélange sa défausse dans son deck.=>{1} [shuffles their|shuffle your] discard pile into [their|your] deck.
→ {c} va dans la zone de Mana de son propriétaire (épuisé).=>→ {1} goes to its owner’s Mana zone (exhausted).
→ {c} reste en jeu et perd ses boosts ({c}).=>→ {1} stays in play and loses its boosts ({2}).
→ {c} reste en jeu et perd {s} ({c}).=>→ {1} stays in play and loses {2} ({3}).
→ {c} : six cartes en défausse, nouvelle capacité acquise pour toute la partie.=>→ {1}: six cards in the discard pile, new ability gained for the rest of the game.
→ {c} ne peut pas gagner de compteur.=>→ {1} can’t gain counters.
→ {c} gagne 1 boost au lieu de devenir {s}.=>→ {1} gains 1 boost instead of becoming {2}.
→ {p} se ravitaille (carte épuisée) : {c}.=>→ {1} [resupplies|resupply] (exhausted): {2}.
→ {p} se ravitaille : {c}.=>→ {1} [resupplies|resupply]: {2}.
→ {n} jetons {c} {w} créés chez {p} ({e}).=>→ {1} {2} {3} tokens created for {4'} ({5}).
→ jeton {c} {w} créé chez {p} ({e}).=>→ {1} {2} token created for {3'} ({4}).
→ {n} jetons {c} dans les repères de {p}.=>→ {1} {2} tokens in {3s} Landmarks.
→ jeton {c} dans les repères de {p}.=>→ {1} token in {2s} Landmarks.
→ {c} rejoint la Réserve de {p}.=>→ {1} joins {2s} Reserve.
→ {c} change de camp et rejoint l’expédition de {p}.=>→ {1} defects and joins {2s} Expedition.
→ {c} change d’expédition.=>→ {1} switches Expeditions.
Une carte Tumulte est révélée.=>A Tumult card is revealed.
→ l’expédition {e} de {p} avance.=>→ {2s} {1} Expedition moves forward.
→ l’expédition {e} de {p} recule.=>→ {2s} {1} Expedition moves back.
→ l’expédition {e} de {p} s’élève.=>→ {2s} {1} Expedition Ascends.
→ {c} est sacrifiée.=>→ {1} is sacrificed.
🎲 {p} lance un dé : {n}.=>🎲 {1} [rolls|roll] a die: {2}.
🎲 {p} lance {n} dés : {w}.=>🎲 {1} [rolls|roll] {2} dice: {3}.
→ le résultat passe à {n}.=>→ the result becomes {1}.
→ {c} gagne {n} compteur(s) {k} ({n}).=>→ {1} gains {2} {3} counter(s) ({4}).
→ {c} dépense {n} compteur(s) {k}.=>→ {1} spends {2} {3} counter(s).
→ pas assez de compteurs {k}.=>→ not enough {1} counters.
→ {c} dépense {n} boost(s) : {n} mana redressé(s).=>→ {1} spends {2} boost(s): {3} mana readied.
→ {c} dépense {n} boost(s).=>→ {1} spends {2} boost(s).
→ {c} gagne {n} boost(s).=>→ {1} gains {2} boost(s).
→ {c} perd {n} boost(s).=>→ {1} loses {2} boost(s).
→ {c} gagne 1 boost.=>→ {1} gains 1 boost.
→ {c} perd tous ses boosts.=>→ {1} loses all its boosts.
→ {c} devient {s}.=>→ {1} becomes {2}.
→ {c} perd {s}.=>→ {1} loses {2}.
→ {c} se réveille et devient ancré.=>→ {1} wakes up and becomes Anchored.
→ {c} est épuisée.=>→ {1} is exhausted.
→ {c} se redresse.=>→ {1} is readied.
→ {c} s’épuise.=>→ {1} is exhausted.
→ {p} épuise {n} Orbe de Mana.=>→ {1} [exhausts|exhaust] {2} Mana Orb.
→ {p} épuise {n} Orbes de Mana.=>→ {1} [exhausts|exhaust] {2} Mana Orbs.
→ {c} et {c} échangent leurs boosts.=>→ {1} and {2} swap their boosts.
→ {c} va dans le mana de son propriétaire (épuisée).=>→ {1} goes to its owner’s Mana (exhausted).
→ aucun marqueur de terrain à déplacer.=>→ no terrain marker to move.
→ {c} est déjà épuisée.=>→ {1} is already exhausted.
→ {c} est défaussée : l’expédition reste sur place.=>→ {1} is discarded: the Expedition stays put.
→ {c} est défaussée.=>→ {1} is discarded.
→ {c} est fugace : défaussée (épuisée).=>→ {1} is Fleeting: discarded.
→ {c} est fugace : défaussée.=>→ {1} is Fleeting: discarded.
→ le jeton {c} quitte le jeu (épuisée).=>→ the {1} token leaves the game.
→ le jeton {c} quitte le jeu.=>→ the {1} token leaves the game.
→ une carte de la main de {p} va en réserve : {c} (épuisée).=>→ a card from {1s} hand goes to Reserve: {2} (exhausted).
→ une carte de la main de {p} va en réserve : {c}.=>→ a card from {1s} hand goes to Reserve: {2}.
→ {c} va en réserve (épuisée).=>→ {1} goes to Reserve (exhausted).
→ {c} va en réserve.=>→ {1} goes to Reserve.
→ {c} va dans la main de {p}.=>→ {1} goes to {2s} hand.
→ {c} retourne dans la main de son propriétaire.=>→ {1} returns to its owner’s hand.
→ {c} retourne dans la Réserve de {p}.=>→ {1} returns to {2s} Reserve.
→ {c} retourne sur le dessus du deck de son propriétaire.=>→ {1} goes on top of its owner’s deck.
→ {c} va en {n}{w} position du deck de {p}.=>→ {1} goes to position {2} of {4s} deck.
→ {c} va dans la zone de mana (épuisée).=>→ {1} goes to the Mana zone (exhausted).
→ {c} va dans la zone de Mana (épuisé).=>→ {1} goes to the Mana zone (exhausted).
→ une carte de {p} va dans le mana de son propriétaire (épuisée).=>→ a card of {1s} goes to its owner’s Mana (exhausted).
→ une carte de {p} va dans le mana de son propriétaire.=>→ a card of {1s} goes to its owner’s Mana.
→ {c} va dans le mana de son propriétaire (épuisée).=>→ {1} goes to its owner’s Mana (exhausted).
→ {c} va dans le mana de son propriétaire.=>→ {1} goes to its owner’s Mana.
{h} : effet de {c}.=>{1}: {2}’s effect.
→ capacité de {c}.=>→ {1}’s ability.
→ les effets {J} de {c} se déclenchent.=>→ {1}’s ➜ effects trigger.
→ aucune capacité à activer.=>→ no ability to activate.
→ {p} pioche une carte.=>→ {1} [draws|draw] a card.
→ {p} pioche {n} cartes.=>→ {1} [draws|draw] {2} cards.
→ {p} pioche {n} carte.=>→ {1} [draws|draw] {2} card.
→ chaque joueur pioche une carte.=>→ each player draws a card.
→ {p} prend le contrôle de {c}.=>→ {1} [takes|take] control of {2}.
→ aucune cible possible, effet ignoré.=>→ no valid target, effect skipped.
→ aucune carte concernée.=>→ no card affected.
→ chaque joueur défausse sa main et sa réserve et pioche {n} cartes.=>→ each player discards their hand and Reserve, then draws {1} cards.
→ chaque joueur défausse sa main et pioche {n} cartes.=>→ each player discards their hand, then draws {1} cards.
→ chaque joueur défausse sa réserve.=>→ each player discards their Reserve.
→ chaque joueur passe.=>→ each player passes.
→ rien à sacrifier.=>→ nothing to sacrifice.
→ la main adverse est vide.=>→ the opponent’s hand is empty.
→ aucune expédition possible.=>→ no valid Expedition.
→ aucun jeton à créer.=>→ no token to create.
→ {p} prépare sa prochaine carte.=>→ {1} [prepares their|prepare your] next card.
→ prochaine carte de {p} : coûte {n} de moins.=>→ {1s} next card: costs {2} less.
→ prochaine carte de {p} : gratuite.=>→ {1s} next card: free.
→ prochain personnage de {p} : coûte {n} de moins.=>→ {1s} next Character: costs {2} less.
→ prochain personnage de {p} : gratuit.=>→ {1s} next Character: free.
→ prochain sort de {p} : coûte {n} de moins.=>→ {1s} next Spell: costs {2} less.
→ prochain sort de {p} : gratuit.=>→ {1s} next Spell: free.
→ prochain Permanent de {p} : coûte {n} de moins.=>→ {1s} next Permanent: costs {2} less.
→ prochain Permanent de {p} : gratuit.=>→ {1s} next Permanent: free.
→ prochaine carte visée de {p} : coûte {n} de moins.=>→ {1s} next matching card: costs {2} less.
→ prochaine carte visée de {p} : gratuite.=>→ {1s} next matching card: free.
→ effet prêt pour la prochaine capacité activée ce tour.=>→ effect ready for the next ability activated this turn.
→ {p} défausse un de ses mana ({c}).=>→ {1} [discards one of their|discard one of your] Mana Orbs ({2}).
→ {p} défausse la première carte de son deck : {c}.=>→ {1} [discards the top card of their|discard the top card of your] deck: {2}.
→ {p} jouera un tour de plus.=>→ {1} will take another turn.
→ tous les boosts sont retirés ({n}).=>→ all boosts are removed ({1}).
→ ses personnages de coût {n} ou plus sont Coriaces {n} aujourd’hui.=>→ Characters with cost {1} or more are Tough {2} today.
→ {p} ne peut plus jouer {c} aujourd’hui.=>→ {1} can’t play {2} again today.
→ {p} révèle {c} et la pioche.=>→ {1} [reveals|reveal] {2} and [draws|draw] it.
→ {p} révèle {c} et la met en réserve.=>→ {1} [reveals|reveal] {2} and [puts|put] it in Reserve.
→ {p} révèle {c} et la défausse.=>→ {1} [reveals|reveal] {2} and [discards|discard] it.
→ {p} révèle {c} (elle reste sur le deck).=>→ {1} [reveals|reveal] {2} (it stays on the deck).
→ {p} révèle {l}.=>→ {1} [reveals|reveal] {2}.
→ aucune carte jouable, effet ignoré.=>→ no playable card, effect skipped.
→ {p} reçoit aussi le Don : une carte piochée.=>→ {1} also [receives|receive] the Gift: one card drawn.
→ {c} ne peut pas être jouée.=>→ {1} can’t be played.
→ pas assez de mana.=>→ not enough mana.
→ défaussées : {l}.=>→ discarded: {1}.
→ défaussée : {l}.=>→ discarded: {1}.
→ {p} défausse sa main.=>→ {1} [discards their|discard your] hand.
→ {p} défausse {c} de sa main.=>→ {1} [discards|discard] {2} from hand.
→ {n} carte(s) du deck de {p} vont dans son mana (épuisées).=>→ {1} card(s) from {2s} deck go to Mana (exhausted).
→ {p} met la carte du dessus de son deck en mana (épuisée).=>→ {1} [puts the top card of their|put the top card of your] deck in Mana (exhausted).
→ chaque joueur met la carte du dessus de son deck en mana (épuisée).=>→ each player puts the top card of their deck in Mana (exhausted).
→ {n} mana redressé(s).=>→ {1} mana readied.
→ {p} paie {n} et dépense {n} compteur(s) {k} de {c}.=>→ {1} [pays|pay] {2} and [spends|spend] {3} {4} counter(s) from {5}.
→ {p} paie {n} de plus pour cibler {c}.=>→ {1} [pays|pay] {2} more to target {3}.
→ {p} paie {n}.=>→ {1} [pays|pay] {2}.
→ pas assez de boosts.=>→ not enough boosts.
🏅 {c} est accomplie : nouvelle capacité débloquée.=>🏅 {1} is Completed: new ability unlocked.
→ toutes les cartes de la réserve de {p} se redressent.=>→ all cards in {1s} Reserve are readied.
→ toutes les cartes en réserve sont épuisées.=>→ all cards in Reserve are exhausted.
→ chaque autre personnage devient {s}.=>→ each other Character becomes {1}.
→ chaque personnage devient {s}.=>→ each Character becomes {1}.
→ toutes les autres cartes en jeu et en réserve sont défaussées.=>→ all other cards in play and in Reserve are discarded.
→ les autres personnages de l’expédition retournent en réserve.=>→ the other Characters of the Expedition go to Reserve.
→ aucune expédition ne peut avancer aujourd’hui.=>→ no Expedition can move forward today.
→ {p} est premier joueur.=>→ {1} [is|are] first player.
🏆 {p} remporte la partie (effet de {c}) !=>🏆 {1} [wins|win] the game ({2}’s effect)!
→ {p} passe (fin de son après-midi).=>→ {1} [passes|pass].
→ « Après vous » : {p} termine son tour sans passer.=>→ “After You”: {1} [ends their|end your] turn without passing.
→ « Après vous » : sans effet, l’adversaire a déjà passé.=>→ “After You”: no effect, the opponent has already passed.
→ aucune région visible.=>→ no visible region.
→ marqueur de terrain posé : la région {n} devient {t}.=>→ terrain marker placed: region {1} becomes {2}.
→ aucun marqueur {w} à déplacer.=>→ no marker to move.
→ {c} : condition non remplie.=>→ {1}: condition not met.
→ aucun boost à donner.=>→ no boost to give.
→ effet prévu après le repos de cette nuit.=>→ effect scheduled after tonight’s Rest.
→ héros : premier personnage de l’après-midi, {c} gagne 1 boost.=>→ hero: first Character of the Afternoon, {1} gains 1 boost.
→ héros : premier personnage de l’après-midi, {c} gagne {n} boosts.=>→ hero: first Character of the Afternoon, {1} gains {2} boosts.
→ ses capacités sont bloquées par la carte en face.=>→ its abilities are blocked by the card facing it.
{p} défausse {c} de sa réserve pour utiliser sa capacité.=>{1} [discards|discard] {2} from Reserve to use its ability.
{p} active {c}.=>{1} [activates|activate] {2}.
→ {p} refuse.=>→ {1} [declines|decline].
→ {p} ne choisit rien.=>→ {1} [chooses|choose] nothing.
→ {p} choisit : {r}=>→ {1} [chooses|choose]: {2}
→ les personnages de l’expédition {e} de {p} retournent en réserve.=>→ the Characters of {2s} {1} Expedition go to Reserve.
→ les personnages de cette expédition deviennent {s}.=>→ the Characters of this Expedition become {1}.
→ l’expédition {e} de {p} ne pourra pas avancer aujourd’hui.=>→ {2s} {1} Expedition can’t move forward today.
→ chaque personnage de cette expédition gagne {n} boost(s).=>→ each Character of this Expedition gains {1} boost(s).
→ {p} prend une carte en main.=>→ {1} [takes|take] a card in hand.
→ {c} est augmentée.=>→ {1} is augmented.
→ {n} compteur(s) retiré(s) de {c}.=>→ {1} counter(s) removed from {2}.
→ {c} et {c} échangent leurs boosts.=>→ {1} and {2} exchange their boosts.
→ {p} ne garde que {c} en réserve.=>→ {1} [keeps|keep] only {2} in Reserve.
{p} ({e}) gagnerait, mais {r}.=>{1s} {2} Expedition would win, but {3}.
{p} ({e}) n’avance pas.=>{1s} {2} Expedition doesn’t move forward.
Crépuscule : l’expédition {e} de {p} avance de {n} régions ({u}).=>Dusk: {2s} {1} Expedition moves forward {3} regions ({4}).
Crépuscule : l’expédition {e} de {p} avance ({u}).=>Dusk: {2s} {1} Expedition moves forward ({3}).
Crépuscule : aucune expédition n’avance.=>Dusk: no Expedition moves forward.
Nuit : les personnages retournent en Réserve (sauf ancrés, endormis ou éternels ; les fugaces sont défaussés).=>Night: Characters go to Reserve (except Anchored, Asleep or Eternal ones; Fleeting ones are discarded).
Jour 1 — la première matinée est sautée.=>Day 1 — the first Morning is skipped.
Jour {n} — Matin : {p} devient premier joueur, tout se redresse, chacun pioche 2 cartes.=>Day {1} — Morning: {2} [becomes|become] first player, everything is readied, each player draws 2 cards.
→ {p} pioche une seule carte et met la première carte de son deck en mana (héros).=>→ {1} [draws a single card and puts the top card of their|draw a single card and put the top card of your] deck in Mana (hero).
Midi : appliquez les effets « À Midi », puis validez.=>Noon: apply the “At Noon” effects, then confirm.
Après-midi : {p} commence.=>Afternoon: {1} [starts|start].
Crépuscule : appliquez les effets « Au Crépuscule », puis validez.=>Dusk: apply the “At Dusk” effects, then confirm.
Nuit : appliquez les effets « À la Nuit », puis validez.=>Night: apply the “At Night” effects, then confirm.
Égalité : départage dans l’Arène (forêt, montagne, océan ; les expéditions ne bougent plus).=>Tie: tie-break in the Arena (forest, mountain, ocean; Expeditions no longer move).
{p} remporte la partie !=>{1} [wins|win] the game!
{p} n’a plus de temps : {p} gagne la partie.=>{1} [runs|run] out of time: {2} [wins|win] the game.
Arène : {p} gagne {n} terrain(s) et remporte la partie !=>Arena: {1} [wins|win] {2} terrain(s) and the game!
Arène : toujours à égalité, la partie continue.=>Arena: still tied, the game goes on.
{p} met une carte en mana.=>{1} [puts|put] a card in Mana.
{p} met {n} carte(s) en mana.=>{1} [puts|put] {2} card(s) in Mana.
{p} passe.=>{1} [passes|pass].
{p} défausse {l} (fin de journée).=>{1} [discards|discard] {2} (end of day).
{p} déplace l’expédition {e} de {p} (avance).=>{1} [moves|move] {3s} {2} Expedition (forward).
{p} déplace l’expédition {e} de {p} (recule).=>{1} [moves|move] {3s} {2} Expedition (back).
{p} déplace {c} vers {r} (carte adverse).=>{1} [moves|move] {2} to {3} (opponent’s card).
{p} déplace {c} vers {r}.=>{1} [moves|move] {2} to {3}.
{p} redresse un mana (outil).=>{1} [readies|ready] a mana (tool).
{p} gagne un mana jusqu’à la fin du jour (outil).=>{1} [gains|gain] a mana until the end of the day (tool).
{p} épuise un mana (outil).=>{1} [exhausts|exhaust] a mana (tool).
{p} pioche {n} carte(s).=>{1} [draws|draw] {2} card(s).
{p} se ravitaille : {c} va en réserve.=>{1} [resupplies|resupply]: {2} goes to Reserve.
{p} mélange son deck.=>{1} [shuffles their|shuffle your] deck.
{p} crée un jeton {c}.=>{1} [creates|create] a {2} token.
{p} annule sa dernière action.=>{1} [undoes their|undo your] last action.
Rien à annuler.=>Nothing to undo.
La dernière action est celle de l’adversaire : il doit l’annuler lui-même.=>The last action is your opponent’s: they have to undo it themselves.
Cible invalide=>Invalid target
Cette carte est en train d’être jouée.=>This card is being played.
Choisis une carte de l’expédition en face.=>Choose a card from the facing Expedition.
Choisis une de tes cartes.=>Choose one of your cards.
Choisis une carte adverse.=>Choose one of your opponent’s cards.
Choisis une autre carte.=>Choose another card.
Choisis une carte de ta main.=>Choose a card from your hand.
Choisis une carte en réserve.=>Choose a card in Reserve.
Choisis une carte en jeu ou en réserve.=>Choose a card in play or in Reserve.
Choisis une carte en jeu.=>Choose a card in play.
Cette cible a déjà été choisie : prends-en une autre.=>This target was already chosen: pick another one.
Type de carte incorrect.=>Wrong card type.
Ce personnage n’a pas le bon statut.=>This Character doesn’t have the right status.
Ce personnage a déjà ce statut.=>This Character already has that status.
Cette carte n’est pas épuisée.=>This card isn’t exhausted.
Cette carte est déjà épuisée.=>This card is already exhausted.
Cette Prouesse n’est pas accomplie.=>This Feat isn’t Completed.
Cette carte n’a pas de capacité de Soutien.=>This card has no Support ability.
Choisis une carte avec assez de compteurs.=>Choose a card with enough counters.
Choisis un personnage boosté.=>Choose a boosted Character.
Choisis un jeton.=>Choose a token.
Choisis une carte qui n’est pas un jeton.=>Choose a card that isn’t a token.
Coût trop élevé (max {n}).=>Cost too high (max {1}).
Coût trop faible (min {n}).=>Cost too low (min {1}).
Coût de réserve trop élevé (max {n}).=>Reserve Cost too high (max {1}).
Coût de réserve trop faible (min {n}).=>Reserve Cost too low (min {1}).
Aucune statistique de base à {n}.=>No base statistic of {1}.
Choisis une carte de cette expédition.=>Choose a card from this Expedition.
Choisis un personnage de ton autre expédition.=>Choose a Character from your other Expedition.
Choisis un personnage de l’expédition en face.=>Choose a Character from the facing Expedition.
Ce personnage n’est pas dans une expédition élevée.=>This Character isn’t in an Ascended Expedition.
Ce personnage n’est pas dans le bon terrain.=>This Character isn’t in the right terrain.
Ce personnage n’est pas dans une région à un seul terrain.=>This Character isn’t in a single-terrain region.
Choisis un personnage Gigantesque.=>Choose a Gigantic Character.
Choisis une carte en expédition.=>Choose a card in an Expedition.
Ce personnage a une statistique trop élevée (max {n}).=>This Character has a statistic that is too high (max {1}).
Statistique trop élevée (max {n}).=>Statistic too high (max {1}).
Sa Forêt dépasse {n}.=>Its Forest is higher than {1}.
Il ne reste que {n} pour ce choix.=>Only {1} left for this choice.
Carte invalide=>Invalid card
Repérage : seulement depuis ta main.=>Scout: only from your hand.
Cette carte n’a pas Temple.=>This card doesn’t have Temple.
Un effet t’empêche de jouer cette carte aujourd’hui.=>An effect prevents you from playing this card today.
Condition pour la jouer non remplie.=>The condition to play it isn’t met.
Elle ne peut pas être jouée dans une région de départ.=>It can’t be played in a starting region.
Cette carte est épuisée en réserve.=>This card is exhausted in Reserve.
Pas assez de mana ({n} / {n}).=>Not enough mana ({1} / {2}).
Rien à payer.=>Nothing to pay.
Aucune cible possible.=>No valid target.
Seulement pendant ton tour, avant de jouer une carte.=>Only during your turn, before playing a card.
Coût à appliquer à la main.=>Cost to apply by hand.
Déjà épuisée.=>Already exhausted.
Pas assez de mana.=>Not enough mana.
Pas assez de compteurs.=>Not enough counters.
X vaudrait 0.=>X would be 0.
Seulement si tu es premier joueur.=>Only if you are first player.
Pas de capacité à activer.=>No ability to activate.
Épuisée : pas de capacité de Soutien.=>Exhausted: no Support ability.
Coriace {n} : il faut {n} mana pour cibler cette carte.=>Tough {1}: you need {2} mana to target this card.
Choisis une des cartes montrées.=>Choose one of the cards shown.
Choisis une expédition.=>Choose an Expedition.
Termine d’abord le choix en cours ({r}).=>Finish the current choice first ({1}).
Choisis 3 cartes à mettre en mana.=>Choose 3 cards to put in Mana.
Tu as déjà fait ton choix ce matin.=>You already made your choice this morning.
C’est à l’adversaire de choisir.=>Your opponent has to choose.
Ce choix est obligatoire.=>This choice is mandatory.
Choisis des cartes de ta main.=>Choose cards from your hand.
Une seule carte au matin.=>Only one card in the morning.
On ne joue des cartes que l’après-midi.=>Cards are played in the Afternoon only.
On joue les cartes l’après-midi.=>Cards are played in the Afternoon.
Ce n’est pas ton tour.=>It isn’t your turn.
un Défenseur bloque l’avancée=>a Defender prevents it from moving
un effet bloque l’avancée=>an effect prevents it from moving
{c} bloque l’avancée=>{1} prevents it from moving
Oui=>Yes
Non=>No
Annuler=>Cancel
Moi=>Me
L’adversaire=>My opponent
Rien de plus=>Nothing more
Aucune=>None
Utiliser cet effet ?=>Use this effect?
Choisis un effet=>Choose an effect
Choisis {n} effets (un à la fois)=>Choose {1} effects (one at a time)
Choisis X=>Choose X
Changer d’expédition=>Switch Expeditions
Veux-tu que cette carte devienne {s} ?=>Do you want this card to become {1}?
Passer (fin de ton après-midi)=>Pass (end of your Afternoon)
Ne pas passer=>Don’t pass
Oui : payer {n}=>Yes: pay {1}
Payer {n} : {r}=>Pay {1}: {2}
Lui donner {n} boost(s) ?=>Give it {1} boost(s)?
L’adversaire pioche une carte=>My opponent draws a card
L’adversaire pioche, je deviens ancré=>My opponent draws, I become Anchored
Je reste premier joueur=>I stay first player
L’adversaire devient premier joueur=>My opponent becomes first player
L’adversaire met une carte en réserve=>My opponent puts a card in Reserve
L’adversaire sacrifie un personnage=>My opponent sacrifices a Character
Je sacrifie un personnage=>I sacrifice a Character
Dans tes repères=>In your Landmarks
Dans les repères adverses=>In your opponent’s Landmarks
Me mettre en mana=>Put me in Mana
Héros adverse=>Opponent’s Hero
Compagnon adverse=>Opponent’s Companion
Quelle expédition ?=>Which Expedition?
Quelle expédition recule ?=>Which Expedition moves back?
Laquelle de tes expéditions recule ?=>Which of your Expeditions moves back?
Quelle expédition avance d’une région ?=>Which Expedition moves forward one region?
Quelle expédition s’élève (elle avance aussi en cas d’égalité ce soir) ?=>Which Expedition Ascends (it also moves forward when tied tonight)?
Quelle expédition renvoyer en réserve ?=>Which Expedition goes to Reserve?
Quelle expédition ne pourra pas avancer aujourd’hui ?=>Which Expedition can’t move forward today?
Quelle expédition reçoit {n} boost(s) par personnage ?=>Which Expedition gets {1} boost(s) per Character?
Quel joueur ?=>Which player?
Quel joueur sacrifie un personnage ?=>Which player sacrifices a Character?
Quelle expédition sacrifier (tous ses personnages) ?=>Which Expedition to sacrifice (all its Characters)?
{e} ({n} personnage(s))=>{1} ({2} Character(s))
Te ravitailler ?=>Resupply?
Te ravitailler (carte épuisée) ?=>Resupply (exhausted card)?
Te ravitailler encore une fois (carte épuisée) ?=>Resupply once more (exhausted card)?
La jouer gratuitement (elle devient fugace) ? Sinon elle est défaussée.=>Play it for free (it becomes Fleeting)? Otherwise it is discarded.
La jouer gratuitement=>Play it for free
La mettre dans ma main=>Put it in my hand
Jeton {c} : quelle expédition ?=>{1} token: which Expedition?
Jeton {c} ×{n} : quelle expédition ?=>{1} token ×{2}: which Expedition?
Dans quelle expédition créer {n} jetons {c} ?=>In which Expedition do you create {1} {2} tokens?
Dans quelle expédition créer le jeton {c} ?=>In which Expedition do you create the {1} token?
{c} : dans quelle expédition ?=>{1}: in which Expedition?
Quelle carte de ta Réserve garder ? (les autres sont défaussées)=>Which card of your Reserve do you keep? (the others are discarded)
Quelle carte de la Réserve adverse garder ? (les autres sont défaussées)=>Which card of your opponent’s Reserve is kept? (the others are discarded)
Quelle carte prendre en main ? (les autres sont défaussées)=>Which card do you take in hand? (the others are discarded)
Jouer gratuitement une carte (coût total restant : {n})=>Play a card for free (total cost left: {1})
Choisis un personnage à jouer gratuitement=>Choose a Character to play for free
Choisis un personnage à jouer gratuitement (encore {n})=>Choose a Character to play for free ({1} left)
Ravitaillement : quelle carte va en Réserve ? (l’autre est défaussée)=>Resupply: which card goes to Reserve? (the other one is discarded)
Jouer {c} tout de suite ({n} mana) ?=>Play {1} right away ({2} mana)?
Quel résultat gardes-tu ?=>Which result do you keep?
Résultat {n} : dépenser des compteurs pour l’augmenter ?=>Result {1}: spend counters to increase it?
Résultat {n} (en épuisant ta Prouesse)=>Result {1} (by exhausting your Feat)
Résultat {n}=>Result {1}
Dépenser {n} → {n}=>Spend {1} → {2}
Garder {n}=>Keep {1}
Quelle capacité activer ?=>Which ability do you activate?
Déplacer un marqueur vers ma région ?=>Move a marker to my region?
Depuis la région {n}=>From region {1}
Poser un de tes marqueurs de terrain ?=>Place one of your terrain markers?
Ne pas poser de marqueur=>Don’t place a marker
Où poser le marqueur {t} ?=>Where do you place the {1} marker?
Région {n} ({u}) → {t}=>Region {1} ({2}) → {3}
Région {n} ({u})=>Region {1} ({2})
Payer {n} pour piocher=>Pay {1} to draw
Dépenser {n} boost(s) pour redresser {n} mana ?=>Spend {1} boost(s) to ready {2} mana?
Marqueur {t}=>{1} marker
Pas maintenant=>Not now
{c} quitte l’expédition : le mettre dans ta zone de Mana à la place ?=>{1} leaves the Expedition: put it in your Mana zone instead?
Oui, en Mana (épuisé)=>Yes, in Mana (exhausted)
Non, je pioche une carte=>No, I draw a card
Ton expédition {e} va avancer. Défausser {c} pour rester sur place et piocher une carte ?=>Your {1} Expedition is about to move forward. Discard {2} to stay put and draw a card?
Avancer=>Move forward
Défausser, ne pas avancer=>Discard, don’t move
Épuiser un de tes permanents pour avoir les deux effets ?=>Exhaust one of your Permanents to get both effects?
Partout sauf {r}=>Everywhere except {1}
Gagne 1 boost=>Gains 1 boost
Gagne Fugace=>Gains Fleeting
Gagne Ancré=>Gains Anchored
Gagne Endormi=>Gains Asleep
Perd Fugace=>Loses Fleeting
Sacrifier {c}=>Sacrifice {1}
M’épuiser : {r}=>Exhaust me: {1}`;
  const W = { p: '(.+?)', c: '(.+?)', n: '(\\d+)', s: '(ancrés?|endormis?|fugaces?|boostés?|épuisés?|ancrée|endormie)', k: '([A-ZÉ][\\wéïêè]+)', e: '(Héros|Compagnon)', t: '(Forêt|Montagne|Océan)', w: '(\\S+(?: et \\S+)*)', r: '(.+)', l: '(.+)', u: '(.+)', h: '(Midi|Crépuscule|Nuit)' };
  let TT = null;
  function build() {
    TT = T.trim().split('\n').map(l => {
      const [a, b] = l.split('=>'), k = []; const re = a.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/[’']/g, "[’']").replace(/\{([a-z])\}/g, (m, x) => { k.push(x); return W[x]; }).replace(/\{J\}/g, '\\{J\\}');
      return { re: new RegExp('^' + re + '$'), k, b, n: a.replace(/\{[a-z]\}/g, '').length };
    }).sort((x, y) => y.n - x.n);   // la phrase la plus précise d'abord
  }
  // « Karhu, Seigneur des Ours, Le Vilain Petit Canard » : des noms de cartes contiennent eux-mêmes une virgule
  const list = x => { const L = x.split(', '), o = []; for (let i = 0; i < L.length;) { let k = Math.min(3, L.length - i), w = null; for (; k > 1; k--) { const q = L.slice(i, i + k).join(', '); if (nameEn(q) !== q) { w = nameEn(q); break; } } if (!w) { k = 1; w = L[i].split(' et ').map(nameEn).join(' and '); } o.push(w); i += k; } return o.join(', '); };
  // Phrase française d'une carte → la même en anglais (le journal cite l'option choisie)
  let CLF = null; const clEn = t => { if (!CLF) { CLF = {}; const cl = z => z.replace(/^•\s*/, '').replace(/[\[\]#]/g, ''); for (const k in DB) { const c = DB[k]; if (c.y === 'U') continue; for (const [a, b] of [[c.x, c.xe], [c.e, c.ee]]) if (a && b) { const A = paras(a), B = paras(b); if (A.length === B.length) A.forEach((y, i) => { CLF[cl(y)] = cl(B[i]); }); } } } return CLF[t]; };
  const PLAY = /^(.+?) joue (.+?)( depuis la réserve)? \((?:gratuitement|(\d+) mana)\)( en Repérage| en Temple)?(?: dans l[’']expédition (Héros|Compagnon))?\.$/;
  // Traduit une ligne ; me = mon nom (« Ana joue… » devient « You play… »)
  function tr(m, me) {
    if (m == null) return m; if (!TT) build(); const s = String(m);
    { const g = s.match(PLAY); if (g) return (g[1] === me ? 'You play ' : g[1] + ' plays ') + nameEn(g[2]) + (g[3] ? ' from Reserve' : '') + (g[4] == null ? ' (for free)' : ' (' + g[4] + ' mana)') + (g[5] ? (/Temple/.test(g[5]) ? ' as a Temple' : ' with Scout') : '') + (g[6] ? ' in the ' + X2[g[6]] + ' Expedition' : '') + '.'; }
    for (const t of TT) {
      const g = s.match(t.re); if (!g) continue; let mine = false;
      const val = (i, x) => { const v = g[i], k = t.k[i - 1]; if (v === undefined) return ''; if (k === 'p') { const y = v === me; if (x === 's') return y ? 'your' : v + '’s'; if (x === "'") return y ? 'you' : v; return y ? 'you' : v; } if (k === 'c') return nameEn(v); if (k === 's') return S2[v] || v; if (k === 'k') return K2[v] || v; if (k === 'e') return X2[v] || v; if (k === 't') return T2[v] || v; if (k === 'w') return v.replace(/ et /g, ' and '); if (k === 'l') return list(v); if (k === 'h') return { Midi: 'Noon', 'Crépuscule': 'Dusk', Nuit: 'Night' }[v]; if (k === 'u') return v.replace(/Forêt|Montagne|Océan|forêt|montagne|océan/g, y => T2[y]).replace(', grâce à l’Ascension', ', thanks to Ascension'); if (k === 'r') { const q = Z2[v] || clEn(v) || tr(v, me); return q === v ? list(v.replace(/^ton /, '')) : q; } return v; };
      const pi = t.k.findIndex((k, i) => k === 'p'); mine = pi >= 0 && g[pi + 1] === me;
      let o = t.b.replace(/\[([^\]|]*)\|([^\]]*)\]/g, (x, a, b) => mine ? b : a).replace(/\{(\d)(s|')?\}/g, (x, i, q) => val(+i, q));
      o = o.replace(/^((?:→|🎲|🏆|🏅)?\s*)([a-z])/, (x, a, b) => a + b.toUpperCase()).replace(/(\d+) (card|boost|counter|terrain)\(s\)/g, (x, n, w) => n + ' ' + w + (+n > 1 ? 's' : '')).replace(/(\d+) ([A-Z]\w+) (counter)\(s\)/g, (x, n, k, w) => n + ' ' + k + ' ' + w + (+n > 1 ? 's' : ''));
      return o;
    }
    // « ⚔️ Avantage de l’adversaire… », messages libres : on laisse la traduction générale faire
    return root.AltI18n ? root.AltI18n.tr(s) : s;
  }
  const PAY = { 'discard a card from your reserve': ['by discarding a card from your Reserve', 'en défaussant une carte de ta Réserve'], 'exhaust a card from your reserve': ['by exhausting a card from your Reserve', 'en épuisant une carte de ta Réserve'], 'sacrifice a permanent': ['by sacrificing a Permanent', 'en sacrifiant un permanent'], 'sacrifice a character': ['by sacrificing a Character', 'en sacrifiant un personnage'], 'spend 2 boosts from characters in your expeditions': ['by spending 2 boosts', 'en dépensant 2 boosts'] };
  const payTxt = p => { const x = PAY[p]; return x ? x[EN() ? 0 : 1] : ''; };
  const known = m => { if (!TT) build(); return PLAY.test(m) || TT.some(t => t.re.test(m)); };
  root.AltLang = { use, title, option, sentence, ciText, ciPara, paras, rich, tr, known, nameEn, subFr, EN, payTxt };
})(typeof window !== 'undefined' ? window : globalThis);
