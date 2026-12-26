// Interface de la table de jeu
(function () {
  'use strict';
  const E = window.AlteredEngine, NET = window.AlteredNet, LG = window.AltLang;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  let LANG = 'fr'; try { LANG = localStorage.getItem('alt-bi-lang') === 'en' ? 'en' : 'fr'; } catch (e) { }

  let DRAG = null, PREVZ = null, lastStep = null, STARTERS = [], DB = {}, mode = null, S = null, V = null, me = 0, net = null, sel = null, sideView = 'card', keep = { R: new Set(), L: new Set() }, pick = new Set(), decksUsed = [], names = [];
  const NM = d => d ? (LANG === 'en' ? d.en : d.n) : '?';
  const TX = d => d ? (LANG === 'en' ? d.xe : d.x) : '';
  const TL = { F: 'Forêt', M: 'Montagne', W: 'Océan' };

  // ---------- Lobby ----------
  function decks() { const d = store.get('alt-bi-decks', {}); return Object.entries(d).filter(([k, v]) => v && v.hero && DB[v.hero]); }
  function deckOpts(sel) {
    const L = decks();
    const mine = L.map(([k, v]) => { const n = Object.values(v.cards || {}).reduce((a, b) => a + b, 0); return '<option value="' + esc(k) + '"' + (k === sel ? ' selected' : '') + '>' + esc(v.name || 'Sans nom') + ' — ' + esc(NM(DB[v.hero])) + ' (' + n + ' cartes)</option>'; }).join('');
    const st = STARTERS.map(s => '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name) + ' — ' + esc(NM(DB[s.hero])) + '</option>').join('');
    return (mine ? '<optgroup label="Mes decks">' + mine + '</optgroup>' : '') + '<optgroup label="Decks de départ officiels">' + st + '</optgroup>';
  }
  const FC = { AX: '#a0661c', BR: '#c83a35', LY: '#c5487a', MU: '#4f8a1f', OR: '#2f74c0', YZ: '#6c5fcf' };
  const FN = { AX: 'Axiom', BR: 'Bravos', LY: 'Lyra', MU: 'Muna', OR: 'Ordis', YZ: 'Yzmir' };
  function deckList() {
    const all = store.get('alt-bi-decks', {});
    const mine = decks().map(([k, v]) => ({ id: k, name: v.name || 'Sans nom', hero: v.hero, sec: v.sec || '', n: Object.values(v.cards || {}).reduce((a, b) => a + b, 0) + (v.uniques || []).length, g: 'Mes decks' }));
    const st = STARTERS.map(s => ({ id: s.id, name: DB[s.hero] ? FN[DB[s.hero].f] : s.name, hero: s.hero, sec: '', n: 39, g: 'Decks de départ officiels', st: 1 }));
    return mine.concat(st);
  }
  function dot(f) { return '<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:' + FC[f] + ';flex:none"></span>'; }
  function picker(selId, cur) {
    const L = deckList(); let g = '';
    return '<div class="dtiles">' + L.map(d => {
      const f = DB[d.hero] ? DB[d.hero].f : null, f2 = d.sec && FC[d.sec] ? d.sec : f; const head = d.g !== g ? '<span class="lbl dtl">' + esc(d.g) + '</span>' : ''; g = d.g;
      const on = d.id === cur, c1 = FC[f] || '#666', c2 = FC[f2] || c1;
      return head + '<button type="button" class="dtile' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-pick="' + esc(selId) + '" data-val="' + esc(d.id) + '" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
        (d.hero ? '<span class="dtart" style="background-image:url(\'' + esc(IMG(d.hero)) + '\')"></span>' : '') +
        '<span class="dttx"><b>' + esc(d.name) + '</b><span class="dtsub">' + (f ? dot(f) : '') + (d.sec && FC[d.sec] ? dot(d.sec) : '') + ' ' + esc(NM(DB[d.hero])) + '</span><span class="dtn">' + d.n + ' cartes</span>' + fmtChips(d.id) + '</span>' +
        (d.g === 'Mes decks' ? '<span class="pdel" data-del="' + esc(d.id) + '" title="Supprimer ce deck" role="button">🗑</span>' : '') + '</button>';
    }).join('') + '</div>';
  }
  // Formats dans lesquels le deck est valide (petites pastilles sous le deck)
  function fmtChips(id) { if (!window.AltFormats) return ''; const g = getDeck(id); if (!g) return ''; const v = AltFormats.valid(g, DB), en = LANG === 'en';
    return '<span class="dtfm" title="' + esc(en ? 'Formats where this deck is valid' : 'Formats où ce deck est valide') + '">' + (v.length ? v.map(f => '<i>✓ ' + esc(AltFormats.name(f, en)) + '</i>').join('') : '<i class="no">' + (en ? 'No valid format' : 'Aucun format valide') + '</i>') + '</span>'; }
  const hostFmt = () => { const x = $('hostFmt'); return x && x.value ? x.value : ''; };
  function renderPickers() { for (const id of ['pdeck', 'sdeck']) { const box = $(id + 'Pick'); if (box) box.innerHTML = picker(id, $(id).value); } }
  // Illustrations alternatives choisies dans le deckbuilder (réf. de base → réf. alternative)
  const ART = {}, ARTRX = /^ALT_[A-Z0-9]+_[A-Z]_[A-Z]{2}_\d+_(C|R1|R2)(_[A-Z0-9]{3})?$/;
  function addArt(a) { if (a && typeof a === 'object') for (const [k, v] of Object.entries(a).slice(0, 80)) if (DB[k] && ARTRX.test(String(v))) ART[k] = String(v); }
  function IMG(ref, hd) { const q = DB && DB[ref]; if (q && q.pw) ref = q.base; else if (q && q.u) ref = uqBase(AltUniques.familyOf(ref), q.f, DB); const a = ART[ref]; return a ? 'https://cdn.alteredcore.org/cards/' + (LANG === 'en' ? 'en' : 'fr') + '/' + a.split('_')[1] + '/' + a + '.webp' : 'img/' + LANG + (hd ? '-hd' : '') + '/' + encodeURIComponent(ref) + '.webp'; }
  function getDeck(id) {
    const s = STARTERS.find(x => x.id === id); if (s) return { hero: s.hero, cards: s.cards, name: s.name };
    const d = store.get('alt-bi-decks', {})[id]; if (!d || !d.hero) return null;
    const cards = Object.assign({}, d.cards || {}), uq = {};
    for (const u of d.uniques || []) { const c = window.AltUniques ? AltUniques.sanitize(u.card || uqStub(u)) : null; if (c) { DB[c.r] = c; uq[c.r] = c; cards[c.r] = 1; } }
    return { hero: d.hero, cards, name: d.name, uq, art: d.art || {}, sec: d.sec || '', fm: d.fm || '' };
  }

  // Unique importée sans données (liste altered.re) : stats de la version commune en attendant
  function uqStub(u) { const m = /^(ALT_[A-Z0-9]+_B_[A-Z]{2}_\d+)_U_\d+$/.exec(String(u && u.r || '')); if (!m) return null; const b = DB[m[1] + '_C'] || DB[m[1] + '_R1']; return b ? Object.assign({}, b, { r: u.r, f: u.f || b.f }) : null; }
  // Récupère en arrière-plan les vraies données des uniques importées (base communautaire)
  async function fillUniques() {
    if (!window.AltUniques) return; const all = store.get('alt-bi-decks', {}); let ch = false;
    for (const d of Object.values(all)) for (const u of (d && d.uniques) || []) {
      if (u.card || !u.r) continue; try { const c = await AltUniques.fetchRef(u.r); if (c) { u.card = c; u.n = c.n || u.n; ch = true; } } catch (e) { }
    }
    if (ch) { store.set('alt-bi-decks', all); try { renderPickers(); } catch (e) { } }
  }

  async function init() {
    try { const r = await fetch('cards.json?v=1798245675'); for (const c of await r.json()) DB[c.r] = c; E.prep(DB); LG.use(DB); const rs = await fetch('starters.json'); STARTERS = (await rs.json()).filter(s => DB[s.hero]); } catch (e) { $('lobbyMsg').textContent = 'Impossible de charger les cartes.'; return; }
    const qd = new URLSearchParams(location.search).get('deck');
    if (qd) { try { let s = qd.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const o = JSON.parse(decodeURIComponent(escape(atob(s))));
      if (o && DB[o.h]) { const all = store.get('alt-bi-decks', {}); const cards = {}; for (const [r, n] of Object.entries(o.c || {})) if (DB[r]) cards[r] = Math.max(0, Math.min(9, n | 0));
        const name = String(o.n || 'Deck importé').slice(0, 80); let id = Object.keys(all).find(k => all[k] && all[k].name === name && all[k].hero === o.h);
        id = id || ('d' + Date.now().toString(36)); all[id] = { name, hero: o.h, sec: o.s || '', cards, uniques: Array.isArray(o.u) ? o.u : [], updated: Date.now() };
        store.set('alt-bi-decks', all); store.set('alt-bi-lastdeck', id); } } catch (e) { } history.replaceState(null, '', location.pathname + (new URLSearchParams(location.search).get('join') ? '?join=' + new URLSearchParams(location.search).get('join') : '')); }
    fillUniques();
    $('pname').value = store.get('alt-bi-name', '');
    $('pdeck').innerHTML = deckOpts(store.get('alt-bi-lastdeck', '')); $('sdeck').innerHTML = deckOpts(''); renderPickers();
    document.addEventListener('click', async e => {
      const del = e.target.closest('[data-del]');
      if (del) { e.stopPropagation(); const id = del.dataset.del, all = store.get('alt-bi-decks', {}), d = all[id]; if (!d) return;
        if (!await AltAsk.yes('Supprimer le deck « ' + (d.name || 'Sans nom') + ' » ? C’est définitif.', 'Delete the deck “' + (d.name || 'Untitled') + '”? This cannot be undone.', ['Supprimer', 'Delete'], 1)) return;
        delete all[id]; store.set('alt-bi-decks', all); if (window.AltSync) AltSync.now();
        for (const k of ['pdeck', 'sdeck']) if ($(k) && $(k).value === id) $(k).value = '';
        if (store.get('alt-bi-lastdeck', '') === id) store.set('alt-bi-lastdeck', '');
        const L = deckList(); for (const k of ['pdeck', 'sdeck']) if ($(k) && !$(k).value && L[0]) $(k).value = L[0].id;
        renderPickers(); return; }
      const b = e.target.closest('[data-pick]'); if (!b) return; $(b.dataset.pick).value = b.dataset.val; if (b.dataset.pick === 'pdeck') store.set('alt-bi-lastdeck', b.dataset.val); renderPickers(); });
    $('deckNote').textContent = decks().length ? '' : 'Pas encore de deck perso sur ce navigateur : joue avec un deck de départ officiel, ou crée le tien dans le deckbuilder.';
    $('pname').oninput = () => store.set('alt-bi-name', $('pname').value);
    $('pdeck').onchange = () => store.set('alt-bi-lastdeck', $('pdeck').value);
    $('bHost').onclick = () => startHost(); if ($('hostFmt')) { const sh = () => { const s = $('sealRow'), n = $('hostNote'), sl = $('hostFmt').value === 'seal'; if (s) s.hidden = !sl; if (n) n.textContent = sl ? 'Tu obtiens un code à envoyer à ton adversaire. Chacun ouvre ses boosters et construit son deck avec.' : 'Tu obtiens un code à envoyer à ton adversaire. La partie utilise le deck choisi au centre.'; }; $('hostFmt').onchange = sh; sh(); } if ($('bSeek')) { $('bSeek').onclick = startSeek; seekShow(0); } $('bJoin').onclick = () => startJoin($('jcode').value.trim()); $('jcode').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
    $('bSolo').onclick = startSolo;
    const q = new URLSearchParams(location.search).get('join'); if (q) { $('jcode').value = q; if (/^[A-Za-z0-9]{6}$/.test(q)) JOIN = q.toUpperCase(); } renderResume();
    $('resumeBox').addEventListener('click', e => { const x = e.target.closest('[data-resumex]'), b = e.target.closest('[data-resume]'); if (x) { if (x.dataset.resumex === 'join') joinSeen(); else dropGame(x.dataset.resumex); renderResume(); return; } if (!b) return; const k = b.dataset.resume; if (k === 'join' || k === GK + '-guest') { b.disabled = true; b.querySelector('small').innerHTML = '<span class="spin" aria-hidden="true"></span> ' + (LANG === 'en' ? 'Connecting…' : 'Connexion…'); }
      if (k === 'join') startJoin(JOIN); else if (k === GK + '-guest') { const g = store.get(k, null); if (g) { $('jcode').value = g.code; startJoin(g.code); } } else if (k === GK + '-seal') resumeSeal(); else if (k.startsWith(GK + '-adv')) AltRogue.resumeFight(k.slice((GK + '-adv').length)); else resumeGame(k); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'guest' && net && V && V.step !== 'END' && net.alive && !net.alive()) { const c = (store.get(GK + '-guest', null) || {}).code; if (c) { const n = net; try { n.close(); } catch (e) { } setConn('Connexion perdue : je réessaie…'); joinGame(c, needDeck(true), 0); } } });
    bindGame();
    const sb = $('statsBox'); if (sb) sb.innerHTML = statsHtml();
    cloudInit();
  }
  let CLOUDGAMES = null;
  const acctState = s => { const e = $('acctSt'); if (e) { e.textContent = s === 'ok' ? '✓ À jour' : s === 'net' ? 'Pas de réseau : ça partira plus tard.' : s === 'err' ? 'Le compte ne répond pas : tout reste gardé ici, je réessaie.' : ''; e.className = s === 'ok' ? 'acok' : 'acko'; } };
  async function cloudInit() {
    const C = window.AltCloud; if (!C || !C.ready()) { const ab = $('acctInfo'); if (ab) ab.textContent = 'Connexion au compte indisponible pour l’instant.'; return; }
    const u = await C.init(); const ab = $('acctInfo');
    if (ab) ab.innerHTML = u ? 'Connecté : <b>' + esc(u.email || '') + '</b><br>Tes decks, tes stats et ton Aventure te suivent sur tous tes appareils. <span id="acctSt"></span>' : '<b>Crée ton compte, c’est gratuit</b> : tes decks, tes stats et ton Aventure passent de ton PC à ton téléphone. Sans compte, tout reste sur cet appareil et peut se perdre.';
    const af = $('acctForm');
    if (af) {
      if (u) { af.innerHTML = '<button id="acOut">Se déconnecter</button>'; $('acOut').onclick = async () => { if (window.AltSync) { await AltSync.now(); AltSync.stop(); } await C.signOut(); location.reload(); }; }
      else {
        af.innerHTML = '<div style="display:grid;gap:6px"><input id="acMail" type="email" autocomplete="email" placeholder="ton@email.fr"><div style="position:relative"><input id="acPwd" type="password" autocomplete="current-password" placeholder="Mot de passe (6 caractères min.)" style="width:100%;padding-right:44px"><button type="button" id="acEye" title="Afficher / masquer" style="position:absolute;right:4px;top:50%;transform:translateY(-50%);min-height:0;padding:2px 8px;border:none;background:none">👁</button></div><div class="row"><button class="pri" id="acIn">Se connecter</button><button id="acUp">Créer un compte</button></div><a href="#" id="acFg" style="font-size:13px">Mot de passe oublié ?</a></div><p class="note" id="acMsg">Une fois connecté, cet appareil reste connecté.</p>';
        const _mw=()=>[$('acMail').value.trim(),$('acPwd').value];const _err=e=>{const m=(e&&e.message)||String(e);return /not confirmed|confirm-mail/i.test(m)?'Compte créé, mais pas encore confirmé : ouvre l’e-mail reçu à l’inscription (regarde aussi les spams), puis connecte-toi.':/invalid login/i.test(m)?'E-mail ou mot de passe incorrect.':/rate limit|too many|security purposes/i.test(m)?'Trop d’essais d’affilée : attends une minute et réessaie.':/failed to fetch|network|load failed/i.test(m)?'Pas de connexion au serveur : vérifie ton réseau et réessaie.':/already registered/i.test(m)?'Ce compte existe déjà : clique « Se connecter ».':/at least 6/i.test(m)?'Mot de passe trop court (6 caractères minimum).':m};$('acPwd').onkeydown=ev=>{if(ev.key==='Enter')$('acIn').click()};$('acEye').onclick=()=>{const f=$('acPwd');f.type=f.type==='password'?'text':'password'};$('acFg').onclick=async(ev)=>{ev.preventDefault();const m=$('acMail').value.trim();if(!m){$('acMsg').textContent='Entre d’abord ton e-mail.';return}try{await C.resetPwd(m);$('acMsg').textContent='Si le compte existe, un e-mail de réinitialisation part (ça peut tarder ou finir en spam). Le lien te ramène ici pour choisir un nouveau mot de passe.'}catch(e){$('acMsg').textContent=_err(e)}};$('acIn').onclick=async()=>{const [m,w]=_mw();if(!m||!w){$('acMsg').textContent='Entre ton e-mail et ton mot de passe.';return}$('acMsg').textContent='Connexion…';try{await C.signInPwd(m,w);location.reload()}catch(e){$('acMsg').textContent=_err(e)}};$('acUp').onclick=async()=>{const [m,w]=_mw();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){$('acMsg').textContent='Adresse e-mail invalide.';return}if((w||'').length<6){$('acMsg').textContent='Mot de passe trop court (6 caractères minimum).';return}$('acMsg').textContent='Création du compte…';try{await C.signUpPwd(m,w);location.reload()}catch(e){$('acMsg').textContent=_err(e)}};
      }
    }
    if (!u) return;
    C.ensureProfile(); C.isAdmin().then(a => { if (a) adminButton(); });
    if (!$('pname').value) { $('pname').value = (u.email || '').split('@')[0].slice(0, 24); }
    try {
      // decks, uniques et Aventure : sync.js les fait suivre d'un appareil à l'autre
      if (window.AltSync) { AltSync.on((k, x) => { if (k === 'decks') { $('pdeck').innerHTML = deckOpts($('pdeck').value || store.get('alt-bi-lastdeck', '')); $('sdeck').innerHTML = deckOpts($('sdeck').value); renderPickers(); } else if (k === 'status') acctState(x); }); AltSync.start(C.client(), u); }
      // statistiques locales déjà jouées : envoyées une fois sur le compte
      const loc = store.get('alt-bi-stats', { games: [] }); const sent = store.get('alt-bi-stats-sent', 0);
      for (const g of (loc.games || []).slice(sent)) await C.addGame(g); store.set('alt-bi-stats-sent', (loc.games || []).length);
      CLOUDGAMES = await C.games(); const sb = $('statsBox'); if (sb) sb.innerHTML = statsHtml();
    } catch (e) { }
  }
  // Tableau d'administration : visible seulement pour les comptes « admins » (la base refuse les autres)
  function adminButton() { if ($('admBtn')) return; const h = document.querySelector('#lobby .lhead'); if (!h) return; const b = document.createElement('button'); b.id = 'admBtn'; b.type = 'button'; b.textContent = '📊 Stats joueurs'; b.onclick = openAdmin; h.insertBefore(b, h.children[1] || null); }
  async function openAdmin() { let d = $('admDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'admDlg'; d.className = 'admDlg'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-adm=close]')) d.close(); }); }
    d.innerHTML = '<p>Chargement…</p>'; d.showModal(); const D = await window.AltCloud.adminData(); d.innerHTML = D ? adminHtml(D) : '<p>Accès refusé ou base indisponible.</p><button data-adm="close">Fermer</button>'; }
  function adminHtml(D) {
    const FN = { AX: 'Axiom', BR: 'Bravos', LY: 'Lyra', MU: 'Muna', OR: 'Ordis', YZ: 'Yzmir' }, fn = f => FN[f] || f || '?', dt = x => new Date(x).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' ' + new Date(x).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const P = {}; for (const r of D.games) { const id = r.user_id, g = r.data || {}; const o = P[id] = P[id] || { name: D.names[id] || id.slice(0, 8), n: 0, w: 0, an: 0, aw: 0, runs: 0, rwin: 0, best: 0, lossBy: {}, last: 0 };
      o.last = Math.max(o.last, +new Date(r.created_at));
      if (g.kind === 'run') { o.runs++; if (g.result === 'win') o.rwin++; o.best = Math.max(o.best, g.wins | 0); continue; }
      if (g.adv) { o.an++; if (g.win) o.aw++; else { const k = fn(g.vs) + (g.adv === 'boss' ? ' 👑' : /mini/.test(g.adv) ? ' ★' : ''); o.lossBy[k] = (o.lossBy[k] || 0) + 1; } } else { o.n++; if (g.win) o.w++; } }
    const rows = Object.values(P).sort((a, b) => b.last - a.last).map(o => '<tr><td><b>' + esc(o.name) + '</b><br><span class="small">' + dt(o.last) + '</span></td><td>' + o.n + '</td><td>' + o.w + ' / ' + (o.n - o.w) + '</td><td>' + o.runs + (o.runs ? ' <span class="small">(' + o.rwin + ' réussie' + (o.rwin > 1 ? 's' : '') + ', record ' + o.best + '/10)</span>' : '') + '</td><td>' + o.aw + ' / ' + (o.an - o.aw) + '</td><td class="small">' + (Object.entries(o.lossBy).sort((a, b) => b[1] - a[1]).map(([k, n]) => esc(k) + ' ×' + n).join(', ') || '—') + '</td></tr>').join('');
    const recent = D.games.slice(0, 40).map(r => { const g = r.data || {}, who = esc(D.names[r.user_id] || r.user_id.slice(0, 8));
      if (g.kind === 'run') return '<tr><td class="small">' + dt(r.created_at) + '</td><td>' + who + '</td><td>🗡️ Aventure terminée</td><td>' + fn(g.f) + (g.sec ? ' + ' + fn(g.sec) : '') + '</td><td>' + (g.result === 'win' ? '🏆 réussie' : '💀 ' + (g.wins | 0) + '/10') + '</td></tr>';
      return '<tr><td class="small">' + dt(r.created_at) + '</td><td>' + who + '</td><td>' + (g.adv ? '🗡️ Aventure' + (g.adv === 'boss' ? ' 👑' : /mini/.test(g.adv) ? ' ★' : '') : '⚔️ Partie') + '</td><td>' + fn(g.me) + ' vs ' + (g.adv ? fn(g.vs) : esc(g.opp || fn(g.vs))) + '</td><td>' + (g.win ? '✅ gagnée' : '❌ perdue') + ' <span class="small">(jour ' + (g.days || '?') + ')</span></td></tr>'; }).join('');
    return '<div class="row"><h3 style="margin:0 auto 0 0">📊 Stats des joueurs</h3><button data-adm="close">Fermer</button></div><p class="small">Seuls les joueurs connectés à un compte apparaissent. Visible uniquement par toi.</p>' +
      '<div class="admsc"><table class="admt"><tr><th>Joueur</th><th>Parties</th><th>Gagnées / perdues</th><th>Aventures</th><th>Combats d’aventure G / P</th><th>Battu par</th></tr>' + (rows || '<tr><td colspan="6">Aucune donnée.</td></tr>') + '</table></div>' +
      '<h4>Dernières parties</h4><div class="admsc"><table class="admt">' + (recent || '<tr><td>—</td></tr>') + '</table></div>'; }
  const pn = n => LANG === 'en' ? String(n ?? '').replace(/^Joueur (?=\d)/, 'Player ').replace(/^Ordinateur$/, 'Computer') : n;   // les noms par défaut, dans ma langue
  const myName = (def) => ($('pname').value.trim() || def || 'Joueur 1').slice(0, 24);
  const deckOK = d => !!(d && d.hero && DB[d.hero] && Object.values(d.cards || {}).reduce((a, n) => a + (+n || 0), 0) >= 30);
  const starterDeck = () => { const s = STARTERS[0]; return s ? { hero: s.hero, cards: s.cards, name: s.name } : null; };
  // Contre l'ordi (et au tutoriel), un deck injouable ou absent est remplacé par un deck de départ officiel
  function needDeck(fallback) { const d = getDeck($('pdeck').value); if (deckOK(d)) return d;
    if (fallback) { const s = starterDeck(); if (s) { $('lobbyMsg').innerHTML = '<span class="note">Ton deck n’est pas jouable (héros ou cartes manquants) : partie lancée avec « ' + esc(s.name) + ' ».</span>'; return s; } }
    $('lobbyMsg').innerHTML = '<span class="err">Choisis un deck jouable : un héros et au moins 30 cartes.</span>'; return null; }

  // ---------- Scellé : la table attend que les deux decks soient construits ----------
  let SEAL = null;   // chez l'hôte : { list, me, him } ; chez l'invité : { list }
  function sealStart(list) {
    const en = LANG === 'en', wait = en ? 'Ready. Your opponent is still building their deck…' : 'Prêt. Ton adversaire construit encore son deck…';
    AltSealed.start(GCODE, list, { guest: mode === 'guest', ready: d => { if (!SEAL) return; if (mode === 'host') { SEAL.me = d; if (net) net.send({ type: 'sready', on: !!d }); sealGo(); } else if (net) net.send({ type: 'sdeck', deck: d }); if (d && SEAL) AltSealed.wait(SEAL.hisOk ? (en ? 'Ready. The game is starting…' : 'Prêt. La partie commence…') : wait); } });
  }
  // Le scellé en cours est noté : une page rechargée pendant la construction ne perd ni les boosters ni la partie
  const sealKeep = () => { if (SEAL && mode === 'host') store.set(GK + '-seal', { code: GCODE, list: SEAL.list, name: names[1], clk: CLK ? CLK.max : 0, bo: BO ? BO.n : 0, t: Date.now() }); };
  function resumeSeal() { const s = store.get(GK + '-seal', null); if (!s || !s.code) return; stopSeek(); ROGUE = null; TUTG = false; mode = 'host'; me = 0; S = null; V = null; HOSTF = ''; GCODE = s.code; names = [myName('Joueur 1'), s.name || '']; decksUsed = []; CLK = s.clk ? { max: s.clk, left: [s.clk, s.clk], on: [false, false], t: Date.now() } : null; BO = s.bo ? { n: s.bo, w: [0, 0] } : null; SEAL = { list: s.list, on: 1 }; openHost(s.code, 8); sealStart(s.list); }
  function sealHello() { if (!SEAL || !net) return; SEAL.him = null; SEAL.hisOk = false; sealKeep(); net.send({ type: 'seal', list: SEAL.list, code: GCODE }); if (SEAL.me) net.send({ type: 'sready', on: true }); if (!SEAL.on) { SEAL.on = 1; sealStart(SEAL.list); } }
  function sealGo() { if (!SEAL || !SEAL.me || !SEAL.him || !net) return; const a = SEAL.me, b = SEAL.him; for (const d of [a, b]) for (const c of Object.values(d.uq || {})) DB[c.r] = c; SEAL = null; dropGame(GK + '-seal'); decksUsed = [a, b]; S = E.newGame({}); E.addPlayer(S, 0, names[0], a, DB); E.addPlayer(S, 1, names[1], b, DB); E.advance(S, DB); if (CLK) CLK.t = Date.now(); AltSealed.close(); AltRogue.close(); showGame(); push(); }

  function startHost(quick) {
    if (!quick) stopSeek();
    quick = quick && quick.give ? quick : null; const HF = quick ? '' : hostFmt(), seal = HF === 'seal'; const d = seal ? null : needDeck(); if (!d && !seal) return;
    SEAL = null; if (seal) { ROGUE = null; TUTG = false; mode = 'host'; me = 0; decksUsed = []; names = [myName('Joueur 1'), '']; hostOpts(null); HOSTF = ''; S = null; SEAL = { list: AltSealed.sets(($('sealSet') || {}).value) }; $('lobbyMsg').textContent = 'Création de la partie…'; openHost(); return; } if (HF && window.AltFormats) { const r = AltFormats.check(d, DB, HF, LANG === 'en'); if (!r.ok) { $('lobbyMsg').innerHTML = '<span class="err">' + esc((LANG === 'en' ? 'Your deck is not valid in ' : 'Ton deck n’est pas valide en ') + AltFormats.name(HF, LANG === 'en') + ' : ' + r.errs.join(' ')) + '</span>'; return; } }
    HOSTF = HF;
    ROGUE = null; TUTG = false; mode = 'host'; me = 0; decksUsed = [d]; addArt(d.art); names[0] = myName('Joueur 1'); hostOpts(quick);
    S = E.newGame({}); E.addPlayer(S, 0, names[0], d, DB);
    $('lobbyMsg').textContent = 'Création de la partie…';
    openHost('', 0, quick);
  }
  function hostOpts(quick) { const mn = quick ? 25 : +(($('hostClk') || {}).value || 0), n3 = !quick && ($('hostBo') || {}).value === '3'; CLK = mn ? { max: mn * 6e4, left: [mn * 6e4, mn * 6e4], on: [false, false], t: Date.now() } : null; BO = n3 ? { n: 3, w: [0, 0] } : null; }
  // code : reprise d'une partie, avec le même code (le serveur peut mettre quelques secondes à le libérer)
  function openHost(code, tries, quick) {
    net = NET.host(onHostMsg, (st, x, ty) => {
      if (st === 'open') { GCODE = x; if (quick) { quick.give(x); $('lobbyMsg').textContent = ''; showGame(); setConn('Adversaire trouvé : il arrive…'); return; } if (code) { setConn('Partie reprise · code ' + x + ' : ton adversaire peut revenir.'); return; } $('lobbyMsg').textContent = ''; showGame(); setConn('En attente de l’adversaire · code ' + x); waitBox(x); }
      else if (st === 'peer' && (waitBox(), SEEK) && stopSeek()) return;
      else if (st === 'peer') setConn('Adversaire connecté' + (x === 'r' ? ' · liaison de secours' : ''));
      else if (st === 'left') { setConn('Adversaire déconnecté : il peut revenir avec le même code.'); if (S && !S.players[1] && !quick && mode === 'host') waitBox(GCODE); }   // refusé ou reparti avant d'avoir commencé : le code revient
      else if (st === 'error' && code && tries > 0 && mode === 'host') { const n = net; clearTimeout(RJT); RJT = setTimeout(() => { if (mode !== 'host' || net !== n) return; try { n.close(); } catch (e) { } openHost(code, tries - 1); }, 2500); }
      else if (st === 'error') { $('lobbyMsg').innerHTML = '<span class="err">' + esc(x) + '</span>'; setConn('Erreur réseau : ' + x); }
    }, code);
  }
  // En attendant l'adversaire : le code en grand, le lien à copier ou à partager
  function waitBox(code) {
    const o = $('waitBox'); if (o) o.remove(); if (!code) return; const en = LANG === 'en', link = location.origin + location.pathname + '?join=' + code, b = document.createElement('div'); b.id = 'waitBox'; b.dataset.noi18n = '';
    b.innerHTML = '<div><small>' + (en ? 'Your game’s code' : 'Le code de ta partie') + '</small><b class="wcode">' + esc(code) + '</b><p>' + (en ? 'Send it to your opponent: the game starts as soon as they join. Keep this page open.' : 'Envoie-le à ton adversaire : la partie commence dès qu’il rejoint. Garde cette page ouverte.') + '</p>' +
      (SEAL ? '<p class="wfmt">🎁 ' + (en ? 'Sealed: six boosters each' : 'Scellé : six boosters chacun') + '</p>' : HOSTF && window.AltFormats ? '<p class="wfmt">Format ' + esc(AltFormats.name(HOSTF, en)) + (en ? ': their deck must be valid in it.' : ' : son deck doit y être valide.') + '</p>' : '') +
      '<div class="wbt"><button type="button" data-w="copy">' + (en ? 'Copy the link' : 'Copier le lien') + '</button>' + (navigator.share ? '<button type="button" class="pri" data-w="share">' + (en ? 'Share' : 'Partager') + '</button>' : '') + '</div><button type="button" class="wq" data-w="quit">' + (en ? 'Cancel' : 'Annuler') + '</button></div>';
    b.onclick = e => { const k = (e.target.closest('[data-w]') || { dataset: {} }).dataset.w; if (k === 'quit') leave(); else if (k === 'share') navigator.share({ title: 'Altered bicolore', text: (en ? 'Join my game, code ' : 'Rejoins ma partie, code ') + code, url: link }).catch(() => { }); else if (k === 'copy') { const ok = () => { const c = b.querySelector('[data-w=copy]'); if (c) c.textContent = en ? 'Link copied ✓' : 'Lien copié ✓'; }, old = () => { const t = document.createElement('textarea'); t.value = link; document.body.appendChild(t); t.select(); try { if (document.execCommand('copy')) ok(); } catch (x) { } t.remove(); }; navigator.clipboard ? navigator.clipboard.writeText(link).then(ok, old) : old(); } };
    $('game').appendChild(b);
  }
  function onHostMsg(m) {
    if (!m || typeof m !== 'object' || mode !== 'host') return;
    if (SEAL) { if (m.type === 'hello') { names[1] = String(m.name || 'Joueur 2').slice(0, 24); if (names[1] === names[0]) names[1] += ' (2)'; sealHello(); }
      else if (m.type === 'sdeck') { SEAL.him = m.deck ? sanitizeDeck(m.deck) : null; SEAL.hisOk = !!SEAL.him; if (m.deck && !SEAL.him) return net.send({ type: 'err', m: 'Deck invalide.' }); if (!SEAL.me) flash(SEAL.him ? names[1] + (LANG === 'en' ? ' is ready.' : ' est prêt.') : names[1] + (LANG === 'en' ? ' is changing their deck.' : ' modifie son deck.'), 1); sealGo(); } return; }
    if (!S) return;
    if (m.type === 'hello') {
      if (!S.players[1]) { const deck = sanitizeDeck(m.deck); if (deck) addArt(m.deck.art); if (!deck) { net.send({ type: 'err', m: 'Deck invalide.' }); return; }
        if (HOSTF && window.AltFormats) { const r = AltFormats.check({ hero: deck.hero, sec: String(m.deck.sec || ''), cards: deck.cards }, DB, HOSTF); if (!r.ok) { net.send({ type: 'err', m: 'Cette partie est en format ' + AltFormats.name(HOSTF) + ' : ton deck n’est pas valide (' + r.errs.join(' ') + '). Choisis un autre deck et rejoins de nouveau.' }); setConn('Deck de l’adversaire refusé (format ' + AltFormats.name(HOSTF) + ')'); return; } } decksUsed[1] = deck; names[1] = String(m.name || 'Joueur 2').slice(0, 24); if (names[1] === names[0]) names[1] += ' (2)'; E.addPlayer(S, 1, names[1], deck, DB); E.advance(S, DB); }
      push();
    } else if (m.type === 'act' && m.a && typeof m.a === 'object') {
      const err = applyAct(1, m.a); if (err) net.send({ type: 'err', m: err }); push();
    } else if (m.type === 'undo') { const err = undo(1); if (err) net.send({ type: 'err', m: err }); push();
    } else if (m.type === 'rematch') rematch();
  }
  function sanitizeDeck(d) { if (!d || !DB[d.hero]) return null; if (d.uq && window.AltUniques) for (const v of Object.values(d.uq).slice(0, 10)) { const c = AltUniques.sanitize(v); if (c) DB[c.r] = c; } const c = {}; let n = 0; for (const [r, k] of Object.entries(d.cards || {})) if (DB[r] && DB[r].t !== 'HERO') { const v = Math.max(0, Math.min(9, k | 0)); if (v) { c[r] = v; n += v; } } return n && n <= 80 ? { hero: d.hero, cards: c } : null; }

  function startJoin(code, found) {
    if (!found) stopSeek();
    // Sans deck jouable on tente quand même : un scellé n'en demande pas ; une partie normale répondra non
    SEAL = null; const d0 = getDeck($('pdeck').value), d = deckOK(d0) ? d0 : { hero: '', cards: {} }; $('lobbyMsg').textContent = '';
    if (!/^[A-Za-z0-9]{6}$/.test(code)) { $('lobbyMsg').innerHTML = '<span class="err">Le code fait 6 caractères.</span>'; return; }
    mode = 'guest'; me = 1; ROGUE = null; $('lobbyMsg').textContent = 'Connexion…'; joinGame(code.toUpperCase(), d, 0);
  }
  // Pas pu rejoindre : la raison est écrite sous le code, et sous le grand bouton du haut quand c'est par lui qu'on est passé
  function joinFail(t) { $('lobbyMsg').innerHTML = '<span class="err">' + esc(t) + '</span>'; const b = $('resumeBox'), up = b && !b.hidden && b.querySelector('.pri:disabled'); renderResume(); if (up && b) { b.hidden = false; b.insertAdjacentHTML('beforeend', '<p class="err" role="status">' + esc(t) + '</p>'); } }
  // Connexion perdue (page rechargée d'un côté, téléphone en veille…) : l'invité réessaie tout seul pendant quelques minutes
  let RJT = null;
  function joinGame(code, d, tries) {
    const again = () => { if (mode !== 'guest' || !(V && V.step !== 'END' || SEAL) || tries > 60) return false; clearTimeout(RJT); setConn('Connexion perdue : je réessaie…'); RJT = setTimeout(() => { if (mode !== 'guest') return; if (net) try { net.close(); } catch (e) { } joinGame(code, d, tries + 1); }, 3000); return true; };
    const n = net = NET.join(code, m => {
      if (!m || net !== n) return;
      if (m.type === 'state') { if (SEAL) { SEAL = null; AltSealed.close(); AltRogue.close(); } clearTimeout(RJT); tries = 0; if (m.v) m.v.xt = Date.now(); if (m.v && m.v.step === 'END') dropGame(GK + '-guest'); else store.set(GK + '-guest', { code, t: Date.now() }); addArt(m.art); if (m.uq && window.AltUniques) for (const v of Object.values(m.uq)) { const c = AltUniques.sanitize(v); if (c) DB[c.r] = c; } if (!V) V = m.v; showGame(true); present(Array.isArray(m.seq) ? m.seq.slice(0, 6) : [], m.v); }
      else if (m.type === 'seal' && Array.isArray(m.list)) { GCODE = code; clearTimeout(RJT); tries = 0; store.set(GK + '-guest', { code, t: Date.now() }); const old = SEAL; SEAL = { list: m.list.slice(0, 6) }; if (!old || !AltSealed.on) sealStart(SEAL.list); else if (AltSealed.deck) net.send({ type: 'sdeck', deck: AltSealed.deck }); }
      else if (m.type === 'sready') { if (SEAL) SEAL.hisOk = !!m.on; }
      else if (m.type === 'err') { if (V || SEAL) return flash(m.m); mode = null; try { n.close(); } catch (e) { } net = null; dropGame(GK + '-guest'); joinFail(d.hero || needDeck() ? m.m : 'Choisis un deck jouable : un héros et au moins 30 cartes.'); }   // refusé avant d'avoir commencé : on reste au salon, avec la raison
      else if (m.type === 'full') { mode = null; net = null; joinSeen(); joinFail('Cette partie a déjà deux joueurs.'); }
    }, (st, x) => {
      if (net !== n) return;
      if (st === 'connected') { stopSeek(); joinSeen(); net.send({ type: 'hello', name: myName('Joueur 2'), deck: { hero: d.hero, cards: d.cards, uq: d.uq, art: d.art, sec: d.sec || '' } }); setConn('Connecté' + (x === 'r' ? ' · liaison de secours' : '')); }
      else if (st === 'left') { if (!again()) setConn('Connexion perdue avec l’hôte.'); }
      else if (st === 'error' && again()) return;
      else if (st === 'error') { if (!V && mode === 'guest') { mode = null; if (/introuvable/.test(x)) dropGame(GK + '-guest'); } joinFail(x); setConn('Erreur : ' + x); }
    });
  }

  // ---------- Trouver un adversaire ----------
  let SEEK = null;
  function seekShow(n) {
    const en = LANG === 'en', b = $('bSeek'), t = $('seekTx'); if (!b) return; b.classList.toggle('on', !!SEEK); b.innerHTML = SEEK ? (en ? 'Stop searching' : 'Arrêter la recherche') : '🔍 ' + (en ? 'Find an opponent' : 'Trouver un adversaire');
    t.innerHTML = !SEEK ? (en ? 'No code needed: two players searching get matched. 25 minutes of thinking time each.' : 'Sans code : deux joueurs qui cherchent se retrouvent. 25 minutes de réflexion chacun.')
      : '<span class="spin" aria-hidden="true"></span> ' + (n > 2 ? (en ? n + ' players are searching…' : n + ' joueurs cherchent…') : n === 2 ? (en ? 'Someone is searching too…' : 'Quelqu’un d’autre cherche…') : en ? 'You are the only one searching for now. Keep this page open: the game starts by itself as soon as someone comes.' : 'Tu es seul à chercher pour l’instant. Garde cette page ouverte : la partie se lance toute seule dès que quelqu’un arrive.');
  }
  function stopSeek() { if (!SEEK) return false; const s = SEEK; SEEK = null; s.close(); seekShow(0); return false; }
  function startSeek() {
    if (SEEK) return void stopSeek(); if (!needDeck()) return; $('lobbyMsg').textContent = '';
    const back = () => { if (mode === 'host' && S && !S.players[1]) leave(); };   // l'autre n'est jamais arrivé : retour au salon, la recherche continue
    SEEK = NET.seek({ count: seekShow, host: give => { ping(); startHost({ give }); }, join: c => { ping(); startJoin(c, 1); }, fail: back, down: () => { $('seekTx').textContent = LANG === 'en' ? 'The search is unreachable for now: try again in a moment.' : 'Recherche injoignable pour l’instant : réessaie dans un moment.'; } });
    if (!SEEK) { $('seekTx').textContent = LANG === 'en' ? 'The search is unreachable for now.' : 'Recherche injoignable pour l’instant.'; return; } seekShow(1);
  }
  // Prévenir celui qui attend dans un autre onglet ou qui a posé son téléphone
  function ping() { try { SFX.die(); } catch (e) { } try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) { } if (document.hidden) { const t = document.title; document.title = '● ' + (LANG === 'en' ? 'Opponent found!' : 'Adversaire trouvé !'); const f = () => { if (!document.hidden) { document.title = t; document.removeEventListener('visibilitychange', f); } }; document.addEventListener('visibilitychange', f); } }

  window.AltStartTuto = () => startSolo(true);
  function startSolo(tuto) {
    stopSeek();
    if (tuto === true) { const s0 = STARTERS[0]; if (s0) { const sel = $('pdeck'); if (sel) sel.value = s0.id; } }
    const a = needDeck(true); if (!a) return; const b0 = getDeck($('sdeck').value), b = deckOK(b0) ? b0 : (deckOK(a) ? a : starterDeck());
    const vsAI = !$('soloAI') || $('soloAI').checked;
    ROGUE = null; TUTG = tuto === true; GCODE = ''; mode = vsAI ? 'ai' : 'solo'; AIL = TUTG ? 0 : AILV; me = 0; decksUsed = [a, b]; addArt(a.art); addArt(b.art); names = [myName('Joueur 1'), vsAI ? 'Ordinateur' : 'Joueur 2'];
    S = E.newGame({}); E.addPlayer(S, 0, names[0], a, DB); E.addPlayer(S, 1, names[1], b, DB); E.advance(S, DB);
    if (!vsAI) $('bSwitch').classList.remove('hidden'); else $('bSwitch').classList.add('hidden'); setConn(vsAI ? 'Contre l’ordinateur' : 'Partie d’essai');
    showGame(); push();
  }
  // Accroche pour le mode Aventure (roguelike) : lance une partie contre l'IA avec deux decks donnés
  let ROGUE = null, FOEB = null, HOSTF = '';
  // Aventure : ce que chaque camp a en plus au départ (adversaire : menace ; moi : bénédictions, rencontres), donné une fois la mise en place terminée
  function foeBonus() { if (!FOEB || FOEB.done || !ROGUE || !S || S.phase === 'SETUP') return; FOEB.done = true; const en = LANG === 'en';
    const give = (p, b, t) => { const X = S.players[p]; if (!X || !b || !(b.mana | 0 || b.cards | 0)) return;
      for (let k = 0; k < (b.mana | 0) && X.deck.length; k++) X.mana.push({ id: X.deck.shift(), ex: false });
      for (let k = 0; k < (b.cards | 0) && X.deck.length; k++) X.hand.push(X.deck.shift());
      const w = [b.mana ? '+' + b.mana + (en ? ' Mana Orb' + (b.mana > 1 ? 's' : '') : ' Orbe' + (b.mana > 1 ? 's' : '') + ' de mana') : '', b.cards ? '+' + b.cards + (en ? ' card' + (b.cards > 1 ? 's' : '') + ' in hand' : ' carte' + (b.cards > 1 ? 's' : '') + ' en main') : ''].filter(Boolean).join(', ');
      S.log.push({ d: S.day, m: t + w + '.' }); };
    give(1, FOEB, en ? '⚔️ Opponent’s edge: ' : '⚔️ Avantage de l’adversaire : '); give(0, FOEB.mine, en ? '✨ You start with ' : '✨ Tu commences avec '); }
  window.AltPlay = { get DB() { return DB; }, get STARTERS() { return STARTERS; }, E, get LANG() { return LANG; }, cardImg: ref => imgOld({ ref, id: 'rg' }),
    start(a, b, na, nb, onEnd, foeBonus) { ROGUE = onEnd; TUTG = false; ADV = foeBonus && foeBonus.adv || null; FOELV = foeBonus && foeBonus.lv != null ? foeBonus.lv : 1; { const m = foeBonus && foeBonus.mine || {}; FOEB = foeBonus && (foeBonus.mana || foeBonus.cards || m.mana || m.cards) ? { mana: foeBonus.mana | 0, cards: foeBonus.cards | 0, mine: { mana: m.mana | 0, cards: m.cards | 0 }, done: false } : null; } mode = 'ai'; me = 0; decksUsed = [a, b]; addArt(a.art); addArt(b.art); names = [na, nb]; for (const d of [a, b]) for (const c of Object.values(d.uq || {})) DB[c.r] = c;
      S = E.newGame({}); E.addPlayer(S, 0, na, a, DB); E.addPlayer(S, 1, nb, b, DB); E.advance(S, DB); sel = null; hist = []; $('bSwitch').classList.add('hidden'); setConn('Aventure'); showGame(); push(); },
    // Combat d'Aventure gardé en cours de route
    saved: (slot = '') => { const g = savedGame(GK + '-adv' + slot); return g && g.adv ? g.adv : null; }, resume: (onEnd, slot = '') => resumeGame(GK + '-adv' + slot, onEnd),
    // Combat terminé dont la page a été fermée avant « Continuer »
    ended: (slot = '') => store.get(GK + '-fin' + slot, null), endSeen: (slot = '') => { try { localStorage.removeItem(GK + '-fin' + slot); } catch (e) { } },
    get busy() { return !!V && mode; }, get inRun() { return !!ROGUE; }, leave: () => leave(), stopSeek: () => stopSeek(), relist: () => renderResume(), flash: (m, ok) => flash(m, ok) };
  function rematch() {
    if (mode === 'guest') { net.send({ type: 'rematch' }); return; }
    if (!decksUsed[1]) return; if (BO && Math.max(...BO.w) * 2 > BO.n) BO.w = [0, 0]; if (CLK) CLK = { max: CLK.max, left: [CLK.max, CLK.max], on: [false, false], t: Date.now() };
    S = E.newGame({}); E.addPlayer(S, 0, names[0], decksUsed[0], DB); E.addPlayer(S, 1, names[1], decksUsed[1], DB); E.advance(S, DB); sel = null; hist = []; push();
  }

  // ---------- Partie en cours, gardée sur l'appareil ----------
  // Un téléphone recharge souvent la page quand on change d'appli : la partie est notée à chaque action, et se reprend là où elle en était
  const GK = 'alt-bi-game'; let GCODE = '', TUTG = false, ADV = null;
  const gkey = () => GK + (ROGUE ? '-adv' + (ADV && ADV.slot || '') : ''), dropGame = k => { try { localStorage.removeItem(k || gkey()); } catch (e) { } };
  function keepGame() {
    if (TUTG || !S || !['ai', 'solo', 'host'].includes(mode) || !S.players[1]) return; if (S.step === 'END') { dropGame(); if (ROGUE && ADV) store.set(GK + '-fin' + (ADV.slot || ''), { adv: ADV, won: S.winner === me, day: S.day }); return; }
    const uq = {}; for (const id in S.cards) { const r = S.cards[id].ref, d = DB[r]; if (d && (d.u || d.pw) && !uq[r]) { uq[r] = {}; for (const k in d) if (k[0] !== '_') uq[r][k] = d[k]; } }
    store.set(gkey(), { v: 1, t: Date.now(), mode, me, names, S, uq, decks: decksUsed, art: ART, ail: AIL, lv: FOELV, bonus: FOEB, code: GCODE, fmt: HOSTF, clk: mode === 'host' ? CLK : null, bo: mode === 'host' ? BO : null, adv: ROGUE ? ADV : null });
  }
  function savedGame(k) { const g = store.get(k, null); return g && g.v === 1 && g.S && g.S.players && g.S.players[1] && Date.now() - g.t < 4 * 864e5 ? g : null; }
  function resumeGame(k, onEnd) {
    stopSeek();
    const g = savedGame(k); if (!g) { renderResume(); return false; }
    try {
      for (const c of Object.values(g.uq || {})) if (/^ALT_[A-Z0-9]+_[AB]_[A-Z]{2}_\d+_(U_\d+|C[+A-Za-z]+)$/.test(c.r || '')) DB[c.r] = c;
      ROGUE = onEnd || null; ADV = g.adv; FOELV = g.lv; FOEB = g.bonus; AIL = g.ail; HOSTF = g.fmt || ''; CLK = g.clk ? Object.assign(g.clk, { t: Date.now() }) : null; BO = g.bo || null; GCODE = g.code || ''; TUTG = false; mode = g.mode; me = g.me; names = g.names; decksUsed = g.decks; addArt(g.art); S = g.S; V = null; sel = null; hist = []; FR = []; pick = new Set(); keep = { R: new Set(), L: new Set() };
      $('bSwitch').classList.toggle('hidden', mode !== 'solo'); setConn(ROGUE ? 'Aventure' : mode === 'ai' ? 'Contre l’ordinateur' : mode === 'solo' ? 'Partie d’essai' : 'En attente de l’adversaire…');
      if (mode === 'host') openHost(GCODE, 8); showGame(); push(); return true;
    } catch (e) { console.warn('reprise', e); dropGame(k); leave(); flash('Cette partie ne peut plus être reprise.'); return false; }
  }
  // Retour au salon : la partie reste gardée (en ligne aussi, avec le même code)
  function leave() {
    clearTimeout(aiT); clearTimeout(RJT); if (SEQ) { clearTimeout(SEQ.t); SEQ = null; } document.body.removeAttribute('data-seq'); document.body.classList.remove('sideopen', 'mixview', 'rsvview', 'arrows', 'lost');
    waitBox(); if (SEAL) { SEAL = null; AltSealed.close(); $('rogue').classList.add('hidden'); document.body.classList.remove('rgon'); }
    const n = net, adv = ROGUE && ADV; net = null; mode = null; S = null; V = null; sel = null; ASKM = null; ROGUE = null; hist = []; FR = []; if (n) try { n.close(); } catch (e) { }
    delete document.body.dataset.foe; $('game').classList.add('hidden'); if (adv && window.AltRogue) return AltRogue.screen();   // l'Aventure revient à sa carte
    $('lobby').classList.remove('hidden'); $('lobbyMsg').innerHTML = ''; window.scrollTo(0, 0); renderResume(); const sb = $('statsBox'); if (sb) sb.innerHTML = statsHtml();
  }
  let JOIN = '';   // arrivé par un lien d'invitation : un grand bouton pour rejoindre, tout en haut
  const joinSeen = () => { JOIN = ''; if (/[?&]join=/.test(location.search)) history.replaceState(null, '', location.pathname); };
  function renderResume() {
    const box = $('resumeBox'); if (!box) return; const en = LANG === 'en', day = g => (en ? 'Day ' : 'Jour ') + Math.max(1, g.S.day), row = (k, t, s) => '<div class="rsm"><button type="button" class="pri" data-resume="' + k + '"><b>▶ ' + t + '</b><small>' + esc(s) + '</small></button><button type="button" data-resumex="' + k + '" aria-label="' + (en ? 'Forget this game' : 'Oublier cette partie') + '">✕</button></div>';
    let h = ''; const g = savedGame(GK), q = store.get(GK + '-guest', null);
    if (JOIN && !(q && q.code === JOIN)) h += row('join', en ? 'Join the game' : 'Rejoindre la partie', 'Code ' + JOIN + (en ? ' · with the deck selected below' : ' · avec le deck choisi ci-dessous'));
    for (const sl of ['', '-jour']) { const a = savedGame(GK + '-adv' + sl); if (a && a.adv && window.AltRogue && AltRogue.canResume(a.adv, sl)) h += row(GK + '-adv' + sl, sl ? (en ? 'Resume your daily adventure' : 'Reprendre l’aventure du jour') : en ? 'Resume your Adventure fight' : 'Reprendre ton combat d’Aventure', (en ? 'Step ' : 'Étape ') + (a.adv.i + 1) + ' · ' + day(a) + ' · ' + (en ? 'vs ' : 'contre ') + pn(a.names[1])); }
    if (g) h += row(GK, en ? 'Resume your game' : 'Reprendre ta partie', day(g) + ' · ' + (g.mode === 'ai' ? (en ? 'vs the computer' : 'contre l’ordinateur') : g.mode === 'solo' ? (en ? 'both sides' : 'les deux côtés') : (en ? 'online vs ' : 'en ligne contre ') + pn(g.names[1]) + ' · code ' + g.code));
    const sl0 = store.get(GK + '-seal', null); if (sl0 && sl0.code && sl0.name && Date.now() - sl0.t < 6 * 36e5) h += row(GK + '-seal', en ? 'Resume your sealed game' : 'Reprendre ton scellé', (en ? 'vs ' : 'contre ') + pn(sl0.name) + ' · code ' + sl0.code);
    if (q && q.code && Date.now() - q.t < 864e5) h += row(GK + '-guest', en ? 'Go back to your online game' : 'Revenir dans ta partie en ligne', 'Code ' + q.code);
    box.innerHTML = h; box.hidden = !h;
  }
  let hist = [];
  let FR = [];   // étapes de la dernière action (carte posée, Crépuscule, Nuit, Matin), montrées une par une
  // Ce que joue l'adversaire et qui ne se verrait pas sur la table (sort, Permanent, capacité) est montré en grand avant l'effet, puis sa cible est entourée
  function foretell(p, a, snap) {
    if (!(SPD || mode === 'host') || mode === 'solo') return []; const P = S.players[p]; if (!P) return [];
    if (a.type === 'choose') { const id = a.target; return typeof id === 'string' && S.cards[id] && S.players.some(X => X && (X.reserve.includes(id) || X.lm.includes(id) || X.exp.H.includes(id) || X.exp.C.includes(id))) ? [{ l: 'aim', x: { p, id }, s: snap }] : []; }
    const k = a.type === 'play' ? 'play' : a.type === 'support' || (a.type === 'tap' && a.s === 'e') ? 'sup' : a.type === 'tap' || a.type === 'heroT' ? 'tap' : ''; if (!k) return [];
    const id = a.id || P.hero, c = S.cards[id], d = c && DB[c.ref]; if (!d || c.tok || (k === 'play' && d.t === 'CHARACTER')) return [];
    return [{ l: 'cast', x: { p, ref: c.ref, k: k === 'play' ? (d.t === 'SPELL' ? 'spell' : 'perm') : id === P.hero ? 'hero' : k }, s: snap }];
  }
  function applyAct(p, a) { const snap = JSON.stringify(S), fr = foretell(p, a, snap); E.onStep = (s, l, x) => { if (s !== S) return; if (l === 'dusk') raceNote(s, (x && x.moves) || {}); if (SPD || mode === 'host') fr.push({ l, x, s: JSON.stringify(s) }); };
    let err; try { err = E.act(S, p, a, DB); } finally { E.onStep = null; }
    if (!err) { FR.push(...fr); hist.push({ s: snap, by: p }); if (hist.length > 40) hist.shift(); } return err; }
  function undo(p) {
    const last = hist[hist.length - 1]; if (!last) return 'Rien à annuler.';
    if (mode === 'ai') { while (hist.length && hist[hist.length - 1].by !== p) hist.pop(); const l = hist.pop(); if (!l) return 'Rien à annuler.'; S = JSON.parse(l.s); S.log.push({ d: S.day, m: S.players[p].name + ' annule sa dernière action.' }); return null; }
    if (mode !== 'solo' && last.by !== p) return 'La dernière action est celle de l’adversaire : il doit l’annuler lui-même.';
    hist.pop(); S = JSON.parse(last.s); S.log.push({ d: S.day, m: (S.players[p] ? S.players[p].name : '?') + ' annule sa dernière action.' }); return null;
  }
  function dispatch(a) {
    if (mode === 'guest') { net.send({ type: 'act', a }); return; }
    const err = applyAct(me, a); if (err) flash(err); push();
  }
  // ---------- Minuteur et meilleur des trois : réglés et tenus par celui qui crée la partie ----------
  // CLK : temps de réflexion restant de chacun (ms), qui le dépense en ce moment, et depuis quand. BO : manches gagnées
  let CLK = null, BO = null;
  function onClock() { const P = S.players; if (!P[1] || S.step === 'END') return [false, false]; const c = S.choices && S.choices[0]; if (c) return [c.p === 0, c.p === 1]; if (S.step === 'AFTERNOON') return [S.turn === 0, S.turn === 1]; return [0, 1].map(p => !S.ready[p] && (S.step !== 'CLEANUP' || P[p].reserve.length > P[p].rl || P[p].lm.length > P[p].ll)); }
  function clockTick() {
    if (!CLK || !S || mode !== 'host') return; const n = Date.now(); [0, 1].forEach(p => { if (CLK.on[p]) CLK.left[p] = Math.max(0, CLK.left[p] - (n - CLK.t)); }); CLK.t = n; CLK.on = onClock();
    const out = [0, 1].find(p => S.players[p] && S.step !== 'END' && CLK.left[p] <= 0); if (out != null) { S.winner = 1 - out; S.step = 'END'; S.choices = []; S.log.push({ d: S.day, m: S.players[out].name + ' n’a plus de temps : ' + S.players[1 - out].name + ' gagne la partie.' }); return true; }
  }
  setInterval(() => { if (CLK && mode === 'host' && S && S.players[1] && S.step !== 'END' && clockTick()) push(); }, 1000);
  const clkTxt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // Le compte à rebours affiché tourne tout seul entre deux nouvelles de l'hôte
  function clkShow() { const x = V && V.x && V.x.clk; document.querySelectorAll('#game .clk').forEach(e => { if (!x) return; const p = +e.dataset.p, ms = Math.max(0, x.left[p] - (x.on[p] && V.step !== 'END' ? Date.now() - V.xt : 0)); e.textContent = clkTxt(ms); e.classList.toggle('run', !!x.on[p]); e.classList.toggle('low', ms < 120000); }); }
  setInterval(clkShow, 500);
  function extras(v) { v.x = { clk: CLK && { left: CLK.left.slice(), on: CLK.on.slice() }, bo: BO && { n: BO.n, w: BO.w.slice() } }; v.xt = Date.now(); return v; }
  function push() {
    foeBonus(); if (mode === 'host') { clockTick(); if (S.step === 'END' && BO && !S.counted && S.winner != null) { S.counted = 1; BO.w[S.winner]++; } } keepGame(); const fr = FR; FR = [];
    const mk = q => fr.map(f => { const s = JSON.parse(f.s); s.choices = []; const v = E.view(s, q); v.log = v.log.slice(-80); return { l: f.l, x: f.x, v }; });
    if (mode === 'host' && net && S.players[1]) { const uq = {}; for (const k in DB) if (DB[k].u) uq[k] = DB[k]; net.send({ type: 'state', v: extras(E.view(S, 1)), uq, art: ART, seq: mk(1) }); }
    present(mk(me), mode === 'host' ? extras(E.view(S, me)) : E.view(S, me));
  }
  // Montre les étapes l'une après l'autre (carte posée → effets ; Crépuscule → Nuit → Matin), puis l'état final. Un clic n'importe où passe à la suite.
  let SEQ = null;
  const sigV = v => JSON.stringify([v.players.map(X => X && [X.hand, X.reserve, X.lm, X.discard.length, X.exp, X.pos, X.mana.length, X.asc]), Object.values(v.cards).map(c => [c.boost, c.ex, c.fleeting, c.anchored, c.asleep, c.completed, c.ctr])]);
  const STEPMS = { play: 620, dusk: 1500, night: 1150, morning: 500, cast: 1900, aim: 800 };
  function present(frames, fin) {
    if (SEQ) { clearTimeout(SEQ.t); SEQ = null; }
    const L = !SPD || document.hidden || !fin || !Array.isArray(frames) ? [] : frames.filter(f => f && f.v);
    // une étape qui ne montre rien de nouveau par rapport à la suivante est sautée (sauf le Crépuscule et la Nuit)
    const K = L.filter((f, i) => { if (f.l === 'dusk' || f.l === 'night') return true; if (f.l === 'cast' || f.l === 'aim') return !!f.x && f.x.p !== me; if (f.l === 'morning') return false; const n = L[i + 1] ? L[i + 1].v : fin; return sigV(f.v) !== sigV(n); });
    const end = () => { SEQ = null; announce(null); document.body.removeAttribute('data-seq'); V = fin; render(); if (mode === 'ai') aiTick(); };
    if (!K.length) { end(); return; }
    clearTimeout(aiT); SEQ = { end };
    const go = i => { if (!K[i]) { end(); return; } V = K[i].v; SEQ.l = K[i].l; SEQ.x = K[i].x; document.body.dataset.seq = K[i].l; render(); announce(K[i]); SEQ.t = setTimeout(() => go(i + 1), STEPMS[K[i].l] * AS()); };
    go(0);
  }
  // La carte adverse en grand au milieu de la table, ou un cercle rouge autour de sa cible
  function announce(f) {
    document.querySelectorAll('#game .aimed').forEach(e => e.classList.remove('aimed')); const o = $('cast'); if (o) { o.id = ''; o.classList.add('out'); setTimeout(() => o.remove(), 260 * AS()); }
    if (!f || !f.x) return; const x = f.x, en = LANG === 'en';
    if (f.l === 'aim') { document.querySelectorAll('#game .c[data-id="' + x.id + '"]').forEach(e => e.classList.add('aimed')); return; }
    if (f.l !== 'cast' || !DB[x.ref]) return; const X = V.players[x.p], T = { spell: ['joue un sort', 'plays a spell'], perm: ['joue un Permanent', 'plays a Permanent'], sup: ['utilise un Soutien', 'uses a Support ability'], tap: ['utilise une capacité', 'uses an ability'], hero: ['utilise son héros', 'uses their hero'] }[x.k] || ['', ''];
    const b = document.createElement('div'); b.id = 'cast'; b.className = 'castb'; b.dataset.noi18n = ''; b.innerHTML = '<div class="castc">' + zoomHtml({ ref: x.ref }) + '</div><span><b>' + esc(X ? X.name : '') + '</b> ' + T[en ? 1 : 0] + '</span>'; $('game').appendChild(b);
  }
  function skipSeq() { if (!SEQ) return false; clearTimeout(SEQ.t); SEQ.end(); return true; }
  // Niveau de l'ordinateur en partie libre (0 Facile, 1 Normal, 2 Difficile), choisi au salon ; le tutoriel reste au plus facile, l'Aventure fixe le sien
  let AILV = 1, AIL = 1, FOELV = 1; try { const x = localStorage.getItem('alt-bi-ailv'); if (/^[012]$/.test(x || '')) AILV = +x; } catch (_) {}
  document.querySelectorAll('input[name=ailv]').forEach(r => { r.checked = +r.value === AILV; r.addEventListener('change', () => { if (!r.checked) return; AILV = +r.value; try { localStorage.setItem('alt-bi-ailv', AILV); } catch (_) {} }); });
  let aiT = null;
  // Vitesse du jeu : ×1, ×1.5, ×2 ou 0 = sans animation (les effets d'ambiance, eux, ne changent pas)
  let SPD = +(localStorage.getItem('alt-bi-speed') || 1) || 0;
  const AS = () => SPD ? 1 / SPD : 0;
  function applySpd() { const r = document.documentElement; r.style.setProperty('--as', SPD ? (1 / SPD).toFixed(3) : '0.001'); document.body.classList.toggle('noanim', !SPD); document.querySelectorAll('[data-spd]').forEach(b => b.classList.toggle('on', +b.dataset.spd === SPD)); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-spd]'); if (!b) return; SPD = +b.dataset.spd; try { localStorage.setItem('alt-bi-speed', SPD); } catch (_) {} applySpd(); });
  document.addEventListener('DOMContentLoaded', applySpd); setTimeout(applySpd, 0);
  function aiTick() {
    clearTimeout(aiT); if (!window.AlteredAI || mode !== 'ai') return;
    if (!(S.choices.length ? S.choices[0].p === 1 : S.step === 'AFTERNOON' ? S.turn === 1 : S.winner == null)) return;
    // Il réfléchit après l'arrivée des cartes (l'animation n'est jamais coupée), puis joue au même rythme qu'avant
    const t0 = Date.now(), w = SPD ? 520 * AS() : 40;
    aiT = setTimeout(() => { if (mode !== 'ai') return; const b = AlteredAI.next(S, 1, DB, { lv: ROGUE ? FOELV : AIL }); if (!b) return;
      aiT = setTimeout(() => { if (mode !== 'ai') return; const err = applyAct(1, b); if (err) { console.warn('IA', err, b); if (b.type === 'play') applyAct(1, { type: 'pass' }); } push(); }, Math.max(0, (SPD ? Math.round((b.type === 'play' ? 1400 : 750) * AS()) : 60) - (Date.now() - t0))); }, w);
  }
  function showGame(quiet) { $('lobby').classList.add('hidden'); $('game').classList.remove('hidden'); if (!V && S) V = E.view(S, me); if (!quiet) render(); preload(); }
  // Images des decks chargées d'avance : une carte piochée ou posée s'affiche tout de suite
  let PREL = null;
  function preload() { if (PREL || !V) return; PREL = 1; const refs = new Set(); for (const d of mode === 'ai' || mode === 'solo' ? decksUsed : [decksUsed[me]]) if (d) { refs.add(d.hero); Object.keys(d.cards || {}).forEach(r => refs.add(r)); }
    const L = [...refs].filter(r => DB[r]).map(r => IMG(DB[r].u ? uqBase(AltUniques.familyOf(r), DB[r].f, DB) : r)).concat(['img/ui/scan/cardback.webp']); let i = 0; const nx = () => { const u = L[i++]; if (!u) { setTimeout(() => PREL = null, 1000); return; } const m = new Image(); m.onload = m.onerror = nx; m.src = u; }; for (let k = 0; k < 4; k++) nx(); }
  // Une connexion perdue se voit aussi sur téléphone (bandeau en haut de la table)
  function setConn(t) { if (SEAL && AltSealed.on && t !== $('conn').textContent && /^(Connexion perdue|Adversaire (dé)?connecté|Connecté)/.test(t)) flash(t, /^(Adversaire connecté|Connecté)/.test(t)); $('conn').textContent = t; document.body.classList.toggle('lost', /^(Connexion perdue|Adversaire déconnecté|Partie reprise)/.test(t)); }
  // Petit message au-dessus de la zone de jeu (« Pas assez de mana »…)
  let flashT; function flash(m, ok) { let t = $('toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = LANG === 'en' ? LG.tr(m) : m; t.classList.remove('on'); t.classList.toggle('ok', !!ok); void t.offsetWidth; t.classList.add('on'); clearTimeout(flashT); flashT = setTimeout(() => t.classList.remove('on'), 2600); }

  // ---------- Rendu ----------
  let TOKENS = [];
  fetch('tokens.json').then(r => r.json()).then(t => { TOKENS = Array.isArray(t) ? t : []; }).catch(() => { });
  const tokName = n => { const t = TOKENS.find(x => x.en.toLowerCase() === String(n).toLowerCase()), k = t ? null : E.tokFiche(n); return t ? (LANG === 'en' ? t.en : t.fr) : k ? (LANG === 'en' ? k.en : k.n) : n; };
  // Noms de jetons : le moteur les garde en anglais, on les affiche dans la langue choisie
  const tokTx = t => LANG === 'en' ? t : TOKENS.reduce((m, x) => m.includes(x.en) ? m.split(x.en).join(x.fr) : m, String(t)).replace(/\bAerolith\b/g, 'Aérolithe').replace(/\bManaseed\b/g, 'Graine de Mana');
  const card = id => V.cards[id];
  const data = c => c && (c.tok ? null : DB[c.ref]);
  const LMREF = { aerolith: 'ALT_CYCLONE_B_NE_03_C', manaseed: 'ALT_DUSTER_B_NE_04_C' };
  const tokRef = n => { const k = String(n).toLowerCase(); if (LMREF[k]) return LMREF[k]; const t = TOKENS.find(x => x.en.toLowerCase() === k); return t && t.r; };
  // Jeton Signature d'un héros (set 7) : pas d'image officielle, on la compose avec l'illustration du héros
  const sigHero = f => Object.keys(DB).find(r => DB[r].t === 'HERO' && DB[r].f === f && DB[r].s === 'FUGUE');
  function sigCard(d, big) { const h = sigHero(d.f), sy = (LANG === 'en' ? d.ste : d.st.map(x => LG.subFr(String(x).toLowerCase()))).join(' · ');
    return '<span class="sigc' + (big ? ' big' : '') + '" style="--fc:' + (FC[d.f] || '#555') + (h ? ';--art:url(\'' + esc(IMG(h, big)) + '\')' : '') + '"><b class="sgc">' + d.rc + '</b><b class="sgn">' + esc(NM(d)) + '</b><span class="sgt"><i>' + esc((LANG === 'en' ? 'Token' : 'Jeton') + ' · ' + sy) + '</i>' + LG.rich(TX(d)) + '</span><span class="sgp">' + d.p.map((x, i) => '<b class="p' + 'FMW'[i] + '">' + esc(x) + '</b>').join('') + '</span></span>'; }
  function img(c) {
    if (!c.tok && DB[c.ref] && DB[c.ref].sig) return sigCard(DB[c.ref]);
    if (c.tok) { const r = tokRef(c.tok.n); if (r) return '<img draggable="false" alt="' + esc(tokName(c.tok.n)) + '" src="img/tok/' + r + '_' + LANG + '.webp">' + (c.tok.p ? '<span class="tokst">' + c.tok.p.join('/') + '</span>' : ''); }
    return imgOld(c);
  }
  function uqOverlay(c) { return AltUniques.overlay(c, LANG); }
  function uqBase(fam,f,MAP){const r1=fam+'_R1',r2=fam+'_R2';if(MAP[r2]&&MAP[r2].f===f)return r2;if(MAP[r1])return r1;return fam+'_C'}
    function imgOld(c) { return c.tok ? '<div class="tok"><b>' + esc(tokName(c.tok.n)) + '</b><span>' + (c.tok.p || []).join(' / ') + '</span><span class="note">jeton</span></div>' : ((DB[c.ref] && DB[c.ref].u) ? '<span class="uqw"><img draggable="false" alt="' + esc(NM(DB[c.ref])) + '" src="img/' + LANG + '/' + encodeURIComponent(uqBase(AltUniques.familyOf(c.ref), DB[c.ref].f, DB)) + '.webp">' + uqOverlay(DB[c.ref]) + '</span><span class="uqtag">U</span>' : '<img draggable="false" alt="' + esc(NM(DB[c.ref])) + '" src="' + IMG(c.ref) + '">'); }
  const CH = () => V && V.choices && V.choices[0];
  // C'est le moteur qui dit si une carte est une cible permise : l'interface et les règles ne peuvent pas se contredire
  function isTarget(id) {
    const ch = CH(); if (!ch || ch.p !== me || (ch.kind !== 'flt' && ch.kind !== 'pick') || !card(id)) return false;
    try { return E.canTarget(V, ch, id, DB) === null; } catch (e) { return false; }
  }
  // Mots-clés donnés par une autre carte : une pastille sur celle qui les reçoit, et leur origine quand on la voit en grand
  let GKW = {};
  const KWN = { tough: ['Coriace ', 'Tough '], defender: ['Défenseur', 'Defender'], eternal: ['Éternel', 'Eternal'], seasoned: ['Aguerri', 'Seasoned'], gigantic: ['Gigantesque', 'Gigantic'] };
  const KWS = { tough: ['C', 'T'], defender: ['Déf.', 'Def.'], eternal: ['Ét.', 'Et.'], seasoned: ['Ag.', 'Se.'], gigantic: ['Gig.', 'Gig.'] };   // version courte, quand les cartes se chevauchent
  const kwLab = (x, s) => ((s ? KWS : KWN)[x.w] || [x.w, x.w])[LANG === 'en' ? 1 : 0] + (x.w === 'tough' ? x.n : '');
  // Aventure : la règle en plus d'un héros (pouvoir du boss, mes bénédictions), écrite sous sa carte en grand
  const pwOf = id => { const c = card(id), d = c && !c.tok && DB[c.ref]; return d && d.pw || null; };
  const pwNote = id => { const L = pwOf(id), e = LANG === 'en' ? 1 : 0; return L ? '<div class="zkw zpw" data-noi18n>' + L.map(x => '<span>' + x.ic + ' <b>' + esc(x.t[e]) + '</b> · ' + esc(x.d[e]) + '</span>').join('') + '</div>' : ''; };
  const kwNote = id => pwOf(id) ? pwNote(id) : GKW[id] ? '<div class="zkw" data-noi18n>' + GKW[id].map(x => { const by = [...new Set(x.by.map(b => card(b) ? (card(b).tok ? tokName(card(b).tok.n) : NM(DB[card(b).ref])) : '').filter(Boolean))]; return '<span><b>' + kwLab(x) + '</b> ' + '· ' + (by.length ? esc(by.join(', ')) : LANG === 'en' ? 'for today' : 'pour aujourd’hui') + '</span>'; }).join('') + '</div>' : '';
  let GLOW = new Set();
  function computeGlow() {
    GLOW = new Set(); if (!V) return;
    const key = V.pending === 'dusk' || V.step === 'DUSK' ? 'at dusk' : (V.pending === 'night' || V.step === 'NIGHT') ? 'at night' : (V.step === 'NOON' || V.pending === 'noon' || (V.step === 'AFTERNOON' && !V.played)) ? 'at noon' : null;
    if (!key) return;
    for (const X of V.players) { if (!X) continue; for (const id of [X.hero, ...X.lm, ...X.exp.H, ...X.exp.C, ...X.reserve]) { const c = id && V.cards[id]; const d = c && !c.tok && DB[c.ref]; if (d && ((d.xe || '') + ' ' + (d.ee || '')).toLowerCase().includes(key)) GLOW.add(id); } }
  }
  function cardEl(id) {
    const c = card(id); if (!c) return '<div class="c"><div class="tok">?</div></div>';
    const b = []; if (c.boost) b.push('+' + c.boost); if (c.ctr) for (const [k, v] of Object.entries(c.ctr)) if (v) b.push(v + ' ' + (LANG === 'en' ? k.charAt(0).toUpperCase() + k.slice(1) : E.CTN[k] || k));
    let stats = '';
    { const L = locate(id), d = DB[c.ref] || {}; const isChar = c.tok ? !c.tok.lm : d.t === 'CHARACTER';
      if (L && (L.z === 'exp' || (d.u && isChar))) { const pw = (c.tok ? c.tok.p : d.p) || [], now = L.z === 'exp' && isChar ? E.statsOf(V, id, DB) : null;
        stats = '<div class="pw">' + ['F', 'M', 'W'].map((k, i) => { const base = E.num(pw[i]), v = now ? now[i] : base + (c.boost || 0); return '<b class="p' + k + (v > base ? ' up' : v < base ? ' dn' : '') + (c.asleep ? ' zz' : '') + '">' + v + '</b>'; }).join('') + '</div>'; } }
    const st = []; if (c.fleeting) st.push(['<img src="img/ui/scan/s_fleeting.svg" alt="">', 'Fugace']); if (c.anchored) st.push(['<img src="img/ui/scan/s_anchored.svg" alt="">', 'Ancré']); if (c.asleep) st.push(['<img src="img/ui/scan/s_asleep.svg" alt="">', 'Endormi']); if (c.completed) st.push(['🏅', 'Accomplie']);
    const k = pick.has(id), tossed = keep.R.has(id) || keep.L.has(id);
    const P = V.players[me]; const drag = P && c.owner === me && (P.hand.includes(id) || P.reserve.includes(id));
    const Z = locate(id), tg = isTarget(id), more = tg && CH().kind === 'flt' ? E.toughOf(V, CH(), id, DB) : 0;
    const qk = Z && Z.p === me && ['hero', 'lm', 'exp'].includes(Z.z) && myTurn() && E.quicks(V, me, id, DB).some(q => !q.err && q.auto);
    return '<div class="c' + (c.ex ? ' ex' : '') + (qk ? ' qk' : '') + (sel === id || k ? ' sel' : '') + (tossed ? ' toss' : '') + (tg ? ' tgt' : '') + (GLOW.has(id) ? ' trig' : '') + '" data-id="' + esc(id) + '" data-z="' + (Z ? Z.z + Z.p + (Z.e || '') : '') + '"' + (drag ? ' draggable="true"' : '') + '>' + img(c) + stats + (st.length ? '<div class="st">' + st.map(x => '<i title="' + x[1] + '">' + x[0] + '</i>').join('') + '</div>' : '') + (b.length ? '<div class="bd">' + b.map(x => '<b' + (/^\+/.test(x) ? ' class="bst"' : '') + '>' + esc(x) + '</b>').join('') + '</div>' : '') + (pwOf(id) ? '<div class="kwg pwg" data-noi18n><b>' + pwOf(id).map(x => x.ic).join('') + '</b></div>' : '') + (GKW[id] ? '<div class="kwg" data-noi18n>' + GKW[id].map(x => '<b data-s="' + kwLab(x, 1) + '"><span>' + kwLab(x) + '</span></b>').join('') + '</div>' : '') + (more ? '<span class="tcost" title="' + (LANG === 'en' ? 'Tough: ' + more + ' more mana to target it' : 'Coriace : ' + more + ' mana de plus pour la cibler') + '">+' + more + '</span>' : '') + '</div>';
  }
  // À moi de jouer une carte, rien d'autre en cours
  const myTurn = () => !!(V && V.step === 'AFTERNOON' && V.turn === me && !(V.passed && V.passed[me]) && !CH() && V.winner == null);
  const cardsEl = ids => ids.map(cardEl).join('');
  const PH = { SETUP_MANA: 'Mise en place', MORNING: 'Matin', EXPAND: 'Matin', NOON: 'Midi', AFTERNOON: 'Après-midi', DUSK: 'Crépuscule', NIGHT: 'Nuit', CLEANUP: 'Nuit', END: 'Fin de partie' };
  function manaIcon(X, mine) {
    const r = X.mana.filter(m => !m.ex).length;
    const fcol = FC[(DB[(card(X.hero) || {}).ref] || {}).f] || '#4aa3f0';
    return '<div class="manabox' + (mine ? ' mine' : '') + '" style="--orb:' + fcol + '" title="Mana disponible / total"><div class="manaico"' + (mine ? ' data-manaview="1" title="Voir les cartes en mana"' : '') + '><i class="dots"></i><i class="spk"></i><i class="spk s2"></i><i class="spk s3"></i><i class="spk s4"></i><i class="spk s5"></i><i class="spk s6"></i><i class="streak"></i><b>' + r + '</b><span>/' + X.mana.length + '</span></div>' +
      (mine ? '<div class="orbs">' + X.mana.map((m, i) => '<span class="orb' + (m.ex ? ' ex' : '') + '" data-orb="' + i + '" title="Épuiser / redresser"></span>').join('') + '</div>' : '') + '</div>';
  }
  function totPills(t, terr, winT, base) {
    return ['F', 'M', 'W'].map(k => { const ch = base && base[k] !== t[k]; return '<span class="pill p' + k + (terr.includes(k) ? ' act' : ' off') + (winT.includes(k) ? ' win' : '') + (ch ? ' chg' : '') + '" title="' + TL[k] + (terr.includes(k) ? ' — compte dans la région actuelle' : ' — ne compte pas ici') + '">' + t[k] + (ch ? '<sup class="dl' + (t[k] < base[k] ? ' neg' : '') + '">' + (t[k] > base[k] ? '+' : '') + (t[k] - base[k]) + '</sup>' : '') + '</span>'; }).join('');
  }
  // Aperçu des scores si on joue la carte « id » dans l'expédition « e »
  function previewPlay(id, e) {
    let S; try { S = JSON.parse(JSON.stringify(V)); } catch (x) { return; }
    for (const P of S.players) if (P && P.deck) P.deck = P.deck.filter(d => S.cards[d]);
    if (S.step !== 'AFTERNOON') return; S.turn = me; S.choices = []; S.log = [];
    try { const r = E.act(S, me, { type: 'play', id, e, cost: 0 }, DB); if (typeof r === 'string') return; } catch (x) { return; }
    for (let p = 0; p < 2; p++) for (const ex of ['H', 'C']) {
      const el = document.getElementById('tot-' + p + ex); if (!el || !S.players[p]) continue;
      const X = S.players[p], o = 1 - p, t = E.totals(S, p, ex, DB), ot = E.totals(S, o, ex, DB), b = E.totals(V, p, ex, DB);
      const reg = S.adv[X.pos[ex]]; const terr = reg ? reg.terr : []; const asc = X.asc && X.asc[ex];
      const winT = terr.filter(k => (t[k] > ot[k] || (asc && t[k] === ot[k])) && t[k] > 0);
      if (!el.classList.contains('prev')) el.dataset.orig = el.innerHTML; el.innerHTML = totPills(t, terr, winT, b); el.classList.add('prev');
    }
  }
  // Téléphone : la carte choisie montre tout de suite le total de chacune de mes expéditions si je la joue là
  function phonePreview() {
    if (!MOB() || !sel || !V || !playable(sel) || CH()) return; const c = card(sel), d = c && DB[c.ref]; if (!d || d.t !== 'CHARACTER') return;
    for (const ex of ['H', 'C']) {
      let S; try { S = JSON.parse(JSON.stringify(V)); } catch (x) { return; }
      for (const P of S.players) if (P && P.deck) P.deck = P.deck.filter(q => S.cards[q]); S.turn = me; S.choices = []; S.log = [];
      try { const r = E.act(S, me, { type: 'play', id: sel, e: ex, cost: 0 }, DB); if (typeof r === 'string') continue; } catch (x) { continue; }
      const el = document.getElementById('tot-' + me + ex); if (!el) continue; const X = S.players[me], t = E.totals(S, me, ex, DB), ot = E.totals(S, 1 - me, ex, DB), b = E.totals(V, me, ex, DB), reg = S.adv[X.pos[ex]], terr = reg ? reg.terr : [];
      el.dataset.orig = el.innerHTML; el.innerHTML = totPills(t, terr, terr.filter(k => t[k] > ot[k] && t[k] > 0), b); el.classList.add('prev', 'ph');
    }
  }
  // ---------- Écran de fin ----------
  // À chaque Crépuscule : les régions franchies par chaque camp, et les cartes présentes dans une expédition qui avance (avec ce qu'elles y apportent)
  function raceNote(s, moves) {
    const far = p => s.players[p].pos.H + (s.adv.length - 1 - s.players[p].pos.C), T = { F: 0, M: 1, W: 2 }; (s.race = s.race || []).push([far(0), far(1)]); s.mv = s.mv || {};
    for (const k in moves) { const p = +k[0], e = k[1]; for (const x of ['H', 'C']) for (const id of s.players[p].exp[x]) { const c = s.cards[id]; if (!c || !DB[c.ref] || DB[c.ref].t !== 'CHARACTER' || (x !== e && !E.hasKw(s, id, 'gigantic', DB))) continue; const t = E.statsOf(s, id, DB) || [], v = (moves[k] || []).reduce((a, z) => a + (+t[T[z]] || 0), 0); if (v > 0) { const m = s.mv[p + c.ref] = s.mv[p + c.ref] || [0, 0]; m[0]++; m[1] += v; } } }
  }
  let endOff = false;
  function endScreen() {
    let b = $('endBox'); if (!V || V.step !== 'END' || SEQ) { if (b) b.remove(); if (V && V.step !== 'END') endOff = false; return; } if (b || endOff || V.winner == null) return;
    const en = LANG === 'en', solo = mode === 'solo', w = V.winner, win = solo || w === me, P = V.players[me], O = V.players[1 - me], hero = X => DB[card(X.hero).ref], mix = (c, k) => 'color-mix(in srgb,' + c + ' ' + k + '%,#fff)', cm = FC[hero(P).f], co = FC[hero(O).f];
    const bo = V.x && V.x.bo, boEnd = bo && Math.max(...bo.w) * 2 > bo.n;
    const R = [[0, 0]].concat(V.race || []), n = R.length, W = 300, H = 92, mx = Math.max(4, ...R.flat()), px = i => 12 + i * (W - 24) / Math.max(1, n - 1), py = v => H - 16 - v / mx * (H - 34), last = R[n - 1];
    const line = (k, c, dy) => '<polyline points="' + R.map((r, i) => px(i).toFixed(1) + ',' + (py(r[k]) + dy).toFixed(1)).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' + R.map((r, i) => i ? '<circle cx="' + px(i).toFixed(1) + '" cy="' + (py(r[k]) + dy).toFixed(1) + '" r="3.4" fill="' + c + '"/>' : '').join('');
    const best = Object.entries(V.mv || {}).filter(([k]) => +k[0] === w).sort((a, z) => z[1][0] - a[1][0] || z[1][1] - a[1][1])[0], B = best && best[1][0] > 1 ? DB[best[0].slice(1)] : null;
    b = document.createElement('div'); b.id = 'endBox'; b.className = win ? 'win' : 'lose'; b.dataset.noi18n = '';
    b.innerHTML = '<div class="eb"><div class="ehero"><span class="eray"></span><i style="background-image:url(\'' + IMG(hero(V.players[w]).r, 1) + '\');--fc:' + FC[hero(V.players[w]).f] + '"></i></div><h2>' + (win ? (en ? 'Victory' : 'Victoire') : (en ? 'Defeat' : 'Défaite')) + '</h2>' + (bo ? '<p class="ebo">' + (boEnd ? (win ? (en ? 'You win the match' : 'Tu gagnes le match') : (en ? 'You lose the match' : 'Tu perds le match')) : (en ? 'Best of three' : 'Meilleur des trois')) + ' <b>' + bo.w[me] + ' – ' + bo.w[1 - me] + '</b></p>' : '') + '<p>' + (solo ? esc(pn(V.players[w].name)) : (en ? 'vs ' : 'contre ') + esc(pn(O.name))) + ' · ' + (en ? 'day ' : 'jour ') + V.day + '</p>' +
      (n > 2 ? '<div class="erace"><span><b style="color:' + mix(cm, 55) + '">' + esc(P.name) + ' ' + last[me] + '</b><small>' + (en ? 'regions crossed' : 'régions franchies') + '</small><b style="color:' + mix(co, 55) + '">' + last[1 - me] + ' ' + esc(O.name) + '</b></span><svg viewBox="0 0 ' + W + ' ' + H + '">' + line(1 - me, mix(co, 70), 1.2) + line(me, mix(cm, 70), -1.2) + R.map((r, i) => i ? '<text x="' + px(i).toFixed(1) + '" y="' + (H - 2) + '" text-anchor="middle">' + i + '</text>' : '').join('') + '</svg></div>' : '') +
      (B ? '<div class="emvp"><img alt="" src="' + IMG(B.r, 1) + '"><span><small>' + (en ? 'Card of the match' : 'La carte du match') + '</small><b>' + esc(NM(B)) + '</b><em>' + (en ? best[1][0] + ' moves forward with it' : best[1][0] + ' avancées avec elle') + '</em></span></div>' : '') +
      '<div class="ebt' + (ROGUE ? '' : ' e3') + '"><button data-endv="1">' + (en ? 'Table' : ROGUE ? 'Voir la table' : 'La table') + '</button>' + (ROGUE ? '' : '<button data-do="leave">' + (en ? 'Lobby' : 'Salon') + '</button>') + '<button class="pri" data-do="' + (ROGUE ? 'rogueEnd' : 'rematch') + '">' + (ROGUE ? (en ? 'Continue' : 'Continuer l’aventure') : bo && !boEnd ? (en ? 'Next game' : 'Manche suivante') : (en ? 'Rematch' : 'Revanche')) + '</button></div></div>';
    FX.stop(); $('game').appendChild(b); b.querySelector('[data-endv]').onclick = e => { e.stopPropagation(); endOff = true; b.remove(); };
  }
  function clearPreview() { document.querySelectorAll('.tot.prev').forEach(el => { el.innerHTML = el.dataset.orig || el.innerHTML; el.classList.remove('prev', 'ph'); }); }
  function expRow(p) {
    const X = V.players[p], o = 1 - p, mine = p === me;
    const zone = e => {
      const t = E.totals(V, p, e, DB), ot = V.players[o] ? E.totals(V, o, e, DB) : { F: 0, M: 0, W: 0 };
      const reg = V.adv[X.pos[e]]; const terr = reg ? reg.terr : [];
      const asc = X.asc && X.asc[e];
      // Pendant le Crépuscule on montre les terrains qui viennent de faire avancer l'expédition (elle est déjà dans sa nouvelle région)
      const dusk = SEQ && SEQ.l === 'dusk' && SEQ.x ? SEQ.x.moves || {} : null;
      const winT = V.tie ? [] : dusk ? dusk[p + e] || [] : terr.filter(k => (t[k] > ot[k] || (asc && t[k] === ot[k])) && t[k] > 0);
      const why = winT.length && !V.tie && !dusk && V.players[o] ? E.blocked(V, p, e, DB) : null, blocked = !!why;
      const will = winT.length && !blocked;
      const tot = totPills(t, dusk ? winT : terr, winT);
      const badge = V.tie ? '' : (winT.length && blocked ? '<span class="nowill" title="' + esc(LANG === 'en' ? LG.tr(why) : why) + '" data-noi18n>🛡</span>' : '');
      const adv2 = dusk && dusk[p + e];
      return '<div class="zone exp e' + e + (mine ? ' mine' : '') + (will ? ' willz' : '') + (adv2 ? ' goes' : '') + '"' + (mine ? ' data-drop="' + e + '"' : '') + '><h3 class="xh"><span class="xstats"><span class="tot" id="tot-' + p + e + '">' + tot + '</span>' + badge + (asc ? '<span class="asc" title="Expédition élevée">⇑</span>' : '') + '</span><span class="xname">' + (e === 'H' ? 'Héros' : 'Compagnon') + '</span><span class="xarr"><button class="mini" data-pos="' + p + ',' + e + ',' + (e === 'C' ? 1 : -1) + '" title="' + (e === 'C' ? 'Avancer' : 'Reculer') + ' l’expédition">◀</button><button class="mini" data-pos="' + p + ',' + e + ',' + (e === 'C' ? -1 : 1) + '" title="' + (e === 'C' ? 'Reculer' : 'Avancer') + ' l’expédition">▶</button></span></h3><div class="cards">' + cardsEl(X.exp[e]) + '</div></div>';
    };
    const hn = '<span class="hname" style="--fc:' + (FC[(DB[(card(X.hero) || {}).ref] || {}).f] || 'inherit') + '">' + esc(X.name) + '</span>' + (V.x && V.x.clk ? '<span class="clk" data-p="' + p + '" data-noi18n>' + clkTxt(V.x.clk.left[p]) + '</span>' : '');
    return zone('H') + '<div class="herocol' + (mine ? ' mine' : '') + '">' + (mine ? hn : '') + '<div class="herowrap">' + (X.hero ? cardEl(X.hero) : '') + '<span class="pass' + (V.passed && V.passed[p] ? ' done' : '') + '" title="' + (V.passed && V.passed[p] ? 'A passé : ne joue plus de cartes aujourd’hui' : 'Peut encore jouer des cartes') + '"><img class="pf" src="img/ui/scan/pass_blue.webp" alt=""><img class="pb" src="img/ui/scan/pass_gold.webp" alt=""></span>' + '</div>' + (mine ? '' : hn + '<span class="ofan2">' + backs(X.handCount || 0, 'fback') + '</span>') + '</div>' + zone('C');
  }
  const slots = n => n > 0 ? '<i class="slot"></i>'.repeat(Math.min(n, 4)) : '';
  const backs = (n, cls) => { n = Math.min(n, 12); return Array.from({ length: n }, (x, i) => '<i class="' + cls + '" style="transform:rotate(' + ((i - (n - 1) / 2) * 6) + 'deg)"></i>').join(''); };
  function strip(X, p) {
    const top = X.discard[X.discard.length - 1];
    const res = '<div class="sres" title="Réserve (max ' + X.rl + ')"><span class="lbl">Réserve</span><div class="cards rz">' + (X.reserve.length ? cardsEl(X.reserve) : '') + slots(X.rl - X.reserve.length) + '</div></div>';
    const lm = '<div class="slm" title="Repères (max ' + X.ll + ')"><span class="lbl">Repères</span><div class="cards rz">' + (X.lm.length ? cardsEl(X.lm) : '') + slots(X.ll - X.lm.length) + '</div></div>';
    const disc = '<div class="discz" data-disc="' + p + '" title="Voir la défausse"><span class="lbl">Défausse</span><span class="dico">🗑 ' + X.discard.length + '</span><div class="cards rz dpile">' + (top ? cardEl(top) : '<i class="slot"></i>') + '<b class="dcount">' + X.discard.length + '</b></div></div>';
    const deck = '<div class="deckz"><span class="lbl">Deck</span><span class="dchip" title="Cartes restantes dans le deck"><i></i>' + (X.deckCount || 0) + '</span><div class="deckpile" title="Cartes restantes dans le deck"><b>' + (X.deckCount || 0) + '</b></div></div>';
    const mid = p !== me ? '<div class="ofan" title="Cartes en main de l’adversaire : ' + (X.handCount || 0) + '">' + backs(X.handCount || 0, 'fback') + '</div>' : '<div></div>';
    return '<div class="strip2"><div class="sL">' + deck + res + '</div>' + mid + '<div class="sR">' + lm + disc + '</div></div>';
  }

  const SH = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2 20 5v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z" fill="currentColor"/><path d="M12 6l1.6 3.3 3.6.5-2.6 2.5.6 3.6L12 14.2 8.8 15.9l.6-3.6-2.6-2.5 3.6-.5z" fill="#fff"/></svg>';
  const PAW = '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="11" fill="currentColor"/><g fill="#fff"><ellipse cx="12" cy="15.5" rx="4" ry="3.2"/><circle cx="7" cy="10.5" r="1.8"/><circle cx="10.2" cy="7.5" r="1.8"/><circle cx="13.8" cy="7.5" r="1.8"/><circle cx="17" cy="10.5" r="1.8"/></g></svg>';
  const MK_SCAN = { YZ: 1, MU: 1, OR: 1, AX: 1, BR: 1, LY: 1 };
  function marker(p, e) { const X = V.players[p]; const f = (DB[(card(X.hero) || {}).ref] || {}).f;
    if (MK_SCAN[f]) return '<span class="mk3 ' + (p === me ? 'me' : 'opp') + '" data-k="mk' + p + e + '" title="' + esc(X.name) + ' — expédition ' + (e === 'H' ? 'Héros' : 'Compagnon') + '"><img src="img/ui/scan/m_' + e + '_' + f + '.webp" alt=""' + (e === 'H' ? ' class="mir"' : '') + '><i>' + (p === me ? 'moi' : 'adv') + '</i></span>';
    return '<span class="mk2 ' + (p === me ? 'me' : 'opp') + '" style="color:' + (p === me ? '#22c3d6' : '#e0413a') + '" title="' + esc(X.name) + ' — expédition ' + (e === 'H' ? 'Héros' : 'Compagnon') + '">' + (e === 'H' ? SH : PAW) + '<i>' + (p === me ? 'moi' : 'adv') + '</i></span>'; }
  function arena() {
    const sum = p => { const a = E.totals(V, p, 'H', DB), b = E.totals(V, p, 'C', DB); return { F: a.F + b.F, M: a.M + b.M, W: a.W + b.W }; };
    const A = sum(me), B = sum(1 - me); let a = 0, b = 0; ['F', 'M', 'W'].forEach(t => { if (A[t] > B[t]) a++; else if (B[t] > A[t]) b++; });
    const col = (t) => '<div class="half"><div class="bgs"><span style="background-image:url(img/ui/' + ({ F: 'forest', M: 'mountain', W: 'water' })[t] + '.svg)"></span></div><b class="arn">' + TL[t] + '</b><span class="arv ' + (A[t] > B[t] ? 'me' : B[t] > A[t] ? 'opp' : '') + '">Toi ' + A[t] + ' — ' + B[t] + ' Adv</span></div>';
    return '<div class="advcard" style="grid-column:1/-1"><span class="lab">Arène — départage : la somme de tes deux expéditions par terrain. Tu gagnes ' + a + ' terrain(s), l’adversaire ' + b + '.</span><div class="halves" style="grid-template-columns:1fr 1fr 1fr">' + col('F') + col('M') + col('W') + '</div></div>';
  }
  function track() {
    if (V.tie) return arena();
    // Une région : jetons de l'adversaire en haut, les miens en bas (comme sur BGA)
    const zone = (i, cls) => {
      const r = V.adv[i], top = [], bot = [];
      V.players.forEach((X, p) => { if (!X) return; ['H', 'C'].forEach(e => { if (X.pos[e] === i) (p === me ? bot : top).push(marker(p, e)); }); });
      const here = top.length || bot.length;
      const mkB = r.mk ? '<span class="tmk" title="Marqueur de terrain : ' + TL[r.mk] + '" style="background-image:url(img/ui/' + ({ F: 'forest', M: 'mountain', W: 'water' })[r.mk] + '.svg)"><b class="ter ' + r.mk + '">' + TL[r.mk][0] + '</b></span>' : '';
      return '<div class="reg ' + cls + (here ? ' here' : '') + '" title="' + (r.up ? r.terr.map(t => TL[t]).join(' + ') : 'Région face cachée') + '">' + mkB + '<div class="mko">' + top.join('') + '</div><div class="mkm">' + bot.join('') + '</div></div>';
    };
    const tcard = i => {
      const a = V.adv[i], b = V.adv[i + 1], up = a.up || b.up;
      const singleRight = a.terr.length > 1, key = (singleRight ? b : a).terr[0];
      return '<div class="tcard' + (up ? '' : ' down') + '"><div class="tcimg' + (up && singleRight ? ' flip' : '') + '" style="background-image:url(img/ui/scan/' + (up ? 'card_t_' + key : 'card_back') + '.webp)"></div>' + zone(i, 'L') + zone(i + 1, 'R') + '</div>';
    };
    return '<div class="tcard start"><div class="tcimg" style="background-image:url(img/ui/scan/card_start_H.webp)"></div>' + zone(0, 'S Sh') + '</div>' +
      [1, 3, 5].map(tcard).join('') +
      '<div class="tcard start"><div class="tcimg" style="background-image:url(img/ui/scan/card_start_C.webp)"></div>' + zone(7, 'S Sc') + '</div>';
  }
  // En français, mes propres lignes sont à la deuxième personne (« Tu joues… » et pas « Toi joue… »)
  const TUV = { joue: 'joues', passe: 'passes', pioche: 'pioches', met: 'mets', 'crée': 'crées', commence: 'commences', rejoint: 'rejoins', fait: 'fais', 'défausse': 'défausses', active: 'actives', annule: 'annules', choisit: 'choisis', refuse: 'refuses', lance: 'lances', 'déplace': 'déplaces', paie: 'paies', gagne: 'gagnes', 'mélange': 'mélanges', 'remélange': 'remélanges', 'épuise': 'épuises', redresse: 'redresses', 'révèle': 'révèles', remporte: 'remportes', devient: 'deviens', prend: 'prends', sacrifie: 'sacrifies', reprend: 'reprends', montre: 'montres', 'dépense': 'dépenses', 'prépare': 'prépares', 'reçoit': 'reçois', jouera: 'joueras', garde: 'gardes', perd: 'perds', retourne: 'retournes', termine: 'termines', peut: 'peux', 'échange': 'échanges' };
  function toi(m) { const n = V.players[me] && V.players[me].name; if (!n || LANG === 'en') return m; const E1 = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    m = m.replace(new RegExp('^(\\s*→\\s*|🎲\\s*|[^:]{0,24}: )?' + E1 + ' (ne |se |s’)?([a-zà-ÿ]+)'), (x, a, b, v) => { const w = TUV[v] || (b && v === 'choisit' ? 'choisis' : null) || (v === 'ravitaille' ? 'ravitailles' : null); return w ? (a || '') + (a && !/^\s*→|🎲/.test(a) ? 'tu ' : 'Tu ') + (b ? (b === 'ne ' ? 'ne ' : b === 's’' ? 't’' : 'te ') : '') + w : x; });
    m = m.replace(new RegExp('l’expédition (Héros|Compagnon) de ' + E1 + '(?= )', 'g'), 'ton expédition $1').replace(new RegExp(' (de|chez|à) ' + E1 + '(?=[ .,)]|$)', 'g'), (x, a) => a === 'de' ? ' (toi)' : ' ' + a + ' toi');
    return m.replace(new RegExp(' (sa|son|ses) (main|deck|réserve|défausse|dernière|repères|tour|après-midi|mana)', 'g'), (x, a, b) => /^(\s*→\s*|🎲\s*)?Tu |: tu /.test(m) ? ' ' + ({ sa: 'ta', son: 'ton', ses: 'tes' })[a] + ' ' + b : x); }
  // Une carte (ou un jeton) nommée dans le journal s'ouvre en grand quand on touche son nom
  const refName = k => k[0] === '_' ? tokName(k.slice(1)) : DB[k] ? NM(DB[k]) : '';
  function bigCard(k) {
    const o = $('lgBig'); if (o) o.remove(); if (!k) return; const t = k[0] === '_' && TOKENS.find(x => x.en === k.slice(1)), b = document.createElement('div');
    b.id = 'lgBig'; b.innerHTML = '<div>' + zoomHtml(k[0] === '_' ? { tok: { n: k.slice(1), p: t && t.p } } : { ref: k }) + '</div>'; b.onclick = e => { e.stopPropagation(); b.remove(); }; document.body.appendChild(b);
  }
  function logLine(m, r, o) {
    if (o && o.ci) { const q = LG.ciPara(o.ci, o.bi, LANG === 'en'); if (q) m = m.replace(/( choisit : ).*$/, (x, a) => a + q.replace(/^•\s*/, '').replace(/\{([VMO])\}/g, (y, k) => (LANG === 'en' ? { V: 'Forest', M: 'Mountain', O: 'Ocean' } : { V: 'Forêt', M: 'Montagne', O: 'Océan' })[k]).replace(/\{(\d|X)\}/g, '$1').replace(/[[\]#]|\{[A-Z]\}\s*:?\s*/g, '')); }   // la phrase de la carte, dans ma langue
    let cls = 'lg'; const mine0 = V.players[me] && m.indexOf(V.players[me].name) === 0; m = LANG === 'en' ? LG.tr(m, V.players[me] && V.players[me].name) : toi(m); m = tokTx(m);
    if (/^(Jour|Day) \d+/.test(m)) cls += ' day';
    else if (/^(Matin|Midi|Après-midi|Crépuscule|Nuit|Arène|Fin de partie|Morning|Noon|Afternoon|Dusk|Night|Arena|🏆)/.test(m)) cls += ' phase';
    else if (/^\s*→/.test(m)) cls += ' fx';
    else if (/^🎲/.test(m)) cls += ' dice';
    let t = esc(m); const cd = [];
    for (const [n, k] of (r || []).concat(TOKENS.map(x => '_' + x.en)).map(k => [esc(refName(k)), k]).filter(x => x[0]).sort((a, b) => b[0].length - a[0].length)) if (t.includes(n)) { t = t.split(n).join('\u0001' + cd.length + '\u0001'); cd.push('<b class="lgc" data-lc="' + esc(k) + '" role="button" tabindex="0">' + n + '</b>'); }
    const names = V.players.map((X, p) => X ? [esc(X.name), p] : null).filter(Boolean).sort((a, b) => b[0].length - a[0].length);
    const ph = []; names.forEach(([n, p], i) => { if (!n) return; t = t.split(n).join('\u0000' + i + '\u0000'); ph[i] = '<b class="' + (p === me ? 'who-me' : 'who-op') + '">' + pn(n) + '</b>'; });
    t = t.replace(/\u0000(\d+)\u0000/g, (x, i) => ph[+i]);
    if (/^\s*→/.test(m)) t = t.replace(/^\s*→\s*/, '').replace(/^(<b[^>]*>)?([a-zà-ÿ])/, (x, a, b) => (a || '') + b.toUpperCase());
    t = t.replace(/(\d+) (carte|boost|compteur|mana|terrain)\(s\)/g, (x, n, w) => n + ' ' + w + (+n > 1 && w !== 'mana' ? 's' : '')).replace(/\bredressé\(s\)/g, 'redressé');
    if (LANG !== 'en') t = t.replace(/^(\s*→\s*|🎲\s*)?(Tu)(?= )/, '$1<b class="who-me">$2</b>');
    const mine = mine0, theirs = V.players[1 - me] && m.indexOf(V.players[1 - me].name) === 0;
    t = t.replace(/\u0001(\d+)\u0001/g, (x, i) => cd[+i]);
    if (cls === 'lg') cls += mine ? ' me' : theirs ? ' op' : '';
    return '<div class="' + cls + '"' + (LANG === 'en' ? ' data-noi18n' : '') + '>' + t + '</div>';
  }
  // ---------- Statistiques (enregistrées sur cet appareil) ----------
  let statDone = null;
  function recordStats() {
    if (!V || V.step !== 'END' || V.winner == null || mode === 'solo') return;
    const key = (V.players.map(X => X && X.name).join('|')) + '#' + V.day + '#' + V.log.length; if (statDone === key) return; statDone = key;
    const P = V.players[me], O = V.players[1 - me]; if (!P || !O) return;
    const fac = X => (DB[(card(X.hero) || {}).ref] || {}).f || '?', hero = X => NM(DB[(card(X.hero) || {}).ref] || {}) || '?';
    const st = store.get('alt-bi-stats', { games: [] }); st.games = st.games || [];
    st.games.push({ t: Date.now(), win: V.winner === me, me: fac(P), heroMe: hero(P), deck: (decksUsed[me] || {}).name || hero(P), vs: fac(O), heroVs: hero(O), opp: O.name, days: V.day, adv: ROGUE ? (document.body.dataset.foe || 'n') : undefined });
    if (st.games.length > 500) st.games = st.games.slice(-500);
    store.set('alt-bi-stats', st);
    const C = window.AltCloud; if (C && C.user()) C.addGame(st.games[st.games.length - 1]).then(ok => { if (ok) store.set('alt-bi-stats-sent', st.games.length); });
  }
  function statsHtml() {
    const g = CLOUDGAMES || (store.get('alt-bi-stats', { games: [] }).games || []); if (!g.length) return '<p class="note">Aucune partie en ligne terminée pour l’instant. Les résultats s’enregistreront ici automatiquement.</p>';
    const w = g.filter(x => x.win).length, pct = n => Math.round(100 * n);
    const by = (k) => { const m = {}; g.forEach(x => { const v = x[k]; m[v] = m[v] || [0, 0]; m[v][0]++; if (x.win) m[v][1]++; }); return Object.entries(m).sort((a, b) => b[1][0] - a[1][0]); };
    const row = (lab, n, v, col) => '<tr><td>' + (col ? '<span class="sdot" style="background:' + col + '"></span>' : '') + esc(lab) + '</td><td>' + n + '</td><td>' + v + ' – ' + (n - v) + '</td><td><b>' + pct(v / n) + ' %</b></td></tr>';
    const FN = { AX: 'Axiom', BR: 'Bravos', LY: 'Lyra', MU: 'Muna', OR: 'Ordis', YZ: 'Yzmir' };
    const tbl = (t, rows) => '<h3 class="sth">' + t + '</h3><table class="stt"><tr><th></th><th>Parties</th><th>V – D</th><th>Victoires</th></tr>' + rows + '</table>';
    return '<div class="stsum"><b>' + g.length + '</b> parties · <b>' + w + '</b> victoires · <b>' + (g.length - w) + '</b> défaites · <b>' + pct(w / g.length) + ' %</b></div>' +
      tbl('Avec ma faction', by('me').map(([k, v]) => row(FN[k] || k, v[0], v[1], FC[k])).join('')) +
      tbl('Contre la faction', by('vs').map(([k, v]) => row(FN[k] || k, v[0], v[1], FC[k])).join('')) +
      tbl('Par deck', by('deck').map(([k, v]) => row(k, v[0], v[1])).join('')) +
      '<h3 class="sth">Dernières parties</h3>' + g.slice(-8).reverse().map(x => '<div class="stlast ' + (x.win ? 'w' : 'l') + '">' + (x.win ? 'Victoire' : 'Défaite') + ' · ' + esc(x.heroMe) + ' contre ' + esc(x.heroVs) + ' (' + esc(x.opp) + ') · jour ' + x.days + '</div>').join('');
  }
  // ---------- Glissements : d'où vient une carte qui apparaît, où part une carte qui disparaît ----------
  const FX = window.AltFx, FXS = '#game .main .c[data-id], #hand .c[data-id], #adv .mk3[data-k]';
  let DROP = null, PREZ = {};    // DROP : endroit où une carte vient d'être lâchée ; PREZ : zones avant ce rendu
  const vis = (...L) => { for (const s of L) for (const e of document.querySelectorAll(s)) { const r = e.getBoundingClientRect(); if (r.width > 4 && getComputedStyle(e).visibility !== 'hidden') return r; } return null; };
  const spot = (r, back) => r && { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.max(22, Math.min(r.width, r.height / 1.3944)), back };
  const deckAt = q => { const b = q === me ? '#myStrip' : '#oppStrip'; return spot(vis(b + ' .deckpile', b + ' .dchip'), true); };
  const discAt = q => { const b = q === me ? '#myStrip' : '#oppStrip'; return spot(vis(b + ' .dpile', b + ' .dico')); };
  const oppHandAt = () => spot(vis('.ofan', '.ofan2'), true);
  const zones = () => { const m = {}; for (const id in V.cards) { const L = locate(id); if (L) m[id] = L.z + L.p + (L.e || ''); } V.players.forEach((X, p) => X && X.mana.forEach(o => { if (o && o.id != null && !m[o.id]) m[o.id] = 'mana' + p; })); return m; };
  function flights(before) {
    const now = zones(), old = PREZ; PREZ = now; if (!SPD || !Object.keys(old).length) { FX.stop(); return; }
    FX.run(FXS, before, { ms: 520 * AS(),
      from(id, el) { if (el.dataset.k) return null; const z = now[id] || '', o = old[id], c = V.cards[id]; if (!z || o === z) return null; const q = c.owner;
        if (c.tok) return { pop: 1 }; if (z.startsWith('hero')) return null;
        if (z.startsWith('hand')) return o ? null : deckAt(q);
        if (z.startsWith('reserve') || z.startsWith('discard')) return o ? null : (q !== me && z.startsWith('discard') ? oppHandAt() : deckAt(q));
        return q === me ? deckAt(q) : oppHandAt() || deckAt(q); },
      to(id, a) { if (id.startsWith('mk')) return null; const z = now[id], o = old[id]; if (z === o) return null; const q = +(String(o || '').match(/\d/) || [me])[0];
        if (!z) return /^[ct]/.test(id) && a.el.querySelector('.tokst') ? { x: a.x, y: a.y + 10, w: a.w * .55 } : (q !== me ? oppHandAt() : null);
        if (z.startsWith('discard')) return discAt(+z.slice(7)); if (z.startsWith('deck')) return deckAt(q); return null; } });
  }
  // Rangées de cartes : elles se chevauchent quand il y en a trop, au lieu de passer à la ligne ou de déborder
  function fitRows() {
    const L = [...document.querySelectorAll('#game .zone.exp>.cards, #game .cards.rz:not(.dpile), #hand')].map(r => { const cs = getComputedStyle(r); return { r, n: r.children.length, w: r.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), c: r.children[0] ? r.children[0].offsetWidth : 0 }; });
    for (const { r, n, w, c } of L) { if (n < 2 || !c) { r.style.removeProperty('--g'); r.classList.remove('tight'); continue; }
      const g = Math.min(r.id === 'hand' ? 7 : 5, (w - n * c) / (n - 1)), k = Math.max(g, -(c - (r.id === 'hand' ? (n < 8 ? 30 : 36) : 20))); r.style.setProperty('--g', k.toFixed(1) + 'px'); r.classList.toggle('tight', g < -6); r.classList.toggle('over', g < k - .5); }
    // Téléphone : la languette « Outils et journal » se place au bout de ma ligne de Réserve, sans rien couvrir
    if (MOB()) { const s = document.querySelector('#myStrip .strip2'); if (s) { const b = s.getBoundingClientRect(); document.documentElement.style.setProperty('--tabY', Math.round(b.top + b.height / 2) + 'px'); } }
  }
  let fitT; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => { if (V && !$('game').classList.contains('hidden')) fitRows(); }, 60); });
  // Carte posée en mana : elle file vers la boule de mana de son joueur
  function manaFly(id, p, d, before) { if (!SPD) return; const box = document.querySelector(p === me ? '.manabox.mine .manaico' : '.manabox:not(.mine) .manaico'); if (!box) return; const t = box.getBoundingClientRect(); if (!t.width) return;
    const src = before && before.get(id), oh = !src && p !== me ? oppHandAt() : null; let r, g;
    if (src) { r = { left: src.x - src.w / 2, top: src.y - src.w * .697, width: src.w, height: src.w * 1.3944 }; g = src.el.cloneNode(true); g.classList.remove('sel', 'can'); g.style.visibility = ''; g.removeAttribute('data-id'); }
    else if (oh) { r = { left: oh.x - 30, top: oh.y - 42, width: 60, height: 84 }; g = document.createElement('div'); g.className = 'mflyb'; }
    else return;
    const w = document.createElement('div'); w.className = 'mfly'; w.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; w.appendChild(g); document.body.appendChild(w);
    const dx = t.left + t.width / 2 - (r.left + r.width / 2), dy = t.top + t.height / 2 - (r.top + r.height / 2), ms = 650 * AS();
    const an = w.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx * .55 + 'px,' + (dy * .55 - 30) + 'px) rotate(-12deg) scale(.7)', opacity: 1, offset: .55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(-25deg) scale(.18)', opacity: .15 }], { duration: ms, delay: d * 120 * AS(), easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' });
    an.onfinish = () => { w.remove(); box.classList.remove('mgain'); void box.offsetWidth; box.classList.add('mgain'); }; }
  function render() {
    if (!V) return; clearPreview(); const before = FX.snap(FXS); if (DROP && before.has(DROP.id)) Object.assign(before.get(DROP.id), DROP); DROP = null; { const q = $('rgQuit'); if (q) q.hidden = !ROGUE || V.step === 'END'; }
    const _sy = window.scrollY, _mn = document.querySelector('#game .main'), _mt = _mn ? _mn.scrollTop : 0;
    if (V.step !== lastStep) { pick = new Set(); lastStep = V.step; }
    computeGlow(); try { GKW = E.given(V, DB); } catch (e) { GKW = {}; }
    const P = V.players[me], O = V.players[1 - me];
    const MOOD = { SETUP_MANA: 'morning', MORNING: 'morning', EXPAND: 'morning', NOON: 'noon', AFTERNOON: 'afternoon', DUSK: 'dusk', NIGHT: 'night', CLEANUP: 'night', END: 'night' };
    const ICO = { morning: '🌅', noon: '☀️', afternoon: '🌤️', dusk: '🌇', night: '🌙' };
    const md = MOOD[V.step] || 'noon'; if (document.body.dataset.mood !== md) document.body.dataset.mood = md;
    FX.patch($('phase'), '<span class="mood-ico">' + ICO[md] + '</span>Jour ' + V.day + ' · ' + (PH[V.step] || V.step) + (V.tie ? ' · Arène' : ''));
    { const nm = q => q === me ? (LANG === 'en' ? 'you' : 'toi') : V.players[q].name;
      $('turnInfo').textContent = !O ? 'En attente du deuxième joueur…' : (LANG === 'en' ? 'First player: ' : 'Premier joueur : ') + nm(V.first) + (CH() && CH().p === me && !MOB() ? (LANG === 'en' ? ' · your choice' : ' · à toi de choisir') : V.step === 'AFTERNOON' && !MOB() ? (LANG === 'en' ? (V.turn === me ? ' · your turn' : ' · ' + nm(V.turn) + '’s turn') : (V.turn === me ? ' · à toi de jouer' : ' · au tour de ' + nm(V.turn))) : ''); }
    const put = (id, h) => FX.patch($(id), h);
    $('oppInfo').innerHTML = O ? '<b style="color:' + (FC[(DB[(card(O.hero) || {}).ref] || {}).f] || 'inherit') + '">' + esc(O.name) + '</b> · main ' + (O.handCount || 0) + ' · deck ' + (O.deckCount || 0) + ' · défausse ' + O.discard.length : 'En attente de l’adversaire…';
    put('oppMana', O ? manaIcon(O, false) : '');
    put('oppStrip', O ? strip(O, 1 - me) : '');
    put('oppExps', O ? expRow(1 - me) : '');
    put('adv', track());
    put('myExps', P ? expRow(me) : '');
    put('myStrip', P ? strip(P, me) : '');
    { // Téléphone : bascule auto sur la réserve quand on doit y choisir des cartes
      const need = P && MOB() && ((V.step === 'CLEANUP' && !V.ready[me] && P.reserve.length > P.rl) || (CH() && CH().p === me && CH().kind === 'flt' && P.reserve.some(isTarget) && !Object.keys(V.cards).some(id => !P.reserve.includes(id) && isTarget(id))));
      const key = need ? V.day + V.step + (CH() ? JSON.stringify(CH()).length : '') : null;
      if (need && key !== AUTOK) { HV = 'R'; AUTOK = key; } else if (!need && AUTOK) { HV = 'H'; AUTOK = null; }
    }
    if (HV === 'R' && !(P && P.reserve.length)) HV = 'H';
    $('myInfo').innerHTML = P && MOB() && (P.reserve.length || HV === 'R') ? '<button id="rsvTog" class="' + (HV === 'R' ? 'on' : '') + '" title="Basculer entre ta main et ta réserve">' + (HV === 'R' ? '✋ Main ' + P.hand.length : '<span class="rmini">' + P.reserve.slice(0, 3).map(() => '<i></i>').join('') + '</span>Rés. ' + P.reserve.length) + '</button>' : '';
    put('myMana', P ? manaIcon(P, true) : '');
    // Téléphone : un choix qui porte sur la main ET sur la Réserve : la main remonte et cachait ma Réserve, ses cartes permises viennent donc à côté de la main
    const mix = P && MOB() && HV !== 'R' && CH() && CH().p === me && CH().kind === 'flt' && P.hand.some(isTarget) ? P.reserve.filter(isTarget) : [];
    document.body.classList.toggle('mixview', mix.length > 0); if (mix.length) $('hand').style.setProperty('--rsvl', LANG === 'en' ? '"Res."' : '"Rés."');
    put('hand', P ? cardsEl(HV === 'R' && MOB() ? P.reserve : mix.length ? (P.hand.length + mix.length > 7 ? P.hand.filter(isTarget) : P.hand).concat(mix) : P.hand) : '');
    const RV = HV === 'R' && MOB(); $('hand').classList.toggle('rsv', RV); document.body.classList.toggle('rsvview', RV);
    { let mini = $('handMini'); if (!mini) { mini = document.createElement('button'); mini.id = 'handMini'; mini.type = 'button'; $('hand').parentNode.insertBefore(mini, $('prompt')); }
      const room = RV && P && P.reserve.length < 3;   // à partir de 3 cartes elle en couvrirait une ; le bouton « Main » suffit
      mini.style.display = room ? '' : 'none'; if (room) mini.innerHTML = '<span class="hm">' + P.hand.slice(0, 5).map(id => { const c = card(id); return '<i style="background-image:url(' + IMG(c.ref) + ')"></i>'; }).join('') + '</span><b>✋ ' + P.hand.length + '</b>'; }
    LASTHV = HV;
    put('log', V.log.slice().reverse().slice(0, 80).map(l => logLine(l.m, l.r, l.o)).join(''));
    const fm = P && (DB[(card(P.hero) || {}).ref] || {}).f, fo = O && (DB[(card(O.hero) || {}).ref] || {}).f;
    { const G = $('game'), art = X => X && card(X.hero) ? 'url("' + IMG(card(X.hero).ref) + '")' : 'none', k = [fo, fm, art(O), art(P)].join('|');
      if (G.__bg !== k) { G.__bg = k; document.body.style.background = 'var(--bg)'; G.style.setProperty('--fo', FC[fo] || '#444'); G.style.setProperty('--fm', FC[fm] || '#444'); G.style.setProperty('--ao', art(O)); G.style.setProperty('--am', art(P)); } }
    renderPrompt(P, O); renderSide(); fitRows();
    { const P2 = V.players[me], my = V.step === 'AFTERNOON' && V.turn === me && P2 && !(V.passed && V.passed[me]) && !CH() && E.playCost;
      const av = my ? E.readyMana(P2) : 0;
      document.querySelectorAll('.c[data-id]').forEach(el => { const id = el.dataset.id; let ok = false;
        if (my && (P2.hand.includes(id) || P2.reserve.includes(id))) { const k = E.playCost(V, me, id, DB); ok = k != null && k <= av; }
        el.classList.toggle('can', ok); }); }
    flights(before); animate(before); recordStats(); selPreview(); quickAct(); phonePreview(); endScreen();
    if (window.scrollY !== _sy) window.scrollTo(0, _sy); if (_mn && _mn.scrollTop !== _mt) _mn.scrollTop = _mt;
  }

  // Sons discrets et coupables : la carte posée et les dés sont de vrais enregistrements (snd/), les autres sont fabriqués à la volée (Web Audio)
  const SFX = (() => {
    let ctx = null, on = true; try { on = localStorage.getItem('alt-bi-sfx') !== '0'; } catch (x) { }
    const BUF = {}; let asked = false;
    const load = () => { if (asked || !ctx) return; asked = true; for (const k of ['carte1', 'carte2', 'carte3', 'des']) fetch('snd/' + k + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => new Promise((ok, no) => ctx.decodeAudioData(a, ok, no))).then(b => { BUF[k] = b; }).catch(() => { }); };
    const ac = () => { if (!on) return null; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); load(); } catch (x) { return null; } return ctx; };
    const real = (c, k, vol) => { const b = BUF[k]; if (!b) return false; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = vol; s.connect(g).connect(c.destination); s.start(0, .012); return true; };
    // Préparés au premier toucher, pour que la première carte posée ait déjà son vrai son
    document.addEventListener('pointerdown', () => ac(), { once: true });
    const noise = (c, dur) => { const b = c.createBuffer(1, Math.max(1, c.sampleRate * dur | 0), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; };
    const burst = (c, t, { dur = .08, f = 2500, q = .8, type = 'bandpass', vol = .12, att = .004 } = {}) => {
      const s = noise(c, dur), fl = c.createBiquadFilter(), g = c.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      s.connect(fl).connect(g).connect(c.destination); s.start(t); s.stop(t + dur + .02);
    };
    const tone = (c, t, { f = 600, f2 = 300, dur = .09, vol = .08, type = 'sine' } = {}) => {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
    };
    let last = {};
    const gate = (k, ms) => { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
    return {
      get on() { return on; },
      toggle() { on = !on; try { localStorage.setItem('alt-bi-sfx', on ? '1' : '0'); } catch (x) { } if (on) this.card(); return on; },
      card() { const c = ac(); if (!c || !gate('card', 120)) return; if (real(c, 'carte' + (1 + Math.floor(Math.random() * 3)), .15)) return; const t = c.currentTime; burst(c, t, { dur: .07, f: 3200, q: .6, vol: .10 }); burst(c, t + .035, { dur: .09, f: 900, q: .7, vol: .09, type: 'lowpass' }); },
      draw() { const c = ac(); if (!c || !gate('draw', 120)) return; burst(c, c.currentTime, { dur: .06, f: 4200, q: 1, vol: .05 }); },
      shuffle() { const c = ac(); if (!c || !gate('shuf', 600)) return; const t = c.currentTime; for (let i = 0; i < 16; i++) burst(c, t + i * .028 + Math.random() * .01, { dur: .035, f: 2600 + Math.random() * 1600, q: 1.2, vol: .05 + i / 16 * .04 }); burst(c, t + .5, { dur: .09, f: 1200, q: .5, vol: .08 }); },
      die() { const c = ac(); if (!c || !gate('die', 300)) return; if (real(c, 'des', .28)) return; const t = c.currentTime; let k = 0; for (let i = 0; i < 7; i++) { k += .05 + i * .018; burst(c, t + k, { dur: .03, f: 1800 + Math.random() * 900, q: 3, vol: .14 * (1 - i / 9) }); tone(c, t + k, { f: 900 + Math.random() * 300, f2: 500, dur: .03, vol: .025 * (1 - i / 9), type: 'triangle' }); } },
      token() { const c = ac(); if (!c || !gate('tok', 90)) return; const t = c.currentTime; tone(c, t, { f: 520, f2: 260, dur: .08, vol: .07 }); burst(c, t, { dur: .03, f: 2000, q: 2, vol: .05 }); },
      move() { const c = ac(); if (!c || !gate('mv', 200)) return; const t = c.currentTime; burst(c, t, { dur: .22, f: 700, q: .6, vol: .05, att: .06, type: 'lowpass' }); tone(c, t + .2, { f: 440, f2: 220, dur: .1, vol: .07 }); }
    };
  })();
  { const b = document.querySelector('[data-tool="sfx"]'); if (b && !SFX.on) b.textContent = '🔇 Sons'; }
  // Petites animations non bloquantes : carte posée, boosts / statuts qui tombent sur la carte, dé lancé
  let SNAP = null, LOGN = 0, POSS = null, HANDN = null, CAST = null;
  function animate(before) {
    const cur = {};
    for (const id in V.cards) { const c = V.cards[id], L = locate(id); if (!L) continue; cur[id] = { p: L.p, z: L.z, b: c.boost || 0, st: (c.fleeting ? 'f' : '') + (c.anchored ? 'a' : '') + (c.asleep ? 's' : '') + (c.completed ? 'c' : ''), ct: c.ctr ? Object.values(c.ctr).reduce((a, v) => a + v, 0) : 0 }; }
    V.players.forEach((X, p) => { if (X && X.mana) X.mana.forEach(m => { if (m && m.id != null && !cur[m.id]) cur[m.id] = { p, z: 'mana' }; }); });
    let sCard = false, sTok = false;
    if (SNAP) {
      document.querySelectorAll('#game .main .c[data-id]').forEach(el => {
        const id = el.dataset.id, n = cur[id], o = SNAP[id]; if (!n) return;
        if ((!o && (n.z === 'exp' || n.z === 'lm')) || (o && o.z !== n.z && ['exp', 'lm', 'reserve'].includes(n.z))) sCard = true;
        if (o && n.b > o.b) { const b = el.querySelector('.bd b.bst'); if (b) { b.classList.add('drop'); sTok = true; } }
        if (o && n.ct > o.ct) { el.querySelectorAll('.bd b:not(.bst)').forEach(b => b.classList.add('drop')); sTok = true; }
        if (o && n.st !== o.st) { const T = { f: 'Fugace', a: 'Ancré', s: 'Endormi', c: 'Accomplie' }; [...n.st].filter(k => !o.st.includes(k)).forEach((k, i) => { const it = el.querySelector('.st i[title="' + T[k] + '"]'); if (it) { it.style.animationDelay = (i * 90) + 'ms'; it.classList.add('drop'); sTok = true; } }); }
      });
    }
    const poss = JSON.stringify(V.players.map(X => X ? X.pos : null)), hn = V.players.map(X => X && X.hand ? X.hand.length : 0).join(',');
    const sMove = POSS !== null && poss !== POSS, sDraw = SNAP && HANDN !== null && hn !== HANDN && V.players[me] && V.players[me].hand && HANDN.split(',')[me] < V.players[me].hand.length;
    POSS = poss; HANDN = hn;
    if (sCard) SFX.card(); else if (sDraw) SFX.draw();
    if (sTok) setTimeout(() => SFX.token(), 140);
    if (sMove) setTimeout(() => SFX.move(), 60);
    if (SNAP) { let k = 0; for (const id in cur) { const n = cur[id], o = SNAP[id]; if (n.z === 'mana' && o && o.z !== 'mana') manaFly(id, n.p, k++, before); } }
    // La carte dont l'effet vient de s'appliquer luit un instant : on voit d'où ça vient
    { const q = V.cast, n = q ? q.n : 0; if (CAST !== null && n > CAST && SPD) [...new Set(q.l.slice(CAST - n))].forEach((id, i) => { const el = document.querySelector('#game .main .c[data-id="' + id + '"]');
      if (el) el.animate([{ boxShadow: '0 0 0 0 #ffd76a00, 0 0 0 0 #ffd76a00' }, { boxShadow: '0 0 0 3px #ffd76a, 0 0 20px 7px #ffd76acc', offset: .3 }, { boxShadow: '0 0 0 2px #ffd76a99, 0 0 14px 4px #ffd76a77', offset: .6 }, { boxShadow: '0 0 0 0 #ffd76a00, 0 0 0 0 #ffd76a00' }], { duration: 1300 * AS(), delay: i * 220 * AS(), easing: 'ease-in-out' }); }); CAST = n; }
    SNAP = cur;
    if (V.log.length < LOGN) LOGN = V.log.length;
    const fresh = V.log.slice(LOGN); LOGN = V.log.length;
    if (fresh.some(l => /m[ée]lange/.test(l.m)) || (LOGN && fresh.length === LOGN && LOGN < 12)) SFX.shuffle();
    fresh.filter(l => /🎲/.test(l.m)).slice(-3).forEach((l, i) => { const m = l.m.match(/🎲\s*(.+?) lance un dé : (\d)/); if (m) setTimeout(() => showDie(+m[2], m[1]), i * 450); });
  }
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function showDie(n, who) {
    const d = document.createElement('div'); d.className = 'diefx';
    d.innerHTML = '<div class="die">' + Array.from({ length: 9 }, (x, i) => '<i' + (PIPS[n].includes(i) ? ' class="on"' : '') + '></i>').join('') + '</div><span>' + esc(who) + ' · ' + n + '</span>';
    document.body.appendChild(d); SFX.die(); setTimeout(() => d.remove(), 2600);
  }
  function renderPrompt(P, O) {
    const pr = $('prompt'); let h = '';
    if (SEQ && SEQ.l) { if (SEQ.l === 'play' || SEQ.l === 'cast' || SEQ.l === 'aim') return; pr.innerHTML = '<b>' + ({ dusk: 'Crépuscule', night: 'Nuit', morning: 'Matin' })[SEQ.l] + '</b><span class="note"> ' + ({ dusk: 'les expéditions avancent', night: 'les personnages rentrent en Réserve', morning: '' })[SEQ.l] + '</span>'; return; }
    if (!O || !P) { pr.innerHTML = '<span class="note">En attente de l’adversaire…</span>'; return; }
    const r = V.ready[me], ch = CH();
    if (ch) {
      if (ch.p !== me) h = 'L’adversaire fait un choix…';
      else {
        const en = LANG === 'en', sn = LG.sentence(ch, ch.kind === 'option' && ch.opts.some(o => o.bi != null)), src = card(ch.src), nm = src ? (src.tok ? tokName(src.tok.n) : NM(DB[src.ref])) : '', done = ch.multi && ch.multi.done > 1;
        const B = (v, t, pri, x) => '<button' + (pri ? ' class="pri"' : '') + ' data-choose="' + v + '"' + (x || '') + '>' + t + '</button>', two = (a, b) => '<div class="ch2">' + a + b + '</div>';
        h = '<span class="chm" data-noi18n>' + E.readyMana(P) + ' mana</span><b class="cht" data-noi18n>' + esc(tokTx(LG.title(ch))) + '</b>' + (sn ? '<span class="chs" data-noi18n>' + (nm ? '<i>' + esc(nm) + '</i> ' : '') + sn + '</span>' : '');
        if (ch.kind === 'exp') h += '<div class="row">' + two(B('H', en ? 'Hero' : 'Héros', 1), B('C', en ? 'Companion' : 'Compagnon', 1)) + (ch.any ? '<span class="chfar">' + (en ? 'Opponent’s side:' : 'Chez l’adversaire :') + ' ' + B((1 - me) + 'H', en ? 'Hero' : 'Héros') + B((1 - me) + 'C', en ? 'Companion' : 'Compagnon') + '</span>' : '') + '</div>';
        else if (ch.kind === 'option') { const S = ch.opts.map((o, i) => [o, i]), yn = ch.opts.length === 2 && ch.opts.every(o => o.bi == null && String(o.label).length < 14);
          h += '<div class="row chopts' + (yn ? ' yn' : '') + '" data-noi18n>' + S.map(([o, i]) => B(i, tokTx(LG.option(ch, o)), !(ch.opts.length > 1 && i === ch.opts.length - 1 && !(o.acts || []).length))).join('') + '</div>'; }
        else if (ch.kind === 'anyexp') { const ok = k => !ch.only || ch.only.includes(k), q = 1 - me, L = [[me + 'H', en ? 'My Hero' : 'Mon Héros'], [me + 'C', en ? 'My Companion' : 'Mon Compagnon'], [q + 'H', en ? 'Opponent’s Hero' : 'Héros adverse'], [q + 'C', en ? 'Opponent’s Companion' : 'Compagnon adverse']].filter(x => ok(x[0]));
          h += '<div class="row chopts yn" data-noi18n>' + L.map(x => B(x[0], x[1], x[0][0] === String(me))).join('') + '</div>'; }
        else if (ch.kind === 'yesno') h += '<div class="row">' + B('yes', en ? 'Yes' : 'Oui', 1) + B('no', en ? 'No' : 'Non') + '</div>';
        else if (ch.opt) h += '<div class="row" data-noi18n>' + B('none', done ? (en ? 'Done' : 'Terminé') : en ? 'Skip' : 'Ne rien faire', done) + '</div>';
      }
    }
    else if (ASKM) { const en = LANG === 'en', T = m => m.m === 'scout' ? [en ? 'Scout' : 'Repérage', en ? 'then it goes to Reserve' : 'puis elle part en Réserve'] : m.m === 'temple' ? ['Temple', en ? 'as a Landmark' : 'comme Repère'] : m.pay ? [en ? 'Reduced cost' : 'Coût réduit', LG.payTxt(m.pay)] : m.only ? [en ? 'Reduced cost' : 'Coût réduit', en ? 'can only target a Gigantic Character' : 'ne peut cibler qu’un personnage Gigantesque'] : [en ? 'Normally' : 'Normalement', ''];
      h = '<b data-noi18n>' + (en ? 'How do you play it?' : 'Comment la jouer ?') + '</b><div class="row chopts" data-noi18n>' + ASKM.M.map(m => { const t = T(m); return '<button class="pri" data-mode="' + m.m + '"><b>' + t[0] + '</b> · ' + m.cost + ' mana' + (t[1] ? ' <small>' + t[1] + '</small>' : '') + '</button>'; }).join('') + '<button data-mode="no">' + (en ? 'Cancel' : 'Annuler') + '</button></div>'; }
    else if (V.step === 'END') h = '<b data-noi18n>' + (V.winner === me && mode !== 'solo' ? (LANG === 'en' ? 'You win the game!' : 'Tu gagnes la partie !') : esc(V.players[V.winner].name) + (LANG === 'en' ? ' wins the game!' : ' gagne la partie !')) + '</b><div class="row">' + (ROGUE ? '<button class="pri" data-do="rogueEnd">Continuer l’aventure</button>' : '<button class="pri" data-do="rematch">Revanche</button><button data-do="leave">' + (LANG === 'en' ? 'Lobby' : 'Salon') + '</button>') + '</div>';
    else if (V.step === 'SETUP_MANA') { const need = 3 - P.mana.length; h = r ? 'En attente de l’adversaire…' : (LANG === 'en' ? 'Setup: <b>' + (MOB() ? 'tap ' : 'click ') + need + ' cards</b> for your mana (' : 'Mise en place : <b>' + (MOB() ? 'touche ' + need + ' cartes' : 'clique ' + need + ' cartes de ta main') + '</b> pour ton mana (') + pick.size + '/' + need + ').<div class="row"><button class="pri" data-do="mana"' + (pick.size !== need ? ' disabled' : '') + '>Valider</button></div>'; }
    else if (V.step === 'EXPAND') h = r ? 'En attente de l’adversaire…' : (MOB() ? (LANG === 'en' ? '<b>A card into mana?</b><br><span class="note">optional: tap a card</span><div' : '<b>Une carte en mana ?</b><br><span class="note">facultatif : touche une carte</span><div') : 'Matin : <b>clique une carte de ta main</b> pour la mettre en mana (facultatif).<div') + ' class="row"><button class="pri" data-do="mana">' + (pick.size ? 'Mettre en mana' : 'Ne rien mettre') + '</button></div>';
    else if (V.pending && ['noon', 'dusk', 'night'].includes(V.pending)) h = r ? 'En attente de l’adversaire…' : ({ noon: 'Midi', dusk: 'Crépuscule', night: 'Nuit' })[V.pending] + ' : des effets sont à appliquer à la main.<div class="row"><button class="pri" data-do="ready">Continuer</button></div>';
    else if (V.step === 'AFTERNOON') h = V.turn === me ? '<b>À toi de jouer.</b><span class="hint"> Glisse une carte sur une expédition, ou clique-la puis clique l’expédition.</span>' + quickBtns() + '<div class="row"><button class="pri" data-do="pass">Passer</button></div>' + (V.passed[1 - me] ? '<div class="note">L’adversaire a passé<span class="hint"> : joue autant de cartes que tu veux</span>.</div>' : '') : (V.passed[me] ? 'Tu as passé. L’adversaire termine sa journée…' : 'Tour de l’adversaire…');
    else if (V.step === 'CLEANUP') {
      const over = P.reserve.length > P.rl || P.lm.length > P.ll;
      const nR = Math.max(0, P.reserve.length - P.rl), nL = Math.max(0, P.lm.length - P.ll), ok = keep.R.size === nR && keep.L.size === nL;
      const en = LANG === 'en', one = nR && !nL ? nR : nL && !nR ? nL : 0;
      const what = one ? (en ? 'Night: <b>discard ' + one + ' card' + (one > 1 ? 's' : '') + '</b> from your ' + (nR ? 'Reserve' : 'Landmarks') : 'Nuit : <b>défausse ' + one + ' carte' + (one > 1 ? 's' : '') + '</b> de ' + (nR ? 'ta Réserve' : 'tes Repères')) + ' (' + (nR ? keep.R.size : keep.L.size) + '/' + one + ')'
        : (en ? 'Night: <b>discard</b> · Reserve ' : 'Nuit : <b>à défausser</b> · Réserve ') + keep.R.size + '/' + nR + (en ? ' · Landmarks ' : ' · Repères ') + keep.L.size + '/' + nL;
      h = r || !over ? 'En attente de l’adversaire…' : '<span data-noi18n>' + what + '</span><div class="row"><button class="pri" data-do="cleanup"' + (ok ? '' : ' disabled') + '>Défausser</button></div>';
    }
    else h = '…';
    pr.innerHTML = h; pr.classList.toggle('choosing', !!(ch && ch.p === me) || !!ASKM); renderPick(ch && ch.p === me && ch.kind === 'pick' ? ch : null);
    { const rows = [...pr.children].filter(e => e.classList.contains('row')); if (rows.length) { const tx = document.createElement('div'); tx.className = 'ptx'; const bt = document.createElement('div'); bt.className = 'pbtn'; [...pr.childNodes].forEach(n => (rows.includes(n) ? bt : tx).appendChild(n)); pr.append(tx, bt); } const q = pr.querySelector('.qks'); if (q) pr.prepend(q); }
    // Téléphone : hauteur de la consigne, et main remontée quand les cartes à choisir y sont
    document.documentElement.style.setProperty('--prh', pr.offsetHeight + 'px'); $('game').classList.toggle('tgh', !!(ch && ch.p === me && ch.kind === 'flt' && P && (P.hand.some(isTarget) || (HV === 'R' && P.reserve.some(isTarget)))));
  }
  function locate(id) {
    for (let p = 0; p < V.players.length; p++) {
      const X = V.players[p]; if (!X) continue;
      for (const z of ['hand', 'reserve', 'lm', 'discard']) if (X[z].includes(id)) return { p, z };
      for (const e of ['H', 'C']) if (X.exp[e].includes(id)) return { p, z: 'exp', e };
      if (X.hero === id) return { p, z: 'hero' };
    }
    return null;
  }
  // Texte d'une capacité activable, dans la langue choisie : « ⟳ : Je gagne 2 compteurs Kélon. »
  function quickTxt(q) { const c = card(q.id); if (!c) return ''; const r = c.tok ? '__' + c.tok.n : c.ref; return q.given ? (LANG === 'en' ? q.given : 'Piochez une carte, puis mettez une carte de votre main en Réserve.') : LG.ciText({ r, s: q.s, i: q.i }, LANG === 'en').replace(/^\[\[[^\]]+\]\][,:]?\s*/, '').replace(q.q === 'sup' ? /^\{D\}\s*:\s*/ : /^$/, ''); }
  const quickAct1 = q => JSON.stringify({ type: 'tap', id: q.id, i: q.i, s: q.s });
  // Capacités de la carte sélectionnée ({T}, {D}, compteurs…) : un bouton chacune, avec sa phrase
  function quickBtns() {
    if (!sel || !card(sel)) return ''; const L = locate(sel); if (!L || L.p !== me) return ''; const Q = E.quicks(V, me, sel, DB); if (!Q.length || (card(sel).ex && Q.every(q => q.err))) return '';
    return '<div class="qks" data-noi18n>' + Q.map(q => '<button class="qkb" data-act=\'' + esc(quickAct1(q)) + '\'' + (q.err ? ' disabled title="' + esc(LANG === 'en' ? LG.tr(q.err) : q.err) + '"' : '') + '><b>▶</b><span>' + LG.rich(quickTxt(q)) + (q.err ? ' <em>' + esc(LANG === 'en' ? LG.tr(q.err) : q.err) + '</em>' : '') + '</span></button>').join('') + '</div>';
  }
  // Petit bouton ▶ sur la carte sélectionnée quand elle a une capacité à activer
  function quickAct() {
    document.querySelectorAll('.qact').forEach(x => x.remove());
    if (!sel || !V || !myTurn()) return; const L = card(sel) && locate(sel); if (!L || L.p !== me) return;
    const Q = E.quicks(V, me, sel, DB).filter(q => !q.err); if (Q.length !== 1) return;
    document.querySelectorAll('.c[data-id="' + sel + '"]').forEach(el => { const b = document.createElement('button'); b.className = 'qact'; b.title = quickTxt(Q[0]).replace(/[\[\]{}]/g, ''); b.textContent = '▶'; b.dataset.act = quickAct1(Q[0]); el.appendChild(b); });
  }
  // Cartes révélées parmi lesquelles choisir : montrées en grand au-dessus de la table
  function renderPick(ch) {
    let b = $('pickBox'); if (!ch) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'pickBox'; $('game').appendChild(b); }
    const ids = ch.ids || [], can = new Set(ch.can || ids); const n = ids.length, co = n <= 4 ? 2 : 3; b.style.setProperty('--n', Math.max(3, n)); b.style.setProperty('--co', co); b.style.setProperty('--ro', Math.max(1, Math.ceil(n / co))); b.innerHTML = '<div class="pkc">' + ids.map(id => { const c = card(id); return c ? '<div class="c' + (can.has(id) ? ' tgt' : ' no') + '" data-id="' + esc(id) + '"' + (can.has(id) ? ' data-choose="' + esc(id) + '"' : '') + '>' + img(c) + '</div>' : ''; }).join('') + '</div>';
  }
  function renderSide() {
    const D = $('detail');
    if (sideView === 'mana') { const P = V.players[me]; const ids = P ? P.mana.map(m => m.id).filter(id => V.cards[id] && V.cards[id].ref !== '__mana') : []; const extra = P ? P.mana.length - ids.length : 0; D.innerHTML = '<div class="row" style="justify-content:space-between"><b>Mes cartes en mana (' + (P ? P.mana.length : 0) + ')</b><button data-do="closeSide">Fermer</button></div><div class="cards sm" style="margin-top:8px">' + cardsEl(ids) + '</div>' + (extra ? '<p class="note">+ ' + extra + ' mana sans carte (ajouté avec l’outil).</p>' : ''); return; }
    if (sideView === 'discard') { D.innerHTML = '<div class="row" style="justify-content:space-between"><b>Défausses</b><button data-do="closeSide">Fermer</button></div>' + V.players.map(X => X ? '<span class="lbl" style="margin-top:8px">' + esc(X.name) + '</span><div class="cards sm">' + cardsEl(X.discard) + '</div>' : '').join(''); return; }
    if (sideView === 'lex') {
      const Y = AltUniques.sym, S = [[Y('J'), 'Quand je suis joué', 'L’effet se déclenche quand la carte est jouée, depuis la main ou la Réserve.'], [Y('H'), 'Joué depuis la main', 'Seulement si la carte est jouée depuis la main.'], [Y('R'), 'Joué depuis la Réserve', 'Seulement si la carte est jouée depuis la Réserve.'], [Y('T'), 'Épuiser', 'Tournez la carte : elle ne pourra plus s’épuiser avant d’être redressée (au Matin).'], [Y('D'), 'Soutien', 'Défaussez la carte de votre Réserve pour obtenir l’effet.'], [Y('I'), 'Capacité en Réserve', 'Elle est active tant que la carte est dans votre Réserve.']];
      const K = [['Fugace', 'Envoyez-moi à la Défausse plutôt qu’en Réserve une fois mon effet résolu. Un personnage joué depuis la Réserve devient Fugace.'], ['Ancré', 'Au Repos (la Nuit), il ne va pas en Réserve et il perd Ancré.'], ['Endormi', 'Ignorez ses statistiques pendant le Crépuscule. Au Repos, il ne va pas en Réserve et il perd Endormi.'], ['Boost', 'Compteur +1/+1/+1. Retirez-le lorsque la carte quitte la zone d’Expédition.'], ['Boosté', 'A au moins un boost.'], ['Aguerri', 'Conserve ses boosts lorsqu’il va en Réserve.'], ['Éternel', 'Au Repos, il ne va pas en Réserve.'], ['Gigantesque', 'Considéré présent dans chacune de vos Expéditions.'], ['Défenseur', 'Son Expédition ne peut pas avancer au Crépuscule.'], ['Coriace X', 'Vos adversaires doivent payer X pour le cibler.'], ['Ravitaillez', 'Mettez la première carte de votre deck en Réserve.'], ['Ravitaillez épuisé', 'Pareil, puis épuisez cette carte.'], ['Sabotez', 'Défaussez jusqu’à une carte ciblée d’une Réserve.'], ['Rafraîchissement', 'Si la carte va en Réserve après son effet, elle y arrive épuisée (injouable, sans Soutien).'], ['Repérage X', 'Vous pouvez la jouer de votre main pour X ; elle part alors en Réserve après son arrivée.'], ['Foncer', 'Jouez une autre carte immédiatement, sans que l’adversaire joue entre les deux.'], ['Après vous', 'Défaussez-la de la Réserve pour terminer votre tour comme si vous aviez joué une carte.'], ['En Contact', 'Même s’il n’y a pas d’autre Expédition dans sa région.'], ['Don', 'Vous faites un Don si, pendant votre tour, un adversaire pioche, Ravitaille ou reçoit un jeton.'], ['Graine de Mana', 'Permanent : « Épuisez-la, sacrifiez-la : redressez un Orbe de Mana. »'], ['Aérolithe', 'Permanent : « Quand il est sacrifié — Ravitaillez. Épuisez-le et payez 1 : sacrifiez-le. »'], ['Accomplie', 'Prouesse réussie : sa capacité « Accomplie » est débloquée.']];
      const P = [['Matin', 'On redresse tout, chacun pioche 2 cartes et peut mettre 1 carte en mana.'], ['Midi', 'Effets « À Midi ».'], ['Après-midi', 'Chacun son tour, on joue une carte ou on passe.'], ['Crépuscule', 'Une Expédition avance si, sur au moins un terrain de sa région, sa statistique (au-dessus de 0) dépasse celle de l’Expédition adverse correspondante.'], ['Nuit (Repos)', 'Les personnages retournent en Réserve (sauf Ancrés, Endormis, Éternels), puis on garde 2 cartes en Réserve et 2 Repères.']];
      const row = (a, b, c) => '<div class="lx"><b>' + (c ? '<span class="lxs">' + a + '</span>' + b : a) + '</b><span>' + (c || b) + '</span></div>';
      D.innerHTML = '<div class="row" style="justify-content:space-between"><b>📖 Lexique</b><button data-do="closeSide">Fermer</button></div><span class="lbl" style="margin-top:8px">Symboles</span>' + S.map(x => row(x[0], x[1], x[2])).join('') + '<span class="lbl" style="margin-top:8px">Mots-clés</span>' + K.map(x => row(x[0], x[1])).join('') + '<span class="lbl" style="margin-top:8px">Les phases du jour</span>' + P.map(x => row(x[0], x[1])).join('');
      return;
    }
    if (sideView === 'token') {
      D.innerHTML = '<b>Créer un jeton</b><div style="display:grid;gap:6px;margin-top:6px"><select id="tkPre">' + TOKENS.map((t, i) => '<option value="' + i + '">' + esc(LANG === 'en' ? t.en : t.fr) + ' — ' + esc(LANG === 'en' ? t.type : t.typefr) + ' ' + t.p.join('/') + '</option>').join('') + '<option value="custom">Autre jeton…</option></select>' +
        '<div id="tkCustom" class="hidden" style="display:grid;gap:6px"><input id="tkN" placeholder="Nom"><div class="row"><label>F <input id="tkF" type="number" value="1" style="width:56px"></label><label>M <input id="tkM" type="number" value="1" style="width:56px"></label><label>E <input id="tkW" type="number" value="1" style="width:56px"></label></div></div>' +
        '<select id="tkE"><option value="H">Expédition Héros</option><option value="C">Expédition Compagnon</option></select><div class="row"><button class="pri" data-do="mkToken">Créer</button><button data-do="closeSide">Annuler</button></div></div>';
      $('tkPre').onchange = () => $('tkCustom').classList.toggle('hidden', $('tkPre').value !== 'custom'); return;
    }
    if (!sel || !card(sel)) { $('cardActs').innerHTML = ''; $('costSlot').innerHTML = ''; D.innerHTML = MOB() ? '<p class="note" data-noi18n>' + (LANG === 'en' ? 'Press and hold a card to see it big. Tap it for its actions.' : 'Appuie longtemps sur une carte pour la voir en grand. Touche-la pour ses actions.') + '</p>' : '<p class="note">Survole une carte pour la voir en grand. Clique-la pour ses actions.</p>'; return; }
    const c = card(sel), d = data(c), L = locate(sel); if (!L) { sel = null; return renderSide(); }
    const mine = L.p === me, A = [];
    const A2 = [];
    const b = (label, act, pri) => (pri ? A : A2).push('<button' + (pri ? ' class="pri"' : '') + " data-act='" + esc(JSON.stringify(act)) + "'>" + esc(label) + '</button>');
    const isBody = d && (d.t === 'CHARACTER' || d.t === 'EXPEDITION_PERMANENT');
    let costBox = '';
    if (mine && (L.z === 'hand' || L.z === 'reserve') && d) {
      costBox = '<label class="small">Coût <input id="costIn" type="number" min="0" placeholder="auto" style="width:70px"></label> <span class="note">(laisse « auto » sauf effet spécial)</span>';
      if (isBody) { b('Jouer → Héros', { type: 'play', id: sel, e: 'H' }, 1); b('Jouer → Compagnon', { type: 'play', id: sel, e: 'C' }, 1); }
      else b('Jouer', { type: 'play', id: sel }, 1);
    }
    if (mine && L.z === 'hand') { b('Mettre en mana', { type: 'toMana', id: sel, free: !['SETUP_MANA', 'EXPAND'].includes(V.step) }); b('Vers la réserve', { type: 'move', id: sel, to: 'reserve' }); b('Défausser', { type: 'move', id: sel, to: 'discard' }); b('Sur le deck', { type: 'move', id: sel, to: 'deck', top: true }); b('Sous le deck', { type: 'move', id: sel, to: 'deck' }); }
    if (L.z === 'exp') { b('+1 boost', { type: 'boost', id: sel, n: 1 }); b('−1 boost', { type: 'boost', id: sel, n: -1 }); b('Fugace', { type: 'flag', id: sel, f: 'fleeting' }); b('Ancré', { type: 'flag', id: sel, f: 'anchored' }); b('Endormi', { type: 'flag', id: sel, f: 'asleep' }); b('Épuisé', { type: 'flag', id: sel, f: 'ex' }); b('Autre expédition', { type: 'move', id: sel, to: 'exp', e: L.e === 'H' ? 'C' : 'H' }); b('Vers la réserve', { type: 'move', id: sel, to: 'reserve' }); b('Vers la main', { type: 'move', id: sel, to: 'hand' }); b('Défausser', { type: 'move', id: sel, to: 'discard' }); }
    if (L.z === 'reserve') { b('Épuiser / redresser', { type: 'flag', id: sel, f: 'ex' }); b('Défausser', { type: 'move', id: sel, to: 'discard' }); b('Vers la main', { type: 'move', id: sel, to: 'hand' }); }
    if (L.z === 'lm') { b('Épuiser / redresser', { type: 'flag', id: sel, f: 'ex' }); b('Vers la réserve', { type: 'move', id: sel, to: 'reserve' }); b('Vers la main', { type: 'move', id: sel, to: 'hand' }); b('Défausser', { type: 'move', id: sel, to: 'discard' }); }
    if (L.z === 'discard') { b('Vers la main', { type: 'move', id: sel, to: 'hand' }); b('Vers la réserve', { type: 'move', id: sel, to: 'reserve' }); b('Sur le deck', { type: 'move', id: sel, to: 'deck', top: true }); }
    if (L.z === 'hero' && mine) b('Épuiser / redresser', { type: 'flag', id: sel, f: 'ex' });
    const info = d ? '<p class="small" style="margin:6px 0"><b>' + esc(NM(d)) + '</b> · coût ' + esc(String(d.c ?? '').replace(/#/g, '')) + ' / ' + esc(String(d.rc ?? '').replace(/#/g, '')) + (mine ? '' : ' · <i>carte adverse</i>') + '</p>' : '<p class="small"><b>Jeton ' + esc(tokName(c.tok.n)) + '</b></p>';
    D.innerHTML = '<div class="detimg">' + (c.tok ? img(c) : zoomHtml(c)) + '</div>' + (A.length ? '<div class="acts" style="margin-top:6px">' + A.join('') + '</div>' : '');
    $('cardActs').innerHTML = A2.join(''); $('costSlot').innerHTML = costBox;
  }

  function playable(id) { const P = V && V.players[me]; return !!(P && V.step === 'AFTERNOON' && V.turn === me && (P.hand.includes(id) || P.reserve.includes(id))); }
  let ASKM = null;   // { id, e, M } : carte lâchée sur la table qui peut se jouer de plusieurs façons (Repérage, Temple, coût réduit)
  function playTo(id, zone, mode) {
    const c = card(id), d = c && DB[c.ref]; if (!d) return; ASKM = null;
    if (!playable(id)) { flash(V.step === 'AFTERNOON' ? 'Ce n’est pas ton tour.' : 'On joue les cartes l’après-midi.'); return; }
    const body = d.t === 'CHARACTER' || d.t === 'EXPEDITION_PERMANENT', a = { type: 'play', id };
    if (body) a.e = zone === 'C' ? 'C' : 'H';
    const ci = $('costIn'); if (ci && sel === id) { const v = parseInt(ci.value, 10); if (Number.isFinite(v)) a.cost = v; }
    if (a.cost == null) { const M = E.modes(V, me, id, DB).filter(m => !m.err); if (mode != null) a.m = mode; else if (M.length > 1) { ASKM = { id, e: a.e, M }; sel = id; render(); return; } else if (M.length === 1 && M[0].m) a.m = M[0].m; }
    sel = null; dispatch(a);
  }
  function bindDrag() {

    // Glisser à la souris fait maison : la carte suit le curseur, qui reste une main qui attrape (le glisser natif impose sa flèche)
    let MD = null, SUPCLICK = 0;
    document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; const c = e.target.closest && e.target.closest('#game .c[draggable]'); if (!c) return; e.preventDefault(); MD = { id: c.dataset.id, x: e.clientX, y: e.clientY, c, on: false, z: null }; });
    document.addEventListener('pointermove', e => { if (!MD) return;
      if (!MD.on) { if (Math.hypot(e.clientX - MD.x, e.clientY - MD.y) < 6) return; MD.on = true; DRAG = MD.id; PREVZ = null; clearPreview(); hideZoom();
        const r = MD.c.getBoundingClientRect(), g = MD.c.cloneNode(true); g.classList.add('mdrag'); g.classList.remove('sel'); g.removeAttribute('draggable'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; MD.ox = e.clientX - r.left; MD.oy = e.clientY - r.top; MD.w = r.width; MD.h = r.height; document.body.appendChild(g); MD.g = g; MD.c.classList.add('mdsrc'); document.body.classList.add('mdragging'); }
      MD.lx = e.clientX; MD.ly = e.clientY; MD.g.style.transform = 'translate(' + (e.clientX - MD.ox) + 'px,' + (e.clientY - MD.oy) + 'px) rotate(-4deg) scale(1.05)';
      const t = document.elementFromPoint(e.clientX, e.clientY), z = t && t.closest ? t.closest('[data-drop]') : null;
      if (z !== MD.z) { if (MD.z) MD.z.style.outline = ''; MD.z = z; if (z) { z.style.outline = '2px dashed var(--acc)'; if (PREVZ !== z.dataset.drop) { PREVZ = z.dataset.drop; previewPlay(DRAG, PREVZ); } } else { PREVZ = null; clearPreview(); } } });
    const mdEnd = drop => { if (!MD) return; const m = MD; MD = null; if (!m.on) return; if (m.g) m.g.remove(); m.c.classList.remove('mdsrc'); document.body.classList.remove('mdragging'); if (m.z) m.z.style.outline = ''; DRAG = null; PREVZ = null; clearPreview(); SUPCLICK = Date.now(); if (drop && m.z) { DROP = { id: m.id, x: m.lx - m.ox + m.w / 2, y: m.ly - m.oy + m.h / 2, w: m.w }; playTo(m.id, m.z.dataset.drop); DROP = null; } };
    document.addEventListener('pointerup', () => mdEnd(true)); window.addEventListener('blur', () => mdEnd(false)); document.addEventListener('keydown', e => { if (e.key === 'Escape') mdEnd(false); });
    document.addEventListener('click', e => { if (Date.now() - SUPCLICK < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
    document.addEventListener('dragend', () => { DRAG = null; PREVZ = null; clearPreview(); });
    document.addEventListener('dragstart', e => { if (MD) { e.preventDefault(); return; } const c = e.target.closest && e.target.closest('.c[draggable]'); if (!c) return; DRAG = c.dataset.id; PREVZ = null; clearPreview(); e.dataTransfer.setData('text/plain', c.dataset.id); e.dataTransfer.effectAllowed = 'move'; hideZoom();
      // Image de glisser propre (juste la carte), préparée dès l'appui pour qu'elle soit déjà dessinée au début du glisser
      // On donne directement l'image de la carte : le navigateur l'utilise telle quelle (un élément hors écran peut sortir vide sous Windows)
      try { const im = c.querySelector('img'); if (im && im.complete && im.naturalWidth) { const r = im.getBoundingClientRect(); e.dataTransfer.setDragImage(im, r.width / 2, r.height / 2); } } catch (_) {} });
    document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.style.outline = '2px dashed var(--acc)'; if (DRAG && PREVZ !== z.dataset.drop) { PREVZ = z.dataset.drop; previewPlay(DRAG, PREVZ); } });
    document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; if (e.relatedTarget && z.contains(e.relatedTarget)) return; z.style.outline = ''; PREVZ = null; clearPreview(); });
    document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if (!z) return; e.preventDefault(); z.style.outline = ''; const id = e.dataTransfer.getData('text/plain'); if (id) playTo(id, z.dataset.drop); });
  }
  const zoomEl = document.createElement('div'); zoomEl.id = 'zoomCard'; document.body.appendChild(zoomEl);
  function zoomHtml(x) { if (x.tok) { const r = tokRef(x.tok.n); return r ? '<img alt="" style="width:100%;display:block;border-radius:14px" src="img/tok/' + r + '_' + LANG + '.webp">' : '<div class="tokz"><b>' + esc(tokName(x.tok.n)) + '</b>' + (x.tok.p ? '<span>' + x.tok.p.join(' / ') + '</span>' : '') + '</div>'; }
    const d = DB[x.ref] || {}; if (d.sig) return sigCard(d, 1); if (!d.u) return '<img alt="" src="' + IMG(x.ref, 1) + '">';
    return '<span class="uqw"><img alt="" style="width:100%;display:block;border-radius:14px" src="img/' + LANG + '-hd/' + encodeURIComponent(uqBase(AltUniques.familyOf(x.ref), d.f, DB)) + '.webp">' + uqOverlay(d) + '</span>'; }
  function hideZoom() { if (zoomEl.classList.contains('selz')) return; zoomEl.style.display = 'none'; }
  const MOB = () => matchMedia('(max-width:900px)').matches;
  // Espace / Entrée = le bouton principal de la boîte d'instructions
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('lgBig')) { bigCard(null); return; }
    if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat || !V) return; if ($('lgBig')) { e.preventDefault(); bigCard(null); return; } if (e.target && e.target.dataset && e.target.dataset.lc) { e.preventDefault(); bigCard(e.target.dataset.lc); return; } if (SEQ) { e.preventDefault(); skipSeq(); return; }
    const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (t && t.tagName === 'BUTTON' && !t.closest('#prompt')) return;
    const bs = [...document.querySelectorAll('#prompt button')].filter(b => !b.disabled && b.offsetParent);
    const b = bs.find(b => b.classList.contains('pri')) || bs[0]; if (!b) return;
    e.preventDefault(); b.click();
  });
  { const h = document.querySelector('.hand'); if (h && window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--handh', h.offsetHeight + 'px')).observe(h); }

  let PEEK = null, PEEKSTEP = null, HV = 'H', AUTOK = null, LASTHV = null;
  function selPreview() {
    if (V && V.step !== PEEKSTEP) { PEEK = null; PEEKSTEP = V.step; }
    const sid = sel || PEEK, x = sid && V && MOB() ? card(sid) : null, L = x && locate(sid);
    if (x && L && !(L.p !== me && L.z === 'hand')) { zoomEl.innerHTML = zoomHtml(x) + kwNote(sid); zoomEl.classList.remove('touch'); zoomEl.classList.add('selz'); zoomEl.style.display = 'block'; }
    else if (zoomEl.classList.contains('selz')) { zoomEl.classList.remove('selz'); zoomEl.style.display = 'none'; }
  }
  // Téléphone : appui long sur une carte (même quand on doit choisir une cible) = la voir en grand, on relâche = ça se ferme
  function bindPress() {
    let lpT = null, lpX = 0, lpY = 0;
    document.addEventListener('touchstart', e => { clearTimeout(lpT); const c = e.target.closest && e.target.closest('.c[data-id]'); if (!c || !V || e.touches.length > 1) return; const t0 = e.touches[0]; lpX = t0.clientX; lpY = t0.clientY;
      lpT = setTimeout(() => { const x = V && V.cards[c.dataset.id]; if (!x) return; zoomEl.classList.remove('selz'); zoomEl.innerHTML = zoomHtml(x) + kwNote(c.dataset.id); zoomEl.classList.add('touch'); zoomEl.style.display = 'block'; }, 380); }, { passive: true });
    const end = e => { clearTimeout(lpT); if (!zoomEl.classList.contains('touch')) return; zoomEl.classList.remove('touch'); zoomEl.style.display = 'none'; if (e.cancelable) e.preventDefault(); selPreview(); };   // le relâchement ne compte pas comme un toucher
    document.addEventListener('touchend', end, { passive: false }); document.addEventListener('touchcancel', end, { passive: false });
    document.addEventListener('touchmove', e => { const t = e.touches[0]; if (t && Math.hypot(t.clientX - lpX, t.clientY - lpY) > 12) clearTimeout(lpT); }, { passive: true });
    document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.c[data-id]') && (zoomEl.classList.contains('touch') || !matchMedia('(hover: hover)').matches)) e.preventDefault(); });
  }
  function bindZoom() {
    document.addEventListener('mouseover', e => {
      if (sel && !DRAG) { const z = e.target.closest && e.target.closest('[data-drop]'); const zk = z ? z.dataset.drop : null; if (zk !== PREVZ) { PREVZ = zk; if (zk) { const c = card(sel); if (c && V.players[me] && (V.players[me].hand.includes(sel) || V.players[me].reserve.includes(sel))) previewPlay(sel, zk); } else clearPreview(); } }
      const lc = e.target.closest && e.target.closest('[data-lc]'); if (lc && !$('lgBig')) { const k = lc.dataset.lc, t = TOKENS.find(z => '_' + z.en === k); zoomEl.innerHTML = zoomHtml(k[0] === '_' ? { tok: { n: k.slice(1), p: t && t.p } } : { ref: k }); zoomEl.style.display = 'block'; return; }
      const c = e.target.closest && e.target.closest('.c[data-id]'); if (!c || !V) return;
      const x = card(c.dataset.id); if (!x) { hideZoom(); return; }
      zoomEl.innerHTML = zoomHtml(x) + kwNote(c.dataset.id); zoomEl.style.display = 'block';
    });
    document.addEventListener('mouseout', e => { const c = e.target.closest && e.target.closest('.c[data-id],[data-lc]'); if (c && !(e.relatedTarget && c.contains(e.relatedTarget))) hideZoom(); });
  }

  // ---------- Événements ----------
  function bindGame() {
    bindDrag(); if (window.matchMedia && matchMedia('(hover: hover)').matches) bindZoom(); bindPress();
    document.addEventListener('click', e => { if (SEQ && !(e.target.closest && e.target.closest('.side'))) { e.stopPropagation(); e.preventDefault(); skipSeq(); } }, true);
    document.addEventListener('click', e => {
      const t = e.target;
      // Téléphone : toucher ailleurs que la carte agrandie (choix du mana / défausse) referme l'aperçu
      if (PEEK) { const c = t.closest && t.closest('.c[data-id]'); if (!c || c.dataset.id !== PEEK) { PEEK = null; selPreview(); } }
      const actB = t.closest('[data-act]');
      if (actB) { let a; try { a = JSON.parse(actB.dataset.act); } catch (x) { return; } if (a.type === 'play') { playTo(a.id, a.e); return; } if (a.type === 'toMana' || a.type === 'move') sel = null; dispatch(a); return; }
      const mdB = t.closest('[data-mode]'); if (mdB) { const q = ASKM; ASKM = null; if (!q || mdB.dataset.mode === 'no') { sel = null; render(); return; } playTo(q.id, q.e, mdB.dataset.mode); return; }
      const dsc = t.closest('[data-disc]');
      if (dsc && (MOB() || !t.closest('.c[data-id]'))) { sideView = 'discard'; renderSide(); if (MOB()) document.body.classList.add('sideopen'); return; }
      const lcB = t.closest('[data-lc]'); if (lcB) { hideZoom(); bigCard(lcB.dataset.lc); return; }
      const chB = t.closest('[data-choose]');
      if (chB) { const v = chB.dataset.choose; sel = null; dispatch({ type: 'choose', target: v === 'none' ? null : v }); return; }
      if (t.closest('#pickBox')) return;
      const doB = t.closest('[data-do]');
      if (doB) {
        const k = doB.dataset.do;
        if (k === 'ready') dispatch({ type: 'ready' });
        else if (k === 'pass') dispatch({ type: 'pass' });
        else if (k === 'undo') { if (mode === 'guest') net.send({ type: 'undo' }); else { const e = undo(me); if (e) flash(e); push(); } }
        else if (k === 'mana') { const ids = [...pick]; pick = new Set(); dispatch({ type: 'toManaMany', ids }); }
        else if (k === 'rematch') rematch();
        else if (k === 'leave') { const on = V && V.step !== 'END' && !TUTG && (mode === 'guest' || (S && S.players[1])); const a = !!ROGUE; leave(); if (on) flash(a ? 'Combat gardé : tu peux le reprendre quand tu veux.' : 'Partie gardée : tu peux la reprendre au salon.', 1); }
        else if (k === 'rogueQuit') { if (!ROGUE) return; AltAsk.yes('Abandonner ce combat ? Il compte comme une défaite.', 'Give up this fight? It counts as a defeat.', ['Abandonner', 'Give up'], 1).then(ok => { const cb = ROGUE, dy = S ? S.day : 0; if (!ok || !cb) return; dropGame(); ROGUE = null; mode = null; S = null; V = null; $('game').classList.add('hidden'); cb(false, dy); }); }
        else if (k === 'rogueEnd') { const cb = ROGUE, w = V.winner === me, dy = V.day; ROGUE = null; mode = null; S = null; V = null; $('game').classList.add('hidden'); if (cb) cb(w, dy); }
        else if (k === 'cleanup') { const P = V.players[me]; dispatch({ type: 'cleanup', keepR: P.reserve.filter(x => !keep.R.has(x)), keepL: P.lm.filter(x => !keep.L.has(x)) }); keep = { R: new Set(), L: new Set() }; }
        else if (k === 'closeSide') { sideView = 'card'; renderSide(); }
        else if (k === 'mkToken') { const pv = $('tkPre').value; if (pv === 'custom') dispatch({ type: 'token', n: $('tkN').value || 'Jeton', f: +$('tkF').value || 0, m: +$('tkM').value || 0, w: +$('tkW').value || 0, e: $('tkE').value }); else { const t = TOKENS[+pv]; if (t) dispatch({ type: 'token', n: t.en, f: t.p[0], m: t.p[1], w: t.p[2], e: $('tkE').value }); } sideView = 'card'; }
        return;
      }
      if (MOB() && t.closest('#adv')) { document.body.classList.toggle('arrows'); clearTimeout(window.__arrT); if (document.body.classList.contains('arrows')) window.__arrT = setTimeout(() => document.body.classList.remove('arrows'), 8000); return; }
      if (t.closest('#rsvTog') || t.closest('#handMini')) { HV = HV === 'R' ? 'H' : 'R'; render(); return; }
      const tool = t.closest('[data-tool]');
      if (tool) {
        const k = tool.dataset.tool;
        if (k === 'draw') dispatch({ type: 'draw', n: 1 }); else if (k === 'resupply') dispatch({ type: 'resupply' }); else if (k === 'shuffle') dispatch({ type: 'shuffle' });
        else if (k === 'manaAdd') dispatch({ type: 'manaAdd' }); else if (k === 'manaDel') dispatch({ type: 'manaDel' });
        else if (k === 'lex') { sideView = 'lex'; renderSide(); if (MOB()) document.body.classList.add('sideopen'); const dd = $('detail'); if (dd) dd.scrollIntoView({ block: 'start' }); }
        else if (k === 'token') { sideView = 'token'; renderSide(); } else if (k === 'discard') { sideView = 'discard'; renderSide(); }
        else if (k === 'sfx') { const o = SFX.toggle(); tool.textContent = o ? '🔊 Sons' : '🔇 Sons'; }
        else if (k === 'lang') { LANG = LANG === 'en' ? 'fr' : 'en'; try { localStorage.setItem('alt-bi-lang', LANG); } catch (x) { } render(); }
        return;
      }
      const pos = t.closest('[data-pos]');
      if (pos) { const [p, ex, n] = pos.dataset.pos.split(','); dispatch({ type: 'pos', p: +p, e: ex, n: +n }); return; }
      if (t.closest('[data-manaview]')) { sideView = 'mana'; renderSide(); return; }
      const orb = t.closest('[data-orb]');
      if (orb) { dispatch({ type: 'manaEx', i: +orb.dataset.orb }); return; }
      const dz = t.closest('[data-drop]');
      if (dz && !t.closest('.c[data-id]') && !t.closest('button') && sel && playable(sel)) { playTo(sel, dz.dataset.drop); return; }
      const ce = t.closest('.c[data-id]');
      if (ce && V) {
        const id = ce.dataset.id, L = locate(id);
        if (isTarget(id)) { sel = null; dispatch({ type: 'choose', target: id }); return; }
        if (ASKM && ASKM.id !== id) ASKM = null;
        if ((V.step === 'SETUP_MANA' || V.step === 'EXPAND') && L && L.p === me && L.z === 'hand' && !V.ready[me]) {
          const lim = V.step === 'SETUP_MANA' ? 3 - V.players[me].mana.length : 1;
          if (pick.has(id)) { pick.delete(id); PEEK = null; } else { if (lim === 1) pick.clear(); if (pick.size < lim) pick.add(id); PEEK = id; }
          render(); return;
        }
        if (V.step === 'CLEANUP' && L && L.p === me && !V.ready[me] && (L.z === 'reserve' || L.z === 'lm')) {
          const P = V.players[me], set = L.z === 'reserve' ? keep.R : keep.L, lim = L.z === 'reserve' ? Math.max(0, P.reserve.length - P.rl) : Math.max(0, P.lm.length - P.ll);
          if (set.has(id)) { set.delete(id); PEEK = null; } else { if (lim === 1) set.clear(); if (set.size < lim) set.add(id); PEEK = id; }
          render(); return;
        }
        sel = (sel === id && MOB()) ? null : id; sideView = 'card'; render();
      }
    });
    $('bSwitch').onclick = () => { if (mode !== 'solo') return; me = 1 - me; sel = null; keep = { R: new Set(), L: new Set() }; push(); };
  }

  init();
})();
