import sys; sys.path.insert(0,'/home/claude/t'); from ed2 import *
f=F(E+'e_parse.js')
f.r("if (last && ITQ.test(q) && !/^(?:i (?!activate)|if i|you control)/.test(q)) {","if (last && ITQ.test(q) && !/^(?:if i\\b|you control)/.test(q)) {")
f.r("(['chooseExp', 'expMove', 'all', 'lmTok'].includes(last.k) ? sentence(q) : null)","(['chooseExp', 'expMove', 'all', 'lmTok'].includes(last.k) || /^i gain .*\\bits\\b/.test(q) ? sentence(q) : null)")
f.r("the target|the hand cost|","the target|the hand cost|the base cost|")
f.save()
f=F(E+'d_np.js')
f.r("or less, where x is (?:the number of |my number of )?(.+)$/)))","or less, where x is (?:the number of |my number of )?([^,]+)$/)))")
f.save()
