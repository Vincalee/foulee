# Consignes

Les étapes à réaliser, la plus récente en haut. Une seule étape à la fois.

## Consigne 3 — 22 décembre 2026 — L'écran Manger

**Statut : à faire**

### Retour sur l'étape 2

- Code relu et testé dans un navigateur en 414 x 896 : ajout, modification, rechargement, allure, sauvegarde, restauration et refus d'un mauvais fichier fonctionnent. Très bon travail.
- Tes choix sont validés, dont « Non indiqué » par défaut et la restauration qui remplace tout.
- Git : redemande son accord à Vincent au début de cette étape. S'il ne veut pas, continue par le site de GitHub sans insister.
- Clavier, dictée et sauvegarde dans Fichiers : Vincent te dira ce que donne le test sur son iPhone. S'il signale un problème, corrige-le avant de commencer.

### À construire dans l'onglet Manger

1. **Un gros bouton orange « Ajouter un repas »**. Il ouvre un formulaire :
   - Photo, facultative : prendre une photo ou en choisir une (champ fichier image, sans forcer l'appareil photo pour laisser les deux choix). Aperçu, puis Changer ou Retirer.
   - « C'est quoi ? » : zone de texte à écrire ou à dicter avec le clavier, avec un exemple du type « Grosse assiette de pâtes, cuites au beurre ».
   - Moment : petit-déjeuner, déjeuner, dîner, collation. Proposé selon l'heure, modifiable.
   - Date et heure, maintenant par défaut.
   - Calories en kcal, facultatif, à la main.
   - Il faut au moins une photo ou un texte pour enregistrer.
2. **La journée** : les repas du jour en mosaïque de photos (une vignette avec le texte s'il n'y a pas de photo), avec des flèches pour changer de jour. Le total des calories s'affiche seulement si au moins un repas en a, en précisant combien de repas sont comptés (exemple : « 1 200 kcal, 2 repas sur 3 »).
3. **Toucher un repas** l'ouvre en entier, avec Modifier, Supprimer (avec confirmation) et une étoile « Favori ».
4. **Repas favoris** : une rangée sous le bouton principal. Un tap ajoute le repas à maintenant, avec un bouton « Annuler » visible quelques secondes. Un favori garde son texte, sa photo et ses calories, même si le repas d'origine est supprimé.

### Pas dans cette étape

L'estimation des calories par IA à partir de la photo viendra après. Prévois seulement un champ `estimation` à `null` dans chaque repas. N'utilise aucun service en ligne et ne mets aucune clé dans le code.

### Brouillon automatique (ta suggestion, retenue)

Pour les formulaires Courir et Manger : garder la saisie en cours si l'iPhone ferme l'appli, et proposer « Reprendre » ou « Effacer » au retour. Le brouillon disparaît après Enregistrer ou Annuler.

### Technique

- **Photos dans IndexedDB, pas dans localStorage**, qui est limité à environ 5 Mo. Réduire chaque photo à 1 000 px maximum sur le grand côté, en JPEG, avec la bonne orientation. Vérifier que les données de position de la photo ne sont pas conservées.
- Demander au navigateur de conserver les données (`navigator.storage.persist`) si c'est disponible.
- Passer la version des données à 2. **Les sorties déjà enregistrées doivent être conservées**, et les sauvegardes de version 1 doivent toujours pouvoir être restaurées.
- La sauvegarde doit contenir les repas, les favoris et les photos. Avant de restaurer, indiquer le nombre de sorties et de repas. Une restauration qui échoue ne doit rien changer.
- Supprimer aussi la photo quand plus aucun repas ni favori ne l'utilise.
- Mêmes règles qu'à l'étape 2 : texte simple, champs en 16 px minimum, bouton Enregistrer atteignable, message clair en cas d'échec, `service-worker.js` à jour.
- Ne pas toucher aux onglets Aujourd'hui et Progrès.
- Dépôt public : aucune vraie donnée ni photo de Vincent.

### À vérifier avant de terminer

- Des sorties enregistrées avec la version actuelle sont toujours là après la mise à jour.
- Ajouter un repas avec photo, avec texte seul, le modifier, le supprimer, l'ajouter depuis un favori.
- Fermer et rouvrir, avec et sans internet : tout est là, photos comprises.
- Sauvegarder, effacer, restaurer avec des photos. Restaurer aussi une sauvegarde de version 1.
- Une grande photo, en hauteur et en largeur, s'affiche dans le bon sens.
- Une saisie interrompue est bien proposée au retour.

### Pour finir

Passe le statut de cette consigne à « faite », ajoute le compte rendu en haut de `RETOURS.md`, puis donne à Vincent 3 choses simples à tester sur son iPhone.

## Consigne 2 — 22 décembre 2026 — L'écran Courir

**Statut : faite**

### Réponses aux questions de l'étape 1

1. L'appli est bien accessible sur l'iPhone (iPhone 11). Le plein écran et l'encoche restent à confirmer par Vincent.
2. On commence par l'onglet Courir.
3. Oui pour installer Git sur le PC, si Vincent est d'accord au moment de le faire. Explique-lui chaque clic. Si ça bloque, continue par le site de GitHub.

### À construire dans l'onglet Courir

1. **Un gros bouton orange « J'ai couru »** en haut. Il ouvre un formulaire :
   - Date (aujourd'hui par défaut).
   - Distance en km (accepter la virgule et le point) et durée (heures, minutes, secondes). L'allure en min/km se calcule toute seule.
   - Fréquence cardiaque moyenne, facultative.
   - « Raconte ta sortie » : une grande zone de texte. La dictée se fait avec le micro du clavier de l'iPhone, donc pas de reconnaissance vocale à programmer.
   - Effort ressenti : un curseur de 1 à 10, avec un mot qui change (1-3 facile, 4-6 modéré, 7-8 dur, 9-10 très dur).
   - « Une douleur ? » Non par défaut. Si oui : l'endroit (pied, cheville, tibia, mollet, genou, cuisse, hanche, dos, autre), le côté (gauche, droite, les deux) et l'intensité de 1 à 10.
   - Boutons Enregistrer et Annuler.
   - Seule la date est obligatoire : on doit pouvoir enregistrer juste un ressenti dicté.
2. **L'historique** en dessous, du plus récent au plus ancien : date, distance, durée, allure, effort, et un repère visible s'il y a eu une douleur. Toucher une sortie l'ouvre en entier, avec Modifier et Supprimer (confirmation avant de supprimer).
3. S'il n'y a aucune sortie, un petit message d'accueil.

### À construire dans les Réglages

- **Sauvegarder mes données** : crée un fichier JSON daté, à enregistrer dans Fichiers sur l'iPhone (feuille de partage si disponible, sinon téléchargement).
- **Restaurer une sauvegarde** : vérifie que le fichier est valide, indique combien de sorties il contient et demande confirmation avant de remplacer les données.

### Technique

- Tout l'enregistrement passe par `storage.js` (localStorage), avec un numéro de version des données et un identifiant unique par sortie, pour pouvoir ajouter les repas et Garmin plus tard.
- Si l'enregistrement échoue, le dire clairement et ne pas effacer ce qui a été saisi.
- Afficher les textes saisis comme du texte simple, jamais comme du HTML.
- Champs en 16 px minimum, pour éviter le zoom automatique de l'iPhone. Le clavier et la barre d'onglets ne doivent pas cacher le bouton Enregistrer.
- Mettre à jour la liste des fichiers et la version du cache dans `service-worker.js`.
- Garder le style actuel. Ne pas toucher aux onglets Aujourd'hui, Manger et Progrès.
- Dépôt public : aucune vraie donnée de Vincent dans le code, les exemples ou les comptes rendus.

### À vérifier avant de terminer

- Ajouter, modifier et supprimer une sortie. Fermer puis rouvrir l'appli : les données sont toujours là.
- Calcul de l'allure : 10 km en 1 h 05 min donne 6:30 /km.
- Sauvegarder, effacer, restaurer : tout revient. Un mauvais fichier est refusé sans rien casser.
- Affichage correct à la taille d'un iPhone 11 (414 x 896).

### Pour finir

Passe le statut de cette consigne à « faite », ajoute le compte rendu en haut de `RETOURS.md`, puis donne à Vincent 3 choses simples à tester sur son iPhone.
