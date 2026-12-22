# Consignes

Les étapes à réaliser, la plus récente en haut. Une seule étape à la fois.

## Consigne 2 — 22 décembre 2026 — L'écran Courir

**Statut : à faire**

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
