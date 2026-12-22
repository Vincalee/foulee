# Installer le relais Garmin

Le relais est un petit programme à toi, chez Cloudflare. Il demande tes courses à Garmin, puis les donne à Foulée.

**Avant de commencer :** attends que ton assistant ait relu `relais/worker.js` et t'ait donné son accord.

Compte environ 30 minutes, sur ton PC. Garde ton iPhone à côté.

## Les règles à ne jamais oublier

- Ne donne à personne ta clé Garmin ni le mot de passe du relais, même à un assistant.
- Ne les écris jamais sur GitHub, ni dans le code du relais.
- N'en fais pas de capture d'écran.

## Ce que je n'ai pas pu voir

Ce guide suit la documentation officielle du 22 décembre 2026. Je n'ai pas de compte Cloudflare ni Garmin, donc les étapes marquées 👁 n'ont pas été vues à l'écran. Un bouton peut avoir un nom un peu différent. Les sites peuvent aussi s'afficher en anglais.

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

### Couper les journaux 👁

Le relais n'écrit rien lui-même, mais Cloudflare note par défaut chaque visite, avec les dates demandées.

1. Dans le relais, ouvre **Settings**, puis cherche **Observability**.
2. Désactive les journaux (**Workers Logs**), puis enregistre.

## 3. Créer la clé Garmin 👁

1. Ouvre https://connect.garmin.com/app/settings/personalApiToken et connecte-toi.
2. Choisis **Create Key**.
3. Lis les conditions affichées avant de les accepter. L'usage doit rester personnel et non commercial.
4. Choisis la durée : 30 jours, 90 jours, 180 jours ou un an. Une durée courte est plus sûre, une longue demande moins d'entretien. 180 jours est un bon milieu.
5. Choisis **Create**. **La clé n'est affichée qu'une seule fois.** Laisse cette page ouverte jusqu'à la fin de l'étape 4.
6. Note la date de fin de la clé. La date n'est pas secrète.

## 4. Ajouter les deux secrets chez Cloudflare 👁

Choisis d'abord le mot de passe du relais : **au moins 5 mots au hasard**, séparés par des espaces, en minuscules et sans accent. Il faut au moins 20 caractères. Ne prends pas une phrase connue, ni l'exemple d'un site. Garde-le dans l'appli Mots de passe de ton iPhone.

1. Dans **Workers & Pages**, ouvre ton relais, puis **Settings**.
2. Dans **Variables and Secrets**, choisis **Add**.
3. Choisis le type **Secret**. C'est important : avec un autre type, la valeur resterait lisible.
4. Dans **Variable name**, écris `CLE_GARMIN`. Dans **Value**, colle la clé Garmin.
5. Choisis **Add variable** pour le second, toujours avec le type **Secret** : nom `MOT_DE_PASSE`, valeur ton mot de passe du relais.
6. Choisis **Deploy**.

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
2. Chez Cloudflare, dans **Settings** puis **Variables and Secrets**, choisis **Edit** et remplace la valeur de `CLE_GARMIN`. Garde le type **Secret**, puis choisis **Deploy**.
3. Dans les Réglages de Foulée, change la date de fin.

## 7. Tout couper en cas de doute 👁

Par exemple si tu as montré la clé ou le mot de passe par erreur :

1. **Chez Garmin, supprime la clé.** Elle ne marche plus, et le relais non plus. C'est le plus important.
2. **Chez Cloudflare**, ouvre le relais, puis **Settings**, et supprime-le (**Delete**).
3. Dans Foulée, touche **Déconnecter**.

Tes sorties déjà importées restent dans Foulée.
