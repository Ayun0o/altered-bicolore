import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
f=F(E+'e_parse.js')
f.r("    if (/^return it to your reserve$/.test(q))","    if (/^your opponents can't play cards with that name this day$/.test(q)) return [{ k: 'itBan' }];\n    if (/^return it to your reserve$/.test(q))")
f.save()
f=F(E+'m_wrap.js')
f.r("const NEWF = /\\[rush\\]|^you may exhaust me|","const NEWF = /\\[rush\\]|")
f.r("const b = NORM(b0); if (!b) return null; if (NEWF","const b = NORM(b0); if (!b || /^you may exhaust me to /.test(b)) return null; if (NEWF")
f.save()
