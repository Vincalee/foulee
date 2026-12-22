# Retours

Les comptes rendus de chaque étape, le plus récent en haut.

## 22 décembre 2026 — Étape 1 : le squelette de l'appli

**Lien de l'appli :** https://vincalee.github.io/foulee/

### Ce qui a été fait

- Appli en HTML, CSS et JavaScript simples, sans framework, tout en français.
- Fond sombre, couleur d'accent orange `#E8641B`, police système de l'iPhone.
- 4 onglets fixés en bas : Aujourd'hui, Courir, Manger, Progrès. Chacun affiche son titre et « Bientôt disponible ».
- Un engrenage en haut à droite ouvre une page Réglages vide. Une flèche de retour, non demandée, a été ajoutée pour en sortir.
- Tout est prévu pour l'ajout à l'écran d'accueil : ouverture en plein écran, icône orange marquée « F », nom affiché « Foulée ».
- Dépôt public créé et GitHub Pages activé sur la branche `main`.

### Les fichiers et leur rôle

| Fichier | Rôle |
|---|---|
| `index.html` | Le contenu de l'appli : les pages, les onglets, l'engrenage |
| `style.css` | L'apparence : couleurs, tailles, disposition |
| `app.js` | Le passage d'un onglet à l'autre et l'ouverture des Réglages |
| `storage.js` | Réservé au futur enregistrement des données sur le téléphone (localStorage). Ne contient qu'un commentaire |
| `manifest.webmanifest` | La fiche d'identité de l'appli : nom, icônes, plein écran |
| `service-worker.js` | Garde une copie de l'appli pour qu'elle s'ouvre sans internet. Avec du réseau, la dernière version en ligne est toujours prise |
| `icon-180.png`, `icon-192.png`, `icon-512.png` | L'icône orange « F » en trois tailles |
| `CLAUDE.md` | Les règles permanentes de travail |
| `CONSIGNES.md` | Les prochaines étapes, écrites par l'assistant |
| `RETOURS.md` | Ce fichier |

### Ce qui a été vérifié

- Sur le site en ligne : les 4 onglets et la page Réglages s'affichent.
- Dans Edge, sur le site en ligne : la copie pour l'usage sans internet est bien enregistrée.
- Sur le PC, avant la mise en ligne : l'appli s'ouvre avec le serveur coupé.

**Pas encore vérifié :** l'ajout à l'écran d'accueil, le plein écran et l'affichage autour de l'encoche, sur un vrai iPhone.

### Problèmes rencontrés

- Git et l'outil GitHub ne sont pas installés sur le PC. Les fichiers ont été envoyés par le site de GitHub, dans le navigateur. Cela marche, mais c'est plus lent, et les envois portent tous le nom « Add files via upload » si on ne le change pas.
- Le navigateur intégré à Claude refuse d'installer `service-worker.js` depuis le site en ligne. Le même test réussit dans Edge : le problème vient de ce navigateur, pas de l'appli.

### Questions

1. L'appli s'installe-t-elle et s'ouvre-t-elle bien en plein écran sur l'iPhone ?
2. Par quel onglet commencer, et que doit-il afficher en premier ?
3. Peut-on installer Git sur le PC pour simplifier les prochains envois ?

### Suggestions

- Tester l'appli sur l'iPhone avant l'étape 2.
- Numéroter et dater chaque consigne dans `CONSIGNES.md`, une seule étape à la fois, pour repérer facilement la dernière non faite.
- Prévoir tôt un bouton dans les Réglages pour exporter et réimporter les données : enregistrées seulement sur le téléphone, elles seraient perdues si l'appli était supprimée.
- Si on ajoute un fichier à l'appli, l'ajouter aussi à la liste dans `service-worker.js`, sinon il pourrait manquer sans internet.
