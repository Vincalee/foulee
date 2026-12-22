// Enregistrement des données sur le téléphone (localStorage).
// Tout le reste de l'appli passe par Stockage pour lire ou écrire.
const Stockage = (() => {
  const CLE = 'foulee-donnees';
  const VERSION = 1; // à augmenter si la forme des données change

  const ENDROITS = ['pied', 'cheville', 'tibia', 'mollet', 'genou', 'cuisse', 'hanche', 'dos', 'autre'];
  const COTES = ['gauche', 'droite', 'deux'];

  // --- Vérification ---

  const estObjet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const videOu = (v, test) => v === null || v === undefined || test(v);
  const nombreEntre = (min, max) => (v) => Number.isFinite(v) && v >= min && v <= max;
  const entierEntre = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;

  function dateValide(texte) {
    if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
    const d = new Date(texte + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
  }

  function sortieValide(s) {
    return estObjet(s)
      && typeof s.id === 'string' && s.id !== ''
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

  function donneesValides(d) {
    return estObjet(d)
      && d.version === VERSION
      && Array.isArray(d.sorties)
      && d.sorties.every(sortieValide)
      && new Set(d.sorties.map((s) => s.id)).size === d.sorties.length;
  }

  // --- Lecture et écriture ---

  function lire() {
    let texte;
    try {
      texte = localStorage.getItem(CLE);
    } catch (erreur) {
      throw new Error('Le téléphone refuse l\'accès aux données enregistrées.');
    }
    if (texte === null) return { version: VERSION, sorties: [] };

    let donnees = null;
    try {
      donnees = JSON.parse(texte);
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

  // --- Sorties ---

  // De la plus récente à la plus ancienne.
  function listerSorties() {
    return lire().sorties.sort((a, b) =>
      b.date.localeCompare(a.date) || String(b.creeLe || '').localeCompare(String(a.creeLe || '')));
  }

  // Ajoute la sortie, ou remplace celle qui a le même identifiant.
  function enregistrerSortie(sortie) {
    const donnees = lire();
    const maintenant = new Date().toISOString();
    const complete = {
      ...sortie,
      id: sortie.id || nouvelIdentifiant(),
      creeLe: sortie.creeLe || maintenant,
      modifieLe: maintenant
    };
    if (!sortieValide(complete)) throw new Error('Cette sortie contient une valeur non valide.');

    const position = donnees.sorties.findIndex((s) => s.id === complete.id);
    if (position === -1) donnees.sorties.push(complete);
    else donnees.sorties[position] = complete;
    ecrire(donnees);
    return complete;
  }

  function supprimerSortie(id) {
    const donnees = lire();
    donnees.sorties = donnees.sorties.filter((s) => s.id !== id);
    ecrire(donnees);
  }

  // --- Sauvegarde ---

  function exporter() {
    return JSON.stringify({ application: 'foulee', exporteLe: new Date().toISOString(), ...lire() }, null, 2);
  }

  // Vérifie une sauvegarde sans rien modifier.
  function lireSauvegarde(texte) {
    let contenu = null;
    try {
      contenu = JSON.parse(texte);
    } catch (erreur) { /* traité juste en dessous */ }
    if (!estObjet(contenu) || contenu.application !== 'foulee') {
      throw new Error('Ce fichier n\'est pas une sauvegarde de Foulée.');
    }
    if (Number.isInteger(contenu.version) && contenu.version > VERSION) {
      throw new Error('Cette sauvegarde vient d\'une version plus récente de l\'appli.');
    }
    const { application, exporteLe, ...donnees } = contenu;
    if (!donneesValides(donnees)) throw new Error('Cette sauvegarde est abîmée ou incomplète.');
    return donnees;
  }

  function remplacer(donnees) {
    if (!donneesValides(donnees)) throw new Error('Cette sauvegarde est abîmée ou incomplète.');
    ecrire(donnees);
  }

  return { listerSorties, enregistrerSortie, supprimerSortie, exporter, lireSauvegarde, remplacer };
})();
