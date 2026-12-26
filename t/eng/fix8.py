import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
f=F(E+'g_do.js')
f.r("if (a.kind === 'reserve' && a.act && a.act.k === 'flag' && a.act.f === 'ex' && !a.act.ready) f.nex = true;","if (a.act && a.act.k === 'flag' && a.act.f === 'ex' && !a.act.ready) f.nex = true;")
f.save()
f=F(E+'m_wrap.js')
f.r("const w = verb(y[1]); if (w)","const w = verb(y[1].replace(/^have (.+?) (gain|lose|defect)(?= |$)/, '$1 $2s').replace(/^have (.+?) switch expeditions$/, '$1 switches expeditions')); if (w)")
f.save()
