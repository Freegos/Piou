/* ---------- Synchro entre appareils : un Gist GitHub privé ----------
   Le jeton reste dans ce navigateur. On récupère, on fusionne, on renvoie :
   séances réunies par date, meilleur fantôme gardé, réglages les plus récents. */
const GHAPI = 'https://api.github.com', SYNC_DESC = 'Piou – sauvegarde';
const sync = { busy: false };
const tok = () => { try { return localStorage.getItem('piou.token') || ''; } catch { return ''; } };
async function gh(path, opt = {}) {
  const r = await fetch(GHAPI + path, { ...opt, headers: { Authorization: 'Bearer ' + tok(), Accept: 'application/vnd.github+json', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (r.status === 401 || r.status === 403) throw new Error('jeton refusé (expiré, ou droit « Gists » manquant)');
  if (!r.ok) throw new Error('GitHub a répondu ' + r.status);
  return r.json();
}
function localData() {
  const ghosts = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('piou.ghost.')) ghosts[k.slice(5)] = JSON.parse(localStorage.getItem(k)); } } catch {}
  return { hist: store.get('hist', []), prefs: { ...prefs }, prefsAt: store.get('prefsAt', 0), ghosts, poems: store.get('poems', { cur: null, p: {} }), poemsAt: store.get('poemsAt', 0), geo: store.get('geo', { c: {} }), en: store.get('en', { c: {}, pt: 0 }), decks: store.get('decks', { d: {} }), zwo: store.get('zwo', { d: {} }), plans: store.get('plans', { d: {}, cur: null }) };
}
function mergeData(a, b) {
  const byD = new Map();
  for (const e of [...(a.hist || []), ...(b.hist || [])]) if (e && e.d && (!byD.has(e.d) || (e.min || 0) > (byD.get(e.d).min || 0))) byD.set(e.d, e); // même séance prolongée : la plus longue gagne
  const hist = [...byD.values()].sort((x, y) => y.d - x.d).slice(0, 800);
  const nw = (b.prefsAt || 0) > (a.prefsAt || 0) ? b : a;
  const ghosts = { ...(a.ghosts || {}) };
  for (const [k, g] of Object.entries(b.ghosts || {})) if (g && (!ghosts[k] || g.score > ghosts[k].score)) ghosts[k] = g;
  const pa = a.poems || { p: {} }, pb = b.poems || { p: {} }, poems = { cur: ((b.poemsAt || 0) > (a.poemsAt || 0) ? pb.cur : pa.cur) || pa.cur || pb.cur || null, p: {} };
  for (const id of new Set([...Object.keys(pa.p || {}), ...Object.keys(pb.p || {})])) {
    const A = ((pa.p || {})[id] || { st: [] }).st, Bs = ((pb.p || {})[id] || { st: [] }).st;
    poems.p[id] = { st: Array.from({ length: Math.max(A.length, Bs.length) }, (_, i) => { const x = A[i], y = Bs[i]; return !x ? y : !y ? x : (y.n > x.n || (y.n === x.n && y.lvl > x.lvl)) ? y : x; }) };
  }
  const ga = (a.geo || { c: {} }).c, gb = (b.geo || { c: {} }).c, geo = { c: { ...ga } };
  for (const [k, v] of Object.entries(gb)) if (!geo.c[k] || v.n > geo.c[k].n) geo.c[k] = v;
  const decks = { d: { ...((a.decks || {}).d || {}) } };
  for (const [k, v] of Object.entries((b.decks || {}).d || {})) if (!decks.d[k] || (v.at || 0) > (decks.d[k].at || 0)) decks.d[k] = v;
  const zwo = { d: { ...((a.zwo || {}).d || {}) } };
  for (const [k, v] of Object.entries((b.zwo || {}).d || {})) if (!zwo.d[k] || (v.at || 0) > (zwo.d[k].at || 0)) zwo.d[k] = v;
  const pla = a.plans || { d: {} }, plb = b.plans || { d: {} }, plans = { d: { ...(pla.d || {}) }, cur: pla.cur || plb.cur || null };
  for (const [k, v] of Object.entries(plb.d || {})) if (!plans.d[k] || (v.at || 0) > (plans.d[k].at || 0)) plans.d[k] = v;
  const ea = a.en || { c: {}, pt: 0 }, eb = b.en || { c: {}, pt: 0 }, en = { c: { ...(ea.c || {}) }, pt: Math.max(ea.pt || 0, eb.pt || 0) };
  for (const [k, v] of Object.entries(eb.c || {})) if (!en.c[k] || v.n > en.c[k].n) en.c[k] = v;
  return { en, plans, zwo, decks, geo, hist, prefs: nw.prefs || a.prefs, prefsAt: nw.prefsAt || 0, ghosts, poems, poemsAt: Math.max(a.poemsAt || 0, b.poemsAt || 0) };
}
async function readGistFile(f) {
  if (!f) return null;
  try { return JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content); } catch { return null; }
}
function syncStat(t, err) { const m = $('#syncMsg'); if (m) { m.textContent = t; m.classList.toggle('err', !!err); } }
function paintSync() {
  const on = !!tok();
  $('#syncOff').classList.toggle('hide', on); $('#syncOn').classList.toggle('hide', !on);
  const at = store.get('syncAt', 0);
  if (!sync.busy) syncStat(on ? (at ? `Dernière synchro : ${new Date(at).toLocaleString('fr-FR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Jeton enregistré, synchro au prochain essai.') : 'Pas encore activée sur cet appareil.');
}
async function doSync(manual) {
  if (!tok() || sync.busy) return;
  sync.busy = true; syncStat('Synchronisation…');
  try {
    let id = store.get('gist', '');
    if (!id) { const list = await gh('/gists?per_page=100'); const g = list.find(g => g.description === SYNC_DESC); if (g) id = g.id; }
    let remote = { hist: [], ghosts: {} };
    if (id) { const g = await gh('/gists/' + id); remote = Object.assign({ hist: [] }, await readGistFile(g.files['piou.json']), { ghosts: (await readGistFile(g.files['piou-fantomes.json'])) || {} }); }
    const m = mergeData(localData(), remote);
    store.set('hist', m.hist);
    if (m.prefs) { Object.assign(prefs, m.prefs); store.set('prefs', prefs); store.set('prefsAt', m.prefsAt); }
    for (const [k, g] of Object.entries(m.ghosts)) store.set(k, g);
    store.set('poems', m.poems); store.set('poemsAt', m.poemsAt); store.set('geo', m.geo); store.set('decks', m.decks); syncUserDecks(); store.set('en', m.en); store.set('zwo', m.zwo); syncZwo(); store.set('plans', m.plans); paintPlan();
    const files = { 'piou.json': { content: JSON.stringify({ v: 1, updated: Date.now(), hist: m.hist, prefs: m.prefs, prefsAt: m.prefsAt, poems: m.poems, poemsAt: m.poemsAt, geo: m.geo, decks: m.decks, zwo: m.zwo, plans: m.plans, en: m.en }) }, 'piou-fantomes.json': { content: JSON.stringify(m.ghosts) } };
    if (id) await gh('/gists/' + id, { method: 'PATCH', body: JSON.stringify({ files }) });
    else id = (await gh('/gists', { method: 'POST', body: JSON.stringify({ description: SYNC_DESC, public: false, files }) })).id;
    store.set('gist', id); store.set('syncAt', Date.now());
    sync.busy = false;
    if (screen === 'home') paintHome(); else paintSync();
    syncStat(`Synchronisé à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${m.hist.length} séance${m.hist.length > 1 ? 's' : ''} en tout`);
  } catch (e) {
    sync.busy = false;
    syncStat('Synchro impossible : ' + (e && e.message === 'Failed to fetch' ? 'pas de réseau, ou page ouverte ailleurs que sur GitHub Pages' : (e.message || e)) + (manual ? '' : '. Nouvel essai à la fin de la prochaine séance.'), true);
  }
}
$('#tokGo').addEventListener('click', () => {
  const v = $('#tokIn').value.trim(); if (!v) return syncStat('Colle d’abord ton jeton GitHub.', true);
  try { localStorage.setItem('piou.token', v); } catch {}
  $('#tokIn').value = ''; paintSync(); doSync(true);
});
$('#syncNow').addEventListener('click', () => doSync(true));
$('#syncStop').addEventListener('click', () => { try { localStorage.removeItem('piou.token'); localStorage.removeItem('piou.gist'); } catch {} paintSync(); syncStat('Cet appareil n’est plus synchronisé. Ta progression reste ici et dans le Gist.'); });
