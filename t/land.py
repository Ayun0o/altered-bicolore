import json, re
from h import *
HOOK="window.AltPlay = { _set(s, p) { S = JSON.parse(s); me = p | 0; mode = 'ai'; names = S.players.map(x => x.name); hist = []; sel = null; V = null; showGame(true); push(); }, _sel(x) { sel = x; render(); }, "
ST=json.load(open(T+'/out/states.json')); b=B('ph',viewport={'width':667,'height':331})
def inject(route):
    t=open('/home/claude/altered-bicolore/js/play.js',encoding='utf8').read(); route.fulfill(body=t.replace('window.AltPlay = { ',HOOK,1),content_type='text/javascript')
b.ctx.route(re.compile(r'js/play\.js'),inject)
pg=b.page('play.html',init="localStorage.setItem('alt-bi-speed','0')"); pg.wait_for_function("window.AltPlay&&Object.keys(AltPlay.DB).length>500")
pg.evaluate("s=>{window.AlteredAI.next=()=>null;AltPlay._set(s,0)}",ST['tour']['s']); pg.wait_for_timeout(700); pg.wait_for_load_state('networkidle'); pg.screenshot(path='out/land.png'); print(pg.evaluate("[document.querySelector('.main').scrollHeight,document.querySelector('.main').clientHeight]"),b.errs); b.close()
