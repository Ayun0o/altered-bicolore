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
