  // ---------- Une phrase, un paragraphe, une liste à puces ----------
  const NORM = b => b.toLowerCase().replace(/\u00a0/g, ' ').replace(/#/g, '').replace(/\[\]/g, '').replace(/\s*\([^)]*\)/g, '').replace(/\[mana_moth\]/g, '[mana moth 2/2/2]').replace(/ with "when [^"]*"/, '').replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').replace(/\.\.+/g, '.').trim().replace(/\.$/, '');
  // « Coût de base » : même règle que le Coût de Main, sauf pour les cartes Fugaces ou en Réserve
  const markBase = (o, single) => { if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) { o.forEach(x => markBase(x, single)); return o; } if ((o.max != null || o.min != null) && o.kind) o.bc = true; if (single && o.fb) o.bo = 1; for (const k of ['act', 'then', 'list', 'opts', 'acts', 't', 'o']) if (o[k]) markBase(o[k], single); return o; };
  const NEWF = /\[rush\]|^the next |^pay \{\d+\} less for the next|^(?:my owner )?creates? |^each player sacrifices|^target player sacrifices|^exchange |another character with|character facing me|character you control gain|non-companion token|return another character|character in my expedition gains|\[\[fleeting\]\] or \[\[asleep\]\] character|any number of target cards/;
  const parseAction = memo(b0 => {
    const b = NORM(b0); if (!b || /^you may exhaust me to /.test(b)) return null; if (NEWF.test(b)) { const r = spec(b); if (r) return r; }
    let r = parseOld(b); if (r) { r = JSON.parse(JSON.stringify(r)); if (r.k === 'options' && r.n === 1 && r.opts.length === 2 && !r.opts[1].acts.length) r.ask = 1; if (/base cost/.test(b) || /\[\[boosted\]\]/.test(b)) { const one = /\[\[boosted\]\]/.test(b) && !/\[\[fleeting\]\]/.test(b); if (/base cost/.test(b)) markBase(r, one); else if (one) markBo(r); } return r; }
    return spec(b);
  });
  const markBo = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(markBo); return; } if (o.fb) o.bo = 1; for (const k of ['act', 'then', 'list', 'opts', 'acts', 't', 'o']) if (o[k]) markBo(o[k]); };
  function spec(b) {
    for (const [re, f] of SPEC) { const m = b.match(re); if (m) { const r = f(m, b); if (r) return r; } }
    const v = verb(b); if (v) return v; const y = b.match(/^you may (.+)$/); if (y) { const w = verb(y[1].replace(/^have (.+?) (gain|lose|defect)(?= |$)/, '$1 $2s').replace(/^have (.+?) switch expeditions$/, '$1 switches expeditions')); if (w) { if (w.k === 'multi') w.a.opt = true; else w.opt = true; return w; } } return null;
  }
  // Phrases que l'ancienne lecture comprenait mal ou en deux étapes : la nouvelle passe d'abord
  const NEWB = /^you may |\[rush\]|the next |^create |creates? an? \[|\bdefects?\b|, then |\. then,? |if you do|if you don't|\binstead\b|\bit gains\b|\bit loses\b|\bthis way\b/;
  const parseBody = memo(body => {
    const b = NORM(body); if (!b) return null;
    for (const [re, f] of WHOLE) { const m = b.match(re); if (m) { const r = f(m, b); if (r) return r; } }
    if ((NEWB.test(b) || /[a-z\]}\d]\. /.test(b)) && !/^(?:if i'm \[\[boosted\]\], )?(?:roll a die(?:\. on an? [^.]+)+$|reveal the top card of your deck\. if it's an? [^.]+, (?:draw it|put it in reserve)(?!.*if it's not))/.test(b)) { const r = chain(b); if (r) return r; }
    const o = parseBodyOld(body); if (o) { const r = JSON.parse(JSON.stringify(o)); if (/base cost/.test(b)) markBase(r, /\[\[boosted\]\]/.test(b) && !/\[\[fleeting\]\]/.test(b)); else if (/\[\[boosted\]\]/.test(b) && !/\[\[fleeting\]\]/.test(b)) markBo(r); return r; }
    return chain(b);
  });
  // Listes à puces : « Choisissez… », « selon le nombre… », « répétez… »
  function bullets(A) {
    const h = NORM(A.b).replace(/:$/, ''); let m, tk = ''; const B = A.bl.map(x => { const k = x.t.match(/^Create an? (\[[^\]]+\])(?: (\w+ token))?/i); if (k) tk = k[1] + ' ' + (k[2] || 'Soldier token'); const t = x.t.replace(/^Create one in /i, () => 'Create a ' + tk + ' in ').replace(/^(Create an? \[[^\]]+ \d\/\d\/\d\]) in /i, '$1 Soldier token in '); return { bi: x.i, t, b: NORM(t) }; });
    const each = f => { const L = []; for (const x of B) { const y = f(x); if (!y) return null; L.push(y); } return L; };
    const one = x => { const k = x.b.match(/^\{t\} ?: ?(.+)$/); if (k) { const y = parseBody(k[1]); return y && [{ k: 'selfFlag', f: 'ex', v: true }].concat(y); } return parseBody(x.t); };
    if (/(?:^|[.,] |then,? )roll a die$/.test(h) && B.every(x => /^on an? \d/.test(x.b))) return chain(h + '. ' + B.map(x => x.b).join('. '));
    if ((m = h.match(/^(.+?),? you may choose both\. otherwise, choose one$/))) {
      const o = each(x => { const y = one(x); return y && { label: x.t.replace(/[\[\]#]/g, ''), bi: x.bi, acts: y }; }); if (!o) return null; const both = [{ k: 'options', n: 2, opts: o, upto: 1 }], un = [{ k: 'options', n: 1, opts: o }], pre = m[1].replace(/,$/, ''); let k;
      if ((k = pre.match(/^if (.+)$/)) && condKnown(k[1])) return [{ k: 'if', c: k[1], t: both, o: un }];
      if ((k = pre.match(/^(.+)\. if you do$/))) { const y = chain(k[1]), Y = y && CP(y), l = Y && lastChoice(Y), t0 = Y && topChoice(Y); if (!l || !t0) return null; attach(l, both); if (t0.k === 'options') t0.opts[1].acts = t0.opts[1].acts.concat(un); else t0.els = (t0.els || []).concat(un); return Y; }
      return null;
    }
    const opts = () => each(x => { const y = one(x); return y && { label: x.t.replace(/[\[\]#]/g, ''), bi: x.bi, acts: y }; });
    const rep = /(?:pick|choose) the same option multiple times/.test(h); const head = h.replace(/[.,] you may (?:pick|choose) the same option multiple times/, '');
    if ((m = head.match(/^choose (up to )?(one|two|three)$/))) { const o = opts(); return o && [{ k: 'options', n: nw(m[2]), opts: o, rep, upto: m[1] ? 1 : 0 }]; }
    if ((m = head.match(/^choose x\+1, where x is my number of (\w+) counters$/))) { const o = opts(); return o && [{ k: 'options', per: 'my ' + m[1] + ' counters', add: 1, opts: o, rep }]; }
    if (/^choose up to the number of cards in your landmarks$/.test(head)) { const o = opts(); return o && [{ k: 'options', per: 'cards in your landmarks', opts: o, upto: 1 }]; }
    if ((m = head.match(/^choose one\. if (.+), you may choose both$/)) && condKnown(m[1])) { const o = opts(); return o && [{ k: 'if', c: m[1], t: [{ k: 'options', n: 2, opts: o, upto: 1 }], o: [{ k: 'options', n: 1, opts: o }] }]; }
    if (/^choose one, or exhaust a permanent you control to choose both$/.test(head)) { const o = opts(); return o && [{ k: 'choose', kind: 'flt', opt: true, f: { z: PLAY, ty: 'P', who: 'me', nex: true }, act: { k: 'flag', f: 'ex', then: [{ k: 'options', n: 2, opts: o }] }, els: [{ k: 'options', n: 1, opts: o }], label: 'Épuiser un de tes permanents pour avoir les deux effets ?' }]; }
    if (/^roll a die\. on a 6\+, you may choose both, otherwise choose one$/.test(head)) { const o = opts(); return o && [{ k: 'dice', outs: [{ lo: 6, hi: 6, acts: [{ k: 'options', n: 2, opts: o, upto: 1 }] }, { lo: 1, hi: 5, acts: [{ k: 'options', n: 1, opts: o }] }] }]; }
    if (/^sacrifice a feat to choose one, or sacrifice a \[\[completed\]\] feat to choose two$/.test(head)) { const o = opts(); return o && [{ k: 'choose', kind: 'flt', opt: true, f: { z: PLAY, sub: ['feat'], who: 'me' }, act: { k: 'discard', sac: true, then: [{ k: 'if', q: 1, c: 'it was done', t: [{ k: 'options', n: 2, opts: o }], o: [{ k: 'options', n: 1, opts: o }] }] } }]; }
    if ((m = head.match(/^do the following x\+1 times, where x is my number of (\w+) counters$/))) { const y = one(B[0]); return y && B.length === 1 ? [{ k: 'times', per: 'my ' + m[1] + ' counters', add: 1, acts: y }] : null; }
    if (/^do this for each player, starting with you$/.test(head)) { const y = one(B[0]); return y && [{ k: 'eachP', acts: y }]; }
    if ((m = head.match(/^do this once for each (".+?" in your discard pile)$/))) { const y = one(B[0]); return y && [{ k: 'times', per: m[1], acts: y }]; }
    if ((m = head.match(/^(.+)\. then,? (?:depending on the number of boosts removed this way|if the number of cards discarded this way is)$/))) {
      const pre = chain(m[1]), cum = /discarded/.test(head); const o = each(x => { const k = x.b.match(/^(\d+)(\+|-(\d+))?[,:]? (.+)$/); if (!k) return null; const y = parseBody(k[4]); return y && { lo: +k[1], hi: k[2] === '+' ? 999 : +(k[3] || k[1]), acts: y }; }); if (!pre || !o) return null; if (cum) o.forEach(z => z.hi = 999); return pre.concat([{ k: 'sw', outs: o }]);
    }
    if ((m = head.match(/^(.+)\. then,? depending on the number of characters in your expeditions$/))) { const pre = chain(m[1]), o = each(x => { const k = x.b.match(/^(\d+)\+: (.+)$/); const y = k && parseBody(k[2].replace(/^i also /, 'i ').replace(/^each other character in your expeditions also gains/, 'each other character in your expeditions gains')); return y && { lo: +k[1], acts: y }; }); return pre && o && attachTail(pre, [{ k: 'cum', per: 'characters you control', outs: o }]); }
    if (/^reveal the top card of your deck\. if its hand cost is$/.test(head)) { const o = each(x => { const k = x.b.match(/^\{(\d+)\} or (more|less), (.+)$/); const y = k && parseBody(k[3]); return y && { k: 'if', q: 1, c: 'its hand cost is {' + k[1] + '} or ' + k[2], t: y, o: [] }; }); return o && [{ k: 'revTop', then: o }]; }
    return null;
  }
  const attachTail = (a, y) => a.concat(y);
