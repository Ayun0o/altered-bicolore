import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
f=F(E+'m_wrap.js')
# Phrases dont l'ancienne lecture perdait une précision (« un autre », « face à moi », « non-Compagnon »…)
f.r("|^target player sacrifices|^exchange /;","|^target player sacrifices|^exchange |another character with|character facing me|character you control gain|non-companion token|return another character|character in my expedition gains|\\[\\[fleeting\\]\\] or \\[\\[asleep\\]\\] character|any number of target cards/;")
f.r("let r = parseOld(b); if (r) { r = JSON.parse(JSON.stringify(r));","let r = parseOld(b); if (r) { r = JSON.parse(JSON.stringify(r)); if (r.k === 'options' && r.n === 1 && r.opts.length === 2 && !r.opts[1].acts.length) r.ask = 1;")
f.save()
f=F(E+'f_spec.js')
f.r("  const WHOLE = [\n","""  const WHOLE = [
    [/^roll a die, then target a character\\. on a 4\\+, it gains \\[\\[(\\w+)\\]\\]\\. on a 1-3, it gains \\[\\[(\\w+)\\]\\]$/, m => [{ k: 'roll', then: [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'noop', then: [{ k: 'ifR', lo: 4, hi: 99, t: [{ k: 'itF', f: m[1] }] }, { k: 'ifR', lo: 1, hi: 3, t: [{ k: 'itF', f: m[2] }] }] } }] }]],
    [/^if (.+?), target character gains (\\d+) boosts?\\. otherwise, it gains (\\d+) boosts?$/, m => condKnown(m[1]) ? [{ k: 'choose', kind: 'flt', f: { z: ['exp'], ty: 'C' }, act: { k: 'boost', n: +m[3], then: [{ k: 'if', c: m[1], t: [{ k: 'itB', n: m[2] - m[3] }], o: [] }] } }] : null],
""")
f.save()
