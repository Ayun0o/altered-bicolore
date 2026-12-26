import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F,E
p=F(E+'a_uq.js')
p.r("let x = t.replace(/ /g, ' '); if (","let x = t.replace(/\\u00a0/g, ' '); if (")
p.r("    [/\\b((?:If|Unless|On an? \\d(?:\\+|-\\d)?|After Rest|For each)\\b[^.:;\"]*?): (?=[^\\s•])/g, '$1, '],","    [/\\b((?:If|Unless|On an? \\d(?:\\+|-\\d)?|After Rest|For each)\\b(?:(?!Signature)[^.:;\"])*?): (?=[^\\s•])/g, '$1, '],")
p.r("    // Cibles\n","""    // « …, sinon n'en créez qu'un » : le jeton est nommé en toutes lettres
    [/\\b(create (an? \\[[^\\]]+\\](?: \\w+)? token) in each of your Expeditions)\\. Otherwise, create one in (?:mine|my Expedition)\\b/gi, '$1. Otherwise, create $2 in my Expedition'],
    [/\\b(create (an? \\[[^\\]]+\\](?: \\w+)? token) in your Landmarks)\\. Otherwise, create one in each player's Landmarks\\b/gi, "$1. Otherwise, create $2 in each player's Landmarks"],
    [/\\b(create two (\\[[^\\]]+\\](?: \\w+)?) tokens in ([^.]+))\\. Otherwise, create only one\\b/gi, '$1. Otherwise, create a $2 token in $3'],
    // Cibles
""")
p.r("    // Capacités permanentes\n","""    [/\\b(Target up to (?:one|two|three) Permanents you control), they activate their \\{j\\} abilities\\b/g, 'Activate the {j} abilities of $1'], [/\\bEach (other )?(Permanent|Character) you control may activate its \\{j\\} abilities\\b/g, 'For each $1$2 you control, you may activate its {j} abilities'],
    // Capacités permanentes
    [/, Play me for \\{(\\d+)\\} less(?=\\.|$)/g, ', I cost {$1} less'], [/\\binstead look at the top two cards of your deck\\b/g, 'instead reveal the top two cards of your deck'],
""")
p.r("|subtype and|less to play/","|subtype and|less to play|create one|create only|instead look at|activate |Play me/")
p.save()
p=F(E+'c_cond.js')
p.r("match(/^it(?:'s| is| was|( wasn't| isn't|'s not| is not)) (.+)$/)","match(/^it(?:( wasn't| isn't|'s not| is not)|'s| is| was) (.+)$/)")
p.r("    // Tournures des uniques\n","""    // Tournures des uniques
    if ((m = c.match(/^(.+?) or (you (?:control|have) .+|there's .+|i'm .+)$/))) { const a = evalCond(s, p, self, m[1], DBX, ctx), b = evalCond(s, p, self, m[2], DBX, ctx); if (a !== null && b !== null) return a || b; }
    if (/^i'm facing zero or one character$/.test(c)) return expsOf(s, self, e).reduce((a, x) => a + O.exp[x].filter(id => isChar(s, id)).length, 0) <= 1;
    if ((m = c.match(/^you have at most (\\w+) mana orbs$/))) return P.mana.length <= nw(m[1]);
    if (/^there's a card with no \\{d\\} ability in your reserve$/.test(c)) return P.reserve.some(id => id !== s.res && !hasD(s, id));
    if ((m = c.match(/^there's (an?|another) (.+?) in your expeditions or your reserve$/))) { const n = countNp(s, p, self, (m[1] === 'another' ? 'other ' : '') + m[2], ['exp', 'reserve']); if (n !== null) return n > 0; }
    if ((m = c.match(/^there are at most (\\w+) cards in your discard pile$/))) return P.discard.filter(id => id !== s.res).length <= nw(m[1]);
    if (/^there are no characters in the expedition i'm played in$/.test(c)) return !!ctx.e && !P.exp[ctx.e].some(id => id !== self && isChar(s, id));
    if (/^an opponent is first player$/.test(c)) return s.first !== p;
    if ((m = c.match(/^an opponent controls (\\w+) characters or more$/))) return pool(s, 1 - p, ['exp']).filter(id => isChar(s, id)).length >= nw(m[1]);
    if ((m = c.match(/^an opponent controls an? (.+)$/))) { const n = countNp(s, 1 - p, self, m[1] + ' you control', ['exp', 'lm']); if (n !== null) return n > 0; }
    if (/^no \\{d\\} abilities were activated this turn$/.test(c)) return !((s.tc || {}).d > 0);
""")
p.r("    if ((m = w.match(/^(other )?(.+?) in my expedition$/)) && e)","    if ((m = w.match(/^(.+?) in your landmarks$/))) { const n = countNp(s, p, self, m[1], ['lm']); if (n !== null) return n; }\n    if ((m = w.match(/^(other )?(.+?) in my expedition$/)) && e)")
p.save()
p=F(E+'e_parse.js')
p.r("    if ((m = x.match(/^put (.+?) in reserve$/)) &&","    if ((m = x.match(/^put (.+?) on top of your deck$/))) return t(m[1], { k: 'toDeckTop' });\n    if ((m = x.match(/^put (.+?) in reserve$/)) &&")
p.save()
p=F(E+'f_spec.js')
p.r("    // Effets propres aux uniques\n","""    // Effets propres aux uniques
    [/^each player \\[resupplies\\]$/, () => ({ k: 'seq', list: [{ k: 'resupply' }, { k: 'oppResupply' }] })],
    [/^create an? \\[(aerolith|manaseed)\\] token in each player's landmarks$/, m => ({ k: 'seq', list: [{ k: 'lmTok', n: cap(m[1]), q: 1, opp: 0 }, { k: 'lmTok', n: cap(m[1]), q: 1, opp: 1 }] })],
    [/^target opponent may have me switch expeditions$/, () => ({ k: 'asOpp', acts: [ask([{ k: 'selfSwitch' }])] })],
    [/^target opponent may ready a mana orb$/, () => ({ k: 'asOpp', acts: [{ k: 'readyOrbs', n: 1 }] })],
    [/^target opponent may return a card from their reserve to their hand$/, () => ({ k: 'asOpp', acts: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'toHand' } }] })],
    [/^target player puts a card from their hand in reserve$/, () => ({ k: 'options', n: 1, opts: [{ label: 'Moi', acts: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] }, { label: 'L’adversaire', acts: [{ k: 'chooseOpp', kind: 'hand', act: { k: 'toReserve' }, label: 'Mets une carte de ta main en réserve (effet adverse)' }] }] })],
    [/^discard a card from your hand or sacrifice a character$/, () => ({ k: 'choose', kind: 'flt', f: { or: [{ z: ['hand'], who: 'me' }, { z: ['exp'], ty: 'C', who: 'me' }] }, act: { k: 'discard', sac: true } })],
    [/^discard target card in play with equal or lower hand cost$/, () => ({ k: 'choose', kind: 'flt', f: { z: PLAY, maxPer: 'LI' }, act: { k: 'discard' } })],
    [/^exchange its boosts with target character in play or in reserve$/, () => ({ k: 'choose', kind: 'flt', f: { z: ['exp', 'reserve'], ty: 'C' }, act: { k: 'swapLi' } })],
    [/^move a \\{v\\}, \\{m\\},? or \\{o\\} terrain marker from any region to my region$/, () => ({ k: 'moveMk' })],
""")
p.save()
p=F(E+'m_wrap.js')
p.r("    const opts = () => each(x => {","    if ((m = h.match(/^(.+?),? you may choose both\\. otherwise, choose one$/))) {\n      const o = each(x => { const y = one(x); return y && { label: x.t.replace(/[\\[\\]#]/g, ''), bi: x.bi, acts: y }; }); if (!o) return null; const both = [{ k: 'options', n: 2, opts: o, upto: 1 }], un = [{ k: 'options', n: 1, opts: o }], pre = m[1].replace(/,$/, ''); let k;\n      if ((k = pre.match(/^if (.+)$/)) && condKnown(k[1])) return [{ k: 'if', c: k[1], t: both, o: un }];\n      if ((k = pre.match(/^(.+)\\. if you do$/))) { const y = chain(k[1]), Y = y && CP(y), l = Y && lastChoice(Y), t0 = Y && topChoice(Y); if (!l || !t0) return null; attach(l, both); if (t0.k === 'options') t0.opts[1].acts = t0.opts[1].acts.concat(un); else t0.els = (t0.els || []).concat(un); return Y; }\n      return null;\n    }\n    const opts = () => each(x => {")
p.save()
p=F(E+'i_trig.js')
p.r("    [/^when any player passes$/, ['pass'], () => true],","    [/^when any player passes$/, ['pass'], () => true], [/^when you create one or more tokens$/, ['tokc'], (s, e, id, w) => w.p === e.p && !e.copy && !e.i], [/^when a \\{([dt])\\} ability is activated on your turn$/, ['ab'], (s, e, id, w, m) => s.ap === w.p && e.w === m[1]],")
p.r("joins (your expeditions|my expedition|your other expedition|the expedition facing me)$/","joins (your expeditions|my expedition|your other expedition|the expedition facing me|one of your expeditions that's behind)$/")
p.r("if (w.p !== e.p) return false; if (m[5] === 'your expeditions') return true;","if (w.p !== e.p) return false; if (/behind/.test(m[5])) return e.k !== 'join1' && behind(s, w.p, e.e); if (m[5] === 'your expeditions') return true;")
p.save()
p=F(E+'g_do.js')
p.r("ev(s, { k: 'tokc', p: by == null ? q : by, id, q, e, tok });","ev(s, { k: 'tokc', p: by == null ? q : by, id, q, e, tok, i });")
p.r("ev(s, { k: 'tokc', p: by == null ? q : by, id, q, lm: name });","ev(s, { k: 'tokc', p: by == null ? q : by, id, q, lm: name, i });")
p.r("ev(s, { k: 'tokc', p, id, q: p, res: 1 });","ev(s, { k: 'tokc', p, id, q: p, res: 1, i });")
p.r("      case 'exOrbs': {","      case 'asOpp': runActs(s, 1 - p, self, a.acts, ctx); break;\n      case 'moveMk': {\n        const e = expOf(s, self) || ctx.e, me = e && P.pos[e], N = { F: 'Forêt', M: 'Montagne', W: 'Océan' }, L = s.adv.map((r, i) => i).filter(i => s.adv[i].mk && i !== me); if (!e || !L.length) { log(s, '→ aucun marqueur Terrain à déplacer.'); break; }\n        s.choices.push({ p, kind: 'option', opt: false, left: 1, src: self, ctx, label: 'Quel marqueur Terrain déplacer dans ta région ?', opts: L.map(i => ({ label: N[s.adv[i].mk] + ' (région ' + (i + 1) + ')', acts: [{ k: 'moveMk1', from: i, to: me }] })).concat([{ label: 'Aucun', acts: [] }]) }); break;\n      }\n      case 'moveMk1': { const A = s.adv[a.from], B = s.adv[a.to], t = A && A.mk; if (t && B) { delete A.mk; B.mk = t; refresh(s); log(s, '→ le marqueur ' + ({ F: 'Forêt', M: 'Montagne', W: 'Océan' })[t] + ' change de région.'); } break; }\n      case 'exOrbs': {")
p.save()
p=F(E+'i_trig.js')
p.r("      case 'toDeckTop': case 'toDeck':","      case 'swapLi': { const L = ctx.li, X = L && s.cards[L.id], Y = s.cards[target]; if (X && Y && X !== Y) { const b = X.boost; X.boost = Y.boost; Y.boost = b; log(s, '→ ' + L.n + ' et ' + nm + ' échangent leurs boosts.'); } break; }\n      case 'toDeckTop': case 'toDeck':")
p.save()
