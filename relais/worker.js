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
const JOURS_MAXIMUM = 31;
const PAR_PAGE = 50;
const PAGES_MAXIMUM = 6;
const DELAI_MS = 15000;

// Les seules demandes possibles. Pour ajouter plus tard le sommeil ou la variabilité
// cardiaque : une ligne ici, et une fonction qui choisit précisément ce qu'elle renvoie.
const ROUTES = {
  '/test': testerConnexion,
  '/courses': listerCourses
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
  if (!Array.isArray(activites)) throw new Refus('garmin-en-panne');
  return activites;
}

// --- Les demandes possibles ---

async function testerConnexion(parametres, env) {
  await lireActivites({ activityType: 'running', start: 0, limit: 1 }, env);
  return { ok: true };
}

async function listerCourses(parametres, env) {
  const { debut, fin } = lirePeriode(parametres);
  const courses = new Map();
  for (let page = 0; page < PAGES_MAXIMUM; page++) {
    const activites = await lireActivites({
      activityType: 'running', startDate: debut, endDate: fin, start: page * PAR_PAGE, limit: PAR_PAGE
    }, env);
    activites.map(garderUtile).filter(Boolean).forEach((course) => courses.set(course.id, course));
    if (activites.length < PAR_PAGE) return { courses: [...courses.values()] };
  }
  // Plutôt une erreur que des courses oubliées en silence.
  throw new Refus('garmin-en-panne', 'Il y a trop de courses sur cette période.');
}

function lirePeriode(parametres) {
  const [debut, fin] = ['debut', 'fin'].map((nom) => {
    const valeurs = parametres.getAll(nom);
    if (valeurs.length !== 1 || !dateValide(valeurs[0])) throw new Refus('dates');
    return valeurs[0];
  });
  const jours = (Date.parse(fin) - Date.parse(debut)) / 86400000 + 1;
  if (jours < 1 || jours > JOURS_MAXIMUM) throw new Refus('dates');
  return { debut, fin };
}

function dateValide(texte) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
  const d = new Date(texte + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
}

// Garde seulement les sept informations utiles. Le nom, le lieu et le tracé sont laissés de côté.
function garderUtile(activite) {
  const cle = String(activite?.activityType?.typeKey || '');
  if (!/(^|_)run(ning)?$/.test(cle)) return null;
  const moment = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(activite.startTimeLocal);
  if (!Number.isSafeInteger(activite.activityId) || !moment || !dateValide(moment[1])) return null;

  const entre = (valeur, min, max) => (Number.isFinite(valeur) && valeur >= min && valeur <= max ? valeur : null);
  const metres = entre(Math.round(activite.distance), 1, 1000000);
  return {
    id: String(activite.activityId),
    type: /treadmill|indoor|virtual/.test(cle) ? 'tapis' : /trail|ultra|obstacle/.test(cle) ? 'trail' : 'route',
    date: moment[1],
    heure: moment[2],
    distanceKm: metres === null ? null : metres / 1000,
    dureeSec: entre(Math.round(activite.duration), 1, 1000000),
    fcMoyenne: activite.averageHR ? entre(Math.round(activite.averageHR), 30, 250) : null
  };
}
