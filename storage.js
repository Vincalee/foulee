// Enregistrement des données sur le téléphone (localStorage).
// Tout le reste de l'appli passe par Stockage pour lire ou écrire.
// Les photos, trop lourdes, sont rangées à part : voir photos.js.
const Stockage = (() => {
  const CLE = 'foulee-donnees';
  const VERSION = 2; // à augmenter si la forme des données change, avec une étape dans mettreAJour

  const ENDROITS = ['pied', 'cheville', 'tibia', 'mollet', 'genou', 'cuisse', 'hanche', 'dos', 'autre'];
  const COTES = ['gauche', 'droite', 'deux'];
  const MOMENTS = ['petit-dejeuner', 'dejeuner', 'diner', 'collation'];

  // --- Vérification ---

  const estObjet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const estIdentifiant = (v) => typeof v === 'string' && v !== '';
  const videOu = (v, test) => v === null || v === undefined || test(v);
  const nombreEntre = (min, max) => (v) => Number.isFinite(v) && v >= min && v <= max;
  const entierEntre = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;

  function dateValide(texte) {
    if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
    const d = new Date(texte + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
  }

  const heureValide = (texte) => typeof texte === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(texte);

  function sortieValide(s) {
    return estObjet(s)
      && estIdentifiant(s.id)
      && dateValide(s.date)
      && typeof s.texte === 'string'
      && videOu(s.distanceKm, (v) => v > 0 && nombreEntre(0, 1000)(v))
      && videOu(s.dureeSec, entierEntre(1, 1000000))
      && videOu(s.fcMoyenne, entierEntre(30, 250))
      && videOu(s.effort, entierEntre(1, 10))
      && videOu(s.douleur, (d) => estObjet(d)
        && videOu(d.endroit, (v) => ENDROITS.includes(v))
        && videOu(d.cote, (v) => COTES.includes(v))
        && videOu(d.intensite, entierEntre(1, 10)));
  }

  // Ce que les repas et les favoris ont en commun.
  function platValide(p) {
    return estObjet(p)
      && estIdentifiant(p.id)
      && typeof p.texte === 'string'
      && videOu(p.photoId, estIdentifiant)
      && videOu(p.calories, entierEntre(0, 10000));
  }

  function repasValide(r) {
    return platValide(r)
      && dateValide(r.date)
      && heureValide(r.heure)
      && MOMENTS.includes(r.moment)
      && videOu(r.favoriId, estIdentifiant)
      && videOu(r.estimation, estObjet);
  }

  function listeValide(liste, elementValide) {
    return Array.isArray(liste)
      && liste.every(elementValide)
      && new Set(liste.map((e) => e.id)).size === liste.length;
  }

  function donneesValides(d) {
    return estObjet(d)
      && d.version === VERSION
      && listeValide(d.sorties, sortieValide)
      && listeValide(d.repas, repasValide)
      && listeValide(d.favoris, platValide);
  }

  // Version 1 : seulement des sorties. Version 2 : les repas et les favoris en plus.
  function mettreAJour(donnees) {
    if (estObjet(donnees) && donnees.version === 1) {
      return { ...donnees, version: 2, repas: [], favoris: [] };
    }
    return donnees;
  }

  // --- Lecture et écriture ---

  function lire() {
    let texte;
    try {
      texte = localStorage.getItem(CLE);
    } catch (erreur) {
      throw new Error('Le téléphone refuse l\'accès aux données enregistrées.');
    }
    if (texte === null) return { version: VERSION, sorties: [], repas: [], favoris: [] };

    let donnees = null;
    try {
      donnees = mettreAJour(JSON.parse(texte));
    } catch (erreur) { /* traité juste en dessous */ }
    // On s'arrête ici plutôt que d'écraser des données qu'on ne comprend pas.
    if (!donneesValides(donnees)) {
      throw new Error('Les données enregistrées sont illisibles. Elles n\'ont pas été effacées. Tu peux restaurer une sauvegarde dans les Réglages.');
    }
    return donnees;
  }

  function ecrire(donnees) {
    try {
      localStorage.setItem(CLE, JSON.stringify(donnees));
    } catch (erreur) {
      throw new Error('L\'enregistrement a échoué. Le stockage du téléphone est peut-être plein ou bloqué.');
    }
  }

  function nouvelIdentifiant() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  // Ajoute l'élément à la liste, ou remplace celui qui a le même identifiant.
  function enregistrerDans(nomListe, element, elementValide) {
    const donnees = lire();
    const maintenant = new Date().toISOString();
    const complet = {
      ...element,
      id: element.id || nouvelIdentifiant(),
      creeLe: element.creeLe || maintenant,
      modifieLe: maintenant
    };
    if (!elementValide(complet)) throw new Error('Une des valeurs n\'est pas valide.');

    const liste = donnees[nomListe];
    const position = liste.findIndex((e) => e.id === complet.id);
    if (position === -1) liste.push(complet);
    else liste[position] = complet;
    ecrire(donnees);
    return complet;
  }

  function supprimerDans(nomListe, id) {
    const donnees = lire();
    donnees[nomListe] = donnees[nomListe].filter((e) => e.id !== id);
    ecrire(donnees);
  }

  const parCreation = (a, b) => String(a.creeLe || '').localeCompare(String(b.creeLe || ''));

  // --- Sorties ---

  // De la plus récente à la plus ancienne.
  const listerSorties = () => lire().sorties.sort((a, b) => b.date.localeCompare(a.date) || parCreation(b, a));
  const enregistrerSortie = (sortie) => enregistrerDans('sorties', sortie, sortieValide);
  const supprimerSortie = (id) => supprimerDans('sorties', id);

  // --- Repas ---

  // Les repas d'un jour, du matin au soir.
  const listerRepas = (date) => lire().repas
    .filter((r) => r.date === date)
    .sort((a, b) => a.heure.localeCompare(b.heure) || parCreation(a, b));
  const trouverRepas = (id) => lire().repas.find((r) => r.id === id) || null;
  const enregistrerRepas = (repas) => enregistrerDans('repas', { estimation: null, ...repas }, repasValide);
  const supprimerRepas = (id) => supprimerDans('repas', id);

  // --- Favoris ---

  const listerFavoris = () => lire().favoris.sort(parCreation);
  const supprimerFavori = (id) => supprimerDans('favoris', id);

  // Le favori est une copie : il survit à la suppression du repas d'origine.
  function ajouterFavori(repasId) {
    const donnees = lire();
    const repas = donnees.repas.find((r) => r.id === repasId);
    if (!repas) throw new Error('Ce repas n\'existe plus.');
    const favori = {
      id: nouvelIdentifiant(),
      texte: repas.texte,
      photoId: repas.photoId || null,
      calories: repas.calories === undefined ? null : repas.calories,
      creeLe: new Date().toISOString()
    };
    donnees.favoris.push(favori);
    repas.favoriId = favori.id;
    ecrire(donnees);
    return favori;
  }

  // --- Photos et sauvegarde ---

  // Les identifiants de toutes les photos encore utiles.
  function photosUtilisees() {
    const { repas, favoris } = lire();
    return new Set([...repas, ...favoris].map((p) => p.photoId).filter(Boolean));
  }

  // Vérifie les données d'une sauvegarde, sans rien modifier.
  function verifierDonnees(donnees) {
    const aJour = mettreAJour(donnees);
    if (!donneesValides(aJour)) throw new Error('Cette sauvegarde est abîmée ou incomplète.');
    return aJour;
  }

  const remplacer = (donnees) => ecrire(verifierDonnees(donnees));

  return {
    VERSION, lire, nouvelIdentifiant,
    listerSorties, enregistrerSortie, supprimerSortie,
    listerRepas, trouverRepas, enregistrerRepas, supprimerRepas,
    listerFavoris, ajouterFavori, supprimerFavori,
    photosUtilisees, verifierDonnees, remplacer
  };
})();
