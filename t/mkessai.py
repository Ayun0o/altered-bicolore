# Version d'essai du site (essai.html, essai-deck.html, js/essai-*.js), fabriquée depuis la copie d'essai. Rien n'y touche les vrais decks ni la vraie Aventure.
import re, time, os
A='/home/claude/altered-essais/'; R='/home/claude/altered-bicolore/'; V=str(int(time.time()))
rd=lambda p: open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
KEYS=re.compile(r'alt-bi-(cur|decks|lastdeck|uniques|rogue|stats|game)')
iso=lambda s: KEYS.sub(r'essai-\1',s)
COPY="""<meta name="robots" content="noindex"><script>try{if(!localStorage.getItem('essai-ok')){for(const k of Object.keys(localStorage)){const m=k.match(/^alt-bi-((cur|decks|lastdeck|uniques|rogue|stats).*)$/);if(m)localStorage.setItem('essai-'+m[1],localStorage.getItem(k))}localStorage.setItem('essai-ok','1')}}catch(e){}</script>"""
CSS="""<style>.essb{margin-top:14px;border:1.5px solid #c9a24a!important;background:linear-gradient(180deg,#2b2412,#1c1a22)!important;color:#f5ecd6}.essb b{font-size:17px}.essb p{margin:4px 0 10px;font-size:14px;color:#e6dcc3}.essg{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(min-width:900px){.essg{grid-template-columns:repeat(3,1fr)}.essb{max-width:760px}}.essg button,.essg a{min-height:48px;border-radius:10px;font-size:15px;font-weight:600;display:grid;place-items:center;text-align:center;text-decoration:none;padding:4px 8px;background:#3a3017;border:1px solid #8d7434;color:#ffe9b0}.esst{position:fixed;left:50%;bottom:0;transform:translateX(-50%);z-index:80;background:#c9a24a;color:#1c1506;font:700 9px/1 Inter,sans-serif;letter-spacing:.1em;padding:3px 9px 2px;border-radius:7px 7px 0 0;pointer-events:none}</style>"""
TAG='<div class="esst" data-noi18n>ESSAI</div>'
# --- table
s=iso(rd(A+'play.html'))
s=s.replace('<title>Altered bicolore · Table</title>','<title>Essai · Altered bicolore</title>'+COPY+CSS,1)
s=re.sub(r'<script src="js/cloud\.js\?v=\d+"></script>\n','',s)
for j in ('uniques','rogue','play'): s=re.sub(r'js/%s\.js\?v=\d+'%j,'js/essai-%s.js?v=%s'%(j,V),s)
s=s.replace('href="index.html"','href="essai-deck.html"')
box="""<div class="box essb" data-noi18n><b>🧪 Version d’essai</b><p>Tes vrais decks et ton Aventure ne bougent pas.</p><div class="essg"><button type="button" data-ess="boss">👑 Annonce du boss</button><button type="button" data-ess="win">🏆 Victoire</button><button type="button" data-ess="lose">Défaite</button><button type="button" data-ess="play">✋ Totaux au doigt</button><a href="essai-deck.html?ess=u">🔎 Vraies uniques</a><a href="essai-deck.html?ess=i">🖼️ Deck en image</a></div></div>
"""
i=s.index('<div id="resumeBox"'); s=s[:i]+box+s[i:]
s=s.replace('</body>',TAG+"""<script>document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ess]');if(!b)return;const k=b.dataset.ess;if(k==='boss')AltRogue.demo(9);else AltPlay.demo(k)});{const k=new URLSearchParams(location.search).get('ess');if(/^(boss|win|lose|play)$/.test(k||'')){const t=setInterval(()=>{if(!window.AltPlay||AltPlay.STARTERS.length<6||Object.keys(AltPlay.DB).length<500)return;clearInterval(t);if(k==='boss')AltRogue.demo(9);else AltPlay.demo(k)},120)}}</script></body>""",1)
assert TAG in s
wr(R+'essai.html',s)
# --- deckbuilder
s=iso(rd(A+'index.html'))
s=s.replace('<title>Altered bicolore</title>','<title>Essai · Deckbuilder</title>'+COPY+CSS,1)
s=re.sub(r'js/uniques\.js\?v=\d+','js/essai-uniques.js?v='+V,s)
s=s.replace("play.html","essai.html").replace("'index.html?deck='","'essai-deck.html?deck='")
s=s.replace('</body>',TAG+"""<script>{const k=new URLSearchParams(location.search).get('ess');if(k){const t=setInterval(()=>{if(!window.CARDS_OK&&!document.querySelector('#grid img'))return;clearInterval(t);setTimeout(()=>{if(k==='u')__ess('u');else __ess('i')},500)},200)}}</script></body>""",1)
s=s.replace("window.__uqxOpen=uqxOpen;","window.__uqxOpen=uqxOpen;window.__ess=k=>{const d=D();if(!BY[d.hero]){const s0=STARTERS.find(x=>BY[x.hero]);if(s0){d.hero=s0.hero;d.cards=Object.assign({},s0.cards);d.name=d.name||s0.name;touch();renderAll()}}if(k==='u')uqxOpen();else $('dimg').click()};",1)
assert TAG in s and '__ess=k' in s
wr(R+'essai-deck.html',s)
# --- scripts
s=iso(rd(A+'js/play.js')); assert 'index.html' not in s
s=s.replace("    // Combat d'Aventure gardé en cours de route","""    // Démonstrations de la version d'essai
    demo(k) { const T = STARTERS, me0 = T[1], fo = T[4]; const old = SPD; for (let n = 0; n < 30; n++) { ROGUE = null; TUTG = true; mode = 'solo'; me = 0; decksUsed = [me0, fo]; names = [LANG === 'en' ? 'You' : 'Toi', 'Ordis']; S = E.newGame({}); E.addPlayer(S, 0, names[0], me0, DB); E.addPlayer(S, 1, names[1], fo, DB); E.advance(S, DB); hist = []; endOff = false;
        SPD = 0; let g = 0; while (S.winner == null && g++ < 3000) { if (k === 'play' && S.day === 3 && S.step === 'AFTERNOON' && S.turn === 0 && !S.choices.length) break; let did = false; for (const p of [0, 1]) { const a = AlteredAI.next(S, p, DB, { lv: 1 }); if (a) { if (applyAct(p, a)) applyAct(p, { type: 'pass' }); did = true; break; } } if (!did) break; }
        SPD = old; FR = []; hist = []; if (k === 'play' ? S.winner == null && S.players[0].hand.some(id => (DB[S.cards[id].ref] || {}).t === 'CHARACTER' && E.playCost(S, 0, id, DB) <= S.players[0].mana.filter(m => !m.ex).length) : S.winner === (k === 'win' ? 0 : 1)) break; }
      mode = 'ai'; AIL = 1; V = null; setConn('Essai'); $('bSwitch').classList.add('hidden'); showGame(); push(); if (k === 'play') flash(LANG === 'en' ? 'Tap a character in your hand.' : 'Touche un personnage de ta main.', 1); },
    // Combat d'Aventure gardé en cours de route""",1)
assert 'demo(k) {' in s
wr(R+'js/essai-play.js',s)
s=iso(rd(A+'js/rogue.js'))
s=s.replace("  window.AltRogue = { screen,","""  // Démonstration : une Aventure au combat i
  function demo(i) { const f = 'BR', st = starter(f); const run = { v: 2, f, sec: '', tal: false, t: {}, heat: 3, seed: 20261226, i, lives: 2, deck: { hero: st.hero, cards: Object.assign({}, st.cards) }, bench: {}, uq: {}, log: Array.from({ length: i }, (x, k) => ({ i: k, won: true })), rr: 0, ban: 0, banned: [], rrn: 0, queue: [] }; save(run); screen(); }
  window.AltRogue = { screen, demo,""",1)
assert 'demo(i) {' in s
wr(R+'js/essai-rogue.js',s)
wr(R+'js/essai-uniques.js',rd(A+'js/uniques.js'))
print('essai fabriqué', {p: os.path.getsize(R+p) for p in ('essai.html','essai-deck.html','js/essai-play.js','js/essai-rogue.js','js/essai-uniques.js')})
