  // ---------- Phrases d'effet : lecture générale ----------
  const FL = 'fleeting|anchored|asleep';
  const cap = w => w.replace(/\b\w/g, c => c.toUpperCase());
  const TOKRE = "(?:an? |one |two |three |four |(\\d+) )?\\[([^\\]]+?) (\\d+)\\/(\\d+)\\/(\\d+)\\](?: ([a-z ]+?))?(?: tokens?)?";
  const TOK = (n, a, b, c, t) => ({ n: cap(n), p: [+a, +b, +c], type: t || '' });
  const QTY = x => { const m = x.match(/^(an?|one|two|three|four|\d+) /); return m ? nw(m[1]) || 1 : 1; };
  // Ce que gagne une carte : « 1 boost », « [[Fleeting]] », « 2 boosts and [[Anchored]] »…
  function gain(x, W) { // W : 'it' (la cible) ou 'me' (la carte elle-même)
    x = x.trim(); let m; const B = n => W === 'me' ? { k: 'selfBoostN', n } : { k: 'itB', n }, F = (f, v) => W === 'me' ? { k: 'selfFlag', f, v } : { k: v ? 'itF' : 'itUnflag', f };
    if ((m = x.match(/^(\d+) boosts?$/))) return [B(+m[1])];
    if ((m = x.match(/^(\d+) boosts?,? up to a max of (\d+)(?: boosts? on (?:me|it))?$/))) return [W === 'me' ? { k: 'selfBoost', n: +m[1], max: +m[2] } : { k: 'itB', n: +m[1], max: +m[2] }];
    if ((m = x.match(new RegExp('^\\[\\[(' + FL + ')\\]\\]$')))) return [F(m[1], true)];
    if ((m = x.match(/^x(?:\+(\d+))? boosts?, where x (?:is|equals) (?:the (?:final )?result)$/))) return [{ k: W === 'me' ? 'selfRoll' : 'itRoll', add: +(m[1] || 0) }];
    if ((m = x.match(/^x(?:\+(\d+))? boosts?, where x is my number of (\w+) counters$/))) return [{ k: 'perN', per: 'my ' + m[2] + ' counters', add: +(m[1] || 0), acts: [B('N')] }];
    if ((m = x.match(/^as many boosts as its highest statistic(?:, up to a max of (\d+)(?: boosts on me)?)?$/))) return [{ k: 'boostLi', max: m[1] ? +m[1] : null }];
    if ((m = x.match(/^its subtypes and x boosts, where x equals its highest statistic$/))) return [{ k: 'boostLi', sub: 1 }];
    if ((m = x.match(/^(\d+) boosts? per (.+?)(?:, up to a max of (\d+)(?: boosts? on me)?)?$/)) && perKnown(m[2])) return [W === 'me' ? { k: 'boostPer', n: +m[1], per: m[2], max: m[3] ? +m[3] : null } : { k: 'perN', per: m[2], acts: [B('N')] }];
    if ((m = x.match(/^(\w+) (\w+) counters?(?:, up to a max of (\d+))?$/)) && nw(m[1]) && !/boost/.test(m[2]) && W === 'me') return [{ k: 'ctr', n: nw(m[1]), name: m[2], max: m[3] ? +m[3] : null }];
    if (W === 'it' && (m = x.match(/^\[\[(\w+)\]\], \[\[(\w+)\]\],? or \[\[(\w+)\]\]$/))) return [{ k: 'options', n: 1, opts: [m[1], m[2], m[3]].map(f => ({ label: 'Gagne ' + ({ fleeting: 'Fugace', anchored: 'Ancré', asleep: 'Endormi' })[f], acts: [{ k: 'itF', f }] })) }];
    if ((m = x.match(/^(.+?),? (?:and|then)(?: (gains?|loses?))? (.+)$/))) { const a = gain(m[1], W), b = /^lose/.test(m[2] || '') ? lose(m[3], W) : gain(m[3], W); return a && b ? a.concat(b) : null; }
    return null;
  }
  function lose(x, W) {
    let m; x = x.trim();
    if ((m = x.match(new RegExp('^\\[\\[(' + FL + ')\\]\\]$')))) return [W === 'me' ? { k: 'selfFlag', f: m[1], v: false } : { k: 'itUnflag', f: m[1] }];
    if ((m = x.match(/^all (?:its |my )?boosts$/))) return [W === 'me' ? { k: 'selfBoostN', n: -99 } : { k: 'itB', n: -99 }];
    if ((m = x.match(/^(\d+) boosts?$/))) return [W === 'me' ? { k: 'selfBoostN', n: -m[1] } : { k: 'itB', n: -m[1] }];
    if ((m = x.match(/^(.+?) and gains? (.+)$/))) { const a = lose(m[1], W), b = gain(m[2], W); return a && b ? a.concat(b) : null; }
    return null;
  }
  // Actions sur « il / elle » (la carte visée juste avant)
  function itActs(q) {
    let m; q = q.replace(/^(?:they each|they|that character|that card|it also|the (?:next )?character) (?=gain|lose|switch|defect|activate)/, 'it ').replace(/^it (gain|lose|activate|defect)(?= |$)/, 'it $1s').replace(/^it switch /, 'it switches ');
    if ((m = q.match(/^it gains (.+)$/))) return gain(m[1], 'it');
    if ((m = q.match(/^it loses (.+)$/))) return lose(m[1], 'it');
    if ((m = q.match(/^it is \[\[(\w+)\]\]$/))) return null;
    if (/^it switches expeditions$/.test(q)) return [{ k: 'itSwitch' }];
    if (/^it defects$/.test(q)) return [{ k: 'itDefect' }];
    if ((m = q.match(/^you may (?:have it|have that character) (gain|lose|switch|defect)(.*)$/))) { const y = itActs('it ' + (m[1] === 'switch' ? 'switches' : m[1] + 's') + m[2]); return y && [ask(y)]; }
    if ((m = q.match(/^you may give it (\d+) boosts?$/))) return [ask([{ k: 'itB', n: +m[1] }])];
    if ((m = q.match(/^give it (.+)$/))) return gain(m[1], 'it');
    if (/^(?:exhaust it|then exhaust it)$/.test(q)) return [{ k: 'itEx' }];
    if (/^ready it$/.test(q)) return [{ k: 'itReady' }];
    if (/^(?:discard|sacrifice) it$/.test(q)) return [{ k: 'itOut', sac: /^sac/.test(q) }];
    if (/^send it to reserve$/.test(q)) return [{ k: 'itRes' }];
    if (/^draw it$/.test(q)) return [{ k: 'itHand' }];
    if (/^put it in reserve$/.test(q)) return [{ k: 'itRes' }];
    if (/^you may then put it in your hand$/.test(q)) return [ask([{ k: 'itHand' }])];
    if (/^(?:it|she|he) activates its \{j\} abilities$/.test(q)) return [{ k: 'itJ', tr: 'j' }];
    if (/^it activates (?:its|one of its) \{(d|r)\} abilit(?:y|ies)$/.test(q)) return [Object.assign({ k: 'itJ', tr: q.match(/\{(d|r)\}/)[1] }, /one of its/.test(q) ? { one: 1 } : {})];
    if (/^(?:i activate one of its \{r\} abilities as if it (?:was|were) mine)$/.test(q)) return [{ k: 'asMine' }];
    if (/^its (?:controller|owner) draws a card$/.test(q)) return [{ k: 'whoDraws', own: /owner/.test(q) }];
    if ((m = q.match(/^its (controller|owner) (\[exhausted resupplies\]|\[resupplies\])$/))) return [{ k: 'whoResup', own: m[1] === 'owner', ex: /exhausted/.test(m[2]) }];
    if (/^they \[resupply\]$/.test(q)) return [{ k: 'whoResup' }];
    if (/^(?:you )?take control of it$/.test(q)) return [{ k: 'itTake' }];
    if ((m = q.match(new RegExp('^create ' + TOKRE + ' in (its expedition|the companion expedition of its owner|each of those characters\' expeditions)$')))) return [{ k: 'tokIt', tok: TOK(m[2], m[3], m[4], m[5], m[6]), at: /companion/.test(m[7]) ? 'ownC' : 'its' }];
    if ((m = q.match(/^create an? \[(aerolith|manaseed)\] token in (its controller's|its owner's|that player's) landmarks$/))) return [{ k: 'lmIt', n: cap(m[1]) }];
    if ((m = q.match(/^we both gain (.+)$/)) && !/^\[\[/.test(m[1])) { const a = gain(m[1], 'it'), b = gain(m[1], 'me'); return a && b && a.concat(b); }
    if (/^put it in its owner's mana zone$/.test(q)) return [{ k: 'itMana' }];
    if (/^it activates one of its \{j\} abilities$/.test(q)) return [{ k: 'itJ', tr: 'j', one: 1 }];
    if (/^i activate all of its \{r\} abilities as if they were mine$/.test(q)) return [{ k: 'asMine', all: 1 }];
    if (/^we both gain \[\[(\w+)\]\]$/.test(q)) { const f = q.match(/\[\[(\w+)\]\]/)[1]; return [{ k: 'itF', f }, { k: 'selfFlag', f, v: true }]; }
    if (/^you may (?:immediately )?play it for free(?: and it gains \[\[fleeting\]\])?$/.test(q)) return [ask([{ k: 'playId', free: 1, noH: 1, fl: /fleeting/.test(q) }])];
    if ((m = q.match(/^you may (?:immediately )?play it for \{(\d+)\} less$/))) return [{ k: 'playId', less: +m[1], opt: 1 }];
    if (/^play it for free$/.test(q)) return [{ k: 'playId', free: 1, noH: 1 }];
    if (/^its controller moves their other expedition forward one region$/.test(q)) return [{ k: 'otherFwd' }];
    if (/^you may play it for free or put it into your hand$/.test(q)) return [{ k: 'options', n: 1, opts: [{ label: 'La jouer gratuitement', acts: [{ k: 'playId', free: 1, noH: 1 }] }, { label: 'La mettre dans ma main', acts: [{ k: 'itHand' }] }] }];
    if (/^your opponents can't play cards with that name this day$/.test(q)) return [{ k: 'itBan' }];
    if (/^return it to your reserve$/.test(q)) return [{ k: 'itRes' }];
    return null;
  }
  const ask = (y, n) => ({ k: 'options', n: 1, ask: 1, opts: [{ label: 'Oui', acts: y }, { label: 'Non', acts: n || [] }] });
  // Une phrase « verbe + cible » → [{ k: 'choose', kind: 'flt', f, … }]
  const TG = (o, act, x) => {
    const a = Object.assign({ k: 'choose', kind: 'flt', f: o.f, act }, x || {}); if (o.opt) a.opt = true;
    if (o.n > 1) return { k: 'multi', n: o.n, any: !!o.opt, a: Object.assign(a, { opt: o.opt || a.opt }) };
    return a;
  };
  function verb(x) {
    let m, o;
    const t = (s, act, ex) => { o = np(s); return o ? TG(o, act, ex) : null; };
    if ((m = x.match(/^discard (.+)$/)) && !/ at random|the top|the rest|the other|all other|^discard your hand|^discard (?:each|all)/.test(x)) return t(m[1], { k: 'discard' });
    if ((m = x.match(/^sacrifice (.+)$/)) && !/^sacrifice (?:me|it|all)/.test(x)) { o = np(m[1]); if (!o) return null; o.f = Object.assign({ who: 'me' }, o.f); if (!o.f.ty && o.f.tok && !o.f.sub) o.f.z = PLAY; return TG(o, { k: 'discard', sac: true }); }
    if ((m = x.match(/^exhaust (?:a permanent (?:you|they) control or a card in (?:your|their) reserve)$/))) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', who: 'me', nex: 1 }, { z: ['reserve'], who: 'me', nex: 1 }] }, act: { k: 'flag', f: 'ex' } };
    if (/^ready target permanent in play or target card in reserve$/.test(x)) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', ex: true }, { z: ['reserve'], ex: true }] }, act: { k: 'flag', f: 'ex', ready: true } };
    if (/^exhaust target permanent in play or target card in reserve$/.test(x)) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', nex: 1 }, { z: ['reserve'], nex: 1 }] }, act: { k: 'flag', f: 'ex' } };
    if ((m = x.match(/^exhaust (.+)$/)) && !/^exhaust (?:me|it|all)/.test(x)) { o = np(m[1]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { nex: 1 }) }), { k: 'flag', f: 'ex' }) : null; }
    if ((m = x.match(/^ready (.+)$/)) && !/mana orb|^ready (?:me|it|all)/.test(x)) { o = np(m[1]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { ex: true }) }), { k: 'flag', f: 'ex', ready: true }) : null; }
    if ((m = x.match(/^send to reserve (.+)$/)) || (m = x.match(/^send (.+?) to reserve$/))) return /^(?:me|it|each)/.test(m[1]) ? null : t(m[1], { k: 'toReserve' });
    if ((m = x.match(/^return (.+?) to (?:its owner's|your) hand$/))) return /^(?:me|it)$/.test(m[1]) ? null : t(m[1], { k: 'toHand' });
    if ((m = x.match(/^return (.+?) to the top of its owner's deck$/))) return t(m[1], { k: 'toDeckTop' });
    if ((m = x.match(/^put (.+?) in its owner's mana zone$/))) return t(m[1], { k: 'toMana' });
    if ((m = x.match(/^put (.+?) in your mana zone(, exhausted|,? as a ready mana orb)?$/)) && !/^(?:me|the top)/.test(m[1])) return t(m[1], { k: 'toMana', ready: /ready/.test(m[2] || '') ? 1 : 0 });
    if ((m = x.match(/^put (.+?) on top of your deck$/))) return t(m[1], { k: 'toDeckTop' });
    if ((m = x.match(/^put (.+?) in reserve$/)) && !/^(?:me|it)$/.test(m[1])) return t(m[1], { k: 'toReserve' });
    if ((m = x.match(/^take control of (.+?)(?:, putting it in my expedition if it's an expedition permanent)?$/)) && m[1] !== 'it') return t(m[1], { k: 'take' });
    if ((m = x.match(/^give (\d+) boosts? to (.+)$/))) return t(m[2], { k: 'boost', n: +m[1] });
    if ((m = x.match(/^give (.+?) (\d+) boosts?$/)) && !/^(?:me|it)$/.test(m[1])) return t(m[1], { k: 'boost', n: +m[2] });
    if ((m = x.match(/^\[augment\] (.+)$/))) { o = np(m[1]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { ctr: 1 }) }), { k: 'augment' }) : null; }
    if ((m = x.match(/^activate the \{j\} abilities of (.+)$/))) return t(m[1], { k: 'activateJ' });
    if (/^\[sabotage\]$/.test(x)) return { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'] }, act: { k: 'discard' }, sab: 1 };
    if ((m = x.match(/^\[sabotage\] (.+)$/))) { o = np(/reserve/.test(m[1].replace(/with reserve cost/, '')) ? m[1] : m[1] + ' in reserve'); if (!o) return null; return Object.assign(TG(o, { k: 'discard' }), { opt: true, sab: 1 }); }
    if ((m = x.match(/^remove (?:up to )?(\d+) counters? from (.+)$/))) { o = np(m[2]); return o ? TG(Object.assign(o, { f: Object.assign({}, o.f, { ctr: 1 }) }), { k: 'rmCtr', n: +m[1] }) : null; }
    if ((m = x.match(/^spend (\d+|one|two|three) counters? from (?:a card you control or in your reserve|a card in your reserve or landmarks)$/))) return { k: 'choose', kind: 'flt', f: { z: /landmarks/.test(x) ? ['lm', 'reserve'] : ['exp', 'lm', 'reserve'], who: 'me', ctr: nw(m[1]) }, act: { k: 'rmCtr', n: nw(m[1]) } };
    if ((m = x.match(/^spend (\d+) boosts? from (?:a character you control)$/))) return { k: 'choose', kind: 'flt', f: { z: ['exp'], who: 'me', ty: 'C', bmin: +m[1] }, act: { k: 'boost', n: -m[1] } };
    if ((m = x.match(/^reveal (an? .+? from your hand)$/))) return t(m[1], { k: 'reveal' });
    if ((m = x.match(/^(.+?),? (?:they |it )?(?:each )?(gains?|loses?|switch(?:es)? expeditions|defects?|activates?)(?: (.+))?$/)) && !/^(?:i|we|it|they|that character|each|characters|the next|all|your|my|both|target (?:opponent|player|expedition))\b/.test(m[1])) {
      o = np(m[1]); if (!o) return null; const v = m[2];
      // « Plants you control… gain » : un pluriel sans cible ni nombre, c'est toutes
      if (!o.tgt && !o.opt && o.n === 1 && /^gain|^lose/.test(v)) { const w = m[1].replace(/^(?:other |exhausted |\[\[\w+\]\] |non-\w+ )+/, '').split(' ')[0]; if (w !== SING(w) && (SUBS.includes(SING(w)) || /^(?:characters|permanents|cards|tokens)$/.test(w))) { const y = /^gain/.test(v) ? gain((m[3] || '').replace(/ instead$/, ''), 'it') : lose(m[3] || '', 'it'); return y && { k: 'all', f: o.f, acts: y, ask: null }; } }
      if (/^switch/.test(v)) return TG(o, { k: 'switch' });
      if (/^defect/.test(v)) return TG(o, { k: 'defect' });
      if (/^activate/.test(v)) return /^its \{j\} abilities$/.test(m[3] || '') ? TG(o, { k: 'activateJ' }) : null;
      const a = /^gain/.test(v) ? gain((m[3] || '').replace(/ instead$/, ''), 'it') : lose(m[3] || '', 'it'); if (!a) return null;
      return TG(o, actOf(a));
    }
    return null;
  }
  // La première action devient le geste principal (l'ordinateur s'en sert pour ne pas aider l'adversaire), le reste suit
  function actOf(a) {
    const h = a[0], r = a.slice(1); let act;
    if (h.k === 'itB' && h.max == null && typeof h.n === 'number' && h.n > 0) act = { k: 'boost', n: h.n }; else if (h.k === 'itF') act = { k: 'flag', f: h.f }; else if (h.k === 'itUnflag') act = { k: 'unflag', f: h.f }; else return { k: 'noop', then: a };
    if (r.length) act.then = r; return act;
  }
  // Une phrase complète → liste d'actions, ou null
  const sentence = memo(q0 => {
    let q = q0, m; const one = x => { const a = parseAction(x); return a ? [a] : null; };
    { const a = one(q); if (a) return a; } { const a = itActs(q); if (a) return a; }
    if ((m = q.match(/^after rest, (.+)$/))) { const y = chain(m[1]); return y && [{ k: 'afterRest', acts: y }]; }
    // « Si… »
    if ((m = q.match(/^if (.+?), (.+)$/))) { for (let i = m[1].length; i >= 0;) { const c = q.slice(3, 3 + i); if (condKnown(c)) { const r = q.slice(3 + i + 2), y = chain(r); if (y) return [{ k: 'if', c, t: y, o: [] }]; } const j = q.indexOf(', ', 3 + i + 1); if (j < 0) break; i = j - 3; } return null; }
    if ((m = q.match(/^unless (.+?), (.+)$/)) && condKnown(m[1])) { const y = chain(m[2]); if (y) return [{ k: 'if', c: m[1], t: [], o: y }]; }
    if ((m = q.match(/^(.+?) unless (.+)$/)) && condKnown(m[2])) { const y = chain(m[1]); if (y) return [{ k: 'if', c: m[2], t: [], o: y }]; }
    for (let i = q.indexOf(' if '); i > 0; i = q.indexOf(' if ', i + 1)) { const c = q.slice(i + 4); if (condKnown(c)) { const y = chain(q.slice(0, i)); if (y) return [{ k: 'if', c, t: y, o: [] }]; } }
    // « Vous pouvez… » / « Vous pouvez X pour Y »
    if ((m = q.match(/^you may (.+)$/))) {
      const r = m[1].replace(/^have (?=.+ (?:gain|lose|switch|defect))/, '').replace(/^(.+?) (gain|lose|defect)(?= |$)/, (x, a, v) => /^(?:target|another|up to|me|it|that)/.test(a) ? a + ' ' + v + 's' : x).replace(/ switch expeditions$/, ' switches expeditions');
      let k = r.match(/^(.+?) to (?!reserve$|its owner|your hand|give .+ to )(.+)$/) || r.match(/^(.+?) to (give .+)$/); if (/^give .+ to /.test(r) || /^(?:send|return) /.test(r)) k = r.match(/^((?:send|return) .+? to (?:reserve|its owner's hand|your hand)) to (.+)$/);
      const y1 = k && chain(k[1].replace(/^me gains /, 'i gain ')), y2 = k && y1 && chain(k[2]);
      if (y1 && y2) return [optional(y1, y2)];
      const y = r === m[1] || !/^me /.test(r) ? chain(r) : chain(r.replace(/^me (gain|lose)s? /, 'i $1 ').replace(/^me switches expeditions$/, 'switch my expedition'));
      if (y) return [optional(y, [])];
      return null;
    }
    // Deux actions dans une phrase
    if ((m = q.match(/^(.+?),? then (.+)$/)) || (m = q.match(/^(.+?) and (?=i |my |you |create |draw |its |ready |sacrifice |discard |\[)(.+)$/))) { const y = chain(m[1] + '. then, ' + m[2]); if (y) return y; }
    if ((m = q.match(/^((?:spend|pay|discard|sacrifice|exhaust) .+?) to (.+)$/))) { const a = chain(m[1]), b = a && chain(m[2]); if (a && b) { const z = CP(a); if (z[0].k === 'selfFlag' && z[0].f === 'ex') return [{ k: 'selfEx', then: CP(b) }]; if (isCh(z[z.length - 1])) attach(z[z.length - 1], b); else z.push(...CP(b)); return z; } }
    if ((m = q.match(/^(target .+?), (they .+)$/)) || (m = q.match(/^(.+?), (it .+)$/))) { const y = chain(m[1] + '. ' + m[2]); if (y) return y; }
    return null;
  });
  // Rend facultative une suite d'actions : un choix devient « tu peux », le reste une question Oui / Non
  function optional(y1, y2) {
    const f = y1[0], rest = y1.slice(1).concat(y2);
    if (['choose', 'multi', 'playNow', 'payChoose'].includes(f.k)) { const g = JSON.parse(JSON.stringify(f)); if (g.k === 'multi') { g.a.opt = true; g.min = 1; } else g.opt = true; return rest.length ? then(g, rest) : g; }
    if (f.k === 'payMana' || f.k === 'spendBoost' || f.k === 'spendCtr' || f.k === 'chooseCtr') return ask([then(JSON.parse(JSON.stringify(f)), rest)]);
    return ask(y1.concat(y2));
  }
  // Accroche une suite à une action (elle n'a lieu que si l'action a vraiment été faite)
  function then(f, y) {
    const P = o => { o.then = (o.then ? [].concat(o.then) : []).concat(y); };
    if (f.k === 'choose') { f.act = Object.assign({}, f.act); P(f.act); } else if (f.k === 'multi') f.fin = (f.fin || []).concat(y); else P(f);
    return f;
  }
  // Dernier choix d'une suite, en descendant dans ses conséquences : « il », « si vous le faites » parlent de lui
  const CHK = ['choose', 'multi', 'playNow', 'payMana', 'spendBoost', 'spendCtr', 'chooseCtr', 'resupply', 'oppResupply', 'revTop', 'chooseExp', 'expMove', 'roll', 'oppHandRev', 'dropOrb', 'tok', 'token', 'sig', 'eachChoose', 'chooseOpp', 'oppSac'];
  const isCh = a => CHK.includes(a.k) || (a.k === 'options' && a.ask) || (a.k === 'all' && a.ask === 'exp') || a.k === 'forcePass';
  const tail = a => a.k === 'choose' || a.k === 'eachChoose' || a.k === 'chooseOpp' ? (a.act || {}).then : a.k === 'multi' ? a.fin || (a.a.act || {}).then : a.k === 'options' && a.ask ? a.opts[0].acts : a.k === 'if' || a.k === 'ifR' ? a.t : a.then;
  const deep = a => { const L = [].concat(tail(a) || []), z = L[L.length - 1]; if (z && (isCh(z) || ((z.k === 'if' || z.k === 'ifR') && endCh(z)))) return deep(z); return a; };
  const endCh = a => { const L = [].concat(tail(a) || []), z = L[L.length - 1]; return !!z && (isCh(z) || ((z.k === 'if' || z.k === 'ifR') && endCh(z))); };
  const lastChoice = L => { const a = L[L.length - 1]; if (a && (isCh(a) || (a.k === 'if' && endCh(a)))) return deep(a); for (let i = L.length - 2; i >= 0; i--) if (isCh(L[i])) return deep(L[i]); return null; };
  const ITQ = /\b(?:it|its|they|them|that character|that player|that player's|that card|that expedition|this way|that name|the target|the hand cost|the base cost|we both|each of (?:its|those) characters|those characters'?|an ascended expedition)\b/;
  // Suite de phrases. « Si vous le faites », « Sinon », « il… » se rattachent au choix précédent.
  const chain = memo(t => {
    const L = split(t); let out = [], did = null;
    for (let i = 0; i < L.length; i++) {
      let q = L[i].replace(/^then,? /, '').replace(/^(.+[^,]) instead$/, '$1'), m; const last = lastChoice(out), prev = out[out.length - 1];
      if ((m = q.match(/^if you (?:do|did),? (.+)$/)) || (m = q.match(/^when you do,? (.+)$/)) || (m = q.match(/^if it does,? (.+)$/))) { const y = part(m[1]); if (!y || !last) return null; attach(last, y); did = topChoice(out); continue; }
      if ((m = q.match(/^if you (?:don't|can't|didn't),? (.+)$/))) { const y = part(m[1]); const top = topChoice(out); if (!y || !top) return null; if (top.k === 'options') top.opts[1].acts = top.opts[1].acts.concat(CP(y)); else top.els = (top.els || []).concat(CP(y)); continue; }
      if ((m = q.match(/^otherwise,? (.+)$/)) && did && prev === did) { const y = part(m[1]); if (!y) return null; if (did.k === 'options') did.opts[1].acts = did.opts[1].acts.concat(CP(y)); else did.els = (did.els || []).concat(CP(y)); did = null; continue; }
      if ((m = q.match(/^otherwise,? (.+)$/)) && prev && rollIn([prev])) { const r = [].concat(tail(rollIn([prev])) || []), l = r[r.length - 1]; if (l && l.k === 'ifR' && l.hi === 99 && l.lo > 1) { const y = part(m[1]); if (!y) return null; attach(rollIn(out), [{ k: 'ifR', lo: 1, hi: l.lo - 1, t: y }]); continue; } }
      if ((m = q.match(/^otherwise,? (.+)$/))) { const y = part(m[1]); if (!y || !prev) return null; const g = deepIf(prev); if (!g) return null; g.o = (g.o || []).concat(CP(y)); continue; }
      const R = rollIn(out); if (R && /^on an? \d|\b(?:the|die's)(?: final)? result\b|\{x\}|^when you roll/.test(q)) { const y = sentence(q.replace(/^when you roll an? (\d(?:-\d|\+)?) this way (?:—|,) /, 'on a $1, ')); if (y) { if (/^that opponent targets/.test((q.match(/this way (?:—|,) (.+)$/) || [])[1] || '') && L[i + 1] === 'exhaust it') { y[0].t[0].act = { k: 'flag', f: 'ex' }; i++; } attach(R, y); continue; } }
      // « Ciblez un personnage, puis… » : la suite dépend de cette cible
      if (last && last.k === 'choose' && last.act && last.act.k === 'noop' && !(last.act.then || []).length && !last.opt && /^roll a die/.test(q)) { const y = sentence(q); if (y) { attach(last, y); continue; } }
      const V = prev && prev.k === 'revTop' ? prev : null; if (V && /revealed card/.test(q)) { const y = sentence(q); if (y) { attach(V, y); continue; } }
      if (last && ITQ.test(q) && !/^(?:if i\b|you control)/.test(q)) {
        const y = itActs(q) || itIf(q) || (['chooseExp', 'expMove', 'all', 'lmTok'].includes(last.k) || /^i gain .*\bits\b/.test(q) ? sentence(q) : null); if (y) { attach(last, y); continue; }
      }
      const y = sentence(q); if (!y) return null; if (y[0].handCost && last) { last.hc = 1; continue; } out = out.concat(JSON.parse(JSON.stringify(y)));
    }
    return out.length ? out : null;
  });
  const topChoice = L => { for (let i = L.length - 1; i >= 0; i--) if (isCh(L[i])) return L[i]; return null; };
  const part = q => itActs(q) || itIf(q) || sentence(q) || chain(q);
  // « S'il… » : condition sur la cible, puis une action
  function itIf(q) {
    let m; if ((m = q.match(/^if (.+?), (.+?), otherwise,? (.+)$/)) && condKnown(m[1])) { const y = part(m[2]), z = part(m[3]); if (y && z) return [{ k: 'if', c: m[1], t: y, o: z }]; }
    if ((m = q.match(/^if (.+?), (.+)$/)) && condKnown(m[1])) { const y = part(m[2]); if (y) return [{ k: 'if', c: m[1], t: y, o: [] }]; }
    if ((m = q.match(/^unless (.+?), (.+)$/)) && condKnown(m[1])) { const y = part(m[2]); if (y) return [{ k: 'if', c: m[1], t: [], o: y }]; }
    if ((m = q.match(/^(.+?),? (?:and|then) (.+)$/))) { const a = itActs(m[1]) || itIf(m[1]), b = a && (itActs(m[2].replace(/^(gains?|loses?) /, 'it $1 ')) || sentence(m[2])); if (a && b) return a.concat(b); }
    return null;
  }
  const CP = x => JSON.parse(JSON.stringify(x));
  // Un lancer de dé peut être caché dans la suite d'un choix
  const rollIn = L => { for (const a of [].concat(L || [])) { if (!a) continue; if (a.k === 'roll') return a; const r = rollIn(tail(a)); if (r) return r; } return null; };
  function attach(last, y) {
    y = CP(y);
    // « Vous pouvez l'endormir » après « créez un jeton… » : le jeton est dans la même condition
    const L = [].concat(tail(last) || []), z = L[L.length - 1]; if (z && z.k === 'if' && z.t.length && z.t[z.t.length - 1].k === 'tokIt' && y[0].k === 'options') { z.t = z.t.concat(y); return; }
    if (last.k === 'options') last.opts[0].acts = last.opts[0].acts.concat(y); else if (last.k === 'multi') { last.a.act = Object.assign({}, last.a.act); last.a.act.then = [].concat(last.a.act.then || [], y); } else if (last.k === 'eachChoose' || last.k === 'chooseOpp') { last.act = Object.assign({}, last.act); last.act.then = [].concat(last.act.then || [], y); } else then(last, y);
  }
  // « Sinon » répond à la dernière condition énoncée, même rangée dans la suite d'une autre
  const deepIf = a => { if (!a) return null; const L = [].concat(tail(a) || []), z = L.length ? deepIf(L[L.length - 1]) : null; return z || (a.k === 'if' ? a : null); };
  // Découpe en phrases, sans couper dans les guillemets
  function split(t) { const o = []; let q = false, b = ''; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '"') q = !q; b += c; if (c === '.' && !q && (i + 1 >= t.length || t[i + 1] === ' ')) { o.push(b.slice(0, -1).trim()); b = ''; } } if (b.trim()) o.push(b.trim().replace(/\.$/, '')); return o.filter(Boolean); }
