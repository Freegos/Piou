/* ---------- Aventure : voyage, niveaux, tenues, objectifs, quêtes, Avent ---------- */
const goal = () => clamp(+prefs.goal || 2, 1, 5); // séances par semaine
const THEMES = {
  crepuscule: { name: 'Crépuscule', sky: ['#3b3f9a', '#b25fa0', '#ffb07a'], hills: ['#6a4a9a', '#4d3a86'], ground: '#2f2a6b', stripe: '#8a6fd0' },
  foret: { name: 'Forêt', sky: ['#2f5d8a', '#6fa3a0', '#f3d49b'], hills: ['#2e5e4e', '#21473b'], ground: '#1d3a2f', stripe: '#6fb38a' },
  lac: { name: 'Lac', sky: ['#4a6fb0', '#8ab0d8', '#ffd3b0'], hills: ['#5a7aa8', '#3f5f8f'], ground: '#2a4a7a', stripe: '#a8d0ff' },
  plage: { name: 'Plage', sky: ['#3a8fd0', '#7fd0e0', '#ffe0a8'], hills: ['#e8c07a', '#d9a95a'], ground: '#c98f4a', stripe: '#ffe6b0' },
  ville: { name: 'Ville la nuit', sky: ['#1a1f4a', '#3a2f6e', '#ff7aa8'], hills: ['#2a2c5a', '#1b1d44'], ground: '#14163a', stripe: '#ffd27a' },
  neige: { name: 'Col enneigé', sky: ['#5b7bb8', '#a9c4ea', '#f2f6ff'], hills: ['#dfe8f7', '#bfcde6'], ground: '#8fa3cc', stripe: '#ffffff' },
  desert: { name: 'Désert', sky: ['#d9824a', '#f0b070', '#ffe3a8'], hills: ['#c9773e', '#a85f2e'], ground: '#8a4a24', stripe: '#ffd08a' },
  cosmos: { name: 'Sommet des étoiles', sky: ['#120a3a', '#3a1a7a', '#8a4ad0'], hills: ['#2a1a5a', '#1a0f40'], ground: '#0d0828', stripe: '#c9a0ff' },
};
const STAGES = [['Le nid', 0, 'crepuscule'], ['La forêt', 15, 'foret'], ['Le lac', 40, 'lac'], ['La plage', 80, 'plage'], ['La ville la nuit', 130, 'ville'], ['Le col enneigé', 200, 'neige'], ['Le désert', 290, 'desert'], ['Le sommet des étoiles', 400, 'cosmos']];
const LAP = 520; // km pour boucler le tour et repartir du nid
const ITEMS = [
  { id: 'cap', slot: 'tete', name: 'Casquette', lvl: 1 }, { id: 'casque', slot: 'tete', name: 'Casque rouge', lvl: 2 },
  { id: 'pois', slot: 'maillot', name: 'Maillot à pois', lvl: 3 }, { id: 'lunettes', slot: 'acc', name: 'Lunettes', lvl: 4 },
  { id: 'arcenciel', slot: 'trainee', name: 'Traînée arc-en-ciel', lvl: 5 }, { id: 'or', slot: 'plumes', name: 'Plumes dorées', lvl: 6 },
  { id: 'echarpe', slot: 'acc', name: 'Écharpe', lvl: 7 }, { id: 'jaune', slot: 'maillot', name: 'Maillot jaune', lvl: 8 },
  { id: 'couronne', slot: 'tete', name: 'Couronne', lvl: 10 }, { id: 'cosmos', slot: 'plumes', name: 'Plumes cosmiques', lvl: 12 },
  { id: 'galette', slot: 'tete', name: 'Couronne des Rois', cal: [0, 'last'] }, { id: 'masque', slot: 'acc', name: 'Masque de carnaval', cal: [1, 'last'] },
  { id: 'fleur', slot: 'tete', name: 'Fleur de printemps', cal: [2, 'last'] }, { id: 'pastel', slot: 'plumes', name: 'Plumes pastel', cal: [3, 'last'] },
  { id: 'muguet', slot: 'acc', name: 'Brin de muguet', cal: [4, 'last'] }, { id: 'bob', slot: 'tete', name: 'Bob de plage', cal: [5, 'last'] },
  { id: 'tour', slot: 'maillot', name: 'Maillot vert', cal: [6, 'last'] }, { id: 'bouee', slot: 'acc', name: 'Bouée', cal: [7, 'last'] },
  { id: 'cartable', slot: 'acc', name: 'Cartable', cal: [8, 'last'] }, { id: 'sorciere', slot: 'tete', name: 'Chapeau de sorcière', cal: [9, 'last'] },
  { id: 'feuilles', slot: 'trainee', name: 'Feuilles d’automne', cal: [10, 'last'] },
  { id: 'bonnet', slot: 'tete', name: 'Bonnet de Noël', cal: [11, 'first'] }, { id: 'guirlande', slot: 'trainee', name: 'Guirlande', cal: [11, 'last'] },
];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const calTitle = m => m === 11 ? 'Calendrier de l’Avent' : 'Calendrier de ' + MOIS[m];
const sumBy = (a, f) => a.reduce((s, e) => s + (f(e) || 0), 0);
const lvlNeed = n => 150 * n * (n - 1); // XP pour atteindre le niveau n
const lvlFor = xp => { let n = 1; while (xp >= lvlNeed(n + 1)) n++; return n; };
const kmOf = e => e.km ?? (e.p ? speedFor(e.p, 0) * e.min * 60 / 1000 : 0);
function weekStart(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return +x; }
const QUESTS = [
  { id: 'km', txt: G => `Rouler ${12 * G} km`, goal: G => 12 * G, unit: ' km', val: W => sumBy(W, kmOf) },
  { id: 'seuil', txt: G => `Tenir ${4 * G} min au seuil dans la cible`, goal: G => 4 * G, unit: ' min', val: W => sumBy(W, e => e.q && e.q.seuil) / 60 },
  { id: 'stars', txt: G => `Gagner ${250 * G} étoiles`, goal: G => 250 * G, unit: ' ★', val: W => sumBy(W, e => e.sc) },
  { id: 'parfait', txt: G => `Faire ${12 * G} « Parfait » au Rythme`, goal: G => 12 * G, unit: '', val: W => sumBy(W, e => e.q && e.q.parf) },
  { id: 'ghost', txt: () => 'Battre un fantôme', goal: () => 1, unit: '', val: W => W.filter(e => e.q && e.q.ghost).length },
  { id: 'boss', txt: () => 'Vaincre le corbeau géant', goal: () => 1, unit: '', val: W => W.filter(e => e.q && e.q.boss).length },
  { id: 'dplus', txt: G => `Grimper ${75 * G} m au Col`, goal: G => 75 * G, unit: ' m', val: W => sumBy(W, e => e.q && e.q.dplus) },
  { id: 'jeux', txt: G => `Jouer à ${Math.min(G + 1, 4)} jeux différents`, goal: G => Math.min(G + 1, 4), unit: '', val: W => new Set(W.flatMap(e => (e.q && e.q.games) || [])).size },
  { id: 'long', txt: () => 'Faire une séance de 45 min', goal: () => 1, unit: '', val: W => W.filter(e => e.min >= 44).length },
  { id: 'zone', txt: () => 'Une séance à 70 % dans la cible', goal: () => 1, unit: '', val: W => W.filter(e => !e.test && e.z >= 70).length },
  { id: 'serie', txt: () => 'Faire une série de ×10', goal: () => 10, unit: '', val: W => Math.max(0, ...W.map(e => (e.q && e.q.combo) || 0)) },
];
function weekQuests(ws) { const rnd = rng(Math.round(ws / 864e5)), pool = [...QUESTS], out = []; while (out.length < 3) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); return out; }
function questState(ws, h) { const W = h.filter(e => weekStart(e.d) === ws), G = goal(); return weekQuests(ws).map(q => { const v = q.val(W), gl = q.goal(G); return { q, v, gl, txt: q.txt(G), done: v >= gl }; }); }
const DEFIS = [
  ['Dépenser 200 kJ', e => e.kj >= 200], ['Tenir 3 min au seuil dans la cible', e => ((e.q && e.q.seuil) || 0) >= 180],
  ['Passer 60 % du temps dans la cible', e => e.z >= 60], ['Rouler au moins 20 min', e => e.min >= 20], ['Gagner 150 étoiles', e => e.sc >= 150],
  ['Rouler 8 km', e => kmOf(e) >= 8], ['Faire une série de ×8', e => ((e.q && e.q.combo) || 0) >= 8], ['Vaincre le corbeau géant', e => !!(e.q && e.q.boss)],
  ['Faire 10 « Parfait » au Rythme', e => ((e.q && e.q.parf) || 0) >= 10], ['Grimper 80 m au Col', e => ((e.q && e.q.dplus) || 0) >= 80],
  ['Jouer à 2 jeux dans la séance', e => ((e.q && e.q.games) || []).length >= 2], ['Dépenser 300 kJ', e => e.kj >= 300],
];
const defiOf = (b, m) => b === 1 ? DEFIS[0] : DEFIS[(b * 5 + m * 3) % DEFIS.length];
/* N = objectif × 4 cases par mois, débloquées au fil du mois ; une séance ouvre au plus une case ;
   joker : après 2 séances qui ratent le défi, la case s'ouvre quand même (moitié des XP). */
function calState(h, y, m) {
  const N = clamp(goal() * 4, 4, 20), dim = new Date(y, m + 1, 0).getDate(), openDay = b => Math.max(1, 1 + Math.floor((b - 1) * dim / N) - 3);
  const opened = []; let fails = 0;
  for (const e of h.filter(e => { const d = new Date(e.d); return d.getFullYear() === y && d.getMonth() === m && e.min >= 10; }).sort((a, b) => a.d - b.d)) {
    const b = opened.length + 1; if (b > N) break;
    if (new Date(e.d).getDate() < openDay(b)) continue;
    if (defiOf(b, m)[1](e)) { opened.push({ b, d: e.d }); fails = 0; }
    else if (++fails >= 2) { opened.push({ b, d: e.d, joker: true }); fails = 0; }
  }
  return { y, m, N, openDay, opened, fails };
}
function calsOf(h) {
  const now = new Date(), keys = new Set(h.map(e => { const d = new Date(e.d); return d.getFullYear() * 12 + d.getMonth(); }));
  keys.add(now.getFullYear() * 12 + now.getMonth());
  return [...keys].map(k => calState(h, Math.floor(k / 12), k % 12));
}
function unlockedIn(gm, it) {
  if (it.lvl) return gm.lvl >= it.lvl;
  return gm.cals.some(c => c.m === it.cal[0] && c.opened.length >= (it.cal[1] === 'first' ? 1 : c.N));
}
function gami(h) {
  const weeks = [...new Set(h.map(e => weekStart(e.d)))];
  const qdone = sumBy(weeks, ws => questState(ws, h).filter(s => s.done).length);
  const cals = calsOf(h), calXp = sumBy(cals, c => sumBy(c.opened, o => o.joker ? 25 : 50));
  const boss = h.filter(e => e.q && e.q.boss).length;
  const xp = Math.round(sumBy(h, e => e.kj) + 100 * qdone + 50 * boss + calXp), lvl = lvlFor(xp);
  const km = sumBy(h, kmOf), lap = Math.floor(km / LAP), inLap = km - lap * LAP;
  let si = 0; STAGES.forEach((s, i) => { if (inLap >= s[1]) si = i; });
  const reached = lap > 0 ? STAGES.length : si + 1;
  const now = weekStart(Date.now()), cnt = ws => h.filter(e => weekStart(e.d) === ws && e.min >= 10).length;
  const G = goal(); let streak = 0; const w = new Date(now); if (cnt(+w) < G) w.setDate(w.getDate() - 7);
  while (cnt(+w) >= G) { streak++; w.setDate(w.getDate() - 7); }
  const nd = new Date(), cal = cals.find(c => c.y === nd.getFullYear() && c.m === nd.getMonth());
  return { xp, lvl, km, lap, inLap, si, reached, week: cnt(now), streak, quests: questState(now, h), cals, cal, boss };
}
let GM = null;
const refreshGM = () => (GM = gami(store.get('hist', [])));
const unlocked = it => !!GM && unlockedIn(GM, it);
function look() {
  const L = Object.assign({ tete: 'cap', plumes: '', maillot: '', acc: '', trainee: '', decor: 'auto' }, prefs.look || {});
  for (const k of ['tete', 'plumes', 'maillot', 'acc', 'trainee']) { const it = ITEMS.find(i => i.id === L[k]); if (L[k] && (!it || !GM || !unlocked(it))) L[k] = k === 'tete' ? 'cap' : ''; }
  return L;
}
function theme() {
  const L = look(), auto = STAGES[GM ? (GM.lap > 0 ? STAGES.length - 1 : GM.si) : 0][2];
  const ok = d => GM && STAGES.findIndex(s => s[2] === d) < GM.reached;
  return THEMES[L.decor !== 'auto' && ok(L.decor) ? L.decor : auto];
}
function trailCol() {
  const t = look().trainee;
  if (t === 'arcenciel') return `hsl(${(performance.now() / 6) % 360} 90% 65%)`;
  if (t === 'guirlande') return ['#ff4f5e', '#5ee08a', '#ffd84a'][Math.floor(Math.random() * 3)];
  if (t === 'feuilles') return ['#e8762c', '#c9401f', '#e0a83a', '#8a5a2b'][Math.floor(Math.random() * 4)];
  return '#ffe08a';
}
/* habille Piou : appelé à l'intérieur du repère de bird() */
function dress(x, r, L) {
  if (L.tete === 'galette') { x.fillStyle = '#f6d36b'; x.beginPath(); x.moveTo(-r * .6, -r * .72); for (const [px, py] of [[-.55, -1.22], [-.32, -.95], [-.1, -1.3], [.12, -.95], [.35, -1.24], [.52, -.75]]) x.lineTo(r * px, r * py); x.fill(); x.fillStyle = '#e53950'; for (const px of [-.32, .12]) { x.beginPath(); x.arc(r * px, -r * .86, r * .07, 0, 7); x.fill(); } }
  if (L.tete === 'sorciere') { x.fillStyle = '#2a2140'; x.beginPath(); x.ellipse(-r * .05, -r * .78, r * .95, r * .2, -.1, 0, 7); x.fill(); x.beginPath(); x.moveTo(-r * .55, -r * .82); x.lineTo(-r * .35, -r * 1.95); x.lineTo(r * .45, -r * .85); x.fill(); x.fillStyle = '#a55cff'; x.fillRect(-r * .5, -r * 1.02, r * .9, r * .14); }
  if (L.tete === 'fleur') { x.fillStyle = '#ff9ad5'; for (let i = 0; i < 5; i++) { const a = i * 1.2566; x.beginPath(); x.arc(-r * .15 + Math.cos(a) * r * .22, -r * 1.02 + Math.sin(a) * r * .22, r * .17, 0, 7); x.fill(); } x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(-r * .15, -r * 1.02, r * .13, 0, 7); x.fill(); }
  if (L.tete === 'bob') { x.fillStyle = '#7fd0e0'; x.beginPath(); x.ellipse(-r * .05, -r * .72, r * 1.02, r * .2, -.08, 0, 7); x.fill(); x.beginPath(); x.arc(-r * .05, -r * .72, r * .7, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; x.fillRect(-r * .7, -r * .9, r * 1.3, r * .1); }
  if (L.acc === 'masque') { x.fillStyle = '#a55cff'; x.beginPath(); x.ellipse(r * .42, -r * .2, r * .42, r * .24, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(r * .48, -r * .2, r * .14, 0, 7); x.fill(); x.fillStyle = '#1b1640'; x.beginPath(); x.arc(r * .52, -r * .2, r * .08, 0, 7); x.fill(); x.strokeStyle = '#ffd84a'; x.lineWidth = r * .08; x.beginPath(); x.moveTo(r * .1, -r * .35); x.quadraticCurveTo(-r * .1, -r * 1.1, r * .3, -r * 1.2); x.stroke(); }
  if (L.acc === 'muguet') { x.strokeStyle = '#3fae5f'; x.lineWidth = r * .07; x.beginPath(); x.moveTo(r * .05, r * .75); x.quadraticCurveTo(r * .2, r * .2, r * .5, r * .05); x.stroke(); x.fillStyle = '#fff'; for (const [px, py] of [[.2, .45], [.32, .27], [.45, .12]]) { x.beginPath(); x.arc(r * px + r * .08, r * py + r * .08, r * .09, 0, 7); x.fill(); } }
  if (L.acc === 'bouee') { x.lineWidth = r * .26; for (let i = 0; i < 8; i++) { x.strokeStyle = i % 2 ? '#fff' : '#ff4f5e'; x.beginPath(); x.ellipse(0, r * .55, r * 1.15, r * .38, 0, i * .785, (i + 1) * .785); x.stroke(); } }
  if (L.acc === 'cartable') { x.fillStyle = '#b06a3a'; x.beginPath(); x.roundRect(-r * 1.35, -r * .45, r * .55, r * .8, r * .12); x.fill(); x.strokeStyle = '#6e3f1f'; x.lineWidth = r * .08; x.beginPath(); x.moveTo(-r * .85, -r * .35); x.lineTo(-r * .3, -r * .1); x.stroke(); }
  if (L.maillot === 'pois') { x.fillStyle = '#ff4f5e'; for (const [dx, dy] of [[.1, .25], [.42, .3], [.25, .58], [.55, .55]]) { x.beginPath(); x.arc(r * dx, r * dy, r * .08, 0, 7); x.fill(); } }
  if (L.tete === 'casque') { x.fillStyle = '#ff4f5e'; x.beginPath(); x.arc(-r * .05, -r * .15, r * .98, Math.PI * 1.1, Math.PI * 1.75); x.lineTo(-r * .05, -r * .15); x.fill(); x.fillStyle = '#fff'; x.fillRect(-r * .35, -r * 1.12, r * .12, r * .4); }
  if (L.tete === 'couronne') { x.fillStyle = '#ffd84a'; x.beginPath(); x.moveTo(-r * .55, -r * .78); for (const [px, py] of [[-.45, -1.35], [-.2, -1.0], [.05, -1.45], [.28, -1.0], [.5, -1.32], [.55, -.8]]) x.lineTo(r * px, r * py); x.fill(); x.fillStyle = '#ff5f8a'; x.beginPath(); x.arc(r * .05, -r * 1.05, r * .09, 0, 7); x.fill(); }
  if (L.tete === 'bonnet') { x.fillStyle = '#e53950'; x.beginPath(); x.moveTo(-r * .75, -r * .55); x.quadraticCurveTo(-r * .1, -r * 1.9, -r * 1.25, -r * 1.35); x.lineTo(r * .45, -r * .78); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-r * .15, -r * .68, r * .65, r * .16, -.35, 0, 7); x.fill(); x.beginPath(); x.arc(-r * 1.25, -r * 1.35, r * .17, 0, 7); x.fill(); }
  if (L.acc === 'lunettes') { x.fillStyle = '#1b1640'; x.beginPath(); x.ellipse(r * .47, -r * .22, r * .3, r * .2, 0, 0, 7); x.fill(); x.fillStyle = '#8ea2ff99'; x.beginPath(); x.ellipse(r * .52, -r * .27, r * .14, r * .07, 0, 0, 7); x.fill(); x.strokeStyle = '#1b1640'; x.lineWidth = r * .08; x.beginPath(); x.moveTo(r * .18, -r * .25); x.lineTo(-r * .3, -r * .3); x.stroke(); }
  if (L.acc === 'echarpe') { x.strokeStyle = '#5ee0c0'; x.lineWidth = r * .22; x.lineCap = 'round'; x.beginPath(); x.arc(r * .05, r * .05, r * .7, Math.PI * .1, Math.PI * .75); x.stroke(); x.beginPath(); x.moveTo(-r * .45, r * .5); x.lineTo(-r * .85, r * .95); x.stroke(); }
}
const PLUMES = { pastel: ['#ffe0ef', '#b8a6ff', '#fff7fb', '#8ee0d0'], or: ['#fff3b0', '#e0a800', '#fff8dc', '#8ea2ff'], cosmos: ['#c9a0ff', '#5a3ad0', '#efe6ff', '#ff9ad5'] };
function drawPiou(x, bx, by, r, ph, tilt, glow) { const L = look(); bird(x, bx, by, r, ph, tilt, glow, PLUMES[L.plumes] || undefined, L); }

/* ---------- Surprises : boss final et événements ---------- */
function bossIdx(r) {
  const ci = r.segs.findIndex(s => s.kind === 'cd'); if (ci < 0) return -1;
  for (let i = ci - 1; i >= 0 && r.segs[i].kind === 'main'; i--) if (r.segs[i].p0 >= .85 && r.segs[i].dur >= 15) return i;
  for (let i = ci - 1; i >= 0 && r.segs[i].kind === 'main'; i--) if (r.segs[i].dur >= 60) return i;
  return -1;
}
const EVENTS = {
  filante: { name: 'Étoile filante', dur: 10 }, pluie: { name: 'Pluie d’étoiles ×2', dur: 30 },
  bouclier: { name: 'Bouclier : tes ratés ne cassent pas la série', dur: 45 }, vent: { name: 'Vent de dos', dur: 30 },
};
function surpriseStep(r, tg, dt) {
  const bi = bossIdx(r);
  if (bi >= 0) {
    const bs = r.segs[bi], inB = r.t >= bs.t0 && r.t < bs.t0 + bs.dur;
    if (inB && !r.bossOn && !r.bossDone) { r.bossOn = true; r.bossHp = 1; r.ev = null; toast('Le corbeau géant attaque ! Reste dans la cible pour le battre'); beep(260, .35, .18); }
    if (r.bossOn) {
      if (r.inZone) r.bossHp -= dt / (bs.dur * .7);
      if (r.bossHp <= 0) { r.bossOn = false; r.bossDone = true; r.bossWin = true; r.score += 100; burst('#ffd84a', 40); toast('Corbeau géant vaincu ! +100 ★'); [660, 880, 1320].forEach((f, i) => setTimeout(() => beep(f, .15), i * 120)); }
      else if (!inB) { r.bossOn = false; r.bossDone = true; toast('Le corbeau géant s’est envolé… la prochaine fois !'); }
    }
  }
  if (r.ev && r.t > r.ev.end) r.ev = null;
  if (r.nextEv == null) r.nextEv = 150 + Math.random() * 120;
  if (!r.ev && !r.bossOn && r.t >= r.nextEv && r.total - r.t > 90) {
    const ks = ['pluie', 'bouclier'];
    if (tg.f < .85 && r.ctrl !== 'hr') ks.push('filante', 'filante');
    if (r.ctrl !== 'cad' && !r.test) ks.push('vent');
    const k = ks[Math.floor(Math.random() * ks.length)];
    r.ev = { k, end: r.t + EVENTS[k].dur, hold: 0, ok: false, ref: r.ctrl === 'cad' ? tg.s.cad + 12 : tg.f * r.ftp * 1.25 };
    r.nextEv = r.t + 180 + Math.random() * 180;
    toast(k === 'filante' ? `Étoile filante ! Sprint facultatif : dépasse ${Math.round(r.ev.ref)}${r.ctrl === 'cad' ? ' rpm' : ' W'} pendant 6 s` : EVENTS[k].name + ' !');
    beep(1200, .08); setTimeout(() => beep(1600, .1), 90); applyResistance();
  }
  if (r.ev && r.ev.k === 'filante' && !r.ev.ok) {
    if ((r.ctrl === 'cad' ? r.cad : r.pw) >= r.ev.ref) r.ev.hold += dt;
    if (r.ev.hold >= 6) { r.ev.ok = true; r.score += 50; burst('#ffffff', 24); toast('Étoile filante attrapée ! +50 ★'); beep(1500, .2); }
  }
}
function drawOverlay() {
  const r = ride; if (!r || r.mode !== 'jeu' || !r.surp) return;
  const [x, W, H] = fit($('#game')), now = performance.now() / 1000;
  if (r.ev) {
    const left = Math.ceil(r.ev.end - r.t), e = EVENTS[r.ev.k];
    const txt = r.ev.k === 'filante' ? (r.ev.ok ? 'Étoile filante attrapée !' : `Étoile filante : ${Math.round(r.ev.hold)}/6 s au-dessus de ${Math.round(r.ev.ref)}${r.ctrl === 'cad' ? ' rpm' : ' W'}`) : e.name;
    x.font = '600 15px system-ui'; const tw = x.measureText(txt).width + 70;
    x.fillStyle = '#000a'; x.beginPath(); x.roundRect(W / 2 - tw / 2, H - 262, tw, 34, 17); x.fill();
    x.fillStyle = '#ffe08a'; x.textAlign = 'center'; x.fillText(`★ ${txt} · ${left} s`, W / 2, H - 239);
    if (r.ev.k === 'filante' && !r.ev.ok) { const p = ((now * .6) % 1); x.strokeStyle = '#fff'; x.lineWidth = 3; x.globalAlpha = 1 - p; x.beginPath(); x.moveTo(W * (1 - p * .8), 90 + p * 120); x.lineTo(W * (1 - p * .8) + 70, 90 + p * 120 - 28); x.stroke(); x.globalAlpha = 1; }
    if (r.ev.k === 'vent') { x.strokeStyle = '#ffffff55'; x.lineWidth = 2; for (let i = 0; i < 7; i++) { const yy = 140 + i * 60, xx = W - ((now * 420 + i * 137) % (W + 120)); x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 60, yy); x.stroke(); } }
  }
  if (r.bossOn) {
    const bx = W * .8, by = 168 + Math.sin(now * 2.2) * 10, rad = clamp(W * .085, 34, 58), hit = r.inZone && !r.paused;
    x.save(); x.translate(bx + (hit ? Math.sin(now * 60) * 3 : 0), by); x.scale(-1, 1); bird(x, 0, 0, rad, now * 9, -.1, false, BOSS); x.restore();
    x.fillStyle = '#000a'; x.beginPath(); x.roundRect(bx - 60, by + rad + 10, 120, 12, 6); x.fill();
    x.fillStyle = '#ff5f8a'; x.beginPath(); x.roundRect(bx - 60, by + rad + 10, 120 * clamp(r.bossHp, 0, 1), 12, 6); x.fill();
    x.font = '600 13px system-ui'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText('Corbeau géant', bx, by + rad + 40);
    if (hit && Math.random() < .4) effects.parts.push({ x: bx - rad, y: by + (Math.random() - .5) * rad, vx: -60 - Math.random() * 60, vy: (Math.random() - .5) * 60, life: .6, col: '#ffd84a', rel: true });
  }
}

/* ---------- Accueil : l'aventure ---------- */
function paintAdventure() {
  refreshGM(); const g = GM, h = store.get('hist', []);
  const need0 = lvlNeed(g.lvl), need1 = lvlNeed(g.lvl + 1), pct = (g.xp - need0) / (need1 - need0) * 100;
  const ring = n => { const C = 2 * Math.PI * 26, f = Math.min(n / goal(), 1); return `<svg viewBox="0 0 64 64" class="ring"><circle cx="32" cy="32" r="26" fill="none" stroke="#ffffff22" stroke-width="8"/><circle cx="32" cy="32" r="26" fill="none" stroke="${f >= 1 ? '#6ee7a8' : '#ffb347'}" stroke-width="8" stroke-linecap="${f > 0 ? 'round' : 'butt'}" stroke-dasharray="${C * f} ${C}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor">${n}/${goal()}</text></svg>`; };
  const G = goal();
  $('#advTop').innerHTML = `<div class="goal">${ring(g.week)}<div><b>${g.week >= G ? 'Objectif de la semaine atteint' : `Objectif : ${G} séance${G > 1 ? 's' : ''} cette semaine`}</b><small>${g.streak ? `${g.streak} semaine${g.streak > 1 ? 's' : ''} d’affilée à l’objectif` : 'Atteins-le pour lancer ta série de semaines'}</small></div></div>
    <div class="lvl"><b>Niveau ${g.lvl}</b><small>${g.xp - need0} / ${need1 - need0} XP vers le niveau ${g.lvl + 1}</small><div class="xpbar"><i style="width:${clamp(pct, 2, 100)}%"></i></div></div>`;
  // carte du voyage
  const P = f => [40 + 920 * f, 120 + 62 * Math.sin(f * Math.PI * 3)];
  let d = ''; for (let i = 0; i <= 60; i++) { const [px, py] = P(i / 60); d += (i ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1); }
  const [mx, my] = P(g.inLap / LAP), nx = STAGES[g.si + 1];
  const dots = STAGES.map((s, i) => { const [px, py] = P(s[1] / LAP), on = i <= g.si || g.lap > 0; return `<circle cx="${px}" cy="${py}" r="${i === g.si ? 15 : 11}" fill="${on ? THEMES[s[2]].sky[2] : '#2a3266'}" stroke="${on ? '#fff' : '#4a5490'}" stroke-width="3"/>`; }).join('');
  $('#map').innerHTML = `<svg viewBox="0 0 1000 220" preserveAspectRatio="xMidYMid meet"><path d="${d}" fill="none" stroke="#ffffff30" stroke-width="10" stroke-linecap="round" stroke-dasharray="2 18"/><path d="${d}" fill="none" stroke="#ffb347" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="${g.inLap / LAP} 1"/>${dots}<circle cx="${mx}" cy="${my}" r="20" fill="#ffb347" stroke="#fff" stroke-width="4"/><circle cx="${mx + 7}" cy="${my - 5}" r="5" fill="#1b1640"/></svg>`;
  $('#mapTxt').innerHTML = `<b>${esc(STAGES[g.si][0])}${g.lap ? ` · tour ${g.lap + 1}` : ''}</b> · ${g.km.toFixed(1)} km au total<br><small>${nx ? `Encore ${(nx[1] - g.inLap).toFixed(1)} km jusqu’à ${esc(nx[0])} (nouveau décor : ${THEMES[nx[2]].name})` : `Encore ${(LAP - g.inLap).toFixed(1)} km pour boucler le tour`}</small>`;
  // quêtes
  $('#quests').innerHTML = g.quests.map(s => `<li class="${s.done ? 'done' : ''}"><span>${s.done ? '✓ ' : ''}${esc(s.txt)}</span><span>${s.done ? '+100 XP' : `${Math.floor(s.v)}${s.q.unit} / ${s.gl}${s.q.unit}`}</span><i style="width:${clamp(s.v / s.gl * 100, 0, 100)}%"></i></li>`).join('');
  // calendrier du mois
  { const c = g.cal, day = new Date().getDate(), nb = c.opened.length + 1, op = new Map(c.opened.map(o => [o.b, o]));
    const rewards = ITEMS.filter(it => it.cal && it.cal[0] === c.m);
    $('#calLab').textContent = `${calTitle(c.m)} · ${c.opened.length}/${c.N} cases`;
    $('#avent').style.gridTemplateColumns = `repeat(${Math.min(c.N, 8)},minmax(0,1fr))`;
    $('#avent').innerHTML = Array.from({ length: c.N }, (_, i) => { const b = i + 1, o = op.get(b); return `<span class="${o ? 'o' : b === nb && c.openDay(b) <= day ? 'n' : c.openDay(b) > day ? 'f' : ''}" title="${o ? '' : 'dès le ' + c.openDay(b)}">${o ? (o.joker ? '☆' : '★') : b}</span>`; }).join('');
    const rw = rewards.map(it => `${it.name} ${it.cal[1] === 'first' ? 'à la 1re case' : 'à la dernière case'}`).join(', ');
    $('#aventTxt').textContent = nb > c.N ? `Calendrier complet, bravo ! Rendez-vous le 1er pour le suivant.` :
      c.openDay(nb) > day ? `Prochaine case (n° ${nb}) le ${c.openDay(nb)} ${MOIS[c.m]}. À gagner ce mois-ci : ${rw}.` :
      `Case n° ${nb} : ${defiOf(nb, c.m)[0]} (+50 XP).${c.fails ? ' Joker : la prochaine séance l’ouvre même si tu rates le défi.' : ''} À gagner ce mois-ci : ${rw}.`;
  }
  // collection
  const L = look();
  $('#coll').innerHTML = ITEMS.map(it => { const u = unlocked(it), on = L[it.slot] === it.id; return `<button data-item="${it.id}" class="${on ? 'on' : ''}" ${u ? '' : 'disabled'}><canvas width="120" height="96"></canvas><span>${esc(it.name)}</span><small>${u ? (on ? 'Porté' : 'Mettre') : it.lvl ? 'Niveau ' + it.lvl : calTitle(it.cal[0]).replace('Calendrier de ', 'Calendrier de ')}</small></button>`; }).join('');
  $('#coll').querySelectorAll('button').forEach(b => { const it = ITEMS.find(i => i.id === b.dataset.item), c = b.querySelector('canvas'), x = c.getContext('2d'); const Lp = Object.assign({}, L, { [it.slot]: it.id }); bird(x, 58, 54, 24, 1, 0, false, PLUMES[Lp.plumes] || undefined, Lp); if (it.slot === 'trainee') { x.fillStyle = it.id === 'guirlande' ? '#5ee08a' : '#ff9ad5'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(24 - i * 5, 60 + (i % 2) * 6, 3, 0, 7); x.fill(); } } });
  $('#decors').innerHTML = `<button data-decor="auto" class="${L.decor === 'auto' ? 'on' : ''}">Auto</button>` + STAGES.map((s, i) => { const u = i < g.reached; return `<button data-decor="${s[2]}" class="${L.decor === s[2] ? 'on' : ''}" ${u ? '' : 'disabled'} style="--a:${THEMES[s[2]].sky[0]};--b:${THEMES[s[2]].sky[2]}">${esc(THEMES[s[2]].name)}</button>`; }).join('');
  // km cumulés par semaine
  const now = weekStart(Date.now()), wk = []; const w0 = new Date(now); w0.setDate(w0.getDate() - 7 * 11);
  let cum = sumBy(h.filter(e => e.d < +w0), kmOf);
  for (let i = 0; i < 12; i++) { const a = new Date(w0); a.setDate(a.getDate() + 7 * i); const b = new Date(a); b.setDate(b.getDate() + 7); cum += sumBy(h.filter(e => e.d >= +a && e.d < +b), kmOf); wk.push([+a, cum]); }
  const mxk = Math.max(10, ...wk.map(v => v[1])), pts = wk.map((v, i) => `${(i / 11 * 100).toFixed(1)},${(58 - v[1] / mxk * 54).toFixed(1)}`).join(' ');
  $('#kmChart').innerHTML = `<svg viewBox="0 0 100 60" preserveAspectRatio="none"><polygon points="0,60 ${pts} 100,60" fill="#ffb34733"/><polyline points="${pts}" fill="none" stroke="#ffb347" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  const fd = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  $('#kmLeg').innerHTML = `<span>${fd(wk[0][0])}</span><span><b>${g.km.toFixed(1)} km</b> cumulés</span><span>cette semaine</span>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-item],[data-decor]'); if (!b || b.disabled) return;
  const L = look();
  if (b.dataset.item) { const it = ITEMS.find(i => i.id === b.dataset.item); L[it.slot] = L[it.slot] === it.id ? (it.slot === 'tete' ? 'cap' : '') : it.id; }
  else L.decor = b.dataset.decor;
  prefs.look = L; savePrefs(); paintAdventure();
});
/* bilan de fin : ce que la séance a débloqué */
function gainText(before, after) {
  const out = [`+${after.xp - before.xp} XP`];
  if (after.lvl > before.lvl) out.push(`Niveau ${after.lvl} !`);
  const its = ITEMS.filter(i => unlockedIn(after, i) && !unlockedIn(before, i)).map(i => i.name);
  if (its.length) out.push('Nouvelle tenue : ' + its.join(', '));
  if (after.si !== before.si || after.lap !== before.lap) out.push(`Tu arrives à ${STAGES[after.si][0]} : nouveau décor ${THEMES[STAGES[after.si][2]].name}`);
  after.quests.forEach((s, i) => { if (s.done && !(before.quests[i] && before.quests[i].done)) out.push('Quête accomplie : ' + (typeof s.q.txt === 'function' ? s.q.txt() : s.q.txt)); });
  if (after.cal.opened.length > before.cal.opened.length) { const o = after.cal.opened[after.cal.opened.length - 1]; out.push(`Case ${o.b} du calendrier ouverte${o.joker ? ' (joker)' : ''}`); }
  if (after.week >= goal() && before.week < goal()) out.push('Objectif de la semaine atteint !');
  return out;
}
