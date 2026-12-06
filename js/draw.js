/* ---------- Boucle ---------- */
const effects = { parts: [], flash: 0, shake: 0 };
function step(dt) {
  const d = cur(), r = ride, G = r.G || 4;
  const raw = r.ctrl === 'pow' ? d.p / r.ftp : r.ctrl === 'hr' ? d.hr : d.c;
  // lissage : la puissance instantanée du home trainer saute à chaque coup de pédale ; plus doux hors jeu (≈ 3 s comme Zwift)
  const tau = r.mode === 'jeu' ? 0.7 : 2;
  r.val = r.val == null ? raw : r.val + (raw - r.val) * (1 - Math.exp(-dt / tau));
  r.pw = r.pw == null ? d.p : r.pw + (d.p - r.pw) * (1 - Math.exp(-dt / (tau * .8))); r.cad = d.c; r.hr = d.hr;
  poemStep(r, dt, !r.test && targetAt(r.t).f >= .95); geoStep(r, dt, !r.test && targetAt(r.t).f >= .95); enStep(r, dt, !r.test && targetAt(r.t).f >= .95);
  const moving = d.p >= 15 || d.c >= 20;
  if (!r.paused && r.cd <= 0) { r.still = moving ? 0 : (r.still || 0) + dt; if (r.still > 4) { if (r.test && r.t > 300) return finish(false); pause('auto'); } }
  if (r.paused && (r.pauseWhy === 'auto' || r.pauseWhy === 'back')) { r.moveFor = moving ? (r.moveFor || 0) + dt : 0; if (r.moveFor > 1.5 && (sim.on || ble.status === 'ok')) resume(); }
  if (r.paused) return;
  if (r.cd > 0) { const before = Math.ceil(r.cd); r.cd -= dt; const now = Math.ceil(r.cd); if (now !== before && now > 0) beep(660, .1); if (r.cd <= 0) beep(990, .2); paintCd(); return; }
  if (r.ctrl === 'cad' || calmErg(r)) {
    if (!r.ergRel && moving && d.c < 45) { r.low = (r.low || 0) + dt; if (r.low > 3) { r.ergRel = true; toast('ERG relâché : remonte la cadence'); applyResistance(); } } else r.low = 0;
    if (r.ergRel && d.c > 60) { r.ergRel = false; toast('ERG réactivé'); applyResistance(); }
  }
  if (r.test && r.t > 300) { r.fail = d.c < 55 ? (r.fail || 0) + dt : 0; if (r.fail > 5) return finish(false); }
  r.t += dt;
  const tg = targetAt(r.t); r.inZone = Math.abs(r.val - tg.v) <= tg.tol;
  if (r.inZone) r.st.inz += dt;
  const game = r.mode === 'neutre' ? 'neutre' : gameAt(r);
  if (game !== r.curGame && r.seen && !r.seen.includes(game) && game !== 'neutre') r.seen.push(game);
  if (game !== r.curGame) { if (r.curGame && game !== 'neutre') { toast('Nouveau jeu : ' + GNAME[game]); beep(990, .1); } r.curGame = game; r.rope = 0; }
  const sc0 = r.score;
  if (r.inZone && tg.f >= .9) r.seuilS = (r.seuilS || 0) + dt;
  gameStep(r, game, tg, dt);
  if (r.surp && r.mode === 'jeu') surpriseStep(r, tg, dt);
  if ((game === 'orbite' || game === 'col') && r.inZone) { r.orb = (r.orb || 0) + dt; if (r.orb >= 1) { r.orb -= 1; r.score++; } }
  if (game === 'corde') {
    const below = r.val < tg.v - tg.tol;
    r.rope += (r.inZone ? .12 : below ? -.15 : .05) * dt;
    if (r.rope >= 1) { r.rope = 0; r.score += 20; r.st.g++; r.st.gok++; burst('#ffe08a', 24); beep(880, .08); setTimeout(() => beep(1320, .15), 90); toast('Manche gagnée !'); }
    if (r.rope <= -1) { r.rope = 0; r.st.g++; effects.flash = 1; beep(150, .25, .2); toast('Le corbeau gagne la manche'); }
  }
  const k = Math.floor(r.t / G);
  while (r.lastGate < k) {
    r.lastGate++; const tt = r.lastGate * G; if (!['piou', 'runner', 'col'].includes(game) || tt < 6 || tt > r.total - 2) continue;
    const g = targetAt(tt); r.st.g++;
    if (Math.abs(r.val - g.v) <= g.tol) { r.st.gok++; r.combo++; r.best = Math.max(r.best, r.combo); r.score += 5 * Math.min(r.combo, 5); burst('#ffe08a', 14); beep(880, .07); setTimeout(() => beep(1320, .09), 70); if (game === 'runner') r.jumpT = 0; }
    else if (r.ev && r.ev.k === 'bouclier') { beep(400, .08); }
    else { r.combo = 0; if (game !== 'col') { effects.flash = 1; effects.shake = .4; burst('#ffffff', 10); } beep(150, .18, .2); if (game === 'runner') r.trip = .6; }
  }
  const s2 = Math.floor(r.t * 2);
  while (r.lastStar < s2) {
    r.lastStar++; if (game !== 'piou' || r.lastStar % (G * 2) === 0) continue;
    const g = targetAt(r.lastStar / 2);
    if (Math.abs(r.val - g.v) <= g.tol) { r.collected.add(r.lastStar); r.score++; }
  }
  if (r.ev && r.ev.k === 'pluie' && r.score > sc0) r.score += r.score - sc0;
  r.acc = (r.acc || 0) + dt;
  if (r.acc >= 1) {
    r.acc -= 1; r.samples.push([Math.round(d.p), Math.round(d.c), Math.round(d.hr || 0), Math.round(Date.now() / 1000)]);
    r.gv.push(Math.round((r.val ?? 0) * 100)); r.gsc.push(r.score);
    const nx = r.segs[tg.i + 1];
    if (nx) { const left = Math.ceil(nx.t0 - r.t); if (left >= 1 && left <= 3 && Math.abs(nx.p0 - tg.f) >= .08) beep(left === 1 ? 990 : 660, .08); }
  }
  if (r.t >= r.total) finish(false);
}
setInterval(() => { applyResistance(); if (ride && !ride.paused && Math.floor(ride.t) % 5 === 0) saveSnap(); }, 1000);

/* ---------- Dessin ---------- */
function fit(c) { const dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [x, w, h]; }
const mix = (a, b, f) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], f))).join(',')})`; };
const STARS = Array.from({ length: 70 }, (_, i) => [((i * 97) % 100) / 100, ((i * 57) % 60) / 100, (i % 3) + 1]);
function sky(x, W, H, prog, scroll, ground) {
  const T = theme(), g = x.createLinearGradient(0, 0, 0, ground);
  g.addColorStop(0, mix(T.sky[0], '#0b1030', prog)); g.addColorStop(.6, mix(T.sky[1], '#25306a', prog)); g.addColorStop(1, mix(T.sky[2], '#4a3f8a', prog));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff';
  for (const [sx, sy, r] of STARS) { x.globalAlpha = clamp(prog * 1.4 - .1, 0, .9) * (r / 3); x.fillRect((sx * W - scroll * .02 * r + W * 10) % W, sy * ground, r * .8, r * .8); }
  x.globalAlpha = 1;
  const mx = W * .78, my = lerp(ground * .55, ground * .18, prog);
  x.fillStyle = mix('#ffe7b0', '#f4f1ff', prog); x.shadowColor = '#fff6'; x.shadowBlur = 30; x.beginPath(); x.arc(mx, my, clamp(W * .04, 18, 40), 0, 7); x.fill(); x.shadowBlur = 0;
  const layer = (base, amp, f, sp, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W + 8; px += 8) { const u = (px + scroll * sp) * f; x.lineTo(px, base - amp * (Math.sin(u) * .6 + Math.sin(u * 2.3 + 1) * .3 + Math.sin(u * .37) * .4)); } x.lineTo(W, H); x.fill(); };
  layer(ground - H * .14, H * .08, .006, .15, mix(T.hills[0], '#1d2358', prog));
  layer(ground - H * .05, H * .05, .011, .4, mix(T.hills[1], '#151b48', prog));
  x.fillStyle = mix(T.ground, '#0f1438', prog); x.fillRect(0, ground, W, H - ground);
  x.fillStyle = mix(T.stripe, '#3a4590', prog); for (let px = -((scroll * 1) % 40); px < W; px += 40) x.fillRect(px, ground, 22, 3);
}
function bird(x, bx, by, r, phase, tilt, glow, pal = ['#ffe08a', '#ff9a3c', '#fff1d2', '#8ea2ff'], L = null) {
  x.save(); x.translate(bx, by); x.rotate(tilt);
  if (glow) { x.shadowColor = '#ffd27a'; x.shadowBlur = r * 1.4; }
  const g = x.createRadialGradient(-r * .3, -r * .4, r * .2, 0, 0, r); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
  x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, r * 1.08, r, 0, 0, 7); x.fill(); x.shadowBlur = 0;
  x.fillStyle = L && { jaune: '#ffd84a', tour: '#4cd07d' }[L.maillot] || pal[2]; x.beginPath(); x.ellipse(r * .25, r * .35, r * .55, r * .45, 0, 0, 7); x.fill();
  if (!L || !L.tete || ['cap', 'casque'].includes(L.tete)) x.fillStyle = pal[3], x.beginPath(), x.arc(-r * .05, -r * .15, r * .95, Math.PI * 1.12, Math.PI * 1.72), x.lineTo(-r * .05, -r * .15), x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(r * .45, -r * .2, r * .26, 0, 7); x.fill();
  x.fillStyle = '#1b1640'; x.beginPath(); x.arc(r * .52, -r * .2, r * .13, 0, 7); x.fill();
  x.fillStyle = '#ff6b3d'; x.beginPath(); x.moveTo(r * .9, -r * .05); x.lineTo(r * 1.45, r * .12); x.lineTo(r * .9, r * .3); x.fill();
  if (L) dress(x, r, L);
  x.save(); x.translate(-r * .25, r * .05); x.rotate(Math.sin(phase) * .7 - .2);
  x.fillStyle = L && PLUMES[L.plumes] ? PLUMES[L.plumes][0] : '#ffb347'; x.strokeStyle = '#c86b1c'; x.lineWidth = 2; x.beginPath(); x.ellipse(-r * .3, 0, r * .6, r * .32, 0, 0, 7); x.fill(); x.stroke(); x.restore();
  x.restore();
}
function burst(col, n) { if (!ride) return; for (let i = 0; i < n; i++) effects.parts.push({ x: 0, y: 0, vx: (Math.random() - .4) * 260, vy: (Math.random() - .5) * 260, life: 1, col }); }
let phase = 0, lastBy = null;
function space(x, W, H, scroll, ground) {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05071c'); g.addColorStop(1, '#1d1150');
  x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = '#fff';
  for (const [sx, sy, r] of STARS) { x.globalAlpha = .3 + r * .2; const px = ((sx * W * 3 - scroll * r * .35) % W + W) % W; x.fillRect(px, sy * H * 1.5, r, r); }
  x.globalAlpha = 1;
  const pg = x.createRadialGradient(W * .5, ground + W * 1.2, W * .2, W * .5, ground + W * 1.2, W * 1.3);
  pg.addColorStop(0, '#ff8a4c'); pg.addColorStop(.85, '#6a3bb0'); pg.addColorStop(1, '#8ea2ff');
  x.fillStyle = pg; x.beginPath(); x.arc(W * .5, ground + W * 1.25, W * 1.3, 0, 7); x.fill();
  x.fillStyle = '#ffffff18'; for (let i = 0; i < 6; i++) { const px = ((i * 173 - scroll * .9) % (W + 200) + W + 200) % (W + 200) - 100; x.beginPath(); x.ellipse(px, ground + 30 + (i % 3) * 18, 40, 6, 0, 0, 7); x.fill(); }
}
function rocket(x, bx, by, r, tilt, flame, glow) {
  x.save(); x.translate(bx, by); x.rotate(tilt);
  const fl = r * (0.8 + flame) * (0.85 + Math.random() * .3);
  const fg = x.createLinearGradient(-r * 1.1 - fl, 0, -r * 1.1, 0); fg.addColorStop(0, '#ff5f8a00'); fg.addColorStop(.5, '#ff8a4c'); fg.addColorStop(1, '#ffe08a');
  x.fillStyle = fg; x.beginPath(); x.moveTo(-r * 1.1, -r * .35); x.quadraticCurveTo(-r * 1.1 - fl, 0, -r * 1.1, r * .35); x.fill();
  if (glow) { x.shadowColor = '#8ea2ff'; x.shadowBlur = r * 1.5; }
  x.fillStyle = '#f4f1ff'; x.beginPath(); x.ellipse(0, 0, r * 1.3, r * .55, 0, 0, 7); x.fill(); x.shadowBlur = 0;
  x.fillStyle = '#ff5f8a'; x.beginPath(); x.moveTo(r * .9, -r * .42); x.quadraticCurveTo(r * 1.7, 0, r * .9, r * .42); x.fill();
  x.fillStyle = '#8ea2ff'; for (const sgn of [-1, 1]) { x.beginPath(); x.moveTo(-r * .7, sgn * r * .4); x.lineTo(-r * 1.25, sgn * r * .95); x.lineTo(-r * 1.15, sgn * r * .3); x.fill(); }
  x.fillStyle = '#1b1640'; x.beginPath(); x.arc(r * .3, 0, r * .25, 0, 7); x.fill();
  x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(r * .3, 0, r * .15, 0, 7); x.fill();
  x.restore();
}
function particles(x, dt, bx, by) {
  for (const p of effects.parts) {
    if (!p.rel) { p.x = bx; p.y = by; p.rel = true; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4;
    x.globalAlpha = Math.max(0, p.life); x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, 3, 0, 7); x.fill();
  }
  x.globalAlpha = 1; effects.parts = effects.parts.filter(p => p.life > 0);
}
function drawGame() {
  const c = $('#game'), [x, W, H] = fit(c), r = ride, dt = 1 / 60;
  const ground = H - (H < 520 ? 156 : 212), top = 74, prog = clamp(r.t / r.total, 0, 1);
  const pow = r.ctrl === 'pow', [lo, hi] = rangeOf(r);
  const yOf = v => ground - 14 - clamp((v - lo) / (hi - lo), 0, 1) * (ground - 14 - top);
  const sp = SPEED[r.speed] || SPEED.calme, G = r.G || 4;
  const bx = W * .24, ahead = sp[0], pps = (W - bx) / ahead, back = bx / pps;
  const game = r.mode === 'neutre' ? 'neutre' : gameAt(r);
  if (game === 'orbite') space(x, W, H, r.t * pps, ground); else sky(x, W, H, prog * .9, game === 'corde' ? 0 : r.t * pps, ground);
  if (game === 'neutre') return;
  if (game === 'corde') return drawCorde(x, W, H, ground, dt);
  if (game === 'runner') return drawRunner(x, W, H, ground, dt, bx, pps, back, ahead, G);
  if (game === 'col') return drawCol(x, W, H, ground, dt, bx, pps, back, ahead);
  if (game === 'rythme') return drawRythme(x, W, H, ground, dt);
  if (game === 'piou') {
    const colW = clamp(W * .055, 30, 62);
    for (let s = Math.ceil((r.t - back) * 2) / 2; s <= r.t + ahead; s += .5) {
      if (s < 0 || s > r.total) continue; const key = Math.round(s * 2); if (key % (G * 2) === 0) continue;
      const g = targetAt(s), px = bx + (s - r.t) * pps, py = yOf(g.v);
      if (s <= r.t && r.collected.has(key)) continue;
      x.globalAlpha = s <= r.t ? .25 : .9; x.fillStyle = '#fff3c4'; x.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? 2.6 : 6.5; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.fill();
    }
    x.globalAlpha = 1;
    for (let k = Math.ceil((r.t - back) / G); k * G <= r.t + ahead; k++) {
      const tt = k * G; if (tt < 6 || tt > r.total - 2) continue;
      const g = targetAt(tt), px = bx + (tt - r.t) * pps, yc = yOf(g.v), gap = Math.abs(yOf(g.v + g.tol) - yc) + 6, col = zoneCol(g.f);
      const pillar = (y0, y1, capY) => {
        const gr = x.createLinearGradient(px - colW / 2, 0, px + colW / 2, 0); gr.addColorStop(0, '#ffffff22'); gr.addColorStop(.35, col); gr.addColorStop(1, '#00000055');
        x.fillStyle = gr; x.beginPath(); x.roundRect(px - colW / 2, y0, colW, y1 - y0, 10); x.fill();
        x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 18; x.beginPath(); x.roundRect(px - colW / 2 - 5, capY - 7, colW + 10, 14, 7); x.fill(); x.shadowBlur = 0;
      };
      if (yc - gap > top - 60) pillar(-20, yc - gap, yc - gap);
      pillar(yc + gap, ground + 4, yc + gap);
    }
  } else {
    const st = .25, t0 = Math.floor((r.t - back) / st) * st;
    for (let s = t0; s <= r.t + ahead; s += st) {
      if (s < 0 || s + st > r.total) continue;
      const a = targetAt(s), b2 = targetAt(s + st), x0 = bx + (s - r.t) * pps, x1 = x0 + st * pps, col = zoneCol(a.f);
      x.fillStyle = col; x.globalAlpha = s < r.t ? .12 : .28;
      x.beginPath(); x.moveTo(x0, yOf(a.v + a.tol)); x.lineTo(x1, yOf(b2.v + b2.tol)); x.lineTo(x1, yOf(b2.v - b2.tol)); x.lineTo(x0, yOf(a.v - a.tol)); x.fill();
      x.globalAlpha = s < r.t ? .4 : 1; x.strokeStyle = col; x.lineWidth = 3; x.shadowColor = col; x.shadowBlur = 10;
      x.beginPath(); x.moveTo(x0, yOf(a.v + a.tol)); x.lineTo(x1, yOf(b2.v + b2.tol)); x.moveTo(x0, yOf(a.v - a.tol)); x.lineTo(x1, yOf(b2.v - b2.tol)); x.stroke(); x.shadowBlur = 0;
    }
    x.globalAlpha = 1;
    for (let k = Math.ceil((r.t - back) / G); k * G <= r.t + ahead; k++) {
      const tt = k * G; if (tt < 0 || tt > r.total) continue;
      const g = targetAt(tt), px = bx + (tt - r.t) * pps, yc = yOf(g.v), hh = Math.abs(yOf(g.v + g.tol) - yc) + 8;
      x.strokeStyle = '#ffffffaa'; x.lineWidth = 2; x.beginPath(); x.ellipse(px, yc, hh * .28, hh, 0, 0, 7); x.stroke();
    }
  }
  x.font = '600 12px system-ui'; x.fillStyle = '#ffffffaa'; x.textAlign = 'right';
  for (const v of pow ? [.5, .75, 1, 1.25] : r.ctrl === 'hr' ? [110, 130, 150, 170] : [70, 85, 100, 115]) { const y = yOf(v); x.fillRect(W - 46, y, 40, 1); x.fillText(fmtV(r, v), W - 6, y - 4); }
  const gvv = ghostVal(r);
  if (gvv != null) { x.globalAlpha = .38; if (game === 'piou') bird(x, bx, yOf(gvv), clamp(H * .042, 15, 30), phase + 1, 0, false, GHOST); else rocket(x, bx, yOf(gvv), clamp(H * .042, 15, 30), 0, .3, false); x.globalAlpha = 1; }
  const by = yOf(r.val ?? lo), vy = lastBy == null ? 0 : (by - lastBy) / dt; lastBy = by;
  phase += (Math.max(r.cad || 0, 25) / 60) * Math.PI * 2 * dt;
  const sh = effects.shake > 0 ? Math.sin(performance.now() / 20) * 8 * effects.shake : 0; effects.shake = Math.max(0, effects.shake - dt);
  const rad = clamp(H * .042, 15, 30), glow = r.inZone && !r.paused;
  if (game === 'piou') drawPiou(x, bx + sh, by, rad, phase, clamp(vy * .0015, -.5, .5), glow);
  else rocket(x, bx, by, rad, clamp(vy * .0012, -.4, .4), (r.cad || 0) / 60, glow);
  if (glow && Math.random() < .5) effects.parts.push({ x: bx - rad, y: by + (Math.random() - .5) * rad, vx: -120 - Math.random() * 80, vy: (Math.random() - .5) * 30, life: .7, col: game === 'piou' ? trailCol() : '#8ea2ff', rel: true });
  particles(x, dt, bx, by);
  if (effects.flash > 0) { x.fillStyle = `rgba(255,80,120,${effects.flash * .35})`; x.fillRect(0, 0, W, H); effects.flash = Math.max(0, effects.flash - dt * 2.5); }
  if (game === 'piou' && r.combo >= 2) { x.textAlign = 'left'; x.font = '600 18px Fredoka,system-ui'; x.fillStyle = '#ffe08a'; x.fillText('série ×' + r.combo, bx - rad, by - rad - 12); }
}
const CROW = ['#9aa3d6', '#4b4f8a', '#d9dcf5', '#ff5f8a'];
function drawCorde(x, W, H, ground, dt) {
  const r = ride, g = targetAt(r.t);
  const off = -r.rope * W * .16, cy = ground - 74, rad = clamp(H * .05, 18, 34);
  const lx = W * .24 + off, rx = W * .76 + off;
  // piquet central et lignes de victoire
  x.fillStyle = '#ffffff55'; for (const dx of [-.16, .16]) x.fillRect(W * .5 + dx * W - 1, ground - 70, 2, 70);
  x.fillStyle = '#fff'; x.fillRect(W * .5 - 2, ground - 90, 4, 90);
  // corde
  x.strokeStyle = '#e8c48a'; x.lineWidth = 5; x.beginPath(); x.moveTo(lx + rad, cy); x.quadraticCurveTo(W * .5 + off, cy + 10 + Math.sin(performance.now() / 300) * 3, rx - rad, cy); x.stroke();
  x.fillStyle = '#ff5f8a'; x.beginPath(); x.moveTo(W * .5 + off, cy + 4); x.lineTo(W * .5 + off - 9, cy + 30); x.lineTo(W * .5 + off + 9, cy + 30); x.fill();
  phase += (Math.max(r.cad || 0, 25) / 60) * Math.PI * 2 * dt;
  const glow = r.inZone && !r.paused;
  drawPiou(x, lx, cy - 6, rad, phase, -.15 - (glow ? .1 : 0), glow);
  x.save(); x.translate(rx, cy - 6); x.scale(-1, 1); bird(x, 0, 0, rad, performance.now() / 120, -.15, false, CROW); x.restore();
  x.font = '600 14px Fredoka,system-ui'; x.textAlign = 'center'; x.fillStyle = '#fff';
  x.fillText('Toi', lx, cy + rad + 22); x.fillText('Le corbeau', rx, cy + rad + 22);
  gauge(x, W, Math.max(176, ground * .38), r, g, ['Tu tires !', 'Plus fort !', 'Doucement, garde des forces']);
  particles(x, dt, lx, cy);
  if (effects.flash > 0) { x.fillStyle = `rgba(255,80,120,${effects.flash * .35})`; x.fillRect(0, 0, W, H); effects.flash = Math.max(0, effects.flash - dt * 2.5); }
}
/* Bandeau « à venir » : les 10 prochaines minutes en grand, hauteur = intensité, nom et délai de chaque bloc ;
   en dessous, toute la séance en miniature. */
function drawAhead(c) {
  const [x, W, H] = fit(c), r = ride; x.clearRect(0, 0, W, H);
  const HM = H > 50 ? 7 : 5, H1 = H - HM - 3, win = Math.min(600, r.total), t0 = clamp(r.t - win * .08, 0, Math.max(0, r.total - win)), sx = W / win;
  let lo = 9, hi = 0; for (const s of r.segs) { lo = Math.min(lo, s.p0, s.p1); hi = Math.max(hi, s.p0, s.p1); } // échelle propre à la séance : les écarts sautent aux yeux
  lo = (lo - .08) * (r.adj || 1); hi = Math.max(hi * (r.adj || 1), lo + .3);
  const hOf = f => H1 * (.1 + .9 * clamp((f - lo) / (hi - lo), 0, 1) ** 1.5), X = t => (t - t0) * sx;
  x.fillStyle = '#0b1030b0'; x.beginPath(); x.roundRect(0, 0, W, H1, 8); x.fill();
  x.save(); x.beginPath(); x.roundRect(0, 0, W, H1, 8); x.clip();
  for (const s of r.segs) {
    if (s.t0 > t0 + win || s.t0 + s.dur < t0) continue;
    const st = Math.max(1, s.dur / 40);
    for (let t = 0; t < s.dur; t += st) { const f = lerp(s.p0, s.p1, t / s.dur) * (r.adj || 1), h = hOf(f); x.fillStyle = zoneCol(f); x.globalAlpha = s.t0 + t + st < r.t ? .35 : .92; x.fillRect(X(s.t0 + t), H1 - h, st * sx + .7, h); }
  }
  x.globalAlpha = 1; x.font = `600 ${H > 50 ? 12 : 10}px system-ui,sans-serif`; x.textBaseline = 'top';
  for (const s of r.segs) {
    const a = Math.max(X(s.t0), X(r.t) + 4), b = X(s.t0 + s.dur); if (b - a < 46 || a > W) continue;
    const f = Math.max(s.p0, s.p1) * (r.adj || 1), top = H1 - hOf(f), dt = s.t0 - r.t;
    const lab = s.name + (dt > 0 ? ' · ' + mmss(dt) : ''), y = top > 16 ? top - 14 : top + 3;
    x.fillStyle = top > 16 ? '#fff' : '#1a1430'; x.fillText(lab.length * 6.5 > b - a - 6 ? s.name : lab, a + 4, Math.max(2, y), b - a - 6);
  }
  if (r.base === 'mixte' && r.mix) { x.fillStyle = '#ffd166'; for (const p of r.mix) if (p[2]) x.fillRect(X(p[0]), 0, (p[1] - p[0]) * sx, 3); } // phases de jeu du mode Mixte
  x.fillStyle = '#fff'; x.fillRect(X(r.t) - 1, 0, 3, H1); x.restore();
  // miniature de toute la séance
  const sy = H - HM, sw = W / r.total; x.fillStyle = '#ffffff22'; x.fillRect(0, sy, W, HM);
  for (const s of r.segs) { x.fillStyle = zoneCol(Math.max(s.p0, s.p1)); x.globalAlpha = .8; x.fillRect(s.t0 * sw, sy, s.dur * sw + .5, HM); }
  x.globalAlpha = 1; x.fillStyle = '#0b1030aa'; x.fillRect(0, sy, r.t * sw, HM);
  x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(t0 * sw, sy - .5, win * sw, HM + 1);
}
function drawProfile(c, big) {
  const [x, W, H] = fit(c), r = ride; x.clearRect(0, 0, W, H);
  const mx = 1.4, sx = W / r.total;
  x.fillStyle = '#ffffff10'; x.fillRect(0, 0, W, H);
  for (const s of r.segs) { const st = Math.max(1, s.dur / 30); for (let t = 0; t < s.dur; t += st) { const f = lerp(s.p0, s.p1, t / s.dur), h = clamp(f / mx, 0, 1) * H; x.fillStyle = zoneCol(f); x.globalAlpha = .75; x.fillRect((s.t0 + t) * sx, H - h, st * sx + .6, h); } }
  x.globalAlpha = 1;
  if (big && r.samples.length > 1) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); r.samples.forEach((s, i) => { const y = H - clamp(s[0] / r.ftp / mx, 0, 1) * H; i ? x.lineTo(i * sx, y) : x.moveTo(0, y); }); x.stroke(); }
  x.fillStyle = '#0b1030aa'; x.fillRect(0, 0, r.t * sx, H);
  x.fillStyle = '#fff'; x.fillRect(r.t * sx - 1, 0, 3, H);
}
function paintHud() {
  const r = ride, g = targetAt(r.t), nx = r.segs[g.i + 1], blkLeft = g.s.t0 + g.s.dur - r.t;
  const tgtTxt = r.test ? `ERG ${Math.round(g.f * r.ftp)} W · tiens bon !` : `${fmtV(r, g.v - g.tol).replace(/ \S+$/, '')}–${fmtV(r, g.v + g.tol)}${r.ctrl === 'cad' ? ' · ERG ' + Math.round(g.f * r.ftp) + ' W' : ''}`;
  $('#hblk').innerHTML = `${esc(g.s.name)}<small>${tgtTxt}${nx ? ' · ensuite ' + esc(nx.name) + ' dans ' + mmss(blkLeft) : ''}</small>`;
  const gs = r.ghost && r.ghost.s.length ? r.ghost.s[Math.min(Math.floor(r.t), r.ghost.s.length - 1)] : null, gd = gs == null ? '' : ` · fantôme ${r.score - gs >= 0 ? '+' : ''}${r.score - gs}`;
  $('#hclock').innerHTML = r.test ? `${mmss(r.t)}<small>test FTP</small>` : `${mmss(r.total - r.t)}${r.mode === 'jeu' ? `<small>★ ${r.score}${gd}</small>` : ''}`;
  if (r.mode === 'balade') {
    const [lo, hi] = rangeOf(r), pc = u => clamp((u - lo) / (hi - lo) * 100, 0, 100);
    $('#bband').style.cssText = `left:${pc(g.v - g.tol)}%;width:${pc(g.v + g.tol) - pc(g.v - g.tol)}%;border-color:${zoneCol(g.f)};background:${zoneCol(g.f)}55`;
    $('#bmark').style.left = pc(r.val ?? lo) + '%';
  }
  paintPoem(r); paintGeo(r); paintEn(r);
  const lv = (VIEWS[r.mode] || VIEWS.neutre).live(r); $('#hlive').innerHTML = lv && r.hr ? lv + liveCell(Math.round(r.hr), '♥') : lv;
  if (r.mode === 'neutre') {
    const pow = r.ctrl === 'pow', v = pow ? (r.pw || 0) : r.ctrl === 'hr' ? (r.hr || 0) : (r.cad || 0);
    $('#dblk').textContent = nx ? 'Ensuite : ' + nx.name : 'Dernier bloc';
    $('#dval').innerHTML = `${Math.round(v)}<small>${pow ? ' W' : r.ctrl === 'hr' ? ' bpm' : ' rpm'}</small>`;
    $('#dtgt').textContent = 'Cible ' + tgtTxt;
    const [lo, hi] = rangeOf(r), pc = u => clamp((u - lo) / (hi - lo) * 100, 0, 100);
    const a = g.v - g.tol, b = g.v + g.tol;
    $('#gband').style.cssText = `left:${pc(a)}%;width:${pc(b) - pc(a)}%;border-color:${zoneCol(g.f)};background:${zoneCol(g.f)}44`;
    $('#gmark').style.left = pc(r.val == null ? (pow ? v / r.ftp : v) : r.val) + '%';
    const sm = r.samples, avg = sm.length ? sm.reduce((t, s) => t + s[0], 0) / sm.length : 0;
    $('#dcad').innerHTML = (r.ctrl === 'cad' ? Math.round(r.pw || 0) + ' W' : Math.round(r.cad || 0) + ' rpm') + `<small>${r.ctrl === 'cad' ? 'puissance' : 'cadence'}</small>`;
    $('#dhr').classList.toggle('hide', r.ctrl !== 'hr' && !r.hr); $('#dhr').innerHTML = (r.ctrl === 'hr' ? Math.round(r.pw || 0) + ' W<small>puissance</small>' : Math.round(r.hr || 0) + ' bpm<small>cardio</small>');
    $('#dblkt').innerHTML = mmss(blkLeft) + '<small>fin du bloc</small>';
    $('#davg').innerHTML = Math.round(avg) + ' W<small>moyenne</small>';
    drawProfile($('#dprof'), true);
  } else drawAhead($('#prof'));
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let heroT = 0;
function drawHero(dt) {
  const [x, W, H] = fit($('#hero')); heroT += dt;
  const ground = H - 30; sky(x, W, H, .35, heroT * 60, ground);
  const by = ground * .5 + Math.sin(heroT * 1.3) * ground * .14;
  phase += dt * 9; drawPiou(x, W * .3, by, clamp(H * .07, 18, 30), phase, Math.cos(heroT * 1.3) * .25, true);
  const colW = clamp(W * .055, 26, 56);
  for (let i = 0; i < 4; i++) {
    const px = W - ((heroT * 90 + i * W / 3) % (W + 80)) + 40, yc = ground * .5 + Math.sin(i * 2.1) * ground * .15, gap = ground * .17, col = zoneCol([.7, .85, 1, .6][i]);
    x.fillStyle = col; x.globalAlpha = .9;
    x.beginPath(); x.roundRect(px - colW / 2, -10, colW, yc - gap + 10, 10); x.fill();
    x.beginPath(); x.roundRect(px - colW / 2, yc + gap, colW, ground - yc - gap + 4, 10); x.fill(); x.globalAlpha = 1;
  }
}
let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(.25, (now - lastNow) / 1000); lastNow = now;
  try {
    if (screen === 'ride' && ride) { step(dt); if (ride && ride.base === 'mixte' && !ride.paused) mixStep(ride); if (ride) { (VIEWS[ride.mode] || VIEWS.neutre).draw(dt, ride); drawOverlay(); paintHud(); } paintCd(); }
    else if (screen === 'home') drawHero(dt);
  } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
