/* ---------- Interface ---------- */
function show(s) { screen = s; for (const id of ['home', 'ride', 'end']) $('#' + id).classList.toggle('hide', id !== s); if (s === 'home') paintHome(); }
function say(t, err) { const m = $('#msg'); m.textContent = t; m.classList.toggle('err', !!err); if (screen === 'ride') toast(t); }
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => e.style.opacity = 0, 2600); }
function paintStatus() {
  const map = { ok: ['ok', 'Connecté'], connecting: ['wait', 'Connexion…'], lost: ['bad', 'Perdu, reconnexion…'], idle: ['', 'Non connecté'] };
  const [cls, txt] = sim.on ? ['wait', 'Démo'] : map[ble.status];
  for (const [d, s] of [['#hdot', '#hstat'], ['#rdot', '#rstat']]) { $(d).className = 'dot ' + cls; $(s).textContent = txt; }
  $('#btnStart').textContent = sim.on || ble.status === 'ok' ? 'C’est parti' : 'Connecter le Kickr pour démarrer'; paintSummaries(); if (typeof paintTonight === 'function' && typeof tIdx !== 'undefined') paintTonight();
  $('#btnConn').textContent = ble.status === 'ok' ? 'Connecté ✓' : 'Connecter le Kickr';
}
function paintSeg() {
  document.querySelectorAll('.seg').forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(prefs[g.dataset.k]) === b.dataset.v)));
  document.querySelectorAll('.gameRow').forEach(e => e.classList.toggle('hide', !hasGame(prefs.mode))); document.querySelectorAll('.mixRow').forEach(e => e.classList.toggle('hide', prefs.mode !== 'mixte'));
  document.querySelectorAll('.poemRow').forEach(e => e.classList.toggle('hide', prefs.study !== 'poem'));
  document.querySelectorAll('.enRow').forEach(e => e.classList.toggle('hide', prefs.study !== 'en')); if (prefs.study === 'en') paintEnSum();
  document.querySelectorAll('.geoRow').forEach(e => e.classList.toggle('hide', prefs.study !== 'geo'));
  $('#studyHelp').textContent = !hasStudy(prefs.mode) ? 'S’active quand le mode est Neutre ou Balade 3D (les jeux demandent toute ton attention).' : { none: 'Rien d’autre que la route.', poem: 'Le poème défile tout seul, sans clic ni voix.', geo: 'Cartes mémoire mains libres, avec carte du monde ou de France.', en: 'Phrases à dire à voix haute, au rythme de l’effort, avec un point de grammaire par séance.' }[prefs.study];
  paintSummaries();
  $('#modeHelp').textContent = { jeu: 'Six mini-jeux pilotés par ton effort, avec surprises et fantôme.', neutre: 'Les chiffres en grand, rien d’autre. Idéal pour apprendre un poème.', balade: 'Tu roules sur la côte bretonne, en montée pendant les efforts. Avec ou sans poème.', mixte: 'Le jeu pendant les efforts, le calme (balade ou neutre, poème ou géo possibles) pendant les récups et longs blocs réguliers. Environ moitié-moitié.' }[prefs.mode];
  $('#gameHelp').textContent = { piou: 'Passe dans les portes et ramasse les étoiles.', orbite: 'Garde la fusée dans le couloir lumineux : 1 étoile par seconde.', corde: 'Reste dans la cible pour tirer la corde. Trop faible, le corbeau gagne.', runner: 'Cours devant l’orage. Dans la cible, Piou saute les haies ; les ravins arrivent pendant les sprints.', col: 'Le Kickr durcit vraiment avec la pente. Une étoile par seconde dans la cible, bonus à chaque lacet.', rythme: 'Des notes tombent au tempo de la cadence cible : pédale juste pour faire « Parfait ». Marche même en mode watts.', rotation: 'Les six jeux tournent toutes les 3 minutes.' }[prefs.game];
  $('#ctrlHelp').textContent = { pow: 'Pousse plus fort pour monter. Le Kickr reste en mode libre avec des vitesses virtuelles (+/−).', cad: 'Le Kickr impose les watts (ERG), tu montes en pédalant plus vite. Relâché automatiquement si ta cadence s’effondre.', hr: 'L’oiseau suit ton cœur (montre Garmin). Résistance libre avec vitesses. Cibles calculées depuis ta FC max.' }[prefs.ctrl];
  const gh = store.get(ghostKey(prefs), null);
  $('#ghostInfo').textContent = gh ? `Record à battre pour ce réglage : ${gh.score} ★ (${new Date(gh.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}).` : 'Pas encore de fantôme pour ce programme, cette durée et ce jeu : ta prochaine séance complète le deviendra.';
}
function progSvg(id) {
  const segs = buildSession(30, 'normale', 7, id), T = segs.reduce((a, x) => a + x.dur, 0) || 1; let t = 0, d = '';
  for (const x of segs) { for (const [u, p] of [[0, x.p0], [x.dur, x.p1]]) d += `${((t + u) / T * 100).toFixed(1)},${(26 - Math.min(p, 1.5) / 1.5 * 24).toFixed(1)} `; t += x.dur; }
  return `<svg viewBox="0 0 100 26" preserveAspectRatio="none"><polyline points="${d}" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
}
/* Séances Zwift importées (.zwo) : elles rejoignent la liste des programmes, synchronisées par le Gist. */
const zget = () => store.get('zwo', { d: {} });
const zName = p => p < .6 ? 'Récup' : p < .76 ? 'Endurance' : p < .88 ? 'Tempo' : p < .95 ? 'Sweet spot' : p < 1.05 ? 'Seuil' : p < 1.2 ? 'VO2' : 'Sprint';
function parseZwo(txt, fname) {
  const doc = new DOMParser().parseFromString(txt, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('fichier illisible');
  const w = doc.querySelector('workout'); if (!w) throw new Error('pas de bloc <workout>');
  const num = (e, k, d) => { const v = parseFloat(e.getAttribute(k) ?? e.getAttribute(k.toLowerCase())); return isFinite(v) ? v : d; };
  const segs = [];
  for (const e of w.children) {
    const tag = e.tagName.toLowerCase(), dur = num(e, 'Duration', 0), cad = num(e, 'Cadence', 88);
    const lo = num(e, 'PowerLow', NaN), hi = num(e, 'PowerHigh', NaN), pw = num(e, 'Power', NaN);
    if (tag === 'warmup') segs.push(['Échauffement', dur, lo, hi, cad, 'wu']);
    else if (tag === 'cooldown') segs.push(['Retour au calme', dur, lo, hi, cad, 'cd']);
    else if (tag === 'ramp') segs.push([hi >= lo ? 'Rampe' : 'Descente', dur, lo, hi, cad, 'main']);
    else if (tag === 'steadystate' || tag === 'solidstate') { const p = isFinite(pw) ? pw : (lo + hi) / 2; segs.push([zName(p), dur, p, p, cad, 'main']); }
    else if (tag === 'intervalst') {
      const n = Math.max(1, Math.round(num(e, 'Repeat', 1))), on = num(e, 'OnDuration', 30), off = num(e, 'OffDuration', 30);
      const pOn = num(e, 'OnPower', num(e, 'PowerOnHigh', 1)), pOff = num(e, 'OffPower', num(e, 'PowerOffLow', .5)), cOn = num(e, 'Cadence', 95), cOff = num(e, 'CadenceResting', 85);
      for (let i = 0; i < n; i++) { segs.push([`${zName(pOn)} ${i + 1}/${n}`, on, pOn, pOn, cOn, 'main']); if (off > 0) segs.push(['Récup', off, pOff, pOff, cOff, 'main']); }
    }
    else if (tag === 'freeride') segs.push(['Roue libre', dur, .6, .6, 85, 'main']);
    else if (tag === 'maxeffort') segs.push(['À fond !', dur, 1.5, 1.5, 100, 'main']);
  }
  for (const x of segs) { if (!isFinite(x[2])) x[2] = isFinite(x[3]) ? x[3] : .6; if (!isFinite(x[3])) x[3] = x[2]; x[2] = clamp(x[2], .2, 2.5); x[3] = clamp(x[3], .2, 2.5); }
  const ok = segs.filter(x => x[1] >= 1); if (!ok.length) throw new Error('aucun bloc reconnu');
  const txt2 = q => ((doc.querySelector('workout_file > ' + q) || {}).textContent || '').trim();
  return { name: (txt2('name') || fname.replace(/\.(zwo|xml)$/i, '')).slice(0, 40), desc: txt2('description').slice(0, 120), segs: ok };
}
function syncZwo(paint = true) {
  for (let i = PROGS.length - 1; i >= 0; i--) if (PROGS[i].zwo) PROGS.splice(i, 1);
  const D = zget().d;
  for (const [id, z] of Object.entries(D)) if (!z.del) { const m = Math.round(z.segs.reduce((a, x) => a + x[1], 0) / 60); PROGS.push({ id: 'z:' + id, zwo: true, plan: z.plan || null, name: z.name, desc: `Zwift · ${m} min`, min: m, segs: z.segs }); }
  $('#progs').innerHTML = PROGS.filter(x => !x.plan || x.id === prefs.prog).map(x => `<button data-v="${esc(x.id)}"><b>${esc(x.name)}</b><span>${esc(x.desc)}</span>${progSvg(x.id)}</button>`).join('');
  $('#zwoList').innerHTML = Object.entries(D).filter(([, z]) => !z.del && !z.plan).map(([id, z]) => `<span>${esc(z.name)}<u data-zd="${id}">Supprimer</u></span>`).join('');
  if (String(prefs.prog).startsWith('z:') && !PROGS.some(x => x.id === prefs.prog)) { prefs.prog = 'mix'; savePrefs(); }
  if (paint) { paintSeg(); paintSummaries(); }
}
$('#zwoIn').addEventListener('change', async e => {
  const D = zget(), out = [];
  for (const f of e.target.files) { try { const z = parseZwo(await f.text(), f.name), id = Date.now().toString(36) + out.length; D.d[id] = { ...z, at: Date.now() }; out.push(z.name); prefs.prog = 'z:' + id; } catch (err) { out.push(`${f.name} : ${err.message}`); } }
  store.set('zwo', D); savePrefs(); syncZwo(); $('#zwoMsg').textContent = 'Importé : ' + out.join(' · '); e.target.value = '';
});
$('#zwoList').addEventListener('click', e => { const u = e.target.closest('[data-zd]'); if (!u) return; if (!u.dataset.sure) { u.dataset.sure = 1; u.textContent = 'Sûr ?'; return; } const D = zget(); D.d[u.dataset.zd] = { ...D.d[u.dataset.zd], del: true, at: Date.now() }; store.set('zwo', D); syncZwo(); });
syncZwo(false);
/* Plans d'entraînement : une suite de séances .zwo importée une fois, qu'on avance au fil des soirs. */
const plget = () => store.get('plans', { d: {}, cur: null });
async function unzip(buf) { // lecture minimale d'un .zip (stocké ou « deflate ») avec l'API du navigateur
  const v = new DataView(buf), out = []; let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('archive .zip illisible');
  let o = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const meth = v.getUint16(o + 10, true), csz = v.getUint32(o + 20, true), nl = v.getUint16(o + 28, true), xl = v.getUint16(o + 30, true), cl = v.getUint16(o + 32, true), lo = v.getUint32(o + 42, true);
    const name = dec.decode(new Uint8Array(buf, o + 46, nl)); o += 46 + nl + xl + cl;
    if (!/\.(zwo|xml)$/i.test(name) || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
    const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = new Uint8Array(buf, ds, csz);
    const data = meth === 0 ? raw : new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    out.push({ name: name.split('/').pop(), text: dec.decode(data) });
  }
  return out;
}
$('#planIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = ''; let list = [], errs = [];
  for (const f of files) { try { if (/\.zip$/i.test(f.name)) list.push(...await unzip(await f.arrayBuffer())); else list.push({ name: f.name, text: await f.text() }); } catch (err) { errs.push(`${f.name} : ${err.message}`); } }
  list.sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }));
  const D = zget(), P = plget(), pid = 'p' + Date.now().toString(36), ids = [];
  for (const [i, f] of list.entries()) { try { const z = parseZwo(f.text, f.name), id = pid + '-' + i; D.d[id] = { ...z, plan: pid, at: Date.now() }; ids.push(id); } catch (err) { errs.push(`${f.name} : ${err.message}`); } }
  if (!ids.length) { $('#zwoMsg').textContent = 'Aucune séance lue. ' + errs.join(' · '); return; }
  const zipName = (files.find(f => /\.zip$/i.test(f.name)) || {}).name;
  P.d[pid] = { name: (zipName ? zipName.replace(/\.zip$/i, '') : `Plan de ${ids.length} séances`).slice(0, 40), items: ids, next: 0, done: [], at: Date.now() }; P.cur = pid;
  store.set('zwo', D); store.set('plans', P); syncZwo(); paintPlan();
  $('#zwoMsg').textContent = `Plan importé : ${ids.length} séances, dans l’ordre des noms de fichiers.` + (errs.length ? ' Ignorés : ' + errs.join(' · ') : '');
});
/* une séance d'un plan (intégré ou importé) : programme, nom, durée */
function planSess(p, i) {
  if (p.builtin) {
    const pl = BUILTIN_PLANS.find(x => x.id === p.builtin), s = pl && pl.s[i]; if (!s) return null;
    const base = s.long ? LONG_MIN : SHORT_MIN, [lo, hi] = MIN_RANGE[s.long];
    return { prog: `b:${p.builtin}:${i}`, name: s.n, desc: s.d, mins: clamp(p.dm || base, lo, hi), lo, hi, week: Math.floor(i / 2) + 1, kind: s.long ? 'longue' : 'courte' };
  }
  const id = p.items[i], z = zget().d[id]; if (!z) return null;
  return { prog: 'z:' + id, name: z.name, mins: Math.round(z.segs.reduce((a, x) => a + x[1], 0) / 60), fixed: true };
}
const planLen = p => p.builtin ? (BUILTIN_PLANS.find(x => x.id === p.builtin) || { s: [] }).s.length : p.items.length;
function paintPlan() {
  const P = plget(), p = P.d[P.cur], box = $('#planBox'); if (!box) return;
  paintPlansList();
  if (!p || p.del) { box.innerHTML = ''; return; }
  const N = planLen(p), s = planSess(p, p.next), others = Object.entries(P.d).filter(([k, x]) => !x.del && k !== P.cur);
  box.innerHTML = `<div class="plan"><div class="pt"><span>Plan · ${esc(p.name)}${s && s.week ? ` · semaine ${s.week}` : ''}</span><span>${Math.min(p.next, N)}/${N} faites</span></div>
    <b>${s ? `Séance ${p.next + 1}/${N} : ${esc(s.name)} · ${s.mins} min` : 'Plan terminé, bravo !'}</b>${s && s.desc ? `<span class="n">${esc(s.desc)}${s.kind ? ` · séance ${s.kind}` : ''}</span>` : ''}<div class="bar2"><i style="width:${Math.min(p.next, N) / N * 100}%"></i></div>
    <div class="acts">${s ? `<button class="primary" data-pl="go">Lancer cette séance</button>${s.fixed ? '' : `<button class="ghost mn" data-pl="less" ${s.mins <= s.lo ? 'disabled' : ''}>−5 min</button><button class="ghost mn" data-pl="more" ${s.mins >= s.hi ? 'disabled' : ''}>+5 min</button>`}<button class="ghost" data-pl="skip">Passer</button>` : `<button class="ghost" data-pl="restart">Recommencer</button>`}${p.next > 0 ? `<button class="ghost" data-pl="back">◀ Précédente</button>` : ''}${others.length ? `<button class="ghost" data-pl="switch">Autre plan (${others.length})</button>` : ''}<button class="ghost" data-pl="${p.builtin ? 'quit' : 'del'}">${p.builtin ? 'Mettre en pause' : 'Supprimer'}</button></div></div>`;
}
function paintPlansList() {
  if (typeof tIdx !== 'undefined' && $('#tProp')) setTimeout(paintTonight);
  const el = $('#plansList'); if (!el) return; const P = plget();
  el.innerHTML = BUILTIN_PLANS.map(pl => { const p = P.d['b-' + pl.id], on = P.cur === 'b-' + pl.id; return `<button data-bp="${pl.id}" class="${on ? 'on' : ''}"><b>${esc(pl.name)}</b><span>${esc(pl.desc)}</span>${p ? `<em>${on ? 'En cours' : 'Reprendre'} · ${p.next}/12 faites</em>` : '<em>Commencer</em>'}</button>`; }).join('');
  const c = P.d[P.cur]; const sv = $('#svPlans'); if (sv) sv.textContent = c && !c.del ? `${c.name} · ${c.next}/${planLen(c)}` : 'aucun en cours';
}
$('#plansList').addEventListener('click', e => {
  const b = e.target.closest('[data-bp]'); if (!b) return; const P = plget(), pl = BUILTIN_PLANS.find(x => x.id === b.dataset.bp), k = 'b-' + pl.id;
  if (!P.d[k] || P.d[k].del) P.d[k] = { builtin: pl.id, name: pl.name, next: 0, done: [], at: Date.now() };
  P.cur = k; P.d[k].at = Date.now(); store.set('plans', P); paintPlan(); $('#planBox').scrollIntoView({ block: 'center', behavior: 'smooth' });
});
function planSave(P) { P.d[P.cur].at = Date.now(); store.set('plans', P); paintPlan(); }
$('#planBox').addEventListener('click', e => {
  const b = e.target.closest('[data-pl]'); if (!b) return; const P = plget(), p = P.d[P.cur]; if (!p) return; const a = b.dataset.pl, s = planSess(p, p.next);
  if (a === 'go' && s) { if (!(sim.on || ble.status === 'ok')) { $('#dGear').open = true; return connect(); } unlockAudio(); newRide(null, { prog: s.prog, dur: s.mins }); return; }
  if (a === 'less' || a === 'more') p.dm = clamp(s.mins + (a === 'more' ? 5 : -5), s.lo, s.hi);
  if (a === 'skip') { p.next = Math.min(planLen(p), p.next + 1); p.dm = null; }
  if (a === 'back') { p.next = Math.max(0, p.next - 1); p.dm = null; }
  if (a === 'restart') { p.next = 0; p.done = []; }
  if (a === 'quit') { P.cur = null; store.set('plans', P); paintPlan(); return; }
  if (a === 'switch') { const ks = Object.keys(P.d).filter(k => !P.d[k].del), i = ks.indexOf(P.cur); P.cur = ks[(i + 1) % ks.length]; store.set('plans', P); paintPlan(); return; }
  if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sûr ?'; return; } p.del = true; const D = zget(); for (const id of p.items) if (D.d[id]) D.d[id] = { ...D.d[id], del: true, at: Date.now() }; store.set('zwo', D); P.d[P.cur] = p; planSave(P); P.cur = Object.keys(P.d).find(k => !P.d[k].del) || null; store.set('plans', P); syncZwo(); paintPlan(); return; }
  planSave(P);
});
/* une séance du plan finie (ou faite à 90 %) fait avancer le plan */
function planAdvance(r, early) {
  if (r.planDone || !/^[bz]:/.test(String(r.prog)) || (early && r.t < r.total * .9)) return '';
  const P = plget();
  for (const [k, p] of Object.entries(P.d)) {
    if (p.del) continue;
    const N = planLen(p), i = Array.from({ length: N }, (_, j) => (planSess(p, j) || {}).prog).indexOf(r.prog);
    if (i >= 0 && i >= p.next) { p.next = i + 1; p.dm = null; p.done.push(Date.now()); p.at = Date.now(); P.cur = k; store.set('plans', P); r.planDone = true; return `Plan « ${p.name} » : séance ${i + 1}/${N} validée`; }
  }
  return '';
}
function paintHome() {
  paintSeg(); paintStatus(); $('#ftp').value = prefs.ftp; $('#hrmax').value = prefs.hrmax;
  for (const k of ['gThink', 'gShow', 'eThink']) { $('#' + k).value = prefs[k]; $('#' + k + 'V').textContent = String(prefs[k]).replace('.', ',') + ' s'; }
  const h = store.get('hist', []);
  const lbl = x => x.test ? 'Test FTP' : (x.mode === 'jeu' ? gameName(x.game) : MODE_N[x.mode] || 'Neutre') + ' · ' + progName(x.prog);
  $('#hist').innerHTML = h.length ? h.slice(0, 5).map(x => `<li><span>${new Date(x.d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · ${esc(lbl(x))}</span><span>${x.min} min · ${x.p} W${x.hr ? ' · ' + x.hr + ' bpm' : ''}</span></li>`).join('') : '<li>Rien pour l’instant. La première, c’est ce soir ?</li>';
  paintProgress(h); paintAdventure(); paintSync(); paintPoems(); paintGeoSum(); paintPlan(); paintFavs(); paintSnap(); paintSummaries();
  const snap = store.get('snap', null);
  const ok = snap && Date.now() - snap.savedAt < 3 * 3600e3 && snap.t > 30;
  $('#resumeBox').classList.toggle('hide', !ok);
  if (ok) $('#resumeTxt').textContent = `Séance interrompue : ${mmss(snap.t)} faites sur ${mmss(snap.total)}.`;
}
function paintPause() {
  const r = ride, on = r && r.paused && !r.done;
  $('#pause').classList.toggle('hide', !on);
  $('#bPause').textContent = 'Pause';
  if (!on) return;
  $('#pStudy').classList.toggle('hide', !studyWanted() || r.test); $('#pStudy').textContent = r.studyOff ? 'Reprendre l’apprentissage' : 'Arrêter l’apprentissage';
  const txt = { auto: 'Tu as arrêté de pédaler. Reprends quand tu veux : le jeu repart tout seul dès que tu pédales.', ble: 'Connexion perdue avec le Kickr. Je réessaie toutes les 2 secondes…', back: 'Kickr reconnecté ! Pédale ou appuie sur Reprendre.', cache: 'L’écran a été quitté, la séance t’attend.', reload: 'Séance retrouvée. Reconnecte le Kickr (ou la démo) puis reprends.' }[r.pauseWhy] || 'Prends ton temps, rien ne bouge. La résistance est relâchée.';
  $('#pTitle').textContent = r.pauseWhy === 'ble' ? 'Connexion perdue' : 'Pause';
  $('#pTxt').textContent = `${txt} Reste ${mmss(r.total - r.t)}.`;
  $('#pConn').classList.toggle('hide', sim.on || ble.status === 'ok');
}
function paintCd() { const e = $('#cd'), on = ride && ride.cd > 0 && !ride.paused; e.classList.toggle('hide', !on); if (on) e.textContent = Math.ceil(ride.cd); }
function paintGear() { if (!ride) return; $('#gTxt').innerHTML = ride.ctrl === 'pow' && !calmErg(ride) ? '<span class="lg">Vit. </span>' + ride.gear : '<span class="lg">Int. </span>' + Math.round((ride.adj || 1) * 100) + '%'; }
function shift(d) { if (!ride) return; ride.gear = clamp(ride.gear + d, 1, 12); prefs.gear = ride.gear; savePrefs(); paintGear(); applyResistance(); beep(d > 0 ? 760 : 520, .05); }

document.querySelectorAll('.seg').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v; prefs[g.dataset.k] = v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v; savePrefs(); paintSeg(); if (g.dataset.k === 'goal') paintAdventure(); if (g.dataset.k === 'deck' || g.dataset.k === 'study') paintGeoSum();
}));
for (const k of ['gThink', 'gShow', 'eThink']) $('#' + k).addEventListener('input', e => { prefs[k] = +e.target.value; $('#' + k + 'V').textContent = String(prefs[k]).replace('.', ',') + ' s'; savePrefs(); });
$('#hrmax').addEventListener('change', e => { prefs.hrmax = clamp(Math.round(+e.target.value || 185), 140, 220); e.target.value = prefs.hrmax; savePrefs(); });
$('#btnTest').addEventListener('click', () => { if (!(sim.on || ble.status === 'ok')) return say('Connecte d’abord le Kickr (ou lance la démo).', true); unlockAudio(); newRide(null, { test: true }); });
$('#btnHR').addEventListener('click', () => connectHR(false));
$('#btnHRall').addEventListener('click', () => { hrm.dev = null; connectHR(true); });
$('#eFtp').addEventListener('click', () => { if (!last || !last.ftpNew) return; prefs.ftp = last.ftpNew; savePrefs(); $('#eFtp').textContent = 'FTP enregistrée ✓'; $('#eFtp').disabled = true; });
$('#eFit').addEventListener('click', () => { if (last) downloadFit(last); });
$('#eSum').addEventListener('click', async () => { if (!last) return; const t = rideSummary(last); try { await navigator.clipboard.writeText(t); $('#eSum').textContent = 'Résumé copié ✓ : colle-le dans la discussion'; } catch { prompt('Copie ce résumé :', t); } });
$('#ftp').addEventListener('change', e => { prefs.ftp = clamp(Math.round(+e.target.value || 200), 80, 500); e.target.value = prefs.ftp; savePrefs(); });
$('#btnConn').addEventListener('click', () => { if (ble.status !== 'ok') connect(); });
$('#btnDemo').addEventListener('click', () => { sim.on = true; paintStatus(); say('Mode démo : règle ton « effort » avec le curseur ou les flèches ↑ ↓.'); });
$('#btnStart').addEventListener('click', () => { if (!(sim.on || ble.status === 'ok')) return connect(); tLaunch(); }); // lance la proposition « Ce soir »
$('#resumeGo').addEventListener('click', () => { unlockAudio(); newRide(store.get('snap', null)); });
$('#resumeDrop').addEventListener('click', () => { store.del('snap'); paintHome(); });
$('#bPause').addEventListener('click', () => ride && (ride.paused ? resume() : pause('manuel')));
$('#bAdd').addEventListener('click', addFive);
$('#pAdd').addEventListener('click', addFive);
$('#pSub').addEventListener('click', () => cutTime(150));
$('#bSub').addEventListener('click', () => cutTime(150));
$('#pGo').addEventListener('click', resume);
$('#pConn').addEventListener('click', connect);
const nextMode = r => r.base === 'mixte' ? (r.mode === 'jeu' ? r.calm : 'jeu') : MODE_ORDER[(MODE_ORDER.indexOf(r.mode) + 1) % 3];
$('#studyX').addEventListener('click', () => setStudy(false));
$('#pStudy').addEventListener('click', () => setStudy(!!(ride && ride.studyOff)));
$('#hMode').addEventListener('click', () => { if (ride) setRideMode(nextMode(ride), 'chip'); });
$('#pMode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setRideMode(b.dataset.v); });
$('#hchip').addEventListener('click', () => { if (!sim.on && ble.status !== 'ok') connect(); });
$('#pEnd').addEventListener('click', () => { if (ride) finish(true); });
$('#gUp').addEventListener('click', () => harder(1));
$('#gDn').addEventListener('click', () => harder(-1));
$('#btnClick').addEventListener('click', connectClick);
$('#simE').addEventListener('input', e => sim.e = +e.target.value);
let moreMin = 10;
$('#eMin').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; moreMin = +b.dataset.v; $('#eMin').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
/* Prolonger une séance finie : on rouvre la même séance et on ajoute des blocs à la fin. */
function prolong(kind) {
  const r = last; if (!r || r.test || !r.done) return;
  if (!sim.on && ble.status !== 'ok') { $('#eMoreMsg').textContent = 'Le Kickr n’est plus connecté : reconnecte-le depuis l’accueil (la séance sera perdue) ou réessaie dans un instant.'; connect(); return; }
  const sec = moreMin * 60, tEnd = Math.ceil(Math.min(r.t, r.total));
  if (r.mix) { r.mix = r.mix.filter(p => p[0] < tEnd); const l = r.mix[r.mix.length - 1]; if (l) l[1] = tEnd; r.mix.push([tEnd, tEnd + sec, kind === 'z2' ? 0 : 1]); r.mixI = -1; }
  if (r.t < r.total) { r.segs = r.segs.filter(x => x.t0 < r.t); const l = r.segs[r.segs.length - 1]; if (l) l.dur = Math.max(1, r.t - l.t0); }
  let mode = r.mode;
  if (kind === 'z2') { r.segs.push(C('Rab · zone 2', sec, .66, 88)); if (mode === 'jeu') mode = r.calm || 'balade'; }
  else {
    r.segs.push(...scaleK(PROGS[0].build(sec - 60, rng(Date.now() % 1e9)), K[r.inten] || 1), C('Souffle', 60, .55, 85));
    const cur = r.mode === 'jeu' ? gameAt(r) : '', pool = GAMES.filter(g => g !== cur); r.game = pool[Math.floor(Math.random() * pool.length)]; mode = 'jeu';
  }
  r.done = false; r.paused = false; r.pauseWhy = ''; r.cd = 3; r.still = 0; r.val = null; r.modified = true; r.dur += moreMin; r.ext = (r.ext || 0) + moreMin;
  ride = r; recompute(); show('ride'); setRideMode(mode, 'auto'); applyRideView();
  $('#simbox').classList.toggle('hide', !sim.on); paintGear(); lock(); paintPause(); applyResistance(true); saveSnap();
  toast(kind === 'z2' ? `+${moreMin} min tranquille` : `+${moreMin} min de ${GNAME[r.game] || 'jeu'}`);
}
$('#eZ2').addEventListener('click', () => prolong('z2'));
$('#eGame').addEventListener('click', () => prolong('jeu'));
$('#eAgain').addEventListener('click', () => { $('#eFtp').disabled = false; newRide(null); });
$('#eHome').addEventListener('click', () => show('home'));
/* ---------- Télécommande : Zwift Click (v1), télécommande de présentation, clavier, BikeControl ----------
   En séance : + / − = plus dur / plus facile, appui long = pause.
   Dans les menus : + / − = choisir, appui long = valider. */
const held = {};
function rDown(b) { if (held[b]) return; const h = held[b] = { long: false }; h.timer = setTimeout(() => { h.long = true; onLong(); }, 700); }
function rUp(b) { const h = held[b]; if (!h) return; clearTimeout(h.timer); delete held[b]; if (!h.long) onShort(b === 'plus' ? 1 : -1); }
const riding = () => screen === 'ride' && ride && !ride.paused && !ride.done;
function onShort(d) { if (riding() && d < 0 && enMarkable()) return enMiss(); if (riding()) harder(d); else moveFocus(-d); }
function onLong() { beep(440, .15); if (riding()) pause('manuel'); else { const el = document.activeElement; if (focusables().includes(el)) el.click(); else moveFocus(1); } }
function focusables() {
  const root = screen === 'ride' ? $('#pause') : $('#' + screen);
  return [...root.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null);
}
function moveFocus(d) {
  const L = focusables(); if (!L.length) return;
  const i = L.indexOf(document.activeElement), n = i < 0 ? 0 : (i + d + L.length) % L.length;
  L[n].focus(); L[n].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); beep(600, .03);
}
function harder(d) {
  if (!ride) return;
  if (ride.ctrl === 'pow' && !calmErg(ride)) return shift(d); // en ERG, + / − règlent l'intensité
  ride.adj = clamp(Math.round(((ride.adj || 1) + d * .05) * 100) / 100, .7, 1.3);
  paintGear(); applyResistance(); toast('Intensité ' + Math.round(ride.adj * 100) + ' %'); beep(d > 0 ? 760 : 520, .05);
}
/* Touches d'apprentissage, pour une télécommande à plusieurs boutons (Zwift Click v2 via BikeControl, clavier) :
   N = suivant (révéler la réponse / passer), X = raté (à revoir), R = réécouter la phrase anglaise. */
const STUDY_KEYS = { n: 'next', N: 'next', x: 'miss', X: 'miss', r: 'replay', R: 'replay' };
function studyKey(k) {
  const r = ride;
  if (r.en && r.es) { enKey(k); return; }
  if (r.geo && r.gs && r.gs.cur) { geoKey(k); return; }
  if (k === 'next') toast('N, X et R servent pendant l’anglais et la géographie');
}
const KEY_ACT = { plus: 'plus dur (ou monter dans les menus)', minus: 'plus facile (ou descendre ; « à revoir » pendant une réponse d’anglais)', next: 'suivant (anglais, géo)', miss: 'raté : à revoir (anglais, géo)', replay: 'réécouter la phrase (anglais)' };
function keyTestShow(e) {
  const el = $('#keyTest'); if (!el || screen !== 'home') return;
  const a = STUDY_KEYS[e.key] || keyBtn(e) || (e.key === ' ' ? 'pause' : null);
  el.textContent = `Touche reçue : « ${e.key === ' ' ? 'Espace' : e.key} » → ${a === 'pause' ? 'pause / reprise' : KEY_ACT[a] || 'aucune action dans Piou'}`;
}
const KEYS = { PageUp: 'plus', '+': 'plus', '=': 'plus', ArrowRight: 'plus', PageDown: 'minus', '-': 'minus', ArrowLeft: 'minus' };
function keyBtn(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return null;
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !(sim.on && riding())) return e.key === 'ArrowUp' ? 'plus' : 'minus';
  return KEYS[e.key] || null;
}
document.addEventListener('keydown', e => {
  if (sim.on && riding() && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); sim.e = clamp(sim.e + (e.key === 'ArrowUp' ? .05 : -.05), 0, 1.7); $('#simE').value = sim.e; return; }
  keyTestShow(e);
  const sk = !e.ctrlKey && !e.metaKey && !e.altKey && STUDY_KEYS[e.key]; if (sk && riding() && !e.repeat) { e.preventDefault(); studyKey(sk); return; }
  const b = keyBtn(e); if (b) { e.preventDefault(); rDown(b); return; }
  if (screen === 'ride' && ride && !ride.done && (e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setStudy(!!ride.studyOff); return; }
  if (screen === 'ride' && ride && !ride.done && (e.key === 'm' || e.key === 'M')) { e.preventDefault(); setRideMode(nextMode(ride), 'chip'); return; }
  if (screen === 'ride' && ride && !ride.done && (e.key === ' ' || e.key === 'b' || e.key === '.' || (e.key === 'Enter' && riding()))) { e.preventDefault(); ride.paused ? resume() : pause('manuel'); }
});
document.addEventListener('keyup', e => { const b = keyBtn(e); if (b) { e.preventDefault(); rUp(b); } });

/* Zwift Click d'origine : poignée de main « RideOn » en clair. Le Click v2 répond avec une clé
   (liaison chiffrée) : on ne la contourne pas, conditions de Zwift oblige. */
const ZW = ['00000001-19ca-4651-86e5-fa29dcdd09d1', U(0xfc82)];
function pbFields(v, o) {
  const out = new Map();
  const vi = () => { let x = 0, sh = 0, b; do { b = v.getUint8(o++); x |= (b & 0x7f) << sh; sh += 7; } while (b & 0x80); return x; };
  while (o < v.byteLength) { const tag = vi(); if ((tag & 7) === 0) out.set(tag >> 3, vi()); else if ((tag & 7) === 2) o += vi(); else break; }
  return out;
}
async function connectClick() {
  if (!navigator.bluetooth) { say('Pas de Bluetooth ici (Chrome sur PC ou Android).', true); return; }
  try {
    const dev = await navigator.bluetooth.requestDevice({ filters: [{ manufacturerData: [{ companyIdentifier: 0x094a }] }, { namePrefix: 'Zwift Click' }], optionalServices: ZW });
    const srv = await dev.gatt.connect();
    let svc = null; for (const u of ZW) { try { svc = await srv.getPrimaryService(u); break; } catch {} }
    if (!svc) throw new Error('ce n’est pas une télécommande Zwift');
    const chars = await svc.getCharacteristics(), by = f => chars.find(c => f(c.properties));
    const data = by(p => p.notify), reply = by(p => p.indicate && !p.write), cmd = by(p => (p.write || p.writeWithoutResponse) && !p.indicate);
    if (!data || !reply || !cmd) throw new Error('ce n’est pas une télécommande Zwift');
    const answer = new Promise(r => { reply.addEventListener('characteristicvaluechanged', () => r(reply.value), { once: true }); setTimeout(() => r(null), 3000); });
    await reply.startNotifications();
    const down = new Set();
    data.addEventListener('characteristicvaluechanged', e => {
      const v = e.target.value; if (v.byteLength < 2 || v.getUint8(0) !== 0x37) return;
      for (const [f, val] of pbFields(v, 1)) {
        const b = f === 1 ? 'plus' : f === 2 ? 'minus' : null; if (!b) continue;
        if (val === 0 && !down.has(f)) { down.add(f); rDown(b); }
        if (val !== 0 && down.has(f)) { down.delete(f); rUp(b); }
      }
    });
    await data.startNotifications();
    await cmd.writeValue(new TextEncoder().encode('RideOn'));
    const a = await answer;
    if (a && a.byteLength > 8) { srv.disconnect(); say('Ce Click (v2) ne parle que la liaison chiffrée de Zwift, que Piou ne contourne pas. Utilise une télécommande de présentation Bluetooth ou BikeControl (voir l’aide).', true); return; }
    clickOk(true);
    dev.addEventListener('gattserverdisconnected', () => clickOk(false));
    say('Zwift Click connecté : + / − pour choisir, appui long pour valider.');
  } catch (e) { if (e && e.name !== 'NotFoundError') say('Click : ' + (e.message || e), true); }
}
function clickOk(on) { $('#btnClick').textContent = on ? 'Click connecté ✓' : 'Connecter un Zwift Click'; }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (ride && !ride.paused && !ride.done) pause('cache'); }
  else if (ride) lock();
});

/* écran allumé + sons */
let wl = null;
async function lock() { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } } catch {} }
function unlock() { try { wl && wl.release(); } catch {} wl = null; }
let ac = null;
function unlockAudio() { try { ac = ac || new AudioContext(); ac.resume(); } catch {} }
function beep(f, d, v = .12) {
  v *= VOL[prefs.amb] ?? 1;
  if (!prefs.sound || !ac || v <= 0) return;
  try { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); } catch {}
}
