// Uniques : récupérées à la demande dans la base communautaire Altered-Community/databases (GitHub)
(function (root) {
  'use strict';
  const RAW = 'https://raw.githubusercontent.com/Altered-Community/databases/main/';
  const FAC = ['AX', 'BR', 'LY', 'MU', 'OR', 'YZ'];
  // Nombre de cartes par faction dans le set de base (pour lire « BTG-069-U-5171 »)
  const CORE_COUNTS = { AX: 31, BR: 31, LY: 30, MU: 30, OR: 32, YZ: 31 };
  const clean = t => String(t || '').replace(/\[\]/g, '').replace(/ /g, ' ').trim();

  // Base d'une famille de cartes : ALT_CORE_B_LY_07_C → ALT_CORE_B_LY_07
  const familyOf = r => String(r).replace(/_(C|R1|R2|U_\d+)$/, '');
  const imageRef = r => familyOf(r) + '_R1';   // illustration de la rare (plus travaillée)

  // « BTG-069-U-5171 » → ALT_CORE_B_LY_07_U_5171 (set de base uniquement)
  function parseCode(code) {
    const m = String(code).toUpperCase().replace(/\s/g, '').match(/^(?:BTG-?)?(\d{1,3})-?U-?(\d{1,6})$/);
    if (!m) return null;
    let n = +m[1], f = null;
    for (const k of FAC) { if (n <= CORE_COUNTS[k]) { f = k; break; } n -= CORE_COUNTS[k]; }
    if (!f || n < 1) return null;
    return 'ALT_CORE_B_' + f + '_' + String(n).padStart(2, '0') + '_U_' + (+m[2]);
  }

  function toCard(j) {
    const fr = (j.translations && j.translations['fr-fr']) || j;
    const el = j.elements || {}, efr = fr.elements || el;
    return {
      r: j.reference, u: true, base: imageRef(j.reference),
      n: fr.name || j.name, en: j.name,
      f: j.mainFaction && j.mainFaction.reference, h: j.mainFaction && j.mainFaction.reference,
      s: j.cardSet && j.cardSet.reference, y: 'U', v: 'U',
      t: j.cardType && j.cardType.reference,
      st: (fr.cardSubTypes || []).map(x => x.name), ste: (j.cardSubTypes || []).map(x => x.name),
      c: String(el.MAIN_COST ?? ''), rc: String(el.RECALL_COST ?? ''),
      p: [String(el.FOREST_POWER ?? '0'), String(el.MOUNTAIN_POWER ?? '0'), String(el.OCEAN_POWER ?? '0')],
      x: clean(efr.MAIN_EFFECT), e: clean(efr.ECHO_EFFECT), xe: clean(el.MAIN_EFFECT), ee: clean(el.ECHO_EFFECT)
    };
  }

  const cache = {};
  async function fetchRef(ref) {
    if (cache[ref]) return cache[ref];
    const p = ref.split('_'); // ALT SET B FA NN U n
    const sets = p[1] === 'CORE' ? ['CORE', 'COREKS'] : [p[1]];
    for (const set of sets) {
      const r2 = ref.replace('_' + p[1] + '_', '_' + set + '_');
      const url = RAW + set + '/' + p[3] + '/' + p[4] + '/' + r2 + '.json';
      try { const res = await fetch(url); if (res.ok) { const c = toCard(await res.json()); cache[ref] = c; return c; } } catch (e) { }
    }
    return null;
  }

  // Banque du site : de vraies uniques rangées par set et faction (uq/SET_FACTION.json), pour ne pas dépendre de GitHub
  // base : la carte de la même famille (noms, sous-types) ; f : faction voulue
  const banks = {};
  async function bank(base, f) {
    const m = base && familyOf(base.r).match(/^ALT_([A-Z]+)_B_([A-Z]{2})_(\d+)$/); if (!m) return [];
    const k = m[1] + '_' + m[2]; if (!banks[k]) banks[k] = fetch('uq/' + k + '.json?v=1').then(r => r.ok ? r.json() : null).catch(() => null).then(j => { if (!j) delete banks[k]; return j; });
    const j = await banks[k], G = j && j.f[m[3]]; if (!G) return []; const S = (j.st || {})[m[3]], out = [];
    const txt = (L, i) => (L || []).map(x => j.p[x][i]).join('  ');
    for (const q in G) if (!f || q === f) for (const u of G[q]) out.push({ r: familyOf(base.r) + '_U_' + u[0], u: true, base: imageRef(base.r), n: base.n, en: base.en, f: q, h: q, s: m[1], y: 'U', v: 'U', t: 'CHARACTER', st: S ? S[0] : base.st || [], ste: S ? S[1] : base.ste || [], c: String(u[1]), rc: String(u[2]), p: [u[3], u[4], u[5]].map(String), x: txt(u[6], 1), xe: txt(u[6], 0), e: txt(u[7], 1), ee: txt(u[7], 0) });
    return out;
  }

  // Toutes les vraies uniques d'une faction, prêtes à afficher (MAP : les cartes du site, pour les noms)
  async function all(q, MAP) {
    const out = []; await Promise.all(['CORE', 'ALIZE', 'BISE', 'CYCLONE', 'DUSTER', 'EOLE'].flatMap(s => FAC.map(async h => { const b0 = Object.values(MAP).find(c => c.r.startsWith('ALT_' + s + '_B_' + h + '_') && c.t === 'CHARACTER'); if (!b0) return; await bank(b0, q); const j = await banks[s + '_' + h]; if (!j) return;
      for (const n in j.f) if (j.f[n][q]) { const b = MAP['ALT_' + s + '_B_' + h + '_' + n + '_R1'] || MAP['ALT_' + s + '_B_' + h + '_' + n + '_C']; if (b) out.push(...await bank(b, q)); } })));
    return out;
  }

  // Valide une carte unique reçue (deck d'un adversaire, compte…)
  function sanitize(c) {
    if (!c || typeof c !== 'object' || !/^ALT_[A-Z0-9]+_B_[A-Z]{2}_\d+_U_\d+$/.test(c.r || '')) return null;
    const s = v => String(v ?? '').slice(0, 600);
    return { r: c.r, u: true, base: imageRef(c.r), n: s(c.n).slice(0, 80), en: s(c.en).slice(0, 80), f: FAC.includes(c.f) ? c.f : null, h: FAC.includes(c.f) ? c.f : null, s: s(c.s).slice(0, 12), y: 'U', v: 'U', t: ['CHARACTER', 'SPELL', 'PERMANENT', 'LANDMARK_PERMANENT', 'EXPEDITION_PERMANENT'].includes(c.t) ? c.t : 'CHARACTER', st: (c.st || []).slice(0, 4).map(s), ste: (c.ste || []).slice(0, 4).map(s), c: s(c.c).slice(0, 3), rc: s(c.rc).slice(0, 3), p: (c.p || []).slice(0, 3).map(v => s(v).slice(0, 2)), x: s(c.x), e: s(c.e), xe: s(c.xe), ee: s(c.ee) };
  }

  // ---- Dessin d'une unique, posé sur l'illustration : coûts, stats, et le texte en entier (sa taille s'ajuste) ----
  // Symboles des cartes, redessinés d'après les vraies : ils prennent la couleur du texte
  const SVG = { J: "<path d='M2.9 9h8.2L8.9 3.9 22.3 12 8.9 20.1 11.1 15H2.9C2 15 1.4 14.3 1.4 13.4v-2.8C1.4 9.7 2 9 2.9 9z'/>",
    H: "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-width='2.75'><path d='M8.6 13 7.1 5.6M11.7 12 11.4 3M14.9 12l1-7.6M18 13.2l2-5.6M8.6 17 3 12.6'/></g><path d='M7.3 12.2 19.3 12.6c0 5.3-2.2 9.3-6.5 9.3-3.7 0-6.5-2.3-8.3-6.2z'/>",
    R: "<g fill='none' stroke='currentColor'><rect x='8' y='5' width='8' height='13.8' rx='.8' transform='rotate(28 12 12)' stroke-width='1.9'/><path d='M2.3 6.6 5.8 8.7M21.7 17.4l-3.5-2.1' stroke-width='2.7'/><path d='M7.4 2.3 8.5 5M1.7 12h3M16.6 21.7 15.5 19M22.3 12h-3' stroke-width='1.7'/></g>",
    T: "<path d='M3.3 1.7h7.6c.7 0 1.2.5 1.2 1.2v11.6c0 .7-.5 1.2-1.2 1.2H3.3c-.7 0-1.2-.5-1.2-1.2V2.9c0-.7.5-1.2 1.2-1.2z'/><g fill='none' stroke='currentColor' stroke-width='2'><path d='M14.2 12.4h6c.6 0 1 .4 1 1v7c0 .6-.4 1-1 1H7.3c-.6 0-1-.4-1-1v-3.2'/><path d='M14 4.2c2.9 0 4.3 1.3 4.3 3.5'/></g><path d='M15 6.7h6.6L18.3 11z'/>",
    D: "<path fill-rule='evenodd' d='M6 1.6h12c1 0 1.7.7 1.7 1.7v17.4c0 1-.7 1.7-1.7 1.7H6c-1 0-1.7-.7-1.7-1.7V3.3c0-1 .7-1.7 1.7-1.7zM14.58 7.51 16.49 9.42 13.91 12.00 16.49 14.58 14.58 16.49 12.00 13.91 9.42 16.49 7.51 14.58 10.09 12.00 7.51 9.42 9.42 7.51 12.00 10.09z'/>",
    I: "<path fill='none' stroke='currentColor' stroke-width='2.9' d='M6.6 7.8c2.6 0 3.9 1.9 5.4 4.2s2.8 4.2 5.4 4.2a4.2 4.2 0 0 0 0-8.4c-2.6 0-3.9 1.9-5.4 4.2s-2.8 4.2-5.4 4.2a4.2 4.2 0 0 1 0-8.4z'/>" };
  const sym = k => SVG[k] ? '<svg class="asy" viewBox="0 0 24 24" aria-hidden="true">' + SVG[k] + '</svg>' : '';
  const E = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const rich = s => E(s).replace(/\[\[([^\]]+)\]\]/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, '<b>$1</b>').replace(/\s*• /g, '<br>• ').replace(/\b(\d-\d)\b/g, '<span style="white-space:nowrap">$1</span>')
    .replace(/\{([A-Za-z0-9])\}/g, (m, k) => { const K = k.toUpperCase(); return /[VMO]/.test(K) ? '<i class="uqy uq' + K + '"></i>' : SVG[K] ? '<i class="uqy uqi">' + sym(K) + '</i>' : '<i class="uqy' + (/[0-9X]/.test(K) ? ' uqn' : '') + '">' + K + '</i>'; });   // les symboles en dernier : leur dessin contient des chiffres
  const paras = s => String(s || '').replace(/#/g, '').split(/\s{2,}(?!•)/).map(x => x.trim()).filter(Boolean);
  // Taille du texte (en % de la largeur de la carte) : la plus grande qui laisse tout tenir dans le cadre, lignes comptées mot par mot
  let CV = null, WW = {}; const memo = new Map();
  // Tant que la police n'est pas arrivée, les mesures sont fausses : on les refait ensuite
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) document.fonts.ready.then(() => { WW = {}; memo.clear(); });
  const fontOk = () => { try { return document.fonts.check('100px Inter'); } catch (e) { return true; } };
  function wide(w) { // largeur d'un mot, en em
    if (WW[w] != null) return WW[w]; let ic = 0; const t = w.replace(/\{[^}]\}/g, () => { ic++; return ''; }).replace(/[[\]]/g, '');
    if (CV === null) try { CV = document.createElement('canvas').getContext('2d'); CV.font = '100px Inter, system-ui, sans-serif'; } catch (e) { CV = 0; }
    return WW[w] = ic * 1.36 + (CV ? CV.measureText(t).width / 100 : t.length * .54) * (/[[\]]/.test(w) ? 1.07 : 1.005);
  }
  function lines(L, f) { const W = 82.2 / f; let n = 0; for (const t of L) for (const q of t.split(/\s*(?=• )/)) { let x = 0; n++; for (const w of q.split(/[ \n]+/)) { const k = wide(w); if (x && x + .28 + k > W) { n++; x = k; } else x += (x ? .28 : 0) + k; } } return n; }
  // Un texte long agrandit d'abord son cadre vers le haut avant de rapetisser
  function fit(A, S) {
    let best = null; for (const H of [42.6, 46.6, 50.6, 54.6]) {
      let f = 4.3; while (f > 2.3 && 3.4 + lines(A, f) * f * 1.27 + Math.max(0, A.length - 1) * 1.1 + (S.length ? 2.8 + lines(S, f * .92) * f * .92 * 1.27 : 0) > H) f -= .1;
      if (!best || f > best.f + .15) best = { f, H }; if (f >= 3.3) break;
    }
    return best;
  }
  function overlay(c, lang) {
    if (!c || !c.u) return ''; const k = JSON.stringify([c.r, lang, c.c, c.rc, c.p, c.x, c.e, c.xe, c.ee, c.add]); let v = memo.get(k); if (v == null) { v = draw(c, lang); if (!fontOk()) WW = {}; else { if (memo.size > 400) memo.clear(); memo.set(k, v); } } return v;
  }
  function draw(c, lang) {
    const en = lang === 'en', n = v => E(String(v ?? '').replace(/#/g, '')), p = c.p || [], m = String(c.r || '').match(/^(ALT_([A-Z0-9]+)_[AB]_[A-Z]{2}_\d+)/);
    let art = ''; if (m) { const ks = m[2] === 'COREKS'; art = '<img class="uqa" alt="" loading="lazy" referrerpolicy="no-referrer" src="https://cdn.alteredcore.org/illustrations/' + (ks ? 'CORE' : m[2]) + '/' + (ks ? m[1].replace('_COREKS_', '_CORE_') : m[1]) + '_U_FRAMELESS_T1.webp" onerror="this.remove()">'; }
    const adds = Array.isArray(c.add) ? c.add : [], plus = adds.map(a => en ? a.xe : a.x).filter(Boolean); let tx = String((en ? c.xe : c.x) || ''); for (const t of plus) tx = tx.replace(t, '');
    const A = paras(tx), S = paras(en ? c.ee : c.e), G = plus.map(t => '✦ ' + t), f = fit(A.concat(G), S), old = adds.filter(a => !(a.x || a.xe)).map(a => '✦ ' + n(en ? a.en : a.fr));
    const panel = A.length || S.length || G.length ? '<span class="uqt" style="font-size:' + f.f.toFixed(1) + 'cqw;top:' + (62.4 - (f.H - 42.6) / 1.394).toFixed(1) + '%"><span class="uqm">' + A.map(t => '<span class="uqp">' + rich(t) + '</span>').join('') + G.map(t => '<span class="uqp uqg">' + rich(t) + '</span>').join('') + '</span>' + (S.length ? '<span class="uqs">' + S.map(t => '<span class="uqp">' + rich(t) + '</span>').join('') + '</span>' : '') + '</span>' : '';
    return '<span class="uqo">' + art + '<span class="ub"></span><span class="ue"></span><span class="uc uc1">' + n(c.c) + '</span><span class="uc uc2">' + n(c.rc) + '</span>' + [0, 1, 2].map(i => '<span class="us s' + i + '">' + n(p[i]) + '</span>').join('') + (panel || (old.length ? '<span class="uadd">' + old.join('<br>') + '</span>' : '')) + '<span class="uf"></span></span>';
  }
  if (typeof document !== 'undefined') document.head.insertAdjacentHTML('beforeend', '<style>.uqo .uqt{line-height:1.27}.uqo .uqm{padding:1.7cqw 2.9cqw}.uqo .uqs{padding:1.4cqw 2.9cqw;font-size:.92em}.uqo .uqp{display:block}.uqo .uqp+.uqp{margin-top:1.1cqw}.uqo .uqg{margin-top:0}.uqo .uqy{min-width:1.25em;text-align:center;box-sizing:border-box}.asy{width:1.12em;height:1.12em;vertical-align:-.2em;fill:currentColor;display:inline-block}.uqo .uqi{background:none;color:inherit;padding:0;font-size:1em}.uqo .uqn{border-radius:50%;padding:0;background:#1d1812}.uqo .uqV,.uqo .uqM,.uqo .uqO{width:1.3em;height:1.3em;padding:0;border-radius:50%;vertical-align:-.28em;background:#76b62c center/74% no-repeat}.uqo .uqM{background-color:#c08032}.uqo .uqO{background-color:#3a76c6}.uqo .uqV{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22%23fff%22%20d%3D%22M19%204C11%204%206%208.5%206%2014.5c0%201.2.3%202.3.7%203.2L4.5%2020l1.3%201.3%202.1-2.1c.9.5%202%20.8%203.3.8C17%2020%2020%2014%2019%204zm-8%2014c-.7%200-1.3-.1-1.9-.4l5.6-5.6-1.3-1.3-5.6%205.6c-.2-.5-.3-1.1-.3-1.8%200-4.4%203.5-8.1%2010.4-8.6C17.6%2012.6%2015%2018%2011%2018z%22/%3E%3C/svg%3E")}.uqo .uqM{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22%23fff%22%20d%3D%22M9.5%205%203%2019h18l-5.5-8.5-2.6%203.9zm0%204%201.9%204-1.3%202H6z%22/%3E%3C/svg%3E")}.uqo .uqO{background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20fill%3D%22%23fff%22%20d%3D%22M12%203s-6%206.7-6%2010.8a6%206%200%200%200%2012%200C18%209.7%2012%203%2012%203z%22/%3E%3C/svg%3E")}</style>');

  root.AltUniques = { parseCode, fetchRef, familyOf, imageRef, sanitize, bank, all, overlay, sym };
})(typeof window !== 'undefined' ? window : globalThis);
