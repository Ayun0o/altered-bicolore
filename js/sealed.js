/* Scellé à deux : chacun ouvre six boosters et construit son deck avec (règles officielles du scellé : 30 cartes au moins, héros compris,
   trois factions au plus, autant d'exemplaires qu'on en a). Un booster : 1 héros, 8 communes, 3 rares, et une fois sur huit une vraie unique à la place d'une rare. */
(function (root) {
  'use strict';
  const SETS = ['CORE', 'ALIZE', 'BISE', 'CYCLONE', 'DUSTER', 'EOLE', 'FUGUE'], BOOST = 6, MIN = 29, MAXF = 3;
  const FAC = ['AX', 'BR', 'LY', 'MU', 'OR', 'YZ'], FN = { AX: 'Axiom', BR: 'Bravos', LY: 'Lyra', MU: 'Muna', OR: 'Ordis', YZ: 'Yzmir' }, FC = { AX: '#a0622d', BR: '#c4302b', LY: '#c84f86', MU: '#4a8a3a', OR: '#2f6fb5', YZ: '#6b55c9' };
  const P = () => root.AltPlay, DB = () => P().DB, EN = () => P().LANG === 'en', L = (f, e) => EN() ? e : f, NM = c => (EN() ? c.en : c.n) || c.n;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = v => parseInt(String(v ?? '').replace(/#/g, ''), 10) || 0, pick = a => a[Math.floor(Math.random() * a.length)];
  const some = (a, n) => { const b = a.slice(), o = []; while (o.length < n && b.length) o.push(b.splice(Math.floor(Math.random() * b.length), 1)[0]); return o; };
  const hasUq = c => c.t === 'CHARACTER' && /^ALT_(CORE|ALIZE|BISE|CYCLONE|DUSTER|EOLE)_B_/.test(c.r), fam = r => r.replace(/_(C|R\d|U_\d+)$/, '');
  // Les six boosters viennent des mêmes extensions pour les deux joueurs : tirées au hasard, ou toutes la même
  const sets = one => SETS.includes(one) ? Array(BOOST).fill(one) : some(SETS, BOOST).sort((a, b) => SETS.indexOf(a) - SETS.indexOf(b));
  async function open(list) {
    const all = Object.values(DB()).filter(c => !c.u && !c.pw && c.v !== 'E'), H = all.filter(c => c.t === 'HERO'), pool = [], uq = {}, heroes = [];
    for (const s of list) {
      const S = all.filter(c => c.s === s && c.t !== 'HERO' && !/TOKEN|FOILER/.test(c.t)), Hs = H.filter(c => c.s === s), hs = (Hs.length ? Hs : H).filter(h => !heroes.includes(h.r)); heroes.push(pick(hs.length ? hs : H).r);
      pool.push(...some(S.filter(c => c.y === 'C'), 8).map(c => c.r)); const R = some(S.filter(c => c.y === 'R'), 3);
      if (Math.random() < 1 / 8 && root.AltUniques) { const k = R.findIndex(hasUq); if (k >= 0) { const U = await AltUniques.bank(DB()[fam(R[k].r) + '_R1'] || R[k], R[k].f), u = U.length ? AltUniques.sanitize(pick(U)) : null; if (u) { u.alt = ['U']; uq[u.r] = u; DB()[u.r] = u; R[k] = u; } } }
      pool.push(...R.map(c => c.r));
    }
    return { pool, uq, heroes };
  }

  // ---- Construction ----
  let ST = null, VIEW = 'pool', FF = '', WAIT = '';   // ST : { code, heroes, pool, uq, hero, deck, done }
  const cnt = a => { const o = {}; for (const r of a) o[r] = (o[r] || 0) + 1; return o; };
  const facs = () => [...new Set(ST.deck.map(r => DB()[r].f).concat(ST.hero ? [DB()[ST.hero].f] : []))], left = r => ST.pool.filter(x => x === r).length - ST.deck.filter(x => x === r).length;
  // On joue 30 cartes, ou tout ce que ses trois factions donnent si elles en donnent moins
  const need = () => { const f = facs(); return f.length < MAXF ? MIN : Math.min(MIN, ST.pool.filter(r => f.includes(DB()[r].f)).length); };
  const worth = c => (c.t === 'CHARACTER' ? (c.p || []).reduce((a, v) => a + num(v), 0) / (num(c.c) + .8) + .35 * (c.p || []).reduce((a, v) => a + num(v), 0) / (num(c.rc) + .8) : 2.1) + (c.y === 'R' ? .7 : 0) + (c.u ? 1 : 0) + (/[Dd]raw a card/.test(c.xe || '') ? .5 : 0);
  // « Compléter pour moi » : garde ce qui est déjà choisi, puis les meilleures cartes du trio de factions le plus fort, avec une courbe jouable
  function fill() {
    const heroes = ST.hero ? [ST.hero] : ST.heroes, had = [...new Set(ST.deck.map(r => DB()[r].f))]; let best = null;
    for (const h of heroes) { const f0 = [...new Set([DB()[h].f].concat(had))]; if (f0.length > MAXF) continue; const rest = FAC.filter(f => !f0.includes(f)), trios = f0.length === 3 ? [[]] : f0.length === 2 ? rest.map(a => [a]) : rest.flatMap((a, i) => rest.slice(i + 1).map(b => [a, b]));
      for (const t of trios) { const F = f0.concat(t), D = ST.deck.slice(), have = cnt(D), band = [0, 0, 0], b = c => num(c) <= 2 ? 0 : num(c) <= 4 ? 1 : 2, cap = [13, 14, 6]; D.forEach(r => band[b(DB()[r].c)]++); let v = 0; const C = ST.pool.filter(r => F.includes(DB()[r].f)).sort((x, y) => worth(DB()[y]) - worth(DB()[x])), seen = {};
        for (const strict of [1, 0]) for (const r of C) { if (D.length >= MIN) break; const n = cnt(D)[r] || 0; if (n >= C.filter(x => x === r).length) continue; seen[r] = (seen[r] || 0) + 1; const k = b(DB()[r].c); if (strict && band[k] >= cap[k]) continue; D.push(r); band[k]++; v += worth(DB()[r]); }
        if (D.length < MIN) v -= 20; if (!best || v > best.v) best = { v, h, D }; } }
    if (best) { ST.hero = best.h; ST.deck = best.D; }
  }
  let KEY = 'alt-bi-sealed';   // l'hôte et l'invité ont chacun leur réserve, même dans deux onglets du même navigateur
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({ t: Date.now() }, ST))); } catch (e) { } };
  const load = code => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.code === code && Date.now() - s.t < 6 * 36e5 && s.pool && s.heroes ? s : null; } catch (e) { return null; } };
  const img = r => '<span class="rgc">' + P().cardImg(r) + '</span>';
  function tiles(L0, inDeck) {
    const refs = Object.entries(cnt(L0)).sort((a, b) => num(DB()[a[0]].c) - num(DB()[b[0]].c) || NM(DB()[a[0]]).localeCompare(NM(DB()[b[0]])));
    return refs.map(([r, n]) => '<div class="rgitem" data-sl="' + (inDeck ? 'out' : 'in') + '" data-r="' + esc(r) + '">' + img(r) + (n > 1 ? '<span class="rgq">×' + n + '</span>' : '') + '<span class="slb">' + (inDeck ? '−' : '+') + '</span></div>').join('');
  }
  function draw(keep) {
    if (!ST) return; const D = DB(), F = facs(), n = ST.deck.length, m = need(), ok = n >= m && !!ST.hero && F.length <= MAXF, rest = ST.pool.slice(); for (const r of ST.deck) rest.splice(rest.indexOf(r), 1);
    const by = L0 => FAC.map(f => [f, L0.filter(r => D[r].f === f)]).filter(([f, a]) => a.length && (!FF || FF === f)), cur = VIEW === 'pool' ? rest : ST.deck;
    AltRogue.page('<div class="rgbox slh"><div class="slhr">' + ST.heroes.map(h => '<button data-sl="hero" data-r="' + h + '" aria-label="' + esc(NM(D[h])) + '" aria-pressed="' + (ST.hero === h) + '" style="--fc:' + FC[D[h].f] + '"><span class="rgc"><img alt="" src="img/' + P().LANG + '/' + h + '.webp"></span></button>').join('') + '</div>' +
      '<p class="slt">' + (ST.hero ? '<b>' + esc(NM(D[ST.hero])) + '</b> · ' : '<b>' + L('Choisis ton héros', 'Choose your hero') + '</b> · ') + L(m + ' cartes au moins, trois factions au plus.', 'at least ' + m + ' cards, three factions at most.') + '</p></div>' +
      '<div class="rgbox"><div class="slbar"><span class="rgseg"><button data-sl="view" data-k="pool" aria-pressed="' + (VIEW === 'pool') + '">' + L('Mes cartes', 'My cards') + ' ' + rest.length + '</button><button data-sl="view" data-k="deck" aria-pressed="' + (VIEW === 'deck') + '">' + L('Mon deck', 'My deck') + ' ' + n + '</button></span><span class="slf">' + FAC.map(f => { const k = cur.filter(r => D[r].f === f).length; return '<button data-sl="fac" data-k="' + f + '" aria-pressed="' + (FF === f) + '" class="' + (F.includes(f) ? 'in' : '') + '" style="--fc:' + FC[f] + '" title="' + FN[f] + '">' + k + '</button>'; }).join('') + '</span></div>' +
      (by(cur).map(([f, a]) => '<h3 class="rgog" style="--fc:' + FC[f] + '"><i class="sld"></i>' + FN[f] + ' <span>' + a.length + '</span></h3><div class="rgogrid slg">' + tiles(a, VIEW === 'deck') + '</div>').join('') || '<p class="note">' + (VIEW === 'deck' ? L('Touche les cartes de tes boosters pour les ajouter, ou laisse-moi compléter.', 'Tap cards from your boosters to add them, or let me complete it.') : '—') + '</p>') + '</div>' +
      '<div class="rgbar">' + (ST.done ? '<span class="slw">' + WAIT + '</span><span class="rgbarr"><button data-sl="edit">' + L('Modifier', 'Edit') + '</button></span>' : '<button data-sl="fill">🪄 ' + L('Compléter', 'Complete') + '</button><span class="rgbarr"><button class="pri" data-sl="ok"' + (ok ? '' : ' disabled') + '>' + L('Prêt', 'Ready') + ' · ' + n + '/' + m + '</button></span>') + '</div>',
      { title: '🎁 ' + L('Scellé', 'Sealed'), quit: L('Quitter', 'Leave'), key: keep === false ? '' : 'sealed', f: ST.hero ? D[ST.hero].f : '', hero: ST.hero || '' });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sl]'); if (!b) return; if (b.dataset.sl === 'quit') return P().leave(); if (!ST) return; const k = b.dataset.sl, r = b.dataset.r; if (ST.done && !['edit', 'view', 'fac'].includes(k)) return;
    if (k === 'hero') { ST.hero = ST.hero === r ? '' : r; }
    else if (k === 'in') { const f = facs(); if (left(r) <= 0) return; if (!f.includes(DB()[r].f) && f.length >= MAXF) return P().flash(L('Trois factions au plus : ' + f.map(x => FN[x]).join(', ') + '.', 'Three factions at most: ' + f.map(x => FN[x]).join(', ') + '.')); ST.deck.push(r); }
    else if (k === 'out') { const i = ST.deck.indexOf(r); if (i >= 0) ST.deck.splice(i, 1); }
    else if (k === 'view') VIEW = b.dataset.k; else if (k === 'fac') FF = FF === b.dataset.k ? '' : b.dataset.k;
    else if (k === 'fill') { fill(); VIEW = 'deck'; FF = ''; }
    else if (k === 'edit') { ST.done = false; CB.ready(null); }
    else if (k === 'ok') { if (facs().length > MAXF) return; ST.done = true; save(); draw(); return CB.ready(given()); }
    save(); draw(k !== 'view' && k !== 'fac' && k !== 'fill' ? undefined : k === 'fill' ? false : undefined);
  });
  let CB = { ready() { } };
  // code : la partie ; list : les extensions des boosters ; on.ready(deck | null) : prêt, ou de nouveau en train de construire
  async function start(code, list, on) {
    CB = on; KEY = 'alt-bi-sealed' + (on.guest ? '-g' : ''); WAIT = ''; VIEW = 'pool'; FF = ''; const old = load(code); if (old) { ST = old; for (const c of Object.values(ST.uq || {})) DB()[c.r] = c; ST.done = false; }
    else { AltRogue.page('<div class="rgbox" style="text-align:center"><p style="font-size:44px;margin:18px 0 6px">🎁</p><p>⏳ ' + L('Ouverture de tes six boosters…', 'Opening your six boosters…') + '</p></div>', { title: '🎁 ' + L('Scellé', 'Sealed'), quit: L('Quitter', 'Leave') }); ST = Object.assign({ code, hero: '', deck: [], done: false }, await open(list)); }
    save(); draw(false);
  }
  const given = () => { const cards = cnt(ST.deck), uq = {}; for (const x in cards) if (ST.uq[x]) uq[x] = ST.uq[x]; return { hero: ST.hero, cards, uq, name: L('Scellé', 'Sealed') }; };
  const wait = t => { WAIT = t; if (ST && ST.done) draw(); }, close = () => { ST = null; };
  root.AltSealed = { SETS, sets, start, wait, close, get on() { return !!ST; }, get deck() { return ST && ST.done ? given() : null; }, _open: open, _fill: s => { ST = s; fill(); return ST; } };
})(window);
