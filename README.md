# Piou

Mini-jeux et séances de 15 à 60 min pour home trainer connecté (testé pour un Wahoo KICKR Core), directement dans Chrome.

**Jouer :** https://freegos.github.io/Piou/ (Chrome sur PC ou Android, pas d'iPhone : Safari n'a pas le Web Bluetooth).

## Ce qu'il y a dedans

- **6 jeux** : Piou (passer dans les portes), Orbite (garder la fusée dans le couloir), Tir à la corde, Runner (fuir l'orage, sauter haies et ravins), Le Col (le Kickr durcit avec la pente), Rythme (notes au tempo de la cadence), ou Rotation toutes les 3 min. Plus un mode neutre sans jeu.
- **Pilotage** : aux watts (résistance libre + vitesses virtuelles), à la cadence (ERG) ou au cardio (montre Garmin qui diffuse la FC).
- **Test FTP** en rampe ERG, largeur des cibles réglable, ambiance douce ou nuit (muet, écran tamisé).
- **Aventure** : objectif de séances par semaine réglable de 1 à 5 (anneau, série de semaines, quêtes et calendrier s'y adaptent), voyage de Piou sur une carte selon les km cumulés avec un décor par étape, niveaux et tenues, 3 quêtes par semaine, calendrier mensuel (objectif × 4 cases, joker après 2 ratés) avec une tenue à gagner chaque mois et l'Avent en décembre.
- **Surprises** (désactivables) : corbeau géant à battre sur le dernier bloc dur, étoiles filantes (sprint facultatif), pluie d'étoiles, bouclier, vent de dos.
- **Progrès** : km cumulés sur 12 semaines, records par programme, course contre ton fantôme.
- **Export .fit** à importer dans Garmin Connect, Strava ou intervals.icu.
- **Balade 3D** : un sentier côtier breton en cubes (three.js), généré à l'infini : côte de granit rose, landes et ajoncs, ports aux maisons de granite, plages, phares, alignements de Carnac, bocage. La vitesse suit tes watts.
- **Poésie** : 20 grands poèmes français du domaine public à apprendre par cœur pendant les séances (mode Neutre ou Balade), sans clic ni voix : lecture, boule de neige avec initiales, récitation sans aide, révisions espacées ; pause automatique pendant les efforts durs.
- **Géographie** (modes Neutre et Balade) : pays sur la carte du monde, capitales dans les deux sens, départements français (numéro ↔ nom et chef-lieu) sur la carte de France ; cartes mémoire mains libres avec révisions espacées. Données : world-atlas (Natural Earth), france-geojson, découpage administratif d'Etalab.
- **Accueil** : rejouer la dernière séance ou un favori en un geste, séance sur mesure en pastilles, réglages repliés avec leur valeur actuelle ; deux colonnes sur ordinateur.
- **Synchro entre appareils** : via un Gist GitHub privé (jeton fine-grained avec le seul droit Gists), à l'ouverture et en fin de séance ; historiques fusionnés, meilleur fantôme gardé, réglages les plus récents.
- **Hors ligne** : installable sur l'écran d'accueil, fonctionne sans réseau après la première visite.
- **12 programmes** : Mix surprise, Endurance, Tempo, Sweet spot, Seuil, Over-under, Pyramide, 30/30, 40/20, VO2 3 min, Sprints, Tabata.
- **Pendant la séance** : +5 min, −2 min 30, pause (manuelle ou automatique quand on arrête de pédaler), reprise, séance sauvegardée en cas de rechargement.
- **Télécommande** : + / − = plus dur / plus facile, appui long = pause ; dans les menus, + / − pour choisir et appui long pour valider. Fonctionne avec le Zwift Click d'origine, une télécommande de présentation (Page ↑ / ↓) ou le clavier.

## Technique

Un seul fichier `index.html` (HTML + CSS + JavaScript), sans serveur ni bibliothèque. Le navigateur parle au home trainer par Web Bluetooth avec le protocole standard FTMS (lecture 0x2AD2, commandes 0x2AD9). Le jeu est dessiné en Canvas 2D.

Ajoute `?test` à l'adresse pour exposer quelques fonctions de débogage dans la console.
