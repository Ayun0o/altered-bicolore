/* Mode Aventure (roguelike) : un deck de départ, une suite de combats contre l'IA, des récompenses entre les combats. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const P = () => window.AltPlay;
  const VY = window.AltVoyage;   // chemin, pouvoirs, bénédictions et rencontres (voyage.js)
  const KEY = 'alt-bi-rogue', FIGHTS = 10, LIVES = 3, MINI = [3, 6]; // dix étapes : mini-boss à la 4e et à la 7e, boss à la 10e
// Adversaires (demande du 27 novembre : aucun avantage de départ dans l'aventure de base, il ne vient qu'avec la menace des talents).
  // Les factions ne se valent pas aux mains de l'ordinateur (mesuré par simulation : Bravos gagne bien plus souvent), elles sont donc rangées
  // de la plus facile à la plus dure, avec le niveau auquel l'ordinateur joue (0 Facile, 1 Normal, 2 Difficile, voir ai.js).
  const FOES = [
    ['AX0', 'MU0', 'LY0', 'YZ0'], ['AX0', 'MU0', 'LY0', 'YZ0'], ['LY1', 'YZ1', 'AX1', 'MU0'], ['OR0', 'AX2', 'MU1', 'LY2'], ['LY1', 'YZ1', 'AX1', 'MU1'],
    ['AX1', 'YZ1', 'OR0', 'MU1'], ['BR0', 'OR0', 'MU2', 'YZ2'], ['AX1', 'MU1', 'YZ1', 'LY1', 'OR0'], ['AX2', 'MU2', 'YZ2', 'LY2', 'OR0'], ['BR0', 'OR1']];
  // Rares et vraies uniques dans le deck adverse, étape par étape (1re : le deck de départ ; 1er mini-boss : 12 rares et 2 uniques ; boss : 12 uniques)
  const TIER = { r: [0, 3, 6, 12, 12, 14, 15, 17, 18, 20], u: [0, 0, 0, 2, 3, 4, 5, 8, 10, 12] };
  // Une élite joue un niveau au-dessus, avec plus de rares et d'uniques
  const ELITE = { r: 5, u: 3 };
  // Boss final : avec son pouvoir (voyage.js), chaque faction a son niveau, ses rares et ses uniques, réglés par simulation pour que les six se valent
  const BOSS = { AX: { lv: 2, r: 20, u: 12 }, BR: { lv: 0, r: 20, u: 12 }, LY: { lv: 2, r: 20, u: 12 }, MU: { lv: 0, r: 20, u: 12 }, OR: { lv: 2, r: 20, u: 12 }, YZ: { lv: 2, r: 20, u: 12 } };
  const bonusTxt = b => [b.mana ? '+' + b.mana + ' ' + L(b.mana > 1 ? 'Orbes de mana' : 'Orbe de mana', b.mana > 1 ? 'Mana Orbs' : 'Mana Orb') : '', b.cards ? '+' + b.cards + ' ' + L(b.cards > 1 ? 'cartes en main' : 'carte en main', b.cards > 1 ? 'cards in hand' : 'card in hand') : ''].filter(Boolean).join(', ');
  const FAC = ['AX', 'BR', 'LY', 'MU', 'OR', 'YZ'];
  const FN = { AX: 'Axiom', BR: 'Bravos', LY: 'Lyra', MU: 'Muna', OR: 'Ordis', YZ: 'Yzmir' };
  const FC = { AX: '#a0622d', BR: '#c4302b', LY: '#c84f86', MU: '#4a8a3a', OR: '#2f6fb5', YZ: '#6b55c9' };
  const EN = () => P() && P().LANG === 'en';
  const L = (fr, en) => EN() ? en : fr;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Deux aventures peuvent être en cours : l'ordinaire et celle du jour, chacune à sa place sur l'appareil
  let SLOT = ''; const DAY = '-jour', key = () => KEY + SLOT;
  const load = () => { try { return JSON.parse(localStorage.getItem(key()) || 'null'); } catch (e) { return null; } };
  const save = r => { r.n = (r.n | 0) + 1; try { localStorage.setItem(key(), JSON.stringify(r)); } catch (e) { } };   // n : combien de fois elle a bougé, pour savoir laquelle est la plus avancée entre deux appareils
  // Aventure rangée pour de bon (abandonnée, ou finie et remplacée) : les autres appareils du compte l'oublieront aussi
  const GONE = 'alt-bi-rogue-gone';
  function drop() { const r = load(); if (r) { let g = []; try { g = JSON.parse(localStorage.getItem(GONE) || '[]'); } catch (e) { } g = g.filter(x => x !== r.seed + SLOT).concat(r.seed + SLOT).slice(-30); try { localStorage.setItem(GONE, JSON.stringify(g)); } catch (e) { } } try { localStorage.removeItem(key()); } catch (e) { } P().endSeen && P().endSeen(SLOT); }
  // ---- Pièces et arbre de talents (méta-progression, conservée entre les aventures) ----
  // Les talents ne touchent jamais la partie elle-même : seulement la construction du deck entre les combats.
  // Plus on dépense de pièces, plus la menace monte (adversaires plus forts). Sans talents : aventure « pure ».
  const MKEY = 'alt-bi-rogue-meta';
  // Pièces comptées appareil par appareil : quand on réunit deux appareils, rien ne se perd et rien ne compte deux fois
  const DEV = (() => { let d = ''; try { d = localStorage.getItem('alt-bi-dev') || ''; if (!d) { d = Math.random().toString(36).slice(2, 8); localStorage.setItem('alt-bi-dev', d); } } catch (e) { } return d || 'x'; })();
  const coinsOf = m => { const e = m.earned | 0; if (!m.dev || typeof m.dev !== 'object') m.dev = {}; const sum = () => Object.values(m.dev).reduce((a, b) => a + (b | 0), 0); if (e > sum()) m.dev[DEV] = (m.dev[DEV] | 0) + e - sum(); m.earned = sum(); return m.earned; };
  const loadMeta = () => { let m = null; try { m = JSON.parse(localStorage.getItem(MKEY) || 'null'); } catch (e) { } m = m && typeof m === 'object' ? m : {}; coinsOf(m); m.alloc = m.alloc && typeof m.alloc === 'object' ? m.alloc : {}; if (m.useTal === undefined) m.useTal = true; for (const t of TAL) { if ((m.alloc[t.id] | 0) > t.costs.length) m.alloc[t.id] = t.costs.length; if (t.req && !(m.alloc[t.req] | 0)) delete m.alloc[t.id]; } return m; };
  const saveMeta = m => { try { localStorage.setItem(MKEY, JSON.stringify(m)); } catch (e) { } };
  const BR = { rec: ['🎴', 'Recrutement', 'Recruitment'], for: ['🎲', 'Fortune', 'Fortune'], ate: ['🔨', 'Atelier', 'Workshop'], bic: ['🧭', 'Exploration', 'Exploration'] };
  const TAL = [
    { id: 'pre', b: 'rec', costs: [1, 3, 5], fr: 'Draft de départ', en: 'Opening draft', d: l => L(l + ' draft' + (l > 1 ? 's' : '') + ' avant le 1er combat', l + ' draft' + (l > 1 ? 's' : '') + ' before the first fight') },
    { id: 'rare', b: 'rec', req: 'pre', costs: [3, 6, 10], fr: 'Flair', en: 'Keen eye', d: l => l < 3 ? L('+' + (10 * l) + ' % de chance de rare au draft', '+' + (10 * l) + '% rare chance in drafts') : L('+20 % de rares, et 5 % de chance d’une unique par carte', '+20% rares, and a 5% chance of a unique per card') },
    { id: 'mini2', b: 'rec', req: 'wide', costs: [8], fr: 'Butin de mini-boss', en: 'Mini-boss loot', d: () => L('Après un mini-boss vaincu, garde 2 cartes du draft', 'After beating a mini-boss, keep 2 cards from the draft') },
    { id: 'wide', b: 'rec', req: 'rare', costs: [10], fr: 'Large choix', en: 'Wide choice', d: l => L((3 + l) + ' cartes proposées au draft', (3 + l) + ' cards offered in drafts') },
    { id: 'rr', b: 'for', costs: [2, 4, 8], fr: 'Relances', en: 'Rerolls', d: l => L([0, 2, 5, 10][l] + ' jetons de relance par aventure (draft, amélioration, unique)', [0, 2, 5, 10][l] + ' reroll tokens per adventure (draft, upgrade, unique)') },
    { id: 'ban', b: 'for', req: 'rr', costs: [2, 4, 6], fr: 'Bannissement', en: 'Ban', d: l => L(l + ' jeton' + (l > 1 ? 's' : '') + ' de bannissement : retire une carte proposée (et son nom du reste de l’aventure)', l + ' ban token' + (l > 1 ? 's' : '') + ': remove an offered card (and its name for the rest of the adventure)') },
    { id: 'mtok', b: 'for', req: 'rr', costs: [4, 8], fr: 'Prime', en: 'Bounty', d: l => L('+' + l + ' jeton' + (l > 1 ? 's' : '') + ' de relance après chaque mini-boss vaincu', '+' + l + ' reroll token' + (l > 1 ? 's' : '') + ' after each mini-boss beaten') },
    { id: 'srare', b: 'ate', costs: [2, 5], fr: 'Bonne base', en: 'Solid base', d: l => L('Commence avec ' + l + ' commune' + (l > 1 ? 's' : '') + ' passée' + (l > 1 ? 's' : '') + ' en rare', 'Start with ' + l + ' common' + (l > 1 ? 's' : '') + ' upgraded to rare') },
    { id: 'pickup', b: 'ate', req: 'srare', costs: [6], fr: 'Libre choix', en: 'Free choice', d: () => L('Choisis toi-même la commune à améliorer (parmi tout ton deck)', 'Pick the common to upgrade yourself (from your whole deck)') },
    { id: 'mini2up', b: 'ate', req: 'srare', costs: [6], fr: 'Forge', en: 'Forge', d: () => L('Après un mini-boss vaincu, améliore 2 cartes au lieu d’une', 'After beating a mini-boss, upgrade 2 cards instead of one') },
    { id: 'smut', b: 'ate', req: 'pickup', costs: [8], fr: 'Mutation de départ', en: 'Opening mutation', d: () => L('Une mutation offerte avant le 1er combat', 'A free mutation before the first fight') },
    { id: 'dmut', b: 'ate', req: 'pickup', costs: [8], fr: 'Double mutation', en: 'Double mutation', d: () => L('Chaque mutation révèle 2 uniques : tu gardes celle que tu veux', 'Each mutation reveals 2 uniques: keep the one you want') },
    { id: 'bi', b: 'bic', costs: [10], fr: 'Aventure bicolore', en: 'Bicolore adventure', d: () => L('Option au départ : choisis une faction voisine sur la roue. Chaque carte draftée a 1 chance sur 2 d’en venir.', 'Start option: pick a neighbouring faction on the wheel. Each drafted card has a 50% chance to come from it.') }
  ];
  const TBY = Object.fromEntries(TAL.map(t => [t.id, t]));
  const spentOf = alloc => TAL.reduce((s, t) => s + t.costs.slice(0, alloc[t.id] | 0).reduce((a, b) => a + b, 0), 0);
  const heatOf = spent => Math.floor(spent / 10); // 1 niveau de menace tous les 10 pièces dépensées
  // Ce que la menace ajoute (mini-boss +1 mana, puis +1 carte, boss 3 cartes : demande du 27 novembre ; la suite est de moi) :
  // 1 mini-boss et boss +1 mana · 2 +1 carte · 3 boss 3 cartes · 4 +25 % de rares et d'uniques · 5 +1 carte dès le 5e combat · 6 un niveau de jeu au-dessus · 8 +50 % · 10 +1 mana dès le 5e combat
  const heatTxt = h => {
    if (!h) return L('aucune', 'none');
    const g = (m, c) => [m ? '+' + m + ' mana' : '', c ? '+' + c + ' ' + (c > 1 ? L('cartes', 'cards') : L('carte', 'card')) : ''].filter(Boolean).join(', '), one = g(1, h >= 2 ? 1 : 0), late = g(h >= 10 ? 1 : 0, h >= 5 ? 1 : 0);
    return [h >= 3 ? L('mini-boss ', 'mini-bosses ') + one + ' · ' + L('boss ', 'boss ') + g(1, 3) : L('mini-boss et boss ', 'mini-bosses and boss ') + one, late && L('dès la 5e étape, ', 'from step 5, ') + late + (h >= 5 ? L(' pour tous', ' for all') : ''), h >= 6 && L('adversaires un niveau au-dessus', 'opponents one level better'), h >= 4 && L('+' + (h >= 8 ? 50 : 25) + ' % de rares et d’uniques adverses', '+' + (h >= 8 ? 50 : 25) + '% enemy rares and uniques')].filter(Boolean).join(' · ');
  };
  const T = (run, id) => ((run && run.t) || {})[id] | 0;
  const COINS = { f: 1, e: 2, m: 2, b: 3 };
  // Roue des factions (celle réglée sur le deckbuilder si elle existe)
  function wheel() { try { const f = JSON.parse(localStorage.getItem('alt-bi-fmt') || 'null'); if (f && Array.isArray(f.wheel) && f.wheel.length === 6 && FAC.every(x => f.wheel.includes(x))) return f.wheel; } catch (e) { } return ['AX', 'BR', 'MU', 'LY', 'YZ', 'OR']; }
  const neighbours = f => { const w = wheel(), i = w.indexOf(f); return i < 0 ? [] : [w[(i + 5) % 6], w[(i + 1) % 6]]; };

  const stepsOf = run => run.over === 'win' ? FIGHTS : run.i;   // étapes franchies, combats ou non
  // Stats d'aventure par faction : courses, aventures réussies, meilleur résultat, combats gagnés (sans talents / avec talents séparés)
  const SKEY = 'alt-bi-rogue-stats';
  const loadStats = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { return {}; } };
  function record(run) { if (!run || run.counted) return; const S = loadStats(), n = run.log.filter(x => x.won).length, w = stepsOf(run), key = (run.tal ? 't:' : '') + run.f, o = S[key] || { runs: 0, wins: 0, best: 0, fights: 0 };
    o.runs++; if (run.over === 'win') o.wins++; o.best = Math.max(o.best, w); o.fights += n; S[key] = o; try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) { } run.counted = true;
    const C = window.AltCloud; if (C && C.user && C.user()) C.addGame({ kind: 'run', t: Date.now(), f: run.f, sec: run.sec || null, result: run.over, wins: w, fights: n, tal: !!run.tal, heat: run.heat | 0, last: (run.log[run.log.length - 1] || {}).i }); }
  // Avec un compte, les aventures jouées sur les autres appareils comptent aussi (par faction : le plus grand des deux totaux, appareil ou compte)
  let CLOUDR = null;
  async function cloudRuns() {
    const C = window.AltCloud; if (!C || !C.runs || !C.user()) return; const G = await C.runs().catch(() => null); if (!G) return; const S = {};
    for (const g of G) { if (!FAC.includes(g.f)) continue; const k = (g.tal ? 't:' : '') + g.f, o = S[k] = S[k] || { runs: 0, wins: 0, best: 0, fights: 0 }; o.runs++; if (g.result === 'win') o.wins++; o.best = Math.max(o.best, g.wins | 0); o.fights += g.fights == null ? g.wins | 0 : g.fights | 0; }
    CLOUDR = S; const el = document.querySelector('#rogue .rgmine'); if (el) el.outerHTML = statsView();
  }
  function allStats() { const S = loadStats(), O = {}, C = window.AltCloud; if (!C || !C.user || !C.user()) CLOUDR = null; for (const k of Object.keys(Object.assign({}, S, CLOUDR))) { const a = S[k] || {}, b = (CLOUDR || {})[k] || {}; O[k] = {}; for (const f of ['runs', 'wins', 'best', 'fights']) O[k][f] = Math.max(a[f] | 0, b[f] | 0); } return O; }
  function statsView() { const S = allStats(), rows = [];
    for (const [pre, lab] of [['', L('sans talents', 'no talents')], ['t:', L('avec talents', 'with talents')]]) for (const f of FAC) { const o = S[pre + f]; if (o && o.runs) rows.push('<tr><td><b style="color:' + FC[f] + '">' + FN[f] + '</b> <span class="small">' + lab + '</span></td><td>' + o.runs + '</td><td>' + o.wins + '</td><td>' + (o.best >= FIGHTS ? '👑' : o.best + ' / ' + FIGHTS) + '</td><td>' + o.fights + '</td></tr>'); }
    if (!rows.length) return '<div class="rgmine"></div>';
    return '<div class="rgbox rgmine"><h3 style="margin:0 0 6px">📊 ' + L('Mes stats d’aventure', 'My adventure stats') + '</h3><table class="rgstats"><tr><th></th><th>' + L('Courses', 'Runs') + '</th><th>' + L('Réussies', 'Cleared') + '</th><th>' + L('Record', 'Best') + '</th><th>' + L('Combats gagnés', 'Fights won') + '</th></tr>' + rows.join('') + '</table></div>'; }
  // Hasard reproductible (graine de la partie)
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  const shuffle = (R, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fam = r => r.replace(/_(C|R\d|U_\d+)$/, '');
  const num = v => parseInt(String(v ?? '').replace(/#/g, ''), 10) || 0;
  const NM = c => (EN() ? c.en : c.n) || c.n;
  // Seuls les personnages des six premiers sets existent en vraie unique (ni les sorts, ni les permanents, ni le set 7)
  const hasUq = c => !!c && c.t === 'CHARACTER' && /^ALT_(CORE|ALIZE|BISE|CYCLONE|DUSTER|EOLE)_B_/.test(c.r);

  // ---- Cartes altérées : une « unique » fabriquée à partir d'une carte, avec ses stats modifiées ----
  const CH = c => c.t === 'CHARACTER';
  const fx = (fr, en, xe, x) => c => { c.xe = (c.xe ? c.xe + '  ' : '') + xe; c.x = (c.x ? c.x + '  ' : '') + x; c.add = (c.add || []).concat([{ fr, en, x, xe }]); };
  const ALT = [
    // Effets ajoutés (tous automatisés par le moteur)
    { k: 'd', w: 3, fr: 'Main : piochez une carte', en: 'Hand: draw a card', ok: c => true, ap: fx('Main : piochez une carte', 'Hand: draw a card', '{H} Draw a card.', '{H} Piochez une carte.') },
    { k: 'b', w: 3, fr: 'Joué : je gagne 1 boost', en: 'Played: I gain 1 boost', ok: CH, ap: fx('Joué : je gagne 1 boost', 'Played: I gain 1 boost', '{J} I gain 1 boost.', '{J} Je gagne 1 boost.') },
    { k: 'r', w: 2, fr: 'Réserve : je gagne 2 boosts', en: 'Reserve: I gain 2 boosts', ok: CH, ap: fx('Réserve : je gagne 2 boosts', 'Reserve: I gain 2 boosts', '{R} I gain 2 boosts.', '{R} Je gagne 2 boosts.') },
    { k: 'n', w: 2, fr: 'À Midi : je gagne 1 boost', en: 'At Noon: I gain 1 boost', ok: CH, ap: fx('À Midi : je gagne 1 boost', 'At Noon: I gain 1 boost', 'At Noon — I gain 1 boost.', 'À Midi — Je gagne 1 boost.') },
    { k: 'a', w: 2, fr: 'Joué : je gagne Ancré', en: 'Played: I gain Anchored', ok: CH, ap: fx('Joué : je gagne Ancré', 'Played: I gain Anchored', '{J} I gain [[Anchored]].', '{J} Je gagne [[Ancré]].') },
    { k: 'm', w: 2, fr: 'Joué : redressez un Orbe de Mana', en: 'Played: ready a Mana Orb', ok: c => num(c.c) >= 3, ap: fx('Joué : redressez un Orbe de Mana', 'Played: ready a Mana Orb', '{J} Ready a Mana Orb.', '{J} Redressez un Orbe de Mana.') },
    { k: 'e', w: 1, rare: 1, fr: 'Joué : chaque personnage de mon expédition gagne 1 boost', en: 'Played: each Character in my Expedition gains 1 boost', ok: CH, ap: fx('Joué : chaque personnage de mon expédition gagne 1 boost', 'Played: each Character in my Expedition gains 1 boost', '{J} Each Character in my Expedition gains 1 boost.', '{J} Chaque Personnage de mon Expédition gagne 1 boost.') },
    { k: 'D', w: 1, rare: 1, fr: 'Main : piochez deux cartes', en: 'Hand: draw two cards', ok: c => num(c.c) >= 4, ap: fx('Main : piochez deux cartes', 'Hand: draw two cards', '{H} Draw two cards.', '{H} Piochez deux cartes.') },
    // Stats et coûts
    { k: 'A', w: 1, fr: '+1 partout', en: '+1 to all stats', ok: CH, rare: 1, ap: c => { c.p = c.p.map(v => String(num(v) + 1)); } },
    { k: 'H', w: 2, fr: '−1 coût de main', en: '−1 hand cost', ok: c => num(c.c) >= 2, ap: c => { c.c = String(num(c.c) - 1); } },
    { k: 'R', w: 1, fr: '−1 coût de Réserve', en: '−1 Reserve cost', ok: c => num(c.rc) >= 2, ap: c => { c.rc = String(num(c.rc) - 1); } },
  ];
  const wpick = (R, a) => { const t = a.reduce((x, y) => x + (y.w || 1), 0); let r = R() * t; for (const x of a) { r -= (x.w || 1); if (r <= 0) return x; } return a[a.length - 1]; };
  let UQN = 0;
  function alterCard(run, ref, alt) {
    const DB = P().DB, b = DB[ref]; if (!b) return null;
    const c = JSON.parse(JSON.stringify(b)); delete c._s;
    c.p = (c.p || ['0', '0', '0']).slice(); alt.ap(c);
    const n = 900000 + (run.uqSeq = (run.uqSeq || 0) + 1) + (UQN++ % 1);
    c.r = fam(ref) + '_U_' + n; c.u = true; c.y = 'U'; c.v = 'U'; c.alt = (b.alt || []).concat(alt.k);
    c.base = b.base || ref;
    run.uq[c.r] = c; DB[c.r] = c; return c.r;
  }
  function altLabel(c) { return (c && c.alt || []).map(k => { if (k === 'U') return L('vraie unique', 'real unique'); const a = ALT.find(x => x.k === k); return a ? L(a.fr, a.en) : ''; }).join(', '); }

  // ---- Decks ----
  function starter(f) { return P().STARTERS.find(s => s.id === 'starter-' + f); }
  function deckObj(run, d, name) { const uq = {}; for (const r in d.cards) if (run.uq[r]) uq[r] = run.uq[r]; return { hero: d.hero, cards: Object.assign({}, d.cards), name, uq }; }
  const rareIn = (r, f) => { const DB = P().DB, b = fam(r); return ['_R1', '_R2'].map(x => b + x).find(x => DB[x] && DB[x].f === f) || null; };
  function addCard(d, r, n = 1) { d.cards[r] = (d.cards[r] || 0) + n; }
  function delCard(d, r, n = 1) { d.cards[r] = (d.cards[r] || 0) - n; if (d.cards[r] <= 0) delete d.cards[r]; }
  // ---- Le chemin : une carte tirée avec la graine de l'aventure, et un adversaire posé sur chaque combat ----
  // Jamais ma faction, ni deux fois de suite la même, ni la même sur deux routes voisines
  function makeMap(run) {
    const R = rng(run.seed * 31 + 7), c = VY.make(R), ev = shuffle(R, VY.EVENT.map(e => e.id)), pw = shuffle(R, VY.BLESS.filter(b => b.him).map(b => b.id)), big = []; let last = [];
    c.forEach((col, i) => { const now = [];
      for (const n of col) {
        if (n.k === 'q') n.e = ev.pop(); if (!VY.isFight(n.k)) continue;
        if (n.k === 'b') { n.f = pick(R, FAC.filter(z => z !== run.f && !last.concat(big).includes(z))); n.lv = BOSS[n.f].lv; continue; }   // le boss et les deux mini-boss : trois factions différentes
        const A = FOES[i].filter(z => z.slice(0, 2) !== run.f && !(n.k === 'm' && big.includes(z.slice(0, 2)))), B = A.filter(z => !now.concat(last).includes(z.slice(0, 2))), C = A.filter(z => !now.includes(z.slice(0, 2))), x = pick(R, B.length ? B : C.length ? C : A);
        n.f = x.slice(0, 2); n.lv = +x[2] + (n.k === 'e' ? 1 : 0); if (n.k === 'm') { n.p = pw.pop(); big.push(n.f); } now.push(n.f);
      }
      if (now.length) last = now; });
    return { c };
  }
  const nodeAt = (run, i, r) => { const col = run.map && run.map.c[i]; return (col && col[r == null ? (run.path || [])[i] : r]) || { k: i === FIGHTS - 1 ? 'b' : MINI.includes(i) ? 'm' : 'f' }; };
  // Routes ouvertes à l'étape en cours (lignes de la carte)
  const routes = run => run.i ? VY.next(run.i - 1, run.path[run.i - 1] | 0) : [0];
  // Une aventure commencée avant le chemin en reçoit un : ses combats déjà livrés sont posés dessus
  function fixRun(run) {
    if (run.map) return false; run.map = makeMap(run); run.path = [];
    for (let i = 0; i < run.i; i++) { const o = i ? VY.next(i - 1, run.path[i - 1]) : [0], r = o.find(x => VY.isFight(run.map.c[i][x].k)); run.path.push(r == null ? o[0] : r); if (r == null) run.map.c[i][o[0]] = { k: 'f' }; }
    return true;
  }
  // Avantage de départ de l'adversaire : seulement avec la menace
  function edge(run, i) { const h = run.heat | 0, boss = i === FIGHTS - 1, big = boss || MINI.includes(i), late = i >= 4, b = {}; const m = (big && h >= 1 ? 1 : 0) + (late && h >= 10 ? 1 : 0), c = (boss && h >= 3 ? 3 : big && h >= 2 ? 1 : 0) + (late && h >= 5 ? 1 : 0); if (m) b.mana = m; if (c) b.cards = c; return b; }
  // Qui attend sur cette case : faction, niveau de jeu, pouvoir
  function foeOf(run, i, r) { const n = nodeAt(run, i, r), pw = n.k === 'b' ? VY.POWER[n.f] : n.k === 'm' ? VY.BBY[n.p] : null; return { k: n.k, f: n.f, lv: Math.min(2, (n.lv | 0) + ((run.heat | 0) >= 6 ? 1 : 0)), pw }; }
  // Le même héros avec une règle de plus (pouvoir d'un boss, bénédictions) : une phrase ajoutée à son texte, que le moteur lit comme le reste
  function heroPlus(ref, L0) {
    const h = P().DB[ref]; if (!h || !L0.length) return null; const J = k => [h[k]].concat(L0.map(z => z[k])).filter(Boolean).join('  '), c = JSON.parse(JSON.stringify(h, (k, v) => k[0] === '_' ? undefined : v));
    return Object.assign(c, { r: h.r + '+' + L0.map(z => z.id).join('+'), base: h.r, xe: J('xe'), x: J('x'), pw: L0.map(z => ({ ic: z.ic, t: [z.fr, z.en], d: z.say })) });
  }
  // Son deck : le deck de départ de sa faction, avec de plus en plus de rares et de vraies uniques (celles de la banque du site)
  async function enemyDeck(run, i, row) {
    const r0 = row == null ? (run.path || [])[i] | 0 : row, R = rng(run.seed * 53 + i * 1409 + r0 * 7331), DB = P().DB, w = foeOf(run, i, r0), f = w.f, st = starter(f), d = { hero: st.hero, cards: Object.assign({}, st.cards) }, uq = {};
    const boss = w.k === 'b', mini = w.k === 'm', el = w.k === 'e' ? ELITE : { r: 0, u: 0 }, h = run.heat | 0, hm = h >= 8 ? 1.5 : h >= 4 ? 1.25 : 1, nr = Math.round((boss ? BOSS[f].r : TIER.r[i] + el.r) * hm), nu = Math.round((boss ? BOSS[f].u : TIER.u[i] + el.u) * hm);
    for (let k = 0; k < nr; k++) { const L0 = Object.keys(d.cards).filter(r => /_C$/.test(r) && rareIn(r, f)); if (!L0.length) break; const r = pick(R, L0); delCard(d, r); addCard(d, rareIn(r, f)); }
    for (let k = 0; k < nu; k++) {
      const L0 = Object.keys(d.cards).filter(r => hasUq(DB[r]) && !DB[r].u); if (!L0.length) break; const r = pick(R, L0);
      const U = window.AltUniques ? await AltUniques.bank(DB[fam(r) + '_R1'] || DB[r], f) : []; let u = null;
      if (U.length) { u = AltUniques.sanitize(pick(R, U)); if (u) DB[u.r] = u; }
      if (!u) { const ok = ALT.filter(a => a.ok(DB[r]) && (!a.rare || boss || mini)), nr2 = ok.length && alterCard(run, r, wpick(R, ok)); u = nr2 && DB[nr2]; }   // banque injoignable : une unique fabriquée, comme avant
      if (u) { uq[u.r] = u; delCard(d, r); addCard(d, u.r); }
    }
    if (w.pw) { const c = heroPlus(d.hero, [Object.assign({ id: 'p' + f }, w.pw, { ic: '★', fr: 'Pouvoir', en: 'Power', say: w.pw.him })]); if (c) { uq[c.r] = c; d.hero = c.r; } }
    return { d, f, lv: w.lv, uq, boss, mini, pw: w.pw, bonus: edge(run, i) };
  }

  // ---- Récompenses ----
  const MINDECK = 39, owned = run => [run.deck.cards, run.bench || {}].reduce((a, m) => a + Object.values(m).reduce((x, y) => x + y, 0), 0), minDeck = run => run && run.deck ? Math.min(MINDECK - (run.cut | 0), owned(run)) : MINDECK;   // les cartes retirées pour de bon (atelier, rencontre) baissent le minimum ; jamais plus que ce que l'on possède
  function cardPool(f) { const DB = P().DB; return Object.values(DB).filter(c => !c.u && c.t !== 'HERO' && !/TOKEN|FOILER/.test(c.t) && (c.f === f || c.h === f) && (c.y === 'C' || (c.y === 'R' && c.f === f)) && c.v !== 'E'); }
  // Exaltées : elles ne se gagnent qu'en battant un mini-boss, une des cartes proposées en est alors une (sa réponse du 26 décembre)
  const exalted = f => Object.values(P().DB).filter(c => c.v === 'E' && c.f === f && c.t !== 'HERO');
  const sameRare = r => { const DB = P().DB, b = fam(r), f = DB[r] && DB[r].f; return ['_R1', '_R2'].map(x => b + x).find(x => DB[x] && DB[x].f === f) || null; };
  // Chance de rare par carte proposée, de plus en plus forte au fil des combats (≈15 % au début, ≈75 % avant le boss)
  const rareChance = i => .15 + .6 * Math.min(1, Math.max(0, (i - 1) / (FIGHTS - 2)));
  const isQ = r => /^\?U:/.test(r), qBase = r => r.slice(3); // « unique mystère » : révélée au moment où on la prend
  // Draft : n cartes ; après une défaite, deux fois moins de rares ; après un mini-boss, une Exaltée et que des rares (5 % d'unique) ; aventure bicolore : 1 chance sur 2 par carte de venir de la faction voisine
  function draftOffer(run, fi, mini, lost) {
    const R = rng(run.seed * 7 + (fi + 2) * 131 + (run.rrn | 0) * 7919 + run.log.length * 31), DB = P().DB, ban = new Set(run.banned || []);
    const mk = f => { const all = cardPool(f).filter(c => !ban.has(c.n)); return { C: shuffle(R, all.filter(c => c.y === 'C')), R: shuffle(R, all.filter(c => c.y === 'R')) }; };
    const own = mk(run.f), sec = run.sec ? mk(run.sec) : null, rl = T(run, 'rare');
    const n = 3 + T(run, 'wide'), pr = mini ? 1 : Math.min(.95, rareChance(fi) + [0, .1, .2, .2][rl]) * (lost ? .5 : 1), pu = mini || (rl >= 3 && !lost) ? .05 : 0, out = [];
    if (mini) { const X = shuffle(R, exalted(run.f).concat(run.sec ? exalted(run.sec) : []).filter(c => !ban.has(c.n) && !run.deck.cards[c.r])); if (X.length) out.push(X[0].r); }
    for (let k = 0; k < n * 4 && out.length < n; k++) {
      const src = sec && R() < .5 ? sec : own, u = R() < pu, rare = u || R() < pr, list = rare && src.R.length ? src.R : src.C.length ? src.C : src.R;
      if (!list.length) continue; const iu = u ? list.findIndex(hasUq) : 0; if (iu < 0) continue; const c = list.splice(iu, 1)[0]; if (out.some(x => x === c.r || (isQ(x) && qBase(x) === c.r))) continue;
      out.push(u ? '?U:' + c.r : c.r);
    }
    return mini ? shuffle(R, out) : out;
  }
  function upOffer(run) { const R = rng(run.seed * 11 + run.i * 197 + (run.rrn | 0) * 7919 + run.log.length * 31), DB = P().DB; const cs = shuffle(R, Object.keys(run.deck.cards).filter(r => /_C$/.test(r) && DB[r] && sameRare(r))); return cs.slice(0, 3).map(r => ({ ref: r, to: sameRare(r) })); }
  const upgradable = run => sorted(run.deck.cards).filter(r => /_C$/.test(r) && sameRare(r));
  // n cartes proposées par une rencontre : du même genre qu'un draft, ou des rares d'un seul type (Sort, Personnage)
  function eventOffer(run, n, only) {
    const R = rng(run.seed * 19 + run.i * 463 + (run.rrn | 0) * 7919 + run.log.length * 31), ban = new Set(run.banned || []), all = shuffle(R, cardPool(run.f).concat(run.sec ? cardPool(run.sec) : []).filter(c => !ban.has(c.n))), out = [];
    for (const c of all) { if (out.length >= n) break; if (only ? c.t !== only || c.y !== 'R' : c.y !== (R() < rareChance(run.i) ? 'R' : 'C')) continue; if (!out.some(x => fam(x) === fam(c.r))) out.push(c.r); }
    return out;
  }
  // n vraies uniques au choix, chacune d'une carte différente de mes factions (banque du site)
  async function uqOffer(run, n) {
    const DB = P().DB, R = rng(run.seed * 97 + run.log.length * 331 + (run.rrn | 0) * 7919), out = [], mine = [run.f, run.sec].filter(Boolean);
    if (window.AltUniques) for (const c of shuffle(R, Object.values(DB).filter(c => c.y === 'C' && !c.u && mine.includes(c.f) && hasUq(c)))) {
      if (out.length >= n) break; const U = (await AltUniques.bank(DB[fam(c.r) + '_R1'] || c, c.f)).filter(u => !run.uq[u.r]), u = U.length ? AltUniques.sanitize(pick(R, U)) : null;
      if (u) { u.alt = ['U']; run.uq[u.r] = u; DB[u.r] = u; out.push(u.r); }
    }
    return out;
  }
  // Mutation : la carte devient toujours une vraie unique tirée de la base communautaire (meilleure ou pire : c'est le pari)
  async function mutate(run, ref) {
    const DB = P().DB, b = DB[ref]; if (!b) return null;
    const RM = rng(run.seed * 101 + (run.mutn = (run.mutn | 0) + 1) * 6151), m = fam(ref).match(/^ALT_([A-Z0-9]+)_B_([A-Z]{2})_(\d+)$/), F = b.f; // elle garde sa faction : jamais une unique d'une autre couleur que celle du deck
    const keep = u => { u.alt = ['U']; run.uq[u.r] = u; DB[u.r] = u; return u.r; };
    if (m && window.AltUniques) {
      const L = (await AltUniques.bank(DB[fam(ref) + '_R1'] || b, F)).filter(u => !run.uq[u.r]); if (L.length) return keep(AltUniques.sanitize(pick(RM, L)));
      // Pas dans la banque du site : on va voir dans la base communautaire
      for (const set of m[1] === 'CORE' ? ['CORE', 'COREKS'] : [m[1]]) {
        try {
          const res = await fetch('https://api.github.com/repos/Altered-Community/databases/contents/' + set + '/' + m[2] + '/' + m[3]);
          if (!res.ok) continue; const list = (await res.json()).filter(x => /_U_\d+\.json$/.test(x.name)); if (!list.length) continue;
          for (let k = 0; k < 8; k++) {
            const it = pick(RM, list), uref = it.name.replace('.json', '').replace('_' + set + '_', '_' + m[1] + '_');
            const c = await AltUniques.fetchRef(uref); const u = c && c.f === F && AltUniques.sanitize(c);
            if (u) return keep(u);
          }
        } catch (e) { }
      }
    }
    return null; // échec (réseau) : la carte n'est pas touchée, on peut réessayer
  }
  // ---- Écrans ----
  function img(ref, cls) { return '<span class="rgc' + (cls ? ' ' + cls : '') + '">' + P().cardImg(ref) + '</span>'; }
  function qImg(r, cls) { return isQ(r) ? '<span class="rgmyst">' + img(qBase(r), cls) + '<b>✦ ' + L('Unique mystère', 'Mystery unique') + '</b></span>' : img(r, cls); }
  const maxLives = run => LIVES + ((run.bl || []).includes('souffle') ? 1 : 0);
  function hearts(run) { const n = Math.max(0, run.lives); return '♥'.repeat(n) + '<span style="opacity:.25">' + '♥'.repeat(Math.max(0, maxLives(run) - n)) + '</span>'; }
  // Le chemin dessiné : étapes franchies en vert, routes ouvertes en doré, le reste en pointillés ; ce qu'on ne peut plus atteindre s'efface
  function track(run, big) {
    if (!run.map) return ''; const C = run.map.c, at = run.over === 'win' ? FIGHTS : run.i, path = run.path, H = big ? 172 : 84, LY = big ? [26, 86, 146] : [14, 42, 70], X = i => 5 + i * 90 / (FIGHTS - 1), RY = { 1: [1], 2: [0, 2], 3: [0, 1, 2] }, Y = (i, r) => LY[RY[C[i].length][r]];
    const open = run.over ? [] : path.length > at ? [path[at]] : routes(run), can = C.map(() => new Set()); for (let i = 0; i < at; i++) can[i].add(path[i]); if (at < FIGHTS) open.forEach(r => can[at].add(r));
    if (!run.over) for (let i = at; i < FIGHTS - 1; i++) for (const r of can[i]) VY.next(i, r).forEach(x => can[i + 1].add(x)); else for (let i = at; i < FIGHTS; i++) C[i].forEach((n, r) => can[i].add(r));
    let L0 = '', N = '';
    C.forEach((col, i) => col.forEach((n, r) => { const ok = can[i].has(r), done = i < at && path[i] === r, now = i === at && open.includes(r) && !run.over;
      if (i < FIGHTS - 1) for (const s of VY.next(i, r)) { const g = done && path[i + 1] === s && (i + 1 < at || run.over === 'lose'), o = done && i + 1 === at && open.includes(s) && !run.over; if (!ok || !can[i + 1].has(s)) continue;
        L0 += '<line class="' + (g ? 'g' : o ? 'o' : '') + '" x1="' + X(i) + '" y1="' + Y(i, r) + '" x2="' + X(i + 1) + '" y2="' + Y(i + 1, s) + '"/>'; }
      const K = VY.KIND[n.k]; N += '<i class="k' + n.k + (done ? ' d' : now ? ' o' : run.over === 'lose' && i === at && path[i] === r ? ' l' : ok ? '' : ' x') + '" style="left:' + X(i) + '%;top:' + Y(i, r) + 'px" title="' + (i + 1) + ' · ' + L(K[1], K[2]) + '"' + (now && big && open.length > 1 ? ' data-rg="pick" data-r="' + r + '"' : '') + '>' + (n.k === 'f' ? '⚔\uFE0E' : K[0]) + '</i>'; }));
    return '<div class="rgmap' + (big ? '' : ' sm') + '" aria-hidden="true"><svg viewBox="0 0 100 ' + H + '" preserveAspectRatio="none">' + L0 + '</svg>' + N + '</div>'; }
  function deckCount(d) { return Object.values(d.cards).reduce((a, b) => a + b, 0); }
  let LASTK = null;
  function show(html, act, opt) { opt = opt || {}; if (P().stopSeek) P().stopSeek(); delete document.body.dataset.foe; const y0 = scrollY; const zz = document.getElementById('rgZoom'); if (zz) zz.classList.remove('on'); $('lobby').classList.add('hidden'); $('game').classList.add('hidden'); const r = $('rogue'); r.classList.remove('hidden'); const run0 = opt.title ? opt.hero ? { f: opt.f, deck: { hero: opt.hero } } : null : load(), f0 = run0 && !run0.over ? run0.f : null, s0 = run0 && run0.sec, h0 = run0 && run0.deck && run0.deck.hero;
    r.style.setProperty('--rf', f0 ? FC[f0] : '#c9a24a'); r.style.setProperty('--rs', s0 ? FC[s0] : (f0 ? FC[f0] : '#5a4bb5')); document.body.classList.add('rgon');
    r.innerHTML = (h0 && f0 ? '<div class="rgbg" style="background-image:url(\'img/' + P().LANG + '/' + esc(h0) + '.webp\')"></div>' : '<div class="rgbg none"></div>') + '<div class="rgwrap' + (opt.wide ? ' wide' : '') + '"><div class="row lhead"><h1 style="font-size:28px;margin-right:auto">' + (opt.title ? opt.title : SLOT ? '☀️ ' + L('Aventure du jour', 'Daily adventure') : '🗡️ ' + L('Aventure', 'Adventure') + ' <span class="beta">' + L('bêta', 'beta') + '</span>') + '</h1>' + (act ? '<span class="lact">' + act + '</span>' : '') + (opt.quit ? '<button class="lhome" data-sl="quit">' + opt.quit + '</button>' : '<button class="lhome" data-rg="home">' + L('← Table', '← Table') + '</button>') + '</div>' + html + '</div>'; window.scrollTo(0, opt.key && opt.key === LASTK ? y0 : 0); LASTK = opt.key || null; }
  function home() { SLOT = ''; delete document.body.dataset.foe; document.body.classList.remove('rgon'); $('rogue').classList.add('hidden'); $('lobby').classList.remove('hidden'); }
  const tokens = run => ((run.rr | 0) || (run.ban | 0)) ? '<span class="rgtok">' + (run.rr | 0 ? '🎲 ' + run.rr + ' ' : '') + (run.ban | 0 ? '⛔ ' + run.ban : '') + '</span>' : '';
  const facLine = run => '<span style="color:' + FC[run.f] + ';font-weight:700">' + FN[run.f] + '</span>' + (run.sec ? ' + <span style="color:' + FC[run.sec] + ';font-weight:700">' + FN[run.sec] + '</span>' : '');

  let MUTT = null;
  document.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { const b = document.querySelector('#rogue .rgmres [data-rg=mutkeep]'); if (b && !$('rogue').classList.contains('hidden')) { e.preventDefault(); b.click(); } } });
  const deckBar = (run, right) => '<div class="rgbar"><button data-rg="org">🃏 <span class=\"rgvm\">' + L('Voir mon deck', 'View my deck') + '</span><span class=\"rgvs\">Deck</span> (' + deckCount(run.deck) + ')</button><span class="rgbarr">' + right + '</span></div>';
  // Ce qu'il y a dans le deck d'en face, écrit dès qu'il est prêt
  function foeCount(run, i, r, el, sep) {
    enemyDeck(JSON.parse(JSON.stringify(run)), i, r).then(e => { const DB = P().DB, o = document.querySelector('#rogue ' + el); if (!o) return; const n = t => Object.entries(e.d.cards).reduce((a, [r, k]) => a + (DB[r] && DB[r].y === t ? k : 0), 0), nr = n('R'), nu = n('U');
      o.innerHTML = [nr ? nr + ' ' + L(nr > 1 ? 'rares' : 'rare', nr > 1 ? 'rares' : 'rare') : L('deck de départ', 'starter deck'), nu ? nu + ' ' + L(nu > 1 ? 'uniques' : 'unique', nu > 1 ? 'uniques' : 'unique') : '', bonusTxt(edge(run, i))].filter(Boolean).map(x => sep ? x : '<em>' + x + '</em>').join(sep || ''); });
  }
  const heroOf = f => P().DB[starter(f).hero], artOf = ref => 'background-image:url(\'img/' + P().LANG + '-hd/' + esc(ref) + '.webp\')';
  // L'adversaire du prochain combat, annoncé avant de se battre, avec le pouvoir du mini-boss ou du boss
  function foeBox(run) {
    const w = foeOf(run, run.i), h = heroOf(w.f), boss = w.k === 'b', mini = w.k === 'm', b = bonusTxt(edge(run, run.i));
    foeCount(run, run.i, null, '.rgfoec');
    return '<div class="rgfoe' + (boss ? ' boss' : mini ? ' mini' : '') + '" style="--fc:' + FC[w.f] + '"><span class="rgfoea" style="' + artOf(h.r) + '"></span><span class="rgfoet"><small>' + (boss ? '👑 ' + L('Le boss', 'The boss') : mini ? '★ ' + L('Mini-boss', 'Mini-boss') : w.k === 'e' ? '🔥 ' + L('Élite', 'Elite') : L('Prochain adversaire', 'Next opponent')) + '</small><b>' + esc(NM(h)) + '</b><i>' + FN[w.f] + '</i><span class="rgfoec">' + (b ? '<em>' + b + '</em>' : '<em>…</em>') + '</span></span>' +
      (w.pw ? '<p class="rgpwr"><b>' + L('Pouvoir :', 'Power:') + '</b> ' + L(w.pw.him[0], w.pw.him[1]) + '</p>' : '') + '</div>';
  }
  // Deux routes : on en touche une, puis on la prend avec le bouton du bas
  let SEL = null;
  const selRow = run => SEL && SEL.s === run.seed && SEL.i === run.i && routes(run).includes(SEL.r) ? SEL.r : null;
  function routeBtn(run, r) {
    const n = nodeAt(run, run.i, r), on = selRow(run) === r, K = VY.KIND[n.k], cls = (on ? ' on' : ''), at = ' data-rg="pick" data-r="' + r + '" aria-pressed="' + on + '"';
    if (VY.isFight(n.k)) { const h = heroOf(n.f); foeCount(run, run.i, r, '.rgcnt' + r, ' · ');
      return '<button class="rgopb' + cls + '" style="--fc:' + FC[n.f] + '"' + at + '><span class="a" style="' + artOf(h.r) + '"></span><span class="t"><small>' + (n.k === 'e' ? '🔥 ' : '⚔️ ') + L(K[1], K[2]) + '</small><b>' + esc(NM(h)) + '</b><small class="rgcnt' + r + '">…</small><em>' + (n.k === 'e' ? L('Gagne une vraie unique', 'Win a real unique') : L('Une carte et une amélioration', 'A card and an upgrade')) + '</em></span></button>'; }
    return '<button class="rgopb w' + cls + '"' + at + '><span class="ic">' + K[0] + '</span><span class="t"><small>' + L('Pas de combat', 'No fight') + '</small><b>' + L(K[1], K[2]) + '</b><em>' + ({ w: L('Améliore 2 cartes, ou retires-en 3', 'Upgrade 2 cards, or remove 3'), h: L('Un cœur, ou une amélioration', 'A heart, or an upgrade'), q: L('Quelqu’un t’attend sur la route', 'Someone is waiting on the road') })[n.k] + '</em></span></button>';
  }
  const blessIcons = run => (run.bl || []).length ? '<button class="rgbli" data-rg="bl" title="' + L('Tes bénédictions', 'Your blessings') + '">' + run.bl.map(x => VY.BBY[x] ? VY.BBY[x].ic : '').join('') + '</button>' : '';
  const nextBonus = run => run.nx ? '<p class="rgnx">✨ ' + L('Au prochain combat : ', 'In your next fight: ') + bonusTxt(run.nx) + '.</p>' : '';
  function screen() {
    const run = load(); if (!run || (SLOT && (dayNum(today()) - dayNum(run.day || '2026-01-01') > 1 || (run.over && run.day !== today())))) { if (run) drop(); return SLOT ? dayScreen() : choose(); }
    if (P().DB) for (const c of Object.values(run.uq || {})) P().DB[c.r] = c;
    if (fixRun(run)) save(run);
    // Combat terminé dont la page a été fermée avant « Continuer » : le résultat compte
    const fin = !run.over && !run.reward && !run.org && P().ended && P().ended(SLOT); if (fin && fin.adv) { if (fin.adv.seed === run.seed && fin.adv.i === run.i && fin.adv.lives === run.lives) return after(!!fin.won, fin.day); P().endSeen(SLOT); }
    if (run.over) return end(run);
    if (!run.reward && !run.org && deckCount(run.deck) < minDeck(run)) run.org = run.orgAuto = true;   // deck trop petit : on passe d'abord par l'organisation
    if (run.org) return organize(run);
    if (run.reward) return reward(run);
    const DB = P().DB, res = canResume(P().saved && P().saved(SLOT)), rs = routes(run); if (rs.length === 1 && run.path.length <= run.i) { run.path[run.i] = rs[0]; save(run); }
    const two = !res && run.path.length <= run.i, low = deckCount(run.deck) < minDeck(run);
    show('<div class="rgbox"><div class="rgtop">' + facLine(run) + ' · ' + esc(NM(DB[run.deck.hero])) + tokens(run) + blessIcons(run) + '<span class="rghp">' + hearts(run) + '</span></div>' + track(run, 1) + (two ? '<div class="rgopt">' + rs.map(r => routeBtn(run, r)).join('') + '</div>' : foeBox(run)) + nextBonus(run) +
      (run.heat ? '<p class="note">🔥 ' + L('Menace niveau ', 'Threat level ') + run.heat + '</p>' : '') +
      '<div class="row rgmain" style="gap:8px;flex-wrap:wrap"><button class="pri" data-rg="' + (two ? 'go' : 'fight') + '"' + (low ? ' disabled title="' + L('Il faut au moins ' + minDeck(run) + ' cartes', 'You need at least ' + minDeck(run) + ' cards') + '"' : two && selRow(run) == null ? ' disabled' : '') + '>' + (two ? L('Choisir ce chemin', 'Take this path') : '⚔️ ' + (res ? L('Reprendre le combat', 'Resume the fight') : L('Combattre', 'Fight'))) + '</button><button data-rg="org">🃏 ' + L('Organiser mon deck', 'Organise my deck') + ' (' + deckCount(run.deck) + ')</button><button data-rg="quit" style="margin-left:auto">' + L('Abandonner la partie', 'Abandon the run') + '</button></div></div>' + (run.showDeck ? deckView(run) : ''), '', { key: 'map' + run.i + run.log.length });
  }
  const rareRefs = run => Object.keys(run.deck.cards).filter(r => P().DB[r] && P().DB[r].y === 'R');
  function deckView(run, act, only) {
    const DB = P().DB, refs = sorted(run.deck.cards).filter(r => !only || only(r));
    return '<div class="rggrid">' + refs.map(r => '<div class="rgitem"' + (act ? ' data-rg="' + act + '" data-r="' + r + '" style="cursor:pointer"' : '') + '>' + img(r) + '<span class="rgq">×' + run.deck.cards[r] + '</span>' + (DB[r].u ? '<span class="rgalt">✦ ' + esc(altLabel(DB[r])) + '</span>' : '') + '</div>').join('') + '</div>';
  }
  function choose() {
    const m = loadMeta(), sp = spentOf(m.alloc), avail = m.earned - sp, h = heatOf(sp);
    const td = today(), tf = dayFac(td); show('<button class="rgday" data-rg="day" style="--fc:' + FC[tf] + '"><span class="a" style="' + artOf(heroOf(tf).r) + '"></span><span class="t"><small>☀️ ' + dayName(td) + '</small><b>' + L('L’aventure du jour', 'The daily adventure') + '</b><em>' + L('La même pour tout le monde, avec un classement', 'The same for everyone, with a leaderboard') + '</em></span></button><div class="rgbox"><p>' + L('Choisis ta faction. ' + FIGHTS + ' étapes, deux mini-boss et un boss : ton deck grandit en route, et trois défaites t’arrêtent.', 'Choose your faction. ' + FIGHTS + ' steps, two mini-bosses and a boss: your deck grows along the way, and three losses stop you.') + '</p>' +
      '<div class="rgtalbar"><button data-rg="tal">🌳 ' + L('Talents', 'Talents') + ' · 🪙 ' + avail + '</button>' + (sp ? '<label><input type="checkbox" data-rg="usetal"' + (m.useTal ? ' checked' : '') + '> ' + L('Jouer avec mes talents', 'Play with my talents') + ' <span class="small">(🔥 ' + L('menace ', 'threat ') + h + ')</span></label>' : '<span class="small">' + L('Gagne des pièces en battant des adversaires pour débloquer des talents.', 'Earn coins by beating opponents to unlock talents.') + '</span>') + '</div><div class="rgfac">' +
      FAC.map(f => '<button data-rg="start" data-f="' + f + '" class="rgfb" style="--fc:' + FC[f] + ';border-color:' + FC[f] + (starter(f) ? ';--art:url(\'img/' + P().LANG + '/' + esc(starter(f).hero) + '.webp\')' : '') + '"><b style="color:' + FC[f] + '">' + FN[f] + '</b>' + (starter(f) ? '<span class="small">' + esc(NM(P().DB[starter(f).hero])) + '</span>' : '') + '</button>').join('') + '</div></div>' + statsView()); cloudRuns();
  }
  function chooseSec(f) {
    show('<div class="rgbox"><p><b>🧭 ' + L('Aventure bicolore ?', 'Bicolore adventure?') + '</b></p><p class="note">' + L('Avec une faction voisine, chaque carte proposée au draft a 1 chance sur 2 de venir d’elle.', 'With a neighbouring faction, each card offered in drafts has a 50% chance to come from it.') + '</p><div class="rgfac">' +
      '<button data-rg="start2" data-f="' + f + '" data-s=""><b style="color:' + FC[f] + '">' + FN[f] + '</b><span class="small">' + L('seule', 'alone') + '</span></button>' +
      neighbours(f).map(s => '<button data-rg="start2" data-f="' + f + '" data-s="' + s + '" style="border-color:' + FC[s] + '"><b><span style="color:' + FC[f] + '">' + FN[f] + '</span> + <span style="color:' + FC[s] + '">' + FN[s] + '</span></b></button>').join('') + '</div></div>');
  }
  function newRun(f, o) { const st = starter(f), run = Object.assign({ v: 2, f, sec: '', tal: false, t: {}, heat: 0, i: 0, lives: LIVES, deck: { hero: st.hero, cards: Object.assign({}, st.cards) }, bench: {}, uq: {}, log: [], rr: 0, ban: 0, banned: [], rrn: 0, queue: [], path: [], bl: [], cut: 0, t0: Date.now() }, o); run.map = makeMap(run); return run; }
  function start(f, sec) {
    if (!starter(f)) return;
    const m = loadMeta(), sp = spentOf(m.alloc), tal = !!(m.useTal && sp), t = tal ? Object.assign({}, m.alloc) : {};
    const run = newRun(f, { sec: tal && t.bi && neighbours(f).includes(sec) ? sec : '', tal, t, heat: tal ? heatOf(sp) : 0, seed: Math.floor(Math.random() * 1e9), rr: [0, 2, 5, 10][t.rr | 0], ban: t.ban | 0 });
    const R = rng(run.seed * 3);
    for (let k = 0; k < (t.srare | 0); k++) { const cs = upgradable(run); if (!cs.length) break; const r = pick(R, cs); delCard(run.deck, r); addCard(run.deck, sameRare(r)); }
    for (let k = 0; k < (t.pre | 0); k++) run.queue.push('draft');
    if (t.smut) run.queue.push('smut');
    nextStep(run, true); save(run); screen();
  }
  // ---- L'aventure du jour : même départ, même chemin, mêmes adversaires et mêmes cartes proposées pour tout le monde ----
  // La graine vient de la date (heure de Paris) ; ni talents ni menace. La première tentative de la journée compte pour le classement
  const today = () => { try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  const dayNum = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5), dayOf = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const daySeed = d => { let h = 2166136261; for (const c of 'altered-bicolore/' + d) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 1e9; };
  const dayFac = d => { const n = dayNum(d); return shuffle(rng(Math.floor(n / 6) * 7919 + 13), FAC)[(n % 6 + 6) % 6]; };   // les six factions passent à tour de rôle
  const dayName = d => new Date(d + 'T12:00:00Z').toLocaleDateString(EN() ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const DKEY = 'alt-bi-day', dayInfo = () => { const o = rd(DKEY, null); return o && typeof o === 'object' ? o : {}; };
  // Points : combat 10, élite et mini-boss 20, boss 40, étape sans combat 5, et 10 par cœur gardé si le boss est battu. À égalité, le moins de jours joués passe devant
  const PTS = { f: 10, e: 20, m: 20, b: 40 }, scoreOf = run => run.log.reduce((a, x) => a + (x.won ? PTS[x.k] || 10 : x.won == null ? 5 : 0), 0) + (run.over === 'win' ? 10 * run.lives : 0);
  function startDay() {
    const d = today(), I = dayInfo(), first = !(I.day === d && I.tries), run = newRun(dayFac(d), { seed: daySeed(d), day: d, ranked: first });
    wr(DKEY, Object.assign(I, { day: d, tries: (I.day === d ? I.tries | 0 : 0) + 1 })); save(run); screen();
  }
  // Fin d'une tentative classée : le score est gardé ici, puis envoyé si le joueur a un compte
  function dayDone(run) { if (!run.ranked) return; const I = dayInfo(); I.todo = { day: run.day, score: scoreOf(run), data: { f: run.f, days: run.days | 0, steps: stepsOf(run), lives: run.over === 'win' ? run.lives : 0, win: run.over === 'win', path: run.log.map(x => x.k + (x.won === false ? '-' : '')).join('') } }; wr(DKEY, I); }
  let BOARD = {}, BDAY = 0, SENDING = false;
  async function board(d) {
    const C = window.AltCloud, c = C && C.client && C.client(); if (!c) return null;
    const { data, error } = await c.from('daily_runs').select('name,score,data,created_at,user_id').eq('day', d).order('score', { ascending: false }).limit(300); if (error) return null;
    return (data || []).sort((a, b) => b.score - a.score || ((a.data || {}).days | 0) - ((b.data || {}).days | 0) || String(a.created_at).localeCompare(String(b.created_at)));
  }
  function loadBoard(d) { board(d).catch(() => null).then(L0 => { BOARD[d] = L0; const el = document.querySelector('#rogue .rgboard'); if (el && el.dataset.d === d) el.outerHTML = boardBox(); }); }
  async function sendScore() {
    const I = dayInfo(), t = I.todo, C = window.AltCloud, u = C && C.user && C.user(); if (!t || !u || SENDING) return;
    const name = await AltAsk.text('Ton nom dans le classement. Tout le monde le verra.', 'Your name on the leaderboard. Everyone will see it.', I.name || '', 24, ['Envoyer mon score', 'Send my score']); if (!name) return;
    SENDING = true; try { const { error } = await C.client().from('daily_runs').insert({ day: t.day, user_id: u.id, name, score: t.score, data: t.data }); const J = dayInfo(); J.name = name; if (!error || error.code === '23505') { delete J.todo; J.sent = t.day; } wr(DKEY, J);
      if (error && error.code !== '23505') P().flash(L('Le score n’a pas pu partir : il reste gardé ici, réessaie plus tard.', 'The score could not be sent: it is kept here, try again later.')); else if (error) P().flash(L('Ton compte a déjà un score ce jour-là : c’est le premier qui compte.', 'Your account already has a score for that day: the first one counts.')); }
    finally { SENDING = false; } BDAY = t.day === today() ? 0 : 1; delete BOARD[t.day]; screen();
  }
  function boardBox() {
    const d = dayOf(dayNum(today()) - BDAY), L0 = BOARD[d], C = window.AltCloud, u = C && C.user && C.user(), my = u && u.id; if (L0 === undefined) loadBoard(d);
    const row = (x, i) => '<tr' + (x.user_id === my ? ' class="me"' : '') + '><td>' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</td><td>' + esc(x.name) + '</td><td>' + ((x.data || {}).win ? '👑' : ((x.data || {}).steps | 0) + '/' + FIGHTS) + '</td><td><b>' + x.score + '</b></td></tr>', k = L0 ? L0.findIndex(x => x.user_id === my) : -1;
    return '<div class="rgbox rgboard" data-d="' + d + '"><div class="rgtop"><h3 style="margin:0">🏆 ' + L('Classement', 'Leaderboard') + '</h3><span class="rgseg">' + [[0, L('Aujourd’hui', 'Today')], [1, L('Hier', 'Yesterday')]].map(([n, t]) => '<button data-rg="bday" data-k="' + n + '" aria-pressed="' + (BDAY === n) + '">' + t + '</button>').join('') + '</span></div>' +
      (L0 === undefined ? '<p class="note">⏳</p>' : !L0 ? '<p class="note">' + L('Classement injoignable pour l’instant.', 'Leaderboard unreachable for now.') + '</p>' : !L0.length ? '<p class="note">' + (BDAY ? L('Personne n’a joué ce jour-là.', 'Nobody played that day.') : L('Personne encore : la première place est libre.', 'Nobody yet: first place is up for grabs.')) + '</p>' :
        '<table class="rgstats rgrank"><tr><th></th><th>' + L('Joueur', 'Player') + '</th><th>' + L('Étape', 'Step') + '</th><th>' + L('Points', 'Points') + '</th></tr>' + L0.slice(0, 10).map(row).join('') + (k >= 10 ? '<tr class="gap"><td colspan="4">…</td></tr>' + row(L0[k], k) : '') + '</table><p class="small" style="margin:6px 0 0">' + L0.length + ' ' + (L0.length > 1 ? L('joueurs', 'players') : L('joueur', 'player')) + '</p>') + '</div>';
  }
  // Ce qu'il reste à faire de mon score : l'envoyer, ou ouvrir un compte
  function todoBox() {
    const t = dayInfo().todo, C = window.AltCloud, u = C && C.user && C.user(); if (!t || dayNum(today()) - dayNum(t.day) > 1) return '';
    return '<div class="rgbox rgtodo"><span><b>' + t.score + ' ' + L('points', 'points') + '</b><small>' + (u ? L('Ton score du ', 'Your score for ') + dayName(t.day) + L(' est prêt.', ' is ready.') : L('Connecte-toi au salon pour entrer au classement. Ton score est gardé jusqu’à demain soir.', 'Sign in from the lobby to join the leaderboard. Your score is kept until tomorrow night.')) + '</small></span>' + (u ? '<button class="pri" data-rg="dsend">' + L('Envoyer', 'Send') + '</button>' : '<button data-rg="home">' + L('Salon', 'Lobby') + '</button>') + '</div>';
  }
  function dayScreen() {
    const d = today(), f = dayFac(d), h = heroOf(f), I = dayInfo(), again = I.day === d && (I.tries | 0) > 0, demo = { f, seed: daySeed(d), i: 0, path: [], log: [], lives: LIVES }; demo.map = makeMap(demo);
    show('<div class="rgbox"><div class="rgfoe day" style="--fc:' + FC[f] + '"><span class="rgfoea" style="' + artOf(h.r) + '"></span><span class="rgfoet"><small>☀️ ' + dayName(d) + '</small><b>' + esc(NM(h)) + '</b><i>' + FN[f] + '</i></span></div><p>' + L('Même départ, même chemin et mêmes adversaires pour tout le monde. ', 'Same start, same path and same opponents for everyone. ') + (again ? L('Ta première tentative compte déjà : celle-ci sera pour le plaisir.', 'Your first attempt already counts: this one is for fun.') : L('Ta première tentative du jour compte pour le classement.', 'Your first attempt of the day counts for the leaderboard.')) + '</p>' + track(demo, 1) +
      '<div class="row rgmain" style="gap:8px"><button class="pri" data-rg="dstart">' + (again ? L('Rejouer, hors classement', 'Play again, unranked') : L('Partir', 'Set off')) + '</button></div></div>' + todoBox() + boardBox());
  }
  let FIGHTING = false;
  // Mes bénédictions en combat : une règle de plus sur mon héros, et ce que j'ai en plus au départ (avec ce qu'une rencontre a promis pour ce combat)
  function myEdge(run) { const B = (run.bl || []).map(x => VY.BBY[x]).filter(Boolean), nx = run.nx || {}, g = k => B.reduce((a, b) => a + (b[k] | 0), nx[k] | 0), m = {}; if (g('mana')) m.mana = g('mana'); if (g('cards')) m.cards = g('cards'); return m; }
  function myDeck(run) { const me = deckObj(run, run.deck, L('Mon deck', 'My deck')), c = heroPlus(run.deck.hero, (run.bl || []).map(x => VY.BBY[x]).filter(b => b && (b.xe || b.mana || b.cards)).map(b => Object.assign({}, b, { say: b.d }))); if (c) { me.uq[c.r] = c; me.hero = c.r; } return me; }
  async function fight() {
    const run = load(); if (!run || FIGHTING) return; if (canResume(P().saved && P().saved(SLOT))) return resumeFight(); FIGHTING = true;
    for (const c of Object.values(run.uq)) P().DB[c.r] = c; fixRun(run);
    let e; try { e = await enemyDeck(run, run.i); } finally { FIGHTING = false; }
    const me = myDeck(run), foe = { hero: e.d.hero, cards: e.d.cards, name: FN[e.f], uq: e.uq };
    save(run);
    const who = FN[e.f]; // les étoiles (mini-boss) ou la couronne (boss) s'affichent autour du nom
    $('rogue').classList.add('hidden'); document.body.dataset.foe = e.boss ? 'boss' : e.mini ? (run.i === MINI[0] ? 'mini1' : 'mini2') : ''; document.body.dataset.foef = e.f;
    P().start(me, foe, L('Toi', 'You'), who, (won, dy) => after(won, dy), Object.assign({ lv: e.lv, mine: myEdge(run), adv: { slot: SLOT, seed: run.seed, i: run.i, lives: run.lives, foe: document.body.dataset.foe, foef: e.f } }, e.bonus));
  }
  // Un combat quitté en cours de route (page rechargée, retour au salon) se reprend là où il en était
  function canResume(a, slot) { const s0 = SLOT; if (slot != null) SLOT = slot; const run = load(); SLOT = s0; return !!(a && run && !run.over && !run.reward && a.seed === run.seed && a.i === run.i && a.lives === run.lives); }
  function resumeFight(slot) {
    if (slot != null) SLOT = slot; const a = P().saved(SLOT); if (!canResume(a)) return screen();
    screen(); $('rogue').classList.add('hidden'); document.body.dataset.foe = a.foe || ''; document.body.dataset.foef = a.foef || '';
    if (!P().resume((won, dy) => after(won, dy), SLOT)) screen();
  }
  // Après un combat. Gagné : une carte et une amélioration ; contre une élite, une vraie unique au choix à la place de la carte ;
  // contre un mini-boss, une bénédiction d'abord. Perdu : moins de rares, pas de pièce, et on peut prendre l'autre route.
  function after(won, days) {
    const run = load(); if (P().endSeen) P().endSeen(SLOT); if (!run) return home(); fixRun(run); run.days = (run.days | 0) + (days | 0);
    const fi = run.i, nd = nodeAt(run, fi), mini = nd.k === 'm'; let coins = 0;
    run.log.push({ i: fi, won, k: nd.k }); delete run.nx;
    if (won) {
      coins = COINS[nd.k] || 1; gain(coins); if (mini) run.rr = (run.rr | 0) + T(run, 'mtok'); if ((run.bl || []).includes('chance')) run.rr = (run.rr | 0) + 1;
      if (run.path.length <= fi) run.path[fi] = 0; if (nd.k === 'b') run.over = 'win'; else run.i++;
    } else { run.lives--; if (run.lives <= 0) run.over = 'lose'; else run.path.length = Math.min(run.path.length, fi); }
    if (run.over) { record(run); if (run.day) dayDone(run); }
    else if (won && nd.k === 'e') run.reward = { step: 'uq', fi, won, coins, el: 1 };
    else { const big = won && mini, rw = run.reward = { step: 'draft', fi, mini: big, won, coins, picks: big && T(run, 'mini2') ? 2 : 1, cards: draftOffer(run, fi, big, !won) };
      if (big) { rw.step = 'bless'; rw.bless = VY.blessOffer(rng(run.seed * 67 + fi * 211), run.bl || [], nd.p); rw.from = nd.p; } }
    save(run); screen();
  }
  function toBoon(run) { const rw = run.reward; if (rw.pre || rw.ev) return nextStep(run); run.reward = { step: 'boon', fi: rw.fi, mini: rw.mini, won: rw.won, coins: rw.coins, el: rw.el, upsLeft: rw.won && rw.mini && T(run, 'mini2up') ? 2 : 1, ups: upOffer(run) }; }
  function nextStep(run, start) { const ev = run.reward && run.reward.ev; run.reward = null; const s = (run.queue || []).shift(); if (s === 'draft') run.reward = { step: 'draft', pre: true, fi: 0, picks: 1, cards: draftOffer(run, 0, false) }; else if (s === 'smut') run.reward = { step: 'boon', pre: true, free: true };
    // Récompenses finies : on passe par l'organiseur de deck, pour montrer qu'on peut retirer des cartes (après une étape sans combat, seulement si une carte est entrée)
    if (!run.reward && !run.over && !start && (!ev || deckCount(run.deck) > minDeck(run))) { run.org = true; run.orgAuto = true; } }

  // ---- Étapes sans combat ----
  // On y entre : l'étape est franchie, il reste à choisir ce qu'on en tire
  function enter(run) {
    const n = nodeAt(run, run.i); run.log.push({ i: run.i, k: n.k }); run.i++;
    run.reward = { step: n.k === 'w' ? 'work' : n.k === 'h' ? 'rest' : 'ev', ev: 1, fi: run.i - 1, e: n.e }; if (n.k === 'q' && VY.EBY[n.e] && VY.EBY[n.e].o[0].do === 'flip') run.reward.flip = 1;
  }
  // Choix de cartes dans le deck : ce qu'on peut toucher, combien, et ce que ça fait
  const SELM = {
    up: { ok: (run, r) => /_C$/.test(r) && !!sameRare(r), to: sameRare, t: n => L(n > 1 ? 'Choisis jusqu’à ' + n + ' communes : elles deviennent rares.' : 'Choisis une commune : elle devient rare.', n > 1 ? 'Choose up to ' + n + ' commons: they become rare.' : 'Choose a common: it becomes rare.'), b: () => L('Améliorer', 'Upgrade'), min: 1 },
    cut: { ok: () => true, t: n => L('Choisis jusqu’à ' + n + ' cartes à retirer pour de bon.', 'Choose up to ' + n + ' cards to remove for good.'), b: () => L('Retirer', 'Remove'), min: 1 },
    sell: { ok: () => true, t: n => L('Choisis les ' + n + ' cartes à vendre.', 'Choose the ' + n + ' cards to sell.'), b: () => L('Vendre', 'Sell'), min: 2 },
    swap: { ok: (run, r) => P().DB[r].y === 'R', t: () => L('Choisis la rare que tu donnes.', 'Choose the rare you give away.'), b: () => L('Donner', 'Give'), min: 1 }
  };
  const selRefs = (run, m) => sorted(run.deck.cards).filter(r => SELM[m].ok(run, r));
  const selTile = (run, r) => { const s = run.reward.sel, n = s.L.filter(x => x === r).length, to = n && SELM[s.m].to ? SELM[s.m].to(r) : r, q = run.deck.cards[r]; return img(to) + '<span class="rgq">×' + q + '</span>' + (n ? '<span class="rgpk">' + (q > 1 ? n : '✓') + '</span>' : ''); };
  const selBar = run => { const s = run.reward.sel, M = SELM[s.m]; return deckBarBack() + '<span class="rgbarr"><button class="pri" data-rg="selok"' + (s.L.length < Math.min(M.min, s.n) ? ' disabled' : '') + '>' + M.b() + ' (' + s.L.length + '/' + s.n + ')</button></span>'; };
  const deckBarBack = () => '<button data-rg="selx">← ' + L('Retour', 'Back') + '</button>';
  // Toucher une carte : une de plus, puis on la rend ; quand tout est pris, la plus ancienne laisse sa place
  function selTap(run, r) { const s = run.reward.sel, n = s.L.filter(x => x === r).length; if (!SELM[s.m].ok(run, r) || !run.deck.cards[r]) return; if (s.L.length < s.n && n < run.deck.cards[r]) s.L.push(r); else if (n) s.L = s.L.filter(x => x !== r); else { s.L.shift(); s.L.push(r); } }
  function selDone(run) {
    const rw = run.reward, s = rw.sel, up = s.m === 'up'; for (const r of s.L) { delCard(run.deck, r); if (up) addCard(run.deck, sameRare(r)); } rw.sel = null;
    if (s.m === 'cut' || s.m === 'sell') run.cut = (run.cut | 0) + s.L.length;
    if (s.m === 'sell') { gain(s.L.length); return said(run, '🪙', L('Marché conclu', 'Deal'), L('+' + s.L.length + ' 🪙. Ton deck peut maintenant descendre à ' + minDeck(run) + ' cartes.', '+' + s.L.length + ' 🪙. Your deck can now go down to ' + minDeck(run) + ' cards.')); }
    if (s.m === 'swap') { run.reward = { step: 'uq', ev: 1, fi: rw.fi, e: rw.e }; return; }
    nextStep(run);
  }
  function gain(n) { const m = loadMeta(); m.dev[DEV] = (m.dev[DEV] | 0) + n; m.earned += n; saveMeta(m); }
  const said = (run, ic, t, d) => { run.reward = { step: 'said', ev: 1, fi: run.reward.fi, ic, t, d }; };
  // Ce que fait un choix de rencontre
  function event(run, o) {
    const rw = run.reward, R = rng(run.seed * 41 + rw.fi * 313);
    if (o.do === 'swap') rw.sel = { m: 'swap', n: 1, L: [] };
    else if (o.do === 'sell') rw.sel = { m: 'sell', n: o.n, L: [] };
    else if (o.do === 'up') rw.sel = { m: 'up', n: o.n, L: [] };
    else if (o.do === 'mut') run.reward = { step: 'boon', ev: 1, fi: rw.fi, free: true, picking: true };
    else if (o.do === 'draft') run.reward = { step: 'draft', ev: 1, fi: rw.fi, picks: 1, n: o.n, only: o.only || '', cards: eventOffer(run, o.n, o.only) };
    else if (o.do === 'rr') { run.rr = (run.rr | 0) + o.n; said(run, '🎲', L('+' + o.n + ' jetons de relance', '+' + o.n + ' reroll tokens'), L('Ils servent au draft, aux améliorations et aux uniques.', 'Use them on drafts, upgrades and uniques.')); }
    else if (o.do === 'gold') { gain(o.n); said(run, '🪙', '+' + o.n + ' 🪙', L('Tu repars par un sentier tranquille.', 'You leave by a quiet path.')); }
    else if (o.do === 'heart') { run.lives = Math.min(maxLives(run), run.lives + 1); said(run, '❤️', L('Tu récupères un cœur', 'You recover a heart'), L('Il t’en reste ', 'You now have ') + run.lives + '.'); }
    else if (o.do === 'next') { run.nx = run.nx || {}; for (const k of ['mana', 'cards']) if (o[k]) run.nx[k] = (run.nx[k] | 0) + o[k]; said(run, '✨', L('Au prochain combat', 'In your next fight'), bonusTxt(run.nx) + '.'); }
    else if (o.do === 'coin') { if (R() < .5) run.reward = { step: 'uq', ev: 1, fi: rw.fi, e: rw.e, luck: 1 }; else { run.lives = Math.max(1, run.lives - 1); said(run, '🐺', L('Face…', 'Tails…'), L('Tu perds un cœur. Il t’en reste ', 'You lose a heart. You have ') + run.lives + L('.', ' left.')); } }
  }
  const canEv = (run, o) => o.need === 'rare' ? selRefs(run, 'swap').length > 0 : o.need === 'hurt' ? run.lives < maxLives(run) : o.need === 'two' ? run.lives > 1 : o.do === 'up' ? selRefs(run, 'up').length > 0 : o.do === 'mut' ? Object.keys(run.deck.cards).some(r => hasUq(P().DB[r]) && !P().DB[r].u) : true;
  const needTxt = o => o.need === 'rare' ? L('Tu n’as pas de rare.', 'You have no rare.') : o.need === 'hurt' ? L('Tes cœurs sont au complet.', 'Your hearts are full.') : o.need === 'two' ? L('Trop risqué avec un seul cœur.', 'Too risky with a single heart.') : o.do === 'up' ? L('Aucune commune à améliorer.', 'No common to upgrade.') : '';
  const bigBtn = (act, k, ic, t, d, x) => '<button data-rg="' + act + '" data-k="' + k + '"' + (x && x.off ? ' disabled' : '') + '>' + (ic ? '<span>' + ic + '</span>' : '') + '<span><b>' + t + '</b><small>' + (x && x.off || d) + '</small>' + (x && x.tag ? '<em>' + x.tag + '</em>' : '') + '</span></button>';
  // Vraies uniques à choisir : elles arrivent de la banque du site
  let UQL = 0;
  function loadUq(run) { if (UQL) return; UQL = 1; const n = run.reward.flip ? 1 : 3; uqOffer(run, n).then(out => { UQL = 0; const rr = load(); if (!rr || !rr.reward || rr.seed !== run.seed || (rr.reward.step !== 'uq' && !rr.reward.flip)) return; Object.assign(rr.uq, run.uq); if (out.length) { rr.reward.cards = rr.reward.flip ? flipCards(rr, out[0]) : out; rr.reward.fail = false; } else rr.reward.fail = true; save(rr); screen(); }, () => { UQL = 0; }); }
  // Kitsune : une unique, une rare et une commune, mélangées
  function flipCards(run, u) { const R = rng(run.seed * 43 + run.i * 17), A = cardPool(run.f).filter(c => c.f === run.f); return shuffle(R, [u, pick(R, A.filter(c => c.y === 'R')).r, pick(R, A.filter(c => c.y === 'C')).r]); }

  function reward(run) {
    const rw = run.reward, top = '<div class="rgtop">' + (rw.pre ? '<b>🎒 ' + L('Préparation de l’aventure', 'Getting ready') + '</b>' : rw.ev ? '<b>' + VY.KIND[nodeAt(run, rw.fi).k][0] + ' ' + L(VY.KIND[nodeAt(run, rw.fi).k][1], VY.KIND[nodeAt(run, rw.fi).k][2]) + '</b>' : rw.won ? '<b>' + (rw.el ? L('Élite vaincue !', 'Elite beaten!') : rw.mini ? L('Mini-boss vaincu !', 'Mini-boss beaten!') : L('Victoire !', 'Victory!')) + '</b>' + (rw.coins ? ' <span class="rgcoin">+' + rw.coins + ' 🪙</span>' : '') : '<b>' + L('Défaite…', 'Defeat…') + '</b> <span class="small rgkeep">' + L('une récompense avec moins de rares, sans pièce', 'a reward with fewer rares, no coin') + '</span>') + tokens(run) + blessIcons(run) + '<span class="rghp">' + hearts(run) + '</span></div>', top2 = top + track(run);
    const DB = P().DB;
    if (rw.sel) {
      const s = rw.sel; show('<div class="rgbox">' + top + '<p>' + SELM[s.m].t(s.n) + '</p><div class="rggrid rgsel">' + selRefs(run, s.m).map(r => '<div class="rgitem' + (s.L.includes(r) ? ' on' : '') + '" data-rg="selc" data-r="' + esc(r) + '">' + selTile(run, r) + '</div>').join('') + '</div></div><div class="rgbar">' + selBar(run) + '</div>', '', { key: 'sel' + run.log.length });
    } else if (rw.step === 'bless') {
      show('<div class="rgbox">' + top + '<p class="rgask">' + L('Choisis une bénédiction, jusqu’à la fin de l’aventure :', 'Choose a blessing, until the end of the adventure:') + '</p><div class="rgbls">' + rw.bless.map((x, k) => { const b = VY.BBY[x]; return bigBtn('bless', k, b.ic, L(b.fr, b.en), L(b.d[0], b.d[1]), x === rw.from ? { tag: L('Pris au mini-boss', 'Taken from the mini-boss') } : null); }).join('') + '</div></div>');
    } else if (rw.step === 'work') {
      show('<div class="rgbox">' + top + '<p class="rgask">' + L('L’atelier est à toi. Une seule des deux :', 'The workshop is yours. One of the two:') + '</p><div class="rgbls">' +
        bigBtn('selgo', 'up2', '⬆️', L('Améliorer 2 cartes', 'Upgrade 2 cards'), L('Deux communes de ton choix deviennent rares.', 'Two commons of your choice become rare.'), selRefs(run, 'up').length ? null : { off: L('Aucune commune à améliorer.', 'No common to upgrade.') }) +
        bigBtn('selgo', 'cut3', '✂️', L('Retirer 3 cartes', 'Remove 3 cards'), L('Pour de bon : ton deck pourra descendre à ' + (minDeck(run) - 3) + ' cartes.', 'For good: your deck will be able to go down to ' + (minDeck(run) - 3) + ' cards.')) + '</div></div>');
    } else if (rw.step === 'rest') {
      const full = run.lives >= maxLives(run); show('<div class="rgbox">' + top + '<p class="rgask">' + L('Un feu, un toit, une nuit entière.', 'A fire, a roof, a whole night.') + '</p><div class="rgbls">' +
        bigBtn('heal', 0, '❤️', L('Se reposer', 'Rest'), L('Tu récupères un cœur.', 'You recover a heart.'), full ? { off: L('Tes cœurs sont au complet.', 'Your hearts are full.') } : null) +
        bigBtn('selgo', 'up1', '⬆️', L('S’entraîner', 'Train'), L('Une commune de ton choix devient rare.', 'A common of your choice becomes rare.'), selRefs(run, 'up').length ? null : { off: L('Aucune commune à améliorer.', 'No common to upgrade.') }) + (full && !selRefs(run, 'up').length ? bigBtn('evok', 0, '➜', L('Repartir', 'Move on'), '') : '') + '</div></div>');
    } else if (rw.step === 'ev') {
      const e = VY.EBY[rw.e] || VY.EVENT[0], c = DB[e.ref], flip = !!rw.flip; if (flip && !rw.cards && !rw.fail) loadUq(run);
      show('<div class="rgbox">' + top + '<div class="rgevh"><span style="' + artOf(e.ref) + '"></span><b>' + esc(c ? NM(c) : L(e.fr, e.en)) + '</b></div><p class="rgask">' + L(e.t[0], e.t[1]) + '</p>' +
        (flip ? '<div class="rgflip' + (rw.got != null ? ' open' : '') + '">' + [0, 1, 2].map(k => '<button data-rg="flip" data-k="' + k + '"' + (rw.cards && rw.got == null ? '' : ' disabled') + (rw.got === k ? ' class="got"' : '') + '>' + (rw.got != null ? img(rw.cards[k]) : '<span class="rgback"></span>') + '</button>').join('') + '</div>' + (rw.fail ? '<p class="note">' + L('Les cartes ne sont pas arrivées (connexion ?).', 'The cards did not arrive (connection?).') + '</p><div class="rgbls">' + bigBtn('uqretry', 0, '↻', L('Réessayer', 'Try again'), '') + bigBtn('evok', 0, '➜', L('Repartir', 'Move on'), '') + '</div>' : rw.got != null ? '<div class="row rgmain"><button class="pri" data-rg="evok">' + L('Continuer', 'Continue') + ' ➜</button></div>' : '')
          : '<div class="rgbls">' + e.o.map((o, k) => bigBtn('evgo', k, '', L(o.fr, o.en), L(o.d[0], o.d[1]), canEv(run, o) ? null : { off: needTxt(o) })).join('') + '</div>') + '</div>');
    } else if (rw.step === 'said') {
      show('<div class="rgbox">' + top + '<div class="rgsaid"><span>' + rw.ic + '</span><b>' + rw.t + '</b><p>' + rw.d + '</p></div><div class="row rgmain"><button class="pri" data-rg="evok">' + L('Continuer', 'Continue') + ' ➜</button></div></div>');
    } else if (rw.step === 'uq') {
      if (!rw.cards && !rw.fail) loadUq(run);
      show('<div class="rgbox">' + (rw.ev ? top : top2) + '<p>' + (rw.ev ? '' : '<b>1/2</b> · ') + (rw.luck ? L('Pile ! ', 'Heads! ') : '') + L('Choisis une <b>vraie unique</b> à ajouter à ton deck :', 'Choose a <b>real unique</b> to add to your deck:') + '</p>' +
        (rw.cards ? '<div class="rgoffers rgdraft">' + rw.cards.map((r, k) => '<div class="rgoff"><button class="rgoffer" data-rg="uqtake" data-k="' + k + '">' + img(r) + '</button></div>').join('') + '</div>' : rw.fail ? '<p class="note">' + L('Les uniques ne sont pas arrivées (connexion ?).', 'The uniques did not arrive (connection?).') + '</p><div class="row"><button class="pri" data-rg="uqretry">' + L('Réessayer', 'Try again') + '</button></div>' : '<p class="note">⏳ ' + L('Tirage des uniques…', 'Drawing the uniques…') + '</p>') +
        '</div>' + deckBar(run, (rw.cards && (run.rr | 0) ? '<button data-rg="uqrr">🎲 ' + L('Relancer', 'Reroll') + ' (' + run.rr + ')</button>' : '') + '<button data-rg="draftskip">' + L('Ne rien prendre', 'Take nothing') + '</button>'));
    } else if (rw.step === 'draft') {
      const cnt = run.queue && rw.pre ? ' (' + L('draft de départ', 'opening draft') + ')' : '';
      show('<div class="rgbox">' + (rw.ev ? top : top2) + '<p>' + (rw.pre || rw.ev ? '' : '<b>1/2</b> · ') + (rw.picks > 1 ? L('Choisis <b>' + rw.picks + ' cartes</b> à ajouter à ton deck', 'Choose <b>' + rw.picks + ' cards</b> to add to your deck') : L('Choisis une carte à ajouter à ton deck', 'Choose a card to add to your deck')) + cnt + (rw.mini ? ' · ★ ' + L('que des rares, dont une Exaltée', 'rares only, one of them Exalted') : '') + ' :</p><div class="rgoffers rgdraft">' +
        rw.cards.map((r, k) => '<div class="rgoff"><button class="rgoffer" data-rg="draft" data-k="' + k + '"' + (rw.busy ? ' disabled' : '') + '>' + qImg(r) + '</button>' + ((run.ban | 0) && !rw.busy ? '<button class="rgban" data-rg="ban" data-k="' + k + '" title="' + L('Bannir cette carte', 'Ban this card') + '">⛔</button>' : '') + '</div>').join('') + '</div>' +
        (rw.busy ? '<p class="note">⏳ ' + L('Révélation de l’unique…', 'Revealing the unique…') + '</p>' : '') +
        '</div>' + deckBar(run, ((run.rr | 0) ? '<button data-rg="reroll"' + (rw.busy ? ' disabled' : '') + '>🎲 ' + L('Relancer', 'Reroll') + ' (' + run.rr + ')</button>' : '') + '<button data-rg="draftskip"' + (rw.busy ? ' disabled' : '') + '>' + L('Ne rien prendre', 'Take nothing') + '</button>'));
    } else if (rw.step === 'boon') {
      const ups = rw.ups || [], free = !!rw.free, res = rw.res || [], pick = T(run, 'pickup');
      const canMut = r => hasUq(P().DB[r]) && !P().DB[r].u && P().DB[r].v !== 'E' && (free || P().DB[r].y === 'R'), hasMut = Object.keys(run.deck.cards).some(canMut);
      const tile = '<div class="rgact">' + (free ? '<p>🎁 ' + L('<b>Mutation offerte</b> : une carte de ton deck devient une <b>vraie unique</b> tirée au hasard.', '<b>Free mutation</b>: a card from your deck becomes a random <b>real unique</b>.') + '</p>'
          : '<p>' + L('…ou une <b>mutation</b> : une <b>rare</b> de ton deck devient une <b>vraie unique</b> tirée au hasard.', '…or a <b>mutation</b>: a <b>rare</b> from your deck becomes a random <b>real unique</b>.') + '</p>') +
        '<button class="pri" data-rg="mutpick"' + (rw.busy || !hasMut ? ' disabled' : '') + '>🎲 ' + L('Mutation', 'Mutation') + '</button>' +
        (!hasMut ? '<p class="small">' + L('Il te faut d’abord un personnage rare : améliore une commune, puis fais-la muter plus tard.', 'You need a rare Character first: upgrade a common, then mutate it later.') + '</p>' : '') +
        (!free && !pick && ups.length && (run.rr | 0) ? '<button data-rg="uprr">🎲 ' + L('Relancer les améliorations', 'Reroll the upgrades') + ' (' + run.rr + ')</button>' : '') +
        '<div class="rgactr"><button data-rg="org">🃏 ' + L('Voir mon deck', 'View my deck') + ' (' + deckCount(run.deck) + ')</button><button data-rg="boonskip"' + (rw.busy ? ' disabled' : '') + '>' + L('Passer', 'Skip') + '</button></div></div>';
      const upPart = free ? '<div class="rgups">' + tile + '</div>' : '<p><b>2/2</b> · ' + L('Améliore une carte en rare', 'Upgrade a card to rare') + (rw.upsLeft > 1 ? ' (' + L('encore ', '') + rw.upsLeft + L('', ' left') + ')' : '') + '…</p>' +
        (pick ? (upgradable(run).length ? '<p class="note">' + L('Libre choix : clique la commune à améliorer.', 'Free choice: click the common to upgrade.') + '</p>' + deckView(run, 'upd', r => /_C$/.test(r) && !!sameRare(r)) : '<p class="note">' + L('Aucune commune améliorable dans ton deck.', 'No upgradable common in your deck.') + '</p>') + '<div class="rgups" style="margin-top:10px">' + tile + '</div>'
          : (ups.length ? '' : '<p class="note">' + L('Aucune commune améliorable dans ton deck.', 'No upgradable common in your deck.') + '</p>') + '<div class="rgups">' + ups.map((o, k) => '<button class="rgoffer rgup" data-rg="up" data-k="' + k + '"><div class="rgpair">' + img(o.ref) + '<span class="rgarr">→</span>' + img(o.to) + '</div><span class="rgupl">' + esc(NM(P().DB[o.ref])) + ' → ' + L('rare', 'rare') + '</span></button>').join('') + tile + '</div>');
      // Fenêtres par-dessus : choix de la carte à faire muter, attente, résultat
      let ov = '';
      if (res.length === 1) ov = '<div class="rgmodal"><div class="rgmres"><span class="rgmt">✨ ' + L('Ta nouvelle unique', 'Your new unique') + '</span><div class="rgpair">' + img(rw.from) + '<span class="rgarr">→</span>' + img(res[0]) + '</div>' +
          '<div class="row" style="justify-content:center;gap:8px">' + ((run.rr | 0) ? '<button data-rg="mutrr">🎲 ' + L('Relancer l’unique', 'Reroll the unique') + ' (' + run.rr + ')</button>' : '') + '<button class="pri" data-rg="mutkeep" data-k="0">' + L('Continuer', 'Continue') + ' ➜</button></div><span class="small rgkey">' + L('Espace pour continuer', 'Space to continue') + '</span></div></div>';
      else if (res.length) ov = '<div class="rgmodal"><div class="rgmbox"><h3>' + L('Choisis ton unique', 'Pick your unique') + '</h3><div class="rgoffers" style="justify-content:center">' + res.map((r, k) => '<button class="rgoffer" data-rg="mutkeep" data-k="' + k + '">' + img(r) + '</button>').join('') + '</div>' + ((run.rr | 0) ? '<div class="row" style="justify-content:center"><button data-rg="mutrr">🎲 ' + L('Relancer l’unique', 'Reroll the unique') + ' (' + run.rr + ')</button></div>' : '') + '</div></div>';
      else if (rw.busy) ov = '<div class="rgmodal"><div class="rgmbox" style="text-align:center"><h3>⏳ ' + L('Mutation en cours…', 'Mutating…') + '</h3></div></div>';
      else if (rw.picking) ov = '<div class="rgmodal"><div class="rgmbox"><div class="row"><h3 style="margin:0 auto 0 0">🎲 ' + L('Quelle carte faire muter ?', 'Which card to mutate?') + '</h3><button data-rg="mutpick">✕ ' + L('Annuler', 'Cancel') + '</button></div>' + deckView(run, 'mut', canMut) + '</div></div>';
      show('<div class="rgbox">' + (rw.ev ? top : top2) + upPart + (rw.fail ? '<p class="note">' + L('La mutation n’a pas pu se faire (connexion ?) : ta carte n’a pas changé, réessaie.', 'The mutation failed (connection?): your card is unchanged, try again.') + '</p>' : '') + '</div>' + ov);

    }
  }
  // Arbre de talents
  function talents() {
    const m = loadMeta(), sp = spentOf(m.alloc), avail = m.earned - sp, h = heatOf(sp), run = load();
    const node = t => { const l = m.alloc[t.id] | 0, max = t.costs.length, cost = t.costs[l], lockd = t.req && !(m.alloc[t.req] | 0), kids = TAL.some(x => x.req === t.id && (m.alloc[x.id] | 0)), can = l < max && !lockd && avail >= cost;
      return '<div class="rgnode' + (l ? ' on' : '') + (l >= max ? ' max' : '') + (lockd ? ' lock' : '') + (can ? ' can' : '') + '" data-tid="' + t.id + '"' + (t.req ? ' data-req="' + t.req + '"' : '') + '><div class="rgmed">' + (lockd ? '🔒' : BR[t.b][0]) + '</div><div class="rgnh"><b>' + L(t.fr, t.en) + '</b><span class="rgpips">' + t.costs.map((c, i) => '<i class="' + (i < l ? 'f' : '') + '"></i>').join('') + '</span></div>' +
        '<p class="small">' + (l ? t.d(l) : t.d(1)) + (l && l < max ? '<br><span class="rgnext">→ ' + t.d(l + 1) + '</span>' : '') + '</p>' +
        '<div class="rgnb">' + (l < max ? '<button class="pri" data-rg="tadd" data-id="' + t.id + '"' + (can ? '' : ' disabled') + '>+ ' + cost + ' 🪙</button>' : '<span class="rgmax">' + L('Maîtrisé', 'Mastered') + '</span>') + (l ? '<button data-rg="tsub" data-id="' + t.id + '"' + (l === 1 && kids ? ' disabled title="' + L('D’abord retirer les talents qui en dépendent', 'Remove the talents that depend on it first') + '"' : '') + '>−</button>' : '') + '</div></div>'; };
    const tree = b => { const lv = [TAL.filter(t => t.b === b && !t.req)]; for (;;) { const ids = lv[lv.length - 1].map(t => t.id), nx = TAL.filter(t => t.b === b && ids.includes(t.req)); if (!nx.length) break; lv.push(nx); }
      return '<div class="rgtree"><svg class="rglinks" aria-hidden="true"></svg>' + lv.map(r => '<div class="rglv">' + r.map(node).join('') + '</div>').join('') + '</div>'; };
    show('<div class="rgbox rgtalh"><div class="rgtop"><b style="font-size:20px">🌳 ' + L('Arbre de talents', 'Talent tree') + '</b><span style="margin-left:auto;font-size:18px">🪙 <b>' + avail + '</b> <span class="small">/ ' + m.earned + ' ' + L('gagnées', 'earned') + '</span></span></div>' +
      '<p class="note">' + L('Pièces : +1 par combat gagné, +2 pour une élite ou un mini-boss, +3 pour le boss. Les talents ne changent rien pendant la partie : ils aident à construire ton deck. Tu peux les retirer à tout moment pour récupérer tes pièces.', 'Coins: +1 per fight won, +2 for an elite or a mini-boss, +3 for the boss. Talents change nothing during the game: they help you build your deck. You can remove them any time to get your coins back.') + '</p>' +
      '<div class="rgheat"><div class="rgheatbar"><i style="width:' + Math.min(100, sp) + '%"></i></div><span>🔥 ' + L('Menace ', 'Threat ') + '<b>' + h + '</b> : ' + heatTxt(h) + '</span></div><p class="small">' + L('Chaque tranche de 10 pièces dépensées rend les adversaires plus forts. Décoche « Jouer avec mes talents » pour une aventure sans talents ni menace.', 'Every 10 coins spent makes opponents stronger. Untick “Play with my talents” for an adventure with no talents and no threat.') + '</p>' +
      (run && !run.over ? '<p class="note">⚠️ ' + L('Les changements s’appliqueront à ta prochaine aventure.', 'Changes apply to your next adventure.') + '</p>' : '') + '<div class="row" style="justify-content:flex-end;margin-top:6px"><button class="pri" data-rg="open">← ' + L('Retour', 'Back') + '</button></div></div>' +
      '<div class="rgtal">' + Object.keys(BR).map(b => '<div class="rgbr"><h3><span class="rgbic">' + BR[b][0] + '</span>' + L(BR[b][1], BR[b][2]) + '</h3>' + tree(b) + '</div>').join('') + '</div>',
      '', { wide: 1, key: 'tal' });
    requestAnimationFrame(drawLinks);
  }
  // Traits entre un talent et ceux qu'il débloque
  function drawLinks() { document.querySelectorAll('#rogue .rgtree').forEach(T => { const sv = T.querySelector('.rglinks'), R = T.getBoundingClientRect(); let h = '';
    T.querySelectorAll('.rgnode[data-req]').forEach(n => { const p = T.querySelector('.rgnode[data-tid="' + n.dataset.req + '"]'); if (!p) return; const a = p.getBoundingClientRect(), b = n.getBoundingClientRect();
      const x1 = a.left + a.width / 2 - R.left, y1 = a.bottom - R.top, x2 = b.left + b.width / 2 - R.left, y2 = b.top - R.top - 16, my = (y1 + y2) / 2;
      h += '<path class="' + (n.classList.contains('on') ? 'on' : p.classList.contains('on') ? 'open' : '') + '" d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + my + ' ' + x2 + ' ' + my + ' ' + x2 + ' ' + y2 + '"/>'; });
    sv.setAttribute('width', R.width); sv.setAttribute('height', R.height); sv.innerHTML = h; }); }
  addEventListener('resize', () => { if (document.querySelector('#rogue .rgtree')) drawLinks(); });

  // Organiser son deck : retirer des cartes vers la réserve d'aventure (banc) ou les remettre, minimum 39 cartes
  // Organiser son deck : même présentation que le deckbuilder (héros en haut, cartes par type, stats à droite)
  function orgCard(r, n, act) { const c = P().DB[r]; return '<div class="rgoc">' + img(r) + (c.u ? '<span class="rgalt">✦ ' + esc(altLabel(c)) + '</span>' : '') + '<span class="rgob"><button data-rg="' + act + '" data-r="' + esc(r) + '" title="' + (act === 'out' ? L('Mettre de côté', 'Set aside') : L('Remettre dans le deck', 'Put back in the deck')) + '">' + (act === 'out' ? '−' : '+') + '</button><b>×' + n + '</b></span></div>'; }
  function orgGroups(m, act) { const DB = P().DB, refs = sorted(m), G = [['CHARACTER', L('Personnages', 'Characters')], ['SPELL', L('Sorts', 'Spells')], ['PERM', L('Permanents', 'Permanents')]];
    return G.map(([k, t]) => { const R = refs.filter(r => k === 'PERM' ? /PERMANENT/.test(DB[r].t) : DB[r].t === k); if (!R.length) return ''; const n = R.reduce((a, r) => a + m[r], 0);
      return '<h3 class="rgog">' + t + ' <span>' + n + '</span></h3><div class="rgogrid">' + R.map(r => orgCard(r, m[r], act)).join('') + '</div>'; }).join(''); }
  let CURV = 'main';
  function orgStats(d, min) { const DB = P().DB, cur = [0, 0, 0, 0, 0, 0, 0, 0], pw = [0, 0, 0]; let C = 0, R = 0, U = 0, ch = 0, sp = 0, pe = 0;
    for (const [r, n] of Object.entries(d.cards)) { const c = DB[r]; if (!c) continue; if (c.u) U += n; else if (c.y === 'R') R += n; else C += n;
      cur[Math.min(7, num(CURV === 'res' ? (c.rc != null ? c.rc : c.c) : c.c))] += n; if (c.t === 'CHARACTER') { ch += n; (c.p || []).forEach((v, i) => { if (i < 3) pw[i] += num(v) * n; }); } else if (c.t === 'SPELL') sp += n; else pe += n; }
    const mx = Math.max(1, ...cur), tot = deckCount(d);
    return '<div class="rgst"><div class="rgstl"><div class="rgsth"><b>' + tot + '</b> / ' + min + '+ ' + L('cartes', 'cards') + '</div>' +
      '<div class="rggem"><span class="g gc">' + C + '</span>' + L('communes', 'commons') + '<span class="g gr">' + R + '</span>' + L('rares', 'rares') + '<span class="g gu">' + U + '</span>' + L('uniques', 'uniques') + '</div>' +
      '<div class="rgtyp"><span>' + L('Personnages', 'Characters') + ' <b>' + ch + '</b></span><span>' + L('Sorts', 'Spells') + ' <b>' + sp + '</b></span><span>' + L('Permanents', 'Permanents') + ' <b>' + pe + '</b></span></div>' +
      '<div class="rgpw" title="' + L('Puissance totale des personnages par terrain', 'Total character power per terrain') + '"><span class="F" title="' + L('Forêt', 'Forest') + '"><svg viewBox=\"0 0 24 24\"><path fill=\"currentColor\" d=\"M20 3C11 3 5 8 5 15c0 1.4.3 2.6.8 3.6L3.5 21l1.4 1.4 2.3-2.3c1 .6 2.3.9 3.8.9C17 21 21 14 20 3zm-9 15c-.8 0-1.6-.2-2.2-.5l6.5-6.5-1.4-1.4-6.5 6.5c-.3-.6-.4-1.3-.4-2.1 0-5 4-9.2 11.9-9.9C18.3 13 15.6 18 11 18z\"/></svg>' + pw[0] + '</span><span class="M" title="' + L('Montagne', 'Mountain') + '"><svg viewBox=\"0 0 24 24\"><path fill=\"currentColor\" d=\"M9.5 4 2 20h20l-6.5-10-3 4.5zM9.5 8.6l2.2 4.6-1.5 2.3H5.2z\"/></svg>' + pw[1] + '</span><span class="O" title="' + L('Océan', 'Ocean') + '"><svg viewBox=\"0 0 24 24\"><path fill=\"currentColor\" d=\"M12 2.5S5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5z\"/></svg>' + pw[2] + '</span></div><p class="small" style="margin:4px 0 0">' + L('Puissance totale des personnages par terrain', 'Total character power per terrain') + '</p></div>' +
      '<div class="rgstr"><div class="rgcvh" data-rg="curv" title="' + L('Cliquer pour changer', 'Click to switch') + '">' + L('Courbe de mana', 'Mana curve') + ' · <b>' + (CURV === 'res' ? L('en réserve', 'from reserve') : L('en main', 'from hand')) + '</b> ⇄</div><div class="rgcurve" data-rg="curv">' + cur.map((v, i) => '<div><small>' + v + '</small><i style="height:' + Math.round(v / mx * 100) + '%"></i><span>' + (i === 7 ? '7+' : i) + '</span></div>').join('') + '</div></div></div>'; }
  function organize(run) {
    const DB = P().DB, h = DB[run.deck.hero], nb = Object.values(run.bench || {}).reduce((a, b) => a + b, 0), min = minDeck(run), ok = deckCount(run.deck) >= min;
    show('<div class="rgbox rgorgh"><span class="rgc rghero"><img alt="" src="img/' + P().LANG + '/' + esc(run.deck.hero) + '.webp"></span><div><div class="small">🃏 ' + L('Organiser mon deck', 'Organise my deck') + '</div><h2 style="margin:2px 0 4px">' + esc(h ? NM(h) : '') + '</h2><div>' + facLine(run) + '</div>' + (run.orgAuto ? '<p class="rgotip">💡 ' + L('Tu n’es pas obligé de tout garder : « − » met une carte de côté, « + » la remet. Il faut au moins ' + min + ' cartes.', 'You don’t have to keep everything: “−” sets a card aside, “+” puts it back. You need at least ' + min + ' cards.') + '</p>' : '') + '<button class="pri rgobig" data-rg="orgdone"' + (ok ? '' : ' disabled title="' + L('Il faut au moins ' + min + ' cartes', 'You need at least ' + min + ' cards') + '"') + '>✓ ' + (ok ? L('Terminé, continuer l’aventure', 'Done, continue the adventure') : L('Il manque ', 'Missing ') + (min - deckCount(run.deck)) + L(' carte(s)', ' card(s)')) + '</button></div>' +
      orgStats(run.deck, minDeck(run)) + '</div>' +
      '<div class="rgorg"><div class="rgbox">' + orgGroups(run.deck.cards, 'out') + '<h3 class="rgog" style="margin-top:18px">' + L('De côté', 'Set aside') + ' <span>' + nb + '</span></h3>' + (nb ? orgGroups(run.bench, 'in') : '<p class="note">—</p>') + '</div></div>', '<button class="pri" data-rg="orgdone"' + (ok ? '' : ' disabled') + '>' + (ok ? '✓ ' : '') + L('Terminé', 'Done') + ' · ' + deckCount(run.deck) + '/' + min + '</button>', { wide: 1, key: 'org' });
    // Téléphone : le bouton flottant n'apparaît que lorsque celui du héros n'est plus à l'écran
    const bb = document.querySelector('#rogue .rgobig'), la = document.querySelector('#rogue .lact');
    if (bb && la && window.IntersectionObserver) { la.classList.add('off'); const o = new IntersectionObserver(e => { if (!la.isConnected) return o.disconnect(); la.classList.toggle('off', e[e.length - 1].isIntersecting); }, { rootMargin: '-56px 0px 0px 0px' }); o.observe(bb); }
  }
  function sorted(m) { const DB = P().DB; return Object.keys(m).filter(r => DB[r]).sort((a, b) => num(DB[a].c) - num(DB[b].c) || NM(DB[a]).localeCompare(NM(DB[b]))); }
  function benchView(run) { const b = run.bench || {}, DB = P().DB, refs = sorted(b); return refs.length ? '<div class="rggrid">' + refs.map(r => '<div class="rgitem" data-rg="in" data-r="' + r + '" style="cursor:pointer">' + img(r) + '<span class="rgq">×' + b[r] + '</span>' + (DB[r].u ? '<span class="rgalt">✦ ' + esc(altLabel(DB[r])) + '</span>' : '') + '</div>').join('') + '</div>' : '<p class="note">—</p>'; }
  function dayEnd(run) {
    const won = run.over === 'win', wins = run.log.filter(x => x.won).length;
    show('<div class="rgbox" style="text-align:center"><h2>' + (won ? '🏆 ' + L('Le boss est tombé !', 'The boss is down!') : '💀 ' + L('Aventure terminée', 'Adventure over')) + '</h2><p class="rgpts"><b>' + scoreOf(run) + '</b> ' + L('points', 'points') + '</p><p>' + L('Étapes franchies : ', 'Steps cleared: ') + stepsOf(run) + ' / ' + FIGHTS + '<br>' + wins + ' ' + (wins > 1 ? L('combats gagnés', 'fights won') : L('combat gagné', 'fight won')) + ' ' + L('en ', 'in ') + (run.days | 0) + ' ' + L('jours', 'days') + '</p>' + track(run) + (run.ranked ? '' : '<p class="note">' + L('Hors classement : ta première tentative du jour est celle qui compte.', 'Unranked: your first attempt of the day is the one that counts.') + '</p>') +
      '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button data-rg="deck2">🃏 ' + L('Voir mon deck final', 'See my final deck') + '</button><button data-rg="new">' + (dayNum(today()) > dayNum(run.day) ? L('L’aventure d’aujourd’hui', 'Today’s adventure') : L('Rejouer, hors classement', 'Play again, unranked')) + '</button></div>' + (run.showDeck ? deckView(run) : '') + '</div>' + todoBox() + boardBox());
  }
  const blessList = run => (run.bl || []).length ? '<div class="rgbls ro">' + run.bl.map(x => { const b = VY.BBY[x]; return b ? '<div><span>' + b.ic + '</span><span><b>' + L(b.fr, b.en) + '</b><small>' + L(b.d[0], b.d[1]) + '</small></span></div>' : ''; }).join('') + '</div>' : '';
  function end(run) {
    if (run.day) return dayEnd(run);
    const won = run.over === 'win', wins = run.log.filter(x => x.won).length, coins = run.log.filter(x => x.won).reduce((a, x) => a + (COINS[x.k] || (x.i === FIGHTS - 1 ? 3 : MINI.includes(x.i) ? 2 : 1)), 0);
    show('<div class="rgbox" style="text-align:center"><h2>' + (won ? '🏆 ' + L('Aventure réussie !', 'Adventure complete!') : '💀 ' + L('Aventure terminée', 'Adventure over')) + '</h2><p>' + L('Étapes franchies : ', 'Steps cleared: ') + stepsOf(run) + ' / ' + FIGHTS + ' · ' + L('combats gagnés : ', 'fights won: ') + wins + ' · 🪙 +' + coins + '</p>' + track(run) + blessList(run) + '<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><button class="pri" data-rg="new">' + L('Nouvelle aventure', 'New adventure') + '</button><button data-rg="tal">🌳 ' + L('Talents', 'Talents') + '</button><button data-rg="deck2">🃏 ' + L('Voir mon deck final', 'See my final deck') + '</button></div>' + (run.showDeck ? deckView(run) : '') + '</div>' + statsView());
  }
  // Mutation : 1 unique (ou 2 avec « Double mutation »), la carte d'origine n'est remplacée qu'au choix final
  function doMutate(run, r) {
    const n = T(run, 'dmut') ? 2 : 1; run.reward.busy = true; run.reward.picking = false; run.reward.fail = false; save(run); screen();
    (async () => { const res = []; for (let k = 0; k < n * 2 && res.length < n; k++) { const x = await mutate(run, r); if (x && !res.includes(x)) res.push(x); } return res; })().then(res => {
      const rr = load(); if (!rr || !rr.reward) return; rr.uq = run.uq; rr.uqSeq = run.uqSeq; rr.reward.busy = false;
      if (res.length) { rr.reward.res = res; rr.reward.from = r; } else rr.reward.fail = true; save(rr); screen(); });
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rg]'); if (!b) return; const k = b.dataset.rg; let run = load();
    if (k === 'open') { if (!b.closest('#rogue')) SLOT = ''; return screen(); }
    if (k === 'home') return home();
    if (k === 'tal') return talents();
    if (k === 'usetal') { const m = loadMeta(); m.useTal = !!b.checked; m.at = Date.now(); saveMeta(m); return; }
    if (k === 'tadd' || k === 'tsub') { const m = loadMeta(), t = TBY[b.dataset.id]; if (!t) return; const l = m.alloc[t.id] | 0;
      if (k === 'tadd' && l < t.costs.length && m.earned - spentOf(m.alloc) >= t.costs[l] && (!t.req || (m.alloc[t.req] | 0))) m.alloc[t.id] = l + 1;
      if (k === 'tsub' && l && !(l === 1 && TAL.some(x => x.req === t.id && (m.alloc[x.id] | 0)))) { if (l === 1) delete m.alloc[t.id]; else m.alloc[t.id] = l - 1; }
      m.at = Date.now(); saveMeta(m); return talents(); }
    if (k === 'day') { SLOT = DAY; BOARD = {}; BDAY = 0; return screen(); }
    if (k === 'dstart') return startDay();
    if (k === 'dsend') return sendScore();
    if (k === 'bday') { BDAY = +b.dataset.k; const e2 = document.querySelector('#rogue .rgboard'); if (e2) e2.outerHTML = boardBox(); return; }
    if (k === 'start') { const m = loadMeta(); if (m.useTal && (m.alloc.bi | 0) && spentOf(m.alloc)) return chooseSec(b.dataset.f); return start(b.dataset.f, ''); }
    if (k === 'start2') return start(b.dataset.f, b.dataset.s || '');
    if (!run) return screen();
    if (k === 'fight') return fight();
    if (k === 'pick') { SEL = { s: run.seed, i: run.i, r: +b.dataset.r }; document.querySelectorAll('#rogue [data-rg=pick]').forEach(x => { const on = x.dataset.r === b.dataset.r; x.classList.toggle('on', on); if (x.tagName === 'BUTTON') x.setAttribute('aria-pressed', on); }); const g = document.querySelector('#rogue [data-rg=go]'); if (g && !g.title) g.disabled = false; return; }
    if (k === 'go') { const r = selRow(run); if (r == null || run.reward || run.org || run.path.length > run.i) return; run.path[run.i] = r; if (VY.isFight(nodeAt(run, run.i).k)) { save(run); return fight(); } enter(run); save(run); return screen(); }
    if (k === 'bl') { const o = document.querySelector('#rogue .rgmodal.bl'); if (o) return o.remove(); $('rogue').insertAdjacentHTML('beforeend', '<div class="rgmodal bl" data-rg="bl"><div class="rgmbox"><h3 style="margin:0 0 10px">' + L('Tes bénédictions', 'Your blessings') + '</h3>' + blessList(run) + '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="pri" data-rg="bl">' + L('Fermer', 'Close') + '</button></div></div></div>'); return; }
    if (k === 'deck' || k === 'deck2') { run.showDeck = !run.showDeck; save(run); return screen(); }
    if (k === 'quit') { const rk = run.day && run.ranked; AltAsk.yes(rk ? 'Abandonner l’aventure du jour ? Ton score s’arrête là, et c’est lui qui compte.' : 'Abandonner cette aventure ?', rk ? 'Abandon the daily adventure? Your score stops here, and it is the one that counts.' : 'Abandon this adventure?', ['Abandonner', 'Abandon'], 1).then(ok => { const r = load(); if (!ok || !r) return; if (r.log && r.log.length) record(r); if (rk) { r.over = 'quit'; dayDone(r); save(r); return screen(); } drop(); screen(); }); return; }
    if (k === 'new') { drop(); return screen(); }
    const rw = run.reward;
    if (k === 'bless' && rw && rw.step === 'bless') { const x = rw.bless[+b.dataset.k]; if (!x || !VY.BBY[x]) return; (run.bl = run.bl || []).push(x); if (x === 'souffle') run.lives = Math.min(maxLives(run), run.lives + 1); if (x === 'chance') run.rr = (run.rr | 0) + 2; rw.step = 'draft'; save(run); return screen(); }
    if (k === 'selgo' && rw && ['work', 'rest'].includes(rw.step)) { rw.sel = { m: b.dataset.k.startsWith('up') ? 'up' : 'cut', n: +b.dataset.k.slice(-1), L: [] }; save(run); return screen(); }
    if (k === 'heal' && rw && rw.step === 'rest') { run.lives = Math.min(maxLives(run), run.lives + 1); said(run, '❤️', L('Tu récupères un cœur', 'You recover a heart'), L('Il t’en reste ', 'You now have ') + run.lives + '.'); save(run); return screen(); }
    if (k === 'selc' && rw && rw.sel) { selTap(run, b.dataset.r); save(run); document.querySelectorAll('#rogue .rgsel .rgitem').forEach(x => { const on = rw.sel.L.includes(x.dataset.r), h = selTile(run, x.dataset.r); x.classList.toggle('on', on); if (x._h !== h && (on || x._h != null || x === b)) { x.innerHTML = h; } x._h = h; }); document.querySelector('#rogue .rgbar').innerHTML = selBar(run); return; }
    if (k === 'selx' && rw && rw.sel) { rw.sel = null; save(run); return screen(); }
    if (k === 'selok' && rw && rw.sel) { if (rw.sel.L.length < Math.min(SELM[rw.sel.m].min, rw.sel.n)) return; selDone(run); save(run); return screen(); }
    if (k === 'evgo' && rw && rw.step === 'ev') { const o = VY.EBY[rw.e] && VY.EBY[rw.e].o[+b.dataset.k]; if (!o || !canEv(run, o)) return; event(run, o); save(run); return screen(); }
    if (k === 'flip' && rw && rw.flip && rw.cards && rw.got == null) { rw.got = +b.dataset.k; const r = rw.cards[rw.got]; if (!r) return; addCard(run.deck, r); save(run); return screen(); }
    if (k === 'evok' && rw && rw.ev) { nextStep(run); save(run); return screen(); }
    if (k === 'uqretry' && rw) { rw.fail = false; rw.cards = null; save(run); return screen(); }
    if (k === 'uqrr' && rw && rw.step === 'uq' && (run.rr | 0) > 0) { run.rr--; run.rrn = (run.rrn | 0) + 1; rw.cards = null; save(run); return screen(); }
    if (k === 'uqtake' && rw && rw.step === 'uq' && rw.cards) { const r = rw.cards[+b.dataset.k]; if (!r) return; addCard(run.deck, r); toBoon(run); save(run); return screen(); }
    if (k === 'draft' && rw && !rw.busy) { const r = rw.cards[+b.dataset.k]; if (!r) return;
      const done = rr => { const w = rr.reward; w.cards = w.cards.filter(x => x !== r); w.picks = (w.picks | 0) - 1; if (w.picks <= 0 || !w.cards.length) toBoon(rr); save(rr); screen(); };
      if (!isQ(r)) { addCard(run.deck, r); return done(run); }
      rw.busy = true; save(run); screen();
      return mutate(run, qBase(r)).then(nr => { const rr = load(); if (!rr || !rr.reward) return; rr.uq = run.uq; rr.uqSeq = run.uqSeq; rr.reward.busy = false; addCard(rr.deck, nr || qBase(r)); done(rr); }); }
    if (k === 'draftskip' && rw) { toBoon(run); save(run); return screen(); }
    if (k === 'reroll' && rw && (run.rr | 0) > 0) { run.rr--; run.rrn = (run.rrn | 0) + 1; rw.cards = rw.ev ? eventOffer(run, rw.n, rw.only) : draftOffer(run, rw.fi, rw.mini, rw.won === false); save(run); return screen(); }
    if (k === 'ban' && rw && (run.ban | 0) > 0) { const r = rw.cards[+b.dataset.k]; if (!r) return; const c = P().DB[isQ(r) ? qBase(r) : r]; run.ban--; if (c) (run.banned = run.banned || []).push(c.n); rw.cards = rw.cards.filter(x => x !== r); if (!rw.cards.length) toBoon(run); save(run); return screen(); }
    const upDone = () => { rw.upsLeft = (rw.upsLeft | 0) - 1; if (rw.upsLeft > 0) { rw.ups = upOffer(run); save(run); return screen(); } nextStep(run); save(run); return screen(); };
    if (k === 'up' && rw) { const o = (rw.ups || [])[+b.dataset.k]; if (!o) return; delCard(run.deck, o.ref); addCard(run.deck, o.to); return upDone(); }
    if (k === 'upd' && rw && T(run, 'pickup')) { const r = b.dataset.r, to = sameRare(r); if (!to || !run.deck.cards[r]) return; delCard(run.deck, r); addCard(run.deck, to); return upDone(); }
    if (k === 'uprr' && rw && (run.rr | 0) > 0) { run.rr--; run.rrn = (run.rrn | 0) + 1; rw.ups = upOffer(run); save(run); return screen(); }
    if (k === 'boonskip' || k === 'boonok') { nextStep(run); save(run); return screen(); }
    if (k === 'mutpick' && rw) { rw.picking = !rw.picking; save(run); return screen(); }
    if (k === 'mut' && rw && !rw.busy && !(rw.res && rw.res.length)) return doMutate(run, b.dataset.r);
    if (k === 'mutrr' && rw && rw.from && (run.rr | 0) > 0) { run.rr--; rw.res = null; save(run); return doMutate(run, rw.from); }
    if (k === 'mutkeep' && rw && rw.res) { const r = rw.res[+b.dataset.k]; if (!r || !run.deck.cards[rw.from]) return; delCard(run.deck, rw.from); addCard(run.deck, r); nextStep(run); save(run); return screen(); }
    if (k === 'org') { run.org = true; save(run); return screen(); }
    if (k === 'orgdone') { if (deckCount(run.deck) < minDeck(run)) return; run.org = false; run.orgAuto = false; save(run); return screen(); }
    if (k === 'curv') { CURV = CURV === 'res' ? 'main' : 'res'; return screen(); }
    if (k === 'out') { delCard(run.deck, b.dataset.r); run.bench = run.bench || {}; addCard({ cards: run.bench }, b.dataset.r); save(run); return screen(); }
    if (k === 'in') { delCard({ cards: run.bench }, b.dataset.r); addCard(run.deck, b.dataset.r); save(run); return screen(); }
  });
  // Zoom des cartes : survol (PC) ou appui long (téléphone), comme dans le deckbuilder
  { const Z = document.createElement('div'); Z.id = 'rgZoom'; document.body.appendChild(Z); let tm = null, lp = false;
    const showZ = (el, x) => { if (!el.isConnected) return; Z.innerHTML = el.innerHTML; Z.classList.add('on'); const w = Math.min(340, innerWidth * .8); Z.style.width = w + 'px';
      if (x == null || innerWidth < 700) { Z.style.left = (innerWidth - w) / 2 + 'px'; Z.style.top = Math.max(10, (innerHeight - w * 1.4) / 2) + 'px'; }
      else { Z.style.left = (x > innerWidth / 2 ? Math.max(10, x - w - 30) : Math.min(innerWidth - w - 10, x + 30)) + 'px'; Z.style.top = Math.max(10, (innerHeight - w * 1.4) / 2) + 'px'; } };
    const hideZ = () => { clearTimeout(tm); Z.classList.remove('on'); };
    // Zoom seulement quand la souris est au centre de la carte : entre les cartes ou sur leurs bords, rien ne s'ouvre
    let cur = null;
    document.addEventListener('mousemove', e => { if (matchMedia('(hover: none)').matches) return; const c = e.target.closest && e.target.closest('#rogue .rgc');
      let inC = false; if (c) { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; inC = x > .22 && x < .78 && y > .25 && y < .72; }
      if (inC) { if (cur !== c) { cur = c; clearTimeout(tm); tm = setTimeout(() => showZ(c, e.clientX), 220); } }
      else if (cur) { cur = null; hideZ(); } });
    document.addEventListener('touchstart', e => { const c = e.target.closest && e.target.closest('#rogue .rgc'); lp = false; if (!c) return; clearTimeout(tm); tm = setTimeout(() => { lp = true; showZ(c); }, 420); }, { passive: true });
    document.addEventListener('touchmove', () => clearTimeout(tm), { passive: true });
    document.addEventListener('touchend', () => { clearTimeout(tm); if (lp) setTimeout(hideZ, 0); });
    document.addEventListener('click', e => { if (lp && e.target.closest && e.target.closest('#rogue')) { lp = false; e.stopPropagation(); e.preventDefault(); } }, true);
    document.addEventListener('scroll', hideZ, { passive: true }); }
  // ---- Compte : réunir l'Aventure de cet appareil et celle du compte (appelé par sync.js) ----
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, wr = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const okRun = r => !!(r && FAC.includes(r.f) && r.deck && r.deck.cards && Array.isArray(r.log)), begun = r => !r.over && (r.log.length > 0 || !!r.reward);
  const label = r => FN[r.f] + ', ' + L('étape ', 'step ') + Math.min(FIGHTS, r.i + 1);
  // Empreinte de ce qui a été envoyé en dernier : rien n'a bougé, rien ne repart
  const SIG = 'alt-bi-adv-sig', sig = o => { const s = JSON.stringify(o); let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return s.length + ':' + h; };
  const sent = (k, o) => { const S = rd(SIG, {}) || {}, n = sig(o), old = S[k]; S[k] = n; wr(SIG, S); return old !== n; };
  // La même aventure sur deux appareils : la plus avancée. Deux différentes : celle qui est en cours ; si les deux le sont, c'est au joueur de choisir (undefined : il n'a pas choisi)
  async function better(a, b, day) {
    if (!a || !b) return a || b || null; if (a.seed === b.seed) return (a.log.length - b.log.length || (a.n | 0) - (b.n | 0)) >= 0 ? a : b;
    if (day) return String(a.day || '') >= String(b.day || '') ? a : b;
    if (begun(a) !== begun(b)) return begun(a) ? a : b; if (!begun(a)) return (+a.t0 || 0) >= (+b.t0 || 0) ? a : b;
    const v = await AltAsk.two('Tu as deux aventures en cours. Laquelle garder ?', 'You have two adventures in progress. Which one do you want to keep?', ['Ici : ' + label(a), 'Here: ' + label(a)], ['Sur ton compte : ' + label(b), 'On your account: ' + label(b)]); return v === 0 ? a : v === 1 ? b : undefined;
  }
  // L'aventure affichée vient d'être remplacée par celle, plus avancée, d'un autre appareil
  function refreshRun(sl) { if (sl !== SLOT) return; if (P().inRun) { P().leave(); P().flash(L('Aventure reprise là où tu en étais sur ton autre appareil.', 'Adventure picked up where you left it on your other device.'), 1); } else if (!$('rogue').classList.contains('hidden')) screen(); }
  const sync = {
    // Pièces, talents, aventure ordinaire (r), aventure du jour (d), aventures rangées (g). doc : ce que le compte a de nouveau, ou null
    async __adv(doc) {
      const all = () => ({ v: 1, m: loadMeta(), r: rd(KEY, null), d: rd(KEY + DAY, null), g: rd(GONE, []) });
      if (!doc) { const o = all(); return { up: sent('a', o), any: !!(o.m.earned || o.r || o.d), doc: o }; }
      let moved = false; const m = loadMeta(), M = doc.m && typeof doc.m === 'object' ? doc.m : {}, e0 = m.earned; coinsOf(M);
      for (const k in M.dev) m.dev[k] = Math.max(m.dev[k] | 0, M.dev[k] | 0); m.earned = Object.values(m.dev).reduce((x, y) => x + y, 0); if (m.earned !== e0) moved = true;
      if ((+M.at || 0) > (+m.at || 0)) { m.alloc = M.alloc && typeof M.alloc === 'object' ? M.alloc : {}; m.useTal = M.useTal !== false; m.at = M.at; moved = true; } saveMeta(m);
      const g = [...new Set((Array.isArray(doc.g) ? doc.g : []).concat(rd(GONE, [])))].slice(-30);
      for (const [sl, k] of [['', 'r'], [DAY, 'd']]) {
        const has = r => okRun(r) && !g.includes(r.seed + sl) ? r : null, here = rd(KEY + sl, null), a = has(here), b = has(doc[k]), w = await better(a, b, sl); if (w === undefined) return { hold: true };
        const cur = rd(KEY + sl, null); if (a && cur && (cur.n | 0) !== (a.n | 0) && w === b && (!b || b.seed === a.seed)) continue;   // elle a avancé ici pendant ce temps
        if (a && b && a.seed !== b.seed) g.push((w === a ? b : a).seed + sl);
        if (w !== a || (here && !a)) { wr(KEY + sl, w); moved = true; refreshRun(sl); }
      }
      wr(GONE, g.slice(-30)); if (moved && P().relist) P().relist(); const o = all(); sent('a', o);
      return { up: JSON.stringify([o.m.dev, o.m.alloc, o.m.useTal, o.r, o.d, o.g]) !== JSON.stringify([M.dev, M.alloc, M.useTal, doc.r || null, doc.d || null, doc.g]), any: true, doc: o };
    },
    // Le combat en cours, s'il va bien avec l'aventure gardée : le plus avancé des deux
    async __fight(doc) {
      const o = {}, far = x => (x.S.log || []).length; let moved = false;
      for (const sl of ['', DAY]) {
        const K = 'alt-bi-game-adv' + sl, n = sl || 'n', fit = x => x && x.S && x.S.players && x.adv && canResume(x.adv, sl) ? x : null, a = fit(rd(K, null)), b = fit(doc && doc[n]), w = a && b ? (far(a) >= far(b) ? a : b) : a || b;
        if (w && w !== a) { wr(K, w); moved = true; if (P().inRun) refreshRun(sl); } o[n] = w || null;
      }
      if (moved && P().relist) P().relist(); const was = x => [(x && x.n || {}).t || 0, (x && x[DAY] || {}).t || 0].join(), new1 = sent('f', was(o)); return { up: doc ? was(o) !== was(doc) : new1, any: !!(o.n || o[DAY]), doc: o };
    }
  };

  window.AltRogue = { sync, page: (html, opt) => show(html, '', opt), close: home, screen, canResume, resumeFight, _enemyDeck: enemyDeck, _foeOf: foeOf, _after: after, _draftOffer: draftOffer, _upOffer: upOffer, _makeMap: makeMap, _routes: routes, _nodeAt: nodeAt, _myDeck: myDeck, _myEdge: myEdge, _uqOffer: uqOffer, _enter: enter, _event: event, _fixRun: fixRun, _tiers: { TIER, ELITE, BOSS, FOES }, _meta: { load: loadMeta, save: saveMeta, spentOf, heatOf } };
})();
