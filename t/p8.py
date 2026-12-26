import sys; sys.path.insert(0,'/home/claude/t')
from ed import F
h=F('play.html')
h.r(""" #game .strip2 .ofan{display:none}
""",""" #game .strip2 .ofan{visibility:hidden;height:0;overflow:hidden}
""")
h.r(""".fly .flyin>.mk3{height:100%!important;display:block}""",""".fly .flyin>.mk3{height:100%!important;display:block}.fly .mk3 i{display:none}""")
h.save()
