/* ---------- Séances ---------- */
const SPEED = { calme: [7, 3.5], rapide: [4, 2.5], turbo: [2.8, 2] }; // [secondes visibles devant, secondes entre deux portes]
const GAMES = ['piou', 'orbite', 'corde', 'runner', 'col', 'rythme'];
const gameName = g => g === 'rotation' ? 'Rotation' : GNAME[g] || 'Jeu';
const GNAME = { piou: 'Piou', orbite: 'Orbite', corde: 'Tir à la corde', runner: 'Runner', col: 'Le Col', rythme: 'Rythme' };
const gameAt = r => r.game === 'rotation' ? GAMES[Math.floor(r.t / 180) % GAMES.length] : (r.game || 'piou');
const TOLW = { etroite: .7, normale: 1, large: 1.4 }, VOL = { normale: 1, douce: .25, nuit: 0 };
const colGrade = f => clamp((f - .5) * 16, 0, 10);
const rangeOf = r => r.ctrl === 'pow' ? [.3, 1.55] : r.ctrl === 'hr' ? [90, (r.hrmax || 185) + 5] : [55, 122];
const fmtV = (r, v) => r.ctrl === 'pow' ? Math.round(v * r.ftp) + ' W' : Math.round(v) + (r.ctrl === 'hr' ? ' bpm' : ' rpm');
const K = { douce: 0.9, normale: 1, costaud: 1.08 };
const S = (name, dur, p0, p1, cad, kind = 'main') => ({ name, dur, p0, p1, cad, kind });
const rep = (n, a) => Array.from({ length: n }, () => a.map(s => ({ ...s }))).flat();
const MOTIFS = {
  croisiere: () => [S('Croisière', 180, .68, .68, 88)],
  tempo: () => [S('Tempo', 180, .83, .83, 90)],
  escalier: () => [S('Escalier 1/3', 60, .75, .75, 88), S('Escalier 2/3', 60, .85, .85, 90), S('Escalier 3/3', 60, .95, .95, 92)],
  seuil: () => [S('Seuil', 120, .96, .96, 90)],
  sprints: () => rep(3, [S('Sprint', 20, 1.3, 1.3, 105), S('Récup', 40, .55, .55, 85)]),
  vagues: () => rep(4, [S('Vague haute', 30, 1.0, 1.0, 100), S('Vague basse', 30, .65, .65, 85)]),
};
const HARD = ['escalier', 'seuil', 'sprints', 'vagues'];
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function fill(sec, k, rnd, prefix = '') {
  const out = []; let left = sec, last = '';
  while (left > 0) {
    const names = Object.keys(MOTIFS).filter(n => n !== last);
    const n = names[Math.floor(rnd() * names.length)]; last = n;
    let m = MOTIFS[n]().map(s => ({ ...s, p0: s.p0 > .6 ? s.p0 * k : s.p0, p1: s.p1 > .6 ? s.p1 * k : s.p1, name: prefix + s.name }));
    const d = m.reduce((a, s) => a + s.dur, 0);
    if (d > left) { if (left >= 45) out.push(S(prefix + 'Croisière', left, .68, .68, 88)); else if (out.length) out[out.length - 1].dur += left; else out.push(S(prefix + 'Croisière', left, .68, .68, 88)); break; }
    out.push(...m); left -= d;
    if (HARD.includes(n) && left >= 60) { out.push(S(prefix + 'Souffle', 60, .55, .55, 85)); left -= 60; }
  }
  return out;
}
const C = (name, dur, p, cad = 88) => S(name, dur, p, p, cad);
// empile des séries tant qu'elles tiennent ; le reste devient de la croisière au début
function pack(M, set, rest) {
  const out = [], d = set().reduce((a, x) => a + x.dur, 0); let used = 0, n = 0;
  while (used + d + (n ? rest : 0) <= M) { if (n && rest) { out.push(C('Récup', rest, .55, 85)); used += rest; } out.push(...set()); used += d; n++; }
  if (!n) return [C('Croisière', M, .68)];
  const left = M - used;
  if (left >= 60) out.unshift(C('Mise en route', left, .65)); else if (left > 0) out.push(C('Souffle', left, .55, 85));
  return out;
}
const PROGS = [
  { id: 'mix', name: 'Mix surprise', desc: 'Mini-jeux tirés au sort', build: (M, rnd) => fill(M, 1, rnd) },
  { id: 'endu', name: 'Endurance', desc: 'Zone 2 régulière, presque rien ne bouge', build: M => { const o = []; for (let t = 0, i = 0; t < M; t += 300, i++) o.push(C(i % 2 ? 'Croisière +' : 'Croisière', Math.min(300, M - t), i % 2 ? .72 : .67)); return o; }, bonus: () => [C('Bonus croisière', 300, .68)] },
  { id: 'tempo', name: 'Tempo', desc: 'Longs blocs à 80–85 %', build: M => pack(M, () => [C('Tempo', M >= 1500 ? 600 : 360, .83, 90)], 120), bonus: () => [C('Bonus tempo', 300, .83, 90)] },
  { id: 'ss', name: 'Sweet spot', desc: 'Blocs de 5 à 12 min vers 90 %', build: M => { const L = M >= 1500 ? 720 : M >= 900 ? 480 : 300; return pack(M, () => [C('Sweet spot', L, .9, 90)], Math.round(L / 3)); }, bonus: () => [C('Bonus sweet spot', 240, .9, 90), C('Récup', 60, .55, 85)] },
  { id: 'seuil', name: 'Seuil', desc: 'Blocs à 95–100 % de ta FTP', build: M => { const L = M >= 1500 ? 480 : M >= 900 ? 360 : 240; return pack(M, () => [C('Seuil', L, .97, 90)], Math.round(L / 2)); }, bonus: () => [C('Bonus seuil', 240, .97, 90), C('Récup', 60, .55, 85)] },
  { id: 'ou', name: 'Over-under', desc: '2 min sous le seuil, 1 min au-dessus', build: M => pack(M, () => rep(3, [C('Under', 120, .92, 90), C('Over', 60, 1.05, 95)]), 180) },
  { id: 'pyr', name: 'Pyramide', desc: '1-2-3-2-1 min à 105 %', build: M => { const st = M >= 1800 ? [1, 2, 3, 4, 3, 2, 1] : M >= 1080 ? [1, 2, 3, 2, 1] : [1, 2, 1]; return pack(M, () => st.flatMap(m => [C(`Pyramide ${m} min`, m * 60, 1.05, 95), C('Récup', m * 30, .55, 85)]), 0); } },
  { id: 'v3030', name: '30/30', desc: 'VO2 : 30 s fort, 30 s facile', build: M => pack(M, () => rep(8, [C('Fort', 30, 1.2, 100), C('Facile', 30, .5, 85)]), 240) },
  { id: 'v4020', name: '40/20', desc: 'VO2 : 40 s fort, 20 s facile', build: M => pack(M, () => rep(6, [C('Fort', 40, 1.15, 100), C('Facile', 20, .5, 85)]), 240) },
  { id: 'vo2', name: 'VO2 3 min', desc: 'Blocs de 3 min à 110 %', build: M => pack(M, () => [C('VO2', 180, 1.1, 95)], 180) },
  { id: 'sprint', name: 'Sprints', desc: '15 s à fond, longue récup', build: M => pack(M, () => [C('Sprint', 15, 1.5, 110), C('Roue libre', 105, .55, 85)], 0) },
  { id: 'envag', en: true, name: 'Anglais : vagues douces', desc: '4 min d’endurance, 2 min de récup pour parler', build: M => pack(M, () => [C('Endurance', 240, .7, 88)], 120) },
  { id: 'entempo', en: true, name: 'Anglais : tempo + parole', desc: 'Blocs tempo, récups de 2 min 30 pour parler', build: M => pack(M, () => [C('Tempo', 300, .82, 90)], 150) },
  { id: 'tabata', name: 'Tabata', desc: '8 × (20 s à fond / 10 s)', build: M => pack(M, () => rep(8, [C('Tabata', 20, 1.45, 105), C('Souffle', 10, .4, 80)]), 300) },
];
const scaleK = (segs, k) => segs.map(x => ({ ...x, p0: x.p0 > .6 ? x.p0 * k : x.p0, p1: x.p1 > .6 ? x.p1 * k : x.p1 }));
function buildSession(min, inten, seed, prog = 'mix') {
  const wu = Math.min(60 + 8 * min, 540), cd = Math.min(60 + 4 * min, 300);
  const P = progOf(prog) || PROGS[0];
  if (P.zwo) return scaleK(P.segs.map(a => S(...a)), K[inten]); // séance importée : durée fixe
  return [S('Échauffement', wu, .5, .7, 85, 'wu'), ...scaleK(P.build(min * 60 - wu - cd, rng(seed)), K[inten]), S('Retour au calme', cd, .65, .45, 85, 'cd')];
}
function recompute() { let t = 0; for (const s of ride.segs) { s.t0 = t; t += s.dur; } ride.total = t; }
function targetAt(t) {
  const segs = ride.segs; let s = segs[segs.length - 1], i = segs.length - 1;
  for (let j = 0; j < segs.length; j++) if (t < segs[j].t0 + segs[j].dur) { s = segs[j]; i = j; break; }
  const f = lerp(s.p0, s.p1, clamp((t - s.t0) / s.dur, 0, 1)) * (ride.adj || 1);
  const tw = TOLW[ride.tolw] || 1;
  if (ride.ctrl === 'pow') return { s, i, f, v: f, tol: (f >= 1 ? .12 : .08) * tw };
  if (ride.ctrl === 'hr') return { s, i, f, v: Math.round((ride.hrmax || 185) * clamp(.5 + .38 * f, .55, .95)), tol: 6 * tw };
  return { s, i, f, v: s.cad, tol: (s.cad >= 100 ? 9 : 7) * tw };
}
/* ERG au calme : en Neutre, Balade (et pendant le calme du Mixte), le Kickr tient les watts tout seul. */
const calmErg = r => !!r && r.ctrl === 'pow' && !r.test && r.mode !== 'jeu' && prefs.ergCalm !== false;
const ergOn = r => !r.ergRel && (r.ctrl === 'cad' || r.test || calmErg(r));
const zoneCol = f => f < .6 ? '#5ec8e5' : f < .76 ? '#8ea2ff' : f < .9 ? '#ffc94d' : f < 1.05 ? '#ff8a4c' : '#ff5f8a';

/* ---------- Séance en cours ---------- */
let ride = null, screen = 'home';
function newRide(snap, opt = {}) {
  if (opt.test) {
    ride = { mode: 'neutre', ctrl: 'pow', test: true, ftp: prefs.ftp, inten: 'normale', dur: 0, prog: 'test', adj: 1, game: 'piou', speed: 'calme', G: 4, tolw: 'large', hrmax: prefs.hrmax,
      segs: [S('Échauffement', 300, .45, .6, 85, 'wu'), ...Array.from({ length: 30 }, (_, i) => C('Palier ' + (i + 1), 60, .5 + .06 * i, 90))],
      t: 0, score: 0, combo: 0, best: 0, paused: false, pauseWhy: '', cd: 3, lastGate: 0, lastStar: 0, collected: new Set(), st: { inz: 0, g: 0, gok: 0 }, samples: [], gv: [], gsc: [],
      gear: prefs.gear, ergRel: false, started: Date.now(), done: false, val: null, seed: 0 };
  } else if (snap) {
    ride = { ...snap, ps: null, gs: null, es: null, collected: new Set(snap.collected || []), paused: true, pauseWhy: 'reload', cd: 0, val: null, done: false };
  } else {
    const gh = prefs.ghost && prefs.mode === 'jeu' && !opt.prog ? store.get(ghostKey(prefs), null) : null;
    const PG = opt.prog || prefs.prog, DU = opt.dur || prefs.dur; // une séance de plan peut imposer programme et durée
    const seed = gh ? gh.seed : Math.floor(Math.random() * 1e9);
    ride = { mode: prefs.mode, ctrl: prefs.mode === 'neutre' && prefs.ctrl === 'cad' ? 'cad' : prefs.ctrl, ftp: prefs.ftp, inten: prefs.inten, dur: DU, prog: PG, adj: 1, game: prefs.game, speed: prefs.speed, G: SPEED[prefs.speed][1], rope: 0, poem: prefs.mode !== 'jeu' && prefs.study === 'poem', geo: prefs.mode !== 'jeu' && prefs.study === 'geo' ? prefs.deck : null, en: prefs.mode !== 'jeu' && (prefs.study === 'en' || (prefs.study === 'none' && !!(progOf(PG) || {}).en)), gs: null, dist: 0, surp: prefs.surp, seen: [], seuilS: 0, parf: 0, tolw: prefs.tolw, hrmax: prefs.hrmax, seed, ghost: gh, gv: [], gsc: [], chase: .7,
      segs: buildSession(DU, prefs.inten, seed, PG), t: 0, score: 0, combo: 0, best: 0, paused: false, pauseWhy: '', cd: 3,
      lastGate: 0, lastStar: 0, collected: new Set(), st: { inz: 0, g: 0, gok: 0 }, samples: [], gear: prefs.gear, ergRel: false, started: Date.now(), done: false, val: null };
  }
  if (!snap && !opt.test && String(ride.prog).startsWith('z:')) ride.dur = Math.round(ride.segs.reduce((a, x) => a + x.dur, 0) / 60);
  if (!snap && !opt.test && ride.mode === 'mixte') { ride.base = 'mixte'; ride.calm = prefs.mixCalm || 'balade'; recompute(); ride.mix = mixPlan(ride); ride.mode = ride.mix[0][2] ? 'jeu' : ride.calm; if (ride.mode === 'jeu') { ride.wasPoem = ride.poem; ride.wasGeo = ride.geo; ride.poem = false; ride.geo = null; } ride.mixI = 0; }
  if (!snap && !opt.test) { prefs.lastCfg = cfgOf(prefs); savePrefs(); }
  if (ride.geo && !deckOf(ride.geo).user) loadGeo().catch(() => { ride && (ride.geoErr = true); });
  recompute(); show('ride');
  if (!snap && !opt.test) { refreshGM(); const c = GM.cal, nb = c.opened.length + 1; if (nb <= c.N && c.openDay(nb) <= new Date().getDate()) setTimeout(() => toast(`Défi du calendrier (case ${nb}) : ${defiOf(nb, c.m)[0]}`), 3600); }
  $('#ride').classList.toggle('test', !!ride.test); $('#ride').classList.toggle('nuit', prefs.amb === 'nuit');
  $('#simbox').classList.toggle('hide', !sim.on);
  applyRideView(); paintGear(); lock(); paintPause(); applyResistance(true);
}
const MODE_ORDER = ['jeu', 'neutre', 'balade'];
/* Arrêter ou reprendre l'apprentissage en pleine séance (bouton ✕ du panneau, menu pause, touche L). */
const studyWanted = () => prefs.study && prefs.study !== 'none';
function setStudy(on) {
  const r = ride; if (!r || r.test) return;
  if (!on) { r.studyOff = true; r.wasPoem = r.poem || r.wasPoem; r.wasGeo = r.geo || r.wasGeo; r.wasEn = r.en || r.wasEn; r.poem = false; r.geo = null; r.en = false; paintPoem(null); paintGeo(null); paintEn(null); toast('Apprentissage arrêté · le reprendre : menu pause ou touche L'); }
  else { r.studyOff = false; if (r.mode !== 'jeu') { r.poem = r.wasPoem ?? prefs.study === 'poem'; r.geo = r.wasGeo ?? (prefs.study === 'geo' ? prefs.deck : null); r.en = r.wasEn ?? prefs.study === 'en'; if (r.geo && !deckOf(r.geo).user) loadGeo().catch(() => {}); } toast('Apprentissage repris'); }
  paintPause(); saveSnap();
}
/* Ce que chaque mode montre pendant la séance (le Mixte alterne entre « jeu » et une vue calme). */
const liveCell = (v, u) => `<span>${v}<small>${u}</small></span>`;
const VIEWS = {
  jeu: { el: ['#game', '#prof'], draw: () => drawGame(), live: r => liveCell(Math.round(r.pw || 0), 'W') + liveCell(Math.round(r.cad || 0), 'rpm') },
  neutre: { el: ['#game', '#dash'], draw: () => drawGame(), live: () => '' },
  balade: { el: ['#world', '#prof', '#bgauge'], draw: (dt, r) => worldFrame(dt, r), start: () => worldStart().catch(e => { console.error(e); toast('La 3D ne peut pas démarrer ici : passe en mode Neutre'); }), stop: () => worldStop(),
    live: r => liveCell(Math.round(r.pw || 0), 'W') + liveCell((((W3 && W3.v) || 0) * 3.6).toFixed(1), 'km/h') + liveCell(((r.dist || 0) / 1000).toFixed(2), 'km') + liveCell(W3 && W3.on ? Math.round(gradeAt((r.dist || 0) + 10)) : 0, '%') },
};
function applyRideView() {
  const m = ride.mode, V = VIEWS[m] || VIEWS.neutre;
  for (const id of ['#game', '#dash', '#prof', '#world', '#bgauge']) $(id).classList.toggle('hide', !V.el.includes(id));
  $('#hMode').classList.toggle('hide', !!ride.test); $('#hModeT').textContent = (ride.base === 'mixte' ? 'Mixte · ' : '') + MODE_N[m];
  document.querySelectorAll('#pMode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === (ride.base === 'mixte' ? 'mixte' : m))));
  for (const [k, W] of Object.entries(VIEWS)) if (k !== m && W.stop) W.stop();
  paintGear();
  if (V.start) V.start();
}
/* Changer de mode en pleine séance : le programme, le chrono et les stats continuent. */
function setRideMode(m, how = 'pause') {
  const r = ride; if (!r || r.done || r.test) return;
  if (m === 'mixte') { if (!r.mix) { r.calm = r.calm || prefs.mixCalm || 'balade'; r.mix = mixPlan(r); } r.base = 'mixte'; r.mixI = -1; r.hold = false; mixStep(r); applyRideView(); return; }
  if (how === 'pause' && r.base === 'mixte') { r.base = null; r.hold = false; }
  if (how === 'chip' && r.base === 'mixte') r.hold = true; // on garde ce choix jusqu'à la prochaine phase
  if (m === r.mode || !MODE_ORDER.includes(m)) { applyRideView(); return; }
  if (m === 'jeu') { r.wasPoem = r.poem; r.wasGeo = r.geo; r.wasEn = r.en; r.poem = false; r.geo = null; r.en = false; paintPoem(null); paintGeo(null); paintEn(null); if (r.ctrl === 'cad') { r.ctrl = 'pow'; paintGear(); } }
  else if (r.mode === 'jeu') {
    if (!r.studyOff) {
    r.poem = r.wasPoem ?? prefs.study === 'poem'; r.geo = r.wasGeo ?? (prefs.study === 'geo' ? prefs.deck : null); r.en = r.wasEn ?? prefs.study === 'en';
    if (r.geo && !deckOf(r.geo).user) loadGeo().catch(() => { ride && (ride.geoErr = true); });
    }
  }
  if (r.mode === 'jeu' || m === 'jeu') r.modified = true; // pas de record ni de fantôme sur une partie interrompue
  r.mode = m; r.modes = [...new Set([...(r.modes || []), m])];
  applyRideView(); applyResistance(true); saveSnap(); if (how !== 'auto') toast('Mode ' + MODE_N[m]);
}
/* Mode Mixte : jeu pendant les efforts, calme pendant les récups et les longs blocs réguliers,
   en visant 40 à 60 % de jeu, avec des phases d'au moins 2 minutes. */
function mixPlan(r) {
  const T = Math.ceil(r.total), A = new Int8Array(T);
  for (const s of r.segs) for (let t = Math.floor(s.t0); t < Math.min(T, s.t0 + s.dur); t++) A[t] = s.kind === 'wu' || s.kind === 'cd' ? -1 : lerp(s.p0, s.p1, (t - s.t0) / s.dur) >= .84 ? 1 : 0;
  const runs = () => { const o = []; for (let t = 0; t < T;) { let u = t; while (u < T && A[u] === A[t]) u++; o.push([t, u, A[t]]); t = u; } return o; };
  const set = (a, b, v) => { for (let t = a; t < b; t++) if (A[t] !== -1) A[t] = v; };
  let R = runs(); for (let i = 1; i < R.length - 1; i++) if (R[i][2] === 0 && R[i][1] - R[i][0] < 150 && R[i - 1][2] === 1 && R[i + 1][2] === 1) set(R[i][0], R[i][1], 1); // les récups courtes restent dans le jeu
  R = runs(); for (const [a, b, v] of R) if (v === 1 && b - a < 60) set(a, b, 0);
  const share = () => { let g = 0, n = 0; for (const v of A) if (v >= 0) { n++; g += v; } return n ? g / n : .5; };
  const nMain = A.filter(v => v >= 0).length;
  for (let k = 0; k < 20 && share() > .6; k++) { // trop de jeu : on termine les longs blocs réguliers au calme
    // d'abord les longs blocs réguliers ; une série d'intervalles n'est raccourcie que si le jeu dépasse nettement les deux tiers
    const steady = x => r.segs.some(sg => sg.dur >= 240 && sg.t0 < x[1] && sg.t0 + sg.dur > x[0] && Math.max(sg.p0, sg.p1) >= .84);
    const C2 = runs().filter(x => x[2] === 1 && x[1] - x[0] >= 300).map(x => [...x, steady(x)]).sort((x, y) => (y[3] - x[3]) || (y[1] - y[0]) - (x[1] - x[0]));
    const L = C2[0]; if (!L || (!L[3] && share() < .68)) break;
    const cut = Math.max(120, Math.min((L[1] - L[0]) / (L[3] ? 2 : 3), (share() - .5) * nMain)); set(Math.round(L[1] - cut), L[1], 0);
  }
  for (let k = 0; k < 20 && share() < .4; k++) {
    const L = runs().filter(x => x[2] === 0).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0]; if (!L || L[1] - L[0] < 420) break;
    const n = Math.max(3, Math.round((L[1] - L[0]) / 270) | 1), w = (L[1] - L[0]) / n; for (let i = 1; i < n; i += 2) set(Math.round(L[0] + i * w), Math.round(L[0] + (i + 1) * w), 1);
  }
  const out = []; for (const [a, b, v] of runs()) { const g = v === 1 ? 1 : 0; const l = out[out.length - 1]; if (l && (l[2] === g || b - a < 120)) l[1] = b; else out.push([a, b, g]); }
  return out;
}
function mixStep(r) {
  if (r.base !== 'mixte' || !r.mix) return;
  const i = r.mix.findIndex(p => r.t < p[1]), p = r.mix[i]; if (!p) return;
  if (i !== r.mixI) {
    r.mixI = i; r.hold = false; const want = p[2] ? 'jeu' : r.calm;
    if (want !== r.mode) { setRideMode(want, 'auto'); toast(p[2] ? `Effort : place au jeu (${GNAME[gameAt(r)] || 'jeu'}) !` : r.calm === 'balade' ? 'Récup : balade tranquille' : 'Récup : place au calme'); }
  }
  const nx = r.mix[i + 1]; if (nx && !r.hold && nx[0] - r.t < 10 && r.mixWarn !== i) { r.mixWarn = i; toast(nx[2] ? 'Dans 10 s : place au jeu' : 'Dans 10 s : récup au calme'); }
}
function pause(why) {
  if (!ride || ride.done) return;
  ride.paused = true; ride.pauseWhy = why; ride.cd = 0; ride.moveFor = 0;
  paintPause(); applyResistance(true); saveSnap(); beep(330, .15); try { $('#pGo').focus(); } catch {}
}
function resume() {
  if (!ride) return;
  if (!sim.on && ble.status !== 'ok') { toast('Le Kickr n’est pas connecté'); return; }
  ride.paused = false; ride.pauseWhy = ''; ride.cd = 3; ride.still = 0; ride.val = null; try { document.activeElement.blur(); } catch {}
  paintPause(); applyResistance(true); lock();
}
function addFive() {
  if (!ride) return;
  if (ride.test) return toast('Pas pendant le test FTP');
  ride.modified = true;
  const ci = ride.segs.findIndex(s => s.kind === 'cd'); const cd = ride.segs[ci];
  if (!cd) { ride.segs.push(...fill(300, K[ride.inten], Math.random, 'Bonus · ')); recompute(); saveSnap(); toast('+5 min'); return; }
  const P = progOf(ride.prog);
  const bonus = P && P.bonus ? scaleK(P.bonus(), K[ride.inten]) : fill(300, K[ride.inten], Math.random, 'Bonus · ');
  if (ride.t < cd.t0) ride.segs.splice(ci, 0, ...bonus);
  else {
    const done = ride.t - cd.t0, part = { ...cd, dur: done, p1: lerp(cd.p0, cd.p1, done / cd.dur), kind: 'cdpart' };
    ride.segs.splice(ci, 1, ...(done > 1 ? [part] : []), ...bonus, { ...cd });
  }
  recompute(); toast('+5 min ajoutées · fin dans ' + mmss(ride.total - ride.t)); beep(990, .12); saveSnap(); paintPause();
}
function cutTime(sec) {
  if (!ride) return;
  if (ride.test) return toast('Pas pendant le test FTP');
  ride.modified = true;
  let need = sec; const t = ride.t, ci = ride.segs.findIndex(x => x.kind === 'cd');
  for (let i = ci - 1; i >= 0 && need > 0; i--) {
    const x = ride.segs[i]; if (x.kind === 'wu' || x.t0 + x.dur <= t + 10) break;
    const keep = t > x.t0 ? t - x.t0 + 10 : 0, take = Math.min(x.dur - keep, need);
    if (!keep && x.dur - take < 20) { need -= x.dur; ride.segs.splice(i, 1); } else { x.dur -= take; need -= take; }
  }
  recompute();
  if (need > 0) { const cd = ride.segs.find(x => x.kind === 'cd'), keep = Math.max(30, t - cd.t0 + 30), take = Math.max(0, Math.min(cd.dur - keep, need)); cd.dur -= take; need -= take; recompute(); }
  const done = sec - Math.max(0, need);
  toast(done > 0 ? `−${mmss(done)} · fin dans ${mmss(ride.total - ride.t)}` : 'Impossible de raccourcir davantage');
  beep(520, .12); saveSnap(); paintPause();
}
let last = null;
function finish(early) {
  const r = ride; r.done = true; applyResistance(true); store.del('snap'); unlock();
  const sm = r.samples, n = sm.length || 1, sum = sm.reduce((a, x) => a + x[0], 0);
  const avgP = sum / n, cs = sm.filter(x => x[1] > 0), avgC = cs.reduce((a, x) => a + x[1], 0) / (cs.length || 1);
  const hs = sm.filter(x => x[2] > 0), avgH = hs.reduce((a, x) => a + x[2], 0) / (hs.length || 1);
  const kj = sum / 1000, zone = r.st.inz / Math.max(1, r.t) * 100;
  const hist = store.get('hist', []);
  const prevBest = hist.filter(h => h.prog === r.prog && h.mode === 'jeu' && h.dur === r.dur).reduce((m, h) => Math.max(m, h.sc || 0), 0);
  const prevI = r.histD ? hist.findIndex(h => h.d === r.histD) : -1; if (prevI >= 0) hist.splice(prevI, 1); // séance prolongée : une seule entrée
  const before = gami(hist), km = sumBy(sm, x => speedFor(x[0], 0)) / 1000;
  const q = { seuil: Math.round(r.seuilS || 0), parf: r.parf || 0, ghost: !early && !!r.ghost && r.score > r.ghost.score, boss: !!r.bossWin, dplus: Math.round(r.alt || 0), games: r.seen || [], combo: r.best || 0 };
  if (r.t >= 60) { r.histD = r.histD || Date.now(); hist.unshift({ d: r.histD, ext: r.ext || 0, min: Math.round(r.t / 60), dur: r.dur, p: Math.round(avgP), z: Math.round(zone), mode: r.base || r.mode, sc: r.score, prog: r.prog, game: r.game, kj: Math.round(kj), hr: Math.round(avgH) || 0, test: !!r.test, km: Math.round(km * 10) / 10, q }); store.set('hist', hist.slice(0, 800)); }
  const gains = r.t >= 60 ? gainText(before, gami(hist)) : []; const pl = r.test ? '' : planAdvance(r, early); if (pl) gains.push(pl);
  let title = early ? 'Séance arrêtée' : 'Bravo !', extra = '';
  $('#eFtp').classList.add('hide');
  if (r.test) {
    let best = 0, acc = 0; for (let i = 0; i < sm.length; i++) { acc += sm[i][0]; if (i >= 60) acc -= sm[i - 60][0]; if (i >= 59 && i >= 300) best = Math.max(best, acc / 60); }
    r.ftpNew = Math.round(best * .75 / 5) * 5; title = 'Test terminé';
    if (best > 0) { extra = `Meilleure minute : ${Math.round(best)} W. FTP estimée : <b>${r.ftpNew} W</b> (avant : ${r.ftp} W).`; $('#eFtp').textContent = `Enregistrer ${r.ftpNew} W comme FTP`; $('#eFtp').classList.remove('hide'); }
    else extra = 'Pas assez de données après l’échauffement pour estimer ta FTP.';
  } else if (r.mode === 'jeu' && !early && prevBest > 0 && r.score > prevBest) title = 'Nouveau record !';
  if (!early && !r.test && !r.modified && r.mode === 'jeu' && r.score > 0) {
    const k = ghostKey(r), g = store.get(k, null);
    if (!g || r.score > g.score) { store.set(k, { d: Date.now(), seed: r.seed, score: r.score, v: r.gv, s: r.gsc }); extra += g ? ' Fantôme battu : c’est ta course qui devient le nouveau fantôme.' : ' Ta course devient le fantôme de ce réglage.'; }
    else extra += ` Le fantôme garde son record (${g.score} ★).`;
  }
  $('#eTitle').textContent = title;
  const played = r.mode === 'jeu' || r.base === 'mixte';
  $('#eTxt').textContent = played ? `${r.st.gok} réussites sur ${r.st.g} · meilleure série ×${r.best}` : r.test ? '' : 'Séance terminée, bien joué.';
  $('#eExtra').innerHTML = (gains.length ? `<div class="gains">${gains.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : '') + extra.trim();
  const cells = [[mmss(r.t), 'durée'], [Math.round(avgP) + ' W', 'puissance moy.'], [Math.round(kj) + ' kJ', 'travail'], [Math.round(avgC) + ' rpm', 'cadence moy.']];
  if (avgH > 0) cells.push([Math.round(avgH) + ' bpm', 'cardio moy.']);
  if (!r.test) cells.push([Math.round(zone) + ' %', 'temps dans la cible']);
  if (played) cells.push([r.score, 'étoiles']);
  cells.push([km.toFixed(1) + ' km', 'distance virtuelle']);
  $('#eStats').innerHTML = cells.map(c => `<div>${c[0]}<small>${c[1]}</small></div>`).join('');
  $('#eMore').classList.toggle('hide', !!r.test); $('#eMoreMsg').textContent = '';
  last = r; ride = null; worldStop(); paintPoem(null); paintGeo(null); paintEn(null); show('end');
  if (r.t >= 60) setTimeout(() => doSync(false), 500);
}
function saveSnap() {
  if (!ride || ride.done) return;
  const { collected, ...r } = ride;
  store.set('snap', { ...r, collected: [...collected].slice(-400), savedAt: Date.now() });
}
