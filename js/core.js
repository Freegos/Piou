const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, f) => a + (b - a) * f;
const hasGame = m => m === 'jeu' || m === 'mixte', hasStudy = m => m !== 'jeu'; // le Mixte a les deux
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const store = {
  get(k, d) { try { const v = localStorage.getItem('piou.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('piou.' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('piou.' + k); } catch {} },
};
const prefs = Object.assign({ ergCalm: true, eThink: 7, enVoice: true, mixCalm: 'balade', q3d: /Android|iPhone|iPad/i.test(navigator.userAgent) ? 'fluide' : 'belle', gThink: 6, gShow: 3.5, pSpeed: 'normale', study: 'none', deck: 'capitales', favs: [], lastCfg: null, goal: 2, surp: true, look: {}, tolw: 'normale', amb: 'normale', hrmax: 185, ghost: false, game: 'piou', speed: 'rapide', ftp: 200, mode: 'jeu', ctrl: 'pow', dur: 30, inten: 'normale', prog: 'mix', gear: 6, sound: true }, store.get('prefs', {}));
if (prefs.poem === true && prefs.study === 'none') prefs.study = 'poem'; delete prefs.poem;
const savePrefs = () => { store.set('prefs', prefs); store.set('prefsAt', Date.now()); };
