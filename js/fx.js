// Rendu fluide de la table.
// 1) patch : met à jour une zone sans recréer ce qui n'a pas bougé (les images ne clignotent plus, les effets d'ambiance continuent).
// 2) snap / run : chaque carte qui change de place glisse de son ancienne position à la nouvelle.
(function (root) {
  'use strict';

  // ---------- Mise à jour du HTML sans tout recréer ----------
  const key = n => n.nodeType !== 1 ? null : n.dataset.id ? 'c:' + n.dataset.id : n.dataset.k ? 'k:' + n.dataset.k : n.id ? 'i:' + n.id : null;
  const twin = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || a.tagName === b.tagName);
  function attrs(a, b) {
    for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    for (const x of [...b.attributes]) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  }
  function node(a, b) {
    if (a.nodeType !== 1) { if (a.__s === undefined ? a.nodeValue !== b.nodeValue : a.__s !== b.nodeValue) a.nodeValue = b.nodeValue; a.__s = b.nodeValue; return; }
    attrs(a, b); kids(a, b);
  }
  function kids(a, b) {
    const old = new Map(); for (const c of a.childNodes) { const k = key(c); if (k && !old.has(k)) old.set(k, c); }
    let c = a.firstChild;
    for (let n = b.firstChild; n;) {
      const nx = n.nextSibling, k = key(n); let m = null;
      if (k) { m = old.get(k) || null; if (m && !twin(m, n)) m = null; if (m) old.delete(k); }
      else { while (c && key(c)) c = c.nextSibling; if (c && twin(c, n)) m = c; }
      if (m) { if (m === c) c = c.nextSibling; else a.insertBefore(m, c); node(m, n); m.__keep = 1; }
      else { n.__keep = 1; a.insertBefore(n, c); }
      n = nx;
    }
    for (const x of [...a.childNodes]) { if (x.__keep) delete x.__keep; else x.remove(); }
  }
  function patch(el, html) {
    if (!el || el.__h === html) return false;
    if (el.__h === undefined) { el.innerHTML = html; el.__h = html; return true; }
    el.__h = html; const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); return true;
  }

  // ---------- Cartes qui glissent ----------
  const FL = new Map();          // vols en cours : id → { box, el, w }
  let layer = null;
  const lay = () => { if (!layer) { layer = document.createElement('div'); layer.id = 'flyLayer'; document.body.appendChild(layer); } return layer; };
  const still = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
  const mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

  // Position (centre) et largeur de chaque carte affichée ; une carte en plein vol compte là où on la voit
  function snap(sel) {
    const m = new Map();
    document.querySelectorAll(sel).forEach(el => {
      const id = el.dataset.id || el.dataset.k; if (!id) return;
      const f = FL.get(id), r = (f ? f.box : el).getBoundingClientRect(); if (!r.width) return;
      if (!f && m.has(id) && getComputedStyle(el).visibility === 'hidden') return;
      const p = mid(r); m.set(id, { x: p.x, y: p.y, w: f ? r.width : el.offsetWidth, el, zone: el.dataset.z || '' });
    });
    return m;
  }
  function stop() { for (const f of FL.values()) f.end(); FL.clear(); }

  // Fait voler « el » de la position « a » à la position « b » (centres + largeurs). flip : la carte se retourne en route.
  function fly(id, el, a, b, o) {
    // base : largeur à laquelle la carte est dessinée. Celle d'arrivée, sauf pour une carte qui quitte la table (ses pastilles, en pixels, seraient énormes au départ)
    const w = o.base || b.w, h = o.base ? w * 1.3944 : b.h || b.w * 1.3944, box = document.createElement('div'); box.className = 'fly' + (o.flip ? ' flip' : '');
    box.style.cssText = 'left:' + (b.x - w / 2) + 'px;top:' + (b.y - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;z-index:' + (o.z || 1);
    const g = el.cloneNode(true); g.classList.remove('sel', 'can', 'trig', 'tgt', 'toss', 'landed', 'drawn'); g.style.visibility = ''; g.style.margin = '0'; g.removeAttribute('data-id'); g.querySelectorAll('.qact').forEach(x => x.remove());
    const f = document.createElement('div'); f.className = 'flyin'; f.appendChild(g);
    if (o.flip) { const k = document.createElement('div'); k.className = 'flybk'; f.appendChild(k); }
    box.appendChild(f); lay().appendChild(box);
    const dx = a.x - b.x, dy = a.y - b.y, s = a.w / w, e = b.w / w, up = Math.min(26, Math.hypot(dx, dy) * .09), t = { duration: o.ms, delay: o.delay || 0, easing: 'cubic-bezier(.32,.72,.24,1)', fill: 'both' };
    const an = box.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', opacity: o.fadeIn ? 0 : 1 },
      { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 - up) + 'px) scale(' + ((s + e) / 2 * 1.05) + ')', opacity: 1, offset: .5 },
      { transform: e === 1 ? 'none' : 'scale(' + e + ')', opacity: o.fadeOut ? 0 : 1 }], t);
    if (o.flip) f.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0)' }], Object.assign({}, t, { easing: 'cubic-bezier(.4,.1,.3,1)' }));
    const hide = o.real; if (hide) hide.style.visibility = 'hidden';
    let done = false; const end = () => { if (done) return; done = true; an.cancel(); box.remove(); if (hide) hide.style.visibility = ''; if (FL.get(id) && FL.get(id).box === box) FL.delete(id); if (o.land) o.land(); };
    an.onfinish = end; FL.set(id, { box, end });
  }
  // Petit glissement sur place (la carte reste dans sa zone, les voisines se resserrent)
  function slide(el, a, b, ms) {
    el.animate([{ translate: (a.x - b.x) + 'px ' + (a.y - b.y) + 'px', scale: String(a.w / b.w) }, { translate: '0px 0px', scale: '1' }], { duration: ms, easing: 'cubic-bezier(.3,.75,.25,1)' });
  }
  function pop(el, ms, delay) { el.animate([{ scale: '.35', opacity: 0 }, { scale: '1.08', opacity: 1, offset: .65 }, { scale: '1', opacity: 1 }], { duration: ms, delay: delay || 0, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'backwards' }); }

  // before : snap() pris avant le nouveau rendu. o.from(id, el) : d'où vient une carte qui n'était pas affichée ; o.to(id, avant) : où part une carte qui ne l'est plus.
  function run(sel, before, o) {
    stop(); const ms = o.ms; if (!ms || still()) return { moved: 0 };
    let k = 0, moved = 0; const seen = new Set(), step = o.stagger == null ? 55 : o.stagger;
    const els = [...document.querySelectorAll(sel)].map(el => ({ el, id: el.dataset.id || el.dataset.k, r: el.getBoundingClientRect() })).filter(x => x.id && x.r.width);
    // Lire toutes les positions d'abord, animer ensuite (pas d'aller-retour de mise en page)
    for (const x of els) { const c = mid(x.r); x.p = { x: c.x, y: c.y, w: x.el.offsetWidth, h: x.el.offsetHeight }; x.z = x.el.dataset.z || ''; }
    for (const { el, id, p, z } of els) {
      if (seen.has(id)) continue; seen.add(id);
      const a = before.get(id);
      if (a) {
        const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < 1.5 && Math.abs(a.w - p.w) < 1) continue; moved++;
        if (el.dataset.k) fly(id, el, a, p, { ms: ms * 1.9, real: el, z: 8 });   // jeton d'expédition : il saute d'une région à l'autre
        else if (a.zone === z) slide(el, a, p, ms * .8);
        else fly(id, el, a, p, { ms, delay: k++ * step, real: el, z: 5 });
      } else if (o.from) {
        const f = o.from(id, el); if (!f) continue; moved++;
        if (f.pop) pop(el, ms * .8, k++ * step); else fly(id, el, f, p, { ms: ms * 1.1, delay: k++ * step * 1.6, real: el, flip: f.back, z: 6 });
      }
    }
    if (o.to) for (const [id, a] of before) { if (seen.has(id) || !a.el) continue; const t = o.to(id, a); if (!t) continue; moved++; fly(id, a.el, a, t, { ms: ms * .95, delay: k++ * step, fadeOut: true, z: 4, base: a.w }); }
    return { moved };
  }

  root.AltFx = { patch, snap, run, stop, fly, pop, busy: () => FL.size > 0 };
})(window);
