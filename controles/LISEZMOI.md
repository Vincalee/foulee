# Contrôles automatiques

Ils ouvrent Foulée dans un navigateur, en 414 x 896, avec un faux relais et des données inventées. Rien n'est envoyé sur internet.

- **Tout lancer :** `./controles/lancer.sh`, moins d'une minute. Il faut Node et Playwright avec Chromium.
- **Une seule étape :** `./controles/lancer.sh 19`
- **Un seul groupe :** `node controles/etape-14.js 2`
- **Garder les captures :** `CAPTURES=/un/dossier node controles/etape-14.js 6`

Une ligne « ECHEC » donne le nom du contrôle et la valeur trouvée.

| Fichier | Contenu |
|---|---|
| `commun.js` | Serveur local, faux relais, navigateur |
| `etape-13.js` | Repas de l'assistant, 9 groupes |
| `etape-14.js` | Besoin, profil, pesées, tendances, 8 groupes |
| `etape-15.js` | Nouvelle interface, 9 groupes |
| `etape-16.js` | « C'est fait », vélo et activités Garmin, 7 groupes |
| `etape-17.js` | Repère du jour et léger déficit, 6 groupes |
| `etape-18.js` | Veilles, cartes longues, dernière quantité, 4 groupes |
| `etape-19.js` | Page Nicotine, 6 groupes |
| `inventees.js` | Profil, plan, courses et repas inventés, depuis l'étape 15 |
| `captures-15.js`, `captures-16.js`, `captures-17.js`, `captures-18.js`, `captures-19.js` | Refont les captures de `maquettes/` |

À chaque étape : change le nom du cache (`foulee-v18`) et le nombre de fichiers (53) dans les contrôles s'ils changent dans `service-worker.js`.

**Dépôt public : seulement des données inventées ici.**
