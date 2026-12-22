# Retours

Les comptes rendus de chaque étape, le plus récent en haut.

## 22 décembre 2026 — Étape 11 : composer ses repas avec des aliments

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare.

### La table des aliments

| | |
|---|---|
| Source | Anses. 2025. Table de composition nutritionnelle des aliments Ciqual, https://doi.org/10.57745/RDMHWY |
| Version | Ciqual 2025, fichier du 3 novembre 2025 |
| Licence | Licence Ouverte : réutilisation permise, avec la source et la version, sans dénaturer les données |
| Aliments gardés | **3 395** sur 3 484 |
| Calories calculées | 54 |
| Aliments exclus | 89, faute de calories |
| Poids | 266 Ko, environ 77 Ko une fois compressé pour le téléchargement |

- [`aliments.json`](aliments.json) est la table, [`table-aliments/creer-aliments.ps1`](table-aliments/creer-aliments.ps1) le programme qui la fabrique.
- La source et la version sont affichées dans Manger et dans les Réglages, avec les valeurs adaptées (traces, « < x », calories calculées).
- **La formule 4/4/9/2 oublie l'alcool.** Elle donnait 0 kcal à un calvados. Sans calories dans la source, un aliment n'est donc gardé que si l'Anses y note 0 g d'alcool. Trois sont exclus pour cela : « Eau de vie type calvados », « Pastis, prêt à boire (1+ 5) » et « Baba au rhum, artisanal ».

### Ce qui a été fait

- **Manger** : quatre parties, recherche, poids, correction avec « Annuler », « Créer mon aliment », « Calories seulement », repas favoris, « Copier depuis hier », photo ou note à part.
- **Affichage** : « 10,3 km » et « 1 h 00 » partout.
- **Données en version 7** : `repas[].aliments`, `favoris[].aliments` et `alimentsPerso`. Chaque aliment garde une copie de son nom et de ses valeurs pour 100 g.
- **`recent.json`** : `repas[].aliments` et `repas[].totaux`. `auMoins` nomme les totaux où il manque une valeur. L'[exemple](exemples/recent-exemple.json) est à jour.

| Fichier | Rôle |
|---|---|
| [`aliments.js`](aliments.js) | Les calculs et la recherche |
| [`repas.js`](repas.js) | Ajouter, corriger, déplacer, copier |
| [`aliment-ecran.js`](aliment-ecran.js) | Recherche, poids, aliment créé, favori |
| [`manger.js`](manger.js) | La journée, les photos et les notes |

### Les trois premiers résultats de chaque recherche

| Recherche | 1 | 2 | 3 |
|---|---|---|---|
| pates | Pâtes sèches, standard, cuites, sans sel ajouté | Pâté (aliment moyen) | Pâté ou terrine de campagne |
| pâtes | Pâtes sèches, standard, cuites, sans sel ajouté | Pâtes sèches, aux oeufs, cuites, sans sel ajouté | Pâtes fraîches, aux oeufs, cuites, sans sel ajouté |
| poulet roti | Poulet, viande et peau rôties/cuites au four | Poulet, cuisse, viande rôtie/cuite au four | Poulet, aile, viande et peau rôties/cuites au four |
| oeuf | Oeuf dur | Oeuf poché | Oeuf à la coque |
| œuf | Oeuf dur | Oeuf poché | Oeuf à la coque |
| riz | Riz blanc, cuit, sans sel ajouté | Riz thaï, cuit, sans sel ajouté | Riz rouge, cuit, sans sel ajouté |
| banane | Banane, chair sans peau, crue | Banane plantain, crue | Banane plantain, cuite |
| yaourt | Yaourt ou lait fermenté, nature | Yaourt ou lait fermenté, nature, 0% MG | Yaourt ou lait fermenté, nature ou aux fruits (aliment moyen) |
| pain | Pain (aliment moyen) | Pain blanc, sans sel ajouté | Pain blanc (par ex. : baguette, boule…) |

### À relire en priorité : là où la consigne laissait un choix

1. **Protéines** : la table donne deux calculs. Foulée prend celui du règlement européen (azote x 6,25), comme pour les calories et les emballages.
2. **Le cuit passe avant le cru** pour les céréales, les viandes, les poissons, les œufs et certains légumes, comme les pommes de terre.
3. **La table est téléchargée avec l'appli**, pour marcher sans connexion même si Manger n'a jamais été ouvert. Elle n'est lue qu'à l'ouverture de Manger.
4. **« 100 ml ≈ 100 g »** apparaît aussi pour les jus, sodas, boissons végétales, bières et vins. Pas pour les sirops, les huiles ni les alcools forts.
5. **Poids** : plus de 0, jusqu'à 5 000 g. « Calories seulement » : jusqu'à 10 000 kcal.
6. **Mon aliment** : refusé au-dessus de 900 kcal pour 100 g, pour repérer les kJ recopiés par erreur. Le modifier ne change pas les repas déjà notés.
7. **Anciens repas et favoris** : leurs calories comptent, leurs protéines, glucides et lipides sont « inconnus ». Un ancien repas sans calories est signalé sous le total.
8. **Photo ou note** : plus de champ « calories », sauf sur un ancien repas qui en avait.
9. **`recent.json` trop gros** : les aliments des 30 derniers jours restent, les totaux restent partout, et `alimentsDepuis` donne la date.
10. **Après minuit**, un ajout déjà commencé va dans le jour choisi au départ.

### Ce qui a été vérifié sur le PC, avec des repas inventés

938 contrôles réussis : 137 nouveaux, et les 801 des étapes 5 à 10.

- **Table** : 27 aliments courants relevés à la main sur le site de l'Anses, tous identiques.
- **Calculs** : arrondis, inconnus, traces, poids à virgule, poids nul ou absurde.
- **Recherche** : environ 2 ms par recherche dans la table entière.
- **Taille de `recent.json`** : 338 Ko pour 90 jours à 24 aliments par jour. Avec 120 aliments par jour, le détail se réduit à 30 jours et le fichier fait 525 Ko.
- **Anciennes données** : version 6, favoris et photos visibles et comptés, sauvegarde aller-retour. À part : une sauvegarde de chaque version, de 2 à 6, est relue avec ses repas et ses favoris. La version 1 date d'avant les repas.
- **Écrans** : ajout à la suite, correction, déplacement, annulation, brouillon, minuit, un an de repas. Affichage en 414 x 896, et avec 560 de haut pour imiter le clavier ouvert.
- À part, serveur coupé : la recherche marche avec les 3 395 aliments.

**Pas vérifié :** l'iPhone, son vrai clavier et VoiceOver.

**À savoir :** un an à 12 aliments par jour prend environ 0,8 million de caractères sur le téléphone. La place totale dépend de Safari, souvent autour de 5 millions, partagée avec les courses. Ce n'est pas un problème aujourd'hui, mais il faudra y penser dans quelques années.

## 22 décembre 2026 — Étape 10 : l'écran Progrès et mes objectifs

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare.

### Ce qui a été fait

- **Mes objectifs**, depuis Progrès et les Réglages : courses et allures en footing, un principal par genre, « Terminés » avec le résultat.
- **Progrès** : les quatre cartes, avec deux graphiques à toucher.
- **Aujourd'hui** : le compte à rebours suit l'objectif principal. Sans objectif de course, il garde la course du plan.
- **Après une course** : « Tu l'as courue ? », la course du jour est proposée et le temps officiel se corrige. Puis le choix de l'objectif suivant.
- **Données en version 6** : `objectifs`, et `test` dans une sortie. Sauvegardes de versions 1 à 5 toujours utilisables.
- **`recent.json`** : `objectifs` et `sorties[].test` en plus. L'[exemple](exemples/recent-exemple.json) est à jour.

| Fichier | Rôle |
|---|---|
| [`progres.js`](progres.js) | Les calculs, avec tous les seuils en haut |
| [`objectifs.js`](objectifs.js) | Les règles des objectifs |
| [`graphiques.js`](graphiques.js) | Le dessin |
| `progres-ecran.js`, `objectifs-ecran.js` | L'affichage |

### Les formules

| Quoi | Calcul |
|---|---|
| Temps, d'après un effort | temps × (distance visée ÷ distance courue)^1,06, à ± 2 %, ou ± 5 % si la distance visée dépasse 2,5 fois celle courue |
| Temps, d'après les footings | allure des footings moins 65 à 35 s/km = allure sur 10 km, puis la même formule |
| Allure des footings | médiane des 5 dernières courses de la bande, sur 6 semaines, au moins 3 courses |
| Bande cardio | de 2 sous à 4 au-dessus de la fréquence visée, au moins 3 km |
| Tendance du graphique | médiane des 5 dernières courses de la bande, à partir de 3 |
| Séance sans distance | durée ÷ allure des footings |

**Leurs limites**
- La formule suppose un entraînement adapté à la distance. Vers un marathon, elle est souvent trop optimiste.
- L'écart de 35 à 65 s/km est une moyenne, pas une mesure de Vincent. Un test donne mieux.
- Rien ne corrige le dénivelé, la chaleur, le vent ni la fatigue. Les trails et le tapis comptent comme les autres courses.
- Une séance de qualité est estimée à l'allure des footings : ses kilomètres prévus sont un peu trop bas.

### À relire en priorité : là où la consigne laissait un choix

1. **Plusieurs efforts récents** : celui qui donne le temps le plus rapide est gardé, pas le dernier.
2. **Test** : jamais utilisé sans la distance et le temps du test seul. Un bouton dit « Le test, c'était toute la sortie ». Une séance « course » est prise en entier.
3. **Le résultat d'un objectif relié à une course** sert aussi de référence, avec le temps officiel.
4. **Plus longue sortie trop courte** : aucun temps n'est donné, même avec un test récent.
5. **Test ou course** : au moins 1 km. Les 3 km ne concernent que les courses à effort 9 ou 10.
6. **Sans objectif d'allure** : pas d'estimation par les footings. Les séances sans distance sont estimées avec les 5 dernières courses.
7. **Séances passées par Vincent** : elles ne comptent plus dans « prévu ».
8. **Douleur récente** : la même fenêtre que le coach, 14 jours compris.
9. **Rien n'est choisi à la place de Vincent** quand le principal est terminé : Foulée demande. Seul le premier objectif d'un genre devient principal tout seul.
10. **« Atteint »** est toujours un geste. Pour une course, le résultat dit aussi si le temps visé est atteint.
11. **Période** : en haut de l'écran, avec la mention « Période du graphique d'allure », car elle ne change que la carte 2.
12. **« Voir les chiffres »** sous chaque graphique : un tableau, en plus du résumé pour VoiceOver.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

801 contrôles réussis.

- **Calculs, 60 contrôles** : chaque seuil juste avant et juste après, 5 km, semi, marathon, tests récents et vieux, semaines de nouvelle année, règles des objectifs.
- **Écrans, 69 contrôles** : sans donnée, une course, quatre ans de courses, une sortie de 160 km, avec et sans plan, changement de principal, course passée, plan différent, saisie gardée pendant une mise à jour, sauvegarde. Aucune étiquette ne se chevauche.
- **Étapes 5 à 9 refaites, 672 contrôles**, dont ceux qui cherchent un secret, une photo ou une adresse dans les envois.
- À part, serveur coupé : l'écran Progrès s'ouvre. Affichage en 414 x 896.

**Pas vérifié :** l'iPhone et VoiceOver.

## 22 décembre 2026 — Étape 9 : la boîte aux lettres de l'assistant

**Lien de l'appli :** https://vincalee.github.io/foulee/

**Vincent attend la relecture de [`relais/worker.js`](relais/worker.js) avant de créer la clé GitHub et de mettre à jour le relais.** D'ici là, Foulée marche comme avant avec le relais version 2.

### Ce qui a été fait

- **Relais version 3** : quatre demandes fixes pour la boîte, secret facultatif `CLE_GITHUB`. Les demandes Garmin n'ont pas changé.
- **Réglages, « Mon assistant »** : désactivé par défaut, avec l'explication, Activer, Envoyer maintenant, Arrêter et l'heure du dernier envoi.
- **Aujourd'hui** : propositions et nouveau plan en haut de l'écran.
- **Guide** : [étape 9](relais/GUIDE.md), « Ouvrir la boîte aux lettres ».
- **Exemples inventés** : [`recent-exemple.json`](exemples/recent-exemple.json) et [`historique-exemple.json`](exemples/historique-exemple.json).

| Fichier | Rôle |
|---|---|
| [`boite.js`](boite.js) | Prépare ce qui part et vérifie ce qui arrive |
| [`assistant.js`](assistant.js) | Quand envoyer, réponses, affichage |

### Pour l'assistant : lire la boîte

- `sorties[].douleur` : absent = pas racontée, `null` = racontée sans douleur.
- `propositions[].reponse` : `en-attente`, `acceptee`, `refusee`, `lue` ou `plus-valable`, avec `raison` si besoin.
- `avertissements` : ce que Foulée n'a pas pu lire dans tes fichiers.
- Un message est limité à 5 000 caractères, un titre à 200, un fichier à 50 propositions de 50 changements.
- Garde le même `id` tant qu'une proposition est la même. Un `id` déjà répondu n'est jamais réaffiché.
- `deplacer` reste dans la même semaine, comme à la main.

### À relire en priorité

1. **Dépôt privé** : vérifié juste avant chaque écriture, et aussi avant chaque lecture. Il faut `private: true`, `visibility: "private"` et le bon nom. Il reste un très court instant entre la vérification et l'écriture : GitHub ne permet pas de faire les deux ensemble.
2. **Encodage** : le téléphone envoie du base64. Le relais vérifie sa forme, le JSON et l'étiquette `application`, puis le transmet.
3. **Deux envois simultanés** : le relais relit la version du fichier et réessaie une fois. Le dernier envoi gagne.
4. **Seules les informations nommées une par une sont copiées.** Une nouvelle donnée ne partira jamais par accident. Les identifiants Garmin et ceux des photos ne partent pas.
5. **10 minutes** : le délai compte les échanges, pas seulement les envois. Foulée relit donc la boîte au plus toutes les 10 minutes.
6. **Proposition affichée puis dépassée** : Accepter revérifie tout. Si le plan a changé, rien ne s'applique et la carte se met à jour.
7. **Déconnecter le relais arrête aussi « Mon assistant ».** Il faut le réactiver ensuite.
8. **Plan envoyé puis supprimé par Vincent** : il n'est pas reproposé tant que le fichier ne change pas.

### Ce qui a été vérifié sur le PC, avec un faux GitHub et des exemples inventés

672 contrôles réussis. Le dépôt `foulee-prive` n'a pas été ouvert.

- **Relais, 137 contrôles** : mot de passe, site et méthode sur chaque demande, dépôt public ou douteux, clé absente, refusée ou expirée, limite, panne, taille, contenu, envois simultanés. Aucun secret dans les réponses ni les journaux.
- **Appli, 92 contrôles** : relais version 2, sans clé, sans internet, délais, propositions acceptées, refusées, dépassées et mal formées, tout ou rien, nouveau plan, arrêt pendant un échange. Les fichiers envoyés ne contiennent ni secret, ni photo, ni adresse du relais.
- **Étapes 5 à 8 refaites, 443 contrôles.**
- À part, serveur coupé : l'appli s'ouvre, avec la carte de l'assistant. Affichage en 414 x 896.
- **Calcul du relais** : environ 6 ms sur ce PC pour vérifier 880 Ko. Un envoi normal est bien plus petit. **Le temps réel chez Cloudflare reste à mesurer.**

### Ce qui n'a pas pu être vérifié

- Le vrai GitHub, le vrai Cloudflare et l'iPhone.
- La documentation lue ne dit pas quel code GitHub renvoie pour une clé expirée. Le relais attend 401, l'usage courant.
- Elle ne dit pas non plus si une version dépassée donne 409 ou 422. Le relais traite les deux de la même façon.
- Le droit « Metadata » en lecture n'y est pas expliqué. Le guide dit qu'il peut s'ajouter seul.
- Les écrans de création de la clé, marqués 👁 dans le guide.

### À savoir

GitHub garde chaque envoi, donc le dépôt privé grossit avec le temps. Seule la suppression du dépôt efface tout.

## 22 décembre 2026 — Étape 8 : le plan et le coach du matin

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare.

### Ce qui a été fait

- **Réglages, « Mon plan »** : importer, remplacer, supprimer. Un fichier refusé donne l'endroit du problème, par exemple « Semaine 1, séance 2 (s1-mer) : le genre n'est pas connu ».
- **Courir, « Plan »** : la semaine jour par jour, avec des flèches. Une séance s'ouvre pour la déplacer, la passer, la marquer faite ou revenir au plan d'origine.
- **Séance faite** : la course du même jour est proposée, dans Aujourd'hui et dans le plan. « Oui, faite » ou « Non ».
- **Aujourd'hui** : compte à rebours, décision du coach avec ses raisons, deux questions, « Je ne le sens pas », séance de demain.
- **Pas** : « Lu chez Garmin à 11:05 » et le conseil de synchronisation.
- **Données en version 5** : `plan`, `changements` et `points`, inclus dans la sauvegarde. Versions 1 à 4 toujours utilisables.
- **Exemple inventé** : [`exemples/plan-exemple.json`](exemples/plan-exemple.json).

### Les fichiers

| Fichier | Rôle |
|---|---|
| [`coach.js`](coach.js) | Les règles, avec tous les seuils en haut |
| [`plan.js`](plan.js) | Vérifier, adapter et remplacer un plan |
| `coach-ecran.js`, `plan-ecran.js` | L'affichage |

**Pour le futur chat :** une adaptation a la forme `{ seanceId, action, date, sortieId }`, avec `deplacer`, `passer`, `faire`, `refuser`, `remettre` ou `retablir`. `Stockage.adapterPlan` est le seul chemin, utilisé aussi à la main. Le chat n'est pas construit.

### À relire en priorité : là où la consigne laissait un choix

1. **« Sans douleur » veut dire racontée sans douleur.** Une course Garmin non racontée ne compte pas dans les 3 courses. Celle du jour non plus : sinon la séance dure reviendrait juste après un footing.
2. **Une douleur racontée dans une course du jour compte tout de suite**, comme celle du point du matin. Sans intensité, elle vaut une petite douleur (orange).
3. **Séance « qualite » ou « test » allégée** : toujours un footing facile de 30 min au maximum, jamais plus que prévu. Le texte `legere` n'est pas utilisé, car il peut encore contenir du rapide.
4. **Sortie longue** : version légère avec un signal de fatigue, footing facile avec une petite douleur.
5. **Sans texte `legere`** : deux tiers de la durée prévue.
6. **Rouge pour douleur** : le gainage reste proposé, « seulement si ça ne réveille pas la douleur ».
7. **Règle des 14 jours sans autre signal** : orange, et seule la séance dure est remplacée.
8. **Jour de course (`course`)** : la règle des 14 jours ne s'applique pas. En orange : « sans chercher de temps ».
9. **Rien de prévu** : « Repos prévu », et rouge seulement en cas de douleur qui l'exige.
10. **Cœur au repos** : les 14 jours avant aujourd'hui, sans compter aujourd'hui.

### Remplacer un plan

- Gardés : les séances d'avant aujourd'hui, et toutes celles déjà faites.
- Une séance identique dans les deux plans (même identifiant, même date, même genre) garde son déplacement.
- Si deux plans différents utilisent le même identifiant, l'ancienne séance est renommée. Rien n'est mélangé.
- Une séance faite en avance n'est pas proposée une seconde fois.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

443 contrôles réussis.

- **Règles et plan, 105 contrôles** : chaque ligne du tableau, chaque seuil juste avant et juste après, données absentes, 14 jours avec un récit et avec un point du matin, 19 mauvais fichiers, remplacement, changement d'heure de mars et nouvelle année.
- **Écrans, 50 contrôles** : import, questions, choix, avertissement, séance faite, déplacer, passer, revenir, sauvegarder, restaurer. Données d'avant intactes.
- **Étapes 5 à 7 refaites, 288 contrôles**, avec le relais retouché par l'assistant.
- À part, serveur coupé : l'appli s'ouvre avec le coach et la photo.
- Affichage en 414 x 896.

### Problèmes rencontrés et corrigés

- Les choix « Courses / Tout / Plan » et « 1 à 5 » passaient à la ligne.
- En rouge, la séance mise de côté n'était pas nommée.

**Pas encore vérifié :** l'affichage et l'import du fichier sur l'iPhone, et le coach avec de vraies données.

### Questions

1. Les 10 choix ci-dessus sont-ils bons, surtout le premier ?
2. Le plan de Vincent peut-il lui être envoyé dans ce format ?

### Suggestions

- Donner un texte `legere` à chaque footing, sortie longue et renforcement : c'est plus précis que « deux tiers ».
- Dans le plan, éviter les séances exigeantes deux jours de suite : l'appli le signalerait dès l'import.

## 22 décembre 2026 — Relecture de l'étape 7 par l'assistant

- Relais version 2 relu et testé dans le moteur de Cloudflare avec un faux Garmin, puis avec Foulée. **Il peut être installé.**
- Deux retouches faites par l'assistant dans `relais/worker.js` : une période sans activité (réponse 204) renvoie une liste vide au lieu d'une panne, et le score de sommeil est cherché sous plusieurs formes possibles, puisque la documentation ne la montre pas.
- Les autres choix de l'étape 7 sont validés.

## 22 décembre 2026 — Étape 7 : toutes les activités, les pas et la forme

**Lien de l'appli :** https://vincalee.github.io/foulee/

**À faire avant tout le reste : relire le nouveau [`relais/worker.js`](relais/worker.js).** Le propriétaire de l'appli ne met à jour son relais qu'après cette relecture. En attendant, Foulée continue de recevoir les courses avec l'ancien relais.

### Ce qui a été fait

- **Relais, version 2** : `/activites` (31 jours au maximum), `/jours` (7 jours au maximum) et le numéro de version dans `/test`. `/courses` répond comme avant.
- **Courir** : choix « Courses » ou « Tout ». Dans « Tout », chaque mois affiche le nombre d'activités et la durée totale, sans kilomètres. Une autre activité s'ouvre et peut être supprimée.
- **Aujourd'hui** : Ma nuit, Ma forme, Mes pas, les activités du jour et « Coach du matin : bientôt ». Aucun conseil.
- **Historique** : le même bouton importe tout. Si les courses sont déjà importées, il propose « Compléter avec mes autres activités ».
- **Réglages** : « Ton relais doit être mis à jour » avec l'ancien relais.
- **Données en version 4** : `activites` et `jours`, inclus dans la sauvegarde. Versions 1 à 3 toujours utilisables.
- **Guide** : partie 8 « Mettre à jour le relais », secrets et journaux corrigés d'après les vrais écrans.

### Les demandes à Garmin, d'après sa documentation

| Donnée | Demande | Limite de Garmin |
|---|---|---|
| Activités | `/activitylist-service/activities/search/activities`, sans type | Non indiquée |
| Sommeil | `/sleep-service/sleep/dailySleepSummariesByDate` | 31 jours |
| Variabilité cardiaque | `/hrv-service/hrv/daily/{début}/{fin}` | Non indiquée |
| Pas, cœur au repos, Body Battery au réveil | `/usersummary-service/usersummary/daily` | Un jour à la fois |

Le Body Battery au réveil n'existe que dans la dernière demande, un jour à la fois. C'est pourquoi `/jours` est limité à 7 jours : 10 appels en temps normal, et moins de 50 dans le pire cas testé.

### À relire en priorité dans le relais

1. **Le score de sommeil** est lu dans `sleepScores.overall.value`. La documentation ne décrit pas cette forme : elle vient de ce que je connais de Garmin. Si elle est différente, le score affichera « Pas de donnée » et le reste fonctionnera.
2. **Une partie absente ou en erreur vaut `null`**, sans bloquer le reste. Seuls « trop de demandes » et un échec complet donnent une erreur.
3. **Zéro pas vaut « pas de donnée »**, car Garmin peut envoyer 0 quand la montre n'est pas synchronisée.
4. Les activités gardent le type de Garmin, limité aux lettres simples, chiffres et `_`. Le reste devient `other`.

### Choix faits, à valider

- Après la mise à jour du relais, les 30 derniers jours sont relus une fois, pour récupérer les autres activités.
- « Compléter » relit tout depuis le début avec `/activites`, sans doublon.
- Une donnée absente n'efface jamais une donnée déjà reçue.
- Les jours de forme s'accumulent à partir de maintenant : 30 jours, puis les 3 derniers jours relus à chaque fois. Pas d'import des années passées.
- « dans ton habitude », « sous » ou « au-dessus » compare seulement la variabilité à la zone donnée par Garmin.
- Les noms français couvrent les types que je connais. Garmin ne publie pas sa liste dans la documentation.
- Un bouton « Actualiser » est aussi dans Aujourd'hui.
- Une course faite avant l'import garde son ressenti. Si Garmin change ensuite le type d'une activité, Foulée ne le suit pas.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

288 contrôles réussis.

- **Relais, 110 contrôles** : mot de passe, autre site, secret absent, lecture seule, dates et pannes sur toutes les demandes. Données partielles ou absentes. Ni titre, ni lieu, ni note, ni identifiant de compte dans les réponses.
- **Étapes 5 et 6 refaites** : 48 contrôles avec l'ancien relais, les mêmes 48 avec le nouveau, et 40 pour l'historique des courses.
- **Nouveautés, 42 contrôles** : passage de l'ancien au nouveau relais, puis retour à l'ancien. Complément avec arrêt, coupure et reprise, sans doublon. Récits et repas intacts, sauvegarde et restauration identiques.
- À part, serveur coupé : l'appli s'ouvre, avec la photo, la nuit et les activités.
- Affichage en 414 x 896.

| Mesure sur le PC | Résultat |
|---|---|
| Place : 1 199 courses, 3 650 autres activités et 730 jours de forme | 862 000 caractères, sur environ 5 millions dans ce navigateur |
| Ouvrir Aujourd'hui ou Courir | 0,01 seconde |

### Problème rencontré et corrigé

- Quand Garmin répondait « trop de demandes », « Reprendre » envoyait une demande de trop avec l'ancien relais.

**Pas encore vérifié :** le nouveau relais chez Cloudflare, les vraies réponses de Garmin pour les pas, le sommeil et la forme, les vrais noms de types d'activités, et l'affichage sur l'iPhone.

### Questions

1. Le relais version 2 peut-il être installé tel quel ?
2. Après la mise à jour : quelles activités s'affichent « Autre activité », et quelles données restent à « Pas de donnée » ?

### Suggestions

- Après la première vraie réponse, compléter les noms d'activités et confirmer le score de sommeil.
- L'écran Progrès peut maintenant montrer les courses, les pas et la forme dans le temps.

## 22 décembre 2026 — Étape 6 : importer tout l'historique Garmin

**Lien de l'appli :** https://vincalee.github.io/foulee/

**Avant de lancer l'import : faire une sauvegarde** (Réglages, « Sauvegarder mes données »).

### Ce qui a été fait

- **Réglages, « Garmin », « Historique »** : bouton « Importer tout mon historique », mois en cours de lecture, nombre de courses trouvées, « Arrêter », « Reprendre » et « Chercher encore plus loin ».
- **Courir** : sorties regroupées par mois, avec leur nombre et le total de kilomètres. 3 mois affichés, puis 12 de plus à chaque « Voir plus ».
- « Raconte ta sortie » seulement pour les 30 derniers jours.
- En revenant d'une sortie, la liste reste au même endroit.
- `relais/worker.js` n'a pas changé : rien à faire chez Cloudflare.
- La forme des données n'a pas changé (version 3). Les sauvegardes de versions 1 à 3 restent utilisables.

### Comment l'import fonctionne

- Il part du 31e jour en arrière, juste avant ce que lit la mise à jour normale, et non de la plus ancienne course connue. Ainsi il ne peut pas laisser de trou, même après une restauration.
- Une période de 31 jours à la fois, avec 0,8 seconde de pause. Les courses sont enregistrées avant l'avancement : au pire, une période est relue, sans doublon.
- Pendant l'import, la mise à jour normale attend. Elle repart ensuite.
- Fin : 24 mois sans course, janvier 2008, ou refus de Garmin.
- **Refus ou panne ?** Le relais ne fait pas la différence entre « trop ancien » et « Garmin en panne ». Foulée essaie donc deux fois, puis fait le test de connexion. Si le test marche, c'est une fin normale. S'il échoue, l'import se met en pause avec une erreur. Une panne limitée à une seule période pourrait être prise pour une fin : « Chercher encore plus loin » réessaie au même endroit.

### Choix faits, à valider

- L'écran reste allumé pendant l'import, si l'iPhone le permet.
- Après un problème, l'import ne repart pas tout seul : il faut toucher « Reprendre ».
- L'import s'arrête un peu avant que le stockage soit plein, pour laisser de la place aux prochains récits et repas.
- Déconnecter Garmin ou restaurer une sauvegarde remet l'avancement à zéro. Relancer l'import ne crée pas de doublon.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

88 contrôles réussis, dont 48 pour les fonctions de l'étape 5, refaits après les changements.

- 3 000 courses sur 10 ans, toutes importées une seule fois, sans trou entre les périodes et avec une seule demande à la fois.
- Arrêt et reprise, vraie fermeture de l'appli en plein import, coupure de réseau, trop de demandes, clé refusée partout, période trop ancienne, 24 mois vides, janvier 2008.
- Deuxième import sans doublon. Une sortie supprimée ne revient pas. Doublon avec une ancienne saisie manuelle bien proposé.
- Stockage plein : message clair, rien de perdu, un récit peut encore être enregistré, et l'import reprend une fois la place libérée.
- Récit, effort, douleur, repas, favoris et photo intacts. Sauvegarde et restauration complètes. Pas de secret dans la sauvegarde.
- Affichage en 414 x 896.

| Mesure avec 3 000 courses, sur le PC | Résultat |
|---|---|
| Place prise | 630 000 caractères, sur environ 5 millions disponibles dans ce navigateur |
| Fichier de sauvegarde, sans photo | 0,63 Mo |
| Ouvrir Courir | 0,02 seconde |
| Afficher les 3 000 sorties d'un coup | 0,24 seconde |

L'iPhone sera plus lent, et sa place disponible n'a pas été mesurée.

**Pas encore vérifié :** l'import avec le vrai Garmin, sa limite de demandes (elle n'est pas publiée), sa réponse pour des périodes très anciennes, et l'écran gardé allumé sur l'iPhone. Avec les pauses, 10 ans demandent environ 150 périodes : je m'attends à quelques minutes.

### Questions

1. Combien de courses ont été trouvées, et l'import s'est-il arrêté en route ?
2. Quelle est la suite : Progrès, qui a maintenant tout l'historique, ou Aujourd'hui avec le sommeil et la variabilité cardiaque ?

### Suggestions

- Pour Progrès : kilomètres par semaine et par mois, comparaison d'une année à l'autre, allure et fréquence cardiaque dans le temps.
- Si Garmin s'arrête souvent sur « trop de demandes », allonger la pause.

## 22 décembre 2026 — Étape 5 : le relais Garmin

**Lien de l'appli :** https://vincalee.github.io/foulee/

**À faire avant tout le reste : relire [`relais/worker.js`](relais/worker.js).** Le propriétaire de l'appli ne doit créer sa clé et installer le relais qu'après cette relecture. Rien n'a été mis en ligne chez Cloudflare, et aucun compte n'a été créé.

### Ce qui a été fait

- **`relais/worker.js`** : le relais, en un seul fichier, à coller chez Cloudflare. Deux demandes possibles : `/test` et `/courses?debut=…&fin=…`.
- **`relais/GUIDE.md`** : l'installation clic par clic, le renouvellement de la clé et la coupure d'urgence.
- **`garmin.js`** : la connexion dans les Réglages, la mise à jour automatique et les doublons.
- **Courir** : bouton « Actualiser », « Raconte ta sortie » sur les sorties importées, carte « Est-ce la même sortie ? », heure de la sortie, Trail ou Tapis.
- **Données en version 3** : les sorties peuvent avoir `garminId`, `type` et `heure`. La liste `garminIgnorees` retient les courses supprimées. Les données et sauvegardes de versions 1 et 2 restent utilisables.

### Offre gratuite de Cloudflare

- 100 000 demandes par jour, 10 ms de calcul par demande et 50 appels vers l'extérieur par demande. Le relais en fait 8 au maximum, donc cela suffit.
- Carte bancaire : les pages de Cloudflare annoncent qu'il n'en faut pas. Je ne l'ai pas vérifié en créant un compte. Le guide dit de s'arrêter si une carte est demandée.

### À relire en priorité dans le relais

1. **La forme de la réponse de Garmin quand il donne le jeton n'est pas documentée.** Le relais accepte `access_token`, `accessToken`, `token` ou le jeton seul. Sinon il répond « le relais n'a pas reconnu le jeton », sans rien montrer.
2. Le mot de passe est envoyé encodé (`Bearer` + `encodeURIComponent`), pour accepter les accents. Le relais compare deux empreintes SHA-256, en entier.
3. La limite au site `https://vincalee.github.io` protège des autres sites web, pas d'un programme qui imiterait l'en-tête. C'est le mot de passe qui protège vraiment, d'où sa longueur.
4. Il n'y a pas de blocage après plusieurs mauvais mots de passe. Avec 5 mots au hasard, je pense que c'est acceptable.
5. Cloudflare garde par défaut un journal des visites, avec les dates demandées. Le guide explique comment le couper.

### Choix faits, à valider

- Une course déjà importée n'est plus jamais modifiée. Si une distance est corrigée ensuite sur Garmin, Foulée ne la suit pas.
- « Réunir » garde le récit, l'effort et la douleur, et prend les chiffres de Garmin.
- Tant qu'on n'a pas répondu à la question du doublon, la course Garmin n'est pas dans la liste.
- Un doublon n'est cherché que quand une course arrive de Garmin. Si on saisit à la main une sortie déjà importée, rien n'est proposé.
- Marge de 7 jours à chaque mise à jour. Après une longue absence, retour en arrière d'un an au maximum.
- Après une restauration, les 30 derniers jours sont relus.
- Le relais accepte toutes les courses à pied de Garmin. Piste et rue sont affichées comme de la route, ultra comme du trail, virtuel et intérieur comme du tapis.
- Le rappel de fin de clé est affiché dans Courir et dans les Réglages, sans notification.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

Relais, avec un faux Garmin : 53 contrôles réussis.
- Bon et mauvais mot de passe, secret manquant ou trop court, autre site, dates invalides, demandes inconnues. Dans tous les cas refusés, Garmin n'est jamais appelé.
- Clé expirée, jeton périmé, trop de demandes, panne, réponse incompréhensible, plus de 50 courses.
- La réponse contient seulement les sept informations prévues. Ni nom, ni lieu, ni clé, ni jeton, ni mot de passe. Aucun journal.

Foulée, reliée au vrai code du relais et au faux Garmin : 47 contrôles réussis.
- Première connexion, nouvelle sortie, deuxième mise à jour sans doublon, réunion, « Garder les deux », sortie supprimée, sans internet, longue absence.
- Pas de mot de passe ni d'adresse du relais dans la sauvegarde. Rien dans la console. Déconnecter efface tout, même pendant une mise à jour.
- Sorties et repas existants intacts. À part, serveur coupé : l'appli s'ouvre, et une photo enregistrée avant la mise à jour est toujours là.
- Affichage en 414 x 896, champs en 17 px.

**Pas encore vérifié :** le relais chez Cloudflare même (il a été testé dans un navigateur, dont le fonctionnement est proche mais pas identique), les vraies réponses de Garmin, les écrans de Cloudflare et de Garmin décrits dans le guide, et la connexion sur l'iPhone.

### Requêtes prévues pour plus tard

Le sommeil et la variabilité cardiaque s'ajoutent dans la liste `ROUTES` du relais, avec les adresses notées à l'étape 4. Rien n'est activé.

### Questions

1. Le relais peut-il être installé tel quel ?
2. Faut-il que Foulée suive les corrections faites ensuite sur Garmin ?

### Suggestions

- Après la première vraie connexion, simplifier la lecture du jeton pour ne garder que la forme utilisée par Garmin.
- Prochaine étape possible : l'écran Aujourd'hui avec le sommeil et la variabilité cardiaque, ou l'écran Progrès, qui a maintenant des données.

## 22 décembre 2026 — Étape 4, partie A : accès direct à Garmin impossible

**Résultat : Garmin bloque les appels venant d'une appli web.** Comme demandé, la partie B n'est pas construite. Aucun fichier de l'appli n'a changé, aucun compte ni service n'a été créé, aucune vraie clé n'a été utilisée.

### Le test

Fait le 22 décembre 2026 avec une fausse clé et un faux jeton, depuis `https://vincalee.github.io`, puis en lisant directement les réponses du serveur.

| Requête | Réponse à la vérification préalable (`OPTIONS`) | Réponse à la requête elle-même, hors navigateur | Dans le navigateur |
|---|---|---|---|
| Jeton : `POST /personalapitoken-service/personal-api/personal-api-key/token` | 403, sans aucun en-tête `Access-Control-Allow-*` | 401, sans aucun en-tête `Access-Control-Allow-*` | Bloquée, réponse illisible |
| Activités : `GET /activitylist-service/activities/search/activities` | 403, sans aucun en-tête `Access-Control-Allow-*` | 401 « Token is not active », sans aucun en-tête `Access-Control-Allow-*` | Bloquée, réponse illisible |

Message du navigateur : `Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource.`

Témoin : depuis la même page, une requête vers `api.github.com` fonctionne. Le blocage vient donc des réponses de Garmin. Rien ne peut le contourner dans le code de Foulée : seul Garmin peut l'autoriser.

### Ce que dit la documentation

- Échange de la clé contre un jeton : l'adresse et l'en-tête de la consigne sont exacts. Jeton valable 24 h, ou jusqu'à l'expiration de la clé. Pas de renouvellement automatique.
- Clé valable 30, 90, 180 jours ou un an. Garmin envoie un e-mail environ une semaine avant la fin.
- Usage personnel et non commercial autorisé, y compris pour garder ses données dans une base privée et en tirer des conseils.
- Limites de fréquence : elles existent, mais les chiffres ne sont pas publiés.
- **Pas lu :** les conditions d'utilisation complètes (la page demande une vérification anti-robot) et les conditions propres à la Personal API, affichées à la création de la clé. À lire avant d'accepter.

### Les solutions gratuites possibles

Aucune n'a encore été essayée.

**1. Un raccourci iPhone (appli Raccourcis d'Apple) — ma préférence**
- Le raccourci interroge Garmin, puis copie les courses. Dans Foulée, un bouton « Coller depuis Garmin » les importe. Les raccourcis ne sont pas soumis au blocage des navigateurs.
- Pour : aucun serveur, aucun compte en plus, la clé n'est envoyée qu'à Garmin.
- Contre : deux gestes au lieu d'un import automatique. Le raccourci est à créer une fois sur l'iPhone.
- Risques : la clé est écrite dans le raccourci, qui peut être synchronisé par iCloud. Il ne faut jamais le partager. Les courses passent par le presse-papiers.

**2. Un petit relais privé (par exemple une fonction chez un hébergeur gratuit)**
- Foulée appelle le relais, qui appelle Garmin et autorise la réponse.
- Pour : le seul vrai import automatique à l'ouverture de l'appli.
- Contre : un compte à créer chez un hébergeur, et un service à surveiller.
- Risques : la clé ou le jeton, et les données de santé, passent par un tiers. L'adresse du relais serait visible dans le code public : il faut un mot de passe propre au relais, saisi dans les Réglages, et n'autoriser que les requêtes utiles. **Cela change la règle « envoyés qu'à Garmin » : il faut l'accord explicite du propriétaire de l'appli.**

**3. L'import d'un fichier**
- On exporte une activité depuis le site Garmin Connect, puis on l'ouvre dans Foulée.
- Pour : aucune clé, le plus sûr.
- Contre : à refaire à chaque sortie, peu pratique sur iPhone.
- Risques : le fichier complet contient en général le tracé GPS, donc le domicile. Foulée ne devrait garder que la date, la distance, la durée et la fréquence cardiaque.

À éviter : les relais publics (ils verraient la clé), et une tâche automatique dans ce dépôt (il est public, donc les données le seraient aussi).

### Requêtes utiles pour plus tard

Toutes sur `https://personal.connectapi.garmin.com`, avec le jeton.

- **Courses** : `/activitylist-service/activities/search/activities?activityType=running&start=0&limit=…`. Les sous-types, comme `trail_running`, se rangent sous `running`. Champs : `activityId`, `activityType`, `startTimeLocal`, `distance` (mètres), `duration` (secondes), `averageHR`.
- **Sommeil** : `/sleep-service/sleep/dailySleepSummariesByDate?startDate=…&endDate=…` (31 jours au maximum).
- **Variabilité cardiaque** : `/hrv-service/hrv/daily/{fromDate}/{toDate}` (réponse 204 s'il n'y a rien).

### Questions

1. Quelle solution choisir : raccourci iPhone, relais privé ou import de fichier ?
2. Si c'est le raccourci : commencer par un essai minuscule, juste pour vérifier que Garmin répond, avant de construire la partie Foulée ?

### Suggestions

- Les points 3 à 6 de la partie B (courses seulement, ressenti jamais écrasé, doublons, sorties supprimées) sont les mêmes pour les trois solutions. Ils peuvent être construits une seule fois.
- En attendant le choix, l'écran Progrès peut avancer : il n'a pas besoin de Garmin.

## 22 décembre 2026 — Étape 3 : l'écran Manger

**Lien de l'appli :** https://vincalee.github.io/foulee/

Les essais de l'étape 2 sur l'iPhone sont bons : dictée, bouton Enregistrer, réouverture et sauvegarde dans Fichiers.

### Ce qui a été fait

- **Onglet Manger** : bouton « Ajouter un repas », formulaire avec photo, journée en mosaïque avec flèches et total des calories, page de détail avec Modifier, Supprimer et l'étoile « Favori ».
- **Favoris** : une rangée sous le bouton principal. Un tap ajoute le repas à maintenant, avec « Annuler » pendant 7 secondes.
- **Brouillon automatique** dans Courir et Manger, avec « Reprendre » ou « Effacer ».
- **Photos** dans IndexedDB, réduites à 1 000 px au maximum, en JPEG, remises dans le bon sens. La position et les autres informations cachées sont retirées.
- **Données en version 2** : les sorties existantes sont conservées. Chaque repas a un champ `estimation` à `null`.
- **Sauvegarde** : sorties, repas, favoris et photos dans un seul fichier. Les sauvegardes de version 1 restent acceptées.
- `navigator.storage.persist` est demandé au premier enregistrement.

### Choix faits, à valider

- Si une saisie a été interrompue, l'appli s'ouvre directement sur l'onglet concerné au lieu d'Aujourd'hui.
- Commencer une autre saisie alors qu'un brouillon attend demande une confirmation.
- Moment proposé : petit-déjeuner de 5 h à 11 h, déjeuner de 11 h à 15 h, dîner de 18 h à 23 h, collation le reste du temps. Il suit l'heure saisie tant qu'on ne l'a pas choisi à la main.
- Un favori est une copie : modifier le repas ensuite ne change pas le favori.
- Un bouton « Retirer » a été ajouté à la rangée des favoris. Sans lui, un favori dont tous les repas sont supprimés ne pourrait plus être enlevé.
- Avec beaucoup de photos, l'iPhone peut demander un second appui pour ouvrir la feuille de partage : le bouton devient alors « Enregistrer la sauvegarde ».
- Restaurer une sauvegarde de version 1 remplace tout, donc efface les repas. La confirmation affiche les nombres avant.

### Les fichiers

| Fichier | Changement |
|---|---|
| `manger.js` | Nouveau : tout l'onglet Manger |
| `photos.js` | Nouveau : réduire, ranger, afficher et effacer les photos |
| `brouillons.js` | Nouveau : garder et proposer la saisie interrompue |
| `sauvegarde.js` | Nouveau : fabriquer, vérifier et restaurer une sauvegarde |
| `outils.js` | Nouveau : petites fonctions communes, sorties de `courir.js` |
| `storage.js` | Version 2 : repas et favoris |
| `courir.js`, `reglages.js`, `app.js` | Brouillon, nouvelle sauvegarde, écran d'ouverture |
| `index.html`, `style.css` | Onglet Manger |
| `service-worker.js` | Nouveaux fichiers, cache en version 3 |

Forme d'un repas : `id`, `date`, `heure`, `moment`, `texte`, `photoId`, `calories`, `favoriId` (seulement s'il est lié à un favori), `estimation`, `creeLe`, `modifieLe`. Forme d'un favori : `id`, `texte`, `photoId`, `calories`, `creeLe`.

### Ce qui a été vérifié sur le PC, avec des exemples inventés

- Des sorties créées avec la version précédente sont toujours là après la mise à jour.
- Repas avec photo, avec texte seul, modifié, supprimé, ajouté depuis un favori, ajout annulé.
- Après rechargement, serveur coupé : repas, sorties et photos sont là. Un repas avec photo peut aussi être ajouté sans connexion.
- Sauvegarder, effacer, restaurer avec photo : tout revient. Une sauvegarde de version 1 est restaurée.
- Six mauvais fichiers, un stockage de données plein et un stockage de photos plein : rien n'est changé, avec un message clair.
- Photo de 3 000 x 2 000 marquée « à tourner » et photo de 4 000 x 1 500 : bon sens, 1 000 px au maximum. Une position GPS ajoutée exprès n'est plus dans le résultat.
- Une photo partagée par un repas et un favori n'est effacée que quand plus rien ne l'utilise.
- Saisies interrompues dans Courir et Manger, photo comprise : bien proposées au retour.
- Affichage en 414 x 896, champs en 17 px.

**Pas encore vérifié, car il faut un vrai iPhone :** la prise de photo, la fermeture de l'appli par l'iPhone pendant une saisie, et la sauvegarde avec des photos dans Fichiers.

### Problèmes rencontrés

- Les vignettes des favoris s'élargissaient avec leur texte. C'est corrigé.

### Questions

1. La prise de photo et le choix dans la photothèque marchent-ils sur l'iPhone ?
2. Pour l'estimation des calories par IA : l'appli est publique et n'a pas de serveur, donc aucune clé ne peut y être cachée. Quelle solution préfères-tu ?
3. Quelle est la prochaine étape : Aujourd'hui, Progrès ou l'estimation ?

### Suggestions

- Une photo réduite pèse en général de 100 à 300 Ko. Après plusieurs mois, le fichier de sauvegarde peut devenir lourd : prévoir un rappel de sauvegarde, et peut-être l'effacement des vieilles photos au choix.
- Afficher dans les Réglages la place utilisée et la date de la dernière sauvegarde.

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
