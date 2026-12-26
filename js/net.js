/* Partie à deux. L'hôte garde l'état de la partie, l'invité envoie ses actions.
   La liaison directe entre les deux appareils (PeerJS) est essayée d'abord ; quand elle ne passe pas (4G, box stricte), la même conversation
   passe par le serveur du site (Supabase Realtime). Les deux chemins ont la même forme : { code, send, close, alive }. */
(function (root) {
  'use strict';
  const PREFIX = 'altbi-';
  // Serveurs STUN + relais TURN publics : indispensables quand un des deux appareils est en 4G / derrière une box stricte
  const OPTS = { config: { iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:global.stun.twilio.com:3478'] },
    { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443'], username: 'openrelayproject', credential: 'openrelayproject' }
  ] } };
  const LOST = 'Partie introuvable : vérifie le code, et que l’hôte a bien la page ouverte.', TAKEN = 'Ce code est déjà pris, crée une nouvelle partie.', FAIL = 'La connexion entre vos deux appareils n’a pas pu se faire. Vérifiez votre réseau, puis réessayez.';
  const rid = () => Math.random().toString(36).slice(2, 10), wait = ms => new Promise(r => setTimeout(r, ms));
  function code() { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  // Reconnaître le même joueur quand il revient (page rechargée, réseau qui change)
  const WHO = (() => { try { let w = sessionStorage.getItem('alt-bi-who'); if (!w) { w = rid(); sessionStorage.setItem('alt-bi-who', w); } return w; } catch (e) { return rid(); } })();
  const sbc = () => { try { return root.AltCloud && AltCloud.client ? AltCloud.client() : null; } catch (e) { return null; } };

  // ---- Un fil par le serveur du site : messages compressés, découpés (256 Ko au plus par envoi), renvoyés s'ils ne partent pas ----
  const CHUNK = 150000;
  async function pack(o) {
    const s = JSON.stringify(o); if (s.length < 1500 || !root.CompressionStream) return 'j' + s;
    try { const u = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return 'z' + btoa(t); } catch (e) { return 'j' + s; }
  }
  async function unpack(t) {
    if (t[0] !== 'z') return JSON.parse(t.slice(1)); const b = atob(t.slice(1)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
  }
  // role : 'h' (hôte) ou 'g' (invité). on('open' | 'down' | 'who' | 'data', …)
  function wire(c, role, on) {
    const sb = sbc(); if (!sb || !sb.channel) return null;
    const id = role + rid(), ch = sb.channel(PREFIX + c, { config: { broadcast: { self: false, ack: true }, presence: { key: id } } }), box = {}, seen = {}; let out = Promise.resolve(), inn = Promise.resolve(), n = 0, dead = false;
    const send = (to, o) => { out = out.then(async () => { if (dead) return; const t = await pack(o), K = Math.max(1, Math.ceil(t.length / CHUNK)), k = ++n; for (let i = 0; i < K; i++) for (let a = 0; a < 4 && !dead; a++) { const r = await ch.send({ type: 'broadcast', event: 'm', payload: { f: id, to, n: k, i, K, d: t.slice(i * CHUNK, (i + 1) * CHUNK) } }).catch(() => 'error'); if (r === 'ok') break; await wait(600 * (a + 1)); } }).catch(() => { }); };
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => {
      if (dead || !p || (p.to !== id && p.to !== role)) return; if ((seen[p.f] | 0) >= p.n) return; const k = p.f + ':' + p.n, B = box[k] = box[k] || []; B[p.i] = p.d; for (let i = 0; i < p.K; i++) if (B[i] == null) return;
      delete box[k]; seen[p.f] = p.n; inn = inn.then(async () => { const o = await unpack(B.join('')); if (!dead) on('data', p.f, o); }).catch(e => console.warn('liaison', e)); });
    ch.on('presence', { event: 'sync' }, () => { if (!dead) on('who', Object.keys(ch.presenceState())); });
    ch.subscribe(s => { if (dead) return; if (s === 'SUBSCRIBED') { ch.track({ r: role }).catch(() => { }); on('open'); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') on('down'); });
    return { id, send, close() { dead = true; try { sb.removeChannel(ch); } catch (e) { } } };
  }

  function host(onMsg, onStatus, fixed) {
    const c = fixed || code(); let peer = null, conn = null, W = null, guest = null, who = '', via = '', opened = false, dead = false, leave = null;
    const open = () => { if (!opened && !dead) { opened = true; onStatus('open', c); } };
    const arrive = (v, w) => { via = v; who = w || ''; clearTimeout(leave); onStatus('peer', v); };
    const busy = w => (via === 'p' && conn && conn.open || via === 'r' && guest) && !(w && w === who);   // le même joueur peut toujours reprendre sa place
    if (typeof Peer !== 'undefined') {
      peer = new Peer(PREFIX + c, OPTS); peer.on('open', open);
      peer.on('error', e => { const t = e && e.type; if (t === 'unavailable-id') onStatus('error', TAKEN, t); else if (!opened) setTimeout(() => { if (!opened && !dead) onStatus('error', FAIL, t); }, W ? 6000 : 0); });
      peer.on('connection', k => {
        const w = k.metadata && k.metadata.who; if (busy(w)) { k.on('open', () => { k.send({ type: 'full' }); setTimeout(() => k.close(), 500); }); return; }
        const old = conn; conn = k; k.on('open', () => { if (old && old !== k) try { old.close(); } catch (e) { } guest = null; arrive('p', w); });
        k.on('data', d => { if (conn === k) onMsg(d); }); k.on('close', () => { if (conn !== k) return; conn = null; if (via === 'p') { via = ''; onStatus('left', null); } });
      });
      peer.on('disconnected', () => { if (!dead) try { peer.reconnect(); } catch (e) { } });
    }
    W = wire(c, 'h', (t, a, b) => {
      if (t === 'open') open();
      else if (t === 'data') { if (b && b.type === 'hi') { if (busy(b.who)) { W.send(a, { type: 'full' }); return; } guest = a; if (conn) { try { conn.close(); } catch (e) { } conn = null; } W.send(a, { type: 'ok' }); arrive('r', b.who); } else if (a === guest && via === 'r') onMsg(b); }
      else if (t === 'who' && via === 'r' && guest) { clearTimeout(leave); if (!a.includes(guest)) { const g = guest; leave = setTimeout(() => { if (guest === g && via === 'r') { guest = null; via = ''; onStatus('left', null); } }, 5000); } }
    });
    if (!peer && !W) setTimeout(() => onStatus('error', FAIL), 0);
    return { code: c, send(d) { if (via === 'r') { if (guest) W.send(guest, d); } else if (conn && conn.open) conn.send(d); }, close() { dead = true; clearTimeout(leave); if (peer) peer.destroy(); if (W) W.close(); }, get via() { return via; } };
  }

  function join(c, onMsg, onStatus) {
    c = String(c).toUpperCase(); let peer = null, conn = null, W = null, hostId = null, via = '', dead = false, T1 = null, T2 = null, leave = null, lost = false, room = 0; const hosts = new Set();   // room : 1 = salle ouverte et vide, 2 = l'hôte y est
    const ok = v => { if (via || dead) return; via = v; clearTimeout(T1); clearTimeout(T2); if (v === 'r' && peer) { try { peer.destroy(); } catch (e) { } peer = null; } if (v === 'p' && W) { W.close(); W = null; } onStatus('connected', v); };
    const over = m => { if (via || dead) return; dead = true; clearTimeout(T1); clearTimeout(T2); if (W) W.close(); if (peer) try { peer.destroy(); } catch (e) { } onStatus('error', m); };
    // Le direct ne répond pas : on passe par le serveur du site
    const relay = () => {
      if (via || W || dead) return; W = wire(c, 'g', (t, a, b) => {
        if (t === 'open') { room = room || 1; if (!via) W.send('h', { type: 'hi', who: WHO }); } else if (t === 'who' && a.some(k => k[0] === 'h')) room = 2;
        if (t === 'open') return;
        if (t === 'data') { if (b && b.type === 'ok') { hostId = a; hosts.add(a); ok('r'); } else if (via === 'r') { if (a === hostId) onMsg(b); } else if (b && b.type === 'full') { onMsg(b); dead = true; clearTimeout(T1); clearTimeout(T2); W.close(); if (peer) try { peer.destroy(); } catch (e) { } } }
        else if (t === 'who' && via === 'r') { const back = a.some(k => k[0] === 'h' && !hosts.has(k)); clearTimeout(leave); if (back || !a.includes(hostId)) leave = setTimeout(() => { if (!dead) onStatus('left', null); }, back ? 200 : 5000); }   // back : l'hôte vient de revenir (page rechargée), on le rejoint tout de suite
        if (t === 'who' && via !== 'r') a.forEach(k => { if (k[0] === 'h') hosts.add(k); });
      });
      T2 = setTimeout(() => over(lost || room === 1 ? LOST : FAIL), W ? 9000 : lost ? 0 : 12000);
    };
    if (typeof Peer !== 'undefined') {
      peer = new Peer(OPTS);
      peer.on('open', () => { if (dead || via) return; conn = peer.connect(PREFIX + c, { reliable: true, metadata: { who: WHO } }); conn.on('open', () => ok('p')); conn.on('data', d => { if (via === 'p') onMsg(d); }); conn.on('close', () => { if (via === 'p') onStatus('left', null); }); conn.on('error', relay); });
      peer.on('error', e => { if (e && e.type === 'peer-unavailable') lost = true; relay(); });
      T1 = setTimeout(relay, 7000);
    } else relay();
    return { send(d) { if (via === 'r') W.send(hostId, d); else if (conn && conn.open) conn.send(d); }, alive: () => via === 'r' || !!(conn && conn.open), close() { dead = true; clearTimeout(T1); clearTimeout(T2); clearTimeout(leave); if (peer) peer.destroy(); if (W) W.close(); }, get via() { return via; } };
  }

  // ---- Trouver un adversaire : tous ceux qui cherchent sont dans la même salle ; le plus ancien de chaque paire crée la partie, l'autre la rejoint ----
  // on.count(n) : combien cherchent ; on.host(donneCode) : à toi de créer ; on.join(code) : rejoins ; on.down() : salle injoignable
  function seek(on) {
    const sb = sbc(); if (!sb || !sb.channel) return null; const id = rid(), t0 = Date.now(); let mate = '', T = null, dead = false, up = false;
    const ch = sb.channel('altbi-cherche', { config: { broadcast: { self: false, ack: true }, presence: { key: id } } }), say = (to, k, x) => ch.send({ type: 'broadcast', event: 'q', payload: { f: id, to, k, x } }).catch(() => { });
    const list = () => Object.entries(ch.presenceState()).map(([k, v]) => ({ id: k, t: (v[0] || {}).t || 0, b: (v[0] || {}).b })).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
    const free = () => { mate = ''; clearTimeout(T); if (!dead) { ch.track({ t: t0, b: 0 }).catch(() => { }); setTimeout(look, 400 + Math.random() * 600); } };
    const take = (m, ms, late) => { mate = m; clearTimeout(T); T = setTimeout(() => { if (late) on.fail(); free(); }, ms); };
    function look() { if (dead || !up) return; const L = list(); on.count(L.length); if (mate) return; const F = L.filter(x => !x.b), i = F.findIndex(x => x.id === id); if (i < 0 || i % 2 || !F[i + 1]) return; take(F[i + 1].id, 4000); say(mate, 'veux-tu'); }
    ch.on('presence', { event: 'sync' }, look);
    ch.on('broadcast', { event: 'q' }, ({ payload: p }) => {
      if (dead || !p || p.to !== id) return;
      if (p.k === 'veux-tu') { if (mate && mate !== p.f) return say(p.f, 'non'); take(p.f, 20000); ch.track({ t: t0, b: 1 }).catch(() => { }); say(p.f, 'oui'); }
      else if (p.k === 'non') { if (mate === p.f) free(); }
      else if (p.k === 'oui') { if (mate !== p.f) return; take(p.f, 35000, 1); ch.track({ t: t0, b: 1 }).catch(() => { }); on.host(c => say(p.f, 'viens', c)); }
      else if (p.k === 'viens' && mate === p.f && /^[A-Z0-9]{6}$/.test(p.x)) { take(p.f, 30000, 1); on.join(p.x); }
    });
    ch.subscribe(s => { if (dead) return; if (s === 'SUBSCRIBED') { up = true; ch.track({ t: t0, b: 0 }).catch(() => { }); } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { up = false; on.down(); } });
    const poll = setInterval(look, 5000);
    return { free, close() { dead = true; clearInterval(poll); clearTimeout(T); try { sb.removeChannel(ch); } catch (e) { } } };
  }

  root.AlteredNet = { host, join, seek, _wire: wire };
})(window);
