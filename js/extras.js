/* ---------- Cardio (montre Garmin qui diffuse la FC) ---------- */
const hrm = { dev: null, status: 'idle', ever: false };
function hrStat(s) {
  hrm.status = s;
  const m = { ok: ['ok', 'Cardio OK'], connecting: ['wait', 'Cardio…'], lost: ['bad', 'Cardio perdue'], idle: ['', 'Pas de cardio'] }[s];
  $('#hrdot').className = 'dot ' + m[0]; $('#hrstat').textContent = m[1]; $('#btnHR').textContent = s === 'ok' ? 'Cardio connectée ✓' : 'Connecter la cardio (Garmin)';
}
async function openHR() {
  hrStat('connecting');
  const srv = await hrm.dev.gatt.connect();
  const c = await (await srv.getPrimaryService(U(0x180d))).getCharacteristic(U(0x2a37));
  c.addEventListener('characteristicvaluechanged', e => { const v = e.target.value, fl = v.getUint8(0); live.hr = fl & 1 ? v.getUint16(1, true) : v.getUint8(1); live.hrAt = performance.now(); });
  await c.startNotifications(); hrm.ever = true; hrStat('ok');
}
async function hrDrop() {
  if (!hrm.ever) return; hrStat('lost');
  for (let i = 0; i < 60 && !hrm.dev.gatt.connected; i++) { await wait(3000); try { await openHR(); } catch {} }
  if (hrm.status !== 'ok') hrStat('idle');
}
async function connectHR(all) {
  if (!navigator.bluetooth) return say('Pas de Bluetooth ici (Chrome sur PC ou Android).', true);
  try {
    if (!hrm.dev || all) {
      /* certaines Garmin n'annoncent pas le service cardio dans leur publicité Bluetooth : on cherche aussi par nom,
         et « tous les appareils » sert de diagnostic */
      const NAMES = ['Forerunner', 'FR', 'fenix', 'fēnix', 'Fenix', 'Venu', 'vivoactive', 'vívoactive', 'epix', 'Epix', 'Enduro', 'Instinct', 'MARQ', 'Garmin', 'HRM'];
      const opt = all ? { acceptAllDevices: true, optionalServices: [U(0x180d)] } : { filters: [{ services: [U(0x180d)] }, ...NAMES.map(n => ({ namePrefix: n }))], optionalServices: [U(0x180d)] };
      hrm.dev = await navigator.bluetooth.requestDevice(opt); hrm.dev.addEventListener('gattserverdisconnected', hrDrop);
    }
    await openHR(); say('Cardio connectée : ' + (hrm.dev.name || 'ta montre') + '.');
  } catch (e) {
    hrStat('idle');
    const noHR = e && (e.name === 'NotFoundError' && hrm.dev) || /service/i.test(e && e.message || '');
    if (noHR) { say(`« ${hrm.dev ? hrm.dev.name : 'Cet appareil'} » est trouvé mais n’envoie pas la fréquence cardiaque en Bluetooth. Sur certaines Forerunner, « Diffuser la FC » passe uniquement par ANT+ : lance plutôt une activité « Course virtuelle » (Virtual Run) sur la montre, puis réessaie.`, true); hrm.dev = null; }
    else if (e && e.name === 'NotFoundError') say('Montre introuvable. Vérifie que la diffusion est lancée (icône d’émission sur la montre), que la montre est à moins de 2 m, puis réessaie ou utilise « Voir tous les appareils ».');
    else say('Cardio : ' + (e.message || e) + '. Vérifie que la montre diffuse bien la fréquence cardiaque.', true);
  }
}

/* ---------- Progrès et records ---------- */
function paintProgress(h) {
  const day = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return +x; };
  const days = new Set(h.map(x => day(x.d))), dd = new Date(day(Date.now()));
  if (!days.has(+dd)) dd.setDate(dd.getDate() - 1);
  let streak = 0; while (days.has(+dd)) { streak++; dd.setDate(dd.getDate() - 1); }
  const mon = new Date(day(Date.now())); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const wk = h.filter(x => x.d >= +mon), wmin = wk.reduce((a, x) => a + x.min, 0), wkj = wk.reduce((a, x) => a + (x.kj || 0), 0);
  $('#prog3').innerHTML = [[wmin + ' min', 'cette semaine'], [wkj + ' kJ', 'cette semaine'], [h.length, h.length > 1 ? 'séances au total' : 'séance au total']].map(c => `<div>${c[0]}<small>${c[1]}</small></div>`).join('');
  const best = {};
  for (const x of h) if (x.mode === 'jeu' && x.prog && !x.test && x.sc > 0) { const k = x.prog + '.' + (x.dur || ''); if (!best[k] || x.sc > best[k].sc) best[k] = x; }
  const tests = h.filter(x => x.test).slice(0, 3);
  const rows = Object.values(best).sort((a, b) => b.d - a.d).slice(0, 6).map(x => `<li><span>${esc((progOf(x.prog) || {}).name || x.prog)}${x.dur ? ' · ' + x.dur + ' min' : ''}</span><span>${x.sc} ★ · ${x.p} W</span></li>`);
  if (tests.length) rows.push(`<li><span>Tests FTP</span><span>${tests.map(x => new Date(x.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })).join(', ')}</span></li>`);
  $('#recs').innerHTML = rows.length ? rows.join('') : '<li>Tes records par programme apparaîtront ici.</li>';
}

/* ---------- Export .fit (Garmin Connect, Strava, intervals.icu) ---------- */
function fitFile(r) {
  const out = [], defs = {}; let nl = 0;
  const B = { enum: [0, 1, 0xff], u8: [2, 1, 0xff], u16: [0x84, 2, 0xffff], u32: [0x86, 4, 0xffffffff] };
  const int = (v, n) => { for (let i = 0; i < n; i++) out.push(Math.floor(v / 2 ** (8 * i)) & 255); };
  const put = (glob, fields) => {
    const sig = glob + ':' + fields.map(f => f[0]).join(',');
    if (defs[sig] == null) { defs[sig] = nl++; out.push(0x40 | defs[sig], 0, 0); int(glob, 2); out.push(fields.length); for (const [num, b] of fields) out.push(num, B[b][1], B[b][0]); }
    out.push(defs[sig]);
    for (const [, b, v] of fields) { const [, n, inv] = B[b], x = Math.round(v); int(v != null && Number.isFinite(x) && x >= 0 && x < 2 ** (8 * n) ? x : inv, n); }
  };
  const FT = u => u - 631065600, sm = r.samples, t0s = Math.round(r.started / 1000);
  const ts = i => FT(sm[i] && sm[i][3] ? sm[i][3] : t0s + i + 1), start = FT(sm.length && sm[0][3] ? sm[0][3] - 1 : t0s), end = sm.length ? ts(sm.length - 1) : start;
  let dist = 0, maxP = 0, maxH = 0, sumP = 0, sumC = 0, nC = 0, sumH = 0, nH = 0;
  put(0, [[0, 'enum', 4], [1, 'u16', 255], [2, 'u16', 1], [3, 'u32', 20261204], [4, 'u32', start]]);
  put(21, [[253, 'u32', start], [0, 'enum', 0], [1, 'enum', 0]]);
  sm.forEach((x, i) => {
    const v = speedFor(x[0], 0); dist += v;
    maxP = Math.max(maxP, x[0]); sumP += x[0]; if (x[1] > 0) { sumC += x[1]; nC++; } if (x[2] > 0) { sumH += x[2]; nH++; maxH = Math.max(maxH, x[2]); }
    put(20, [[253, 'u32', ts(i)], [7, 'u16', x[0]], [4, 'u8', x[1]], [3, 'u8', x[2] || null], [6, 'u16', v * 1000], [5, 'u32', dist * 100]]);
  });
  put(21, [[253, 'u32', end], [0, 'enum', 0], [1, 'enum', 4]]);
  const n = sm.length || 1, el = (end - start) * 1000, tm = sm.length * 1000;
  const common = [[2, 'u32', start], [7, 'u32', el], [8, 'u32', tm], [9, 'u32', dist * 100]];
  put(19, [[253, 'u32', end], [254, 'u16', 0], [0, 'enum', 9], [1, 'enum', 1], ...common, [15, 'u8', nH ? sumH / nH : null], [16, 'u8', maxH || null], [17, 'u8', nC ? sumC / nC : null], [19, 'u16', sumP / n], [20, 'u16', maxP], [25, 'enum', 2], [39, 'enum', 6]]);
  put(18, [[253, 'u32', end], [254, 'u16', 0], [0, 'enum', 8], [1, 'enum', 1], ...common, [5, 'enum', 2], [6, 'enum', 6], [16, 'u8', nH ? sumH / nH : null], [17, 'u8', maxH || null], [18, 'u8', nC ? sumC / nC : null], [20, 'u16', sumP / n], [21, 'u16', maxP], [25, 'u16', 0], [26, 'u16', 1], [48, 'u32', sumP]]);
  put(34, [[253, 'u32', end], [0, 'u32', tm], [1, 'u16', 1], [2, 'enum', 0], [3, 'enum', 26], [4, 'enum', 1], [5, 'u32', end - new Date().getTimezoneOffset() * 60]]);
  const crcT = [0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401, 0x5000, 0x9c01, 0x8801, 0x4400];
  const crc = (a, to) => { let c = 0; for (let i = 0; i < to; i++) for (const nib of [a[i] & 15, a[i] >> 4]) { const t = crcT[c & 15]; c = ((c >> 4) & 0x0fff) ^ t ^ crcT[nib]; } return c; };
  const L = out.length, f = new Uint8Array(14 + L + 2);
  f.set([14, 0x20, 2132 & 255, 2132 >> 8, L & 255, (L >> 8) & 255, (L >> 16) & 255, (L >>> 24) & 255, 0x2e, 0x46, 0x49, 0x54]);
  const hc = crc(f, 12); f[12] = hc & 255; f[13] = hc >> 8;
  f.set(out, 14); const fc = crc(f, 14 + L); f[14 + L] = fc & 255; f[15 + L] = fc >> 8;
  return f;
}
/* Résumé texte d'une séance, bloc par bloc : pour comprendre ce qui a coincé (stabilité, cadence, cible). */
function rideSummary(r) {
  const sm = r.samples || [], ftp = r.ftp || prefs.ftp, avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
  const sd = a => { if (a.length < 2) return 0; const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.round(Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length)); };
  const L = [`Piou · ${new Date(r.started || Date.now()).toLocaleString('fr-FR')} · ${Math.round(r.t / 60)} min · mode ${r.base || r.mode} · programme ${progName(r.prog)} · pilotage ${r.ctrl}${calmErg({ ...r, mode: 'neutre' }) ? ' (ERG hors jeu)' : ''} · FTP ${ftp} W · tolérance ${r.tolw} · vitesse ${r.gear}`,
    `Moyennes : ${avg(sm.map(x => x[0]))} W · ${avg(sm.map(x => x[1]))} rpm · ${avg(sm.map(x => x[2]).filter(Boolean)) || '–'} bpm · temps dans la cible ${Math.round((r.st && r.st.inz || 0) / Math.max(1, r.t) * 100)} %`,
    'Bloc | cible W | moyenne W | écart-type W (stabilité) | cadence | dans la cible'];
  for (const s of r.segs) {
    const a = Math.floor(s.t0), b = Math.min(sm.length, Math.floor(s.t0 + s.dur)); if (b <= a) continue;
    const part = sm.slice(a, b), p = part.map(x => x[0]), lo = Math.round(Math.min(s.p0, s.p1) * ftp), hi = Math.round(Math.max(s.p0, s.p1) * ftp);
    const tol = (Math.max(s.p0, s.p1) >= 1 ? .12 : .08) * (TOLW[r.tolw] || 1) * ftp, mid = (s.p0 + s.p1) / 2 * ftp;
    L.push(`${s.name} (${Math.round(s.dur / 60 * 10) / 10} min) | ${lo === hi ? lo : lo + '–' + hi} | ${avg(p)} | ${sd(p)} | ${avg(part.map(x => x[1]))} | ${Math.round(p.filter(v => Math.abs(v - mid) <= tol).length / p.length * 100)} %`);
  }
  if (r.st && r.st.pauses) L.push(`Pauses : ${r.st.pauses}`);
  return L.join('\n');
}
function downloadFit(r) {
  try {
    const d = new Date(r.started), p2 = v => String(v).padStart(2, '0');
    const name = `Piou ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}h${p2(d.getMinutes())}.fit`;
    const url = URL.createObjectURL(new Blob([fitFile(r)], { type: 'application/octet-stream' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    $('#eFit').textContent = 'Fichier .fit téléchargé ✓';
  } catch (e) { $('#eFit').textContent = 'Téléchargement impossible ici : ouvre Piou depuis son adresse GitHub'; }
}
