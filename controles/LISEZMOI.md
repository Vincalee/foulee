# Contrôles automatiques

Ils ouvrent Foulée dans un navigateur, en 414 x 896, avec un faux relais et des données inventées. Rien n'est envoyé sur internet.

- **Tout lancer :** `./controles/lancer.sh`, une vingtaine de secondes. Il faut Node et Playwright avec Chromium.
- **Une seule étape :** `./controles/lancer.sh 15`
- **Un seul groupe :** `node controles/etape-14.js 2`
- **Garder les captures :** `CAPTURES=/un/dossier node controles/etape-14.js 6`

Une ligne « ECHEC » donne le nom du contrôle et la valeur trouvée.

| Fichier | Contenu |
|---|---|
| `commun.js` | Serveur local, faux relais, navigateur |
| `etape-13.js` | Repas de l'assistant, 9 groupes |
| `etape-14.js` | Besoin, profil, pesées, tendances, 8 groupes |
| `etape-15.js` | Nouvelle interface, 9 groupes |
| `inventees.js` | Profil, plan, courses et repas inventés de l'étape 15 |
| `captures-15.js` | Refait les captures de `maquettes/etape-15/` |

À chaque étape : change le nom du cache (`foulee-v14`) et le nombre de fichiers (50) dans les contrôles s'ils changent dans `service-worker.js`.

**Dépôt public : seulement des données inventées ici.**
