# Aides communes pour essayer Altered bicolore dans un vrai navigateur
import os, json, re, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
T = '/home/claude/t'
NM = T + '/node_modules'
BASE = 'http://localhost:8766'
FONTS = ''.join(
    "@font-face{font-family:'%s';font-style:normal;font-weight:%d;font-display:swap;src:url(%s/__f/%s) format('woff2')}" % (fam, w, BASE, f)
    for fam, w, f in [('Spectral', 500, 'spectral-latin-500-normal.woff2'), ('Spectral', 600, 'spectral-latin-600-normal.woff2'),
                      ('Inter', 400, 'inter-latin-400-normal.woff2'), ('Inter', 500, 'inter-latin-500-normal.woff2'), ('Inter', 600, 'inter-latin-600-normal.woff2')])


def serve():
    try:
        urllib.request.urlopen(BASE + '/README.md', timeout=2).read(); return
    except Exception:
        pass
    subprocess.Popen(['python3', '-m', 'http.server', '8766', '-d', '/home/claude/altered-bicolore'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    time.sleep(1.2)


def routes(ctx):
    def font(route):
        f = route.request.url.split('/__f/')[1]
        for d in ('inter', 'spectral'):
            p = f'{NM}/@fontsource/{d}/files/{f}'
            if os.path.exists(p):
                return route.fulfill(path=p, content_type='font/woff2')
        route.abort()
    ctx.route(re.compile(r'/__f/'), font)
    ctx.route(re.compile(r'fonts\.googleapis\.com'), lambda r: r.fulfill(body=FONTS, content_type='text/css'))
    ctx.route(re.compile(r'unpkg\.com/peerjs'), lambda r: r.fulfill(path=NM + '/peerjs/dist/peerjs.min.js', content_type='text/javascript'))
    ctx.route(re.compile(r'cdn\.jsdelivr\.net'), lambda r: r.fulfill(path=NM + '/@supabase/supabase-js/dist/umd/supabase.js', content_type='text/javascript'))
    ctx.route(re.compile(r'supabase\.co'), lambda r: r.abort())


PH = dict(viewport={'width': 375, 'height': 664}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
PC = dict(viewport={'width': 1440, 'height': 860})
PCL = dict(viewport={'width': 1920, 'height': 945})


class B:
    def __init__(self, kind='pc', **kw):
        serve()
        self.pw = sync_playwright().start()
        self.br = self.pw.chromium.launch(args=['--font-render-hinting=none'])
        opt = dict({'pc': PC, 'ph': PH, 'pcl': PCL}[kind]); opt.update(kw)
        self.ctx = self.br.new_context(**opt); routes(self.ctx)
        self.errs = []

    def twin(self, kind='ph', **kw):
        """Un second appareil dans le même navigateur (stockage à part)."""
        o = B.__new__(B); o.pw = self.pw; o.br = self.br; opt = dict({'pc': PC, 'ph': PH, 'pcl': PCL}[kind]); opt.update(kw)
        o.ctx = self.br.new_context(**opt); routes(o.ctx); o.errs = []; o.close = lambda: o.ctx.close(); return o

    def page(self, url=None, init=None):
        pg = self.ctx.new_page()
        pg.on('pageerror', lambda e: self.errs.append('JS: ' + str(e)[:300]))
        pg.on('console', lambda m: self.errs.append('console: ' + m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text and 'ERR_FAILED' not in m.text else None)
        pg.on('requestfailed', lambda r: self.errs.append('req: ' + r.url[:140]) if 'localhost' in r.url else None)
        pg.on('response', lambda r: self.errs.append('%d %s' % (r.status, r.url[:140])) if r.status >= 400 and 'localhost' in r.url else None)
        if init: pg.add_init_script(init)
        if url: pg.goto(BASE + '/' + url, wait_until='domcontentloaded'); pg.wait_for_timeout(1800)
        return pg

    def close(self):
        self.br.close(); self.pw.stop()


def start_run(pg, f='BR', i=0, reward=None, tal=False):
    """Lance une Aventure (faction f) et saute au combat i."""
    pg.evaluate("localStorage.removeItem('alt-bi-rogue');AltRogue.screen()"); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('[data-rg=start][data-f=%s]').click()" % f); pg.wait_for_timeout(500)
    b = pg.query_selector('[data-rg=start2]')
    if b: b.click(); pg.wait_for_timeout(500)
    pg.evaluate("i=>{const r=JSON.parse(localStorage.getItem('alt-bi-rogue'));r.reward=null;r.queue=[];r.i=i;r.org=false;localStorage.setItem('alt-bi-rogue',JSON.stringify(r));AltRogue.screen()}", i)
    pg.wait_for_timeout(500)


def fight(pg):
    pg.click('[data-rg=fight]'); pg.wait_for_timeout(2500)


def setup_mana(pg):
    for _ in range(3):
        pg.evaluate("(()=>{const c=[...document.querySelectorAll('#hand .c[data-id]:not(.sel)')];c[c.length-1].click()})()"); pg.wait_for_timeout(150)
    pg.evaluate("document.querySelector('#prompt button').click()"); pg.wait_for_timeout(3500)


HOOK = "window.__T={get S(){return S},set S(v){S=v},get V(){return V},get DB(){return DB},E,push:()=>push(),act:(p,a)=>applyAct(p,a),dispatch:a=>dispatch(a),render:()=>render(),get mode(){return mode},get clk(){return CLK},get bo(){return BO},set bo(v){BO=v},stopAI(){clearTimeout(aiT)},noFR(){FR=[]},seqEnd(){while(SEQ)skipSeq()},get sel(){return sel},set sel(v){sel=v}};\n  window.AltPlay = {"


def hook(ctx):
    """Accès de test à l'état de la partie (jamais dans le site)."""
    def f(route):
        src = open('/home/claude/altered-bicolore/js/play.js', encoding='utf-8').read()
        assert src.count('window.AltPlay = {') == 1
        route.fulfill(body=src.replace('window.AltPlay = {', HOOK), content_type='text/javascript; charset=utf-8')
    ctx.route(re.compile(r'/js/play\.js'), f)


# Joue les deux camps avec l'ordinateur jusqu'à ce que cond(S) soit vraie, sans attendre les animations
AUTO = """(cond)=>{const T=window.__T,E=T.E,DB=T.DB;const ok=cond?new Function('S','E','DB','return '+cond):()=>false;let n=0;T.stopAI();
 while(T.S.winner==null&&n++<4000){if(ok(T.S,E,DB))break;let did=false;for(const p of[0,1]){const a=AlteredAI.next(T.S,p,DB);if(a){const e=T.act(p,a);if(e&&a.type==='play')T.act(p,{type:'pass'});did=true;break}}if(!did)break}
 T.noFR();T.push();T.stopAI();return {n,day:T.S.day,step:T.S.step,turn:T.S.turn,win:T.S.winner}}"""


def auto(pg, cond=None):
    return pg.evaluate(AUTO, cond)


def hookdeck(ctx):
    """Accès de test au deckbuilder (jamais dans le site)."""
    def f(route):
        src = open('/home/claude/altered-bicolore/index.html', encoding='utf-8').read(); k = 'async function start(){'
        assert src.count(k) == 1
        route.fulfill(body=src.replace(k, "window.__D={get decks(){return decks},get cur(){return cur},set cur(v){cur=v},get CARDS(){return CARDS},touch:()=>touch(),render:()=>renderAll(),newDeck:n=>newDeckObj(n),get BY(){return BY}};\n" + k), content_type='text/html; charset=utf-8')
    ctx.route(re.compile(r'/index\.html'), f)
