/* ---------- Plans intégrés : 6 thèmes, 6 semaines, 2 séances par semaine ----------
   Chaque semaine : une séance courte (25 min) et une longue (45 min), raccourcissables ou rallongeables
   par pas de 5 min ; la semaine 4 est allégée. Chaque séance construit son corps (hors échauffement et
   retour au calme) pour la durée choisie : les blocs se répètent tant qu'il y a de la place. */
const SHORT_MIN = 25, LONG_MIN = 45, MIN_RANGE = { false: [15, 35], true: [30, 60] };
const sess = (long, n, d, b) => ({ long, n, d, b });
const prog3 = (M, parts) => { let used = 0; return parts.map(([name, f, p, cad], i) => { const dur = i === parts.length - 1 ? M - used : Math.round(M * f); used += dur; return C(name, dur, p, cad); }); };
const BUILTIN_PLANS = [
  { id: 'reprise', name: 'Reprise', desc: 'Revenir en douceur après une pause : de l’endurance aux premières minutes au seuil.', s: [
    sess(false, 'Remise en jambes', 'Endurance douce et souplesse', M => pack(M, () => [C('Endurance', 240, .64, 88), C('Souplesse', 60, .64, 100)], 0)),
    sess(true, 'Endurance et réveils', 'Endurance, une minute plus vive toutes les 7 min', M => pack(M, () => [C('Endurance', 360, .66, 88), C('Réveil', 60, .8, 95)], 0)),
    sess(false, 'Vélocité', 'Moulinez : 30 s à haute cadence', M => pack(M, () => [C('Endurance', 150, .66, 88), C('Vélocité', 30, .72, 108)], 0)),
    sess(true, 'Premiers tempos', 'Blocs de 5 min à 78 %', M => pack(M, () => [C('Tempo léger', 300, .78, 90)], 180)),
    sess(false, 'Blocs de 3 min', 'Tempo à 82 %, 2 min de récup', M => pack(M, () => [C('Tempo', 180, .82, 90)], 120)),
    sess(true, 'Tempo long', 'Blocs de 8 min à 80 %', M => pack(M, () => [C('Tempo', 480, .8, 90)], 240)),
    sess(false, 'Semaine légère : balade', 'Endurance tranquille', M => [C('Endurance', M, .65, 88)]),
    sess(true, 'Semaine légère : vélocité', 'Endurance et petites accélérations de cadence', M => pack(M, () => [C('Endurance', 220, .66, 88), C('Vélocité', 20, .72, 110)], 0)),
    sess(false, 'Un cran plus haut', 'Blocs de 3 min à 86 %', M => pack(M, () => [C('Tempo +', 180, .86, 90)], 120)),
    sess(true, 'Deux longs tempos', 'Blocs de 12 min à 83 %', M => pack(M, () => [C('Tempo', 720, .83, 90)], 300)),
    sess(false, 'Premières minutes au seuil', '1 min à 95 %, 2 min de récup', M => pack(M, () => [C('Seuil', 60, .95, 92)], 120)),
    sess(true, 'Bilan : sweet spot', 'Blocs de 10 min à 88 %', M => pack(M, () => [C('Sweet spot', 600, .88, 90)], 300)),
  ] },
  { id: 'mixte', name: 'Mixte', desc: 'Un peu de tout, chaque séance différente : escaliers, 30/30, pyramides, over-under.', s: [
    sess(false, 'Escaliers', '75, 85 puis 95 %', M => pack(M, MOTIFS.escalier, 120)),
    sess(true, 'Tempo et sprints', '6 min de tempo puis 3 sprints', M => pack(M, () => [C('Tempo', 360, .83, 90), ...rep(3, [C('Sprint', 15, 1.4, 105), C('Roue libre', 45, .55, 85)])], 120)),
    sess(false, '30/30', '8 × (30 s fort, 30 s facile)', M => pack(M, () => rep(8, [C('Fort', 30, 1.15, 100), C('Facile', 30, .55, 85)]), 180)),
    sess(true, 'Over-under', '2 min sous le seuil, 1 min au-dessus', M => pack(M, () => rep(3, [C('Under', 120, .92, 90), C('Over', 60, 1.05, 95)]), 180)),
    sess(false, 'Pyramide', '1-2-3-2-1 min à 102 %', M => pack(M, () => [1, 2, 3, 2, 1].flatMap(m => [C(`Pyramide ${m} min`, m * 60, 1.02, 95), C('Récup', m * 30 + 30, .55, 85)]), 120)),
    sess(true, 'Sweet spot et vagues', '8 min à 90 % puis vagues', M => pack(M, () => [C('Sweet spot', 480, .9, 90), ...MOTIFS.vagues()], 180)),
    sess(false, 'Semaine légère : croisière', 'Croisière sans forcer', M => [C('Croisière', M, .68, 88)]),
    sess(true, 'Semaine légère : jeu libre', 'Croisière et petits tempos', M => pack(M, () => [C('Croisière', 300, .68, 88), C('Tempo', 120, .8, 90)], 0)),
    sess(false, '40/20', '6 × (40 s fort, 20 s facile)', M => pack(M, () => rep(6, [C('Fort', 40, 1.12, 100), C('Facile', 20, .55, 85)]), 180)),
    sess(true, 'Seuil en blocs de 8 min', '96 %, 4 min de récup', M => pack(M, () => [C('Seuil', 480, .96, 90)], 240)),
    sess(false, 'Mix explosif', 'Escaliers, sprints et vagues', M => pack(M, () => [...MOTIFS.escalier(), ...MOTIFS.sprints(), ...MOTIFS.vagues()], 120)),
    sess(true, 'Grand mix', 'Tempo, escaliers, seuil et sprints', M => pack(M, () => [...MOTIFS.tempo(), ...MOTIFS.escalier(), ...MOTIFS.seuil(), ...MOTIFS.sprints()], 120)),
  ] },
  { id: 'cote', name: 'Spécial côte', desc: 'Pédaler en force : basse cadence, longues montées, attaques, jusqu’au grand col.', s: [
    sess(false, 'Force en côte', '3 min à 85 %, cadence 70', M => pack(M, () => [C('Côte', 180, .85, 70)], 120)),
    sess(true, 'Longues montées', '10 min à 84 %, cadence 75', M => pack(M, () => [C('Montée', 600, .84, 75)], 240)),
    sess(false, 'Côtes de 4 min', '90 %, cadence 72', M => pack(M, () => [C('Côte', 240, .9, 72)], 120)),
    sess(true, 'Deux cols', '15 min à 86 %', M => pack(M, () => [C('Col', 900, .86, 75)], 300)),
    sess(false, 'Rampes en danseuse', '90 s assis, 30 s en danseuse', M => pack(M, () => [C('Rampe assis', 90, .95, 70), C('Rampe en danseuse', 30, 1.1, 65)], 120)),
    sess(true, 'Col et attaques', '10 min de col, puis 3 attaques', M => pack(M, () => [C('Col', 600, .88, 75), ...rep(3, [C('Attaque', 20, 1.25, 95), C('Relance', 40, .85, 80)])], 240)),
    sess(false, 'Semaine légère : cadence', 'Endurance et faux plats', M => pack(M, () => [C('Endurance', 180, .65, 90), C('Faux plat', 60, .75, 75)], 0)),
    sess(true, 'Semaine légère : vallonné', 'Plat et petites bosses', M => pack(M, () => [C('Plat', 240, .65, 90), C('Bosse', 120, .8, 75)], 0)),
    sess(false, 'Over-under en côte', 'Sous et au-dessus du seuil, cadence 70', M => pack(M, () => rep(3, [C('Under', 120, .93, 72), C('Over', 60, 1.06, 70)]), 180)),
    sess(true, 'Le col long', '20 min à 90 %', M => pack(M, () => [C('Col long', 1200, .9, 75)], 300)),
    sess(false, 'Côtes au seuil', '4 min à 100 %', M => pack(M, () => [C('Côte au seuil', 240, 1.0, 72)], 150)),
    sess(true, 'Le grand col', 'Lacets de plus en plus raides, de 80 à 98 %', M => { const n = Math.max(3, Math.floor(M / 300)); return Array.from({ length: n }, (_, i) => C(`Lacet ${i + 1}/${n}`, i === n - 1 ? M - Math.floor(M / n) * (n - 1) : Math.floor(M / n), .8 + .18 * i / (n - 1), 75)); }),
  ] },
  { id: 'endu', name: 'Spécial endurance', desc: 'Zone 2 et cadence pour construire le moteur sans se cramer, avec un peu de tempo.', s: [
    sess(false, 'Zone 2', 'Régulier à 66 %', M => [C('Zone 2', M, .66, 88)]),
    sess(true, 'Zone 2 longue', 'Régulier à 67 %', M => [C('Zone 2', M, .67, 88)]),
    sess(false, 'Cadences', 'Zone 2 à 85, 95 puis 105 tr/min', M => pack(M, () => [C('Zone 2', 180, .66, 85), C('Cadence 95', 60, .66, 95), C('Cadence 105', 60, .66, 105)], 0)),
    sess(true, 'Zone 2 et tempo', '10 min de zone 2, 3 min de tempo', M => pack(M, () => [C('Zone 2', 600, .67, 88), C('Tempo', 180, .8, 90)], 0)),
    sess(false, 'Zone 2 haute', 'Régulier à 72 %', M => [C('Zone 2 haute', M, .72, 88)]),
    sess(true, 'Endurance progressive', 'De 65 à 80 %', M => prog3(M, [['Zone 2', .4, .65, 88], ['Zone 2 haute', .35, .72, 88], ['Tempo', 0, .8, 90]])),
    sess(false, 'Semaine légère', 'Balade à 62 %', M => [C('Balade', M, .62, 90)]),
    sess(true, 'Semaine légère : longue et douce', 'Balade à 64 %', M => [C('Balade', M, .64, 88)]),
    sess(false, 'Vélocité', 'Zone 2 et 30 s à 115 tr/min', M => pack(M, () => [C('Zone 2', 120, .68, 88), C('Vélocité', 30, .7, 115)], 0)),
    sess(true, 'Long tempo', '5 min de zone 2, 10 min de tempo', M => pack(M, () => [C('Zone 2', 300, .68, 88), C('Tempo', 600, .8, 90)], 0)),
    sess(false, 'Zone 2 et accélérations', '20 s vives toutes les 4 min', M => pack(M, () => [C('Zone 2', 220, .7, 88), C('Accélération', 20, 1.1, 100)], 0)),
    sess(true, 'La grande sortie', 'Zone 2 puis tempo final', M => prog3(M, [['Zone 2', .6, .7, 88], ['Tempo final', 0, .82, 90]])),
  ] },
  { id: 'sprint', name: 'Sprint', desc: 'Explosivité : sprints courts, départs arrêtés, 30/30, Tabata et emballage final.', s: [
    sess(false, 'Sprints courts', '10 s à fond, 2 min de récup', M => pack(M, () => [C('Sprint', 10, 1.6, 110), C('Récup', 110, .55, 85)], 0)),
    sess(true, 'Endurance et sprints', 'Un sprint toutes les 7 min', M => pack(M, () => [C('Endurance', 300, .68, 88), C('Sprint', 12, 1.6, 110), C('Récup', 108, .58, 85)], 0)),
    sess(false, 'Départs arrêtés', '15 s en grosse vitesse, cadence basse', M => pack(M, () => [C('Départ arrêté', 15, 1.7, 80), C('Récup', 105, .55, 85)], 0)),
    sess(true, '30/30', '8 × (30 s fort, 30 s facile)', M => pack(M, () => rep(8, [C('Fort', 30, 1.2, 105), C('Facile', 30, .55, 85)]), 240)),
    sess(false, 'Sprints de 20 s', '20 s à fond, 100 s de récup', M => pack(M, () => [C('Sprint', 20, 1.5, 110), C('Récup', 100, .55, 85)], 0)),
    sess(true, '40/20 et sprints', 'Une série de 40/20, puis 3 sprints', M => pack(M, () => [...rep(6, [C('Fort', 40, 1.15, 100), C('Facile', 20, .55, 85)]), C('Récup', 120, .55, 85), ...rep(3, [C('Sprint', 15, 1.6, 110), C('Roue libre', 45, .5, 85)])], 180)),
    sess(false, 'Semaine légère : vélocité', 'Endurance et moulinage', M => pack(M, () => [C('Endurance', 150, .65, 90), C('Vélocité', 30, .7, 115)], 0)),
    sess(true, 'Semaine légère : quelques sprints', 'Un sprint toutes les 8 min', M => pack(M, () => [C('Endurance', 420, .66, 88), C('Sprint', 10, 1.5, 110), C('Roue libre', 50, .55, 85)], 0)),
    sess(false, 'Tabata', '8 × (20 s à fond, 10 s)', M => pack(M, () => rep(8, [C('À fond', 20, 1.7, 110), C('Souffle', 10, .5, 85)]), 240)),
    sess(true, 'Sprints longs', '30 s à fond, 2 min 30 de récup', M => pack(M, () => [C('Sprint long', 30, 1.4, 105), C('Récup', 150, .55, 85)], 0)),
    sess(false, 'Sprints en série', '3 sprints de 15 s rapprochés', M => pack(M, () => rep(3, [C('Sprint', 15, 1.7, 110), C('Roue libre', 45, .5, 85)]), 180)),
    sess(true, 'Finale', 'Peloton, emballage, sprint final', M => pack(M, () => [C('Peloton', 300, .78, 92), C('Emballage', 30, 1.2, 100), C('Sprint final', 15, 1.8, 115), C('Récup', 135, .55, 85)], 0)),
  ] },
  { id: 'pro', name: 'Comme un pro', desc: 'Les classiques des pros : sweet spot, VO2 en 3 min, 30/15, seuil 2 × 15, contre-la-montre.', s: [
    sess(false, 'Sweet spot 2 × 6 min', '90 %, 3 min de récup', M => pack(M, () => [C('Sweet spot', 360, .9, 90)], 180)),
    sess(true, 'Sweet spot 3 × 10 min', '90 %, 4 min de récup', M => pack(M, () => [C('Sweet spot', 600, .9, 90)], 240)),
    sess(false, 'VO2 4 × 3 min', '110 %, 3 min de récup', M => pack(M, () => [C('VO2', 180, 1.1, 95)], 180)),
    sess(true, 'Seuil 2 × 12 min', '96 %, 5 min de récup', M => pack(M, () => [C('Seuil', 720, .96, 90)], 300)),
    sess(false, '30/15', '10 × (30 s à 120 %, 15 s facile)', M => pack(M, () => rep(10, [C('30 s fort', 30, 1.2, 100), C('15 s facile', 15, .55, 85)]), 180)),
    sess(true, 'Tempo avec relances', '4 min à 85 %, relance de 30 s', M => pack(M, () => [C('Tempo', 240, .85, 90), C('Relance', 30, 1.15, 100)], 0)),
    sess(false, 'Semaine légère : activation', 'Endurance et petites activations', M => pack(M, () => [C('Endurance', 240, .65, 90), C('Activation', 20, 1.1, 100), C('Endurance', 40, .6, 90)], 0)),
    sess(true, 'Semaine légère : endurance', 'Régulier à 68 %', M => [C('Endurance', M, .68, 88)]),
    sess(false, 'VO2 5 × 3 min', '113 %, 2 min 30 de récup', M => pack(M, () => [C('VO2', 180, 1.13, 95)], 150)),
    sess(true, 'Seuil 2 × 15 min', '97 %, 5 min de récup', M => pack(M, () => [C('Seuil', 900, .97, 90)], 300)),
    sess(false, '30/15 renforcé', '13 × (30 s à 122 %, 15 s facile)', M => pack(M, () => rep(13, [C('30 s fort', 30, 1.22, 100), C('15 s facile', 15, .55, 85)]), 180)),
    sess(true, 'Contre-la-montre', 'Jusqu’à 20 min à 95 %', M => { const c = Math.min(1200, M - 300); return [C('Mise en route', M - c, .7, 90), C('Contre-la-montre', c, .95, 92)]; }),
  ] },
];
/* un programme : ceux de la liste, les .zwo importés, ou une séance de plan intégré (« b:<plan>:<n° de séance> ») */
function progOf(id) {
  if (String(id).startsWith('b:')) {
    const [, pid, i] = String(id).split(':'), pl = BUILTIN_PLANS.find(p => p.id === pid), s = pl && pl.s[+i];
    if (s) return { id, name: `${pl.name} ${+i + 1}/12 · ${s.n}`, desc: s.d, build: s.b, builtin: pid };
  }
  return PROGS.find(x => x.id === id) || null;
}
