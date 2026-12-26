import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r("""position:absolute;top:-4px;z-index:3}""","""position:absolute;top:-13px;z-index:3}""")
h.save()
