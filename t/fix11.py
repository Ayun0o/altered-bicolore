import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F,E
# --- tournures
p=F(E+'a_uq.js')
p.r("[/\\btarget ((?:(?!\\btarget\\b|\\beach\\b|\\band\\b)[^.,:;—])*?) other than me\\b/g, 'another target $1'], [/\\bTarget ((?:(?!\\btarget\\b|\\beach\\b)[^.,:;—])*?) other than me\\b/g, 'Another target $1'],",
"[/\\btarget (?!an? )((?:(?!\\btarget\\b|\\beach\\b|\\band\\b)[^.,:;—])*?) other than me\\b/g, 'another target $1'], [/\\bTarget (?!an? )((?:(?!\\btarget\\b|\\beach\\b)[^.,:;—])*?) other than me\\b/g, 'Another target $1'],")
p.r("    [/\\bthen, roll a die, • On/gi, 'then, roll a die. On'], [/([Rr]oll a die)[:.]? • On/g, '$1. On'], [/ • On an? /g, '. On a '],\n","")
p.r("    [/\\bI have (\\d+) or more boosts\\b/g, 'I have $1 or more boosts']\n","    [/\\bother ([A-Z]\\w+) cost \\{(\\d+)\\} less to play from your Reserve\\b/g, 'you may play $1 from your Reserve for {$2} less']\n")
p.r("|subtype and/.test(x)","|subtype and|less to play/.test(x)")
p.save()
p=F(E+'a_base.js')
p.r("k = kwText((card.xe || '') + '\\u0001' + (card.ee || ''));","k = kwText(uqn(card.xe || '') + '\\u0001' + uqn(card.ee || ''));")
p.r("const NOKW = kwText('');","const NOKW = { };") if False else None
p.save()
# --- conditions
p=F(E+'c_cond.js')
p.r("    return null;\n  }\n  function perMore(","""    // Tournures des uniques
    if ((m = c.match(/^i have (\\d+) or more boosts$/))) return !!C && C.boost >= +m[1];
    if (/^there's a card in your landmarks$/.test(c)) return P.lm.length > 0; if (/^there's at most one card in your landmarks$/.test(c)) return P.lm.length <= 1;
    if (/^your hand is empty$/.test(c)) return P.hand.filter(id => id !== s.res).length === 0;
    if (/^i'm the only character in my expedition$/.test(c)) return !!e && !pool(s, p, ['exp']).some(id => id !== self && isChar(s, id) && expsOf(s, id).includes(e));
    if ((m = c.match(/^there's (a|another) character in each of your expeditions$/))) return ['H', 'C'].every(x => pool(s, p, ['exp']).some(id => (m[1] === 'a' || id !== self) && isChar(s, id) && expsOf(s, id).includes(x)));
    if ((m = c.match(/^an opponent's (hand|reserve) contains more cards than yours$/))) { const L = X => X[m[1]].filter(id => id !== s.res).length; return (O.handCount != null && m[1] === 'hand' ? O.handCount : L(O)) > L(P); }
    if ((m = c.match(/^your (hero|companion) expedition is behind$/))) return behind(s, p, m[1] === 'hero' ? 'H' : 'C');
    if ((m = c.match(/^there are (\\w+) or more cards in your discard pile$/))) return P.discard.filter(id => id !== s.res).length >= nw(m[1]);
    if ((m = c.match(/^it(?:'s| is)( not)? an? (.+)$/))) { const v = isA(s, I, m[2]); if (v !== null) return m[1] ? !v : v; }
    return null;
  }
  // La carte regardée (révélée, visée, défaussée…) correspond-elle à « un Robot ou un Permanent », « un Personnage avec une statistique de base de 0 »… ?
  function isA(s, I, x) {
    const o = np(x); if (!o) return null; if (!I) return false; const f = o.f, c = s.cards[I.id], T = I.t, ty = y => y === 'C' ? T === 'CHARACTER' : y === 'P' ? /PERMANENT/.test(T) : y === 'S' ? T === 'SPELL' : y === 'L' ? T === 'LANDMARK_PERMANENT' || T === 'PERMANENT' : y === 'E' ? T === 'EXPEDITION_PERMANENT' : true;
    if (f.ty && !ty(f.ty)) return false; if (f.sub && !f.sub.some(y => I.sub.includes(y)) && !(f.ortype && ty(f.ortype))) return false; if (f.nsub && f.nsub.some(y => I.sub.includes(y))) return false;
    if (f.bst != null && !((c && c.tok ? c.tok.p : fiche(s, I.id).p) || []).some(v => num(v) === f.bst)) return false;
    const v = f.bc ? I.bc : I.hc; if (f.max != null && v > f.max) return false; if (f.min != null && v < f.min) return false; if (f.rmax != null && I.rc > f.rmax) return false; if (f.rmin != null && I.rc < f.rmin) return false; return true;
  }
  function perMore(""")
p.r("    if ((m = w.match(/^\"(.+?)\" in your discard pile$/)))","    if (/^cards? with my name in your discard pile$/.test(w)) { const n = (fiche(s, self).en || '?'); return P.discard.filter(id => id !== self && fiche(s, id).en === n).length; }\n    if (/^mana orbs? in your mana zone$/.test(w)) return P.mana.length;\n    if ((m = w.match(/^\"(.+?)\" in your discard pile$/)))")
p.save()
# --- lecture des phrases
p=F(E+'e_parse.js')
p.r("!/ at random|the top card|the rest|the other|all other|your hand|^discard (?:each|all)/.test(x)","!/ at random|the top|the rest|the other|all other|^discard your hand|^discard (?:each|all)/.test(x)")
p.r("    if ((m = x.match(/^(.+?),? (?:and|then)(?: (gains?|loses?))? (.+)$/))) { const a = gain","    if (W === 'it' && (m = x.match(/^\\[\\[(\\w+)\\]\\], \\[\\[(\\w+)\\]\\],? or \\[\\[(\\w+)\\]\\]$/))) return [{ k: 'options', n: 1, opts: [m[1], m[2], m[3]].map(f => ({ label: 'Gagne ' + ({ fleeting: 'Fugace', anchored: 'Ancré', asleep: 'Endormi' })[f], acts: [{ k: 'itF', f }] })) }];\n    if ((m = x.match(/^(.+?),? (?:and|then)(?: (gains?|loses?))? (.+)$/))) { const a = gain")
p.r("    if (/^we both gain \\[\\[(\\w+)\\]\\]$/.test(q)) {","    if ((m = q.match(/^we both gain (.+)$/)) && !/^\\[\\[/.test(m[1])) { const a = gain(m[1], 'it'), b = gain(m[1], 'me'); return a && b && a.concat(b); }\n    if (/^put it in its owner's mana zone$/.test(q)) return [{ k: 'itMana' }];\n    if (/^it activates one of its \\{j\\} abilities$/.test(q)) return [{ k: 'itJ', tr: 'j', one: 1 }];\n    if (/^i activate all of its \\{r\\} abilities as if they were mine$/.test(q)) return [{ k: 'asMine', all: 1 }];\n    if (/^we both gain \\[\\[(\\w+)\\]\\]$/.test(q)) {")
p.r("    if (/^exhaust target permanent in play or target card in reserve$/.test(x)) return {","    if (/^ready target permanent in play or target card in reserve$/.test(x)) return { k: 'choose', kind: 'flt', f: { or: [{ z: PLAY, ty: 'P', ex: true }, { z: ['reserve'], ex: true }] }, act: { k: 'flag', f: 'ex', ready: true } };\n    if (/^exhaust target permanent in play or target card in reserve$/.test(x)) return {")
p.r("    // « Si… »\n","    if ((m = q.match(/^after rest, (.+)$/))) { const y = chain(m[1]); return y && [{ k: 'afterRest', acts: y }]; }\n    // « Si… »\n")
p.r("      if ((m = q.match(/^if you (?:do|did),? (.+)$/)) || (m = q.match(/^when you do,? (.+)$/)) || (m = q.match(/^if it does,? (.+)$/))) { const y = part(m[1]); if (!y || !last) return null; attach(last, y); continue; }",
"      if ((m = q.match(/^if you (?:do|did),? (.+)$/)) || (m = q.match(/^when you do,? (.+)$/)) || (m = q.match(/^if it does,? (.+)$/))) { const y = part(m[1]); if (!y || !last) return null; attach(last, y); did = topChoice(out); continue; }")
p.r("      if ((m = q.match(/^otherwise,? (.+)$/))) { const y = part(m[1]); if (!y || !prev) return null; const g = deepIf(prev); if (!g) return null;",
"""      if ((m = q.match(/^otherwise,? (.+)$/)) && did && prev === did) { const y = part(m[1]); if (!y) return null; if (did.k === 'options') did.opts[1].acts = did.opts[1].acts.concat(CP(y)); else did.els = (did.els || []).concat(CP(y)); did = null; continue; }
      if ((m = q.match(/^otherwise,? (.+)$/)) && prev && rollIn([prev])) { const r = [].concat(tail(rollIn([prev])) || []), l = r[r.length - 1]; if (l && l.k === 'ifR' && l.hi === 99 && l.lo > 1) { const y = part(m[1]); if (!y) return null; attach(rollIn(out), [{ k: 'ifR', lo: 1, hi: l.lo - 1, t: y }]); continue; } }
      if ((m = q.match(/^otherwise,? (.+)$/))) { const y = part(m[1]); if (!y || !prev) return null; const g = deepIf(prev); if (!g) return null;""")
p.r("    const L = split(t); let out = [];\n","    const L = split(t); let out = [], did = null;\n")
p.save()
# --- effets
p=F(E+'f_spec.js')
p.r("  const SPEC = [\n","""  const SPEC = [
    // Effets propres aux uniques
    [/^each player may \\[resupply\\]$/, () => ({ k: 'seq', list: [ask([{ k: 'resupply' }]), { k: 'oppMayResup', n: 1, full: 1 }] })],
    [/^each player exhausts a card in their reserve$/, () => ({ k: 'eachChoose', f: { z: ['reserve'], who: 'me', nex: 1 }, act: { k: 'flag', f: 'ex' } })],
    [/^each player discards their reserve, then \\[resupplies\\]$/, () => ({ k: 'resetRes', n: 1 })],
    [/^draw (?:one|a) card per (.+)$/, m => perKnown(m[1]) ? { k: 'perN', per: m[1], acts: [{ k: 'draw', n: 'N' }] } : null],
    [/^i gain (\\d+) boosts? per other character in my expedition, then send them to reserve$/, m => ({ k: 'seq', list: [{ k: 'boostPer', n: +m[1], per: 'other characters in my expedition', max: null }, { k: 'all', f: { z: ['exp'], ty: 'C', myexp: true, other: true }, acts: [{ k: 'itRes' }] }] })],
    [/^discard all other cards from play and reserve$/, () => ({ k: 'all', f: { z: ['exp', 'lm', 'reserve'], other: true }, acts: [{ k: 'itOut' }] })],
    [/^discard the top (\\w+) cards of your deck$/, m => ({ k: 'mill', n: nw(m[1]) })],
    [/^exhaust (one|two|three|\\d+) of your mana orbs$/, m => ({ k: 'exOrbs', n: nw(m[1]) })],
    [/^(?:have )?target opponent draws? a card$/, () => ({ k: 'drawOpp' })],
    [/^create an? \\[(aerolith|manaseed)\\] token in target player's landmarks$/, m => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 }] }, { label: 'L’adversaire', acts: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 1 }] }] })],
""")
p.r("  const WHOLE = [\n","""  const WHOLE = [
    [/^my expedition moves backwards one region\\. if it does, your other expedition moves forward one region$/, () => [{ k: 'mineBack', then: [{ k: 'otherFwd' }] }]],
    [/^the expedition facing me moves backwards one region\\. if it does, its controller moves their other expedition forward one region$/, () => [{ k: 'oppBack', swap: 1 }]],
    [/^do this once for each card with my name in your discard pile: (.+)$/, m => { const y = chain(m[1]); return y && [{ k: 'times', per: 'cards with my name in your discard pile', acts: y }]; }],
    [/^sacrifice (another robot or permanent|a plant or permanent)\\. if you can't, (.+)$/, m => { const o = np(m[1]), y = chain(m[2]); return o && y && [{ k: 'choose', kind: 'flt', f: Object.assign({}, o.f, { z: PLAY, who: 'me' }), act: { k: 'discard', sac: true }, els: y }]; }],
""")
p.r("\"target opponent's hero expedition\": 'oppH',","\"target opponent's hero expedition\": 'oppH', 'target expedition controlled by an opponent': 'opp',")
p.save()
p=F(E+'m_wrap.js')
p.r("    const opts = () => each(","    if (/(?:^|[.,] |then,? )roll a die$/.test(h) && B.every(x => /^on an? \\d/.test(x.b))) return chain(h + '. ' + B.map(x => x.b).join('. '));\n    const opts = () => each(")
p.save()
# --- actions
p=F(E+'g_do.js')
p.r("      case 'ifR': {","      case 'itMana': if (s.cards[T] && where(s, T)) { log(s, '→ ' + tn() + ' va dans le mana de son propriétaire (épuisée).'); moveTo(s, T, 'mana'); } break;\n      case 'exOrbs': { let n = a.n; for (const o of P.mana) if (!o.ex && n > 0) { o.ex = true; n--; } if (a.n - n) log(s, '→ ' + P.name + ' épuise ' + (a.n - n) + ' Orbe' + (a.n - n > 1 ? 's' : '') + ' de Mana.'); break; }\n      case 'mineBack': { const e = expOf(s, self) || ctx.e, b = e && P.pos[e]; if (e) { moveExp(s, p, e, -1); if (P.pos[e] !== b) run(a.then, Object.assign({}, ctx, { e })); } break; }\n      case 'ifR': {")
p.r("if (A.length === 1) { run(A[0].y, { e: ctx.e }); break; }","if (A.length === 1 || a.all) { run([].concat(...A.map(x => x.y)), { e: ctx.e }); break; }")
p.r("label: 'Te ravitailler (carte épuisée) ?', opts: [{ label: 'Oui', acts: [{ k: 'resupply', ex: true }]","label: a.full ? 'Te ravitailler ?' : 'Te ravitailler (carte épuisée) ?', opts: [{ label: 'Oui', acts: [{ k: 'resupply', ex: !a.full }]")
p.save()
p=F(E+'l_act.js')
p.r("      case 'oppBack': { const e = expOf(s, self) || ctx.e; if (e) moveExp(s, 1 - p, e, -1); break; }","      case 'oppBack': { const e = expOf(s, self) || ctx.e, b = e && O.pos[e]; if (e) { moveExp(s, 1 - p, e, -1); if (a.swap && O.pos[e] !== b) moveExp(s, 1 - p, e === 'H' ? 'C' : 'H', 1); } break; }")
t=p.t; import re
print(re.findall(r"case 'afterRest'.{0,200}",t)[:1])
p.save()
