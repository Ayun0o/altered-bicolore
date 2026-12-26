from lib import *
b,pg=table('ph','fr'); pg.evaluate("AltRogue.close()"); pg.evaluate("document.getElementById('rgHelp').click()"); pg.wait_for_timeout(300)
print('règles',pg.evaluate("[document.getElementById('rgHelpDlg').scrollTop,document.getElementById('rgHelpBody').scrollTop]"),'boosters caché',pg.evaluate("getComputedStyle(document.getElementById('sealRow')).display")); pg.screenshot(path='out/dl.png')
pg2=b.page('index.html',init=lang('fr')); pg2.wait_for_timeout(2500); pg2.evaluate("document.getElementById('helpBtn').click()"); pg2.wait_for_timeout(400); print('aide',pg2.evaluate("[document.getElementById('helpDlg').scrollTop,document.getElementById('helpBody').scrollTop,document.getElementById('helpDlg').scrollHeight,document.getElementById('helpDlg').clientHeight]")); pg2.screenshot(path='out/dl2.png')
print(b.errs[:3]); b.close(); strip(['out/dl.png','out/dl2.png'],'out/dl0.png',375)
