<h1 align="center">🐦 Piou</h1>

<p align="center"><b>Mini-games, a ride along the Brittany coast and spoken English practice for your smart trainer.<br>Free, no account, right in Chrome.</b></p>

<p align="center">
  <a href="https://freegos.github.io/Piou/"><b>▶ Open Piou</b></a> ·
  <a href="../">Version française</a>
</p>

<p align="center"><img src="../docs/screens/balade-coucher.jpg" alt="3D ride along the Brittany coast at sunset" width="100%"></p>

Piou started from a simple need: ride for 20 to 45 minutes in the evening, once the baby is asleep, without paying for a subscription and without getting bored. Your watts make a bird fly, a runner sprint or carry you along a coastal path, and every session follows a real training workout. During the recoveries, you can even practise English or geography.

> **Note:** the app itself is in French. Its learning modes (English practice, French poetry, French départements) are designed for French speakers. The games, the 3D ride and the training plans work for anyone.

## Why Piou

- **Nothing to install, nothing to pay.** It’s a web page: open it, connect your trainer over Bluetooth, pedal. It also works offline once opened.
- **Made for busy evenings.** Pick 20, 30, 45 or 60 minutes and Piou suggests the right session. Pause with one tap when the baby calls, add 5 minutes if you feel good, or extend a session after it has ended.
- **Never boring.** 6 mini-games, a 3D Brittany whose hills follow your efforts, and a Mixed mode that alternates games and calm.
- **Real training.** 12 workouts, 6 six-week plans, Zwift workout import (.zwo), an FTP test and .fit export to Garmin, Strava or intervals.icu.
- **Learn while you ride.** Spoken English, 20 great French poems, countries, capitals and French départements, with spaced repetition and an automatic pause during hard efforts.

## Screenshots

| | |
|---|---|
| <img src="../docs/screens/accueil-ordi.jpg" alt="Home screen on a computer"> | <img src="../docs/screens/jeu-piou.jpg" alt="The Piou game"> |
| **Home.** “Tonight I have 30 min”: a session ready to go, everything else tucked away. | **Piou.** Fly through the gates by holding the right power; the strip shows the blocks ahead. |
| <img src="../docs/screens/balade-anglais.jpg" alt="3D ride and English"> | <img src="../docs/screens/geo.jpg" alt="Geography in neutral mode"> |
| **Ride + English.** A sentence in French: say it in English, then see and hear the right version. | **Geography.** Countries, capitals and départements on the map, hands-free. |

<p align="center">
  <img src="../docs/screens/accueil-tel.jpg" alt="Home screen on a phone" width="32%">
  <img src="../docs/screens/jeu-runner-tel.jpg" alt="The Runner game on a phone" width="32%">
</p>
<p align="center"><i>On Android phones too: the home screen and the Runner game.</i></p>

## What’s inside

**Ride**
- 6 games: Piou, Orbit, Tug of war, Runner, The Climb (resistance increases with the slope), Rhythm, or a rotation every 3 minutes.
- Neutral mode: a clean dashboard. 3D ride: cliffs, harbours, lighthouses, standing stones, a moving sea and a sunset, with a road that climbs during efforts.
- Mixed mode: games during efforts, calm during recoveries, roughly half and half. Switch modes at any time during a session.
- Control by power (virtual gears), cadence (ERG) or heart rate.

**Train**
- 12 workouts: endurance, tempo, sweet spot, threshold, over-unders, pyramid, 30/30, 40/20, VO2, sprints, Tabata, Surprise mix.
- 6 six-week plans: Comeback, Mixed, Climbing, Endurance, Sprint, Ride like a pro. Each week has a short and a long session, adjustable in 5-minute steps.
- Zwift workout and plan import (.zwo or .zip), ramp FTP test, .fit export.

**Learn**
- Spoken English: one grammar point per session, sentences paced by the effort (shorter at tempo, silence at threshold), short monologues during recoveries, British and American voices in turn.
- Poetry: 20 great French public-domain poems, learnt stanza by stanza, no clicks and no voice.
- Geography: countries on the world map, capitals both ways, French départements (number, name, prefecture).

**Stay motivated**
- Weekly session goal, quests, levels and outfits for Piou, a map journey as the kilometres add up, a monthly calendar (and an Advent calendar in December), optional surprises.
- Records, a race against your own ghost, cumulative distance.
- Sync between your computer and your phone through a private GitHub Gist (optional).

## Get started in 3 steps

1. Open **https://freegos.github.io/Piou/** in **Chrome** (computer or Android). Safari and iPhone don’t support Web Bluetooth.
2. Close Zwift and the Wahoo app, then tap “Connecter le Kickr”. No trainer at hand? “Démo” lets you try everything.
3. Choose your time and tap “C’est parti”.

## Hardware

| Device | How |
|---|---|
| Smart trainer (tested with a Wahoo KICKR Core) | Bluetooth, standard FTMS protocol |
| Heart-rate strap or watch broadcasting HR | Bluetooth Heart Rate |
| Zwift Click (first version) | Direct connection |
| Zwift Click v2 | Through the BikeControl app, which turns its buttons into keys: Page ↑ / Page ↓ for resistance (long press = pause), **N** next, **X** missed, **R** replay during English and geography |
| Presentation remote, keyboard | Page ↑ / Page ↓, arrows, + / −, Space = pause |

The home screen shows which key your remote sends, so you can check your setup.

## Privacy

Everything stays in your browser. Nothing is sent anywhere unless you turn on sync, which goes through a private Gist on your own GitHub account. English speech uses the voices installed on your device.

## Under the hood

- One HTML page and plain JavaScript files in `js/`, no build step. The trainer talks to the browser over Web Bluetooth (FTMS), the games are drawn with Canvas 2D and the ride with three.js.
- Automated Playwright tests (`python3 tests/suite.py`), run by GitHub Actions on every update. Add `?test` to the URL for a few debugging tools in the console.
- Data: [world-atlas](https://github.com/topojson/world-atlas) maps (Natural Earth), [france-geojson](https://github.com/gregoiredavid/france-geojson), [Etalab administrative boundaries](https://github.com/etalab/decoupage-administratif), [three.js](https://threejs.org) 3D engine. Public-domain poems; English sentences written for Piou.
