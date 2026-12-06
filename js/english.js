/* ---------- Anglais : parler à voix haute, au rythme de l'effort ----------
   Un point de grammaire par séance (capsule à l'échauffement), puis des phrases à dire :
   le français s'affiche, tu le dis en anglais, la bonne version s'affiche et se fait entendre, tu la répètes.
   L'activité suit le bloc en cours : phrases courtes et plus de temps en tempo, silence au-delà de 95 % de FTP,
   mini-monologue une récup longue sur deux, révision au retour au calme. « − » pendant la réponse = à revoir. */
const eget = () => store.get('en', { c: {}, pt: 0 });
const eset = E => { store.set('en', E); store.set('enAt', Date.now()); };
const EN_ITEMS = EN_POINTS.flatMap((p, pi) => p.s.map((x, i) => ({ id: p.id + ':' + i, pi, fr: x[0], en: x[1], words: x[1].split(/\s+/).length })));
const EN_ZONE = { wu: 'échauffement', cd: 'retour au calme', hard: 'effort', tempo: 'tempo', rec: 'récup', endu: 'endurance' };

// la voix anglaise du navigateur, britannique et américaine en alternance
let enAccent = 0;
if ('speechSynthesis' in window) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch {} }
function enSpeak(text, keep) {
  if (!prefs.enVoice || prefs.amb === 'nuit' || !('speechSynthesis' in window)) return;
  try {
    if (!keep) speechSynthesis.cancel();
    const lang = enAccent % 2 ? 'en-US' : 'en-GB', u = new SpeechSynthesisUtterance(text);
    const vs = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(lang));
    u.lang = lang; if (vs.length) u.voice = vs.find(v => /natural|premium|google|enhanced/i.test(v.name)) || vs[0];
    u.rate = .95; u.volume = prefs.amb === 'douce' ? .6 : 1; speechSynthesis.speak(u);
  } catch {}
}
const enHush = () => { try { speechSynthesis.cancel(); } catch {} };

function enCtx(r) {
  const g = targetAt(r.t), s = g.s, f = g.f;
  return { s, i: g.i, f, left: s.t0 + s.dur - r.t, zone: s.kind === 'wu' ? 'wu' : s.kind === 'cd' ? 'cd' : f >= .95 ? 'hard' : f >= .76 ? 'tempo' : f < .62 ? 'rec' : 'endu' };
}
const enThink = (it, ctx) => (+prefs.eThink || 7) * (ctx.zone === 'tempo' ? 1.5 : 1) + Math.max(0, it.words - 9) * .4;
const enAnswerDur = it => 2.5 + it.words * .75; // écouter puis répéter
function enPick(r, es, ctx) {
  const E = eget(), now = Date.now(), short = ctx.zone === 'tempo', ok = it => !short || it.words <= 8, st = it => E.c[it.id];
  const l = es.learn.find(x => x.at <= r.t && ok(x.it)); // phrases ratées : on y revient 90 s plus tard
  if (l) { es.learn.splice(es.learn.indexOf(l), 1); return { it: l.it, kind: 'retest' }; }
  if (ctx.zone === 'cd') { // retour au calme : révision des phrases du jour
    const pool = es.today.map(id => EN_ITEMS.find(it => it.id === id)).filter(it => it && ok(it) && it.id !== (es.cur && es.cur.it.id));
    if (pool.length) return { it: pool[Math.floor(Math.random() * pool.length)], kind: 'review' };
  }
  const due = EN_ITEMS.filter(it => it.pi !== es.pt && st(it) && st(it).lvl > 0 && st(it).due <= now && !es.seen.has(it.id) && ok(it)).sort((a, b) => st(a).due - st(b).due);
  if (due.length && es.n % 3 === 2) return { it: due[0], kind: 'review' }; // environ 30 % de révisions
  const P = EN_ITEMS.filter(it => it.pi === es.pt && !es.seen.has(it.id) && ok(it));
  const rank = it => { const s = st(it); return !s ? 1 : s.due <= now ? 0 : 2 + s.lvl; }; // à revoir, puis nouvelles (dans l'ordre B1 → B2), puis les mieux sues
  if (P.length) return { it: P.sort((a, b) => rank(a) - rank(b) || EN_ITEMS.indexOf(a) - EN_ITEMS.indexOf(b))[0], kind: 'point' };
  if (due.length) return { it: due[0], kind: 'review' };
  const any = EN_ITEMS.filter(it => !es.seen.has(it.id) && ok(it) && st(it)); // tout est vu : on repasse sur l'acquis
  return any.length ? { it: any[Math.floor(Math.random() * any.length)], kind: 'review' } : null;
}
function enStep(r, dt, hard) {
  if (!r.en) return;
  if (r.enPt == null) { const E = eget(); r.enPt = E.pt % EN_POINTS.length; E.pt = r.enPt + 1; eset(E); } // un point par séance
  const es = r.es || (r.es = { pt: r.enPt, ph: r.t < 600 ? 'cap' : 'next', cap: 0, el: 0, cur: null, mono: null, learn: [], seen: new Set(), today: [], n: 0, recN: 0, recSeg: -1, dirty: true });
  if (r.paused || hard) { if (!es.hush) { es.hush = true; enHush(); } } else es.hush = false;
  if (STUDY.gate(es, r, hard, () => { if (es.ph === 'a') es.ph = 'q'; if (es.ph === 'model') es.ph = 'next'; })) return;
  const ctx = enCtx(r); es.zone = ctx.zone; es.el += dt;
  const go = ph => { es.ph = ph; es.el = 0; es.dirty = true; };
  if (es.ph === 'cap') { // capsule du point du jour : règle, exemples, piège
    const P = EN_POINTS[es.pt], d = [18, 15, 12][es.cap];
    if (es.el === dt && es.cap === 1) { enAccent++; enSpeak(P.ex[0][0]); enSpeak(P.ex[1][0], true); }
    if (es.el >= d) { es.cap++; es.el = 0; es.dirty = true; if (es.cap > 2) go('next'); }
    return;
  }
  if (es.ph === 'next') {
    // une récup longue sur deux : mini-monologue, seulement s'il reste le temps de le finir
    if (ctx.zone === 'rec' && ctx.i !== es.recSeg && ctx.left >= 75) { es.recSeg = ctx.i; es.recN++; if (es.recN % 2 === 1) { es.mono = EN_TOPICS[Math.floor(Math.random() * EN_TOPICS.length)]; es.monoLong = ctx.left >= 105; enAccent++; enSpeak(es.mono.t); return go('mono'); } }
    es.cur = enPick(r, es, ctx); if (!es.cur) return;
    es.seen.add(es.cur.it.id); if (!es.today.includes(es.cur.it.id)) es.today.push(es.cur.it.id);
    enAccent++; return go('q');
  }
  if (es.ph === 'q' && es.el >= enThink(es.cur.it, ctx)) { enSpeak(es.cur.it.en); return go('a'); }
  if (es.ph === 'a' && es.el >= enAnswerDur(es.cur.it)) { enDone(r, es, !!es.cur.miss); return go('next'); }
  if (es.ph === 'mono' && es.el >= 60) { if (es.monoLong) { enSpeak(es.mono.q2); return go('mono2'); } enModels(es); return go('model'); }
  if (es.ph === 'mono2' && es.el >= 30) { enModels(es); return go('model'); }
  if (es.ph === 'model' && es.el >= es.mono.m.reduce((a, s) => a + 1.2 + s.split(/\s+/).length * .45, 0)) go('next');
}
function enModels(es) { enSpeak(es.mono.m[0]); enSpeak(es.mono.m[1], true); enSpeak(es.mono.m[2], true); }
function enDone(r, es, miss) {
  const E = eget(), it = es.cur.it, s = E.c[it.id] || (E.c[it.id] = { lvl: 0, due: 0, n: 0 });
  s.n++;
  if (miss) { s.lvl = 0; s.due = Date.now(); es.learn.push({ it, at: r.t + 90 }); }
  else if (es.cur.kind !== 'review' || s.due <= Date.now()) { s.lvl = Math.min(6, s.lvl + 1); s.due = STUDY.due(s.lvl); }
  eset(E); es.n++; r.enDone = es.n;
}
/* pendant la réponse, « − » (télécommande ou clavier) marque la phrase à revoir au lieu de baisser la résistance */
const enMarkable = () => !!(ride && ride.en && ride.es && ride.es.ph === 'a' && !ride.es.cur.miss);
function enMiss() { ride.es.cur.miss = true; ride.es.dirty = true; beep(300, .12); toast('À revoir : elle revient dans 90 s'); }
function enKey(k) {
  const r = ride, es = r.es; if (!es || es.hold) return;
  if (k === 'replay') { if (es.ph === 'a' && es.cur) enSpeak(es.cur.it.en); else if (es.mono) enSpeak(es.ph === 'mono2' ? es.mono.q2 : es.mono.t); return; }
  if (k === 'miss') { if ((es.ph === 'q' || es.ph === 'a') && es.cur && !es.cur.miss) { if (es.ph === 'q') { enSpeak(es.cur.it.en); es.ph = 'a'; es.el = 0; } enMiss(); } return; }
  // suivant : révéler tout de suite, ou passer à la suite
  if (es.ph === 'q' && es.cur) { enSpeak(es.cur.it.en); es.ph = 'a'; es.el = 0; }
  else if (es.ph === 'a' && es.cur) { enDone(r, es, !!es.cur.miss); es.ph = 'next'; es.el = 0; }
  else if (es.ph === 'cap') { es.cap++; es.el = 0; if (es.cap > 2) es.ph = 'next'; }
  else if (es.ph === 'mono' || es.ph === 'mono2' || es.ph === 'model') { enHush(); es.ph = 'next'; es.el = 0; }
  es.dirty = true;
}
function paintEn(r) {
  const box = $('#enBox'); if (!box) return;
  const on = !!(r && r.en && !r.done); box.classList.toggle('hide', !on);
  if (!on) { enHush(); return; }
  $('#dash').classList.add('withpoem'); $('#ride').classList.add('study');
  const es = r.es; if (!es) return;
  const it = es.cur && es.cur.it, dur = es.ph === 'cap' ? [18, 15, 12][es.cap] || 1 : es.ph === 'q' && it ? enThink(it, enCtx(r)) : es.ph === 'a' && it ? enAnswerDur(it) : es.ph === 'mono' ? 60 : es.ph === 'mono2' ? 30 : 8;
  box.style.setProperty('--pf', (es.hold ? 0 : clamp(es.el / dur, 0, 1)).toFixed(3));
  if (!es.dirty) return; es.dirty = false;
  const P = EN_POINTS[es.pt];
  $('#eh').innerHTML = `<b>Anglais · ${esc(P.name)}</b><span>${es.n} phrase${es.n > 1 ? 's' : ''} · ${EN_ZONE[es.zone] || ''}</span>`;
  const set = (lab, q, a, tip) => { $('#elab').textContent = lab; $('#eq').innerHTML = q; $('#ea').innerHTML = a; $('#etip').textContent = tip || ''; };
  if (es.hold) return set(STUDY.holdMsg('L’anglais t’attend'), '', '', '');
  if (es.ph === 'cap') {
    if (es.cap === 0) return set('Point du jour (1/3) : la règle', `<span class="er">${P.rule.map(esc).join('<br>')}</span>`, '', '');
    if (es.cap === 1) return set('Point du jour (2/3) : exemples', P.ex.map(x => `${esc(x[0])}<small>${esc(x[1])}</small>`).join('<br>'), '', '');
    return set('Point du jour (3/3) : le piège', `<span class="er">${esc(P.trap)}</span>`, '', 'Ensuite, des phrases à dire à voix haute.');
  }
  if (es.ph === 'mono' || es.ph === 'mono2' || es.ph === 'model') $('#ea').classList.add('on');
  if (es.ph === 'mono' || es.ph === 'mono2') return set(es.ph === 'mono' ? 'À toi : parle 60 secondes' : 'Relance : 30 secondes de plus', esc(es.ph === 'mono' ? es.mono.t : es.mono.q2), `<small class="eph">${es.mono.ph.map(esc).join('<br>')}</small>`, 'Tournures utiles : glisse-les dans ce que tu dis.');
  if (es.ph === 'model') return set('Phrases modèles : écoute et répète', '', es.mono.m.map(esc).join('<br>'), '');
  if (!it) return set('', '', '', '');
  const lab = { q: es.cur.kind === 'review' ? 'Révision : dis-le en anglais' : es.cur.kind === 'retest' ? 'On y revient : dis-le en anglais' : 'Dis-le en anglais, à voix haute', a: 'Écoute et répète' }[es.ph] || '';
  set(lab, esc(it.fr), es.ph === 'a' ? esc(it.en) : '…', es.ph === 'a' ? (es.cur.miss ? 'Marquée à revoir.' : 'Raté ? « − » ou X la fait revenir · N : suivante · R : réécouter') : '');
  $('#ea').classList.toggle('on', es.ph === 'a');
}
function paintEnSum() {
  const el = $('#enSum'); if (!el) return;
  const E = eget(), now = Date.now(), vals = Object.values(E.c), known = vals.filter(s => s.lvl > 0).length, due = vals.filter(s => s.lvl > 0 && s.due <= now).length;
  el.textContent = `Prochain point : ${EN_POINTS[E.pt % EN_POINTS.length].name} · ${known} phrase${known > 1 ? 's' : ''} apprise${known > 1 ? 's' : ''} sur ${EN_ITEMS.length}${due ? ` · ${due} à revoir` : ''} · ${EN_TOPICS.length} sujets de monologue`;
}
