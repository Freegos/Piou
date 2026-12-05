/* ---------- Balade 3D : une côte bretonne en relief, générée à l'infini ----------
   Terrain lissé par tronçons de 32 m (grille fixe de 2 m : pas de couture), sentier côtier,
   mer animée avec reflets, ciel dégradé, détails modélisés (arbres, landes, rochers de granit rose,
   maisons, phare, menhirs, bateaux, mouettes). Qualité « Belle » : ombres et antialiasing. */
let THREE = null, W3 = null;
async function loadThree() {
  if (THREE) return THREE;
  try { THREE = await import(new URL('vendor/three.module.min.js', document.baseURI).href); }
  catch { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
  return THREE;
}
const CH = 32, AHEAD = 7, XMIN = -120, XMAX = 160, STEP = 2;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, s = t => t * t * (3 - 2 * t);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return lerp(lerp(a, b, s(xf)), lerp(c, d, s(xf)), s(zf));
}
const fbm = (x, z) => vnoise(x, z) * .55 + vnoise(x * 2.03 + 7, z * 2.03 + 3) * .28 + vnoise(x * 4.1 + 1, z * 4.1 + 9) * .17;
const sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const pathX = z => 16 * Math.sin(z / 90) + 7 * Math.sin(z / 31 + 1);
/* Le relief du chemin suit la séance : on monte pendant les efforts, on redescend en récup.
   Le profil est tracé mètre par mètre devant le cycliste, puis figé (les tronçons restent cohérents). */
const PROF = { h: [7], g: 0, bio: new Map(), plan: null, reset(plan) { this.h = [7]; this.g = 0; this.bio = new Map(); this.plan = plan; } };
const gradeFor = f => f < .6 ? -2.5 : f < .78 ? 1 : f < .9 ? 2.5 : f < 1.02 ? 4 : 6;
function extendProf(toZ) {
  const H = PROF.h;
  while (H.length - 1 < toZ + 2) {
    const z = H.length - 1, y = H[z];
    let gT = gradeFor(PROF.plan ? PROF.plan(z) : .7) + Math.sin(z / 47) * .9 + Math.sin(z / 13) * .3;
    if (y > 160) gT = Math.min(gT, 0); if (y < 4) gT = Math.max(gT, .3);
    PROF.g += (gT - PROF.g) * .04; H.push(y + PROF.g / 100);
  }
}
const pathY = z => { if (z <= 0) return PROF.h[0]; if (z > PROF.h.length - 2) extendProf(z); const i = Math.floor(z); return lerp(PROF.h[i], PROF.h[i + 1], z - i); };
const gradeAt = z => (pathY(z + 6) - pathY(z - 6)) / 12 * 100;
const BIOMES = [
  { k: 'cote', name: 'Côte de granit rose', place: 'Ploumanac’h' },
  { k: 'lande', name: 'Landes et ajoncs', place: 'Cap Fréhel' },
  { k: 'village', name: 'Port de pêche', place: 'Le Conquet' },
  { k: 'plage', name: 'Grande plage', place: 'Plage de la Torche' },
  { k: 'falaise', name: 'Falaises et phare', place: 'Pointe du Raz' },
  { k: 'carnac', name: 'Alignements de menhirs', place: 'Carnac' },
  { k: 'bocage', name: 'Bocage et chemins creux', place: 'Huelgoat' },
];
function biomeAt(z) {
  const seg = Math.floor(z / 300); let b = PROF.bio.get(seg);
  if (!b) {
    b = seg <= 0 ? BIOMES[2] : BIOMES[Math.floor(hash(seg, 77) * BIOMES.length)];
    if ((b.k === 'plage' || b.k === 'village') && pathY(Math.max(0, seg * 300)) > 25) b = BIOMES[hash(seg, 5) < .5 ? 1 : 6]; // en altitude : landes ou bocage
    PROF.bio.set(seg, b);
  }
  return b;
}
const coastX = z => { const k = biomeAt(z).k; return pathX(z) - ({ plage: 30, falaise: 8, village: 16, cote: 11 }[k] || 12) - 5 * (Math.sin(z / 61) + 1) - Math.max(0, pathY(z) - 12) * .35; };
function heightAt(x, z) {
  const px = pathX(z), py = pathY(z), k = biomeAt(z).k, cx = coastX(z), d = x - cx;
  if (Math.abs(x - px) < 2.2) return py;
  let h;
  if (x < px) {
    if (d < 0) return -1.2 - Math.min(1, -d / 30) * 9 - fbm(x / 18, z / 18) * 2.5 + (k === 'cote' ? Math.max(0, fbm(x / 6, z / 6) - .62) * 14 : 0);
    if (k === 'plage' || k === 'village') { const t = d / Math.max(1, px - 2.2 - cx); h = lerp(.25, py, sstep(t * 1.15)) + (fbm(x / 7, z / 7) - .5) * .8 * t; }
    else h = lerp(-1.2, py - 1.2 + (fbm(x / 9, z / 9) - .5) * 3, sstep(d / Math.max(k === 'falaise' ? 1.6 : 3.2, py * (k === 'falaise' ? .12 : .25))));
    const dp = px - x; if (dp < 6) h = lerp(py, h, sstep((dp - 2.2) / 3.8));
    return h;
  }
  const dd = x - px;
  h = py + Math.pow(Math.max(0, dd - 4) / 40, 1.3) * 13 * (.45 + fbm(x / 70, z / 70)) + (fbm(x / 24, z / 24) - .5) * 7 * Math.min(1, (dd - 2.2) / 12);
  if (dd > 55) h += Math.max(0, fbm(x / 110 + 3, z / 110) - .32) * 55 * sstep((dd - 55) / 45);
  if (k === 'bocage' && dd > 3 && dd < 6) h += 1.1; // talus le long du chemin
  if (dd < 6) h = lerp(py, h, sstep((dd - 2.2) / 3.8));
  return h;
}
const WC = {
  grass: 0x5f9a3e, grass2: 0x7cb04c, bocage: 0x4b8433, dry: 0x9a9a58, sand: 0xe6d3a3, wetsand: 0xc9b383, rock: 0x8f8b84, pink: 0xc98c79, dirt: 0x7a5f40,
  heather: 0x8b5a9c, gorse: 0xd9b23a, road: 0xc9b48a, roadEdge: 0x9b8a66, trunk: 0x5d4128, pine: 0x2c5a35, leaf: 0x3f7f34, leaf2: 0x5b8f3a,
  wall: 0xf1ece2, granite: 0xb7b0a3, slate: 0x3a4150, door: 0x2d5fa8, shutter: 0x2f7fb6, win: 0x26324a, red: 0xd94343, lamp: 0xfff0a0, black: 0x23262e,
  menhir: 0xa9a599, hull: 0x2a4f9c, hull2: 0xc44d3a, sail: 0xf6f1e6, hydra: 0x6f8cff, hydra2: 0xe48ac9 };
let PROTO = null;
function protos() {
  if (PROTO) return PROTO;
  const ni = g => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
  const prism = new THREE.CylinderGeometry(1, 1, 1, 3, 1); prism.rotateX(-Math.PI / 2); prism.translate(0, -.25, 0); // pignon : arête en haut, le long de z
  PROTO = {
    box: ni(new THREE.BoxGeometry(1, 1, 1)), cyl: ni(new THREE.CylinderGeometry(.5, .5, 1, 8, 1)), cone: ni(new THREE.ConeGeometry(.5, 1, 7, 1)),
    ico: ni(new THREE.IcosahedronGeometry(.5, 0)), ico1: ni(new THREE.IcosahedronGeometry(.5, 1)), dodec: ni(new THREE.DodecahedronGeometry(.5, 0)),
    prism: ni(prism), sail: ni(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 0, .8, .05, 0, 0, 0, 0, .8, .05, 0, 0, 1, 0], 3))),
  };
  return PROTO;
}
/* un sac de géométries fusionnées : un seul appel de dessin pour tous les objets d'un tronçon */
function Bag() {
  const P = [], N = [], Cc = [], m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    add(g, x, y, z, sx, sy, sz, ry = 0, hex = 0xffffff, tint = .08, rx = 0, rz = 0) {
      e.set(rx, ry, rz); q.setFromEuler(e); m.compose(v.set(x, y, z), q, new THREE.Vector3(sx, sy, sz)); nm.getNormalMatrix(m);
      const p = g.attributes.position.array, n = g.attributes.normal.array; c.setHex(hex);
      const k = 1 - tint / 2 + hash(Math.round(x * 7), Math.round(z * 13 + y)) * tint;
      for (let i = 0; i < p.length; i += 3) {
        v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); P.push(v.x, v.y, v.z);
        v.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        Cc.push(c.r * k, c.g * k, c.b * k);
      }
    },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); return g; },
    get n() { return P.length; },
  };
}
function groundColor(x, z, h, slope) {
  const k = biomeAt(z).k, d = x - coastX(z), n = fbm(x / 9, z / 9), n2 = vnoise(x / 3.3, z / 3.3);
  if (h < -.6) return d > -10 ? WC.wetsand : WC.rock;
  if (slope > .9) return k === 'cote' ? WC.pink : WC.rock;
  if (h < 1.3 && x < pathX(z)) return h < .6 ? WC.wetsand : WC.sand;
  if (slope > .55) return n2 < .5 ? WC.dirt : WC.rock;
  if (k === 'lande') return n < .42 ? (n2 < .45 ? WC.heather : WC.gorse) : n2 < .5 ? WC.dry : WC.grass;
  if (k === 'cote' && d < 14 && n2 < .3) return WC.pink;
  if (h > pathY(z) + 22) return n2 < .5 ? WC.dry : WC.rock;
  if (k === 'bocage') return n2 < .5 ? WC.bocage : WC.grass;
  return n < .5 ? WC.grass : WC.grass2;
}
function buildChunk(ci) {
  const P = protos(), z0 = ci * CH, nx = (XMAX - XMIN) / STEP + 1, nz = CH / STEP + 1;
  const pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), c = new THREE.Color();
  // altitudes calculées une seule fois, avec une bordure pour les normales et le décor
  const GX = nx + 2, GZ = nz + 2, gx0 = XMIN - STEP, gz0 = z0 - STEP, HG = new Float32Array(GX * GZ);
  for (let iz = 0; iz < GZ; iz++) for (let ix = 0; ix < GX; ix++) HG[iz * GX + ix] = heightAt(gx0 + ix * STEP, gz0 + iz * STEP);
  const hg = (ix, iz) => HG[(iz + 1) * GX + ix + 1];
  const gy = (x, z) => {
    const fx = (x - gx0) / STEP, fz = (z - gz0) / STEP; if (fx < 0 || fz < 0 || fx >= GX - 1 || fz >= GZ - 1) return heightAt(x, z);
    const ix = fx | 0, iz = fz | 0, tx = fx - ix, tz = fz - iz, k = iz * GX + ix;
    return lerp(lerp(HG[k], HG[k + 1], tx), lerp(HG[k + GX], HG[k + GX + 1], tx), tz);
  };
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const x = XMIN + ix * STEP, z = z0 + iz * STEP, h = hg(ix, iz), i = (iz * nx + ix) * 3;
    const hx = hg(ix + 1, iz) - hg(ix - 1, iz), hz = hg(ix, iz + 1) - hg(ix, iz - 1);
    const nX = -hx / (2 * STEP), nZ = -hz / (2 * STEP), L = Math.hypot(nX, 1, nZ), slope = Math.hypot(hx, hz) / (2 * STEP);
    pos[i] = x; pos[i + 1] = h; pos[i + 2] = z; nor[i] = nX / L; nor[i + 1] = 1 / L; nor[i + 2] = nZ / L;
    c.setHex(groundColor(x, z, h, slope)); const v = .9 + vnoise(x * .9, z * .9) * .2;
    col[i] = c.r * v; col[i + 1] = c.g * v; col[i + 2] = c.b * v;
  }
  const idx = [];
  for (let iz = 0; iz < nz - 1; iz++) for (let ix = 0; ix < nx - 1; ix++) { const a = iz * nx + ix, b = a + 1, d = a + nx, e = d + 1; idx.push(a, d, b, b, d, e); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setIndex(idx);
  const group = new THREE.Group(), terr = new THREE.Mesh(tg, W3.mat); terr.receiveShadow = true; group.add(terr);
  // le sentier : un ruban de gravier légèrement bombé
  const rp = [], rn = [], rc = [], ri = []; const W = [-2.1, -1.6, 0, 1.6, 2.1];
  for (let z = z0, row = 0; z <= z0 + CH; z += 1, row++) {
    const px = pathX(z), py = pathY(z);
    W.forEach((w, j) => { rp.push(px + w, py + .05 + (Math.abs(w) < 1.7 ? .05 * (1 - Math.abs(w) / 1.7) : 0), z); rn.push(0, 1, 0); c.setHex(Math.abs(w) > 1.7 ? WC.roadEdge : WC.road); const v = .92 + hash(Math.round(px * 3 + j), z) * .14; rc.push(c.r * v, c.g * v, c.b * v); });
    if (row) for (let j = 0; j < W.length - 1; j++) { const a = (row - 1) * W.length + j, b = a + 1, d = a + W.length, e = d + 1; ri.push(a, d, b, b, d, e); }
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('normal', new THREE.Float32BufferAttribute(rn, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.setIndex(ri);
  const road = new THREE.Mesh(rg, W3.mat); road.receiveShadow = true; group.add(road);
  // décor
  const B = Bag();
  const free = (x, z, m = 4.5) => Math.abs(x - pathX(z)) > m && x - coastX(z) > 3;
  const slopeAt = (x, z) => Math.hypot(gy(x + 1, z) - gy(x - 1, z), gy(x, z + 1) - gy(x, z - 1)) / 2;
  const pine = (x, z, s) => { const y = gy(x, z); B.add(P.cyl, x, y + 1.2 * s, z, .35 * s, 2.4 * s, .35 * s, 0, WC.trunk); for (let i = 0; i < 3; i++) B.add(P.cone, x, y + (2.2 + i * 1.3) * s, z, (3 - i * .7) * s, 2.4 * s, (3 - i * .7) * s, hash(x, i) * 3, WC.pine, .15); };
  const tree = (x, z, s) => { const y = gy(x, z); B.add(P.cyl, x, y + 1.3 * s, z, .4 * s, 2.6 * s, .4 * s, 0, WC.trunk); B.add(P.ico1, x, y + 3.4 * s, z, 3.6 * s, 3 * s, 3.6 * s, hash(z, x) * 6, hash(x, z) < .5 ? WC.leaf : WC.leaf2, .2); B.add(P.ico, x + .9 * s, y + 4.2 * s, z - .4 * s, 2.2 * s, 2 * s, 2.2 * s, 1, WC.leaf2, .2); };
  const bush = (x, z, s, hex) => B.add(P.ico1, x, gy(x, z) + .35 * s, z, 1.4 * s, .9 * s, 1.4 * s, hash(x, z) * 6, hex, .2);
  const rock = (x, z, s, hex) => B.add(P.dodec, x, gy(x, z) + .2 * s, z, 1.6 * s * (.8 + hash(x, 3) * .5), 1.1 * s * (.7 + hash(z, 5) * .6), 1.5 * s, hash(x, z) * 6, hex, .18, hash(z, 1) * .5, hash(x, 2) * .5);
  for (let z = z0; z < z0 + CH; z += 2) {
    const k = biomeAt(z).k, px = pathX(z), cx = coastX(z);
    for (let x = XMIN + 1; x < XMAX; x += 2) {
      const n = hash(x * 3 + 1, z * 7 + 2), jx = x + (hash(x, z * 3) - .5) * 1.6, jz = z + (hash(z, x * 3) - .5) * 1.6;
      if (!free(jx, jz)) continue;
      const dd = jx - px, d = jx - cx, sl = slopeAt(jx, jz);
      if (d < 8 && (k === 'cote' || k === 'falaise') && n < .07) { rock(jx, jz, 1 + hash(z, x) * (k === 'cote' ? 2.2 : 1.2), k === 'cote' ? WC.pink : WC.rock); continue; }
      if (sl > .7) { if (n < .03) rock(jx, jz, 1, WC.rock); continue; }
      if (k === 'lande') { if (n < .09) bush(jx, jz, .7 + hash(x, z) * .6, hash(z, x) < .55 ? WC.gorse : WC.heather); else if (n > .996 && dd > 8) pine(jx, jz, .8); continue; }
      if (k === 'plage' && dd < 0) continue;
      const dens = k === 'bocage' ? .045 : k === 'village' ? .012 : k === 'carnac' ? .008 : .02;
      if (dd > 7 && n < dens) { hash(x, z * 5) < (k === 'cote' ? .6 : .35) ? pine(jx, jz, .8 + hash(z, x) * .5) : tree(jx, jz, .8 + hash(z, x) * .5); continue; }
      if (dd > 5 && n > .985) bush(jx, jz, .6, WC.gorse);
    }
    // maisons de pêcheurs en granite, volets bleus, toit d'ardoise, hortensias
    if ((k === 'village' && z % 14 === 0) || (k === 'bocage' && z % 90 === 0)) for (const side of [-1, 1]) {
      if (hash(z, side + 9) < .25) continue;
      const hx = px + side * (9 + hash(z, side) * 5), w = 6 + hash(z, 3) * 2, dpt = 5, y = gy(hx, z) - .3, white = hash(z, side + 4) < .55, ry = side < 0 ? Math.PI : 0;
      if (!free(hx, z, 6) || slopeAt(hx, z) > .45) continue;
      B.add(P.box, hx, y + 1.7, z, dpt, 3.4, w, 0, white ? WC.wall : WC.granite, .06);
      B.add(P.prism, hx, y + 4.15, z, dpt / 1.45, 1.6, w + .5, 0, WC.slate, .08);
      for (const cz of [-w / 2 + .3, w / 2 - .3]) B.add(P.box, hx, y + 4.6, z + cz, .8, 2.2, .7, 0, white ? WC.wall : WC.granite);
      const fx = hx - side * (dpt / 2 + .02);
      B.add(P.box, fx, y + 1, z, .12, 2, 1, 0, WC.door);
      for (const wz of [-w / 4 - .3, w / 4 + .3]) { B.add(P.box, fx, y + 2.3, z + wz, .1, 1, .8, 0, WC.win); B.add(P.box, fx, y + 2.3, z + wz - .6, .14, 1.05, .35, 0, WC.shutter); B.add(P.box, fx, y + 2.3, z + wz + .6, .14, 1.05, .35, 0, WC.shutter); }
      for (let i = 0; i < 3; i++) bush(fx - side * 1.5, z - w / 2 + i * w / 2, .7, hash(z, i) < .5 ? WC.hydra : WC.hydra2);
    }
    // phare rayé sur la pointe
    if (k === 'falaise' && z % 300 === 150) {
      const lx = cx + 6, y = gy(lx, z) - .5;
      for (let i = 0; i < 7; i++) B.add(P.cyl, lx, y + 1.2 + i * 2.4, z, 3.2 - i * .12, 2.4, 3.2 - i * .12, 0, i % 2 ? WC.red : WC.wall, .04);
      B.add(P.cyl, lx, y + 18.4, z, 4, .4, 4, 0, WC.black); B.add(P.cyl, lx, y + 19.6, z, 2, 2.2, 2, 0, WC.lamp, 0); B.add(P.cone, lx, y + 21.4, z, 2.6, 1.6, 2.6, 0, WC.black);
      B.add(P.box, lx + 4, y + 1.4, z, 4, 2.8, 5, 0, WC.wall); B.add(P.prism, lx + 4, y + 3.3, z, 2.8, 1.1, 5.4, 0, WC.slate);
    }
    // alignements de Carnac
    if (k === 'carnac' && z % 4 === 0) for (let row = 0; row < 6; row++) {
      const mx = px + 9 + row * 5 + (hash(z, row) - .5) * 1.5, ht = 1.6 + hash(z, row * 3) * 2.6 - row * .15;
      if (free(mx, z)) B.add(P.box, mx, gy(mx, z) + ht / 2 - .2, z, .9 + hash(row, z) * .4, ht, .7, hash(z, row + 7) * .6, WC.menhir, .15, (hash(row, z * 3) - .5) * .12, (hash(z, row * 5) - .5) * .12);
    }
    // murets de pierres sèches le long du chemin
    if (k === 'bocage' || k === 'village') for (const side of [-1, 1]) { const wx = px + side * 3.4; if (hash(z, side) < .85 && Math.abs(wx - pathX(z)) > 3) B.add(P.box, wx, gy(wx, z) + .35, z + 1, .7, .7, 2.05, 0, WC.granite, .2); }
    // bateaux au mouillage
    if (z % 40 === 8 && hash(z, 3) < .75) {
      const bx = cx - 14 - hash(z, 4) * 40, s = .8 + hash(z, 6) * .6, red = hash(z, 9) < .4;
      B.add(P.box, bx, .05, z, 1.8 * s, .9 * s, 5 * s, .2, red ? WC.hull2 : WC.hull); B.add(P.prism, bx, .1, z + 2.6 * s, .9 * s, .9 * s, 1.2 * s, .2, red ? WC.hull2 : WC.hull);
      B.add(P.box, bx, .62 * s, z - .5 * s, 1.2 * s, .7 * s, 1.6 * s, .2, WC.wall); B.add(P.cyl, bx, 3 * s, z + .8 * s, .12, 5 * s, .12, 0, WC.trunk);
      B.add(P.sail, bx + .05, .9 * s, z + .9 * s, 1, 4.5 * s, 3 * s, Math.PI / 2 + .2, WC.sail, 0);
    }
  }
  if (B.n) { const props = new THREE.Mesh(B.geo(), W3.mat2); props.castShadow = W3.hq; props.receiveShadow = W3.hq; group.add(props); }
  return group;
}
function makeWaterNormals() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S);
  const h = (i, j) => Math.sin((i / S) * Math.PI * 2 * 3) + Math.sin((j / S) * Math.PI * 2 * 5 + 1) * .7 + Math.sin(((i + j) / S) * Math.PI * 2 * 4) * .5 + Math.sin(((i - 2 * j) / S) * Math.PI * 2 * 2) * .6;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = h(i + 1, j) - h(i - 1, j), dy = h(i, j + 1) - h(i, j - 1), L = Math.hypot(dx * .3, dy * .3, 1), k = (j * S + i) * 4;
    im.data[k] = (-dx * .3 / L * .5 + .5) * 255; im.data[k + 1] = (-dy * .3 / L * .5 + .5) * 255; im.data[k + 2] = (1 / L * .5 + .5) * 255; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); return t;
}
function cloudTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  for (let i = 0; i < 9; i++) { const cx = 30 + Math.random() * 68, cy = 50 + Math.random() * 30, r = 18 + Math.random() * 22, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
  return new THREE.CanvasTexture(cv);
}
function worldBuild() {
  const cv = $('#world'), hq = prefs.q3d === 'belle';
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: hq, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hq ? 2 : 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = hq; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .2, 420);
  scene.fog = new THREE.Fog(0xcfe3ee, 90, 360);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a5a32, 1.1), sun = new THREE.DirectionalLight(0xfff0d8, 2.4);
  if (hq) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 300; sun.shadow.bias = -.0008; sun.shadow.normalBias = .4; }
  scene.add(hemi, sun, sun.target);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), mat2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const nmap = makeWaterNormals();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshPhongMaterial({ color: 0x1d6e98, specular: 0xfff4d6, shininess: 90, normalMap: nmap, normalScale: new THREE.Vector2(.55, .55), transparent: true, opacity: .9 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -.25; water.receiveShadow = hq; scene.add(water);
  // ciel : un dôme dégradé avec le halo du soleil
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, .3, 1) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 top, hor, sunC, sunD; varying vec3 vD; void main(){ float h = clamp(vD.y*1.6,0.,1.); vec3 c = mix(hor, top, pow(h,.6)); float s = max(dot(normalize(vD), normalize(sunD)),0.); c += sunC*(pow(s,600.)*3.+pow(s,12.)*.35); gl_FragColor = vec4(c,1.); }' }));
  scene.add(sky);
  const ctex = cloudTexture(), clouds = new THREE.Group();
  for (let i = 0; i < 22; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex, transparent: true, opacity: .85, fog: false, depthWrite: false })); s.position.set((hash(i, 1) - .5) * 500, 55 + hash(i, 2) * 40, hash(i, 3) * 420); s.scale.set(60 + hash(i, 4) * 70, 24 + hash(i, 5) * 20, 1); clouds.add(s); }
  scene.add(clouds);
  // mouettes : deux ailes qui battent
  const gulls = [];
  const gg = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.9, .1, -.2, -.1, 0, .3, 0, 0, 0, .1, 0, .3, .9, .1, -.2], 3));
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: 0xf8f8f4, side: THREE.DoubleSide })); m.scale.setScalar(1.3); scene.add(m); gulls.push({ m, a: hash(i, 8) * 6, r: 12 + hash(i, 9) * 18, h: 14 + hash(i, 7) * 10, s: .3 + hash(i, 6) * .3 }); }
  return { renderer, scene, camera, mat, mat2, water, nmap, sky, skyU, clouds, gulls, hemi, sun, hq, chunks: new Map(), v: 0, place: '' };
}
async function worldStart() {
  await loadThree();
  if (W3 && W3.hq !== (prefs.q3d === 'belle')) { for (const [, g] of W3.chunks) W3.scene.remove(g); W3.renderer.dispose(); W3 = null; }
  if (!W3) W3 = worldBuild();
  if (ride && W3.rid !== ride.started) { // nouvelle séance : nouveau relief, tracé d'après le programme
    for (const [, g] of W3.chunks) { W3.scene.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); } W3.chunks.clear();
    W3.rid = ride.started; W3.v = 0; W3.place = '';
    const r = ride; PROF.reset(z => { if (!r.segs || !r.total) return .7; const t = r.t + (z - (r.dist || 0) - 10) / Math.max(W3.v, 5); return targetAt(clamp(t, 0, r.total - 1)).f / (r.adj || 1); });
  }
  W3.on = true; worldResize();
}
function worldStop() { if (W3) W3.on = false; }
/* Qualité automatique : si l'image rame, on allège par paliers (définition, ombres, distance de vue). */
function worldPerf(dt) {
  const q = W3.perf || (W3.perf = { t: 0, n: 0, lvl: 0, wait: 8 });
  q.t += dt; q.n++; if (q.t < 4) return;
  const fps = q.lastFps = q.n / q.t, busy = (q.b || 0) > 6; q.t = 0; q.n = 0; q.b = 0; // fenêtre où l'on a construit beaucoup de terrain : pas représentative
  if (q.wait > 0 || busy) { q.wait -= 4; return; }
  if (fps >= 40 || q.lvl >= 3) return;
  q.lvl++; q.wait = 4;
  if (q.lvl === 1) W3.renderer.setPixelRatio(1);
  if (q.lvl === 2 && W3.hq) { W3.renderer.shadowMap.enabled = false; W3.sun.castShadow = false; W3.mat.needsUpdate = W3.mat2.needsUpdate = true; W3.water.material.needsUpdate = true; }
  if (q.lvl === 3) { W3.renderer.setPixelRatio(.75); W3.camera.far = 260; W3.scene.fog.far = 240; W3.sky.scale.setScalar(.6); }
  worldResize(); if (q.lvl >= 2) toast('3D allégée pour rester fluide');
}
function worldResize() {
  if (!W3) return; const cv = $('#world'), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return; W3.renderer.setSize(w, h, false); W3.camera.aspect = w / h; W3.camera.fov = w < h ? 80 : 60; W3.camera.updateProjectionMatrix();
}
const tmpC = () => new THREE.Color();
function worldFrame(dt, r) {
  if (!W3 || !W3.on) return;
  worldPerf(dt);
  const target = r.paused || r.cd > 0 ? 0 : speedFor(r.pw || 0, clamp(gradeAt(r.dist + 10), -6, 10));
  W3.v += (target - W3.v) * Math.min(1, dt * 1.5);
  r.dist = (r.dist || 0) + W3.v * dt; const z = r.dist + 10;
  const ci0 = Math.floor(z / CH) - 1, ci1 = ci0 + AHEAD + 1;
  let built = 0;
  for (let ci = ci0; ci <= ci1; ci++) if (!W3.chunks.has(ci) && built < 1) { const g = buildChunk(ci); W3.scene.add(g); W3.chunks.set(ci, g); built++; if (W3.perf) W3.perf.b = (W3.perf.b || 0) + 1; }
  for (const [ci, g] of W3.chunks) if (ci < ci0 - 1 || ci > ci1 + 1) { W3.scene.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); W3.chunks.delete(ci); }
  // caméra à hauteur d'yeux de cycliste, légère inclinaison dans les virages
  const now = performance.now() / 1000, bob = Math.sin(now * Math.max(r.cad || 0, 1) / 60 * Math.PI * 2) * .035 * Math.min(W3.v / 6, 1);
  const px = pathX(z), py = pathY(z), cam = W3.camera;
  cam.position.set(px, py + 1.75 + bob, z);
  cam.up.set(-(pathX(z + 6) - 2 * px + pathX(z - 6)) * .02, 1, 0);
  cam.lookAt(pathX(z + 14) - 3, pathY(z + 14) + 1.2, z + 14);
  // de l'après-midi au coucher de soleil au fil de la séance
  const prog = clamp(r.t / r.total, 0, 1), elev = lerp(.55, .08, prog), sd = new THREE.Vector3(lerp(-.8, -.45, prog), elev, lerp(-.25, .9, sstep(prog))).normalize();
  W3.skyU.sunD.value.copy(sd);
  W3.skyU.top.value.setHex(0x3f78c4).lerp(tmpC().setHex(0x3a4f9a), prog * .8);
  W3.skyU.hor.value.setHex(0xcfe3ee).lerp(tmpC().setHex(0xf6b98a), prog * .9);
  W3.skyU.sunC.value.setHex(0xfff2cf).lerp(tmpC().setHex(0xff9a50), prog);
  W3.scene.fog.color.copy(W3.skyU.hor.value);
  W3.sun.color.setHex(0xfff0d8).lerp(tmpC().setHex(0xffa860), prog); W3.sun.intensity = 2.4 - prog * .9; W3.hemi.intensity = 1.1 - prog * .35;
  W3.sun.position.set(px + sd.x * 120, sd.y * 120 + py, z + sd.z * 120); W3.sun.target.position.set(px, py, z + 30);
  W3.sky.position.copy(cam.position);
  W3.water.position.set(px, -.25, z + 150); W3.nmap.offset.set(now * .006, now * .011);
  W3.water.material.color.setHex(0x1d6e98).lerp(tmpC().setHex(0x9a6a6a), prog * .3);
  W3.clouds.position.set(px, py * .6, z - 160 + (now * 1.2) % 60);
  for (const g of W3.gulls) { g.a += dt * g.s; const gx = coastX(z + 40) - 10 + Math.cos(g.a) * g.r, gz = z + 45 + Math.sin(g.a) * g.r; g.m.position.set(gx, py * .7 + g.h + Math.sin(now * 1.3 + g.r) * 1.5, gz); g.m.rotation.y = -g.a; g.m.scale.y = 1.3 * (.4 + Math.abs(Math.sin(now * 6 + g.r)) * .9); }
  const bio = biomeAt(z + 60);
  if (bio.place !== W3.place) { if (W3.place) toast(`Vers ${bio.place} · ${bio.name}`); W3.place = bio.place; }
  W3.renderer.render(W3.scene, cam);
}
