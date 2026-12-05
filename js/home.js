/* ---------- Accueil : rejouer, favoris, pastilles, résumés des réglages ---------- */
const CFG_KEYS = ['mode', 'game', 'prog', 'dur', 'inten', 'ctrl', 'study', 'deck', 'speed', 'tolw', 'amb', 'surp', 'ghost'];
const cfgOf = o => Object.fromEntries(CFG_KEYS.map(k => [k, o[k]]));
/* Libellés des réglages : une seule source pour résumés, pastilles, favoris et historique. */
const LBL = {
  mode: { jeu: 'Jeux', neutre: 'Neutre', balade: 'Balade 3D', mixte: 'Mixte' },
  inten: { douce: 'Douce', normale: 'Normale', costaud: 'Costaud' },
  ctrl: { pow: 'Watts', cad: 'Cadence ERG', hr: 'Cardio' },
  tolw: { etroite: 'étroites', normale: 'normales', large: 'larges' },
  amb: { normale: 'Ambiance normale', douce: 'Ambiance douce', nuit: 'Nuit' },
};
const MODE_N = LBL.mode, INT_N = LBL.inten;
const oui = v => v ? 'oui' : 'non';
const progName = id => (PROGS.find(p => p.id === id) || {}).name || id;
const durOf = c => (PROGS.find(p => p.id === c.prog) || {}).min || c.dur;
const studyName = c => !hasStudy(c.mode) || !c.study || c.study === 'none' ? '' : c.study === 'poem' ? 'poème' : c.study === 'en' ? 'anglais' : 'géo · ' + (DECKS[c.deck] || {}).name;
function cfgText(c) { return [c.mode === 'jeu' ? gameName(c.game) : c.mode === 'mixte' ? 'Mixte · ' + gameName(c.game) : MODE_N[c.mode], progName(c.prog), durOf(c) + ' min', studyName(c)].filter(Boolean).join(' · '); }
function applyCfg(c) { Object.assign(prefs, c); savePrefs(); paintHome(); }
function launchCfg(c) {
  applyCfg(c);
  if (!(sim.on || ble.status === 'ok')) { $('#dGear').open = true; say('Connecte le Kickr (ou lance la démo), puis appuie sur « C’est parti ».', true); $('#msg').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  unlockAudio(); newRide(null);
}
function paintFavs() {
  const h = store.get('hist', []), L = prefs.lastCfg;
  $('#replay').innerHTML = L ? `<button class="replay" id="replayGo"><small>Rejouer la dernière</small><b>${esc(cfgText(L))}</b><span>${h[0] ? new Date(h[0].d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }) + (h[0].z ? ` · ${h[0].z} % dans la cible` : '') : ''}</span></button>` : '';
  const F = prefs.favs || [];
  $('#favs').innerHTML = F.length ? `<span class="lab">Tes favoris</span>` + F.map((f, i) => `<div class="fav"><button class="go" data-fav="${i}"><b>${esc(f.name)}</b><span>${esc(cfgText(f.cfg))}</span></button><button class="x" data-unfav="${i}" aria-label="Retirer ${esc(f.name)} des favoris">×</button></div>`).join('') : '<small class="n">Astuce : règle une séance puis « Enregistrer en favori » pour la relancer d’un seul geste.</small>';
}
function paintSummaries() {
  if (!$('#pills')) return;
  const c = prefs, pills = [['Mode', MODE_N[c.mode], 'dSeance'], hasGame(c.mode) ? ['Jeu', gameName(c.game), 'dSeance'] : null, ['Programme', progName(c.prog), 'dSeance'], ['Durée', durOf(c) + ' min', 'dSeance'], ['Intensité', INT_N[c.inten], 'dSeance'], hasStudy(c.mode) ? ['Apprendre', studyName(c) || 'rien', 'dLearn'] : null].filter(Boolean);
  $('#pills').innerHTML = pills.map(p => `<button data-open="${p[2]}" aria-label="${p[0]} : ${esc(p[1])}">${esc(p[1])} ›</button>`).join('');
  const set = (id, t) => { const e = $('#sv' + id); if (e) e.textContent = t; };
  set('Learn', hasStudy(c.mode) ? studyName(c) || 'rien' : 'en Neutre, Balade ou Mixte');
  set('Pilot', `${LBL.ctrl[c.ctrl]} · FTP ${c.ftp} W · cibles ${LBL.tolw[c.tolw]}`);
  set('Opts', `${LBL.amb[c.amb]} · surprises ${oui(c.surp)} · fantôme ${oui(c.ghost)} · 3D ${prefs.q3d === 'belle' ? 'belle' : 'fluide'}`);
  set('Gear', `${sim.on ? 'Démo' : ble.status === 'ok' ? 'Kickr ✓' : 'Kickr non connecté'}${typeof hrm !== 'undefined' && hrm.status === 'ok' ? ' · cardio ✓' : ''}`);
  if (GM) set('Adv', `Niveau ${GM.lvl} · ${GM.km.toFixed(0)} km · case ${GM.cal.opened.length}/${GM.cal.N}`);
  set('Coll', [look().tete, look().plumes, look().maillot, look().acc].filter(Boolean).map(id => (ITEMS.find(i => i.id === id) || {}).name).filter(Boolean).join(', '));
  set('Hist', `${store.get('hist', []).length} séances`);
  set('Sync', tok() ? 'activée' : 'non activée');
}
function paintSnap() {
  if (!GM) return; const G = goal(), C = 2 * Math.PI * 22, f = Math.min(GM.week / G, 1);
  $('#advSnap').innerHTML = `<svg viewBox="0 0 54 54" class="ring" aria-hidden="true"><circle cx="27" cy="27" r="22" fill="none" stroke="#ffffff22" stroke-width="7"/><circle cx="27" cy="27" r="22" fill="none" stroke="${f >= 1 ? '#6ee7a8' : '#ffb347'}" stroke-width="7" stroke-linecap="${f > 0 ? 'round' : 'butt'}" stroke-dasharray="${C * f} ${C}" transform="rotate(-90 27 27)"/><text x="27" y="32" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${GM.week}/${G}</text></svg>
    <div><b>Niveau ${GM.lvl} · ${esc(STAGES[GM.si][0])}</b><small>${GM.week >= G ? 'Objectif de la semaine atteint' : `Encore ${G - GM.week} séance${G - GM.week > 1 ? 's' : ''} cette semaine`} · ${GM.km.toFixed(0)} km · ${calTitle(GM.cal.m).replace('Calendrier de ', '').replace('l’Avent', 'Avent')} ${GM.cal.opened.length}/${GM.cal.N}</small></div>`;
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { const d = $('#' + o.dataset.open); d.open = true; d.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  const f = e.target.closest('[data-fav]'); if (f) return launchCfg(prefs.favs[+f.dataset.fav].cfg);
  const u = e.target.closest('[data-unfav]'); if (u) { prefs.favs.splice(+u.dataset.unfav, 1); savePrefs(); paintFavs(); return; }
  if (e.target.closest('#replayGo') && prefs.lastCfg) return launchCfg(prefs.lastCfg);
  if (e.target.closest('#hcK')) { if (!(sim.on || ble.status === 'ok')) connect(); else { $('#dGear').open = true; $('#dGear').scrollIntoView({ behavior: 'smooth' }); } return; }
  if (e.target.closest('#hcH')) { if (typeof hrm !== 'undefined' && hrm.status !== 'ok') connectHR(); return; }
});
$('#favSave').addEventListener('click', () => {
  const c = cfgOf(prefs), name = cfgText(c).split(' · ').slice(0, 3).join(' · ');
  prefs.favs = (prefs.favs || []).filter(f => JSON.stringify(f.cfg) !== JSON.stringify(c)); prefs.favs.unshift({ name, cfg: c }); prefs.favs = prefs.favs.slice(0, 6);
  savePrefs(); paintFavs(); $('#favSave').textContent = 'Ajouté ✓'; setTimeout(() => $('#favSave').textContent = 'Enregistrer en favori', 1500);
});

window.addEventListener('resize', worldResize);
if (/\bOPR\/|Opera|OPT\//.test(navigator.userAgent)) setTimeout(() => say('Tu utilises Opera : le Bluetooth y marche moins bien que dans Chrome. Si une montre ou le Kickr n’apparaît pas, ouvre Piou dans Chrome.', true), 300);
refreshGM();
show('home');
if (tok()) setTimeout(() => doSync(false), 800);
try { if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
if (location.search.includes('test')) window.piou = { mixPlan, setRideMode, PROF, gradeAt, buildChunk, geoDurs, loadGeo, get GEO() { return GEO; }, get W3() { return W3; }, POEMS, pget, poemStep, doSync, mergeData, gami, refreshGM, bossIdx, fitFile, connectHR, cutTime, buildSession, PROGS, rDown, rUp, sim, get ride() { return ride; }, targetAt, addFive, pause, finish };
