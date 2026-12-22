# Retours

Les comptes rendus de chaque étape, le plus récent en haut.

## 22 décembre 2026 — Point d'étape : Git installé, étape 3 pas encore commencée

**Où on en est**

- Étape 1 (squelette) : faite et en ligne.
- Étape 2 (écran Courir, sauvegarde) : faite et en ligne depuis le commit `d480d2c`. Compte rendu juste en dessous.
- Étape 3 (écran Manger) : consigne lue, **rien n'est encore construit**. Elle demande d'attendre le résultat des essais sur l'iPhone (clavier et dictée, réouverture, sauvegarde dans Fichiers).

**Ce qui a changé**

- Git est installé sur le PC et connecté à GitHub. Les envois ne passent plus par le site de GitHub. Cela répond à la question 3 de l'étape 2.
- Aucun fichier de l'appli n'a changé depuis l'étape 2.

**Pour relire le travail**

- Fichiers : https://github.com/Vincalee/foulee/tree/main
- Historique : https://github.com/Vincalee/foulee/commits/main
- Changements de l'étape 2 : https://github.com/Vincalee/foulee/commit/d480d2c

## 22 décembre 2026 — Étape 2 : l'écran Courir

**Lien de l'appli :** https://vincalee.github.io/foulee/

### Ce qui a été fait

- **Onglet Courir** : bouton « J'ai couru », formulaire complet, historique du plus récent au plus ancien, page de détail avec Modifier et Supprimer, message d'accueil quand il n'y a aucune sortie.
- **Réglages** : « Sauvegarder mes données » (feuille de partage, sinon téléchargement) et « Restaurer une sauvegarde » (vérification du fichier, nombre de sorties, confirmation).
- **Enregistrement** : tout passe par `storage.js`, avec un numéro de version des données et un identifiant unique par sortie.
- **Sans internet** : la liste des fichiers et la version du cache sont à jour dans `service-worker.js`.

### Choix faits, à valider

- L'effort et l'intensité de la douleur affichent « Non indiqué » tant qu'on ne touche pas au curseur. Sinon, une sortie sans effort renseigné serait notée 5/10 à tort.
- Une date dans le futur est refusée.
- « Annuler » demande une confirmation seulement si quelque chose a été saisi.
- La barre d'onglets se cache pendant la saisie de texte, pour laisser la place au clavier.
- Si les données du téléphone sont illisibles, l'appli le dit et ne les écrase pas. On peut alors restaurer une sauvegarde.
- Restaurer remplace toutes les données actuelles : les sorties ne sont pas fusionnées.

### Les fichiers

| Fichier | Changement |
|---|---|
| `courir.js` | Nouveau : la liste, le formulaire et le détail d'une sortie |
| `reglages.js` | Nouveau : sauvegarder et restaurer |
| `storage.js` | Rempli : lecture, écriture et vérification des données |
| `index.html`, `style.css` | Complétés pour l'onglet Courir et les Réglages |
| `service-worker.js` | Nouveaux fichiers ajoutés, cache en version 2 |

Forme d'une sortie : `id`, `date`, `distanceKm`, `dureeSec`, `fcMoyenne`, `texte`, `effort`, `douleur` (`endroit`, `cote`, `intensite`), `creeLe`, `modifieLe`. Une valeur non renseignée vaut `null`, sauf `texte`, qui est alors vide.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

- Ajouter, modifier et supprimer une sortie. Après rechargement de l'appli, les données sont toujours là, même avec le serveur coupé.
- 10 km en 1 h 05 min donne bien 6:30 /km. La virgule et le point sont acceptés.
- Sauvegarder, effacer, restaurer : tout revient à l'identique. Quatre mauvais fichiers ont été refusés sans rien changer.
- Échec d'enregistrement simulé : un message clair s'affiche et la saisie reste là.
- Du code HTML écrit dans le récit s'affiche comme du texte simple.
- Affichage correct en 414 x 896, champs en 17 px.

**Pas encore vérifié, car il faut un vrai iPhone :** le clavier et la dictée, la feuille de partage vers Fichiers (simulée sur le PC), le plein écran et l'encoche.

### Problèmes rencontrés

- Git n'est pas encore installé : l'accord n'a pas été donné pour l'instant. L'envoi est passé par le site de GitHub.
- Au premier test, les listes « Endroit » et « Côté » n'avaient pas de flèche visible. C'est corrigé.

### Questions

1. Le clavier laisse-t-il bien atteindre le bouton Enregistrer sur l'iPhone ?
2. La sauvegarde arrive-t-elle bien dans Fichiers ?
3. Peut-on installer Git sur le PC ?

### Suggestions

- Toujours noter les sorties depuis l'icône de l'écran d'accueil : sur iPhone, l'appli installée et la page ouverte dans Safari ne partagent pas leurs données.
- Garder un brouillon automatique du formulaire : aujourd'hui, si l'iPhone ferme l'appli avant « Enregistrer », la saisie en cours est perdue.
- Rappeler de faire une sauvegarde quand la dernière date de plusieurs semaines.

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
