// Relais privé entre Foulée et Garmin, à coller dans l'éditeur de Cloudflare Workers.
// Mode d'emploi : relais/GUIDE.md
//
// Aucun secret ne doit être écrit ici : ce fichier est public.
// Les deux secrets s'ajoutent dans les réglages du relais, chez Cloudflare :
//   CLE_GARMIN    la clé créée sur Garmin Connect
//   MOT_DE_PASSE  au moins 20 caractères, le même que dans Foulée
//
// Le relais ne fait que lire, ne conserve aucune donnée et n'écrit rien dans les journaux.

const SITE_AUTORISE = 'https://vincalee.github.io';
const GARMIN = 'https://personal.connectapi.garmin.com';
const LONGUEUR_MINIMALE = 20;
const VERSION = 2; // à augmenter quand une demande est ajoutée
const JOURS_MAXIMUM = 31;
const JOURS_DE_FORME_MAXIMUM = 7; // une demande à Garmin par jour, et l'offre gratuite en permet 50
const DEMANDES_EN_MEME_TEMPS = 3;
const PAR_PAGE = 50;
const PAGES_MAXIMUM = 6;
const DELAI_MS = 15000;

// Les seules demandes possibles. Pour en ajouter une : une ligne ici, et une fonction
// qui choisit précisément ce qu'elle renvoie.
const ROUTES = {
  '/test': testerConnexion,
  '/courses': listerCourses,
  '/activites': listerActivites,
  '/jours': listerJours
};

const ERREURS = {
  'configuration': [500, 'Le relais n\'est pas bien réglé.'],
  'site-refuse': [403, 'Ce relais ne répond qu\'à l\'appli Foulée.'],
  'adresse-inconnue': [404, 'Cette demande n\'existe pas.'],
  'lecture-seule': [405, 'Ce relais permet seulement de lire.'],
  'mot-de-passe': [401, 'Mot de passe du relais incorrect.'],
  'dates': [400, 'Les dates demandées ne sont pas valides.'],
  'cle-garmin': [502, 'Garmin refuse la clé. Elle a peut-être expiré.'],
  'trop-de-demandes': [429, 'Trop de demandes à Garmin. Réessaie plus tard.'],
  'garmin-en-panne': [502, 'Garmin ne répond pas correctement.'],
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
      if (demande.method !== 'GET') throw new Refus('lecture-seule');

      const adresse = new URL(demande.url);
      if (!Object.hasOwn(ROUTES, adresse.pathname)) throw new Refus('adresse-inconnue');
      return repondre(200, await ROUTES[adresse.pathname](adresse.searchParams, env), autorise);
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
    liste['Access-Control-Allow-Methods'] = 'GET';
    liste['Access-Control-Allow-Headers'] = 'Authorization';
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
