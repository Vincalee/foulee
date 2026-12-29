# Consignes

Les étapes à réaliser, la plus récente en haut. Une seule étape à la fois.

## Consigne 19 — 29 décembre 2026 — Une page Nicotine

**Statut : à faire**

### Retour sur l'étape 18

- Essayé avec de vraies données : tout est bon, choix validés.
- Un contrôle échoue souvent ailleurs que chez toi : `etape-18.js`, groupe 3, « doublons : trois boutons visibles ». Il regarde l'écran juste après l'appui. Attends que les trois boutons soient affichés avant de vérifier.

### Le but

Une personne qui ne fume plus, mais prend encore des pastilles de nicotine, veut **noter ses pastilles en une touche, voir sa consommation baisser à son rythme, et voir ce qu'elle a gagné sans cigarette**. Deux histoires distinctes : prendre une pastille n'enlève jamais rien à l'arrêt du tabac.

**Interdit partout :** rouge, reproche, félicitation, série, badge, limite affichée, « reste », date de fin, dose conseillée, « jours de vie gagnés », goudron, nicotine non absorbée, lien de cause avec le sommeil, le cœur ou une douleur. L'appli ne bloque jamais le « + ».

**Dépôt public :** produits, dates, prix et quantités sont vides par défaut. Rien de réel dans le code, les exemples, les contrôles, les captures, ni `RETOURS.md`.

### 1. Les données (version 12)

`nicotine: null`, ou `{ arret: { date, heure }, parJour, parPaquet, prix: [{ depuis, euros }], produits: [{ id, nom, mg }], jours: [{ date, lignes: [{ produit, mg, nombre, heures }] }], partage }`

- `nombre` fait foi, `heures` est facultatif. La dose est copiée chaque jour : changer un produit ne réécrit pas le passé.
- Un jour absent veut dire « pas noté ». « Aucune pastille » se note exprès.
- Contrôle avant d'écrire : une valeur fausse ne doit jamais rendre l'appli illisible. Calculs dans un nouveau fichier `nicotine.js`, sans écran.

### 2. Sur Aujourd'hui

- **Une ligne sous les quatre tuiles**, seulement si la page est réglée : « Pastilles : 4 », dessous « dernière à 15 h 10 », à droite un **« + »** rond orange de 46 px. L'écran doit encore tenir sans défiler quand il n'y a ni alerte ni message : gagne les quelques pixels sur les espaces.
- **« + » ajoute une pastille du dernier produit utilisé**, à l'heure de l'appui. La barre du bas dit « Notée : Produit A, 1 mg » avec **« Changer »** (s'il y a plusieurs produits) et **« Annuler »**.
- Deux appuis en moins d'une seconde comptent une fois. La date est lue au moment de l'appui. Entre minuit et 4 h, la barre propose « Plutôt hier ».
- Toucher le reste de la ligne ouvre la page.

### 3. La page

Une page avec flèche retour, comme les Réglages. Accès aussi depuis une ligne en bas de Progrès, et depuis les Réglages. De haut en bas :

1. **Pastilles aujourd'hui** : le nombre en très gros, le total en mg en petit, les heures dessous, le grand « + ». Toucher le bloc ouvre le jour : chaque produit avec − et +, les heures, un autre jour, « Aucune pastille ».
2. **Moyenne par jour** : le chiffre de la semaine, « au départ : 9 », et des barres orange sur 8 semaines. Trait pointillé gris pour le départ, qui est la moyenne des 7 premiers jours notés. Semaine en cours ou moins de 4 jours notés : contour pointillé, sans moyenne. **Si plusieurs doses ont été utilisées, les barres sont en mg**, avec le nombre de pastilles à côté. Avant 7 jours notés : « Note une semaine normale, sans rien changer. »
3. **Sans cigarette** : « 1 an, 3 mois, 4 jours », puis « ≈ … € non dépensés » et « ≈ … cigarettes évitées ». Toucher ouvre le calcul, qui précise que le coût des pastilles n'est pas déduit.
4. **« Besoin d'aide ou envie de fumer »** : un panneau court.
   - Envie forte : « Une pastille maintenant vaut mieux qu'une cigarette. Si c'est plus dur ces jours-ci, tu peux remonter un peu : ce n'est pas un échec. »
   - « Parle de ta diminution à un pharmacien ou à un médecin. Tabac info service : 39 89. » Le numéro se touche pour appeler.
   - Nausées, palpitations ou maux de tête : ne pas en reprendre et demander conseil à un pharmacien. Malaise, gêne à respirer, convulsions, ou pastille avalée par un enfant : 15 ou 112.
   - « La notice de ta boîte fait foi. »
   - **« J'ai fumé »** : note la date et le nombre, sans commentaire. La date d'arrêt ne change pas toute seule. Le bloc 3 affiche alors « 199 jours sans cigarette sur 200 » et « Changer ma date d'arrêt » reste possible.

### 4. Les calculs

- **Durée** : ajouter des mois entiers à la date d'arrêt d'origine, puis compter les jours restants. Si le jour n'existe pas dans le mois, prendre le dernier.
- **Argent** : temps écoulé × cigarettes par jour ÷ cigarettes par paquet × prix. Un nouveau prix vaut à partir de sa date, jamais en arrière. **Cigarettes évitées** : même temps écoulé × cigarettes par jour, moins celles notées avec « J'ai fumé ». Arrondis à la dizaine, avec « ≈ ».
- Refuser un arrêt dans le futur, un paquet à zéro, une dose hors de 0,5 à 6 mg.

### 5. L'assistant

- À la première ouverture : « Partager avec mon assistant ? » Oui ou Non, modifiable dans la page. Sans accord, rien ne part, même pas les titres.
- Avec accord, `recent.json` contient `nicotine` : arrêt, réglages, produits et jours sur 90 jours.
- Nouvelles cartes, une seule à la fois : `"nicotine": { "reglages": { … } }` pour l'arrêt, le prix et les produits, ou `"nicotine": { "journee": { "date", "lignes": [{ "nom", "mg", "nombre" }] } }`. **Une journée remplace le total du jour**, elle ne s'ajoute pas : la carte montre « 4 → 7 ». Les heures déjà notées restent. Si le total a changé entre-temps, la carte le dit et se met à jour avant d'accepter.
- Mets à jour les fichiers d'exemple. Le relais ne change pas.

### Hors de cette étape

Paliers, rappels, minuteur, prévision, coût des pastilles, widget, liens avec le sommeil ou la course. Les paliers viendront après quelques semaines de notes.

### À vérifier avant de terminer

- Reprise des versions 1 à 11, sauvegarde puis restauration, valeurs abîmées, un an de prises.
- Double appui, minuit, « Plutôt hier », hors ligne, annuler, changer de produit, changement d'heure.
- Arrêt un 31, un 29 février, il y a une heure, il y a cinq ans ; deux prix.
- Zéro, 1, 3, 7 et 60 jours notés ; une et deux doses ; une cigarette notée.
- Partage refusé, accordé, puis retiré ; carte acceptée une seule fois ; carte inconnue sur une ancienne version.
- 375 et 414 px, texte agrandi, VoiceOver. Page non réglée : Aujourd'hui ne change pas.
- Tous les contrôles existants, plus ceux de cette étape.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec les captures dans `maquettes/etape-19/`.

## Consigne 18 — 29 décembre 2026 — Retouches du repère et des cartes de repas

**Statut : faite**

### Retour sur l'étape 17

- Essayé avec de vraies données : la jauge, le panneau, l'option et la carte de l'assistant marchent. **Tes choix sont validés.**
- **Tu as bien fait de signaler la « veille d'une course ».** L'erreur venait de ma consigne : avec trois courses par semaine, le bas de la zone ne servait qu'un jour sur sept.

### 1. La veille

- « Veille de course » compte **seulement si le lendemain a une sortie longue, une séance de qualité, un test ou une course officielle** (`GENRES_HAUTS`). La veille d'un footing suit la règle du jour : le bas pour un repos, un gainage, un renforcement ou un vélo.
- Rien d'autre ne change dans les règles ni dans les pauses.
- Corrige le nom affiché : « Repos, veille de séance longue ou dure » dans la liste des 7 jours, « veille de grosse séance » sous la jauge.

### 2. Les cartes de repas longues

- Dans le panneau d'une carte de repas, **le total est en haut et les boutons « Ajouter » et « Refuser » restent fixés en bas**, toujours visibles, même avec 17 aliments et un texte agrandi. La liste défile entre les deux. Même chose pour les cartes de changement de plan si elles dépassent l'écran.

### 3. Reprendre le dernier poids

- Quand on ajoute à la main un aliment déjà noté, la quantité proposée est **la dernière utilisée, en grammes ou en unités**, y compris si elle venait d'une carte de l'assistant. Aujourd'hui, la liste dit « dernier : 60 g » et l'écran suivant propose 30 g.

### 4. Le vélo sans Garmin

- La valeur du vélo d'intérieur prévu, sans données de montre, est trop basse : passe-la de 3 à 5 kcal par kg et par heure (effort léger, repos déjà déduit). Les calories de Garmin restent prioritaires.

### À vérifier avant de terminer

- Une semaine avec trois footings : quatre jours au bas de la zone. Une semaine avec qualité et sortie longue : leurs veilles au milieu. Séance sautée, déplacée, ou lendemain d'un changement d'année.
- Cartes de 1, 8 et 17 aliments, noms longs, 375 et 414 px, texte agrandi, clavier ouvert pendant la correction d'un poids.
- Dernière quantité : en grammes, en unités, en demi-unités, aliment de la table et aliment personnel, premier usage.
- Tous les contrôles existants, plus ceux de cette étape. Dépôt public : données inventées uniquement.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`.

## Consigne 17 — 29 décembre 2026 — Un repère du jour dans Manger

**Statut : faite**

### Retour sur l'étape 16

- Essayé avec de vraies données : « C'est fait », « Annuler », le genre vélo et la reconnaissance Garmin marchent. Rien à reprendre.

### Le but

La zone du besoin est large. Vincent veut savoir **où viser dans cette zone selon le jour**, avec une option « Léger déficit » les jours sans course. Le calcul du besoin ne change pas. **Le repère ne sort jamais de la zone.**

### 1. La jauge

- La zone du besoin devient **un arc clair et fin à l'extérieur** de l'arc principal. Elle reste ainsi visible quand l'orange la dépasse : aujourd'hui elle disparaît dessous.
- **Un rond blanc sur cet arc** marque le repère du jour.
- Dessous, une ligne : rond blanc, **« Repère : environ 2 000 »**, puis « · jour de repos ». Arrondi à 50 kcal.
- Toucher la jauge ouvre le panneau actuel, avec en haut : pourquoi ce repère, la zone complète, et **les 7 prochains jours** (jour, séance, repère) en lignes courtes. Cette liste remplace « Les 7 prochains jours » de Mes tendances.
- Les barres des protéines et des glucides suivent la même idée : zone visible au-dessus de l'orange.
- **Toujours interdit** : le rouge, « calories restantes », un pourcentage atteint, une félicitation ou un reproche, un poids cible, l'IMC affiché.

### 2. La règle

Sans l'option, le repère est **le milieu** de la zone, tous les jours. Avec « Léger déficit » :

| Jour | Repère |
|---|---|
| Repos, gainage, renforcement ou vélo | le bas de la zone |
| Veille d'une course prévue | le milieu |
| Footing, prévu ou fait | le milieu |
| Sortie longue, qualité, test ou course officielle, prévus ou faits | à mi-chemin entre le milieu et le haut |

- Si plusieurs lignes s'appliquent, la plus haute gagne. Une séance sautée ne compte pas. Une course faite hors plan compte.
- Le repère suit la journée si le plan change. **Les jours passés gardent leur propre règle** : l'option ne s'applique qu'à partir de sa date de début.

**Le déficit se met seul en pause**, le repère revient au milieu, et une phrase calme l'explique :

- une douleur notée, le matin ou dans une sortie, dans les 7 derniers jours : « Déficit en pause : tu as noté une douleur. Ton corps a besoin d'énergie pour réparer. » ;
- l'alerte santé ou une carte rouge du coach ;
- une moyenne sous le bas de la zone sur au moins 3 jours complets parmi les 7 derniers : « Tu manges un peu peu ces jours-ci. Vise le milieu. »

La pause se lève seule quand la raison n'existe plus.

### 3. L'option

- Réglages, Mon profil : **« Léger déficit les jours sans course »**, désactivé par défaut, avec une date de début (aujourd'hui ou plus tard). Au-dessous, trois lignes : ce que ça fait, quand ça se met en pause, et « Demande l'avis d'un médecin ou d'un diététicien du sport, surtout en cas de blessure ».
- **Garde-fous** : pas d'activation avant 18 ans, sans profil complet, ou si le poids est bas pour la taille (indice inférieur à 20, calculé sans jamais l'afficher). Message : « Cette option n'est pas adaptée à ton profil. Parles-en à un médecin. » Si une nouvelle pesée passe sous cette limite, l'option s'arrête et le dit.
- Une carte de l'assistant peut la proposer, avec le même écran d'accord que le profil : `"profil": { "deficit": { "actif": true, "debut": "2027-01-15" } }`, ou `{ "actif": false }`. Les garde-fous s'appliquent aussi. Mets à jour `propositions-exemple.json`.
- `recent.json` contient l'option et, pour chaque jour, le repère et sa raison.

### À vérifier avant de terminer

- Chaque ligne du tableau, les veilles de course, deux séances le même jour, une séance sautée, déplacée ou faite, le passage de minuit, le changement d'année.
- Chaque pause, son début et sa fin. Option activée pour une date à venir : rien ne change avant.
- 0, 1 500, exactement le repère, au-dessus de la zone, 5 000 kcal. Sans profil : le chiffre seul.
- Les garde-fous, dans les Réglages et par une carte.
- 375 et 414 px, texte agrandi, VoiceOver (« 1 960 kcal. Repère : environ 2 000, jour de repos »).
- Données : nouvelle version, anciennes sauvegardes reprises, option désactivée par défaut.
- Tous les contrôles existants, plus ceux de cette étape. Dépôt public : données inventées uniquement.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec les captures dans `maquettes/etape-17/`.

## Consigne 16 — 28 décembre 2026 — « C'est fait », et le vélo dans le plan

**Statut : faite**

### Retour sur l'étape 15

- Essayé avec de vraies données : les trois écrans sont clairs, les contrôles passent. Beau travail.

### Le but

Marquer un gainage ou un vélo comme fait demande aujourd'hui quatre gestes : Courir, Plan, la séance, « Marquer comme faite ». Vincent n'a pas trouvé le bouton. **Il doit être sur Aujourd'hui, en un geste.** Aucune règle du coach ne change.

### 1. « C'est fait » sur Aujourd'hui

- Dans la carte du coach, **une ligne par séance** : le titre, la durée et la limite de fréquence cardiaque, puis à droite un bouton plein et sombre **« C'est fait »** (44 px de haut au moins). La grande icône et la flèche laissent la place aux lignes. Les pastilles Nuit, Cœur, Énergie et Corps restent dessous.
- Après l'appui : une coche dans un rond sombre, « Faite » à la place de la durée, et **« Annuler »** pendant quelques secondes. Ensuite, toucher la coche propose « Remettre à faire ».
- Toucher le reste de la ligne ouvre le détail, comme aujourd'hui.
- Quand tout est fait, le rond du jour dans la semaine prend la coche. Avec deux séances dont une faite, il montre que la journée est commencée, sans la coche.
- **La carte garde sa couleur et ses règles.** Le bouton existe aussi en jaune et pour les séances proposées en rouge. Une séance mise de côté par le coach n'a pas de bouton dans la carte, elle garde celui de son détail.
- « Je ne le sens pas » disparaît quand toutes les séances du jour sont faites.
- **Pour une course**, le bouton ouvre d'abord « Raconte ta sortie », car la douleur compte pour la suite. Si Garmin a déjà apporté la course, garde « C'était ta séance ? ».
- **Oubli de la veille** : si une séance d'hier n'est ni faite ni sautée, une seule ligne discrète sous la carte : « Hier : Gainage. Fait ? » avec Oui et Non. « Non » la marque sautée. La question ne revient pas le jour suivant.

### 2. Un genre « Vélo » dans le plan

- Ajoute le genre `velo`, nom « Vélo », avec une icône de vélo au trait. Ce n'est pas un genre couru : il ne compte ni dans les kilomètres, ni dans les courses sans douleur, ni dans les jours à espacer.
- Coach : un vélo suit **exactement les règles actuelles du renforcement**. Besoin estimé : utilise la valeur du vélo d'intérieur déjà prévue pour les activités.
- Les anciens plans restent valables sans changement.

### 3. Garmin reconnaît la séance

- Quand une activité Garmin arrive le même jour qu'une séance ni faite ni sautée, propose dans la carte **« Vélo d'intérieur, 41 min : c'était ta séance ? »** avec Oui et Non. Rien n'est coché tout seul.
- Correspondances : tous les types de vélo pour `velo` ; renforcement, cardio, Pilates et salle de sport pour `renfo` et `gainage`. Une activité ne sert qu'à une seule séance. Avec deux séances possibles, propose celle dont la durée est la plus proche.
- **Pas de calories en double** : une séance faite et son activité Garmin comptent une seule fois dans le besoin du jour, que Vincent ait répondu à la question ou non.

### 4. « Passée » devient « sautée »

- Partout à l'écran : « Sauter cette séance », « Sautée ». « Pas faite » reste pour une séance oubliée. La valeur enregistrée `passee` ne change pas.
- Une séance sautée propose « Remettre cette séance » en premier.

### À vérifier avant de terminer

- Zéro, une, deux et trois séances le même jour, titres longs, 375 et 414 px, texte agrandi, VoiceOver (« Marquer Gainage comme fait »).
- Chaque couleur du coach, avant et après les réponses du matin, avec et sans alerte santé.
- Annuler, remettre à faire, double appui, passage de minuit, hors ligne.
- Activité Garmin arrivée avant et après l'appui sur « C'est fait » : le besoin est le même dans les deux cas.
- Séance déplacée, puis faite. Nouveau plan importé après des séances faites : elles le restent.
- Données et sauvegardes : version, reprise des anciennes, boîte de l'assistant (la séance faite et l'activité liée y apparaissent).
- Tous les contrôles des étapes 13 à 15, plus ceux de cette étape. Dépôt public : données inventées uniquement.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec les captures dans `maquettes/etape-16/`.

## Consigne 15 — 23 décembre 2026 — Nouvelle interface, première partie

**Statut : faite**

### Retour sur l'étape 14

- Essayé avec le profil, les courses et le plan de Vincent, en local : besoin, tendances et poids sont justes. **Tes 12 choix sont validés.** Très bonne idée, le dossier `controles`.

### Le but

Vincent trouve qu'il y a trop de texte. Audit fait sur des captures de 414 x 896 :

| Écran | Aujourd'hui | Problème principal | Cible |
|---|---|---|---|
| Aujourd'hui | 154 mots, 1,7 écran | La décision est noyée. Deux messages sur la douleur peuvent se contredire côte à côte. | 1 écran, 70 mots |
| Courir | 458 mots, 3,9 écrans | Une liste de dates sans rien de visuel. « Raconte ta sortie » répété. | Calendrier et liste courte |
| Manger | 314 mots, 3,3 écrans | Tous les aliments ouverts, 4 actions répétées par repas, noms techniques. | 1 écran, repas repliés |

**La maquette est dans `maquettes/nouvelle-interface.html`**, avec des données inventées. Ouvre-la à 414 px par écran et suis sa mise en page, ses tailles et ses couleurs. Elle montre 5 écrans : **cette étape ne construit que Aujourd'hui, Courir et Manger (Ma journée)**. Progrès, Réglages et Mes tendances viendront après l'essai de Vincent. **Aucun calcul, aucune donnée et aucune règle du coach ne changent.**

### Les règles, partout

1. **Une chose importante par écran**, visible sans défiler. Le chiffre d'abord, le mot après.
2. **Pas de phrase si une icône, une jauge ou un chiffre suffit.** Les explications passent derrière un appui, dans un panneau qui monte du bas.
3. **Rien n'est supprimé** : chaque information et chaque action reste accessible en deux gestes au plus. Donne la liste « avant → où c'est maintenant » dans le compte rendu.
4. **Jamais la couleur seule** : toujours une icône ou un mot avec. Orange = effort et actions, bleu lavande `#93A5FF` = sommeil, vert, jaune et rouge = états seulement.
5. **Dates courtes** : « mar. 22 », avec le mois en titre. L'année seulement si ce n'est pas l'année en cours.
6. **« Garmin mis à jour… » et « Actualiser » disparaissent** des écrans : tirer l'écran vers le bas actualise, avec un petit indicateur. Un message n'apparaît que s'il y a un problème, ou si la mise à jour date de plus de 24 h. Garde aussi un bouton Actualiser dans les Réglages.
7. Textes à 13 px minimum, zones de toucher de 44 px, contraste suffisant, un nom VoiceOver sur chaque icône et un résumé sur chaque dessin. Respecte la taille de texte de l'iPhone et « Réduire les animations ».
8. Animations courtes (200 à 300 ms) : la jauge qui se remplit, le panneau qui monte. Rien qui clignote, pas de confettis, de badges ni de séries.
9. Icônes en SVG dans un seul fichier, au trait, comme dans la maquette.

### 1. Aujourd'hui

- **Date, compte à rebours en pastille** (« J-134 », le détail en touchant) et **la semaine en 7 jours** : fait, aujourd'hui, prévu, repos. Toucher un jour ouvre sa séance.
- **La carte du coach** en couleur pleine, avec une grande icône et la séance en gros :
  - vert, coche : la séance ;
  - jaune `#ffc46b`, icône « moins » : la version allégée ;
  - rouge doux `#ff8a80`, icône « pause » : « Repos », avec ce qui reste possible.
  - Rien de prévu : carte grise, lune, « Repos prévu ».
- Sous le titre, **les raisons en pastilles** : Nuit, Cœur, Énergie, Corps. Une pastille en cause est marquée d'une icône d'alerte, une donnée absente d'un « ? ». Toucher la carte ouvre le détail de la séance, les raisons en phrases, demain, et « Modifier mes réponses ».
- **Avant les réponses du matin**, la carte pose les deux questions : cinq visages au trait pour le ressenti (avec leur mot), puis « Une douleur ? Non / Oui ».
- **L'alerte santé, à part**, en une ligne : « Mollet : vois un médecin avant de recourir » (exemple inventé). Toucher explique pourquoi. Elle garde exactement ses règles actuelles et ne peut pas être masquée. **Quand elle est affichée, la carte n'écrit jamais « aucun signal » ni « pas de douleur ».**
- **Quatre tuiles** : Nuit (anneau du score et durée), Énergie (Body Battery), Variabilité (position dans la zone habituelle), Pas (7 jours). Toucher une tuile montre 14 jours et l'explication. Le cœur au repos va dans la tuile Variabilité. Donnée absente : tuile grise, « — ».
- **Les messages de l'assistant** : une carte repliée à la fois, avec son titre et une action. Si plusieurs, « 1 sur 3 ». Le contenu complet s'ouvre dans le panneau, **et rien ne s'accepte sans l'avoir ouvert**.
- « Je ne le sens pas » reste en bas. Les activités du jour s'ajoutent en ligne courte seulement s'il y en a.

### 2. Courir

- « J'ai couru » devient **« + »** en haut, puisque Garmin apporte les courses. S'il n'y a pas de Garmin connecté, garde le gros bouton.
- **Le mois en calendrier** : un rond par jour couru, plus grand si la distance est plus longue, avec un anneau rouge en cas de douleur. Total de km, nombre de courses, allure moyenne pondérée. Flèches et glissement pour changer de mois. Toucher un jour ouvre la course.
- **Liste courte** du mois affiché : distance en gros, date, durée et allure. À droite, la douleur avec son icône, ou une bulle pour les récits à faire (toujours seulement les 30 derniers jours).
- « Tout » utilise le même calendrier avec une icône par type d'activité. « Plan » montre la semaine avec les mêmes icônes et les états. « C'était ta séance ? » reste, en une ligne et deux boutons.

### 3. Manger, Ma journée

- **Une jauge en arc** : calories du jour au centre, zone du besoin en gris clair sur l'arc. Toujours orange, même au-dessus de la zone. **Aucune notion de reste, de dépassement ou de réussite.** L'arc va jusqu'à 1,25 fois le haut du besoin ; au-dessus, il reste plein. Sans profil : le chiffre seul.
- Protéines, glucides et lipides en trois petites barres, avec leur zone repère. Toucher la jauge ouvre le calcul du besoin.
- **Quatre repas repliés** : icône, nom, calories, et les premiers aliments. Toucher ouvre le repas avec ses aliments. « Photo ou note », « Garder en favori » et « Copier depuis hier » vont dans un bouton « … » du repas ouvert. Repas vide : « + ».
- **Noms courts** à l'affichage : « Banane », « Thon au naturel », « Pâtes crues », « Fromage blanc 0 % », « Olives vertes ». Écris une fonction qui raccourcit les noms de la table, avec une liste d'exceptions pour les aliments courants. **« Cru » et « cuit » restent toujours visibles.** Le nom officiel complet reste dans la fiche, et la recherche continue de l'utiliser. Donne 40 exemples dans le compte rendu.
- « Journée complète » devient une petite coche à côté du jour.

### À vérifier avant de terminer

- Refais tous les contrôles des étapes 13 et 14, et ajoute ceux de cette étape.
- Chaque couleur du coach, avec et sans alerte santé, avant et après les réponses, sans Garmin, sans plan, sans profil, première utilisation.
- 0, 1 et 25 courses dans le mois, deux courses le même jour, mois à 6 semaines.
- 0, 1 500 et 5 000 kcal, noms très longs, 15 aliments dans un repas.
- Texte iPhone agrandi, 375 et 414 px de large, VoiceOver, réduction des animations.
- Compte les mots et les hauteurs des trois écrans, comme dans le tableau.
- Données et sauvegardes inchangées. Dépôt public : aucune vraie donnée de Vincent.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`. Mets les captures avec données inventées dans `maquettes/etape-15/`.

## Consigne 14 — 22 décembre 2026 — Mes tendances et mon besoin en calories

**Statut : faite**

### Retour sur l'étape 13

- Essayé avec un vrai repas de Vincent dans une copie locale : carte, total, ajout, « Mes aliments » et réponse sont justes. **Tes 10 choix sont validés.** Ses repas passent maintenant par là.

### 1. Mon profil et mon poids

**« Mon profil »**, dans les Réglages, facultatif : sexe (pour la formule), date de naissance, taille et activité en dehors du sport (surtout assis, debout ou mixte, physique). L'âge se calcule tout seul. Il reste sur le téléphone, va dans la sauvegarde et dans `recent.json`. Sans profil complet ou sans poids, les tendances marchent, sans le besoin.

**« Mon poids »** : Vincent note son poids quand il se pèse, sans obligation.
- Bouton « Noter mon poids » dans Mes tendances et dans Mon profil : poids avec une décimale (virgule ou point), date du jour par défaut, modifiable. Une pesée par jour au plus : la nouvelle remplace l'ancienne après confirmation. Modifier et supprimer possibles.
- **Le besoin d'un jour utilise la dernière pesée connue à cette date.** Avant la première pesée, il utilise la première. Une nouvelle pesée ne change donc pas le besoin des jours passés.
- **Graphique « Mon poids »** en bas de Mes tendances, sur 3 mois, 1 an ou tout : un point par pesée et une ligne de tendance (moyenne des pesées des 7 derniers jours, dès 3 pesées). L'échelle couvre au moins 6 kg, pour ne pas grossir les petites variations. Une phrase : « D'un jour à l'autre, 1 à 2 kg d'écart viennent surtout de l'eau. »
- Pas de poids cible, d'IMC, de rappel, de félicitation ni d'alerte.
- Limites : 30 à 300 kg, et une confirmation si l'écart avec la dernière pesée de moins de 30 jours dépasse 5 kg.
- Pesées dans la sauvegarde et dans `recent.json`.

**Proposition de l'assistant** : `propositions.json` accepte aussi un champ `profil`, seul dans sa proposition, avec au choix `dateNaissance`, `tailleCm`, `sexe`, `activite` et `poids` (`date`, `kg`). La carte montre chaque valeur, et ce qu'elle remplace. Rien n'est enregistré sans l'accord de Vincent.

### 2. Le besoin du jour, dans un fichier `besoin.js` séparé

Des fonctions pures, avec tous les réglages en haut du fichier.
- **Base** : Mifflin-St Jeor (10 × poids + 6,25 × taille en cm − 5 × âge, + 5 homme, − 161 femme) × 1,4, 1,55 ou 1,7 selon l'activité hors sport.
- **Sport** : course 0,9 kcal par kg et par km. Marche et randonnée 0,5 par kg et par km. Pour les autres, calories Garmin moins la part de repos de la même durée, ou 3 kcal par kg et par heure pour le renforcement et le gainage sans donnée. Ne compte pas deux fois une séance du plan et l'activité Garmin qui la remplace. N'ajoute pas les pas.
- **Avant la séance, elle est « prévue » ; après, « faite »**, avec les vrais chiffres. Une séance passée, refusée ou annulée par le coach ne compte pas. Une version légère compte pour sa version légère.
- **Toujours une fourchette de ± 10 %**, arrondie à 50 kcal, avec la mention « Estimation ».
- **Glucides et protéines** : repères en grammes selon le poids. Glucides 3 à 5 g/kg les jours de repos ou de séance courte, 5 à 7 g/kg les jours de qualité, de sortie longue, de test ou de course, **et la veille** d'une sortie longue de plus de 12 km, d'un test ou d'une course. Protéines 1,4 à 1,8 g/kg tous les jours. Vérifie ces repères dans une source reconnue et cite-la.
- **Objectif : maintenir son poids.** Pas de mode perte de poids dans cette étape. Si Vincent en veut un, son assistant en parlera d'abord avec lui.

### 3. L'écran Manger

Un choix en haut : **« Ma journée »** ou **« Mes tendances »**.

**Ma journée** : sous le total, une ligne simple : « Besoin estimé aujourd'hui : 2 600 à 3 200 kcal, avec ton footing de 40 min ». Toucher la ligne montre le calcul et les repères de glucides et de protéines. La veille d'une grosse séance : « Demain, sortie longue : pense aux glucides. »

**Mes tendances**, avec 7 ou 30 jours :
1. **Mes calories** : moyenne par jour, puis une barre par jour, orange les jours de sport et grise les jours de repos. Derrière chaque barre, une **bande claire montre le besoin estimé** de ce jour. Moyennes séparées « jours de sport » et « jours de repos ». Toucher un jour montre le détail par repas, le besoin et la séance.
2. **Les 7 prochains jours** : le besoin prévu d'après le plan, en contour pointillé.
3. **Protéines, glucides, lipides** : moyenne et petites barres par jour, avec le repère quand il existe.

**Jours incomplets** : un jour est « complet » si Vincent touche **« Journée complète »**, ou si le petit-déjeuner, le déjeuner et le dîner contiennent chacun des calories. Les autres ont un contour pointillé et ne comptent dans aucune moyenne. Aujourd'hui n'est jamais compté avant d'être complet. Moins de 3 jours complets : pas de moyenne, et le dire.

### 4. Le ton

- L'écran informe, il ne juge pas. **Pas de rouge, d'alerte de dépassement, de score, de série de jours réussis ni de « calories restantes ».**
- Seul message possible : si la moyenne des jours complets est sous le bas du besoin sur au moins 5 jours complets en 7 jours, une phrase neutre : « Tu manges peut-être un peu moins que ton besoin. Ça compte pour récupérer. »
- Aucun conseil médical.

### Technique et vérifications

- Graphiques en SVG comme dans Progrès, mêmes règles, avec un résumé pour VoiceOver.
- `recent.json` : profil, pesées, jours complets, et besoin estimé par jour (bas, haut, séance comptée).
- Données en version 9 si nécessaire, sauvegardes de versions 1 à 8 utilisables.
- Teste : pesées (une, plusieurs, même jour, supprimée, ancienne ajoutée après coup), anniversaire, profil proposé par l'assistant, profil absent ou incomplet, valeurs absurdes, jour de repos, footing, sortie longue, séance passée ou allégée, séance faite avec Garmin sans double, deux activités le même jour, veille de sortie longue, sans plan, 0, 2, 7 et 30 jours complets, minuit et changement d'heure. Donne dans le compte rendu trois exemples de calcul complets avec un profil inventé.
- Affichage en 414 x 896. **Dépôt public : jamais le profil ni les repas de Vincent.**

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec les formules, leurs sources et leurs limites. Ajoute aussi au dépôt les contrôles automatiques de cette étape, dans un dossier `controles`, pour que les prochaines sessions puissent les refaire.

## Consigne 13 — 22 décembre 2026 — L'assistant prépare les repas

**Statut : faite**

### Retour sur l'étape 12

- Testé avec une mandarine, 2 œufs et du jus de citron : les calculs sont justes. **Tes 10 choix sont validés.**
- Une retouche : quand le nombre est à 1 et n'a pas encore été touché, « ½ » doit donner **½**, pas 1 ½. Vincent veut souvent une moitié. À partir de 2, « ½ » ajoute toujours une demie.

### Le but

Vincent dicte ou écrit son repas à son assistant, avec parfois la photo d'une étiquette. L'assistant prépare les aliments et les dépose dans la boîte aux lettres. **Vincent n'a plus qu'à accepter dans Foulée.** Le relais ne change pas : tout passe par `propositions.json`.

### 1. Le format

Une proposition peut avoir un champ `repas`, à la place de `changements` :
```
{ "id": "2026-12-22-c", "creeLe": "2026-12-22T20:00:00+01:00", "titre": "Ton dîner", "message": "…",
  "repas": { "date": "2026-12-22", "moment": "diner", "aliments": [
    { "code": 12325, "grammes": 80 },
    { "code": 17270, "unite": "cuillère à soupe", "nombre": 1, "grammes": 13.5 },
    { "nom": "Pâté en croûte volaille", "grammes": 100, "garder": true,
      "pour100": { "kcal": 176, "proteines": 11.8, "glucides": 11.9, "lipides": 9, "fibres": null } },
    { "nom": "Restaurant", "calories": 700 } ] } }
```
- `code` : aliment de la table. Son nom et ses valeurs viennent **toujours de la table du téléphone**, jamais du message.
- `nom` avec `pour100` : aliment d'un emballage. Avec `garder`, il est aussi ajouté à « Mes aliments », sans créer de double si le même nom existe déjà avec les mêmes valeurs.
- `nom` avec `calories` : calories seulement.
- `unite` et `nombre` sont facultatifs et servent à l'affichage. Les grammes font le calcul.
- `date` : de 30 jours en arrière à aujourd'hui. `moment` : les quatre existants. De 1 à 40 aliments, avec les mêmes limites que la saisie à la main.

### 2. Dans Foulée

1. **La carte** apparaît en haut d'Aujourd'hui **et de Manger** : titre, message, jour et repas, liste des aliments avec leurs poids et calories, et le total. Boutons **Ajouter à mon dîner** et **Refuser**.
2. Avant d'accepter, Vincent peut **changer un poids ou retirer un aliment** sur la carte.
3. L'ajout **complète** le repas, sans rien effacer. Si un des aliments y est déjà avec le même poids, préviens : « Déjà noté dans ton dîner » et laisse-le choisir.
4. « Annuler » pendant quelques secondes. Ensuite, chaque aliment se corrige comme les autres.
5. Rien ne s'ajoute sans son accord, et une proposition ne s'ajoute qu'une fois.
6. **Une proposition mal formée ou d'un genre inconnu est ignorée seule** : les autres du même fichier restent affichées. Aujourd'hui, une seule erreur ne doit pas bloquer toute la boîte.
7. Vérifie la boîte plus vite : à chaque ouverture de l'appli et à chaque retour dessus, au plus une fois par minute, et avec un bouton **« Chercher un message »** dans Manger et Aujourd'hui. L'envoi des données garde son délai actuel.

### 3. Ce que l'assistant doit savoir

`recent.json` contient aussi la réponse à la proposition (ajoutée, modifiée ou refusée), et la liste de « Mes aliments » avec leurs valeurs pour 100 g, pour les réutiliser.

### À vérifier avant de terminer

- Chaque sorte d'aliment, code inconnu, valeurs absurdes, date trop vieille ou future, texte avec du HTML.
- Fichier avec une bonne et une mauvaise proposition. Plan et repas dans le même fichier.
- Acceptation, modification, refus, annulation, double, sans internet, minuit.
- Propositions de plan et messages existants inchangés. Données et sauvegardes intactes.
- Affichage en 414 x 896. Dépôt public : aucune vraie donnée de Vincent.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec un `exemples/propositions-exemple.json` complet.

## Consigne 12 — 22 décembre 2026 — Compter en unités

**Statut : faite**

### Retour sur l'étape 11

- Table contrôlée et déjeuner composé dans l'appli : les totaux sont exacts. **Tes 10 choix sont validés.**
- Premier retour de Vincent : il veut ajouter des œufs et des blancs d'œuf, mais ne connaît pas leur poids. Même demande pour la mandarine, la banane et le jus d'un demi-citron.

### À construire

1. **Sur l'écran du poids**, pour les aliments qui se comptent, un choix **« Unités »** à côté de « Grammes » : boutons moins et plus, demi-unités permises. Le poids correspondant reste affiché et modifiable : « 2 œufs ≈ 100 g ».
2. **Un petit fichier de portions**, séparé de la table de l'Anses et relié par les codes des aliments : nom de l'unité au singulier et au pluriel, poids en grammes de la partie mangée, et source.
   - Départ pour l'œuf de poule moyen, sans coquille : œuf entier 50 g, blanc 33 g, jaune 17 g. Pour un gros œuf : 60, 40 et 20 g. Propose « moyen » et « gros ».
   - Ajoute une quarantaine d'aliments courants : fruits, tranches de pain, biscotte, yaourt en pot, tranche de jambon, carré de chocolat, cuillère à café et à soupe d'huile, de beurre, de confiture, de sucre, de miel, etc. Cherche d'abord une source vérifiable, comme une table de portions de l'Anses. **Sans source sûre, garde quand même un poids moyen réaliste, marqué « environ »** et signalé dans le compte rendu : Vincent préfère un ordre de grandeur à une case vide.
   - **Priorité aux aliments qu'on mange à la pièce** : mandarine, clémentine, banane, pomme, poire, orange, kiwi, pêche, abricot, prune, fraise, tomate, carotte, avocat, citron (et son jus), œufs, tranches, pots et cuillères. Propose petite, moyenne et grosse pour les fruits. Toujours le poids sans peau ni noyau.
   - **Pour ces aliments, « Unités » est choisi par défaut**, avec 1 déjà indiqué : ajouter une mandarine doit prendre deux gestes, l'aliment puis « Ajouter ».
   - Pour les aliments pesés crus et mangés cuits (pâtes, riz, semoule), rappelle sur l'écran du poids de choisir la ligne qui correspond au moment de la pesée.
   - Vérifie aussi les poids de l'œuf ci-dessus et corrige-les si une source officielle dit autre chose.
3. **« Mon poids pour une unité »** : Vincent peut corriger le poids d'une unité ou en créer une pour n'importe quel aliment, y compris les siens. Son réglage passe avant celui du fichier et va dans la sauvegarde.
4. L'unité et le nombre sont gardés avec l'aliment ajouté, et affichés dans le repas : « 2 œufs · 100 g ». Le calcul se fait toujours avec les grammes.
5. Le dernier choix, grammes ou unités, est proposé la fois suivante pour cet aliment.
6. Précise que ce sont des **poids moyens**.

### À vérifier avant de terminer

- « 2 œufs durs », « 3 blancs d'œuf », une demi-banane, une cuillère à soupe d'huile, un poids d'unité corrigé.
- Repas, favoris, copies et sauvegardes existants intacts. `recent.json` avec le nombre d'unités.
- Affichage en 414 x 896.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec la liste des portions et leurs sources.

## Consigne 11 — 22 décembre 2026 — Composer ses repas avec des aliments

**Statut : faite**

### Retour sur l'étape 10

- Relu et essayé avec les vraies données de Vincent, sans les publier : objectifs, principal, 10 km puis semi, graphiques. **Tes 12 choix sont validés.**
- Deux détails d'affichage à corriger partout : les distances en kilomètres avec une seule décimale (« 10,3 km », pas « 10,305 km »), et les heures rondes avec leurs minutes (« 1 h 00 », pas « 1 h »).

### Le but

Vincent choisit son repas, ajoute des aliments avec leur poids, et **les calories se calculent toutes seules**. Pas d'IA, pas de service en ligne, pas de changement du relais. L'estimation par photo est abandonnée pour l'instant.

### 1. La table des aliments

- Utilise la **table Ciqual 2025 de l'Anses** (site https://ciqual.anses.fr ou recherche.data.gouv.fr), qui remplace celle de 2020. Vérifie sa licence et ses conditions, et affiche la source et la version dans l'écran Manger et dans les Réglages.
- Prépare un fichier compact dans le dépôt, avec le petit programme qui l'a créé : code, nom, groupe, et pour 100 g : énergie (kcal, règlement UE 1169/2011), protéines, glucides, lipides, fibres. Chargé seulement à l'ouverture de Manger, et disponible sans internet.
- **Valeurs manquantes** : une valeur absente reste « inconnue », jamais zéro. « traces » compte pour 0. « < x » compte pour la moitié de x. Un aliment sans énergie connue : calcule-la avec 4 kcal/g de protéines et de glucides, 9 de lipides et 2 de fibres si tout est connu, sinon exclus-le. Compte-les dans le compte rendu.
- Contrôle au moins 20 aliments courants contre la source, à la main.

### 2. L'écran Manger

1. **La journée en quatre parties**, toujours visibles : Petit-déjeuner, Déjeuner, Dîner, Collation. Chacune a son total et un bouton **« Ajouter un aliment »**. En haut, le total du jour : calories, protéines, glucides, lipides. Les flèches pour changer de jour restent.
2. **Ajouter un aliment** : un champ de recherche, avec d'abord les aliments récents et les plus utilisés.
   - Recherche sans accent ni majuscule, plusieurs mots dans n'importe quel ordre, résultats dès 2 lettres. Les noms simples d'abord : « riz » doit donner le riz cuit avant un plat préparé.
   - Chaque résultat montre les calories pour 100 g. **« Cru » et « cuit » sont bien visibles**, car l'erreur est fréquente avec les pâtes, le riz et la viande.
3. **Le poids** : en grammes, avec le clavier de chiffres. Le résultat se calcule pendant la saisie. Des boutons 50, 100, 150 et 200 g, et le dernier poids utilisé pour cet aliment. Pour les liquides : la table est en 100 g, donc indique « 100 ml ≈ 100 g » seulement pour l'eau, le lait, le café, le thé et les boissons proches.
4. **Ajouter à la suite** : après un aliment, on peut en chercher un autre sans quitter l'écran.
5. **Corriger** : toucher un aliment pour changer le poids, le déplacer vers un autre repas ou le supprimer, avec « Annuler » pendant quelques secondes.
6. **« Créer mon aliment »** quand il n'est pas dans la table : nom et valeurs pour 100 g lues sur l'emballage. Seules les calories sont obligatoires. Il apparaît ensuite dans la recherche, avec une marque « Perso ».
7. **« Calories seulement »** : pour un restaurant ou un plat inconnu, un nom et un total à la main.
8. **Repas favoris** : garder un repas entier avec ses aliments et ses poids, puis l'ajouter en un geste dans la partie choisie. Aussi « Copier depuis hier » pour chaque partie.
9. **La photo et le texte dicté restent**, facultatifs, dans chaque partie. Ils ne servent pas au calcul.
10. Une valeur inconnue donne un total « au moins 32 g de protéines », avec l'aliment concerné.

**Pas d'objectif de calories, de score, de couleur d'alerte ni de commentaire sur ce qui est mangé.** L'écran informe, il ne juge pas.

### 3. Les données

- Chaque aliment ajouté garde une copie de son nom et de ses valeurs pour 100 g : une mise à jour de la table ne change pas les anciens repas.
- Calcule avec les valeurs exactes et arrondis seulement à l'affichage.
- Données en version 7. **Les repas, favoris et photos déjà enregistrés restent visibles et comptés** avec leurs calories saisies à la main. Sauvegardes de versions 1 à 6 utilisables.
- Le brouillon automatique continue de fonctionner.
- `recent.json` : pour chaque repas, les aliments (nom, poids, calories, protéines, glucides, lipides) et les totaux. Jamais de photo. Vérifie que 90 jours de repas complets tiennent dans la limite de 900 Ko, sinon garde le détail des 30 derniers jours et les totaux avant.

### À vérifier avant de terminer

- Calculs : arrondis, valeurs inconnues, traces, poids à virgule, poids nul ou absurde refusé.
- Recherche : « pates », « pâtes », « poulet roti », « oeuf » et « œuf », « riz », « banane », « yaourt », « pain ». Donne dans le compte rendu les 3 premiers résultats de chacune.
- Rapidité de la recherche avec toute la table, et poids du fichier téléchargé.
- Anciens repas, favoris et sauvegardes. Sans internet. Changement de jour à minuit.
- Affichage en 414 x 896, clavier ouvert compris.
- Dépôt public : aucune vraie donnée de Vincent.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec la source de la table, sa version, sa licence et le nombre d'aliments gardés.

## Consigne 10 — 22 décembre 2026 — L'écran Progrès et mes objectifs

**Statut : faite**

### Retour sur l'étape 9

- Relu, testé, puis installé par Vincent. **La boîte aux lettres fonctionne avec le vrai GitHub et le vrai Cloudflare**, dans les deux sens : l'assistant a lu les données et son premier message s'est affiché.
- Tes choix sont validés. Le relais ne change pas dans cette étape.

### 1. Mes objectifs

Vincent aura d'autres objectifs après sa course actuelle. Rien ne doit être écrit en dur dans le code.

1. **Une page « Mes objectifs »**, ouverte depuis Progrès et depuis les Réglages : ajouter, modifier, supprimer, marquer comme atteint.
2. **Deux genres :**
   - **Course** : nom, distance (5 km, 10 km, semi, marathon ou autre), date (avec « à confirmer »), temps visé, et temps idéal facultatif.
   - **Allure en footing** : allure visée à une fréquence cardiaque donnée, avec une date facultative.
3. **Un objectif principal par genre**, choisi par Vincent. C'est lui que suivent Progrès et le compte à rebours d'Aujourd'hui.
4. **Départ** : si un plan contient une course, propose de créer l'objectif avec son nom, sa date et sa distance. Vincent ajoute ses temps.
5. **Après la date d'une course** : demander « Tu l'as courue ? », relier la course Garmin de ce jour, enregistrer le résultat et proposer l'objectif suivant. Les anciens objectifs restent dans une liste « Terminés », avec leur résultat.
6. **Lien avec le plan** : si l'objectif principal ne correspond pas à la course du plan (date ou distance), affiche « Ton plan prépare encore une autre course. Demande un nouveau plan à ton assistant. » Ne change jamais le plan tout seul.
7. Les objectifs vont dans la sauvegarde et dans `recent.json` (nom, genre, distance, date, temps, allure, principal, terminé, résultat).

### 2. L'écran Progrès

Quatre cartes, dans cet ordre. Chacune s'adapte à l'objectif principal, ou explique simplement ce qui manque.

**Carte 1 : « Mon 10 km aujourd'hui »** (la distance de l'objectif). Une fourchette de temps, jamais un chiffre seul, avec la phrase qui dit d'où elle vient, et l'écart avec le temps visé.
- **Avec un effort de référence** de moins de 12 semaines : une séance « test » ou « course » faite et reliée à une course Garmin, ou une course d'au moins 3 km avec un effort de 9 ou 10. Formule : temps × (distance visée ÷ distance courue) puissance 1,06. Fourchette de ± 2 %, ou ± 5 % si la distance visée dépasse 2,5 fois la distance courue. Pour une séance avec échauffement, la course Garmin entière fausserait le calcul : demande à Vincent la distance et le temps du test seul.
- **Sinon, d'après les footings** : médiane d'allure des 5 dernières courses de la bande cardio (voir carte 2) sur 6 semaines, au moins 3 courses. Allure sur 10 km estimée entre 65 et 35 s/km plus rapide, puis même formule pour une autre distance. Mention « Estimation large ».
- **Pas assez de données**, ou plus longue sortie des 8 dernières semaines sous la moitié de la distance visée : le dire, sans inventer de temps.
- Si une douleur date de moins de 14 jours : « Ce serait ton temps sans douleur et en pleine forme. »

**Carte 2 : « Mon allure à 145 bpm »** (la fréquence de l'objectif d'allure).
- Un point par course d'au moins 3 km dont le cardio moyen est entre 2 sous et 4 au-dessus de la fréquence visée. Une ligne de tendance : médiane des 5 dernières. L'allure la plus rapide est en haut.
- Ligne pointillée à l'allure visée, avec son nom. La dernière valeur de tendance est écrite au bout de la ligne.

**Carte 3 : « Mes kilomètres par semaine »**. Barres pleines pour ce qui est couru, contours pointillés pour ce que prévoit le plan, sans les séances facultatives. 8 semaines passées, la semaine en cours et 4 à venir. Pour une séance sans distance, estime avec l'allure actuelle en footing. Une semaine sans course vaut zéro.

**Carte 4 : « Mes repères »**. Plus longue sortie, moyenne des 4 dernières semaines complètes, et, s'il y a eu une douleur depuis moins de 14 jours, « Courses sans douleur depuis : 0 sur 3 » avec la même règle que le coach.

**En haut**, un choix de période pour la carte 2 : « 3 mois », « 6 mois », « Tout ».

### 3. Les graphiques

- En SVG, sans bibliothèque. Cartes sur `#1b1b1e`, données en orange `--accent`, lignes de repère très discrètes, textes en blanc ou gris et jamais en orange. Une seule échelle par graphique.
- **Toucher** un point ou une barre affiche le détail (date, distance, allure, cardio, ou total et prévu de la semaine). Zone de toucher d'au moins 40 px, en prenant le point le plus proche. Un lien ouvre la sortie.
- Les étiquettes ne se chevauchent pas, y compris avec un seul point, un an de données ou une barre très haute.
- Chaque graphique a un résumé en texte pour VoiceOver.

### Technique et vérifications

- Les calculs dans un fichier `progres.js` séparé, avec des fonctions pures et les seuils en haut. L'affichage à part.
- Données en version 6 si nécessaire, sauvegardes de versions 1 à 5 utilisables.
- Teste : aucune donnée, une seule course, un an de données, avec et sans plan, avec et sans objectif, objectif de 5 km, semi et marathon, test récent et test trop vieux, changement d'objectif principal, course passée, plan différent de l'objectif, semaines de nouvelle année.
- `recent.json` : aucune fuite de secret, de photo ou d'adresse.
- Affichage en 414 x 896. Dépôt public : aucune vraie donnée ni objectif de Vincent.

### Pour finir

Mets à jour le statut et ajoute le compte rendu en haut de `RETOURS.md`, avec les formules utilisées et leurs limites.

## Consigne 9 — 22 décembre 2026 — La boîte aux lettres de l'assistant

**Statut : faite**

### Retour sur l'étape 8

- Relu et testé avec le vrai plan de Vincent (102 séances) sur huit matins différents : vert, nuit courte, deux signaux, douleur, douleur récente, repos. **Tes 10 choix sont validés**, surtout le premier.
- Le plan lui est envoyé à part.

### Le but

Vincent veut écrire à son assistant (Claude, dans une autre discussion) et que celui-ci lise directement l'état de Foulée, puis propose des changements de plan. Il a donné son accord pour que ses données de sport, de santé et de repas soient rangées dans un dépôt GitHub **privé** : `Vincalee/foulee-prive`. Il existe déjà. **Ne l'ouvre pas, n'y écris pas et ne demande pas d'accès.** Teste avec un faux GitHub.

### 1. Le relais, version 3

- Nouveau secret `CLE_GITHUB` : une clé GitHub limitée à ce seul dépôt, droit « Contents » en lecture et écriture. S'il manque, tout le reste fonctionne et la boîte est simplement indisponible.
- Quatre demandes fixes, avec le même mot de passe et le même site autorisé :
  - `PUT /boite/recent` écrit `donnees/recent.json`
  - `PUT /boite/historique` écrit `donnees/historique.json`
  - `GET /boite/plan` lit `plan.json`
  - `GET /boite/propositions` lit `propositions.json`
- Le dépôt et les chemins sont écrits dans le code du relais : rien ne vient de la demande. Aucune autre écriture possible, ni chez GitHub, ni chez Garmin.
- **Avant chaque écriture, vérifie que le dépôt est privé.** S'il est public ou si la réponse est douteuse, refuse avec un message clair.
- Taille maximale de 900 Ko par envoi, JSON vérifié. Respecte les 10 ms de calcul de l'offre gratuite : fais préparer l'encodage par le téléphone si nécessaire.
- Gère deux envois simultanés (version du fichier dépassée), la clé expirée, la limite de GitHub, la panne et un fichier absent.
- La clé GitHub n'apparaît jamais dans une réponse, une erreur ou un journal.

### 2. L'envoi depuis Foulée

- **Réglages, « Mon assistant »** : désactivé par défaut. Avant d'activer, explique en quelques lignes ce qui est envoyé et où. Boutons Activer, Envoyer maintenant et Arrêter, avec l'heure du dernier envoi.
- `recent.json` : 90 derniers jours de sorties avec récit, effort et douleur, activités, jours de forme, points du matin, décisions du coach et choix de Vincent, repas (texte, moment, calories, sans photo), plan en cours avec ses changements, réponses aux propositions, version de l'appli et heure de l'envoi.
- `historique.json` : les courses et autres activités plus anciennes, sous une forme compacte. Au premier envoi, puis seulement s'il a changé, au plus une fois par jour.
- **Jamais** de photo, de mot de passe, de clé ni d'adresse du relais.
- Envoi après la mise à jour Garmin, puis après une saisie importante (récit, point du matin, séance adaptée), seulement si quelque chose a changé et au plus une fois toutes les 10 minutes. « Envoyer maintenant » passe outre ce délai.
- Un échec n'empêche rien d'autre et se rattrape à l'ouverture suivante.

### 3. Les propositions de l'assistant

`propositions.json` :
```
{ "application": "foulee-propositions", "version": 1, "propositions": [
  { "id": "2026-12-23-a", "creeLe": "2026-12-23T09:00:00+01:00", "titre": "…", "message": "…",
    "changements": [ { "seanceId": "s1-sam", "action": "deplacer", "date": "2026-12-27" } ] } ] }
```
- Actions permises : `deplacer`, `passer` et `remettre`, avec les contrôles déjà en place. Une proposition sans changement est un simple message.
- Affichées en haut d'Aujourd'hui : titre, message en texte simple, et la liste des changements en clair (« Sortie longue 8 km : samedi → dimanche »). **Accepter** ou **Refuser**. Rien ne s'applique sans un geste de Vincent, et tout s'applique ou rien.
- Si une séance n'existe plus, est passée ou déjà faite, la proposition est marquée « plus valable », avec la raison.
- Une proposition n'apparaît qu'une fois. Les réponses sont envoyées dans `recent.json`.
- **Nouveau plan** : si `plan.json` est différent du plan actuel, propose « Ton assistant a préparé un nouveau plan », avec le même résumé et la même confirmation que l'import. Un plan refusé n'est pas reproposé tant qu'il ne change pas.
- Les règles du coach du matin s'appliquent toujours après, comme pour un changement fait à la main.
- Vérifie strictement ces fichiers : un contenu inattendu est ignoré avec un message simple.

### 4. Le guide

Dans `relais/GUIDE.md`, une partie « Ouvrir la boîte aux lettres », clic par clic sur PC :
1. Créer la clé sur https://github.com/settings/personal-access-tokens/new : nom `relais-foulee`, durée, **Only select repositories** avec `foulee-prive` seul, **Contents** en **Read and write**, rien d'autre.
2. L'ajouter chez Cloudflare comme les autres : **Add variable**, Key `CLE_GITHUB`, case **Secret** cochée.
3. Recoller le code du relais et cliquer sur **Deploy**.
4. Activer « Mon assistant » dans Foulée.
5. Comment tout couper : arrêter dans Foulée, supprimer la clé chez GitHub, et supprimer le dépôt pour effacer aussi l'historique des envois.

### Technique et vérifications

- Foulée continue de marcher avec le relais version 2, avec le message « Ton relais doit être mis à jour » dans « Mon assistant » seulement.
- Sauvegardes de versions 1 à 5 utilisables. L'état de « Mon assistant » n'est pas dans la sauvegarde.
- Refais les contrôles de sécurité sur toutes les demandes, et teste : dépôt public, clé absente ou expirée, fichier trop gros, deux envois simultanés, sans internet, propositions acceptées, refusées, dépassées et mal formées, nouveau plan.
- Vérifie que les fichiers envoyés ne contiennent ni secret, ni photo, ni adresse du relais.
- Dépôt public : aucune vraie donnée de Vincent.

### Pour finir

Mets à jour le statut, ajoute le compte rendu en haut de `RETOURS.md` avec un exemple inventé de `recent.json` et de `historique.json` dans `exemples/`, puis dis à Vincent d'attendre la relecture **avant** de créer la clé et de mettre à jour le relais.

## Consigne 8 — 22 décembre 2026 — Le plan et le coach du matin

**Statut : faite**

### Retour sur l'étape 7

- Le relais version 2 est installé chez Vincent et fonctionne. Les pas s'affichent.
- Les pas dépendent de la synchronisation de la montre avec Garmin Connect. Vincent a cru à une erreur : sous les pas, écris « Lu chez Garmin à 11:05 » et ajoute « Un écart ? Synchronise ta montre dans Garmin Connect, puis touche Actualiser ».

### Pas de plan dans le dépôt

Le plan est personnel. Son assistant le lui enverra dans un fichier JSON, à importer dans Foulée. N'écris dans le dépôt que des plans inventés pour les tests.

### 1. Le plan

1. **Réglages, « Mon plan »** : « Importer un plan », avec vérification complète du fichier, résumé (nom, dates, nombre de séances) et confirmation. Remplacer un plan garde les séances passées et ce qui a été fait. « Supprimer le plan » avec confirmation.
2. **Format** :
```
{ "application": "foulee-plan", "version": 1, "nom": "…",
  "course": { "nom": "…", "date": "AAAA-MM-JJ", "distanceKm": 10, "dateConfirmee": false },
  "semaines": [ { "debut": "AAAA-MM-JJ (un lundi)", "phase": "…", "allegee": false,
    "seances": [ { "id": "s1-mar", "date": "AAAA-MM-JJ", "genre": "footing|qualite|longue|test|course|renfo|gainage",
      "titre": "…", "detail": "…", "dureeMin": 40, "distanceKm": null, "fcMax": 145, "facultative": false,
      "legere": "version allégée, en texte" } ] } ] }
```
3. **Onglet Courir, choix « Plan »** à côté de « Courses » et « Tout » : la semaine en cours, avec des flèches pour voir les autres. Une séance s'ouvre pour lire le détail.
4. **Adapter à la main** : déplacer une séance à un autre jour de la semaine, la passer, la marquer faite, ou revenir au plan d'origine. Prévenir si deux séances « qualite », « longue » ou « test » se suivent sur deux jours, sans bloquer.
5. **Séance faite** : une course Garmin du même jour est proposée comme séance faite. Vincent confirme ou corrige.
6. Une séance manquée n'est jamais ajoutée aux jours suivants.

### 2. Le coach du matin, dans Aujourd'hui

En haut de l'écran : le compte à rebours de la course (avec « date à confirmer » si besoin), puis **une seule décision**.

**Le point du matin**, deux questions rapides, modifiables dans la journée : « Comment tu te sens ? » (1 à 5) et « Une douleur ? » (non, ou endroit et intensité de 1 à 10, avec « même en marchant ? »).

**Les règles, dans un fichier `coach.js` séparé**, sans IA, toujours les mêmes pour les mêmes données :

| Situation | Décision |
|---|---|
| Douleur en marchant, ou intensité de 3 ou plus | Rouge : pas de course ni de renforcement des jambes |
| Douleur de 1 ou 2 | Orange : version légère au maximum, jamais de qualité ni de sortie longue |
| Deux signaux de fatigue ou plus | Rouge : repos, ou marche tranquille |
| Un signal de fatigue | Orange : version légère, et une séance « qualite » ou « test » devient un footing facile |
| Aucun signal | Vert : la séance prévue |
| Rien de prévu | « Repos prévu », jamais une séance en plus |

**Signaux de fatigue** : nuit de moins de 6 h ou score sous 60 (un seul signal pour la nuit), variabilité sous la zone habituelle, cœur au repos supérieur de 5 ou plus à la médiane des 14 derniers jours (avec au moins 7 jours connus), Body Battery au réveil sous 40, ressenti de 1 ou 2, activité de plus de 2 h ou effort de 9 ou 10 la veille.

- **Après une douleur notée dans les 14 derniers jours** (point du matin ou récit de sortie) : pas de séance « qualite » ni « test » tant qu'il n'y a pas eu 3 courses sans douleur depuis.
- **Douleur** notée 3 jours ou plus sur les 7 derniers, ou de 7 et plus : conseiller de consulter un médecin ou un kiné. Aucun diagnostic.
- **Toujours expliquer** en une phrase les raisons de la décision. Une donnée absente n'est pas un signal : dire « sans tes données de sommeil ».
- **Le coach allège, il n'ajoute jamais** de charge au plan.
- Bouton **« Je ne le sens pas »** : propose la version légère ou le repos. Vincent garde le dernier mot, mais une décision rouge pour douleur affiche un avertissement s'il choisit quand même la séance.
- La décision du matin reste affichée. Elle change seulement si une donnée ou une réponse change, et l'appli dit pourquoi.
- Aujourd'hui montre aussi la séance de demain.

### Technique

- Données en version 5 si nécessaire, avec les sauvegardes de versions 1 à 4 utilisables. Plan, adaptations et points du matin inclus dans la sauvegarde.
- `coach.js` : des fonctions pures, faciles à tester, avec tous les seuils en haut du fichier.
- Prévois qu'un futur chat pourra **proposer** une adaptation du plan sous la même forme que l'adaptation à la main, et que Vincent devra toujours l'accepter. **Ne construis pas le chat** et ne modifie pas le relais dans cette étape.

### À vérifier avant de terminer

- Chaque ligne du tableau, chaque seuil juste en dessous et juste au-dessus, et toutes les données absentes.
- La règle des 14 jours, avec un récit de sortie et avec un point du matin.
- Import d'un bon plan, de mauvais fichiers, et d'un nouveau plan par-dessus l'ancien.
- Déplacer, passer, marquer faite, revenir en arrière. Changement d'heure de mars et passage à la nouvelle année.
- Données existantes intactes. Affichage en 414 x 896.

### Pour finir

Mets à jour le statut, ajoute le compte rendu en haut de `RETOURS.md`, avec un petit plan inventé dans `exemples/plan-exemple.json`.

## Consigne 7 — 22 décembre 2026 — Toutes les activités, les pas et la forme

**Statut : faite**

### Retour sur l'étape 6

- Relu et testé avec un faux relais : 4 ans de courses, arrêt, fermeture, « trop de demandes », reprise, sortie supprimée, ressenti gardé, sauvegarde et restauration. Tout fonctionne, tes choix sont validés. Vincent lance l'import avec le vrai Garmin.
- Vincent veut aussi ses autres activités (marche, randonnée, vélo d'intérieur, renforcement…) et ses pas. On ajoute en même temps le sommeil et la variabilité cardiaque, pour qu'il ne mette à jour son relais qu'une seule fois.

### 1. Le relais, `relais/worker.js`

Garde toute la sécurité actuelle et la route `/courses` telle quelle. Vérifie les requêtes et leurs limites de dates dans la documentation officielle. Ajoute :
- `/activites` : toutes les activités, courses comprises, entre deux dates. Seulement : identifiant, type, date et heure locales, durée, distance, fréquence cardiaque moyenne, calories. Jamais de titre, de lieu ni de tracé.
- `/jours` : par jour, seulement si Garmin les fournit : pas, durée et score de sommeil, variabilité cardiaque de la nuit (avec la zone habituelle si elle existe), fréquence cardiaque au repos, Body Battery au réveil. Une donnée absente vaut `null`, sans faire échouer le reste.
- Un numéro de version dans la réponse de `/test`.
- Respecte la limite d'appels vers l'extérieur de l'offre gratuite, et réduis la période par demande si besoin.

**Foulée doit continuer de marcher avec l'ancien relais**, avec un message simple dans les Réglages : « Ton relais doit être mis à jour ».

### 2. Les activités dans Foulée

1. Les courses restent comme aujourd'hui, avec leur ressenti. Les autres activités sont rangées à part, avec leur identifiant Garmin, sans doublon. Une course n'apparaît jamais deux fois.
2. Onglet Courir : un choix **« Courses »** (par défaut) ou **« Tout »**. Dans « Tout », les autres activités apparaissent avec un nom français, leur durée, leur distance s'il y en a une, et leur fréquence cardiaque. Un type inconnu s'affiche « Autre activité ».
3. Les kilomètres et le nombre de sorties d'un mois ne comptent que les courses dans la vue « Courses ». Dans « Tout », affiche le nombre d'activités et la durée totale, sans additionner des kilomètres de vélo et de course.
4. On peut supprimer une autre activité, et elle ne revient pas.
5. L'historique des autres activités peut être importé avec le même bouton, la même progression et la même reprise. Si l'historique des courses est déjà importé, propose « Compléter avec mes autres activités ».

### 3. L'écran Aujourd'hui, première version

- Trois cartes simples : **Ma nuit** (durée, score), **Ma forme** (variabilité cardiaque comparée à l'habitude, fréquence cardiaque au repos, Body Battery), **Mes pas** du jour.
- Les activités du jour, et la prochaine étape « Coach du matin : bientôt ».
- Les 30 derniers jours à la première connexion, puis seulement les jours récents. Les jours récents sont mis à jour, car les pas et le sommeil changent dans la journée.
- Une donnée absente s'affiche « Pas de donnée », jamais zéro. Les pas affichent l'heure de la dernière mise à jour.
- **Pas de conseil ni de verdict dans cette étape** : le coach viendra avec le plan d'entraînement, que l'assistant prépare avec Vincent. Aucune interprétation médicale.

### Technique

- Données en version 4 si nécessaire. Sauvegardes de versions 1 à 3 toujours utilisables. Activités et données de forme incluses dans la sauvegarde.
- Vérifie la place prise avec 10 ans d'activités et 2 ans de données de forme.
- Dépôt public : aucune vraie donnée, aucun secret, et pas l'adresse du relais de Vincent.

### 4. Le guide

Ajoute à `relais/GUIDE.md` une partie courte, « Mettre à jour le relais » : ouvrir **Edit code**, tout remplacer, **Deploy**. Les deux secrets restent en place. Corrige aussi le guide d'après les vrais écrans vus par Vincent :
- Les secrets s'ajoutent dans **Settings**, **Variables and secrets**, **Add variable** : champs **Key** et **Value**, case **Secret** à cocher, **+ Add** pour la deuxième ligne, puis **Add variable and deploy**. Laisser **Production** coché.
- Les journaux se coupent dans **Settings** du relais, partie **Observability** : interrupteurs **Logs** et **Traces**. Ce n'est pas la page générale **Observability** du menu de gauche.

### À vérifier avant de terminer

- Relais : mêmes contrôles de sécurité qu'à l'étape 5, sur toutes les routes, et données partielles ou absentes.
- Foulée avec l'ancien relais, puis avec le nouveau.
- Courses, ressentis, repas, photos et historique déjà importé intacts.
- Import complémentaire avec arrêt et reprise, sans doublon.
- Affichage en 414 x 896.

### Pour finir

Mets à jour le statut, ajoute le compte rendu en haut de `RETOURS.md`, puis dis à Vincent d'attendre la relecture de son assistant **avant** de mettre à jour son relais.

## Consigne 6 — 22 décembre 2026 — Importer tout l'historique Garmin

**Statut : faite**

### Retour sur l'étape 5

- Le relais a été relu, testé dans le moteur de Cloudflare, puis installé par Vincent. **La connexion avec le vrai Garmin fonctionne** : les courses des 30 derniers jours sont arrivées sur l'iPhone.
- Réponse à la question 2 : non, Foulée n'a pas besoin de suivre les corrections faites ensuite sur Garmin.
- Tes autres choix sont validés.

### À construire

1. **Réglages, « Garmin »** : un bouton « Importer tout mon historique ». Il remonte dans le temps depuis la course la plus ancienne déjà relue, par périodes de 31 jours, avec le relais actuel. **Ne modifie pas `relais/worker.js`** : Vincent ne doit rien changer chez Cloudflare.
2. **Progression visible** : le mois en cours de lecture et le nombre de courses trouvées, avec un bouton « Arrêter ».
3. **Reprise** : chaque période est enregistrée au fur et à mesure. Si l'appli se ferme, si le réseau coupe ou si Garmin répond « trop de demandes », rien n'est perdu et le bouton propose « Reprendre ». Une seule demande à la fois, avec une courte pause entre deux.
4. **Fin** : s'arrêter après 24 mois de suite sans aucune course, ou en janvier 2008. Afficher le total et la date de la plus ancienne course, avec un bouton « Chercher encore plus loin » pour les longues interruptions. Une période refusée par Garmin parce que trop ancienne est une fin normale, à expliquer simplement, sauf si la clé est refusée partout.
5. **Pas de doublon** : mêmes règles que la mise à jour actuelle (identifiant Garmin, réunion proposée, sorties supprimées qui ne reviennent pas). La mise à jour automatique continue de fonctionner et ne tourne pas en même temps.
6. **« Raconte ta sortie »** est affiché seulement pour les courses des 30 derniers jours. Pour les plus anciennes, on peut toujours ajouter un ressenti en ouvrant la sortie.
7. **Onglet Courir avec beaucoup de sorties** : regrouper par mois, avec le nombre de sorties et le total de kilomètres. Afficher les mois récents, puis « Voir plus ».

### Technique

- Vérifie que plusieurs milliers de courses tiennent dans le stockage et que l'appli reste fluide. Si le stockage est plein, message clair et aucune donnée perdue.
- La sauvegarde et la restauration doivent fonctionner avec tout l'historique. Les sauvegardes de versions 1 à 3 restent utilisables.
- Dépôt public : aucune vraie donnée de Vincent, aucun secret, et n'écris pas l'adresse de son relais.

### À vérifier avant de terminer

- Avec un faux relais : 3 000 courses sur 10 ans, arrêt et reprise, coupure de réseau, trop de demandes, 24 mois vides, stockage plein, deuxième import sans doublon.
- Les ressentis, repas et photos existants sont intacts.
- Affichage en 414 x 896.

### Pour finir

Mets à jour le statut, ajoute le compte rendu en haut de `RETOURS.md`, puis dis à Vincent de faire une sauvegarde avant de lancer l'import.

## Consigne 5 — 22 décembre 2026 — Le relais Garmin

**Statut : faite**

### La décision de Vincent

Très bonne vérification à l'étape 4. Vincent a choisi le **relais privé**, en sachant que ses courses, puis son sommeil et sa fréquence cardiaque, passeront par l'hébergeur. Cette consigne remplace la règle « envoyés qu'à Garmin » et la partie B de la consigne 4.

Hébergeur prévu : Cloudflare Workers, offre gratuite. Vérifie dans la documentation actuelle que l'offre gratuite suffit et ne demande pas de carte bancaire. Sinon, arrête-toi et explique-le dans `RETOURS.md`.

### Sécurité, règles absolues

- Ne demande jamais à Vincent sa clé Garmin, son mot de passe du relais ni ses identifiants. Il les saisit lui-même, chez Cloudflare et dans Foulée.
- **La clé Garmin reste chez Cloudflare**, dans un secret du relais. Elle n'arrive jamais sur le téléphone, et le relais ne la renvoie jamais, ni le jeton.
- Rien de secret dans le dépôt, les journaux, la console, les messages d'erreur ou la sauvegarde de Foulée.
- Ne crée pas de compte et ne mets rien en ligne chez Cloudflare à la place de Vincent.

### 1. Le relais, dans `relais/worker.js`

- Un seul fichier, sans dépendance, à copier-coller dans l'éditeur de Cloudflare.
- Deux secrets : `CLE_GARMIN` et `MOT_DE_PASSE`. S'il en manque un, ou si le mot de passe fait moins de 20 caractères, le relais refuse tout avec un message clair.
- Mot de passe envoyé dans l'en-tête `Authorization`, jamais dans l'adresse, et comparé en temps constant.
- Lecture seule, avec des routes fixes : un test de connexion et les courses entre deux dates (31 jours au maximum par demande). Pas de route générale vers Garmin. Dates strictement vérifiées.
- Il renvoie seulement : identifiant, type, date et heure locales, distance, durée, fréquence cardiaque moyenne. Jamais de tracé GPS ni de lieu.
- CORS limité à `https://vincalee.github.io`.
- Aucune donnée conservée et aucun journal de contenu. Réponses en `Cache-Control: no-store`. Le jeton peut rester en mémoire jusqu'à son expiration.
- Erreurs distinctes : mauvais mot de passe, clé Garmin expirée ou refusée, trop de demandes, Garmin en panne.
- Prévoir une structure simple pour ajouter plus tard le sommeil et la variabilité cardiaque, sans les activer.

### 2. Dans Foulée, un fichier `garmin.js`

1. **Réglages, « Garmin »** : adresse du relais (https obligatoire), mot de passe masqué, boutons Connecter (qui teste la connexion) et Déconnecter, date de la dernière mise à jour. Date d'expiration de la clé, facultative, avec un rappel 7 jours avant.
2. **Mise à jour** à l'ouverture, au plus une fois toutes les 15 minutes, plus un bouton « Actualiser » dans Courir. Première fois : les 30 derniers jours. Ensuite : reprendre avec quelques jours de marge.
3. **Seulement les courses à pied** (route, trail, tapis), avec l'identifiant Garmin pour ne jamais importer deux fois.
4. **Ton ressenti** : une sortie importée sans ressenti affiche « Raconte ta sortie » et ouvre le formulaire déjà rempli. Une mise à jour n'écrase jamais le récit, l'effort ou la douleur.
5. **Doublons** : si une sortie saisie à la main existe le même jour avec une distance proche (10 % d'écart au plus), proposer de les réunir.
6. **Sortie supprimée dans Foulée** : elle ne revient pas.
7. **Sans internet ou en cas d'erreur** : message simple, et tout le reste fonctionne normalement.
8. Le mot de passe du relais reste sur le téléphone et n'est pas dans la sauvegarde. Les réponses du relais ne vont pas dans le cache du service worker.
9. Données actuelles et sauvegardes de versions 1 et 2 toujours utilisables.

### 3. Le guide, dans `relais/GUIDE.md`

Clic par clic, pour quelqu'un qui n'a jamais codé, d'après les écrans actuels, sur PC :
1. Créer le compte Cloudflare gratuit, avec la double authentification.
2. Créer le relais et y coller le code.
3. Créer la clé Garmin (https://connect.garmin.com/app/settings/personalApiToken), lire les conditions affichées, choisir la durée.
4. Ajouter les deux secrets chez Cloudflare, en type « Secret ». Conseiller une suite d'au moins 5 mots au hasard, facile à recopier sur l'iPhone.
5. Dans Foulée sur l'iPhone : coller l'adresse, saisir le mot de passe, toucher Connecter.
6. Comment renouveler la clé, et comment tout couper en cas de doute (supprimer la clé chez Garmin, puis le relais).

Signaler clairement les étapes que tu n'as pas pu voir toi-même à l'écran.

### À vérifier avant de terminer

- Relais testé en local avec un faux serveur Garmin : bon et mauvais mot de passe, secret manquant, autre site refusé, dates invalides, clé expirée, trop de demandes, panne.
- Foulée avec un faux relais : première connexion, nouvelle sortie, deuxième mise à jour sans doublon, réunion, sortie supprimée, sans internet.
- Aucun secret dans la sauvegarde, la console, les réponses du relais ou l'historique Git.
- Les sorties, repas et photos existants sont intacts.

### Pour finir

Mets à jour le statut, ajoute le compte rendu en haut de `RETOURS.md`, puis dis à Vincent que son assistant relit le relais **avant** qu'il y mette sa clé.

## Consigne 4 — 22 décembre 2026 — Import automatique depuis Garmin

**Statut : terminée (partie A faite, partie B remplacée par la consigne 5)**

### Retour sur l'étape 3

- Testé dans un navigateur en 414 x 896 : reprise des données de version 1, repas avec photo et avec texte seul, total, favoris et annulation, brouillon, sauvegarde et restauration avec photo. Tout fonctionne, tes choix sont validés.
- Prochaine étape : Garmin. L'estimation des calories est repoussée, Vincent n'a pas encore choisi la solution.

### Le contexte

Garmin propose depuis octobre 2026 une « Personal API » officielle, en lecture seule, pour ses propres données. Lis d'abord la documentation officielle, qui prime sur ce résumé :
- https://developer.garmin.com/gc-developer-program/personal/personal-faq/
- La documentation des requêtes (Swagger) liée depuis cette page.

À confirmer dans la documentation : la clé s'échange contre un jeton valable 24 h au maximum, par un POST sur `https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token` avec l'en-tête `Authorization: ApiKey <clé>`.

### Sécurité, règles absolues

- Ne demande jamais sa clé à Vincent. Il la collera lui-même dans les Réglages de Foulée, sur son iPhone.
- La clé et le jeton restent sur le téléphone : jamais dans le code, le dépôt, les journaux, les messages d'erreur ni la sauvegarde.
- Ils ne sont envoyés qu'à Garmin. N'utilise aucun relais public (« CORS proxy »).

### Partie A — Vérifier si l'accès direct est possible

Une appli web ne peut appeler Garmin que si Garmin l'autorise (CORS). Vérifie-le **avec une fausse clé**, depuis l'adresse https://vincalee.github.io :
- la demande de jeton, avec l'en-tête `Authorization` ;
- une requête d'activités, avec un faux jeton.

Si le navigateur peut lire la réponse d'erreur de Garmin (401 par exemple), l'accès direct est possible. S'il bloque la réponse, il ne l'est pas. Contrôle aussi les en-têtes `Access-Control-Allow-*`, et vérifie que les conditions d'utilisation permettent cet usage personnel.

**Si c'est bloqué ou interdit : arrête-toi ici.** Ne construis pas la partie B. Écris le résultat exact dans `RETOURS.md`, avec les solutions gratuites possibles (petit relais privé, import de fichier) et leurs risques, puis passe le statut à « partie A faite, en attente ». Ne crée aucun compte ni service.

### Partie B — Seulement si l'accès direct est possible

1. **Réglages, « Garmin »** : champ masqué pour la clé, boutons Connecter et Déconnecter (qui efface clé et jeton), date de la dernière mise à jour, et un petit guide pour créer la clé sur Garmin Connect. Noter la date d'expiration, saisie par Vincent, et prévenir 7 jours avant.
2. **Mise à jour** à l'ouverture de l'appli, au plus une fois toutes les 15 minutes, plus un bouton « Actualiser » dans Courir. La première fois, prendre les 30 derniers jours.
3. **Seulement les courses à pied** (route, trail, tapis) : date, heure, distance, durée, fréquence cardiaque moyenne. Garder l'identifiant Garmin pour ne jamais importer deux fois la même sortie.
4. **Ton ressenti** : une sortie importée sans ressenti affiche « Raconte ta sortie » et ouvre le formulaire déjà rempli. Une mise à jour Garmin n'écrase jamais le récit, l'effort ou la douleur.
5. **Doublons** : si une sortie saisie à la main existe le même jour avec une distance proche (10 % d'écart au plus), proposer de les réunir au lieu d'en créer une deuxième.
6. **Sortie supprimée dans Foulée** : elle ne revient pas à la mise à jour suivante.
7. **Sans internet, clé expirée, trop de demandes ou panne** : message simple, et l'appli continue de fonctionner normalement.

Le sommeil et la variabilité cardiaque viendront avec l'écran Aujourd'hui. Note seulement dans `RETOURS.md` les requêtes utiles.

### Technique

- Un fichier `garmin.js` séparé. Ne pas mettre les réponses de Garmin dans le cache du service worker.
- Si la forme des données change, augmenter leur version. Les données actuelles et les sauvegardes de versions 1 et 2 doivent rester utilisables.
- Dépôt public : aucune vraie donnée de Vincent. Les tests se font avec de fausses réponses Garmin.

### À vérifier avant de terminer

- Avec de fausses réponses : première connexion, nouvelle sortie, deuxième mise à jour sans doublon, réunion avec une saisie manuelle, sortie supprimée, clé expirée, sans internet.
- La clé et le jeton n'apparaissent ni dans la sauvegarde, ni dans la console, ni dans l'historique Git.
- Les sorties, repas et photos existants sont intacts.

### Pour finir

Mets à jour le statut, ajoute le compte rendu en haut de `RETOURS.md`, puis explique à Vincent en quelques phrases simples ce qu'il doit faire.

## Consigne 3 — 22 décembre 2026 — L'écran Manger

**Statut : faite**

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
