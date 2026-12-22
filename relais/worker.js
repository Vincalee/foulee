// Relais privé entre Foulée, Garmin et la boîte aux lettres de l'assistant, à coller dans l'éditeur de Cloudflare Workers.
// Mode d'emploi : relais/GUIDE.md
//
// Aucun secret ne doit être écrit ici : ce fichier est public.
// Les secrets s'ajoutent dans les réglages du relais, chez Cloudflare :
//   CLE_GARMIN    la clé créée sur Garmin Connect
//   MOT_DE_PASSE  au moins 20 caractères, le même que dans Foulée
//   CLE_GITHUB    facultatif : la clé GitHub limitée au dépôt privé de la boîte aux lettres
//
// Chez Garmin, le relais ne fait que lire. Chez GitHub, il ne peut écrire que deux fichiers,
// dans un seul dépôt, après avoir vérifié qu'il est privé.
// Il ne conserve aucune donnée et n'écrit rien dans les journaux.

const SITE_AUTORISE = 'https://vincalee.github.io';
const GARMIN = 'https://personal.connectapi.garmin.com';
const LONGUEUR_MINIMALE = 20;
const VERSION = 3; // à augmenter quand une demande est ajoutée
const JOURS_MAXIMUM = 31;
const JOURS_DE_FORME_MAXIMUM = 7; // une demande à Garmin par jour, et l'offre gratuite en permet 50
const DEMANDES_EN_MEME_TEMPS = 3;
const PAR_PAGE = 50;
const PAGES_MAXIMUM = 6;
const DELAI_MS = 15000;

// La boîte aux lettres. Le dépôt et les fichiers sont écrits ici : une demande ne peut pas en choisir d'autres.
const GITHUB = 'https://api.github.com';
const DEPOT = 'Vincalee/foulee-prive';
const DOSSIER = 'donnees';
const TAILLE_MAXIMUM = 900000; // en octets

// Les seules demandes possibles, chacune avec sa méthode. Pour en ajouter une : une ligne ici, et une fonction
// qui choisit précisément ce qu'elle renvoie.
const ROUTES = {
  '/test': ['GET', testerConnexion],
  '/courses': ['GET', listerCourses],
  '/activites': ['GET', listerActivites],
  '/jours': ['GET', listerJours],
  '/boite/recent': ['PUT', (parametres, env, demande) => ecrireBoite('recent.json', 'foulee-recent', env, demande)],
  '/boite/historique': ['PUT', (parametres, env, demande) => ecrireBoite('historique.json', 'foulee-historique', env, demande)],
  '/boite/plan': ['GET', (parametres, env) => lireBoite('plan.json', env)],
  '/boite/propositions': ['GET', (parametres, env) => lireBoite('propositions.json', env)]
};

const ERREURS = {
  'configuration': [500, 'Le relais n\'est pas bien réglé.'],
  'site-refuse': [403, 'Ce relais ne répond qu\'à l\'appli Foulée.'],
  'adresse-inconnue': [404, 'Cette demande n\'existe pas.'],
  'lecture-seule': [405, 'Le relais ne permet pas de faire ça.'],
  'mot-de-passe': [401, 'Mot de passe du relais incorrect.'],
  'dates': [400, 'Les dates demandées ne sont pas valides.'],
  'cle-garmin': [502, 'Garmin refuse la clé. Elle a peut-être expiré.'],
  'trop-de-demandes': [429, 'Trop de demandes à Garmin. Réessaie plus tard.'],
  'garmin-en-panne': [502, 'Garmin ne répond pas correctement.'],
  'boite-fermee': [503, 'La boîte aux lettres n\'est pas ouverte : il manque le secret CLE_GITHUB dans le relais.'],
  'boite-publique': [403, 'Le dépôt de la boîte aux lettres n\'est pas privé. Rien n\'a été envoyé.'],
  'boite-introuvable': [502, 'Le relais ne trouve pas le dépôt privé. Vérifie que la clé GitHub est bien pour lui.'],
  'boite-occupee': [409, 'Un autre envoi est en cours. Réessaie dans un instant.'],
  'cle-github': [502, 'GitHub refuse la clé. Elle a peut-être expiré, ou il lui manque un droit.'],
  'limite-github': [429, 'Trop de demandes à GitHub. Réessaie plus tard.'],
  'github-en-panne': [502, 'GitHub ne répond pas correctement.'],
  'trop-gros': [413, 'Ce fichier est trop gros pour la boîte aux lettres.'],
  'contenu': [400, 'Ce fichier n\'a pas la forme attendue.'],
  'interne': [500, 'Le relais a rencontré un problème.']
};

class Refus extends Error {
  constructor(code, precision) {
    super(code);
    this.code = code;
    this.precision = precision;
  }
}

export default {
  async fetch(demande, env) {
    const autorise = demande.headers.get('Origin') === SITE_AUTORISE;
    try {
      if (!autorise) throw new Refus('site-refuse');
      if (demande.method === 'OPTIONS') return new Response(null, { status: 204, headers: entetes(true) });

      verifierReglages(env);
      if (!await motDePasseCorrect(demande.headers.get('Authorization'), env.MOT_DE_PASSE)) throw new Refus('mot-de-passe');
      if (demande.method !== 'GET' && demande.method !== 'PUT') throw new Refus('lecture-seule');

      const adresse = new URL(demande.url);
      if (!Object.hasOwn(ROUTES, adresse.pathname)) throw new Refus('adresse-inconnue');
      const [methode, traiter] = ROUTES[adresse.pathname];
      if (demande.method !== methode) throw new Refus('lecture-seule');
      return repondre(200, await traiter(adresse.searchParams, env, demande), autorise);
    } catch (erreur) {
      // On ne renvoie que des phrases écrites ici, jamais le détail d'une erreur.
      const code = erreur instanceof Refus ? erreur.code : 'interne';
      const [statut, message] = ERREURS[code];
      return repondre(statut, { erreur: code, message: (erreur instanceof Refus && erreur.precision) || message }, autorise);
    }
  }
};

// --- Réponses ---

function entetes(autorise) {
  const liste = {
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff'
  };
  if (autorise) {
    liste['Access-Control-Allow-Origin'] = SITE_AUTORISE;
    liste['Access-Control-Allow-Methods'] = 'GET, PUT';
    liste['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
  }
  return liste;
}

function repondre(statut, contenu, autorise) {
  return new Response(JSON.stringify(contenu), {
    status: statut,
    headers: { ...entetes(autorise), 'Content-Type': 'application/json; charset=utf-8' }
  });
}

// --- Réglages et mot de passe ---

const nettoyer = (texte) => (typeof texte === 'string' ? texte.trim().normalize('NFC') : '');

function verifierReglages(env) {
  if (!nettoyer(env.CLE_GARMIN)) throw new Refus('configuration', 'Il manque le secret CLE_GARMIN dans le relais.');
  const motDePasse = nettoyer(env.MOT_DE_PASSE);
  if (!motDePasse) throw new Refus('configuration', 'Il manque le secret MOT_DE_PASSE dans le relais.');
  if (motDePasse.length < LONGUEUR_MINIMALE) {
    throw new Refus('configuration', 'Le secret MOT_DE_PASSE est trop court : il faut au moins ' + LONGUEUR_MINIMALE + ' caractères.');
  }
}

async function empreinte(texte) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte)));
}

// Compare deux empreintes de même longueur, toujours en entier : le temps de réponse
// ne révèle donc rien. Le mot de passe voyage encodé, pour accepter les accents.
async function motDePasseCorrect(entete, attendu) {
  const recu = await empreinte(entete || '');
  const voulu = await empreinte('Bearer ' + encodeURIComponent(nettoyer(attendu)));
  let difference = 0;
  for (let i = 0; i < voulu.length; i++) difference |= recu[i] ^ voulu[i];
  return difference === 0;
}

// --- Garmin ---

// Le jeton reste seulement dans la mémoire du relais, jusqu'à son expiration.
let jetonGarde = null;

async function appeler(chemin, options) {
  let reponse;
  try {
    reponse = await fetch(GARMIN + chemin, { ...options, redirect: 'manual', signal: AbortSignal.timeout(DELAI_MS) });
  } catch (erreur) {
    throw new Refus('garmin-en-panne');
  }
  if (reponse.status === 429) throw new Refus('trop-de-demandes');
  if (reponse.status !== 401 && reponse.status !== 403 && !reponse.ok) throw new Refus('garmin-en-panne');
  return reponse;
}

async function obtenirJeton(env) {
  if (jetonGarde && jetonGarde.expire > Date.now()) return jetonGarde.valeur;
  jetonGarde = null;

  const reponse = await appeler('/personalapitoken-service/personal-api/personal-api-key/token', {
    method: 'POST',
    headers: { Authorization: 'ApiKey ' + nettoyer(env.CLE_GARMIN) }
  });
  if (!reponse.ok) throw new Refus('cle-garmin');

  // La documentation ne montre pas la forme de cette réponse : on accepte les plus courantes.
  const texte = (await reponse.text()).trim();
  let contenu = texte;
  try {
    contenu = JSON.parse(texte);
  } catch (erreur) { /* le jeton est peut-être envoyé seul, sans JSON */ }
  const estObjet = typeof contenu === 'object' && contenu !== null;
  const valeur = estObjet ? contenu.access_token || contenu.accessToken || contenu.token : contenu;
  if (typeof valeur !== 'string' || !/^[\w.~+/=-]{10,}$/.test(valeur)) {
    throw new Refus('garmin-en-panne', 'Garmin a répondu, mais le relais n\'a pas reconnu le jeton.');
  }

  // Sans durée indiquée : une heure. Et on s'arrête toujours un peu avant la fin.
  const duree = Number(estObjet && (contenu.expires_in || contenu.expiresIn)) || 3600;
  jetonGarde = { valeur, expire: Date.now() + (Math.min(duree, 86400) - 60) * 1000 };
  return valeur;
}

async function lireGarmin(chemin, env) {
  for (let essai = 1; essai <= 2; essai++) {
    const reponse = await appeler(chemin, { headers: { Authorization: 'Bearer ' + await obtenirJeton(env) } });
    if (reponse.status === 204) return null; // Garmin n'a rien pour cette période
    if (reponse.ok) {
      try {
        return await reponse.json();
      } catch (erreur) {
        throw new Refus('garmin-en-panne');
      }
    }
    jetonGarde = null; // le jeton gardé n'est plus accepté : on en demande un neuf, une seule fois
  }
  throw new Refus('cle-garmin');
}

async function lireActivites(parametres, env) {
  const activites = await lireGarmin('/activitylist-service/activities/search/activities?' + new URLSearchParams(parametres), env);
  if (activites === null) return []; // aucune activité sur cette période
  if (!Array.isArray(activites)) throw new Refus('garmin-en-panne');
  return activites;
}

// --- GitHub : la boîte aux lettres ---

// Renvoie la réponse si elle est bonne, ou si son statut fait partie de « acceptes ».
async function appelerGitHub(chemin, env, options = {}, acceptes = []) {
  let reponse;
  try {
    reponse = await fetch(GITHUB + '/repos/' + DEPOT + chemin, {
      method: options.method || 'GET',
      body: options.body,
      headers: {
        Authorization: 'Bearer ' + nettoyer(env.CLE_GITHUB),
        Accept: options.accept || 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2026-03-10',
        'User-Agent': 'relais-foulee'
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(DELAI_MS)
    });
  } catch (erreur) {
    throw new Refus('github-en-panne');
  }
  if (reponse.ok || acceptes.includes(reponse.status)) return reponse;
  if (reponse.status === 401) throw new Refus('cle-github');
  if (reponse.status === 429) throw new Refus('limite-github');
  if (reponse.status === 403) {
    const limite = reponse.headers.get('x-ratelimit-remaining') === '0' || reponse.headers.has('retry-after')
      || /rate limit/i.test(await reponse.text().catch(() => ''));
    throw new Refus(limite ? 'limite-github' : 'cle-github');
  }
  throw new Refus('github-en-panne');
}

async function lireReponseGitHub(reponse) {
  try {
    return await reponse.json();
  } catch (erreur) {
    throw new Refus('github-en-panne');
  }
}

// À faire avant chaque lecture et chaque écriture. Au moindre doute, on refuse.
async function verifierDepotPrive(env) {
  if (!nettoyer(env.CLE_GITHUB)) throw new Refus('boite-fermee');
  const reponse = await appelerGitHub('', env, {}, [404]);
  if (reponse.status === 404) throw new Refus('boite-introuvable');
  const depot = await lireReponseGitHub(reponse);
  if (depot?.private !== true || depot.visibility !== 'private' || depot.full_name !== DEPOT) throw new Refus('boite-publique');
}

// Un fichier absent n'est pas une erreur : { contenu: null }.
async function lireBoite(fichier, env) {
  await verifierDepotPrive(env);
  const reponse = await appelerGitHub('/contents/' + fichier, env, { accept: 'application/vnd.github.raw+json' }, [404]);
  if (reponse.status === 404) return { contenu: null };
  let texte;
  try {
    texte = await reponse.text();
  } catch (erreur) {
    throw new Refus('github-en-panne');
  }
  if (texte.length > TAILLE_MAXIMUM) throw new Refus('trop-gros');
  try {
    return { contenu: JSON.parse(texte) };
  } catch (erreur) {
    throw new Refus('contenu');
  }
}

// GitHub veut le contenu en base64. Le téléphone l'envoie déjà ainsi : l'offre gratuite
// ne donne que 10 ms de calcul au relais, juste de quoi vérifier.
async function ecrireBoite(fichier, application, env, demande) {
  const maximum = Math.ceil(TAILLE_MAXIMUM / 3) * 4;
  if (Number(demande.headers.get('Content-Length')) > maximum) throw new Refus('trop-gros');
  const base64 = await demande.text();
  if (base64.length > maximum) throw new Refus('trop-gros');
  if (!nettoyer(env.CLE_GITHUB)) throw new Refus('boite-fermee');
  verifierContenu(base64, application);

  // Si un autre envoi est passé entre-temps, GitHub refuse : on relit la version et on réessaie une fois.
  for (let essai = 1; essai <= 2; essai++) {
    const version = await lireVersion(fichier, env);
    await verifierDepotPrive(env); // juste avant d'écrire
    const reponse = await appelerGitHub('/contents/' + DOSSIER + '/' + fichier, env, {
      method: 'PUT',
      // Le base64 vérifié n'a aucun caractère spécial : il peut être placé directement dans le JSON.
      body: '{"message":"Envoi de Foulée"' + (version ? ',"sha":"' + version + '"' : '') + ',"content":"' + base64 + '"}'
    }, [409, 422]);
    if (reponse.ok) return { ok: true };
  }
  throw new Refus('boite-occupee');
}

// Du base64 strict, contenant du JSON, avec l'étiquette de Foulée.
function verifierContenu(base64, application) {
  let contenu;
  try {
    if (base64.length % 4 || /[^A-Za-z\d+/=]/.test(base64)) throw new Refus('contenu');
    // Les accents restent codés sur deux caractères : sans importance pour vérifier la forme.
    contenu = JSON.parse(atob(base64));
  } catch (erreur) {
    throw new Refus('contenu');
  }
  if (contenu?.application !== application) throw new Refus('contenu');
}

// La version actuelle du fichier, ou null s'il n'existe pas encore.
// On lit la liste du dossier : c'est bien plus léger que de relire le fichier.
async function lireVersion(fichier, env) {
  const reponse = await appelerGitHub('/contents/' + DOSSIER, env, { accept: 'application/vnd.github.object+json' }, [404]);
  if (reponse.status === 404) return null;
  const dossier = await lireReponseGitHub(reponse);
  const liste = Array.isArray(dossier) ? dossier : dossier?.entries;
  if (!Array.isArray(liste)) throw new Refus('github-en-panne');
  const trouve = liste.find((e) => e?.name === fichier);
  if (!trouve) return null;
  if (!/^[\da-f]{40,64}$/.test(trouve.sha)) throw new Refus('github-en-panne');
  return trouve.sha;
}

// --- Les demandes possibles ---

async function testerConnexion(parametres, env) {
  await lireActivites({ activityType: 'running', start: 0, limit: 1 }, env);
  return { ok: true, version: VERSION };
}

async function listerCourses(parametres, env) {
  return { courses: await lireToutesLesPages(parametres, { activityType: 'running' }, garderCourse, env) };
}

// Toutes les activités, courses comprises.
async function listerActivites(parametres, env) {
  return { activites: await lireToutesLesPages(parametres, {}, garderActivite, env) };
}

async function lireToutesLesPages(parametres, filtre, garder, env) {
  const { debut, fin } = lirePeriode(parametres, JOURS_MAXIMUM);
  const gardees = new Map();
  for (let page = 0; page < PAGES_MAXIMUM; page++) {
    const activites = await lireActivites({
      ...filtre, startDate: debut, endDate: fin, start: page * PAR_PAGE, limit: PAR_PAGE
    }, env);
    activites.map(garder).filter(Boolean).forEach((activite) => gardees.set(activite.id, activite));
    if (activites.length < PAR_PAGE) return [...gardees.values()];
  }
  // Plutôt une erreur que des activités oubliées en silence.
  throw new Refus('garmin-en-panne', 'Il y a trop d\'activités sur cette période.');
}

// Pour chaque jour : les pas, le sommeil et la forme. Une donnée absente vaut null.
async function listerJours(parametres, env) {
  const { debut, fin } = lirePeriode(parametres, JOURS_DE_FORME_MAXIMUM);
  const dates = [];
  for (let t = Date.parse(debut); t <= Date.parse(fin); t += 86400000) dates.push(new Date(t).toISOString().slice(0, 10));

  await obtenirJeton(env); // une seule fois, avant les demandes simultanées
  const chemins = [
    '/sleep-service/sleep/dailySleepSummariesByDate?' + new URLSearchParams({ startDate: debut, endDate: fin }),
    '/hrv-service/hrv/daily/' + debut + '/' + fin,
    ...dates.map((date) => '/usersummary-service/usersummary/daily?' + new URLSearchParams({ calendarDate: date }))
  ];
  const [nuits, variabilites, ...resumes] = await lireSansToutPerdre(chemins, env);

  const duJour = (liste, date) => (Array.isArray(liste) && liste.find((e) => e?.calendarDate === date)) || {};
  return {
    jours: dates.map((date) => {
      const nuit = duJour(nuits, date);
      const variabilite = duJour(variabilites?.hrvSummaries, date);
      const resume = duJour(resumes, date);
      return {
        date,
        pas: entre(resume.totalSteps, 1, 200000),
        sommeilSec: entre(nuit.sleepTimeSeconds, 1, 86400),
        sommeilScore: lireScore(nuit),
        vfc: entre(variabilite.lastNightAvg, 1, 400),
        vfcBas: entre(variabilite.baseline?.balancedLow, 1, 400),
        vfcHaut: entre(variabilite.baseline?.balancedUpper, 1, 400),
        fcRepos: entre(resume.restingHeartRate, 20, 200),
        batterieReveil: entre(resume.bodyBatteryAtWakeTime, 1, 100)
      };
    })
  };
}

// La documentation ne montre pas la forme du score : on accepte les plus courantes.
// À simplifier après une vraie réponse.
function lireScore(nuit) {
  const scores = nuit.sleepScores;
  return [scores?.overall?.value, scores?.overall, scores?.overallScore, scores?.value, scores, nuit.sleepScore, nuit.overallSleepScore]
    .map((valeur) => entre(valeur, 1, 100)).find((valeur) => valeur !== null) ?? null;
}

// Si une partie manque chez Garmin, elle vaut null et le reste est renvoyé.
// Si tout échoue, ou s'il y a trop de demandes, c'est une vraie erreur.
async function lireSansToutPerdre(chemins, env) {
  const resultats = [];
  const echecs = [];
  for (let i = 0; i < chemins.length; i += DEMANDES_EN_MEME_TEMPS) {
    resultats.push(...await Promise.all(chemins.slice(i, i + DEMANDES_EN_MEME_TEMPS).map(async (chemin) => {
      try {
        return await lireGarmin(chemin, env);
      } catch (erreur) {
        if (!(erreur instanceof Refus) || erreur.code === 'trop-de-demandes') throw erreur;
        echecs.push(erreur);
        return null;
      }
    })));
  }
  if (echecs.length === chemins.length) throw echecs[0];
  return resultats;
}

function lirePeriode(parametres, maximum) {
  const [debut, fin] = ['debut', 'fin'].map((nom) => {
    const valeurs = parametres.getAll(nom);
    if (valeurs.length !== 1 || !dateValide(valeurs[0])) throw new Refus('dates');
    return valeurs[0];
  });
  const jours = (Date.parse(fin) - Date.parse(debut)) / 86400000 + 1;
  if (jours < 1 || jours > maximum) throw new Refus('dates');
  return { debut, fin };
}

function dateValide(texte) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(texte + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
}

const entre = (valeur, min, max) => (Number.isFinite(valeur) && valeur >= min && valeur <= max ? valeur : null);

const lireType = (activite) => String(activite?.activityType?.typeKey || '');
const estCourse = (cle) => /(^|_)run(ning)?$/.test(cle);

function garderCourse(activite) {
  const cle = lireType(activite);
  if (!estCourse(cle)) return null;
  return garderUtile(activite, /treadmill|indoor|virtual/.test(cle) ? 'tapis' : /trail|ultra|obstacle/.test(cle) ? 'trail' : 'route');
}

// Une course garde son type français. Pour le reste, Foulée traduit le type de Garmin.
function garderActivite(activite) {
  const cle = lireType(activite);
  const utile = estCourse(cle) ? garderCourse(activite) : garderUtile(activite, /^[a-z\d_]{1,60}$/.test(cle) ? cle : 'other');
  return utile && { ...utile, calories: entre(Math.round(activite.calories), 1, 50000) };
}

// Garde seulement les informations utiles. Le nom, le lieu et le tracé sont laissés de côté.
function garderUtile(activite, type) {
  const moment = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(activite?.startTimeLocal);
  if (!Number.isSafeInteger(activite?.activityId) || !moment || !dateValide(moment[1])) return null;

  const metres = entre(Math.round(activite.distance), 1, 1000000);
  return {
    id: String(activite.activityId),
    type,
    date: moment[1],
    heure: moment[2],
    distanceKm: metres === null ? null : metres / 1000,
    dureeSec: entre(Math.round(activite.duration), 1, 1000000),
    fcMoyenne: activite.averageHR ? entre(Math.round(activite.averageHR), 30, 250) : null
  };
}
