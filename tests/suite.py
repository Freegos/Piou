"""Suite de tests de Piou (Playwright, Chromium avec WebGL logiciel).
Lancement : python3 tests/suite.py   (ou un nom de test pour n'en lancer qu'un : python3 tests/suite.py mixte)
Le serveur local est démarré tout seul. Captures dans tests/out/."""
import asyncio, os, sys, subprocess, time, json, socket
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tests', 'out'); os.makedirs(OUT, exist_ok=True)
PORT = 8799
URL = f"http://localhost:{PORT}/index.html?test"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
DESK, PHONE = {"width": 1280, "height": 720}, {"width": 412, "height": 860}
TESTS = []
def test(f): TESTS.append(f); return f

async def page(b, prefs, vp=DESK, demo=True, start=True):
    ctx = await b.new_context(viewport=vp); pg = await ctx.new_page(); pg.errs = []
    pg.on("pageerror", lambda e: pg.errs.append(str(e)))
    await pg.goto(URL); await pg.evaluate("p => { localStorage.clear(); localStorage.setItem('piou.prefs', JSON.stringify(p)); }", prefs)
    await pg.reload(); await pg.wait_for_timeout(400)
    await ev(pg, "document.querySelector('#dMore').open = true")  # « Autres choix » est replié par défaut
    if demo: await pg.click("#dGear > summary"); await pg.click("#btnDemo")
    if start: await pg.click("#btnStart"); await pg.wait_for_timeout(3800)
    return ctx, pg
ev = lambda pg, js: pg.evaluate(js)
async def to_end(pg):  # fait finir la séance et attend l'écran de fin (les machines lentes ont besoin de temps)
    await ev(pg, "piou.ride.t = piou.ride.total - 1")
    await pg.wait_for_function("!document.querySelector('#end').classList.contains('hide')", timeout=30000)
async def until(pg, js, timeout=20000): await pg.wait_for_function(js, timeout=timeout)
def check(cond, msg):
    if not cond: raise AssertionError(msg)
async def done(ctx, pg, name=None):
    if name: await pg.screenshot(path=os.path.join(OUT, name + '.png'))
    check(not pg.errs, 'erreurs JS : ' + '; '.join(pg.errs[:3])); await ctx.close()

@test
async def chargement(b):
    for vp in (DESK, PHONE):
        ctx, pg = await page(b, {}, vp, demo=False, start=False)
        check(await ev(pg, "typeof piou === 'object' && !!document.querySelector('#btnStart')"), 'accueil incomplet')
        await done(ctx, pg, f"accueil_{vp['width']}")

@test
async def modes(b):
    ctx, pg = await page(b, {"mode": "jeu", "study": "poem", "dur": 20})
    check(await ev(pg, "piou.ride.total") == 1200, 'durée 20 min')
    await pg.click("#hMode"); await pg.wait_for_timeout(600)
    check(await ev(pg, "[piou.ride.mode, piou.ride.poem]") == ['neutre', True], 'passage en neutre avec poème')
    await pg.keyboard.press("m"); await pg.wait_for_timeout(2500)
    check(await ev(pg, "piou.ride.mode") == 'balade', 'touche M')
    await pg.click("#bPause"); await pg.click("#pMode button[data-v=jeu]"); await pg.click("#pGo"); await pg.wait_for_timeout(500)
    check(await ev(pg, "[piou.ride.mode, piou.ride.poem]") == ['jeu', False], 'retour au jeu sans poème')
    await done(ctx, pg, 'modes')

@test
async def prolongation(b):
    ctx, pg = await page(b, {"mode": "jeu", "dur": 15}, PHONE)
    await to_end(pg)
    await pg.click("#eMin button[data-v='15']"); await pg.click("#eZ2"); await until(pg, "piou.ride && piou.ride.cd <= 0")
    check(await ev(pg, "[piou.ride.mode, piou.ride.total]") == ['balade', 1800], 'rab zone 2')
    await to_end(pg)
    await pg.click("#eMin button[data-v='5']"); await pg.click("#eGame"); await until(pg, "piou.ride && piou.ride.cd <= 0")
    check(await ev(pg, "piou.ride.mode") == 'jeu', 'rab de jeu')
    await to_end(pg)
    h = await ev(pg, "JSON.parse(localStorage['piou.hist'])")
    check(len(h) == 1 and h[0]['min'] == 35 and h[0]['ext'] == 20, f'une seule séance de 35 min : {h}')
    await done(ctx, pg, 'fin')

@test
async def mixte_equilibre(b):
    ctx, pg = await page(b, {}, start=False, demo=False)
    res = await ev(pg, """() => { const o = []; for (const P of piou.PROGS) for (const d of [20, 30, 45]) {
      const segs = piou.buildSession(d, 'normale', 7, P.id); let t = 0; for (const s of segs) { s.t0 = t; t += s.dur; }
      const m = piou.mixPlan({ segs, total: t }); let g = 0, n = 0; const wu = segs[0].dur, cd = segs.at(-1).dur;
      for (const [a, b2, v] of m) { const lo = Math.max(a, wu), hi = Math.min(b2, t - cd); if (hi > lo) { n += hi - lo; g += v ? hi - lo : 0; } }
      o.push([P.id, d, Math.round(g / n * 100), Math.min(...m.map(x => x[1] - x[0]))]); } return o; }""")
    bad = [r for r in res if not (30 <= r[2] <= 70) or r[3] < 120]
    check(not bad, f'mixte déséquilibré : {bad}')
    await done(ctx, pg)

@test
async def mixte(b):
    ctx, pg = await page(b, {"mode": "mixte", "prog": "v3030", "dur": 30, "study": "poem", "q3d": "fluide"})
    mix = await ev(pg, "piou.ride.mix"); g = next(p for p in mix if p[2] == 1)
    check(await ev(pg, "[piou.ride.mode, piou.ride.base]") == ['balade', 'mixte'], 'échauffement au calme')
    await ev(pg, f"piou.ride.t = {g[0] + 5}"); await pg.wait_for_timeout(800)
    check(await ev(pg, "piou.ride.mode") == 'jeu', 'effort en jeu')
    await pg.click("#hMode"); await pg.wait_for_timeout(400)
    check(await ev(pg, "[piou.ride.mode, piou.ride.hold]") == ['balade', True], 'bascule manuelle tenue')
    await ev(pg, f"piou.ride.t = {g[1] + 5}"); await pg.wait_for_timeout(800)
    check(await ev(pg, "piou.ride.hold") is False, 'nouvelle phase')
    await to_end(pg)
    check(await ev(pg, "JSON.parse(localStorage['piou.hist'])[0].mode") == 'mixte', 'historique en mixte')
    await done(ctx, pg)

@test
async def relief(b):
    ctx, pg = await page(b, {"mode": "balade", "q3d": "belle", "prog": "seuil", "dur": 45})
    ms = await ev(pg, "(() => { const t = performance.now(); for (let i = 0; i < 4; i++) piou.buildChunk(40 + i); return (performance.now() - t) / 4; })()")
    check(ms < 80, f'tronçon trop lent : {ms:.0f} ms')
    await ev(pg, "piou.ride.t = 1300; piou.ride.dist = 5200; [...piou.W3.chunks.values()].forEach(g => piou.W3.scene.remove(g)); piou.W3.chunks.clear()")
    await pg.wait_for_timeout(6000)
    gr = await ev(pg, "piou.gradeAt(piou.ride.dist + 10)")
    check(gr > 1.5, f'pente en bloc seuil : {gr:.1f} %')
    await done(ctx, pg, 'balade')

@test
async def panneau_apprentissage(b):
    ctx, pg = await page(b, {"mode": "balade", "study": "poem", "q3d": "fluide"}); await pg.wait_for_timeout(1500)
    box = await (await pg.query_selector("#poem")).bounding_box()
    check(box['x'] > 1280 * .55 and box['width'] < 1280 * .4, f'poème sur le tiers droit : {box}')
    await done(ctx, pg, 'poeme_ordi')
    ctx, pg = await page(b, {"mode": "neutre", "study": "poem"}, PHONE); await pg.wait_for_timeout(1500)
    box = await (await pg.query_selector("#poem")).bounding_box()
    check(box['height'] < 860 * .45, f'poème compact sur téléphone : {box}')
    await done(ctx, pg, 'poeme_tel')

# paquets perso en veille (USER_DECKS = false dans js/cards.js) : test conservé pour le jour où on les réactive
async def paquets(b):
    ctx, pg = await page(b, {"mode": "neutre", "study": "geo"}, PHONE, start=False)
    await pg.click("#dLearn > summary"); await pg.click("#uNew"); await pg.fill("#uName", "Anglais")
    await pg.fill("#uTxt", "to cope with ; faire face à\nthorough = minutieux\nsans séparateur\nwhereas : alors que"); await pg.check("#uBoth"); await pg.click("#uSave")
    d = await ev(pg, "Object.values(JSON.parse(localStorage['piou.decks']).d)[0]")
    check(len(d['cards']) == 3 and d['both'], f'3 cartes : {d}')
    await pg.click("#btnStart"); await pg.wait_for_timeout(9000)
    check(await ev(pg, "document.querySelector('#gmap').classList.contains('hide') && document.querySelector('#gq').textContent.length > 3"), 'carte perso affichée sans carte du monde')
    await done(ctx, pg, 'paquet')

@test
async def zwo_et_plan(b):
    ctx, pg = await page(b, {"mode": "neutre"}, PHONE, start=False)
    await pg.click("#dSeance > summary")
    await pg.set_input_files("#zwoIn", os.path.join(ROOT, 'tests', 'data', 'sweetspot.zwo')); await pg.wait_for_timeout(400)
    check('Importé' in await ev(pg, "document.querySelector('#zwoMsg').textContent"), 'import .zwo')
    await pg.set_input_files("#planIn", os.path.join(ROOT, 'tests', 'data', 'plan.zip')); await pg.wait_for_timeout(800)
    P = await ev(pg, "JSON.parse(localStorage['piou.plans'])"); p = P['d'][P['cur']]
    check(len(p['items']) == 3 and p['next'] == 0, f'plan de 3 séances : {p}')
    await pg.click("[data-pl=go]"); await pg.wait_for_timeout(3500)
    check(await ev(pg, "piou.ride.total") == 2700, 'séance du plan lancée')
    await ev(pg, "piou.addFive()"); check(await ev(pg, "piou.ride.total") == 3000, '+5 min sur séance importée')
    await to_end(pg)
    P = await ev(pg, "JSON.parse(localStorage['piou.plans'])")
    check(P['d'][P['cur']]['next'] == 1, 'le plan avance')
    await done(ctx, pg, 'plan')

@test
async def synchro_fusion(b):
    ctx, pg = await page(b, {}, start=False, demo=False)
    m = await ev(pg, """piou.mergeData(
      { hist: [{ d: 5, min: 15 }], decks: { d: { a: { at: 1, name: 'x' } } }, plans: { d: { p: { at: 1, next: 2 } }, cur: 'p' }, zwo: { d: {} } },
      { hist: [{ d: 5, min: 35 }, { d: 7, min: 20 }], decks: { d: { a: { at: 2, name: 'y' } } }, plans: { d: { p: { at: 3, next: 4 } } }, zwo: { d: { z: { at: 1 } } } })""")
    check([h['min'] for h in m['hist']] == [20, 35], f"historique fusionné : {m['hist']}")
    check(m['decks']['d']['a']['name'] == 'y' and m['plans']['d']['p']['next'] == 4 and 'z' in m['zwo']['d'], 'paquets, plans, séances fusionnés')
    await done(ctx, pg)

@test
async def export_fit(b):
    ctx, pg = await page(b, {"mode": "neutre", "dur": 15})
    await ev(pg, "piou.ride.t = 120"); await pg.wait_for_timeout(1500)
    sig = await ev(pg, "(() => { const f = piou.fitFile(piou.ride); return String.fromCharCode(...Array.from(f).slice(8, 12)) + ':' + f.length; })()")
    check(sig.startswith('.FIT') and int(sig.split(':')[1]) > 200, f'fichier .fit : {sig}'); await done(ctx, pg)

@test
async def anglais(b):
    ctx, pg = await page(b, {"mode": "neutre", "study": "none", "prog": "envag", "dur": 30, "eThink": 4}, PHONE)
    check(await ev(pg, "piou.ride.en === true"), 'le programme anglais active l’anglais')
    await pg.wait_for_timeout(2500)
    check(await ev(pg, "piou.ride.es && piou.ride.es.ph === 'cap'"), 'capsule de grammaire à l’échauffement')
    await pg.screenshot(path=os.path.join(OUT, 'anglais_capsule.png'))
    await ev(pg, "piou.ride.es.cap = 3; piou.ride.es.ph = 'next'"); await pg.wait_for_timeout(1500)
    check(await ev(pg, "piou.ride.es.ph") == 'q', 'phrase à dire')
    await until(pg, "piou.ride.es.ph === 'a'", 15000)
    await pg.screenshot(path=os.path.join(OUT, 'anglais_reponse.png'))
    await until(pg, "piou.ride.es.ph === 'a' && !piou.ride.paused", 15000)  # machine lente : la démo peut s'être mise en pause auto
    await ev(pg, "piou.rDown('minus'); piou.rUp('minus')")  # même chemin que la télécommande et le clavier
    await until(pg, "piou.ride.es.learn.length === 1 || (piou.ride.es.cur && piou.ride.es.cur.miss === true)", 8000)
    check(await ev(pg, "piou.ride.gear") == 6, '« − » marque à revoir sans changer de vitesse')
    await until(pg, "piou.ride.es.learn.length === 1", 20000)
    # récup longue : monologue (une sur deux)
    t = await ev(pg, "(() => { const s = piou.ride.segs.find(x => x.name === 'Récup'); return s.t0 + 2; })()")
    await ev(pg, f"piou.ride.t = {t}; piou.ride.es.ph = 'next'"); await pg.wait_for_timeout(1200)
    check(await ev(pg, "piou.ride.es.ph") == 'mono', 'monologue en récup longue')
    await pg.screenshot(path=os.path.join(OUT, 'anglais_monologue.png'))
    # effort dur : silence
    await ev(pg, "piou.ride.segs.splice(3, 0, { name: 'Seuil', dur: 120, p0: 1, p1: 1, cad: 90, kind: 'main' }); (() => { let t = 0; for (const s of piou.ride.segs) { s.t0 = t; t += s.dur; } piou.ride.total = t; })(); piou.ride.t = piou.ride.segs[3].t0 + 5")
    await pg.wait_for_timeout(800)
    check(await ev(pg, "piou.ride.es.hold === true"), 'silence pendant l’effort dur')
    s = await ev(pg, "JSON.parse(localStorage['piou.en'])")
    check(s['pt'] == 1 and len(s['c']) >= 1, f'progrès enregistré : {s}')
    await done(ctx, pg, 'anglais')

@test
async def plans_integres(b):
    ctx, pg = await page(b, {"mode": "neutre"}, PHONE, start=False)
    bad = await ev(pg, """(() => { const out = []; for (const pl of piou.BUILTIN_PLANS) pl.s.forEach((s, i) => {
      const [lo, hi] = s.long ? [30, 60] : [15, 35];
      for (const m of [lo, s.long ? 45 : 25, hi]) { const segs = piou.buildSession(m, 'normale', 7, `b:${pl.id}:${i}`), T = segs.reduce((a, x) => a + x.dur, 0);
        if (Math.abs(T - m * 60) > 60 || segs.some(x => !(x.dur > 0) || !(x.p0 > .3 && x.p0 < 2.2) || !x.name)) out.push(`${pl.id} ${i + 1} ${m} min : ${T} s`); } }); return out; })()""")
    check(not bad and await ev(pg, "piou.BUILTIN_PLANS.length === 6 && piou.BUILTIN_PLANS.every(p => p.s.length === 12)"), f'séances de plan incohérentes : {bad[:4]}')
    await pg.click("#dPlans > summary"); await pg.click("[data-bp=reprise]"); await pg.wait_for_timeout(300)
    await pg.click("[data-pl=more]"); await pg.wait_for_timeout(200)
    check('30 min' in await ev(pg, "document.querySelector('#planBox').textContent"), 'rallonger de 5 min')
    await pg.evaluate("scrollTo(0, 0)"); await pg.screenshot(path=os.path.join(OUT, 'plans_accueil.png'))
    await ev(pg, "document.querySelector('#dGear').open = true"); await pg.click("#btnDemo"); await pg.click("[data-pl=go]"); await pg.wait_for_timeout(3500)
    check(await ev(pg, "[piou.ride.prog, piou.ride.total]") == ['b:reprise:0', 1800], 'séance 1 lancée en 30 min')
    await to_end(pg)
    P = await ev(pg, "JSON.parse(localStorage['piou.plans'])")
    check(P['d']['b-reprise']['next'] == 1 and P['d']['b-reprise'].get('dm') is None, f'le plan avance : {P}')
    await done(ctx, pg)

@test
async def ce_soir(b):
    ctx, pg = await page(b, {"mode": "jeu", "dur": 30, "favs": [{"name": "Rapide", "cfg": {"mode": "neutre", "game": "piou", "prog": "ss", "dur": 20, "inten": "normale", "ctrl": "pow", "study": "none", "deck": "capitales", "speed": "rapide", "tolw": "normale", "amb": "normale", "surp": True, "ghost": False}}]}, PHONE, start=False)
    await ev(pg, "document.querySelector('#dMore').open = false")
    await pg.click("#tMin [data-m='45']")
    check('45 min' in await ev(pg, "document.querySelector('#btnStart').textContent"), 'le bouton du bas reprend la durée')
    await pg.click("#tNext"); check('favori' in await ev(pg, "document.querySelector('#tProp').textContent"), 'autre idée : le favori')
    await pg.evaluate("scrollTo(0, 0)"); await pg.screenshot(path=os.path.join(OUT, 'ce_soir.png'))
    await pg.click("#tGo"); await pg.wait_for_timeout(3500)
    check(await ev(pg, "[piou.ride.mode, piou.ride.prog, piou.ride.total]") == ['neutre', 'ss', 2700], 'favori lancé en 45 min')
    await done(ctx, pg)

@test
async def touches_apprentissage(b):
    ctx, pg = await page(b, {"mode": "neutre", "study": "en", "dur": 30, "eThink": 12}, PHONE)
    await ev(pg, "piou.ride.paused = false; piou.ride.es.cap = 3; piou.ride.es.ph = 'next'")
    await until(pg, "piou.ride.es.ph === 'q'", 10000)
    await pg.keyboard.press("n"); await until(pg, "piou.ride.es.ph === 'a'", 3000)
    await pg.keyboard.press("x"); await until(pg, "piou.ride.es.cur.miss === true", 3000)
    await pg.keyboard.press("n"); await until(pg, "piou.ride.es.learn.length === 1", 3000)
    await done(ctx, pg)
    ctx, pg = await page(b, {"mode": "neutre", "study": "geo", "deck": "capitales", "gThink": 12, "gShow": 10}, PHONE)
    await until(pg, "piou.ride.gs && piou.ride.gs.cur", 15000)
    await ev(pg, "piou.ride.paused = false")
    await pg.keyboard.press("n"); await pg.wait_for_timeout(300); await pg.keyboard.press("n")
    await until(pg, "piou.ride.gs.learn.length >= 1 || piou.ride.gs.n >= 1", 5000)
    await done(ctx, pg)
    ctx, pg = await page(b, {}, PHONE, demo=False, start=False)
    await ev(pg, "document.querySelector('#dGear').open = true"); await pg.keyboard.press("x")
    check('raté' in await ev(pg, "document.querySelector('#keyTest').textContent"), 'test de télécommande')
    await done(ctx, pg)

@test
async def stabilite_et_pause_apprentissage(b):
    ctx, pg = await page(b, {"mode": "neutre", "study": "geo", "deck": "pays", "dur": 20}, PHONE)
    check(await ev(pg, "calmErg(piou.ride) && document.querySelector('#gTxt').textContent.includes('%')"), 'ERG hors jeu : + / − règlent l’intensité')
    await until(pg, "piou.ride.gs && piou.ride.gs.cur", 15000)
    await pg.click("#studyX"); await pg.wait_for_timeout(300)
    check(await ev(pg, "piou.ride.geo === null && piou.ride.studyOff === true && document.querySelector('#geoBox').classList.contains('hide')"), 'apprentissage arrêté')
    await pg.keyboard.press("l"); await pg.wait_for_timeout(300)
    check(await ev(pg, "!!piou.ride.geo && !piou.ride.studyOff"), 'apprentissage repris (touche L)')
    await ev(pg, "piou.ride.t = 400"); await pg.wait_for_timeout(1500)
    txt = await ev(pg, "rideSummary(piou.ride)")
    check('écart-type' in txt and 'Échauffement' in txt, 'résumé détaillé')
    await ev(pg, "piou.setRideMode('jeu')"); await pg.wait_for_timeout(300)
    check(await ev(pg, "!calmErg(piou.ride) && document.querySelector('#gTxt').textContent.includes('Vit')"), 'en jeu : vitesses virtuelles')
    await done(ctx, pg)

async def main(only):
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try: socket.create_connection(('localhost', PORT), .2).close(); break
        except OSError: time.sleep(.1)
    ok = ko = 0
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS)
            for t in TESTS:
                if only and only not in t.__name__: continue
                t0 = time.time()
                for essai in (1, 2):  # un second essai : les machines de GitHub sont parfois très lentes
                    try: await t(b); ok += 1; print(f"✓ {t.__name__} ({time.time() - t0:.0f} s)" + (" au 2e essai" if essai == 2 else "")); break
                    except Exception as e:
                        if essai == 2: ko += 1; print(f"✗ {t.__name__} : {e}")
            await b.close()
    finally: srv.terminate()
    print(f"\n{ok} réussi(s), {ko} échec(s)"); return ko
if __name__ == '__main__': sys.exit(1 if asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else '')) else 0)
