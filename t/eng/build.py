#!/usr/bin/env python3
# Assemble le nouveau moteur à partir de l'ancien (git) et des morceaux de ce dossier
import subprocess,re,sys
R='/home/claude/altered-bicolore'
old=subprocess.run(['git','-C',R,'show','2f500ab:js/engine.js'],capture_output=True,text=True).stdout
D='/home/claude/t/eng/'
rd=lambda n:open(D+n+'.js').read()
def cut(a,b,src,incl=False):
    i=src.index(a); j=src.index(b,i); return src[i:j]
def rep(src,a,b,n=1):
    c=src.count(a); assert c==n,(c,a[:90]); return src.replace(a,b)
# --- découpe de l'ancien fichier
head=old[:old.index("  // Capacités lues dans le texte anglais de la carte")]
newgame=cut("  function newGame(opts) {","  // Déplace une carte vers une zone de son propriétaire",old)
mana=cut("  function readyMana(P)","  function totals(s, p, e, db)",old)
distance="  function distance(P) { return P.pos.H + (LAST - P.pos.C); }\n"
cond=cut("  // ---------- Conditions (« si… »","  // Capacités débloquées d'une Prouesse accomplie",old)
region="  function regionOf(s, p, e) { return s.adv[s.players[p].pos[e]]; }\n"
ev=cut("  function evalCond(s, p, self, c, db, ctx) {","  function condKnown(c)",old)
clauses=cut("  // ---------- Effets automatiques ----------","  function parseBody(body) {",old)
pbody=cut("  function parseBody(body) {","  function expOf(s, id)",old)
expof="  function expOf(s, id) { const w = where(s, id); return w && w.z === 'exp' ? w.e : null; }\n"
cname=cut("  function cname(s, id, db)","  // ---------- Capacités déclenchées",old)
adv=cut("  // Fait avancer la partie jusqu'à la prochaine décision des joueurs","  function progress(s, db) {",old)
vic=cut("  function checkVictory(s) {","  // Actions des joueurs. Renvoie",old)
act=cut("  // Actions des joueurs. Renvoie","  function supportBody(d)",old)
# --- retouches
newgame=rep(newgame,"function addPlayer(s, idx, name, deck, db, rnd) {\n","function addPlayer(s, idx, name, deck, db, rnd) {\n    use(db);\n")
newgame=rep(newgame,"for (const z of ['deck', 'hand', 'reserve', 'lm', 'discard']) { const i = P[z].indexOf(id);","for (const z of ['exp', 'reserve', 'hand', 'lm', 'deck', 'discard', 'limbo']) { if (z === 'exp') { for (const e of ['H', 'C']) { const i = P.exp[e].indexOf(id); if (i >= 0) return { p, z: 'exp', e, i }; } continue; } if (!P[z]) continue; const i = P[z].indexOf(id);")
newgame=rep(newgame,"      for (const e of ['H', 'C']) { const i = P.exp[e].indexOf(id); if (i >= 0) return { p, z: 'exp', e, i }; }\n","")
cond=rep(cond,"  function subtypesOf(s, id, db) { const c = s.cards[id]; if (!c) return []; if (c.tok) return [String(c.tok.type || '').toLowerCase(), 'token']; const d = db[c.ref] || {}; return (d.ste || []).map(x => x.toLowerCase()); }\n",
"""  const subOf = new WeakMap();
  function subtypesOf(s, id, db) {
    const c = s.cards[id]; if (!c) return []; if (c.tok) return String(c.tok.type || '').toLowerCase().split(/\\s+/).filter(Boolean).concat('token');
    const d = db[c.ref]; if (!d) return []; let L = subOf.get(d); if (!L) { L = (d.ste || []).map(x => x.replace(/#/g, '').toLowerCase()); if (d.sig) L.push('token'); subOf.set(d, L); }
    return c.sub || c.temple ? L.concat(c.sub || [], c.temple ? ['construction'] : []) : L;
  }
""")
cond=rep(cond,"  const TER = {","  // Nom compris par « vous contrôlez… » : un type, un sous-type, un jeton\n  const NOUN = x => { const n = SING(x.trim()); return ['landmark', 'character', 'permanent', 'token', 'completed feat', '[[completed]] feat', 'boosted character', 'fleeting character'].includes(n) || SUBS.includes(n); };\n  const TER = {")
cond=rep(cond,"if (c.tok) return c.tok.lm ? 'LANDMARK_PERMANENT' : 'CHARACTER'; return","if (c.tok) return c.tok.lm ? 'LANDMARK_PERMANENT' : 'CHARACTER'; if (c.temple) return 'LANDMARK_PERMANENT'; return")
ev=rep(ev,"    return null; // inconnue\n","    return evalMore(s, p, self, c, ctx || {});\n")
ev=rep(ev,"    if ((m = what.match(/^(other )?(.+?) you control$/))) return controlled(s, p, m[2], db, self).filter(id => !m[1] || id !== self).length;\n    return null;\n","    if ((m = what.match(/^(other )?(.+?) you control$/)) && !/ and /.test(what)) return controlled(s, p, m[2], db, self).filter(id => !m[1] || id !== self).length;\n    return perMore(s, p, self, what, ctx || {});\n")
ev=rep(ev,"return P.pos.H === O.pos.H || P.pos.C === O.pos.C;","return touching(s, p, 'H') || touching(s, p, 'C');")
ev=rep(ev,"return P.pos.H === O.pos.H && P.pos.C === O.pos.C;","return touching(s, p, 'H') && touching(s, p, 'C');")
ev=rep(ev,"{ if (!e) return false; return P.pos[e] === O.pos[e]; }","return expsOf(s, self, e).some(x => touching(s, p, x));")
ev=rep(ev,"if (/^my expedition is behind$/.test(c)) { if (!e) return false; const d = x => e === 'H' ? x.pos.H : LAST - x.pos.C; return d(P) < d(O); }","if (/^my expedition is behind$/.test(c)) return !!e && behind(s, p, e);")
ev=rep(ev,"if ((m = c.match(/^i'm in (\\{[vmo]\\})$/))) { if (!e) return false; const r = regionOf(s, p, e); return !!r && r.terr.includes(TER[m[1]]); }","if ((m = c.match(/^i'm in (\\{[vmo]\\})$/))) return expsOf(s, self, e).some(x => { const r = regionOf(s, p, x); return !!r && r.terr.includes(TER[m[1]]); });",2)
ev=rep(ev,"return (P.pos.H === O.pos.H ? 1 : 0) + (P.pos.C === O.pos.C ? 1 : 0);","return (touching(s, p, 'H') ? 1 : 0) + (touching(s, p, 'C') ? 1 : 0);")
# la carte en train d'agir (un sort) ne compte pas dans la Réserve ni dans la défausse
ev=ev.replace("P.reserve","RES(s, P)").replace("O.reserve","RES(s, O)").replace("X.reserve","RES(s, X)").replace("P.discard.length","DIS(s, P).length").replace("[m[2]]].length >= nw(m[1])","[m[2]]].filter(id => id !== s.res).length >= nw(m[1])")
ev=rep(ev,"    c = c.trim(); let m;\n","    c = c.trim(); let m; if (/ or if /.test(c)) return evalMore(s, p, self, c, ctx || {});\n")
ev=rep(ev,"if ((m = c.match(/^you control (a|an|one|two|three|four|five|\\d+)(?: or more)? (another |other )?(.+)$/)))","if ((m = c.match(/^you control (a|an|one|two|three|four|five|\\d+)(?: or more)? (another |other )?(.+)$/)) && NOUN(m[3]))")
ev=rep(ev,"    const P = s.players[p], O = s.players[1 - p];\n    const e = expOf(s, self) || ctx.e;\n","    const P = s.players[p], O = s.players[1 - p];\n    const e = expOf(s, self) || ctx.e;\n    // « vous contrôlez… » : compté avec la même lecture des noms que les cibles\n    if ((m = c.match(/^you control (?:(another)|(an?|one|two|three|four|five|six|\\d+)(?: or more)?) (other )?(.+)$/)) && !/ and /.test(c)) { const n = countNp(s, p, self, (m[1] || m[3] ? 'other ' : '') + m[4] + ' you control', ['exp', 'lm']); if (n !== null) return n >= (m[1] ? 1 : nw(m[2])); }\n")
ev="  const RES = (s, P) => s.res ? P.reserve.filter(id => id !== s.res) : P.reserve, DIS = (s, P) => s.res ? P.discard.filter(id => id !== s.res) : P.discard;\n"+ev
fake="""  // Phrase de condition ou de compte comprise ? (essayée une fois sur une partie vide)
  const FAKE = () => ({ players: [0, 1].map(() => ({ exp: { H: [], C: [] }, lm: [], hand: [], discard: [], reserve: [], mana: [], deck: [], hero: null, pos: { H: 0, C: 7 } })), cards: {}, adv: Array.from({ length: 8 }, () => ({ terr: [] })) });
  const condKnown = memo(c => { try { return evalCond(FAKE(), 0, 'x', c, {}, {}) !== null ? 1 : 0; } catch (e) { return 0; } });
  const perKnown = memo(w => { try { return countPer(FAKE(), 0, 'x', w, {}, {}) !== null ? 1 : 0; } catch (e) { return 0; } });
"""
clauses=rep(clauses,"  function clauses(card) {\n    const t = ((card && card.xe) || '').replace(/\\u00a0/g, ' ').replace(/#/g, '').replace(/\\s*\\([^)]*\\)/g, '');","  const clausesOf = memo(t00 => {\n    const t0 = uqn(t00.replace(/\\[\\]/g, '')), t = t0.replace(/\\u00a0/g, ' ').replace(/#/g, '').replace(/\\[\\]/g, '').replace(/\\s*\\([^)]*\\)/g, '');")
clauses=rep(clauses,"    return out.map(o => o.v.replace(/\\.\\s*$/, '.').replace(/\\s+On a /g, ' On a '));\n  }\n","    return out.map(o => o.v.replace(/\\.\\s*$/, '.').replace(/\\s+On a /g, ' On a '));\n  });\n  const clauses = card => clausesOf((card && card.xe) || '');\n")
clauses=rep(clauses,"  function parseAction(b) {","  function parseOld(b) {")
clauses=rep(clauses,"if (/^target opponent may \\[exhausted resupply\\]$/.test(b)) return { k: 'oppResupply', ex: true };","if (/^target opponent may \\[exhausted resupply\\]$/.test(b)) return { k: 'oppMayResup', n: 1 };")
clauses=rep(clauses,"return { k: 'choose', kind: m[2] ? 'ownchar' : 'char', act: { k: 'unflag', f: m[3] }","return { k: 'choose', kind: m[2] ? 'ownchar' : 'char', notSelf: !!m[1], act: { k: 'unflag', f: m[3] }")
pbody=rep(pbody,"  function parseBody(body) {","  function parseBodyOld(body) {")
pbody=rep(pbody,"label: 'Oui : ' + ({ 'exhaust me': 'm’épuiser', 'sacrifice me': 'me sacrifier' }[my[1].toLowerCase()] || my[1].slice(0, 48)) + ' → ' + my[2].slice(0, 40), acts","label: 'Oui', acts")
pbody=rep(pbody,"return [{ k: 'options', n: 1, opts: [{ label: 'Oui'","return [{ k: 'options', n: 1, ask: 1, opts: [{ label: 'Oui'")
open(D+'adv.txt','w').write(adv); open(D+'act.txt','w').write(act); open(D+'vic.txt','w').write(vic)
exec(open(D+'patch_adv.py').read())
# Journal : chaque ligne garde les cartes qu'elle nomme (leur nom s'ouvre en grand quand on le touche)
newgame=rep(newgame,"  function log(s, m) { s.log.push({ d: s.day, m }); if","  let NAMED = [];   // noms de cartes lus depuis la dernière ligne\n  function log(s, m, o) { const x = { d: s.day, m }, r = []; for (const [n, k] of NAMED) if (!r.includes(k) && m.includes(n)) r.push(k); NAMED = []; if (r.length) x.r = r; if (o) x.o = o; s.log.push(x); if")
cname=rep(cname,"  function cname(s, id, db) { const c = s.cards[id]; return c ? (c.tok ? c.tok.n : ((db[c.ref] || {}).n || '?')) : '?'; }","  function cname(s, id, db) { const c = s.cards[id], n = c ? (c.tok ? c.tok.n : ((db[c.ref] || {}).n || '?')) : '?'; if (c) { if (NAMED.length > 60) NAMED = NAMED.slice(-20); NAMED.push([n, c.tok ? '_' + c.tok.n : c.ref]); } return n; }")
act=rep(act,"    const name = id => { const c = s.cards[id]; return c && c.tok ? c.tok.n : ((db[c && c.ref] || {}).n || '?'); };","    const name = id => cname(s, id, db);")
out=[head,rd('a_base'),newgame,rd('k_do'),mana,distance,"\n",cond,region,expof,ev,fake,rd('c_cond'),"\n",rd('a_uq'),"\n",clauses,pbody,rd('d_np'),"\n",rd('e_parse'),"\n",rd('f_spec'),"\n",rd('m_wrap'),"\n",rd('b_abil'),"\n",rd('g_do'),"\n",rd('l_act'),cname,"\n",rd('h_play'),"\n",rd('i_trig'),"\n",rd('j_phase'),"\n",adv,vic,act,rd('n_end')]
src=''.join(out)
import os
if os.environ.get('NOUQ'): src=src.replace('for (const [re, b] of UQR) x = x.replace(re, b); return x; });','return t; });'); open('/tmp/engine_nouq.js','w').write(src)
else: open(R+'/js/engine.js','w').write(src)
print(len(src),src.count('\n'))
