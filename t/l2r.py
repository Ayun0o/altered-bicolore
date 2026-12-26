# Récompenses : après une défaite (moins de rares), après un mini-boss (une Exaltée)
from lib import *
for lg in ('fr','en'):
    b,pg=table('ph',lg); start_run(pg,'LY',3)
    pg.evaluate("AltRogue._after(true)"); pg.wait_for_timeout(1500); pg.screenshot(path=f'out/l2r_{lg}_mini.png'); print(lg,pg.evaluate("JSON.parse(localStorage.getItem('alt-bi-rogue')).reward.cards.map(r=>r+' '+(AltPlay.DB[r.replace('?U:','')]||{}).v)"))
    start_run(pg,'LY',7); pg.evaluate("AltRogue._after(false)"); pg.wait_for_timeout(1500); pg.screenshot(path=f'out/l2r_{lg}_perdu.png'); print(b.errs[:3]); b.close()
strip(['out/l2r_fr_mini.png','out/l2r_fr_perdu.png','out/l2r_en_mini.png','out/l2r_en_perdu.png'],'out/l2r.png')
