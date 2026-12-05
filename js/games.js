/* ---------- Jeux : logique propre à chacun ---------- */
const BOSS = ['#4a4f7a', '#1c1f3e', '#9aa0c8', '#ff3d6e'];
const GHOST = ['#e6e8ff', '#9aa3d6', '#ffffff', '#c9d2ff'];
const ghostKey = o => `ghost.${o.prog}.${o.dur}.${o.ctrl}.${o.inten}.${o.game}`;
function ghostVal(r) { if (!r.ghost || !r.ghost.v || !r.ghost.v.length) return null; const i = Math.min(Math.floor(r.t), r.ghost.v.length - 1); return r.ghost.v[i] / 100; }
function speedFor(P, grade) { // vitesse virtuelle (m/s) : 85 kg, CdA 0,32, Crr 0,004
  let lo = 0, hi = 30;
  for (let i = 0; i < 40; i++) { const v = (lo + hi) / 2, need = v * 85 * 9.81 * (grade / 100 + .004) + .5 * 1.2 * .32 * v ** 3; if (need > P) hi = v; else lo = v; }
  return lo;
}
function gameStep(r, game, tg, dt) {
  if (game === 'runner') {
    const below = r.val < tg.v - tg.tol;
    r.chase = clamp((r.chase ?? .7) + (r.inZone ? .05 : below ? -.09 : .02) * dt, 0, 1);
    if (r.chase <= 0) { r.chase = .6; r.combo = 0; r.score = Math.max(0, r.score - 10); effects.flash = 1; beep(150, .3, .2); toast('L’orage t’a rattrapé ! −10 ★'); }
    r.jumpT = (r.jumpT ?? 9) + dt; r.trip = Math.max(0, (r.trip || 0) - dt);
  }
  if (game === 'col') {
    const gr = colGrade(tg.f), v = speedFor(r.pw || 0, gr);
    r.cdist = (r.cdist || 0) + v * dt; r.alt = (r.alt || 0) + v * dt * gr / 100; r.cv = v; r.cgr = gr;
  }
  if (game === 'rythme') {
    const tc = tg.s.cad, tol = 7 * (TOLW[r.tolw] || 1);
    r.nph = (r.nph || 0) + dt * tc / 120;
    r.notes = r.notes || [];
    if (r.nph >= 1) { r.nph -= 1; r.notes.push({ t: r.t + 3, cad: tc, res: null }); }
    for (const n of r.notes) if (n.res == null && r.t >= n.t) {
      const e = Math.abs((r.cad || 0) - n.cad);
      n.res = e <= tol / 2 ? 'Parfait' : e <= tol ? 'Bien' : 'Raté';
      r.st.g++;
      if (n.res !== 'Raté') { r.st.gok++; r.combo++; r.best = Math.max(r.best, r.combo); r.score += n.res === 'Parfait' ? 3 : 1; if (n.res === 'Parfait') r.parf = (r.parf || 0) + 1; beep(n.res === 'Parfait' ? 1320 : 990, .05, .08); }
      else { r.combo = 0; beep(220, .06, .08); }
      r.lastRes = n.res; r.lastResT = r.t;
    }
    r.notes = r.notes.filter(n => r.t - n.t < 1.2);
  }
}

/* jauge commune : ta valeur contre la cible */
function gauge(x, W, gy, r, g, msgs) {
  const [lo, hi] = rangeOf(r), gw = Math.min(W * .8, 520), gx = (W - gw) / 2, px = v => gx + clamp((v - lo) / (hi - lo), 0, 1) * gw;
  x.fillStyle = '#ffffff22'; x.beginPath(); x.roundRect(gx, gy, gw, 20, 10); x.fill();
  const col = zoneCol(g.f); x.fillStyle = col + '66'; x.strokeStyle = col; x.lineWidth = 2;
  x.beginPath(); x.roundRect(px(g.v - g.tol), gy, Math.max(8, px(g.v + g.tol) - px(g.v - g.tol)), 20, 10); x.fill(); x.stroke();
  x.fillStyle = '#ffb347'; x.fillRect(px(r.val ?? lo) - 3, gy - 8, 6, 36);
  const below = (r.val ?? 0) < g.v - g.tol;
  x.textAlign = 'center'; x.font = `600 ${Math.round(clamp(W * .05, 20, 30))}px Fredoka,system-ui`;
  x.fillStyle = r.inZone ? '#ffe08a' : below ? '#ff9ab3' : '#c9d2ff';
  x.fillText(r.inZone ? msgs[0] : below ? msgs[1] : msgs[2], W / 2, gy - 16);
}

function drawRunner(x, W, H, ground, dt, bx, pps, back, ahead, G) {
  const r = ride;
  for (let k = Math.ceil((r.t - back) / G); k * G <= r.t + ahead; k++) {
    const tt = k * G; if (tt < 6 || tt > r.total - 2) continue;
    const g = targetAt(tt), px = bx + (tt - r.t) * pps, col = zoneCol(g.f);
    if (g.f >= 1.1) { // ravin
      x.fillStyle = '#070a24'; x.fillRect(px - 34, ground, 68, H - ground);
      x.fillStyle = col; x.fillRect(px - 38, ground - 2, 6, 8); x.fillRect(px + 32, ground - 2, 6, 8);
    } else { // haie
      x.fillStyle = '#ffffffcc'; x.fillRect(px - 16, ground - 34, 4, 34); x.fillRect(px + 12, ground - 34, 4, 34);
      x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 12; x.beginPath(); x.roundRect(px - 20, ground - 40, 40, 9, 4); x.fill(); x.shadowBlur = 0;
    }
  }
  const rad = clamp(H * .04, 15, 26), jt = r.jumpT ?? 9, jh = jt < .7 ? Math.sin(Math.PI * jt / .7) * clamp(H * .11, 60, 110) : 0;
  const ry = ground - rad - 16 - jh, tr = (r.trip || 0) > 0;
  phase += (Math.max(r.cad || 0, 30) / 60) * Math.PI * 2 * dt;
  x.strokeStyle = '#ff9a3c'; x.lineWidth = 4; x.lineCap = 'round';
  for (const o of [0, Math.PI]) { const a = Math.sin(phase + o) * (jh ? .2 : .7); x.beginPath(); x.moveTo(bx - 3, ry + rad * .7); x.lineTo(bx - 3 + Math.sin(a) * 16, ry + rad * .7 + Math.cos(a) * 16); x.stroke(); }
  drawPiou(x, bx, ry, rad, phase * 1.5, tr ? .5 : jh ? -.25 : 0, r.inZone && !r.paused);
  // l'orage qui te poursuit
  const cx = -55 + (1 - (r.chase ?? .7)) * (bx + 10), cy = ground - rad * 3.2;
  x.fillStyle = '#4b4f8a';
  for (const [dx, dy, rr] of [[0, 0, 46], [40, 10, 38], [-38, 12, 34], [10, 26, 36]]) { x.beginPath(); x.arc(cx + dx, cy + dy, rr, 0, 7); x.fill(); }
  if (Math.random() < (1 - (r.chase ?? .7)) * .25) { x.strokeStyle = '#ffe08a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + 10, cy + 40); x.lineTo(cx - 4, cy + 70); x.lineTo(cx + 12, cy + 72); x.lineTo(cx - 2, cy + 104); x.stroke(); }
  gauge(x, W, Math.max(176, ground * .3), r, targetAt(r.t), ['Tu cours bien !', 'Plus fort, l’orage arrive !', 'Garde des forces']);
  particles(x, dt, bx, ry);
  if (effects.flash > 0) { x.fillStyle = `rgba(255,80,120,${effects.flash * .35})`; x.fillRect(0, 0, W, H); effects.flash = Math.max(0, effects.flash - dt * 2.5); }
  if (r.combo >= 2) { x.textAlign = 'left'; x.font = '600 18px Fredoka,system-ui'; x.fillStyle = '#ffe08a'; x.fillText('série ×' + r.combo, bx - rad, ry - rad - 12); }
}

function drawCol(x, W, H, ground, dt, bx, pps, back, ahead) {
  const r = ride, yR = ground - 30, vis = 2.6, st = .5, pts = [];
  let y = yR;
  for (let s = r.t; s >= r.t - back - st; s -= st) { pts.unshift([bx + (s - r.t) * pps, y]); y += colGrade(targetAt(Math.max(0, s)).f) / 100 * vis * st * pps; }
  y = yR;
  for (let s = r.t + st; s <= r.t + ahead + st; s += st) { y -= colGrade(targetAt(Math.min(s, r.total)).f) / 100 * vis * st * pps; pts.push([bx + (s - r.t) * pps, y]); }
  x.fillStyle = '#231d58'; x.beginPath(); x.moveTo(pts[0][0], H); for (const [px, py] of pts) x.lineTo(px, py); x.lineTo(pts[pts.length - 1][0], H); x.fill();
  x.strokeStyle = '#c9c3ff'; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke();
  x.strokeStyle = '#ffe08a'; x.lineWidth = 2; x.setLineDash([10, 12]); x.lineDashOffset = r.t * pps; x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px, py + 8) : x.moveTo(px, py + 8)); x.stroke(); x.setLineDash([]);
  // panneaux de pente au début de chaque bloc
  x.font = '600 13px system-ui'; x.textAlign = 'center';
  for (const sg of r.segs) {
    if (sg.t0 < r.t - back || sg.t0 > r.t + ahead) continue;
    const px = bx + (sg.t0 - r.t) * pps, near = pts.reduce((a, p) => Math.abs(p[0] - px) < Math.abs(a[0] - px) ? p : a), gr = colGrade(sg.p0 * (r.adj || 1));
    x.fillStyle = '#fff'; x.fillRect(px - 1, near[1] - 46, 2, 40); x.fillStyle = zoneCol(sg.p0); x.beginPath(); x.roundRect(px - 22, near[1] - 66, 44, 22, 5); x.fill();
    x.fillStyle = '#1b1640'; x.fillText(gr.toFixed(0) + ' %', px, near[1] - 50);
  }
  // cycliste
  const ang = -Math.atan(colGrade(targetAt(r.t).f) / 100 * vis), rad = clamp(H * .036, 14, 24);
  phase += (Math.max(r.cad || 0, 20) / 60) * Math.PI * 2 * dt;
  x.save(); x.translate(bx, yR - 2); x.rotate(ang);
  x.strokeStyle = '#8ea2ff'; x.lineWidth = 3;
  for (const wx of [-rad * 1.1, rad * 1.1]) { x.beginPath(); x.arc(wx, -rad * .75, rad * .75, 0, 7); x.stroke(); }
  x.beginPath(); x.moveTo(-rad * 1.1, -rad * .75); x.lineTo(0, -rad * .75); x.lineTo(rad * 1.1, -rad * .75); x.lineTo(rad * .5, -rad * 1.7); x.lineTo(-rad * .3, -rad * .75); x.stroke();
  x.strokeStyle = '#ff9a3c'; x.beginPath(); x.moveTo(0, -rad * .75); x.lineTo(Math.cos(phase) * rad * .45, -rad * .75 + Math.sin(phase) * rad * .45); x.stroke();
  drawPiou(x, -rad * .1, -rad * 2.3, rad * .85, phase, 0, r.inZone && !r.paused);
  x.restore();
  x.textAlign = 'center'; x.font = `600 ${Math.round(clamp(W * .04, 15, 22))}px Fredoka,system-ui`; x.fillStyle = '#fff';
  x.fillText(`Pente ${(r.cgr || 0).toFixed(1)} % · ${Math.round(r.alt || 0)} m de D+ · ${((r.cv || 0) * 3.6).toFixed(1)} km/h`, W / 2, Math.max(196, ground * .3) - 50);
  gauge(x, W, Math.max(196, ground * .3), r, targetAt(r.t), ['Bon rythme de grimpeur', 'Accroche-toi !', 'Garde des forces pour le sommet']);
  particles(x, dt, bx, yR - rad * 2);
}

function drawRythme(x, W, H, ground, dt) {
  const r = ride, g = targetAt(r.t), tc = g.s.cad, tol = 7 * (TOLW[r.tolw] || 1);
  const lx = W / 2, hitY = ground - 50, topY = 150, lead = 3, col = zoneCol(g.f);
  x.fillStyle = '#ffffff12'; x.beginPath(); x.roundRect(lx - 46, topY - 30, 92, hitY - topY + 80, 46); x.fill();
  x.strokeStyle = col; x.lineWidth = 4; x.shadowColor = col; x.shadowBlur = 16; x.beginPath(); x.arc(lx, hitY, 34, 0, 7); x.stroke(); x.shadowBlur = 0;
  for (const n of r.notes || []) {
    const yy = hitY - (n.t - r.t) / lead * (hitY - topY);
    if (n.res == null) { x.fillStyle = col; x.beginPath(); x.arc(lx, yy, 22, 0, 7); x.fill(); x.fillStyle = '#ffffffaa'; x.beginPath(); x.arc(lx - 6, yy - 6, 7, 0, 7); x.fill(); }
    else { const a = 1 - (r.t - n.t) / 1.2; x.globalAlpha = Math.max(0, a); x.strokeStyle = n.res === 'Raté' ? '#ff5f8a' : '#ffe08a'; x.lineWidth = 3; x.beginPath(); x.arc(lx, hitY, 34 + (1 - a) * 40, 0, 7); x.stroke(); x.globalAlpha = 1; }
  }
  if (r.lastRes && r.t - r.lastResT < .8) { x.textAlign = 'center'; x.font = '700 28px Fredoka,system-ui'; x.fillStyle = r.lastRes === 'Raté' ? '#ff9ab3' : '#ffe08a'; x.fillText(r.lastRes + (r.combo >= 3 ? ' ×' + r.combo : ''), lx, hitY - 60); }
  // cadence : toi contre la cible
  const side = Math.min(W * .22, 160), y0 = topY + 20;
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `600 ${Math.round(clamp(W * .1, 34, 64))}px Fredoka,system-ui`;
  x.fillText(Math.round(r.cad || 0), lx - side - 40, y0 + 40); x.fillText(tc, lx + side + 40, y0 + 40);
  x.font = '500 14px system-ui'; x.fillStyle = '#c9d2ff'; x.fillText('ta cadence', lx - side - 40, y0 + 62); x.fillText(`cible ± ${Math.round(tol)}`, lx + side + 40, y0 + 62);
  const dc = clamp(((r.cad || 0) - tc) / (tol * 3), -1, 1), bh = (hitY - y0 - 120);
  x.fillStyle = '#ffffff22'; x.fillRect(lx - side - 46, y0 + 90, 12, bh);
  x.fillStyle = col; x.fillRect(lx - side - 46, y0 + 90 + bh / 2 - bh / 6, 12, bh / 3);
  x.fillStyle = '#ffb347'; x.fillRect(lx - side - 52, y0 + 90 + bh / 2 - dc * bh / 2 - 3, 24, 6);
}
