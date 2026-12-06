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
- **Balade 3D** : un sentier côtier breton en relief (three.js), généré à l'infini : falaises, mer animée, ciel qui passe au coucher de soleil, côte de granit rose, landes, ports, plages, phares, menhirs, bocage. Le chemin monte pendant les efforts et redescend en récup ; vitesse et résistance suivent la pente. Qualité Fluide ou Belle (ombres), allégée automatiquement si ça rame.
- **Mode Mixte** : le jeu pendant les efforts, le calme (balade ou neutre) pendant les récups, à peu près moitié-moitié, annoncé 10 s avant. On peut aussi changer de mode à tout moment pendant une séance.
- **« Ce soir, j'ai … min »** : en haut de l'accueil, une proposition prête à lancer (séance du plan en cours si elle tient dans le temps, sinon séance sur mesure, favoris, dernière séance, récup facile) ; tout le reste est replié dans « Autres choix ».
- **6 plans de 6 semaines intégrés** (Reprise, Mixte, Spécial côte, Spécial endurance, Sprint, Comme un pro) : chaque semaine une séance courte (25 min) et une longue (45 min), à raccourcir ou rallonger par pas de 5 min, semaine 4 allégée, progression sauvegardée et synchronisée.
- **Séances Zwift (.zwo) et plans** : import d'une séance, ou d'un plan entier (plusieurs .zwo ou un .zip) qu'on avance séance après séance.
- **Prolonger** une séance terminée (+5/+10/+15 min en zone 2 ou en jeu), comptée comme une seule séance.
- **Poésie** : 20 grands poèmes français du domaine public à apprendre par cœur pendant les séances (mode Neutre ou Balade), sans clic ni voix : lecture, boule de neige avec initiales, récitation sans aide, révisions espacées ; pause automatique pendant les efforts durs.
- **Anglais à voix haute** (modes Neutre, Balade et Mixte) : un point de grammaire par séance à l'échauffement, puis des phrases à dire en anglais (réponse affichée et prononcée, voix britannique et américaine en alternance), au rythme de l'effort : phrases courtes en tempo, silence au-delà de 95 % de FTP, mini-monologue avec relance et phrases modèles une récup longue sur deux, révision au retour au calme ; « − » marque une phrase à revoir. 8 points (240 phrases) et 40 sujets pour commencer, deux programmes dédiés.
- **Géographie** (modes Neutre et Balade) : pays sur la carte du monde, capitales dans les deux sens, départements français (numéro ↔ nom et chef-lieu) sur la carte de France ; cartes mémoire mains libres avec révisions espacées. Données : world-atlas (Natural Earth), france-geojson, découpage administratif d'Etalab.
- **Accueil** : rejouer la dernière séance ou un favori en un geste, séance sur mesure en pastilles, réglages repliés avec leur valeur actuelle ; deux colonnes sur ordinateur.
- **Synchro entre appareils** : via un Gist GitHub privé (jeton fine-grained avec le seul droit Gists), à l'ouverture et en fin de séance ; historiques fusionnés, meilleur fantôme gardé, réglages les plus récents.
- **Hors ligne** : installable sur l'écran d'accueil, fonctionne sans réseau après la première visite.
- **12 programmes** : Mix surprise, Endurance, Tempo, Sweet spot, Seuil, Over-under, Pyramide, 30/30, 40/20, VO2 3 min, Sprints, Tabata.
- **Pendant la séance** : +5 min, −2 min 30, pause (manuelle ou automatique quand on arrête de pédaler), reprise, séance sauvegardée en cas de rechargement.
- **Télécommande** : + / − = plus dur / plus facile, appui long = pause ; dans les menus, + / − pour choisir et appui long pour valider. Fonctionne avec le Zwift Click d'origine, une télécommande de présentation (Page ↑ / ↓) ou le clavier.

## Technique

`index.html` (page et styles) et des scripts classiques dans `js/` (cœur, Bluetooth, séances, dessin, interface, jeux, aventure, synchro, poèmes, 3D, cartes, accueil), sans étape de construction ; three.js est chargé seulement pour la balade. Le navigateur parle au home trainer par Web Bluetooth avec le protocole standard FTMS (lecture 0x2AD2, commandes 0x2AD9). Le jeu est dessiné en Canvas 2D.

Tests automatiques : `python3 tests/suite.py` (Playwright), lancés aussi par GitHub Actions à chaque envoi.

Ajoute `?test` à l'adresse pour exposer quelques fonctions de débogage dans la console.


**Zwift Click v2** : via l'appli BikeControl sur ordinateur, qui transforme les boutons en touches (Page ↑ / Page ↓ pour la résistance, N = suivant, X = raté, R = réécouter pendant l'anglais et la géo). L'accueil affiche la touche reçue pour vérifier le réglage.
