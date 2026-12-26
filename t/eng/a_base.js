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
