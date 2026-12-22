# Installer le relais Garmin

Le relais est un petit programme à toi, chez Cloudflare. Il demande à Garmin tes activités, tes pas, ton sommeil et ta forme, puis les donne à Foulée.

**Ton relais marche déjà et Foulée demande de le mettre à jour ?** Va directement à l'étape 8.

**Tu veux que ton assistant lise l'état de Foulée ?** Va à l'étape 9. C'est facultatif.

**Avant de commencer :** attends que ton assistant ait relu `relais/worker.js` et t'ait donné son accord.

Compte environ 30 minutes, sur ton PC. Garde ton iPhone à côté.

## Les règles à ne jamais oublier

- Ne donne à personne ta clé Garmin, ta clé GitHub ni le mot de passe du relais, même à un assistant.
- Ne les écris jamais sur GitHub, ni dans le code du relais.
- N'en fais pas de capture d'écran.

## Ce que je n'ai pas pu voir

Ce guide suit la documentation officielle du 22 décembre 2026. Je n'ai pas de compte Cloudflare ni Garmin, donc les étapes marquées 👁 n'ont pas été vues à l'écran. Les journaux (fin de l'étape 2) et les secrets (étape 4) ont été corrigés d'après de vrais écrans. Un bouton peut avoir un nom un peu différent. Les sites peuvent aussi s'afficher en anglais.

Si un écran ne ressemble pas à ce qui est écrit, arrête-toi et décris-le à ton assistant, sans montrer ni clé ni mot de passe.

## 1. Créer le compte Cloudflare 👁

1. Ouvre https://dash.cloudflare.com/sign-up
2. Saisis ton e-mail et un nouveau mot de passe, puis touche **Create Account**.
3. Ouvre l'e-mail de Cloudflare et confirme ton adresse.
4. Si on te propose d'ajouter un site ou un nom de domaine, passe cette étape.

L'offre gratuite suffit largement et Cloudflare annonce qu'elle ne demande pas de carte bancaire. **Si on te demande une carte, arrête-toi.**

### Ajouter la double authentification 👁

1. En haut à droite, ouvre le menu du profil, puis **My Profile**.
2. Choisis **Authentication**.
3. À côté de **Mobile App Authentication**, choisis **Add**.
4. Suis les étapes. L'appli Mots de passe de l'iPhone peut donner les codes.
5. Garde les codes de secours (**backup codes**) en lieu sûr.

## 2. Créer le relais 👁

1. Dans le menu de gauche, ouvre **Workers & Pages**.
2. Choisis **Create application**.
3. Prends le modèle le plus simple, souvent appelé **Hello World**. Ne connecte pas GitHub.
4. Donne-lui un nom, par exemple `relais-foulee`, puis choisis **Deploy**.
5. Choisis **Edit code**. Un éditeur s'ouvre, avec un exemple dedans.
6. Dans un autre onglet, ouvre https://github.com/Vincalee/foulee/blob/main/relais/worker.js et utilise le bouton de copie, en haut à droite du code (**Copy raw file**).
7. Reviens dans l'éditeur. Clique dans le code, fais **Ctrl + A**, puis **Ctrl + V** : tout l'exemple doit être remplacé.
8. Choisis **Deploy**.
9. Note l'adresse du relais. Elle finit par `.workers.dev`.

Si tu ouvres cette adresse dans ton navigateur, tu dois lire « Ce relais ne répond qu'à l'appli Foulée ». C'est normal, et c'est bon signe.

### Couper les journaux

Le relais n'écrit rien lui-même, mais Cloudflare note par défaut chaque visite, avec les dates demandées.

1. Dans **Workers & Pages**, ouvre ton relais, puis son onglet **Settings**.
2. Descends jusqu'à la partie **Observability**. Attention : ce n'est pas la page générale **Observability** du menu de gauche.
3. Coupe les deux interrupteurs, **Logs** et **Traces**.

## 3. Créer la clé Garmin 👁

1. Ouvre https://connect.garmin.com/app/settings/personalApiToken et connecte-toi.
2. Choisis **Create Key**.
3. Lis les conditions affichées avant de les accepter. L'usage doit rester personnel et non commercial.
4. Choisis la durée : 30 jours, 90 jours, 180 jours ou un an. Une durée courte est plus sûre, une longue demande moins d'entretien. 180 jours est un bon milieu.
5. Choisis **Create**. **La clé n'est affichée qu'une seule fois.** Laisse cette page ouverte jusqu'à la fin de l'étape 4.
6. Note la date de fin de la clé. La date n'est pas secrète.

## 4. Ajouter les deux secrets chez Cloudflare

Choisis d'abord le mot de passe du relais : **au moins 5 mots au hasard**, séparés par des espaces, en minuscules et sans accent. Il faut au moins 20 caractères. Ne prends pas une phrase connue, ni l'exemple d'un site. Garde-le dans l'appli Mots de passe de ton iPhone.

1. Dans **Workers & Pages**, ouvre ton relais, puis **Settings**.
2. Dans **Variables and secrets**, choisis **Add variable**.
3. Dans **Key**, écris `CLE_GARMIN`. Dans **Value**, colle la clé Garmin.
4. **Coche la case Secret.** C'est important : sinon, la valeur resterait lisible.
5. Choisis **+ Add** pour ajouter une deuxième ligne. **Key** : `MOT_DE_PASSE`. **Value** : ton mot de passe du relais. Coche aussi **Secret**.
6. Laisse **Production** coché.
7. Choisis **Add variable and deploy**.

Les deux noms doivent être écrits exactement ainsi, en majuscules.

## 5. Connecter Foulée, sur l'iPhone

1. Ouvre Foulée depuis l'icône « F », avec internet.
2. Touche la roue dentée, puis descends jusqu'à **Garmin**.
3. Colle l'adresse du relais. Tu peux te l'envoyer du PC : elle n'est pas secrète, mais évite de la publier.
4. Saisis le mot de passe du relais.
5. Dans « Fin de la clé Garmin », mets la date notée à l'étape 3.
6. Touche **Connecter**.

Tes courses des 30 derniers jours arrivent dans l'onglet Courir.

### Si ça ne marche pas

| Message | Que faire |
|---|---|
| « Le relais refuse ce mot de passe » | Retape le mot de passe. Attention aux espaces. |
| « Le relais n'est pas bien réglé » | Vérifie les noms des deux secrets, et que le mot de passe fait 20 caractères ou plus. |
| « Garmin refuse la clé » | La clé a expiré ou a été mal collée. Voir l'étape 6. |
| « Le relais ne répond pas comme prévu » | Vérifie l'adresse, et que le code a bien été remplacé en entier. |
| « Garmin ne répond pas correctement » | Attends un peu. Si ça dure dès la première connexion, dis-le à ton assistant : la réponse de Garmin est peut-être différente de celle prévue. |

## 6. Renouveler la clé 👁

Foulée te prévient 7 jours avant la date que tu as saisie.

1. Chez Garmin, supprime l'ancienne clé et crée la nouvelle, comme à l'étape 3.
2. Chez Cloudflare, dans **Settings** puis **Variables and secrets**, modifie `CLE_GARMIN` et colle la nouvelle valeur. Garde **Secret** coché, puis valide avec le bouton qui contient **deploy**.
3. Dans les Réglages de Foulée, change la date de fin.

## 7. Tout couper en cas de doute 👁

Par exemple si tu as montré la clé ou le mot de passe par erreur :

1. **Chez Garmin, supprime la clé.** Elle ne marche plus, et le relais non plus. C'est le plus important.
2. **Chez Cloudflare**, ouvre le relais, puis **Settings**, et supprime-le (**Delete**).
3. Dans Foulée, touche **Déconnecter**.

Tes sorties déjà importées restent dans Foulée.

## 8. Mettre à jour le relais

**Attends d'abord que ton assistant ait relu le nouveau `relais/worker.js`.** Compte 5 minutes, sur ton PC.

1. Fais une sauvegarde dans Foulée (Réglages, « Sauvegarder mes données »).
2. Ouvre https://github.com/Vincalee/foulee/blob/main/relais/worker.js et utilise le bouton de copie, en haut à droite du code (**Copy raw file**).
3. Chez Cloudflare, dans **Workers & Pages**, ouvre ton relais, puis choisis **Edit code**.
4. Clique dans le code, fais **Ctrl + A**, puis **Ctrl + V** : tout l'ancien code doit être remplacé.
5. Choisis **Deploy**.
6. Sur l'iPhone, ouvre Foulée, onglet Aujourd'hui, et touche **Actualiser**.

Tes secrets restent en place : ne touche ni aux clés, ni au mot de passe, ni à l'adresse. Dans les Réglages de Foulée, le message « Ton relais doit être mis à jour » disparaît.

Tu peux ensuite toucher « Compléter avec mes autres activités » pour importer tout le reste de ton historique.

**Si quelque chose ne va plus :** décris le message à ton assistant. Tes données dans Foulée ne sont pas touchées par le relais.

## 9. Ouvrir la boîte aux lettres 👁

C'est facultatif. Foulée dépose l'état de ton entraînement dans ton dépôt **privé** `foulee-prive`, chez GitHub. Ton assistant peut le lire et te proposer des changements.

**Attends d'abord que ton assistant ait relu le nouveau `relais/worker.js`.** Compte 15 minutes, sur ton PC.

### 9.1 Créer la clé GitHub

1. Ouvre https://github.com/settings/personal-access-tokens/new et connecte-toi si on te le demande.
2. Dans **Token name**, écris `relais-foulee`.
3. Dans **Expiration**, choisis la durée. Note la date de fin : Foulée ne te préviendra pas avant.
4. Dans **Repository access**, choisis **Only select repositories**, puis coche `foulee-prive`, et **lui seul**.
5. Dans les permissions du dépôt, trouve **Contents** et choisis **Read and write**. Ne change rien d'autre. GitHub peut ajouter seul **Metadata** en lecture : c'est normal.
6. Vérifie : un seul dépôt, `foulee-prive`, et **Contents** en écriture. Puis choisis **Generate token**.
7. **La clé n'est affichée qu'une seule fois.** Laisse cette page ouverte jusqu'à la fin de l'étape 9.2.

### 9.2 Ajouter la clé chez Cloudflare

1. Dans un autre onglet, ouvre https://dash.cloudflare.com, puis **Workers & Pages**, ton relais et **Settings**.
2. Dans **Variables and secrets**, choisis **Add variable**.
3. Dans **Key**, écris `CLE_GITHUB`. Dans **Value**, colle la clé GitHub.
4. **Coche la case Secret.** Laisse **Production** coché.
5. Valide avec le bouton qui contient **deploy**.

### 9.3 Mettre le nouveau code

Suis l'étape 8 : copier le code, tout remplacer dans **Edit code**, puis **Deploy**.

### 9.4 Activer dans Foulée, sur l'iPhone

1. Ouvre Foulée, avec internet. Touche la roue dentée et descends jusqu'à **Mon assistant**.
2. Lis ce qui sera envoyé, puis touche **Activer**.
3. « Dernier envoi le… » s'affiche : c'est fait. Dis à ton assistant qu'il peut lire la boîte.

| Message | Que faire |
|---|---|
| « Ton relais doit être mis à jour » | Le nouveau code n'est pas en place. Refais l'étape 9.3. |
| « Il manque la clé GitHub » | Vérifie le nom `CLE_GITHUB`, en majuscules, dans **Variables and secrets**. |
| « Le relais ne trouve pas ton dépôt privé » | La clé n'est pas pour `foulee-prive`. Refais l'étape 9.1. |
| « GitHub refuse la clé » | Elle a expiré, ou **Contents** n'est pas en **Read and write**. Crée une nouvelle clé et remplace la valeur de `CLE_GITHUB`. |
| « Le dépôt n'est pas privé » | Rien n'est envoyé tant que `foulee-prive` n'est pas redevenu privé. Préviens ton assistant. |

### 9.5 Tout couper

1. **Dans Foulée**, « Mon assistant », touche **Arrêter**. Plus rien ne part.
2. **Chez GitHub**, ouvre https://github.com/settings/personal-access-tokens, choisis `relais-foulee` et supprime la clé (**Delete**). Si tu as montré la clé par erreur, commence par là.
3. **Pour effacer aussi tout ce qui a été envoyé**, ouvre le dépôt `foulee-prive`, puis **Settings**, et tout en bas **Delete this repository**. C'est définitif. Vérifie bien le nom : ne supprime pas `foulee`, qui contient l'appli.

Supprimer seulement les fichiers ne suffit pas : GitHub garde les anciens envois. Tes données dans Foulée ne bougent pas.
