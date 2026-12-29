# Retours

Les comptes rendus de chaque étape, le plus récent en haut.

## 29 décembre 2026 — Étape 19 : une page Nicotine

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare. Les données passent en version 12, et les anciennes sont reprises toutes seules. La page est vide au départ : tant qu'aucun produit n'est ajouté, Aujourd'hui ne change pas.

### Ce qui a été fait

- **Aujourd'hui** : une ligne « Pastilles : 4, dernière à 15 h 10 » et un « + » orange. La barre du bas propose « Changer », « Annuler », et « Plutôt hier » entre minuit et 4 h. L'écran tient toujours sans défiler en 414 px.
- **La page Nicotine**, ouverte depuis cette ligne, le bas de Progrès ou les Réglages : pastilles du jour, moyenne sur 8 semaines, temps sans cigarette, aide et « J'ai fumé », puis les réglages.
- **Le partage** : demandé à la première ouverture. Sans accord, rien ne part, même pas les titres des cartes sur ce sujet. Un accord donné ou retiré est pris en compte tout de suite.
- **Deux cartes de l'assistant** : les réglages, et une journée (« 4 → 7 »).
- **Le contrôle de l'étape 18 qui échouait ailleurs** attend maintenant que les trois boutons soient affichés.

**Captures, avec des données inventées :** [`maquettes/etape-19/`](maquettes/etape-19/)

### Pour l'assistant : le format

Des exemples complets sont dans `exemples/`. Trois ajouts par rapport à la consigne :

- **`fumees`**, une liste `{ date, nombre }` dans les données, pour « J'ai fumé ». Dans `recent.json`, elle s'appelle `cigarettes`.
- **`partage` vaut `null`** tant que la question n'a pas de réponse. Une carte acceptée avant ne vaut pas accord, et une carte ne peut pas changer le partage.
- **`ancien: true`** sur un produit retiré mais déjà utilisé, pour garder son nom dans les jours passés.

Une carte de réglages **ajoute** des prix et des produits, sans rien effacer. Un prix à la même date est remplacé. Un produit est reconnu à son nom et à sa dose. Une journée peut dater de 90 jours au plus, et `"lignes": []` veut dire « aucune pastille ».

**Sans accord, l'assistant ne voit donc pas non plus la réponse à ses cartes sur ce sujet.**

### Mes choix, à relire

- **La moyenne affichée est celle de la dernière semaine finie** qui a au moins 4 jours notés, avec sa date. La semaine en cours n'a pas de moyenne, comme demandé.
- **Aujourd'hui ne compte pas encore** dans la moyenne ni dans les 7 jours de départ : la journée n'est pas finie.
- **« Plutôt hier » note la pastille sans heure**, car 0 h 30 n'est pas une heure de la veille. De même, une pastille ajoutée avec le + du détail d'un jour n'a pas d'heure.
- **Revenir à zéro avec −** rend le jour « pas noté ». « Aucune pastille » reste un geste à part.
- **Le premier prix vaut depuis l'arrêt**, les suivants seulement à partir de leur date.
- **« J'ai fumé » deux fois le même jour** : les nombres s'ajoutent. On peut retirer une ligne.
- **Une valeur abîmée** est laissée de côté et le reste est gardé. L'appli s'ouvre toujours.
- **Les messages d'erreur de cette page sont en jaune**, puisque le rouge y est interdit.

### Ce qui a été vérifié

- **1675 contrôles réussis** : 1290 des étapes 13 à 18 et 385 nouveaux. Dans les anciens, seuls ont changé le numéro de version, le nombre de fichiers et les exemples pris en compte.
- Ils couvrent la liste « À vérifier » : versions 1 à 11, sauvegarde, valeurs abîmées, un an de prises, double appui, minuit, hors ligne, changement d'heure, arrêt un 31 ou un 29 février, deux prix, une et deux doses, partage refusé, accordé puis retiré, 375 et 414 px, texte agrandi, noms lus par VoiceOver.
- L'appli de l'étape 18 a reçu les nouvelles cartes : elle les ignore et le dit.

### Ce qui n'a pas été vérifié

- **Un vrai iPhone** : le geste sur le « + », l'appel en touchant un numéro, les roues de date et d'heure, VoiceOver à l'oreille.
- Le vrai relais et le vrai dépôt privé.
- **Vu en passant, pas corrigé** : dans Progrès, avec un texte très agrandi en 375 px, « Mes repères » déborde un peu à droite.

## 29 décembre 2026 — Étape 18 : retouches du repère et des cartes de repas

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare. Les données restent en version 11.

### Ce qui a été fait

- **La veille** : seulement avant une sortie longue, une séance de qualité, un test ou une course officielle. Sous la jauge : « veille de grosse séance ». Dans la liste : « Repos, veille de séance longue ou dure ». Avec trois footings dans la semaine, quatre jours sont au bas de la zone.
- **Les cartes de l'assistant** : pour un repas, le jour et le total restent en haut, « Refuser » et « Ajouter » en bas, et la liste défile entre les deux. Les cartes de changement de plan gardent aussi leurs boutons en bas.
- **La dernière quantité** revient telle quelle, en grammes ou en unités, même venue d'une carte.
- **Le vélo sans Garmin** : 5 kcal par kilo et par heure. Garmin reste prioritaire.

**Captures, avec des données inventées :** [`maquettes/etape-18/`](maquettes/etape-18/)

### Mes choix, à relire

- **Pendant qu'on tape un poids**, le total et les boutons du bas défilent avec la liste, pour laisser la place à l'aliment. Ils se fixent de nouveau dès que le clavier se ferme.
- **L'en-tête de tous les panneaux** ne bouge plus : seul le contenu défile.
- **Poids d'une unité corrigé depuis** : si la dernière fois était « 2 œufs » au poids moyen et que tu as réglé ton œuf à 60 g depuis, l'appli propose 2 œufs à ton nouveau poids.
- **La veille d'une sortie longue allégée** compte aussi : c'est le plan qui décide, pas l'avis du coach du lendemain.

### Ce qui a été vérifié

- **1290 contrôles réussis** : 1119 des étapes 13 à 17 et 171 nouveaux. Quelques anciens ont suivi la nouvelle règle de la veille et la valeur du vélo.
- Ils couvrent la liste « À vérifier » : les deux semaines types, séance sautée ou déplacée, changement d'année, cartes de 1, 8 et 17 aliments avec noms longs, 375 et 414 px, texte agrandi, dernière quantité dans chaque cas.

### Ce qui n'a pas été vérifié

- **Le vrai clavier de l'iPhone.** Il est imité : le panneau remonte au-dessus et le champ reste visible. C'est le premier point à essayer : ouvre une carte de repas et corrige le poids du dernier aliment.
- VoiceOver à l'oreille, le vrai Garmin et le vrai relais.

## 29 décembre 2026 — Étape 17 : un repère du jour dans Manger

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare. Les données passent en version 11, et les anciennes sont reprises toutes seules. L'option « Léger déficit » est désactivée au départ.

### À relire en premier

**« Veille d'une course prévue » : j'ai compris « veille de n'importe quelle séance de course »**, footing compris, car le tableau dit « course officielle » quand il parle d'une compétition. Avec trois ou quatre courses par semaine, il reste donc peu de jours au bas de la zone. Si tu voulais seulement la veille des grosses séances, c'est la fonction `courtDemain`, dans `repere.js`.

### Ce qui a été fait

- **La jauge** : la zone est un arc clair à l'extérieur, le repère un rond blanc. Dessous : « Repère : environ 2 050 · jour de repos ». Les barres des protéines et des glucides ont leur zone au-dessus.
- **Le panneau** : pourquoi ce repère, la zone complète, les 7 prochains jours, puis le calcul. La liste a quitté Mes tendances.
- **L'option**, dans Réglages, Mon profil : date de début, arrêt, garde-fous. Elle s'arrête seule si une pesée passe sous la limite, et le dit dans Manger et dans les Réglages.
- **Les pauses** : douleur, coach au rouge, repas trop légers. Elles se lèvent seules.
- **Le calcul du besoin n'a pas changé.** Toute la règle est dans un nouveau fichier, `repere.js`.

**Captures, avec des données inventées :** [`maquettes/etape-17/`](maquettes/etape-17/)

### Mes choix, à relire

- **En pause, le repère est au milieu tous les jours**, même pour une sortie longue.
- **L'alerte santé n'a pas de phrase à elle** : elle vient toujours d'une douleur des 7 derniers jours, donc la phrase sur la douleur s'affiche déjà.
- **Jour de repos avec beaucoup de fatigue** : la carte du coach affiche « Repos prévu », pas du rouge. Le déficit ne se met donc pas en pause.
- **Une course hors plan** compte comme un footing, ou comme une sortie longue au-dessus de 12 km.
- **Une séance changée par le coach** compte pour ce qu'elle est devenue : une séance de qualité remplacée par un footing facile donne le milieu.
- **Phrase pour le rouge**, écrite par moi : « Déficit en pause : le coach est au rouge. Ton corps a besoin d'énergie pour récupérer. »
- **La zone en chiffres** n'est plus sous la jauge, seulement dans le panneau.

### Pour l'assistant

- Proposer : `"profil": { "deficit": { "actif": true, "debut": "2027-01-15" } }`. Arrêter : `{ "actif": false }`, sans date. Une date passée ou un profil non adapté : la carte l'explique et ne propose pas « Accepter ».
- Dans `recent.json` : `profil.deficit`, et pour chaque jour de `besoins`, `repere` et `raison`.

### Ce qui a été vérifié

- **1119 contrôles réussis** : 921 des étapes 13 à 16 et 198 nouveaux. Quelques anciens ont été adaptés au nouvel écran.
- Ils couvrent la liste « À vérifier » : chaque ligne du tableau, les veilles, chaque pause avec son début et sa fin, minuit, le changement d'année, les garde-fous dans les Réglages et par une carte, 0 à 5 000 kcal, 375 et 414 px, texte agrandi.
- Corrigé au passage : un lien des Réglages dépassait de l'écran en texte très agrandi, déjà avant cette étape.

### Ce qui n'a pas été vérifié

- Un vrai iPhone, et VoiceOver à l'oreille : seul le texte lu est contrôlé.
- Le vrai Garmin et le vrai relais : tout est simulé.
- La règle vient de la consigne. Aucun professionnel de santé ne l'a relue.

## 28 décembre 2026 — Étape 16 : « C'est fait », et le vélo dans le plan

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare. Les données passent en version 10, et les anciennes sont reprises toutes seules.

### À relire en premier

**La valeur du vélo n'existait pas.** La consigne demande d'utiliser « la valeur du vélo d'intérieur déjà prévue pour les activités ». Il n'y en a pas : jusqu'ici, un vélo sans calories Garmin n'était pas compté. J'ai donc pris celle du renforcement (3 kcal par kilo et par heure) pour une séance de vélo du plan. Elle est sans doute basse pour du vélo. Dès que Garmin donne les calories, ce sont elles qui comptent. Pour la changer : `veloParHeure`, dans `besoin.js`.

### Ce qui a été fait

- **« C'est fait » sur Aujourd'hui** : une ligne par séance, un seul geste. « Annuler » reste 8 secondes, puis la coche propose « Remettre à faire ».
- **Course** : le bouton ouvre « Raconte ta sortie », puis la séance est cochée. Si Garmin a déjà la course, « C'était ta séance ? » remplace le bouton.
- **Oubli de la veille** : « Hier : Gainage. Fait ? » sous la carte, une séance à la fois.
- **Genre « Vélo »** : mêmes règles du coach que le renforcement. Les anciens plans restent valables.
- **Garmin reconnaît** le vélo, le renforcement, le cardio, le Pilates et la salle de sport. Rien n'est coché tout seul, et rien n'est compté deux fois.
- **« Passée » devient « Sautée »** à l'écran.

**Captures, avec des données inventées :** [`maquettes/etape-16/`](maquettes/etape-16/)

### Mes choix, à relire

- **En rouge ou un jour de repos**, le grand titre (« Repos ») reste au-dessus des lignes : sans lui, on ne saurait plus pourquoi il n'y a rien à faire. En jaune, une petite mention dit « Version légère ».
- **Avant les réponses du matin**, les lignes et leurs boutons sont déjà là, sous « Comment tu te sens ? ».
- **Une course racontée sans distance ni durée** est complétée par la course Garmin du jour, s'il n'y en a qu'une. Sinon, l'appli demande.
- **Appuyer sur « C'est fait » alors qu'une question Garmin attend** relie aussi l'activité.
- **Le rond du jour** ne prend plus la coche tant que « C'était ta séance ? » attend une réponse.
- **HIIT et mobilité** comptent aussi comme du renforcement : c'était déjà le cas dans le calcul du besoin.

### Pour l'assistant

- Le plan accepte `"genre": "velo"` (voir `exemples/plan-exemple.json`).
- Dans l'envoi récent, chaque activité a maintenant un `id`. Une séance faite avec une activité Garmin porte son `activiteId`.

### Ce qui a été vérifié

- **920 contrôles réussis** : 708 des étapes 13 à 15 et 212 nouveaux. Une partie des anciens a été adaptée au nouvel écran, sans en retirer.
- Ils couvrent la liste « À vérifier » : 0 à 3 séances, titres longs, 375 et 414 px, texte agrandi, chaque couleur avec et sans alerte, annulation, double appui, minuit, hors ligne, Garmin avant et après l'appui, nouveau plan.
- Ils ont trouvé deux défauts, corrigés : un double appui ouvrait aussi le détail, et VoiceOver perdait sa place après « C'est fait ».

### Ce qui n'a pas été vérifié

- Un vrai iPhone, et VoiceOver à l'oreille : seuls les noms des boutons et la place du curseur sont contrôlés.
- Le vrai Garmin et le vrai relais : tout est simulé.
- Les étapes 5 à 12 n'ont pas de contrôles dans le dépôt.

## 23 décembre 2026 — Étape 15 : nouvelle interface, première partie

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare. Les données restent en version 9.

### Ce qui a été fait

- **Aujourd'hui, Courir et Manger (Ma journée)** suivent la maquette. Progrès, Réglages et Mes tendances gardent leur contenu.
- **Les explications** passent dans un panneau qui monte du bas.
- **Tirer l'écran vers le bas** actualise Garmin et cherche un message de l'assistant.
- **Aucun calcul et aucune règle du coach n'ont changé.** `coach.js` renvoie seulement en plus la liste des données absentes, pour les « ? » des pastilles.

**Captures, avec des données inventées :** [`maquettes/etape-15/`](maquettes/etape-15/)

### Mots et hauteurs

Mesurés à 414 x 896, avec les mêmes données inventées avant et après. Un écran = 896 px, barre du bas comprise.

| Écran | Audit de la consigne | Avant, données inventées | Maintenant | Cible |
|---|---|---|---|---|
| Aujourd'hui | 154 mots, 1,7 écran | 101 mots, 1,6 écran | **33 mots, 1 écran** | 70 mots, 1 écran |
| Courir | 458 mots, 3,9 écrans | 67 mots, 1,6 écran | **35 mots, 1,1 écran** | Calendrier et liste courte |
| Manger | 314 mots, 3,3 écrans | 143 mots, 2,4 écrans | **40 mots, 1 écran** | 1 écran |

Mon comptage ignore les nombres et les mots d'une lettre. Il n'est donc pas directement comparable à celui de l'audit. Avec quatre messages de l'assistant, Aujourd'hui tient encore sur un écran.

### Avant → où c'est maintenant

| Avant | Maintenant |
|---|---|
| **Aujourd'hui** | |
| Compte à rebours en phrase | Pastille « J-19 » ; la toucher donne le détail et Mes objectifs |
| Séance, avis et raisons en phrases | Carte du coach ; la toucher montre tout |
| Séance de demain | Même panneau, et la semaine en haut |
| Modifier mes réponses | Panneau du coach |
| Faire quand même la séance prévue | Panneau du coach |
| Conseil de voir un médecin | Ligne à part ; la toucher explique pourquoi |
| Sommeil, Body Battery, variabilité, pas | Quatre tuiles ; les toucher montre 14 jours |
| Cœur au repos | Tuile Variabilité |
| Messages de l'assistant ouverts | Une carte repliée, bouton « Lire » |
| Chercher un message | Tirer l'écran, ou Réglages |
| Garmin mis à jour, Actualiser | Tirer l'écran, ou Réglages |
| **Courir** | |
| J'ai couru | « + » en haut ; gros bouton sans Garmin |
| Liste de toutes les courses | Calendrier, puis 5 lignes et « Voir les N autres » |
| Courses des mois passés | Flèches, glissement, ou le titre du mois |
| Raconte ta sortie | Bulle à droite de la course |
| C'était ta séance ? | Une ligne, boutons « Non » et « Oui » |
| **Manger** | |
| Total du jour et besoin en phrases | Jauge ; la toucher montre le calcul |
| Protéines, glucides, lipides | Trois barres sous la jauge |
| Aliments de tous les repas | Toucher un repas |
| Photo ou note, favori, copier | « … » du repas ouvert |
| Journée complète | Coche à côté du jour |
| Nom officiel de l'aliment | Sa fiche, et sous le nom court dans la recherche |
| Mention de la table de l'Anses | Écran d'ajout et Réglages |

### 40 exemples de noms courts

| Nom officiel | Nom affiché |
|---|---|
| Banane, chair sans peau, crue | Banane |
| Thon, au naturel, appertisé, égoutté | Thon au naturel |
| Pâtes sèches, standard, crues | Pâtes crues |
| Fromage blanc, nature, 0% MG | Fromage blanc 0 % |
| Olive verte, en saumure, égouttée | Olives vertes |
| Olive noire, en saumure, égouttée | Olives noires |
| Riz blanc, cuit, sans sel ajouté | Riz blanc cuit |
| Riz blanc, cru | Riz blanc cru |
| Pomme de terre, bouillie/cuite à l'eau | Pomme de terre cuite à l'eau |
| Poulet, filet sans peau grillé/poêlé | Poulet, filet sans peau grillé |
| Poulet, cuisse, viande et peau rôtie/cuite au four | Poulet, cuisse, viande et peau cuite au four |
| Oeuf dur | Œuf dur |
| Oeuf cru | Œuf cru |
| Pain blanc (par ex. : baguette, boule…) | Pain blanc |
| Pain complet au seigle, préemballé | Pain complet au seigle |
| Lait demi-écrémé (aliment moyen) | Lait demi-écrémé |
| Lait entier (aliment moyen) | Lait entier |
| Yaourt à la grecque nature, au lait de brebis | Yaourt à la grecque nature au lait de brebis |
| Emmental de Savoie ou emmenthal de Savoie | Emmental de Savoie |
| Camembert, sans précision sur le type de lait (pasteurisé ou cru) | Camembert |
| Beurre de cacahuète ou pâte d'arachide | Beurre de cacahuète |
| Huile d'olive vierge extra | Huile d'olive vierge extra |
| Saumon, élevage, cru | Saumon cru |
| Saumon fumé, aux cinq baies | Saumon fumé aux cinq baies |
| Cabillaud, cru | Cabillaud cru |
| Jambon cuit, fumé | Jambon cuit fumé |
| Boeuf, steak ou bifteck grillé/poêlé | Bœuf, steak ou bifteck grillé |
| Lentille, bouillie/cuite à l'eau (aliment moyen) | Lentille cuite à l'eau |
| Pois chiche, bouilli/cuit à l'eau | Pois chiche cuit à l'eau |
| Haricot vert, cuit | Haricot vert cuit |
| Carotte, crue | Carotte crue |
| Carotte, bouillie/cuite à l'eau, croquante | Carotte cuite à l'eau, croquante |
| Tomate, chair et peau, cuite (aliment moyen) | Tomate cuite |
| Tomate cerise, crue | Tomate cerise crue |
| Courgette, chair et peau, cuite | Courgette cuite |
| Avocat, chair sans peau, sans noyau, cru | Avocat |
| Pomme, chair et peau, crue | Pomme crue |
| Orange, chair sans peau, sans pépins, crue | Orange |
| Chocolat noir 50 % de cacao environ, tablette | Chocolat noir 50 % de cacao environ |
| Amande, avec peau, sans sel ajouté | Amande |

« Cru » ou « cuit » reste écrit pour tous les aliments où la table le dit. Seules exceptions au nom : cinq fruits (banane, orange, kiwi, clémentine, avocat). « Cru » est alors écrit à côté du poids.

### À relire en priorité : là où la consigne laissait un choix

1. **Les pastilles** : Cœur = variabilité et cœur au repos. Énergie = Body Battery et effort de la veille. Corps = ressenti, douleur et prudence après une douleur.
2. **Rond du jour** : il prend la couleur du coach. Toujours vert, il aurait contredit une carte rouge.
3. **Deux courses le même jour** : un seul rond avec « 2 » ; le toucher propose les deux.
4. **Plus de deux gestes dans trois cas** : le 3e message de l'assistant et les suivants, les actions de « … » si le repas est replié, et déplacer une séance depuis le plan.
5. **Restent visibles, seulement s'il y en a** : doublons, clé du relais qui expire, brouillons, et « Demain, sortie longue : pense aux glucides ».
6. **Texte agrandi** : suivi jusqu'à 1,65 fois la taille normale. Au-delà, il ne grandit plus.
7. **Barre du bas** : son texte grandit un peu seulement, pour que les quatre noms tiennent.

### Ce qui a été contrôlé

- **708 contrôles automatiques, tous réussis** : 315 des étapes 13 et 14, 393 nouveaux. Pour les lancer : [`controles/`](controles/LISEZMOI.md).
- Les contrôles 13 et 14 ont été adaptés aux nouveaux gestes. Quelques vérifications ont changé de forme avec l'écran.
- Tous les cas de la liste « À vérifier » sont couverts, dont les couleurs du coach avec et sans alerte, et 375 et 414 px avec texte agrandi.

### Ce qui n'a pas été contrôlé

- **Un vrai iPhone** : le geste pour tirer l'écran, la fluidité et la taille de texte du système ont seulement été simulés.
- **VoiceOver à l'oreille** : j'ai vérifié que chaque bouton et chaque dessin a un nom.
- **Le vrai relais, le vrai Garmin et la version en ligne.**
- **Les contrôles des étapes 5 à 12**, absents du dépôt.
- Certains noms courts restent longs ou un peu raides, comme « Flocons d'avoine bouillis/cuits à l'eau ». La liste d'exceptions est en haut de [`noms.js`](noms.js).

## 22 décembre 2026 — Étape 14 : mes tendances et mon besoin en calories

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare.

### Ce qui a été fait

- **Mon profil et Mon poids**, dans les Réglages. Tout est facultatif.
- **Ma journée** : une ligne donne le besoin estimé. La toucher montre le calcul et les repères de glucides et de protéines. La veille d'une grosse séance, une phrase rappelle les glucides.
- **« Journée complète »**, en bas de la journée. Inutile si petit-déjeuner, déjeuner et dîner ont des calories.
- **Mes tendances**, sur 7 ou 30 jours : calories, 7 prochains jours, protéines, glucides, lipides et poids.
- **L'assistant peut proposer un profil.** La carte montre chaque valeur et ce qu'elle remplace.
- **`recent.json`** contient en plus `profil`, `pesees` (1 an), `joursComplets` et `besoins` (90 jours).
- **Données en version 9.** Les sauvegardes plus anciennes restent utilisables.

| Fichier | Rôle |
|---|---|
| [`besoin.js`](besoin.js) | Nouveau : le calcul du besoin, réglages en haut |
| [`tendances.js`](tendances.js) | Nouveau : jours complets, moyennes, tendance du poids |
| [`tendances-ecran.js`](tendances-ecran.js) | Nouveau : le besoin du jour et Mes tendances |
| [`graphiques-repas.js`](graphiques-repas.js) | Nouveau : les dessins |
| [`profil-ecran.js`](profil-ecran.js) | Nouveau : profil et pesées |
| [`controles/`](controles/LISEZMOI.md) | Nouveau : les contrôles automatiques |

### Les formules

- **Au repos** : 10 × poids + 6,25 × taille en cm − 5 × âge, puis + 5 (homme) ou − 161 (femme).
- **La journée sans sport** : ce résultat × 1,4, 1,55 ou 1,7.
- **Course** : 0,9 kcal par kg et par km. **Marche et randonnée** : 0,5.
- **Autres activités** : calories de Garmin, moins le repos de la même durée. Renforcement et gainage sans donnée : 3 kcal par kg et par heure.
- **Fourchette** : ± 10 %, arrondie à 50 kcal.

**Trois exemples, avec un profil inventé** : homme de 36 ans, 180 cm, 72 kg, debout ou mixte. Au repos : 720 + 1 125 − 180 + 5 = 1 670 kcal. Journée sans sport : 1 670 × 1,55 = 2 588,5 kcal.

| Jour | Sport | Total | Besoin affiché | Glucides |
|---|---|---|---|---|
| Repos | 0 | 2 589 | **2 350 à 2 850 kcal** | 215 à 360 g |
| Footing de 40 min, à 6:30 par km, soit 6,15 km | 0,9 × 72 × 6,15 = 399 | 2 987 | **2 700 à 3 300 kcal** | 215 à 360 g |
| Sortie longue de 16 km | 0,9 × 72 × 16 = 1 037 | 3 625 | **3 250 à 4 000 kcal** | 360 à 505 g |

Protéines, tous les jours : 100 à 130 g.

### Les sources

**Les pages étaient bloquées depuis ma session : j'ai vérifié les chiffres dans des extraits de recherche, sans lire les articles en entier.**

- **Repos** : Mifflin et St Jeor, 1990 ([article](https://healthhappinesslongevity.com/ANewPredictiveEquationForRestingEnergyExpenditureInHealthyIndividuals.pdf)). Formule confirmée.
- **Glucides** : position commune de l'Academy of Nutrition and Dietetics, des Dietitians of Canada et de l'ACSM, 2016 ([texte](http://drugfreesport.org.za/wp-content/uploads/2018/04/Position-stand-on-Nutrition-Athletic-Performance-ACSM-2016-1.pdf)). 3 à 5 g/kg pour une charge légère, 5 à 7 pour une charge modérée : confirmé. Le choix des jours et des veilles vient de la consigne, pas de ce texte.
- **Protéines** : ISSN, 2017 ([article](https://link.springer.com/article/10.1186/s12970-017-0177-8)). Il donne 1,4 à 2 g/kg. Notre 1,4 à 1,8 est dedans.
- **Pas confirmé précisément** : les 0,9 et 0,5 kcal par kg et par km. Les extraits donnent environ 1 pour la course, et de 0,5 à 1 pour la marche. Je n'ai pas cherché de source pour les 1,4, 1,55, 1,7 ni pour les 3 kcal du renforcement.

### Les limites

- Deux personnes au même profil peuvent avoir des besoins assez différents. La fourchette ne couvre pas tous les cas.
- L'activité hors sport est la même tous les jours. Les pas ne sont pas ajoutés.
- La pente, la chaleur et l'allure ne changent pas le calcul.

### À relire en priorité : là où la consigne laissait un choix

1. **Séance prévue sans distance** : la distance vient de l'allure médiane des courses des 6 dernières semaines, s'il y en a 3. Sinon, 6:30 par km.
2. **Version légère** : la durée est lue dans son texte (« 25 min »). Si le texte n'est pas clair (« 4 x 2 min »), les deux tiers de la séance.
3. **Choix du matin** : « repos », « version légère » et « séance prévue » passent avant l'avis du coach. Une séance faite compte toujours.
4. **Jour passé** : une séance ni faite ni passée ne compte pas.
5. **Séances facultatives** : comptées à l'avance, comme les autres.
6. **Marche** : ses calories comptent, mais elle ne fait pas un « jour de sport ». La randonnée, si.
7. **Renforcement du plan** : remplacé par l'activité Garmin du même type et du même jour.
8. **Activité sans calories ni distance** : affichée « Non comptée ».
9. **Protéines, glucides, lipides** : un jour noté seulement en calories ne compte pas dans leur moyenne. Il faut 3 jours avec des valeurs.
10. **« Journée complète »** sur un jour sans calories ne compte pas.
11. **Sortie longue en version légère** : le repère de glucides redevient celui d'une séance courte, sauf au-dessus de 12 km.
12. **Écart de poids** : pour une ancienne pesée ajoutée après coup, la comparaison se fait avec la pesée d'avant, ou à défaut celle d'après.

### Ce qui a été vérifié, avec un faux relais et des données inventées

310 contrôles réussis, dans un navigateur Chromium : 189 pour cette étape et les 121 de l'étape 13, refaits.

- **Calculs** : tous les cas de la consigne, dont anniversaire, séance faite sans double, avis du coach et changement d'heure.
- **Gestes** : profil, pesées, « Journée complète », minuit, proposition acceptée et refusée, 12 propositions mal formées.
- **Données** : sauvegarde relue, versions 1 et 8 reprises, valeurs absurdes refusées.
- **Affichage** en 414 x 896, relu sur des captures.

**Pas vérifié** : un vrai iPhone, le vrai relais, la version en ligne, et les 1 010 contrôles des étapes 5 à 12, absents du dépôt.

## 22 décembre 2026 — Étape 13 : l'assistant prépare les repas

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare.

### Ce qui a été fait

- **La carte du repas**, en haut d'Aujourd'hui et de Manger : titre, message, jour, aliments avec poids et calories, total, **Ajouter à mon dîner** et **Refuser**.
- **Avant d'accepter** : toucher un aliment pour changer son poids ou le retirer. Un aliment retiré peut être remis.
- **Déjà noté** : l'aliment est signalé sur la carte. « Ajouter » demande alors : seulement le reste, ou tout quand même.
- **« Annuler »** pendant 7 secondes : le repas et « Mes aliments » reviennent comme avant, et la carte réapparaît.
- **Une proposition mal formée ou d'un genre inconnu est ignorée seule.** Les autres restent affichées.
- **La boîte est lue** à chaque ouverture et à chaque retour, au plus une fois par minute. **« Chercher un message »** lit tout de suite. L'envoi garde ses 10 minutes.
- **« ½ »** donne ½ quand le nombre est à 1 et n'a pas été touché.
- **Données** : toujours en version 8. Les sauvegardes ne changent pas.

| Fichier | Rôle |
|---|---|
| [`repas-propose.js`](repas-propose.js) | Nouveau : la carte, les changements et l'ajout |
| [`boite.js`](boite.js) | Vérifie le repas reçu |
| [`assistant.js`](assistant.js) | Lecture plus fréquente, réponses, « Chercher un message » |

### Pour l'assistant : écrire un repas

- Exemple complet : [`propositions-exemple.json`](exemples/propositions-exemple.json). Réponses et `mesAliments` : [`recent-exemple.json`](exemples/recent-exemple.json).
- `propositions[].reponse` pour un repas : `ajoutee`, `modifiee` (avec `modifications`, en clair), `refusee`, `plus-valable` ou `en-attente`.
- `mesAliments[]` a la même forme que dans une proposition : `nom` et `pour100`. Renvoyé tel quel, l'aliment est reconnu.
- `unite` et `nombre` vont ensemble. Si l'unité existe dans `portions.json`, celle de Foulée est utilisée.
- `grammes` et `calories` sont des nombres, pas des textes. Pour 100 g : 900 kcal au plus, 100 g par valeur, 105 g en tout.
- `repas` et `changements` ne vont pas dans la même proposition.

### À relire en priorité : là où la consigne laissait un choix

1. **Code absent de la table** : la ligne est signalée et n'est pas ajoutée, mais le reste du repas peut l'être. La réponse est alors `modifiee`. Si aucun code n'est connu, la carte est « plus valable ».
2. **Une seule valeur absurde** fait ignorer tout le repas : un total faux serait pire.
3. **Date future ou de plus de 30 jours** : carte « Plus valable », avec la raison, pour que l'assistant le sache.
4. **Poids changé sur la carte** : l'aliment passe en grammes et perd son nombre d'unités. Sur l'écran du poids, rien ne change.
5. **Aliment envoyé en grammes, sans unité** : il ne change pas le choix habituel de Vincent entre grammes et unités.
6. **Aliment d'emballage sans `garder`** : il est dans le repas et dans les récents, mais pas dans « Mes aliments ».
7. **Même nom, autres valeurs** : c'est un nouvel aliment dans « Mes aliments ». Les majuscules ne comptent pas.
8. **Genre inconnu** : une proposition sans `repas` ni `changements`, mais avec un `genre`, un `type` ou un autre bloc de données.
9. **Les cartes de repas passent avant** les autres messages dans Aujourd'hui.
10. **La barre « Annuler »** est maintenant visible sur tous les écrans, pas seulement dans Manger.

### Ce qui a été vérifié, avec un faux relais et des repas inventés

121 contrôles réussis, dans un navigateur Chromium.

- **Format** : chaque sorte d'aliment, 29 propositions mal formées, chacune à côté d'une bonne, code inconnu, dates limites, HTML affiché comme du texte.
- **Gestes** : ajout, modification, retrait, refus, annulation, doublons, double appui, minuit, sans internet, téléphone plein, table illisible.
- **Échanges** : une lecture par minute, bouton, envoi à 10 minutes, envoi demandé pendant une lecture, arrêt. Ni mot de passe ni adresse du relais dans les envois.
- **Plan et repas dans le même fichier** : messages, changement de plan et nouveau plan marchent comme avant.
- **Sauvegarde** relue, ouverture sans connexion et affichage en 414 x 896.

**Pas refait : les 1 010 contrôles des étapes 5 à 12.** Ils ne sont pas dans le dépôt et je n'y avais pas accès.

**Pas encore vérifié : l'iPhone, le vrai relais et le vrai GitHub.**

## 22 décembre 2026 — Étape 12 : compter en unités

**Lien de l'appli :** https://vincalee.github.io/foulee/

Le relais n'a pas changé : rien à refaire chez Cloudflare.

### Ce qui a été fait

- **Écran du poids** : « Unités » ou « Grammes », tailles, boutons moins et plus, bouton « ½ », et « 2 œufs ≈ 100 g ». Le poids reste modifiable. Une mandarine prend deux gestes.
- **[`portions.json`](portions.json)** : 163 unités pour 324 aliments de la table, regroupés en 90 familles. Chaque unité a sa source.
- **« Mon poids pour une unité »** et **« Créer une unité »**, pour tous les aliments, y compris ceux de Vincent. Ces réglages vont dans la sauvegarde.
- **Dans le repas** : « 2 œufs · 100 g ». Les calories se calculent toujours avec les grammes.
- **La fois suivante** : le dernier mode et la dernière taille reviennent, avec 1.
- **Pâtes, riz, semoule, boulgour, quinoa, lentilles** : l'écran dit si la ligne vaut pour un aliment pesé avant ou après cuisson.
- **« Poids moyen »** est écrit sous chaque unité, avec « environ » s'il n'y a pas de source officielle.
- **Données en version 8** : `aliments[].unite` (`id`, `nom`, `pluriel`, `nombre`) et `unitesPerso`.
- **`recent.json`** : `nombre` et `unite` en plus des grammes, pour les aliments comptés en unités. L'[exemple](exemples/recent-exemple.json) est à jour.

### Les sources

Je n'ai pas trouvé de table de portions publiée par l'Anses. J'ai pris la table officielle américaine : **USDA, FoodData Central, SR Legacy**, avril 2018, domaine public, https://fdc.nal.usda.gov. Elle donne le poids de la partie mangée. Limite : les fruits américains sont parfois plus gros que les nôtres.

| Source | Unités |
|---|---|
| Lues sur une fiche de l'USDA | 85 |
| Calculées à partir d'une fiche de l'USDA | 19 |
| « environ », sans source officielle | **59** |

**L'œuf : les poids de la consigne sont gardés.** L'USDA donne 50 g pour l'œuf entier, 33 g pour le blanc et 17 g pour le jaune. C'est son œuf « large », qui correspond à notre calibre moyen (53 à 63 g avec la coquille, selon la [DGCCRF](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/etiquetage-des-oeufs)). Un gros œuf pèse de 63 à 73 g avec la coquille, soit environ 60 g sans : 40 g de blanc et 20 g de jaune.

### La liste des portions

Un poids suivi d'un lien vient de la fiche USDA de ce numéro. **(c)** : calculé à partir de cette fiche. **≈** : environ, sans source officielle.

| Aliment | Partie | Unités et poids |
|---|---|---|
| Œuf | sans coquille | œuf : 50 g [171287](https://fdc.nal.usda.gov/food-details/171287/measures)<br>gros œuf : 60 g (c) [171287](https://fdc.nal.usda.gov/food-details/171287/measures) |
| Œuf au plat | sans coquille | œuf : 46 g [173423](https://fdc.nal.usda.gov/food-details/173423/measures)<br>gros œuf : 55 g (c) [173423](https://fdc.nal.usda.gov/food-details/173423/measures) |
| Blanc d'œuf |  | blanc d'œuf : 33 g [172183](https://fdc.nal.usda.gov/food-details/172183/measures)<br>blanc de gros œuf : 40 g (c) [172183](https://fdc.nal.usda.gov/food-details/172183/measures) |
| Jaune d'œuf |  | jaune d'œuf : 17 g [172184](https://fdc.nal.usda.gov/food-details/172184/measures)<br>jaune de gros œuf : 20 g (c) [172184](https://fdc.nal.usda.gov/food-details/172184/measures) |
| Œuf de caille | sans coquille | œuf de caille : 9 g [172191](https://fdc.nal.usda.gov/food-details/172191/measures) |
| Mandarine et clémentine | sans peau | clémentine : 74 g [168195](https://fdc.nal.usda.gov/food-details/168195/measures)<br>petite mandarine : 76 g [169105](https://fdc.nal.usda.gov/food-details/169105/measures)<br>mandarine : 88 g [169105](https://fdc.nal.usda.gov/food-details/169105/measures)<br>grosse mandarine : 120 g [169105](https://fdc.nal.usda.gov/food-details/169105/measures) |
| Banane | sans peau | petite banane : 101 g [173944](https://fdc.nal.usda.gov/food-details/173944/measures)<br>banane : 118 g [173944](https://fdc.nal.usda.gov/food-details/173944/measures)<br>grosse banane : 136 g [173944](https://fdc.nal.usda.gov/food-details/173944/measures) |
| Pomme | sans trognon | petite pomme : 149 g [171688](https://fdc.nal.usda.gov/food-details/171688/measures)<br>pomme : 182 g [171688](https://fdc.nal.usda.gov/food-details/171688/measures)<br>grosse pomme : 223 g [171688](https://fdc.nal.usda.gov/food-details/171688/measures) |
| Poire | sans trognon | petite poire : 148 g [169118](https://fdc.nal.usda.gov/food-details/169118/measures)<br>poire : 178 g [169118](https://fdc.nal.usda.gov/food-details/169118/measures)<br>grosse poire : 230 g [169118](https://fdc.nal.usda.gov/food-details/169118/measures) |
| Orange | sans peau | petite orange : 96 g [169097](https://fdc.nal.usda.gov/food-details/169097/measures)<br>orange : 131 g [169097](https://fdc.nal.usda.gov/food-details/169097/measures)<br>grosse orange : 184 g [169097](https://fdc.nal.usda.gov/food-details/169097/measures) |
| Kiwi | sans peau | petit kiwi : ≈ 55 g<br>kiwi : 69 g [168153](https://fdc.nal.usda.gov/food-details/168153/measures)<br>gros kiwi : ≈ 90 g |
| Pêche | sans noyau | petite pêche : 130 g [169928](https://fdc.nal.usda.gov/food-details/169928/measures)<br>pêche : 150 g [169928](https://fdc.nal.usda.gov/food-details/169928/measures)<br>grosse pêche : 175 g [169928](https://fdc.nal.usda.gov/food-details/169928/measures) |
| Nectarine | sans noyau | petite nectarine : 129 g [169914](https://fdc.nal.usda.gov/food-details/169914/measures)<br>nectarine : 142 g [169914](https://fdc.nal.usda.gov/food-details/169914/measures)<br>grosse nectarine : 156 g [169914](https://fdc.nal.usda.gov/food-details/169914/measures) |
| Abricot | sans noyau | petit abricot : ≈ 25 g<br>abricot : 35 g [171697](https://fdc.nal.usda.gov/food-details/171697/measures)<br>gros abricot : ≈ 50 g |
| Prune | sans noyau | petite prune : ≈ 25 g<br>prune : ≈ 45 g<br>grosse prune : 66 g [169949](https://fdc.nal.usda.gov/food-details/169949/measures) |
| Prune reine-claude | sans noyau | reine-claude : ≈ 30 g |
| Mirabelle | sans noyau | mirabelle : ≈ 8 g |
| Fraise | sans la queue | petite fraise : 7 g [167762](https://fdc.nal.usda.gov/food-details/167762/measures)<br>fraise : 12 g [167762](https://fdc.nal.usda.gov/food-details/167762/measures)<br>grosse fraise : 18 g [167762](https://fdc.nal.usda.gov/food-details/167762/measures) |
| Framboise |  | framboise : 1,9 g [167755](https://fdc.nal.usda.gov/food-details/167755/measures) |
| Cerise | sans noyau | cerise : 8,2 g [171719](https://fdc.nal.usda.gov/food-details/171719/measures) |
| Raisin |  | grain de raisin : 4,9 g [174683](https://fdc.nal.usda.gov/food-details/174683/measures) |
| Figue |  | petite figue : 40 g [173021](https://fdc.nal.usda.gov/food-details/173021/measures)<br>figue : 50 g [173021](https://fdc.nal.usda.gov/food-details/173021/measures)<br>grosse figue : 64 g [173021](https://fdc.nal.usda.gov/food-details/173021/measures) |
| Litchi | sans peau ni noyau | litchi : ≈ 10 g |
| Mangue | sans peau ni noyau | petite mangue : ≈ 200 g<br>mangue : ≈ 270 g<br>grosse mangue : 336 g [169910](https://fdc.nal.usda.gov/food-details/169910/measures) |
| Pomelo | sans peau | petit pomelo : 200 g [173033](https://fdc.nal.usda.gov/food-details/173033/measures)<br>pomelo : 256 g [173033](https://fdc.nal.usda.gov/food-details/173033/measures)<br>gros pomelo : 332 g [173033](https://fdc.nal.usda.gov/food-details/173033/measures) |
| Melon | sans peau ni pépins | tranche de melon : 69 g [169092](https://fdc.nal.usda.gov/food-details/169092/measures)<br>petit melon : 441 g [169092](https://fdc.nal.usda.gov/food-details/169092/measures)<br>melon : 552 g [169092](https://fdc.nal.usda.gov/food-details/169092/measures) |
| Ananas | sans peau | tranche d'ananas : 84 g [169124](https://fdc.nal.usda.gov/food-details/169124/measures) |
| Citron | sans peau | petit citron : ≈ 45 g<br>citron : 58 g [167746](https://fdc.nal.usda.gov/food-details/167746/measures)<br>gros citron : 84 g [167746](https://fdc.nal.usda.gov/food-details/167746/measures) |
| Jus de citron |  | petit citron pressé : ≈ 35 g<br>citron pressé : 48 g [167747](https://fdc.nal.usda.gov/food-details/167747/measures)<br>gros citron pressé : ≈ 65 g<br>cuillère à soupe : 15 g (c) [167747](https://fdc.nal.usda.gov/food-details/167747/measures) |
| Citron vert | sans peau | citron vert : 67 g [168155](https://fdc.nal.usda.gov/food-details/168155/measures) |
| Jus de citron vert |  | citron vert pressé : 44 g [168156](https://fdc.nal.usda.gov/food-details/168156/measures)<br>cuillère à soupe : 15 g (c) [168156](https://fdc.nal.usda.gov/food-details/168156/measures) |
| Avocat | sans peau ni noyau | petit avocat : ≈ 100 g<br>avocat : 136 g [171706](https://fdc.nal.usda.gov/food-details/171706/measures)<br>gros avocat : 201 g [171705](https://fdc.nal.usda.gov/food-details/171705/measures) |
| Abricot sec | sans noyau | abricot sec : 7 g (c) [173941](https://fdc.nal.usda.gov/food-details/173941/measures) |
| Pruneau | sans noyau | pruneau : 9,5 g [168162](https://fdc.nal.usda.gov/food-details/168162/measures) |
| Figue sèche |  | figue sèche : 8,4 g [174665](https://fdc.nal.usda.gov/food-details/174665/measures) |
| Datte | sans noyau | datte : 7,1 g [171726](https://fdc.nal.usda.gov/food-details/171726/measures)<br>datte medjool : 24 g [168191](https://fdc.nal.usda.gov/food-details/168191/measures) |
| Amande | sans coque | amande : 1,2 g (c) [170567](https://fdc.nal.usda.gov/food-details/170567/measures) |
| Noisette | sans coque | noisette : 1,35 g (c) [170581](https://fdc.nal.usda.gov/food-details/170581/measures) |
| Noix | sans coque | noix : 4 g (c) [170187](https://fdc.nal.usda.gov/food-details/170187/measures)<br>cerneau : 2 g (c) [170187](https://fdc.nal.usda.gov/food-details/170187/measures) |
| Tomate |  | petite tomate : 91 g [170457](https://fdc.nal.usda.gov/food-details/170457/measures)<br>tomate : 123 g [170457](https://fdc.nal.usda.gov/food-details/170457/measures)<br>grosse tomate : 182 g [170457](https://fdc.nal.usda.gov/food-details/170457/measures) |
| Tomate cœur de bœuf |  | tomate : ≈ 250 g |
| Tomate allongée |  | tomate : 62 g [170457](https://fdc.nal.usda.gov/food-details/170457/measures) |
| Tomate cerise |  | tomate cerise : 17 g [170457](https://fdc.nal.usda.gov/food-details/170457/measures) |
| Carotte |  | petite carotte : 50 g [170393](https://fdc.nal.usda.gov/food-details/170393/measures)<br>carotte : 61 g [170393](https://fdc.nal.usda.gov/food-details/170393/measures)<br>grosse carotte : 72 g [170393](https://fdc.nal.usda.gov/food-details/170393/measures) |
| Concombre |  | concombre : 301 g [168409](https://fdc.nal.usda.gov/food-details/168409/measures) |
| Courgette |  | courgette : ≈ 200 g |
| Endive |  | endive : ≈ 130 g |
| Poivron | sans pépins | petit poivron : 74 g [170108](https://fdc.nal.usda.gov/food-details/170108/measures)<br>poivron : 119 g [170108](https://fdc.nal.usda.gov/food-details/170108/measures)<br>gros poivron : 164 g [170108](https://fdc.nal.usda.gov/food-details/170108/measures) |
| Oignon | sans peau | petit oignon : 70 g [170000](https://fdc.nal.usda.gov/food-details/170000/measures)<br>oignon : 110 g [170000](https://fdc.nal.usda.gov/food-details/170000/measures)<br>gros oignon : 150 g [170000](https://fdc.nal.usda.gov/food-details/170000/measures) |
| Échalote | sans peau | échalote : ≈ 25 g |
| Ail | sans peau | gousse d'ail : 3 g [169230](https://fdc.nal.usda.gov/food-details/169230/measures) |
| Radis rose |  | radis : 4,5 g [169276](https://fdc.nal.usda.gov/food-details/169276/measures) |
| Pomme de terre | sans peau | petite pomme de terre : ≈ 80 g<br>pomme de terre : 136 g [170438](https://fdc.nal.usda.gov/food-details/170438/measures)<br>grosse pomme de terre : ≈ 200 g |
| Pain |  | tranche de pain : ≈ 30 g<br>tranche de baguette : ≈ 10 g<br>baguette : ≈ 250 g |
| Pain en tranches |  | tranche de pain : ≈ 30 g |
| Pain de mie |  | tranche de pain de mie : ≈ 28 g<br>grande tranche de pain de mie : ≈ 40 g |
| Pain à burger |  | pain : ≈ 55 g |
| Biscotte |  | biscotte : ≈ 9 g |
| Galette de riz |  | galette de riz : ≈ 8 g |
| Croissant |  | croissant : ≈ 60 g |
| Pain au chocolat |  | pain au chocolat : ≈ 70 g |
| Pain au lait |  | pain au lait : ≈ 35 g |
| Brioche |  | tranche de brioche : ≈ 35 g |
| Crêpe |  | crêpe : ≈ 50 g |
| Madeleine |  | madeleine : ≈ 25 g |
| Petit beurre |  | petit beurre : ≈ 8 g |
| Yaourt |  | pot : ≈ 125 g |
| Yaourt à la grecque |  | pot : ≈ 150 g |
| Fromage blanc et compote |  | petit pot : ≈ 100 g<br>cuillère à soupe bien pleine : ≈ 30 g |
| Dessert lacté |  | pot : ≈ 100 g |
| Camembert |  | part (un huitième) : ≈ 31 g |
| Fromage fondu |  | carré : ≈ 18 g |
| Jambon cuit |  | tranche de jambon : ≈ 40 g<br>tranche fine de jambon : ≈ 25 g |
| Blanc de volaille |  | tranche : ≈ 35 g |
| Jambon cru |  | tranche de jambon cru : ≈ 17 g |
| Saucisse de Strasbourg |  | saucisse : ≈ 35 g |
| Merguez |  | merguez : ≈ 50 g |
| Chocolat en tablette |  | carré de chocolat : ≈ 4 g<br>grand carré de chocolat : ≈ 10 g |
| Chocolat noir de dégustation |  | carré de chocolat : ≈ 4 g<br>grand carré de chocolat : ≈ 10 g |
| Huile |  | cuillère à café : 4,5 g [171413](https://fdc.nal.usda.gov/food-details/171413/measures)<br>cuillère à soupe : 13,5 g [171413](https://fdc.nal.usda.gov/food-details/171413/measures) |
| Beurre |  | cuillère à café : 4,7 g (c) [173410](https://fdc.nal.usda.gov/food-details/173410/measures)<br>cuillère à soupe : 14,2 g [173410](https://fdc.nal.usda.gov/food-details/173410/measures) |
| Confiture |  | cuillère à café : 6,7 g (c) [169641](https://fdc.nal.usda.gov/food-details/169641/measures)<br>cuillère à soupe : 20 g [169641](https://fdc.nal.usda.gov/food-details/169641/measures) |
| Miel |  | cuillère à café : 7 g (c) [169640](https://fdc.nal.usda.gov/food-details/169640/measures)<br>cuillère à soupe : 21 g [169640](https://fdc.nal.usda.gov/food-details/169640/measures) |
| Sucre |  | morceau de sucre : ≈ 6 g<br>cuillère à café : 4,2 g [169655](https://fdc.nal.usda.gov/food-details/169655/measures)<br>cuillère à soupe : 12,6 g (c) [169655](https://fdc.nal.usda.gov/food-details/169655/measures) |
| Pâte à tartiner |  | cuillère à café : ≈ 7 g<br>cuillère à soupe : ≈ 20 g |
| Beurre de cacahuète |  | cuillère à café : 5,3 g (c) [172470](https://fdc.nal.usda.gov/food-details/172470/measures)<br>cuillère à soupe : 16 g (c) [172470](https://fdc.nal.usda.gov/food-details/172470/measures) |
| Moutarde |  | cuillère à café : 5 g [172234](https://fdc.nal.usda.gov/food-details/172234/measures) |
| Mayonnaise |  | cuillère à café : 4,6 g (c) [171009](https://fdc.nal.usda.gov/food-details/171009/measures)<br>cuillère à soupe : 13,8 g [171009](https://fdc.nal.usda.gov/food-details/171009/measures) |
| Crème épaisse |  | cuillère à café : 4 g (c) [171257](https://fdc.nal.usda.gov/food-details/171257/measures)<br>cuillère à soupe : 12 g [171257](https://fdc.nal.usda.gov/food-details/171257/measures) |
| Vinaigre |  | cuillère à café : ≈ 5 g<br>cuillère à soupe : ≈ 15 g |

Les calculs **(c)** : gros œufs, au plat compris, voir ci-dessus (moyen x 1,2) ; cuillère à café = un tiers de cuillère à soupe pour le beurre, la confiture, le miel, le beurre de cacahuète, la mayonnaise et la crème ; cuillère à soupe de sucre = 3 cuillères à café ; cuillère à soupe de jus de citron = une demi-once liquide ; cuillère à soupe de beurre de cacahuète = la moitié de 2 cuillères ; amande, noisette et noix = une poignée de 28 g divisée par le nombre de fruits ; cerneau = une demi-noix ; abricot sec = 2 moitiés.

### À relire en priorité : là où la consigne laissait un choix

1. **Les poids « environ »** : surtout le pain, les biscottes, les pots, le jambon, le fromage et le chocolat. Le poids écrit sur l'emballage est meilleur : Vincent peut le mettre avec « Mon poids pour une unité ».
2. **Un poids corrigé vaut pour toute la famille.** Corriger l'œuf moyen change l'œuf dur, poché, à la coque et cru. Une unité créée ne vaut que pour son aliment.
3. **Les repas déjà notés ne changent jamais** quand un poids d'unité change.
4. **Un ancien aliment noté en grammes** passe en « Unités » la première fois. Si Vincent choisit « Grammes », ce choix est retenu.
5. **Mandarine et clémentine** sont un seul aliment dans la table de l'Anses. Les deux sont proposées, mandarine moyenne par défaut.
6. **Taille moyenne sans source** pour la prune et la mangue : le poids de l'USDA est rangé dans « grosse ».
7. **Pas de petite ni de grosse** quand la taille compte peu : cerise, framboise, raisin, litchi, mirabelle, reine-claude, citron vert.
8. **Changer le poids à la main** garde le nombre : « 2 œufs = 110 g ».
9. **Au pluriel à partir de 2** : « 1 ½ œuf », « 2 œufs ».
10. **De 0 à 500 unités.** Les autres fractions s'écrivent au clavier, par exemple 0,25.

### Ce qui a été vérifié sur le PC, avec des repas inventés

1 010 contrôles réussis : 72 nouveaux, et les 938 des étapes 5 à 11.

- **Demandés** : 2 œufs durs (100 g, 134 kcal), 3 blancs d'œuf (99 g), une demi-banane (59 g), une cuillère à soupe d'huile (13,5 g), le jus d'un demi-citron (24 g), un œuf corrigé à 55 g.
- **Fichier des portions** : chaque code existe dans la table, aucun n'est en double, et les noms ont été relus famille par famille.
- **Données d'avant** : repas en version 7, favoris, copies et sauvegardes intacts.
- **Affichage** en 414 x 896, et utilisation sans connexion.

**Pas encore vérifié : l'iPhone.**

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
