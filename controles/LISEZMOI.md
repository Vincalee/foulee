# Contrôles automatiques

Ils ouvrent Foulée dans un navigateur, en 414 x 896, avec un faux relais et des données inventées. Rien n'est envoyé sur internet.

- **Tout lancer :** `./controles/lancer.sh`, une dizaine de secondes. Il faut Node et Playwright avec Chromium.
- **Un seul groupe :** `node controles/etape-14.js 2`
- **Garder les captures :** `CAPTURES=/un/dossier node controles/etape-14.js 6`

Une ligne « ECHEC » donne le nom du contrôle et la valeur trouvée.

| Fichier | Contenu |
|---|---|
| `commun.js` | Serveur local, faux relais, navigateur |
| `etape-13.js` | Repas de l'assistant, 9 groupes |
| `etape-14.js` | Besoin, profil, pesées, tendances, 8 groupes |

À chaque étape : change le nom du cache (`foulee-v13`) et le nombre de fichiers (42) dans les contrôles s'ils changent dans `service-worker.js`.

**Dépôt public : seulement des données inventées ici.**
