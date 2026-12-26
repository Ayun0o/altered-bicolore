import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
f=F(E+'f_spec.js')
f.r("np(m[3] + ' from your hand or reserve')","np(m[3] + ' from your hand or your reserve')")
f.r("    // Dés et révélations\n","""    [/^play me for free$/, () => ({ k: 'playMe' })], [/^also receive it$/, () => ({ k: 'giftMe' })],
    [/^reduce the cost of the next (.+?) you play this (turn|afternoon) by \\{(\\d+)\\}$/, m => { const o = np(m[1] + ' from your hand'); return o && { k: 'next', f: fil(o.f), turn: m[2] === 'turn', less: +m[3], min: 0 }; }],
    [/^exchange (an?|another|target) (?:other )?(card|character|spell|permanent) (?:from|in) your reserve with a card from your hand$/, m => ({ k: 'choose', kind: 'flt', f: Object.assign({ z: ['reserve'], who: 'me' }, m[1] === 'another' ? { other: true } : {}, m[2] === 'card' ? {} : { ty: TYW[m[2]] }), act: { k: 'toHand', then: [{ k: 'choose', kind: 'flt', f: { z: ['hand'], who: 'me' }, act: { k: 'toReserve' } }] } })],
    // Dés et révélations
""")
f.save()
f=F(E+'d_np.js')
f.r("else if (cut(/^ (?:an?|one|any|the|each)(?= )/))","else if (cut(/^ (?:an?|one|any|the|each|all)(?= )/))")
f.r("      else if (cut(/^ in your expeditions(?= |$)/))","      else if (cut(/^ in your landmarks(?= |$)/)) { f.z = ['lm']; f.who = 'me'; }\n      else if (cut(/^ in your expeditions(?= |$)/))")
f.r("f.ty === 'L' ? ['lm'] :","f.ty === 'L' ? ['lm'] : f.ty === 'S' ? ['reserve'] :")
f.save()
f=F(E+'e_parse.js')
f.r("(?=i |you |create |draw |its |ready |sacrifice |discard |\\[)","(?=i |my |you |create |draw |its |ready |sacrifice |discard |\\[)")
f.r("    if ((m = q.match(/^(.+?), (it .+)$/)))","    if ((m = q.match(/^((?:spend|pay|discard|sacrifice|exhaust) .+?) to (.+)$/))) { const a = chain(m[1]), b = a && chain(m[2]); if (a && b) { const z = CP(a); if (isCh(z[z.length - 1])) attach(z[z.length - 1], b); else z.push(...CP(b)); return z; } }\n    if ((m = q.match(/^(target .+?), (they .+)$/)) || (m = q.match(/^(.+?), (it .+)$/)))")
f.save()
f=F(E+'m_wrap.js')
f.r(".replace(/\\{[a-z\\d]\\}/g, x => x)",".replace(/\\[mana_moth\\]/g, '[mana moth 2/2/2]').replace(/ with \"when [^\"]*\"/, '')")
f.r("  function bullets(A) {\n    const h = NORM(A.b).replace(/:$/, ''); let m; const B = A.bl.map(x => ({ bi: x.i, t: x.t, b: NORM(x.t) }));","  function bullets(A) {\n    const h = NORM(A.b).replace(/:$/, ''); let m, tk = ''; const B = A.bl.map(x => { const k = x.t.match(/^Create an? (\\[[^\\]]+\\])(?: (\\w+ token))?/i); if (k) tk = k[1] + ' ' + (k[2] || 'Soldier token'); const t = x.t.replace(/^Create one in /i, () => 'Create a ' + tk + ' in ').replace(/^(Create an? \\[[^\\]]+ \\d\\/\\d\\/\\d\\]) in /i, '$1 Soldier token in '); return { bi: x.i, t, b: NORM(t) }; });")
f.save()
f=F(E+'i_trig.js')
f.r("[/^when i'm discarded from your hand$/","[/^when a card is discarded from your hand$/, ['disc'], (s, e, id, w) => w.p === e.p && !e.play && e.from === 'hand'], [/^when a card goes directly from your hand to reserve$/, ['resIn'], (s, e, id, w) => w.p === e.p && e.from === 'hand'], [/^when i'm discarded from your hand$/")
f.save()
f=F(E+'g_do.js')
f.r("      case 'playId': {","""      case 'playMe': { const W = c && where(s, self); if (!W || !['hand', 'reserve'].includes(W.z)) break; doMore(s, p, self, { k: 'playGo', id: self, o: { free: 1 } }, ctx); break; }
      case 'giftMe': { const t = ctx.tok; if (!t) break; if (t.gift === 'draw') { drawN(s, p, 1); log(s, '→ ' + P.name + ' reçoit aussi le Don : une carte piochée.'); } else if (t.gift === 'resup') resupply(s, p, t.ex); else if (t.lm) putLmTok(s, p, t.lm, 1, p); else if (t.tok) putTok(s, p, t.e || 'H', t.tok, 1, p); break; }
      case 'playId': {""")
f.save()
