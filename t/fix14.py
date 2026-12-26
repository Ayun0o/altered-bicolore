import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F,E
p=F(E+'a_uq.js')
p.r("[/\\b(Target up to (?:one|two|three) Permanents you control), they activate their \\{j\\} abilities\\b/g, 'Activate the {j} abilities of $1']","[/\\bTarget up to (one|two|three) Permanents you control, they activate their \\{j\\} abilities\\b/g, 'Activate the {j} abilities of up to $1 target Permanents you control']")
p.r("  const UQR = [\n","""  const UQR = [
    // Quelques fiches de la base mélangent les langues
    [/\\[Sabotez\\]/g, '[Sabotage]'], [/\\[Ravitaillez\\]/g, '[Resupply]'], [/\\[\\[Endormi\\]\\]/g, '[[Asleep]]'], [/\\[\\[Ancré\\]\\]/g, '[[Anchored]]'], [/\\[\\[Fugace\\]\\]/g, '[[Fleeting]]'], [/\\[\\[Boostés?\\]\\]/g, '[[Boosted]]'], [/\\[Défenseur\\]/g, '[Defender]'], [/\\[Aguerri\\]/g, '[Seasoned]'], [/\\[1\\/1\\/1 Recrue Ordis\\]/g, '[Ordis Recruit 1/1/1]'],
    [/\\bone or more of your \\[\\[Ascended\\]\\] Expeditions\\b/g, 'one or more of your Ascended Expeditions'], [/\\bWhen (an? \\[\\[(?:Boosted|Anchored)\\]\\] Character would leave my Expedition during the Afternoon), it loses its boosts instead\\b/g, 'If $1, it loses all its boosts instead'], [/\\bWhen (an? \\[\\[Anchored\\]\\] Character would leave my Expedition during the Afternoon, it loses)/g, 'If $1'],
""")
p.r("|create one|","|\\[Sabotez|\\[Ravit|\\[Endor|\\[Ancr|\\[Fugace|\\[Boost|\\[Défen|\\[Aguerri|Recrue|would leave|create one|")
p.save()
p=F(E+'c_cond.js')
p.r("      return v === null ? null : m[1] ? !v : v;\n","      if (v === null && (k = w.match(/^an? (.+)$/))) v = isA(s, I, k[1]);\n      return v === null ? null : m[1] ? !v : v;\n")
p.r("    if (/^an opponent is first player$/.test(c))","    if (/^none of your expeditions (?:is|are) (?:\\[\\[)?ascended(?:\\]\\])?$/.test(c)) return !(P.asc && (P.asc.H || P.asc.C));\n    if (/^an opponent is first player$/.test(c))")
p.save()
p=F(E+'e_parse.js')
p.r("  const deepIf = a => { if (!a) return null; if (a.k === 'if') return a; const L = [].concat(tail(a) || []); return L.length ? deepIf(L[L.length - 1]) : null; };","  // « Sinon » répond à la dernière condition énoncée, même rangée dans la suite d'une autre\n  const deepIf = a => { if (!a) return null; const L = [].concat(tail(a) || []), z = L.length ? deepIf(L[L.length - 1]) : null; return z || (a.k === 'if' ? a : null); };")
p.save()
p=F(E+'b_abil.js')
p.r("    [/^you may play exhausted cards from your reserve$/, () => ({ k: 'playEx', ty: '*' })],","    [/^you may play exhausted cards from your reserve$/, () => ({ k: 'playEx', ty: '*' })], [/^you may play exhausted characters from your reserve$/, () => ({ k: 'playEx', ty: 'C' })],\n    [/^other characters you control can't gain boosts$/, () => ({ k: 'noCtr', w: 'mine' })],")
p.r("    [/^if .+, i cost \\{\\d+\\} less$/, m => selfCost(m[0]) ? { k: 'ok' } : null],","    [/^(?:if|unless) .+, i cost \\{\\d+\\} less$/, m => selfCost(m[0]) ? { k: 'ok' } : null],")
p.save()
p=F(E+'h_play.js')
p.r("    let m, k; if ((m = l.match(/^if (.+), i cost \\{(\\d+)\\} less$/))) return condKnown(m[1]) ? { n: +m[2], c: m[1] } : null;","    let m, k; if ((m = l.match(/^(if|unless) (.+), i cost \\{(\\d+)\\} less$/))) return condKnown(m[2]) ? { n: +m[3], c: m[2], neg: m[1] === 'unless' ? 1 : 0 } : null;")
p.r("else if (evalCond(s, p, id, x.c, DBX, { e }) === true) n = less(n, x.n);","else if ((evalCond(s, p, id, x.c, DBX, { e }) === true) !== !!x.neg) n = less(n, x.n);")
p.save()
p=F(E+'i_trig.js')
p.r("[/^when a character you control gains \\[\\[(\\w+)\\]\\]$/, ['flag'], (s, e, id, w, m) => w.p === e.p && e.f === m[1]],","[/^when (a|another) character you control gains \\[\\[(\\w+)\\]\\]$/, ['flag'], (s, e, id, w, m) => w.p === e.p && e.f === m[2] && (m[1] === 'a' || id !== e.id)], [/^when a non-token character you control gains (?:1|one) or more boosts$/, ['boost'], (s, e, id, w) => w.p === e.p && e.z === 'exp' && !!s.cards[e.id] && !s.cards[e.id].tok && !(DBX[s.cards[e.id].ref] || {}).sig],")
p.r("one of your expeditions that's behind)$/","one of your expeditions that(?:'s| is) behind)$/")
p.save()
p=F(E+'f_spec.js')
p.r("'target expedition controlled by an opponent': 'opp',","'target expedition controlled by an opponent': 'opp', \"target expedition i'm not in\": 'elsewhere',")
p.r("    // Effets propres aux uniques\n","""    // Effets propres aux uniques
    [/^\\[sabotage\\] any number of characters with total \\{([vmo])\\} less than or equal to my \\{[vmo]\\} stat$/, m => ({ k: 'multi', n: 12, any: true, bud: { k: TERK[m[1]], me: 1 }, a: { k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], ty: 'C' }, act: { k: 'discard' }, sab: 1 } })],
    [/^the expedition facing me \\[ascends\\]$/, () => ({ k: 'ascendFace' })],
    [/^discard all other cards from your reserve$/, () => ({ k: 'all', f: { z: ['reserve'], who: 'me', other: true }, acts: [{ k: 'itOut' }] })],
    [/^characters you control lose their boosts$/, () => ({ k: 'all', f: { z: ['exp'], ty: 'C', who: 'me' }, acts: [{ k: 'itB', n: -99 }] })],
    [/^target opponent may put a card from their reserve in their mana zone$/, () => ({ k: 'asOpp', acts: [{ k: 'choose', kind: 'flt', opt: true, f: { z: ['reserve'], who: 'me' }, act: { k: 'toMana' } }] })],
""")
p.save()
p=F(E+'g_do.js')
p.r("if (a.d.w === 'has' &&","if (a.d.w === 'mine' && W.z === 'exp' && W.p === a.p && id !== a.id && isChar(s, id) && okCond(s, a)) return true; if (a.d.w === 'has' &&")
p.r("if (a.bud) f.bud = { k: a.bud.k, n: a.bud.n };","if (a.bud) { if (a.bud.me) { const v = statsOf(s, self, active(s)) || [0, 0, 0]; a = Object.assign({}, a, { bud: { k: a.bud.k, n: v[TERR.indexOf(a.bud.k)] } }); } f.bud = { k: a.bud.k, n: a.bud.n }; }")
p.r("      case 'asOpp':","      case 'ascendFace': { const e = expOf(s, self) || ctx.e; if (e) ascend(s, 1 - p, e, self); break; }\n      case 'asOpp':")
p.save()
