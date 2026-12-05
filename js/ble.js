/* ---------- Données en direct (Kickr ou démo) ---------- */
const live = { p: 0, c: 0, at: 0, hr: 0, hrAt: 0 };
function feed(p, c) { if (p != null) live.p = Math.max(0, p); if (c != null) live.c = Math.max(0, c); live.at = performance.now(); }
function cur() { const n = performance.now(), hr = n - live.hrAt > 6000 ? 0 : live.hr; return n - live.at > 3000 ? { p: 0, c: 0, hr } : { p: live.p, c: live.c, hr }; }

/* ---------- Bluetooth FTMS ----------
   Leçons tirées d'Auuki et croissant-ride :
   - une seule opération GATT à la fois → file d'attente pour toutes les écritures
   - s'abonner au point de contrôle AVANT d'écrire, puis demander le contrôle (0x00)
   - Chrome Android rate souvent la 1re connexion → on réessaie une fois
   - reconnexion automatique sans repasser par le sélecteur
   - un seul service de contrôle (FTMS), jamais deux en parallèle */
const U = n => `0000${n.toString(16).padStart(4, '0')}-0000-1000-8000-00805f9b34fb`;
const FTMS = 0x1826, BIKE = 0x2ad2, CTRL = 0x2ad9, CPS = 0x1818, CPM = 0x2a63;
const ble = { dev: null, ctrl: null, q: Promise.resolve(), status: 'idle', ever: false, kind: '', lastKey: '' };
const sim = { on: false, e: 0.7, p: 0, c: 0 };
const wait = ms => new Promise(r => setTimeout(r, ms));

function write(bytes) {
  if (!ble.ctrl) return;
  const c = ble.ctrl;
  ble.q = ble.q.then(() => c.writeValueWithResponse(new Uint8Array(bytes))).catch(() => {});
  return ble.q;
}
function setStatus(s) { ble.status = s; paintStatus(); }

function parseBike(v) {
  const f = v.getUint16(0, true); let o = 2, c = null, p = null;
  if (!(f & 1)) o += 2;
  if (f & 2) o += 2;
  if (f & 4) { c = v.getUint16(o, true) / 2; o += 2; }
  if (f & 8) o += 2;
  if (f & 16) o += 3;
  if (f & 32) o += 2;
  if (f & 64) { p = v.getInt16(o, true); o += 2; }
  feed(p, c);
}
let crank = { r: -1, t: 0, at: 0 };
function parseCps(v) {
  const f = v.getUint16(0, true); let c = null;
  if (f & 32) {
    let o = 4; if (f & 1) o += 1; if (f & 4) o += 2; if (f & 16) o += 6;
    const r = v.getUint16(o, true), t = v.getUint16(o + 2, true);
    if (crank.r >= 0 && r !== crank.r) { const dt = ((t - crank.t + 65536) % 65536) / 1024; if (dt > 0) { c = ((r - crank.r + 65536) % 65536) / dt * 60; crank.at = performance.now(); } }
    else if (performance.now() - crank.at > 3000) c = 0;
    crank.r = r; crank.t = t;
  }
  feed(v.getInt16(2, true), c);
}
function onCtrlResp(e) {
  const v = e.target.value;
  if (v.byteLength < 3 || v.getUint8(0) !== 0x80) return;
  const op = v.getUint8(1), res = v.getUint8(2);
  if (op === 0x00 && res !== 1) say('Le Kickr refuse le contrôle : une autre appli (Zwift, Wahoo…) y est peut-être connectée. Ferme-la puis reconnecte.', true);
  if (op !== 0x00 && res === 5) { write([0x00]); ble.lastKey = ''; } // contrôle perdu → on le redemande
}
async function openGatt() {
  setStatus('connecting');
  const srv = await ble.dev.gatt.connect();
  ble.q = Promise.resolve(); ble.ctrl = null; ble.lastKey = '';
  let svc = null; try { svc = await srv.getPrimaryService(U(FTMS)); } catch {}
  if (svc) {
    ble.kind = 'ftms';
    try {
      const c = await svc.getCharacteristic(U(CTRL));
      c.addEventListener('characteristicvaluechanged', onCtrlResp);
      await c.startNotifications();
      ble.ctrl = c; write([0x00]); write([0x07]); await ble.q;
    } catch { say('Lecture OK, mais pas de contrôle de résistance.', true); }
    const d = await svc.getCharacteristic(U(BIKE));
    d.addEventListener('characteristicvaluechanged', e => parseBike(e.target.value));
    await d.startNotifications();
  } else {
    ble.kind = 'cps';
    const s = await srv.getPrimaryService(U(CPS)); const m = await s.getCharacteristic(U(CPM));
    m.addEventListener('characteristicvaluechanged', e => parseCps(e.target.value));
    await m.startNotifications();
    say('Connecté en lecture seule (pas de FTMS) : pas de vitesses ni d’ERG.', true);
  }
  ble.ever = true; setStatus('ok'); applyResistance(true);
}
async function onDrop() {
  if (!ble.ever) return;
  setStatus('lost');
  if (ride && !ride.paused) pause('ble');
  for (let i = 0; i < 150 && !ble.dev.gatt.connected; i++) {
    await wait(2000);
    try { await openGatt(); } catch {}
  }
  if (ble.status === 'ok' && ride && ride.paused && ride.pauseWhy === 'ble') { ride.pauseWhy = 'back'; paintPause(); }
  if (ble.status !== 'ok') setStatus('idle');
}
async function connect() {
  if (!navigator.bluetooth) { say('Pas de Bluetooth ici. Ouvre ce fichier dans Chrome sur PC ou Android (ni iPhone, ni l’aperçu de Claude).', true); return; }
  try {
    let dev = null;
    if (ble.dev) dev = ble.dev;
    else {
      dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [U(FTMS)] }, { services: [U(CPS)] }], optionalServices: [U(FTMS), U(CPS)] });
      dev.addEventListener('gattserverdisconnected', onDrop);
    }
    ble.dev = dev; sim.on = false;
    await openGatt().catch(async () => { try { dev.gatt.disconnect(); } catch {} await wait(1000); await openGatt(); });
    say('Connecté à ' + (dev.name || 'ton home trainer') + '.');
    if (ride && ride.paused) { ride.pauseWhy = 'back'; paintPause(); }
  } catch (e) {
    if (ble.status === 'connecting') setStatus('idle');
    if (e && e.name === 'NotFoundError') return; // sélecteur fermé
    if (e && (e.name === 'SecurityError' || e.name === 'NotAllowedError')) say('Le Bluetooth est bloqué dans cette fenêtre. Ouvre la page dans son propre onglet Chrome.', true);
    else say('Connexion impossible : ' + (e && e.message || e) + '. Le Kickr est-il allumé et libre (Zwift fermé) ?', true);
  }
}

/* Résistance : vitesses virtuelles = pente simulée (le Cog n'a qu'un pignon),
   ERG en mode cadence, et relâché en pause pour pouvoir repartir en douceur. */
const gearGrade = g => (g - 6) * 0.8;
function applyResistance(force) {
  if (sim.on || ble.kind !== 'ftms' || !ble.ctrl || ble.status !== 'ok') return;
  let key, bytes;
  const simBytes = pct => { const g = Math.round(pct * 100); return [0x11, 0, 0, g & 255, (g >> 8) & 255, 40, 51]; };
  if (!ride || ride.paused || ride.done) { key = 'rest'; bytes = simBytes(-2); }
  else if ((ride.ctrl === 'cad' || ride.test) && !ride.ergRel) { const w = Math.round(targetAt(ride.t).f * ride.ftp / 5) * 5; key = 'e' + w; bytes = [0x05, w & 255, (w >> 8) & 255]; }
  else { let g = gearGrade(ride.gear); if (ride.mode === 'jeu' && gameAt(ride) === 'col') g += colGrade(targetAt(ride.t).f); if (ride.mode === 'balade' && W3 && W3.on) g += clamp(gradeAt((ride.dist || 0) + 10), -4, 8) * .6; if (ride.ev && ride.ev.k === 'vent') g -= 1.5; g = Math.round(g * 2) / 2; key = 'g' + g; bytes = simBytes(g); }
  if (key !== ble.lastKey || force) { ble.lastKey = key; write(bytes); }
}

/* Démo : un home trainer imaginaire avec un peu d'inertie */
setInterval(() => {
  if (!sim.on) return;
  const erg = ride && (ride.ctrl === 'cad' || ride.test) && !ride.paused && !ride.ergRel;
  let tp, tc;
  if (sim.e < 0.03) { tp = 0; tc = 0; }
  else if (erg) { tc = ride.test ? 95 - Math.max(0, ride.t - 900) / 12 : 50 + sim.e * 50; tp = targetAt(ride.t).f * ride.ftp; }
  else { tp = sim.e * prefs.ftp; tc = 70 + sim.e * 22; }
  sim.p += (tp - sim.p) * 0.3; sim.c += (tc - sim.c) * 0.35;
  const n = tp > 0 ? (Math.random() - 0.5) : 0;
  feed(sim.p + n * prefs.ftp * 0.03, sim.c + n * 2);
  if (hrm.status !== 'ok') { sim.hr = (sim.hr || 70) + ((62 + 125 * Math.min(sim.p / prefs.ftp, 1.15)) - (sim.hr || 70)) * .012; live.hr = Math.round(sim.hr); live.hrAt = performance.now(); }
}, 250);
