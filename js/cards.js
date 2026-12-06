/* ---------- Géographie : cartes mémoire mains libres ----------
   Question, temps de réflexion, réponse : tout défile seul. Chaque nouvelle carte est montrée,
   puis redemandée plus tard dans la séance (≈20 s puis ≈90 s), puis révisée à J+1, 3, 7, 14, 30, 60. */
let GEO = null, geoLoading = null;
function loadGeo() {
  if (GEO) return Promise.resolve(GEO);
  return geoLoading || (geoLoading = fetch('geo.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => (GEO = j)).catch(e => { geoLoading = null; throw e; }));
}
const DECKS = {
  pays: { name: 'Pays sur la carte', items: () => GEO.countries.filter(c => c.i).map(c => ({ id: 'p:' + c.a, map: 'w', hi: c.i, bb: c.b, hiQ: true, q: 'Quel est ce pays ?', a: c.n, tag: c.k })) },
  capitales: { name: 'Capitales', items: () => GEO.countries.flatMap(c => [
    { id: 'c>' + c.a, map: 'w', hi: c.i, bb: c.b, hiQ: true, q: `Quelle est la capitale : ${c.n} ?`, a: c.c, tag: c.k },
    { id: 'c<' + c.a, map: 'w', hi: c.i, bb: c.b, hiQ: false, q: `${c.c} est la capitale de… ?`, a: c.n, tag: c.k, after: 'c>' + c.a }]) },
  depts: { name: 'Départements', items: () => GEO.depts.flatMap(d => [
    { id: 'd>' + d.c, map: 'f', hi: d.c, bb: d.b, hiQ: true, q: `Département ${d.c} ?`, a: `${d.n} · ${d.p}`, tag: d.b ? '' : 'Outre-mer' },
    { id: 'd<' + d.c, map: 'f', hi: d.c, bb: d.b, hiQ: true, q: `${d.n} : numéro et chef-lieu ?`, a: `${d.c} · ${d.p}`, tag: d.b ? '' : 'Outre-mer', after: 'd>' + d.c }]) },
};
/* Paquets perso : on colle une liste « question ; réponse », elle devient des cartes mains libres
   (même moteur et même révision espacée que la géographie, synchronisés par le Gist). */
const USER_DECKS = false; // paquets perso mis en veille (à revoir avec le mode langues) : le code et les données restent
const deckOf = k => DECKS[k] || DECKS.capitales;
const uget = () => store.get('decks', { d: {} });
const hq = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
function parseCards(txt) {
  return txt.split(/\r?\n/).map(l => l.trim().match(/^(.+?)\s*(?:\t|;|\s=\s|\s[-–—]\s|\s:\s)\s*(.+)$/)).filter(Boolean).map(m => [m[1].trim(), m[2].trim()]);
}
function syncUserDecks() {
  for (const k of Object.keys(DECKS)) if (k.startsWith('u:')) delete DECKS[k];
  if (USER_DECKS) for (const [id, d] of Object.entries(uget().d)) if (!d.del) DECKS['u:' + id] = { name: d.name, user: true, items: () => d.cards.flatMap(([q, a]) => {
    const k = 'u:' + id + ':' + hq(q), fw = { id: k + '>', q, a };
    return d.both ? [fw, { id: k + '<', q: a, a: q, after: k + '>' }] : [fw];
  }) };
}
function paintDecks() {
  const seg = $('#deckSeg'); if (!seg) return; $('.udecks').classList.toggle('hide', !USER_DECKS);
  seg.innerHTML = Object.entries(DECKS).map(([k, d]) => `<button data-v="${esc(k)}">${esc(d.name)}</button>`).join('');
  const D = uget().d, ids = Object.keys(D).filter(id => !D[id].del).sort((a, b) => D[b].at - D[a].at);
  $('#uList').innerHTML = ids.map(id => { const d = D[id], st = deckStats('u:' + id); return `<button data-u="${id}" class="${prefs.deck === 'u:' + id ? 'on' : ''}"><span><b>${esc(d.name)}</b><small>${d.cards.length} cartes${d.both ? ' · deux sens' : ''}${st ? ` · ${st.known}/${st.total} apprises${st.due ? `, ${st.due} à réviser` : ''}` : ''}</small></span><span class="uact"><u data-ue="${id}">Modifier</u><u data-ud="${id}">Supprimer</u></span></button>`; }).join('');
  paintSeg();
}
let uEdit = null;
function openDeckEditor(id) {
  const d = id ? uget().d[id] : null; uEdit = id || null;
  $('#uName').value = d ? d.name : ''; $('#uTxt').value = d ? d.cards.map(c => c.join(' ; ')).join('\n') : ''; $('#uBoth').checked = !!(d && d.both);
  $('#uEd').classList.remove('hide'); $('#uNew').classList.add('hide'); $('#uName').focus();
}
$('#uNew').addEventListener('click', () => openDeckEditor(null));
$('#uCancel').addEventListener('click', () => { $('#uEd').classList.add('hide'); $('#uNew').classList.remove('hide'); });
$('#uSave').addEventListener('click', () => {
  const name = $('#uName').value.trim() || 'Mon paquet', cards = parseCards($('#uTxt').value);
  if (!cards.length) { $('#uMsg').textContent = 'Aucune carte reconnue : mets une question et sa réponse par ligne, séparées par « ; ».'; return; }
  const U = uget(), id = uEdit || Date.now().toString(36); U.d[id] = { name, cards, both: $('#uBoth').checked, at: Date.now() }; store.set('decks', U);
  syncUserDecks(); prefs.deck = 'u:' + id; prefs.study = 'geo'; savePrefs();
  $('#uEd').classList.add('hide'); $('#uNew').classList.remove('hide'); paintDecks(); paintSeg(); paintGeoSum(); say(`Paquet « ${name} » : ${cards.length} cartes.`);
});
$('#uList').addEventListener('click', e => {
  const ed = e.target.closest('[data-ue]'), del = e.target.closest('[data-ud]'), b = e.target.closest('[data-u]');
  if (ed) return openDeckEditor(ed.dataset.ue);
  if (del) { const U = uget(), d = U.d[del.dataset.ud]; if (!d) return; if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Sûr ?'; return; } U.d[del.dataset.ud] = { ...d, del: true, at: Date.now() }; store.set('decks', U); syncUserDecks(); if (prefs.deck === 'u:' + del.dataset.ud) { prefs.deck = 'capitales'; savePrefs(); } paintDecks(); return; }
  if (b) { prefs.deck = 'u:' + b.dataset.u; savePrefs(); paintDecks(); paintGeoSum(); }
});
syncUserDecks();
const gget = () => store.get('geo', { c: {} });
const gset = G => { store.set('geo', G); store.set('geoAt', Date.now()); };
function deckStats(deck) {
  if (!GEO && !deckOf(deck).user) return null;
  const G = gget(), its = deckOf(deck).items(), now = Date.now();
  let known = 0, due = 0;
  for (const it of its) { const s = G.c[it.id]; if (s && s.lvl > 0) { known++; if (s.due <= now) due++; } }
  return { known, due, total: its.length };
}
function geoNext(r) {
  const gs = r.gs, G = gget(), now = Date.now(), t = r.t;
  const lr = gs.learn.filter(x => x.at <= t).sort((a, b) => a.at - b.at)[0];
  if (lr) return { it: lr.it, kind: 'test', l: lr };
  const due = gs.items.filter(it => { const s = G.c[it.id]; return s && s.lvl > 0 && s.due <= now && !gs.done.has(it.id); }).sort((a, b) => G.c[a.id].due - G.c[b.id].due)[0];
  if (due) return { it: due, kind: 'review' };
  if (gs.learn.length < 5) {
    const nw = gs.items.find(it => { const s = G.c[it.id]; return (!s || !s.lvl) && !gs.done.has(it.id) && !gs.learn.some(x => x.it.id === it.id) && (!it.after || (G.c[it.after] && G.c[it.after].lvl > 0)); });
    if (nw) return { it: nw, kind: 'intro' };
  }
  const soon = gs.learn.sort((a, b) => a.at - b.at)[0];
  return soon ? { it: soon.it, kind: 'test', l: soon } : null;
}
const geoDurs = () => ({ intro: Math.max(4, +prefs.gThink || 6), q: +prefs.gThink || 6, a: +prefs.gShow || 3.5 });
function geoStep(r, dt, hard) {
  if (!r.geo) return;
  if (!GEO && !deckOf(r.geo).user) { loadGeo().catch(() => { r.geoErr = true; }); return; } // les paquets perso n'ont pas besoin des cartes
  const gs = r.gs || (r.gs = { items: deckOf(r.geo).items(), learn: [], done: new Set(), cur: null, ph: 'q', el: 0, n: 0, dirty: true });
  if (STUDY.gate(gs, r, hard, () => { gs.ph = gs.cur && gs.cur.kind === 'intro' ? 'intro' : 'q'; })) return;
  if (!gs.cur) { gs.cur = geoNext(r); gs.ph = gs.cur && gs.cur.kind === 'intro' ? 'intro' : 'q'; gs.el = 0; gs.dirty = true; if (!gs.cur) return; }
  gs.el += dt;
  const durs = geoDurs();
  if (gs.el < durs[gs.ph]) return;
  gs.el = 0; gs.dirty = true;
  if (gs.ph === 'q') { gs.ph = 'a'; return; }
  geoEnd(r, gs);
}
function geoEnd(r, gs) { // fin de la carte : on met à jour la mémoire
  const c = gs.cur, G = gget(), s = G.c[c.it.id] || (G.c[c.it.id] = { lvl: 0, due: 0, n: 0 });
  s.n++;
  if (c.miss && c.kind !== 'intro') { // ratée (touche X) : elle repart en apprentissage
    if (c.kind === 'test') { c.l.step = 0; c.l.at = r.t + 20; } else { s.lvl = 0; s.due = Date.now(); gs.learn.push({ it: c.it, at: r.t + 20, step: 0 }); }
  } else if (c.kind === 'intro') gs.learn.push({ it: c.it, at: r.t + 20, step: 0 });
  else if (c.kind === 'test') {
    if (c.l.step === 0) { c.l.step = 1; c.l.at = r.t + 90; }
    else { gs.learn.splice(gs.learn.indexOf(c.l), 1); s.lvl = 1; s.due = STUDY.due(1); gs.done.add(c.it.id); gs.n++; }
  } else { s.lvl = Math.min(6, s.lvl + 1); s.due = STUDY.due(s.lvl); gs.done.add(c.it.id); gs.n++; }
  gset(G); r.geoDone = gs.n;
  gs.cur = null;
}
function geoKey(k) {
  const r = ride, gs = r.gs; if (!gs || gs.hold || !gs.cur) return;
  if (k === 'miss') { if (gs.cur.kind !== 'intro') { gs.cur.miss = true; beep(300, .12); toast('À revoir : elle revient bientôt'); } if (gs.ph === 'q') { gs.ph = 'a'; gs.el = 0; } }
  else if (k === 'next') { if (gs.ph === 'q') { gs.ph = 'a'; gs.el = 0; } else { geoEnd(r, gs); } }
  gs.dirty = true;
}
/* affichage : la carte SVG est construite une seule fois, on ne change que le surlignage et le cadrage */
let geoMapKind = '';
function geoMapSvg(kind) {
  const M = kind === 'w' ? GEO.world : GEO.france;
  const paths = M.p.map(p => `<path data-g="${kind === 'w' ? p.i : p.c}" d="${p.d}"/>`).join('');
  return `<svg id="gsvg" viewBox="0 0 ${M.w} ${M.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte">${paths}</svg>`;
}
function geoView(it) {
  const M = it.map === 'w' ? GEO.world : GEO.france, box = $('#gmap'), ar = (box.clientWidth || 600) / (box.clientHeight || 300);
  if (it.map === 'f' || !it.bb) return `0 0 ${M.w} ${M.h}`;
  const [x0, y0, x1, y1] = it.bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let w = Math.max((x1 - x0) * 3, (y1 - y0) * 3 * ar, 70); w = Math.min(w, M.w); let h = w / ar;
  if (h > M.h) { h = M.h; w = h * ar; }
  const x = clamp(cx - w / 2, 0, Math.max(0, M.w - w)), y = clamp(cy - h / 2, 0, Math.max(0, M.h - h));
  return `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
}
function paintGeo(r) {
  const box = $('#geoBox'); if (!box) return;
  const on = !!(r && r.geo && !r.done); box.classList.toggle('hide', !on);
  if (on) { $('#dash').classList.add('withpoem'); $('#ride').classList.add('study'); }
  if (!on) return;
  if (!GEO && !deckOf(r.geo).user) { $('#gq').textContent = r.geoErr ? 'Les cartes ne se chargent pas ici : ouvre Piou depuis son adresse GitHub.' : 'Chargement des cartes…'; return; }
  const gs = r.gs; if (!gs) return;
  const c = gs.cur, prog = c ? clamp(gs.el / geoDurs()[gs.ph], 0, 1) : 0;
  box.style.setProperty('--pf', (gs.hold ? 0 : prog).toFixed(3));
  if (!gs.dirty) return; gs.dirty = false;
  const st = deckStats(r.geo);
  $('#gh').innerHTML = `<b>${esc(deckOf(r.geo).name)}</b><span>${st.known}/${st.total} appris${gs.n ? ` · ${gs.n} aujourd’hui` : ''}</span>`;
  if (!c) { $('#gq').textContent = 'Tout est révisé pour aujourd’hui. Bravo !'; $('#ga').textContent = ''; return; }
  $('#gmap').classList.toggle('hide', !c.it.map);
  if (c.it.map && geoMapKind !== c.it.map) { $('#gmap').innerHTML = geoMapSvg(c.it.map); geoMapKind = c.it.map; }
  const svg = $('#gsvg'), show = c.it.hiQ || gs.ph !== 'q';
  if (c.it.map) svg.querySelectorAll('.hi').forEach(p => p.classList.remove('hi'));
  if (!c.it.map) {} else if (show && c.it.hi) svg.querySelectorAll(`[data-g="${c.it.hi}"]`).forEach(p => { p.classList.add('hi'); p.parentNode.appendChild(p); });
  if (c.it.map) svg.setAttribute('viewBox', show ? geoView(c.it) : `0 0 ${(c.it.map === 'w' ? GEO.world : GEO.france).w} ${(c.it.map === 'w' ? GEO.world : GEO.france).h}`);
  $('#glab').textContent = gs.hold ? STUDY.holdMsg('Les cartes t’attendent') : { intro: 'Nouveau : regarde et retiens', q: c.kind === 'review' ? 'Révision : réponds dans ta tête' : 'Réponds dans ta tête', a: 'Réponse' }[gs.ph];
  $('#gq').textContent = c.it.q + (c.it.tag && c.it.tag === 'Outre-mer' ? ' (outre-mer)' : '');
  $('#ga').textContent = gs.ph === 'q' && !gs.hold ? '…' : c.it.a;
  $('#ga').classList.toggle('on', gs.ph !== 'q');
}
async function paintGeoSum() {
  const el = $('#geoSum'); if (!el) return;
  paintDecks(); let geoOk = true;
  try { await loadGeo(); } catch { geoOk = false; }
  el.textContent = Object.keys(DECKS).map(k => { const s = deckStats(k); return s ? `${DECKS[k].name} : ${s.known}/${s.total}${s.due ? ` (${s.due} à réviser)` : ''}` : ''; }).filter(Boolean).join(' · ') + (geoOk ? '' : ' (les cartes du monde se chargent depuis l’adresse GitHub de Piou)');
  paintDecks();
}
