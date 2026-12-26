import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r("""   else if(hl&&!document.body.contains(hl)){show()}},500);""","""   else if(hl&&!document.body.contains(hl)){show()}
   else if(hl&&!hl.classList.contains('tut-hl'))hl.classList.add('tut-hl')},300);""")
h.save()
