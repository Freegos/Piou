# Piou

Mini-jeux et séances de 15 à 45 min pour home trainer connecté (testé pour un Wahoo KICKR Core), directement dans Chrome.

**Jouer :** https://freegos.github.io/piou/ (Chrome sur PC ou Android, pas d'iPhone : Safari n'a pas le Web Bluetooth).

## Ce qu'il y a dedans

- **Jeux** : Piou (passer dans les portes), Orbite (garder la fusée dans le couloir), Tir à la corde, ou Rotation des trois toutes les 3 min. Plus un mode neutre sans jeu.
- **Pilotage** : aux watts (résistance libre + vitesses virtuelles) ou à la cadence (le Kickr impose les watts en ERG).
- **12 programmes** : Mix surprise, Endurance, Tempo, Sweet spot, Seuil, Over-under, Pyramide, 30/30, 40/20, VO2 3 min, Sprints, Tabata.
- **Pendant la séance** : +5 min, −2 min 30, pause (manuelle ou automatique quand on arrête de pédaler), reprise, séance sauvegardée en cas de rechargement.
- **Télécommande** : + / − = plus dur / plus facile, appui long = pause ; dans les menus, + / − pour choisir et appui long pour valider. Fonctionne avec le Zwift Click d'origine, une télécommande de présentation (Page ↑ / ↓) ou le clavier.

## Technique

Un seul fichier `index.html` (HTML + CSS + JavaScript), sans serveur ni bibliothèque. Le navigateur parle au home trainer par Web Bluetooth avec le protocole standard FTMS (lecture 0x2AD2, commandes 0x2AD9). Le jeu est dessiné en Canvas 2D.

Ajoute `?test` à l'adresse pour exposer quelques fonctions de débogage dans la console.
