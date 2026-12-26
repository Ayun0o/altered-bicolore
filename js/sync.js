/* Le compte suit le joueur : ses decks, ses uniques ajoutées et son Aventure passent d'un appareil à l'autre.
   Tout est rangé dans la table « decks » de la base (une ligne par deck, et quelques lignes réservées dont le nom commence par « __ »).
   Chaque appareil retient ce qu'il a vu en dernier : il sait donc si une chose a changé ici, là-bas, ou des deux côtés (la plus récente gagne),
   et si un deck absent est nouveau ou supprimé. Sans compte ou sans réseau, rien ne change : tout reste dans le navigateur. */
(function (root) {
  'use strict';
  const SK = 'alt-bi-sync', DK = 'alt-bi-decks', UK = 'alt-bi-uniques';
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const raw = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  // Ce qu'on surveille, et le temps qu'on laisse passer avant d'envoyer (un combat bouge à chaque carte)
  const WATCH = { [DK]: 2500, [UK]: 2500, 'alt-bi-rogue': 2500, 'alt-bi-rogue-jour': 2500, 'alt-bi-rogue-meta': 2500, 'alt-bi-rogue-gone': 2500, 'alt-bi-game-adv': 12000, 'alt-bi-game-adv-jour': 12000 };
  let c = null, uid = null, busy = null, again = false, seen = {}, due = 0, tick = null, state = 'off', when = 0;
  const subs = [], tell = (k, x) => subs.forEach(f => { try { f(k, x); } catch (e) { } });
  const status = s => { state = s; if (s === 'ok') when = Date.now(); tell('status', s); };
  const table = () => c.from('decks');
  const must = r => { if (r.error) throw r.error; return r.data; };

  async function put(st, id, data) {
    const d = must(await table().upsert({ user_id: uid, id, data, updated_at: new Date().toISOString() }).select('updated_at').maybeSingle()); st.at[id] = d ? d.updated_at : ''; }
  async function del(st, id) { must(await table().delete().eq('user_id', uid).eq('id', id)); delete st.at[id]; }

  const same = (a, b) => { const A = Object.keys(a), B = Object.keys(b); return A.length === B.length && A.every(k => k in b); };
  async function once() {
    // st : ce que cet appareil a vu la dernière fois (at : date de chaque ligne, d : date de chaque deck, q : uniques, g : decks supprimés)
    const s0 = get(SK, null), st = s0 && s0.u === uid ? s0 : { u: uid }; for (const k of ['at', 'd', 'q', 'g']) if (!st[k]) st[k] = {};
    const idx = new Map(must(await table().select('id,updated_at').eq('user_id', uid)).map(r => [r.id, r.updated_at])), fresh = [...idx.keys()].filter(id => st.at[id] !== idx.get(id)), far = new Map();
    for (let i = 0; i < fresh.length; i += 40) for (const r of must(await table().select('id,data,updated_at').eq('user_id', uid).in('id', fresh.slice(i, i + 40)))) { far.set(r.id, r.data); st.at[r.id] = r.updated_at; }
    if (far.has('__gone')) st.g = Object.assign({}, st.g, (far.get('__gone') || {}).d);
    // --- Decks. Un deck n'est effacé ici que si un autre appareil l'a vraiment supprimé (ligne « __gone ») : une base vide ou injoignable n'efface jamais rien
    const mine = get(DK, {}) || {}, ch = [], dead = []; const stamp = d => (d && d.updated) || 0, full = d => !!(d && d.hero && (Object.keys(d.cards || {}).length || (d.uniques || []).length));
    for (const id of new Set([...Object.keys(mine), ...idx.keys()])) {
      if (id.startsWith('_')) continue; const l = mine[id], r = far.get(id), there = idx.has(id);
      if (l && there) { if (r && r.hero && stamp(r) > stamp(l)) { mine[id] = r; ch.push(id); } else if (full(l) && (r ? stamp(l) > stamp(r) : st.d[id] !== stamp(l))) await put(st, id, l); st.d[id] = stamp(mine[id]); }
      else if (l) { if (st.g[id] && stamp(l) <= st.g[id]) { delete mine[id]; delete st.d[id]; ch.push(id); } else if (full(l)) { await put(st, id, l); st.d[id] = stamp(l); } }
      else if (st.d[id] != null && !far.has(id)) { await del(st, id); delete st.d[id]; st.g[id] = Date.now(); dead.push(id); }   // supprimé ici
      else if (r && r.hero) { mine[id] = r; st.d[id] = stamp(r); ch.push(id); }
    }
    if (dead.length) { const L = Object.entries(st.g).sort((x, y) => y[1] - x[1]).slice(0, 200); st.g = Object.fromEntries(L); await put(st, '__gone', { d: st.g }); }
    if (ch.length) { const now = get(DK, {}) || {}; for (const id of ch) if (mine[id]) now[id] = mine[id]; else delete now[id]; set(DK, now); }   // relu juste avant d'écrire : on a pu toucher un autre deck entre-temps
    // --- Uniques ajoutées à la main ou au scan, carte par carte : présente des deux côtés, ou nouvelle d'un côté, elle reste ; retirée d'un côté, elle part
    { const U = '__uniques', l = get(UK, {}) || {}, there = idx.has(U), q = there ? st.q : {}, r = far.has(U) ? (far.get(U) || {}).cards || {} : q, out = {};
      for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) if ((k in l && k in r) || !(k in q)) out[k] = l[k] || r[k];
      if (!same(out, l)) { set(UK, out); ch.push(U); } if (!same(out, r)) await put(st, U, { cards: out }); st.q = Object.fromEntries(Object.keys(out).map(k => [k, 1])); }
    if (ch.length) tell('decks', ch);
    // --- Aventure (seulement là où elle se joue) : c'est elle qui sait réunir deux appareils
    const R = root.AltRogue && AltRogue.sync; if (R) for (const id of ['__adv', '__fight']) {
      const o = await R[id](far.has(id) ? far.get(id) : null); if (o.hold) { st.at[id] = ''; continue; }
      if (o.up || (!idx.has(id) && o.any)) await put(st, id, o.doc);
    }
    set(SK, st);
  }
  function now() {
    if (!uid || !c) return Promise.resolve(false); if (busy) { again = true; return busy; }
    due = 0; for (const k in WATCH) seen[k] = raw(k);
    return busy = once().then(() => { for (const k in WATCH) if (!due) seen[k] = raw(k); status('ok'); return true; }, e => { status(navigator.onLine === false ? 'net' : 'err'); console.warn('compte', e && (e.message || e)); due = Date.now() + 30000; return false; }).finally(() => { busy = null; if (again) { again = false; now(); } });
  }
  function look() { if (!uid || busy) return; const t = Date.now(); for (const k in WATCH) if (raw(k) !== seen[k]) { seen[k] = raw(k); const w = t + WATCH[k]; due = due ? Math.min(due, w) : w; } if (due && t >= due) now(); }
  // À appeler quand le compte est prêt (cloud.js)
  function start(client, user) {
    if (!client || !user) return; c = client; uid = user.id; if (!tick) { tick = setInterval(look, 1000); let last = 0; const back = () => { if (document.visibilityState === 'visible') { if (Date.now() - last > 4000) { last = Date.now(); now(); } } else { look(); if (due) now(); } };
      document.addEventListener('visibilitychange', back); root.addEventListener('focus', back); root.addEventListener('online', () => now()); }
    return now();
  }
  function stop() { uid = null; clearInterval(tick); tick = null; try { localStorage.removeItem(SK); } catch (e) { } status('off'); }
  root.AltSync = { start, stop, now, on: f => subs.push(f), get state() { return state; }, get when() { return when; } };
})(window);
