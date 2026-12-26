// Petites fenêtres du site (confirmation, message, mot de passe), à la place des boîtes grises du navigateur.
// Elles s'ouvrent en bas de l'écran sur téléphone, sous le pouce. AltAsk.yes(fr, en, ok) → Promise<booléen>.
(function (root) {
  'use strict';
  const EN = () => { try { return localStorage.getItem('alt-bi-lang') === 'en'; } catch (e) { return false; } };
  const T = (f, e) => EN() ? (e || f) : f;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS = '.askDlg{border:1px solid #ffffff2b;border-radius:16px;padding:18px 18px 16px;width:min(420px,calc(100vw - 24px));background:#2f333a;color:#ece9e4;font:15px/1.45 Inter,system-ui,sans-serif;box-shadow:0 18px 60px #000a}' +
    '.askDlg::backdrop{background:#0009}.askDlg p{margin:0 0 14px;white-space:pre-line}.askDlg input{width:100%;margin:0 0 12px;min-height:44px;border-radius:10px;border:1px solid #ffffff33;background:#23262b;color:inherit;padding:8px 12px;font-size:16px}' +
    '.askDlg .askb{display:flex;gap:10px}.askDlg button{flex:1;min-height:44px;border-radius:11px;border:1px solid #ffffff33;background:#ffffff12;color:inherit;font:inherit;font-weight:600;cursor:pointer}' +
    '.askDlg button.askok{background:#ece9e4;color:#23262b;border-color:#ece9e4}.askDlg button.askbad{background:#c83a35;color:#fff;border-color:#c83a35}.askDlg button:focus-visible{outline:2px solid #8fc1ff;outline-offset:2px}' +
    '.askDlg .askerr{color:#ff9d94;font-size:13px;margin:-4px 0 10px}' +
    '@media(max-width:700px){.askDlg{margin:auto auto calc(12px + env(safe-area-inset-bottom))}}' +
    '@media(prefers-reduced-motion:no-preference){.askDlg[open]{animation:askin .22s ease-out}}@keyframes askin{from{transform:translateY(14px);opacity:0}}';
  function open(html, wire) {
    if (!document.getElementById('askCss')) { const st = document.createElement('style'); st.id = 'askCss'; st.textContent = CSS; document.head.appendChild(st); }
    return new Promise(res => {
      const d = document.createElement('dialog'); d.className = 'askDlg'; d.setAttribute('data-noi18n', ''); d.innerHTML = html; document.body.appendChild(d);
      let out = null; const end = v => { out = v; d.close(); };
      d.addEventListener('close', () => { d.remove(); res(out); });
      d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d) end(null); });
      wire(d, end); d.showModal(); const f = d.querySelector('input') || d.querySelector('.askno') || d.querySelector('button'); if (f) f.focus();
    });
  }
  // Oui / Non. bad : bouton rouge (action définitive)
  function yes(fr, en, ok, bad) {
    const t = T(fr, en), l = ok ? T(ok[0], ok[1]) : T('Confirmer', 'Confirm');
    if (!root.HTMLDialogElement) return Promise.resolve(root.confirm(t));
    return open('<p>' + esc(t) + '</p><div class="askb"><button type="button" class="askno">' + T('Annuler', 'Cancel') + '</button><button type="button" class="' + (bad ? 'askbad' : 'askok') + ' askyes">' + esc(l) + '</button></div>',
      (d, end) => { d.querySelector('.askno').onclick = () => end(null); d.querySelector('.askyes').onclick = () => end(true); }).then(v => !!v);
  }
  function say(fr, en) {
    const t = T(fr, en); if (!root.HTMLDialogElement) { root.alert(t); return Promise.resolve(); }
    return open('<p>' + esc(t) + '</p><div class="askb"><button type="button" class="askok">OK</button></div>', (d, end) => { d.querySelector('.askok').onclick = () => end(true); });
  }
  // Nouveau mot de passe (retour du lien « mot de passe oublié ») : saisi par le joueur, jamais gardé
  function password(fr, en, min) {
    const t = T(fr, en); if (!root.HTMLDialogElement) return Promise.resolve(root.prompt(t));
    return open('<p>' + esc(t) + '</p><input type="password" autocomplete="new-password"><div class="askerr" hidden></div><div class="askb"><button type="button" class="askno">' + T('Annuler', 'Cancel') + '</button><button type="button" class="askok">' + T('Enregistrer', 'Save') + '</button></div>',
      (d, end) => { const i = d.querySelector('input'), er = d.querySelector('.askerr'), go = () => { if (i.value.length < min) { er.hidden = false; er.textContent = T(min + ' caractères minimum.', min + ' characters minimum.'); i.focus(); return; } end(i.value); };
        d.querySelector('.askno').onclick = () => end(null); d.querySelector('.askok').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; });
  }
  // Deux choix, l'un au-dessus de l'autre : rend 0, 1, ou null si on ferme sans choisir
  function two(fr, en, a, b) {
    const t = T(fr, en); if (!root.HTMLDialogElement) return Promise.resolve(root.confirm(t + '\n\nOK : ' + T(a[0], a[1])) ? 0 : 1);
    return open('<p>' + esc(t) + '</p><div class="askb" style="flex-direction:column"><button type="button" class="askok">' + esc(T(a[0], a[1])) + '</button><button type="button" class="askok">' + esc(T(b[0], b[1])) + '</button></div>',
      (d, end) => { d.querySelectorAll('button').forEach((x, i) => { x.onclick = () => end(i); }); });
  }
  // Une ligne à écrire (pseudo du classement…) : rend le texte, ou null
  function text(fr, en, val, max, ok) {
    const t = T(fr, en); if (!root.HTMLDialogElement) { const v = root.prompt(t, val || ''); return Promise.resolve(v && v.trim() ? v.trim().slice(0, max) : null); }
    return open('<p>' + esc(t) + '</p><input type="text" maxlength="' + max + '" autocomplete="nickname"><div class="askb"><button type="button" class="askno">' + T('Annuler', 'Cancel') + '</button><button type="button" class="askok">' + esc(T(ok[0], ok[1])) + '</button></div>',
      (d, end) => { const i = d.querySelector('input'), go = () => { const v = i.value.trim(); if (v) end(v.slice(0, max)); else i.focus(); }; i.value = val || ''; d.querySelector('.askno').onclick = () => end(null); d.querySelector('.askok').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; });
  }
  root.AltAsk = { yes, say, password, two, text };
})(window);
