import sys; sys.path.insert(0,'/home/claude/t')
from ed2 import F
R=sys.argv[1] if len(sys.argv)>1 else '/home/claude/altered-bicolore/'
f=F(R+'js/play.js')
old=f.t[f.t.index("  function applyAct(p, a) {"):f.t.index("  function undo(p) {")]
print(old[:700])
new=old
new=new.replace("  function applyAct(p, a) { const snap = JSON.stringify(S), fr = [];","""  // Ce que joue l'adversaire et qui ne se verrait pas sur la table (sort, Permanent, capacité) est montré en grand avant l'effet, puis sa cible est entourée
  function foretell(p, a, snap) {
    if (!(SPD || mode === 'host') || mode === 'solo') return []; const P = S.players[p]; if (!P) return [];
    if (a.type === 'choose') { const id = a.target; return typeof id === 'string' && S.cards[id] && S.players.some(X => X && (X.reserve.includes(id) || X.lm.includes(id) || X.exp.H.includes(id) || X.exp.C.includes(id))) ? [{ l: 'aim', x: { p, id }, s: snap }] : []; }
    const k = a.type === 'play' ? 'play' : a.type === 'support' ? 'sup' : a.type === 'tap' || a.type === 'heroT' ? 'tap' : ''; if (!k) return [];
    const id = a.id || P.hero, c = S.cards[id], d = c && DB[c.ref]; if (!d || c.tok || (k === 'play' && d.t === 'CHARACTER')) return [];
    return [{ l: 'cast', x: { p, ref: c.ref, k: k === 'play' ? (d.t === 'SPELL' ? 'spell' : 'perm') : id === P.hero ? 'hero' : k }, s: snap }];
  }
  function applyAct(p, a) { const snap = JSON.stringify(S), fr = foretell(p, a, snap);""",1)
assert new!=old
new=new.replace("if (s === S && SPD) fr.push(","if (s === S && (SPD || mode === 'host')) fr.push(",1)
assert "mode === 'host')) fr.push(" in new
f.t=f.t.replace(old,new,1)
f.r("const STEPMS = { play: 620, dusk: 1500, night: 1150, morning: 500 };","const STEPMS = { play: 620, dusk: 1500, night: 1150, morning: 500, cast: 1900, aim: 800 };",1)
f.r("{ if (f.l === 'dusk' || f.l === 'night') return true; if (f.l === 'morning') return false;","{ if (f.l === 'dusk' || f.l === 'night') return true; if (f.l === 'cast' || f.l === 'aim') return !!f.x && f.x.p !== me; if (f.l === 'morning') return false;",1)
f.r("document.body.dataset.seq = K[i].l; render(); SEQ.t","document.body.dataset.seq = K[i].l; render(); announce(K[i]); SEQ.t",1)
f.r("const end = () => { SEQ = null;","const end = () => { SEQ = null; announce(null);",1)
f.r("  function skipSeq() {","""  // La carte adverse en grand au milieu de la table, ou un cercle rouge autour de sa cible
  function announce(f) {
    document.querySelectorAll('#game .aimed').forEach(e => e.classList.remove('aimed')); const o = $('cast'); if (o) { o.id = ''; o.classList.add('out'); setTimeout(() => o.remove(), 260 * AS()); }
    if (!f || !f.x) return; const x = f.x, en = LANG === 'en';
    if (f.l === 'aim') { document.querySelectorAll('#game .c[data-id="' + x.id + '"]').forEach(e => e.classList.add('aimed')); return; }
    if (f.l !== 'cast' || !DB[x.ref]) return; const X = V.players[x.p], T = { spell: ['joue un sort', 'plays a spell'], perm: ['joue un Permanent', 'plays a Permanent'], sup: ['utilise un Soutien', 'uses a Support ability'], tap: ['utilise une capacité', 'uses an ability'], hero: ['utilise son héros', 'uses their hero'] }[x.k] || ['', ''];
    const b = document.createElement('div'); b.id = 'cast'; b.className = 'castb'; b.dataset.noi18n = ''; b.innerHTML = '<div class="castc">' + zoomHtml({ ref: x.ref }) + '</div><span><b>' + esc(X ? X.name : '') + '</b> ' + T[en ? 1 : 0] + '</span>'; $('game').appendChild(b);
  }
  function skipSeq() {""",1)
f.r("if (SEQ.l === 'play') return;","if (SEQ.l === 'play' || SEQ.l === 'cast' || SEQ.l === 'aim') return;",1)
f.save()
f=F(R+'play.html')
f.r("#toast.ok{",""".castb{position:fixed;inset:0;z-index:58;display:grid;align-content:center;justify-items:center;gap:12px;pointer-events:none;background:radial-gradient(circle at 50% 46%,#05070fa8,#05070f66 55%,transparent 80%);animation:castbg calc(.3s*var(--as,1)) ease-out both}
.castc{width:min(62vw,300px);border-radius:14px;overflow:hidden;box-shadow:0 18px 60px #000c,0 0 0 1px #ffffff22;animation:castin calc(.42s*var(--as,1)) cubic-bezier(.2,.85,.3,1) both;container-type:inline-size}.castc img{width:100%;display:block}
.castb>span{background:#0b0e18e6;color:#fff;font-size:15px;padding:7px 15px;border-radius:12px;animation:castbg calc(.42s*var(--as,1)) ease-out both}.castb>span b{color:#ff9a86}
.castb.out{animation:castout calc(.24s*var(--as,1)) ease-in both}.castb.out .castc{animation:castoutc calc(.24s*var(--as,1)) ease-in both}
@keyframes castbg{from{opacity:0}}@keyframes castin{from{opacity:0;transform:translateY(-34vh) scale(.3)}}@keyframes castout{to{opacity:0}}@keyframes castoutc{to{transform:scale(.8)}}
.c.aimed{outline:3px solid #ff5d4d!important;outline-offset:3px;border-radius:6px;animation:aimp calc(.8s*var(--as,1)) ease-in-out both}@keyframes aimp{0%{outline-offset:16px;outline-color:transparent}45%{outline-offset:3px}}
#toast.ok{""",1)
f.save()
