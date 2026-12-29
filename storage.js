// Enregistrement des données sur le téléphone (localStorage).
// Tout le reste de l'appli passe par Stockage pour lire ou écrire.
// Les photos, trop lourdes, sont rangées à part : voir photos.js.
const Stockage = (() => {
  const CLE = 'foulee-donnees';
  const CLE_RESERVE = 'foulee-reserve';
  const PLACE_GARDEE = 300000; // en caractères
  const VERSION = 12; // à augmenter si la forme des données change, avec une étape dans mettreAJour

  const ENDROITS = Object.keys(Outils.ENDROITS);
  const COTES = ['gauche', 'droite', 'deux'];
  const MOMENTS = ['petit-dejeuner', 'dejeuner', 'diner', 'collation'];
  const TYPES = ['route', 'trail', 'tapis'];
  const ECART_DOUBLON = 0.1; // 10 % de distance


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

  // La distance et le temps du test seul, sans l'échauffement.
  const testValide = (t) => estObjet(t) && t.distanceKm > 0 && nombreEntre(0, 1000)(t.distanceKm) && entierEntre(1, 1000000)(t.dureeSec);

  function sortieValide(s) {
    return estObjet(s)
      && estIdentifiant(s.id)
      && dateValide(s.date)
      && typeof s.texte === 'string'
      && videOu(s.heure, heureValide)
      && videOu(s.type, (v) => TYPES.includes(v))
      && videOu(s.garminId, estIdentifiant)
      && videOu(s.distanceKm, (v) => v > 0 && nombreEntre(0, 1000)(v))
      && videOu(s.dureeSec, entierEntre(1, 1000000))
      && videOu(s.fcMoyenne, entierEntre(30, 250))
      && videOu(s.effort, entierEntre(1, 10))
      && videOu(s.test, testValide)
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
      && videOu(p.calories, entierEntre(0, 10000))
      && videOu(p.aliments, Aliments.lignesValides);
  }

  function repasValide(r) {
    return platValide(r)
      && dateValide(r.date)
      && heureValide(r.heure)
      && MOMENTS.includes(r.moment)
      && videOu(r.favoriId, estIdentifiant)
      && videOu(r.estimation, estObjet);
  }

  // Une activité Garmin qui n'est pas une course. Son identifiant est celui de Garmin.
  function activiteValide(a) {
    return estObjet(a)
      && estIdentifiant(a.id)
      && typeof a.type === 'string' && /^[a-z\d_]{1,60}$/.test(a.type) && !TYPES.includes(a.type)
      && dateValide(a.date)
      && heureValide(a.heure)
      && videOu(a.distanceKm, (v) => v > 0 && nombreEntre(0, 1000)(v))
      && videOu(a.dureeSec, entierEntre(1, 1000000))
      && videOu(a.fcMoyenne, entierEntre(30, 250))
      && videOu(a.calories, entierEntre(1, 50000));
  }

  // Ce que Garmin donne pour un jour. Une donnée absente n'est pas écrite.
  const DONNEES_DU_JOUR = {
    pas: entierEntre(1, 200000),
    sommeilSec: entierEntre(1, 86400),
    sommeilScore: entierEntre(1, 100),
    vfc: entierEntre(1, 400),
    vfcBas: entierEntre(1, 400),
    vfcHaut: entierEntre(1, 400),
    fcRepos: entierEntre(20, 200),
    batterieReveil: entierEntre(1, 100)
  };

  function jourValide(j) {
    return estObjet(j)
      && dateValide(j.date)
      && videOu(j.pasLusLe, entierEntre(0, 1e14))
      && Object.entries(DONNEES_DU_JOUR).every(([nom, test]) => videOu(j[nom], test));
  }

  // Le point du matin : les réponses aux deux questions, le choix de la journée et la décision affichée.
  // douleur : absente si pas de réponse, false si « non ».
  function pointValide(p) {
    return estObjet(p)
      && dateValide(p.date)
      && videOu(p.ressenti, entierEntre(1, 5))
      && (p.douleur === undefined || p.douleur === false || (estObjet(p.douleur)
        && ENDROITS.includes(p.douleur.endroit) && entierEntre(1, 10)(p.douleur.intensite) && typeof p.douleur.marche === 'boolean'))
      && videOu(p.choix, (c) => estObjet(c) && ['repos', 'legere', 'prevue'].includes(c.quoi) && typeof c.cle === 'string')
      && videOu(p.decision, (d) => estObjet(d) && typeof d.cle === 'string' && typeof d.seances === 'string'
        && estObjet(d.faits) && videOu(d.changement, (v) => typeof v === 'string'));
  }

  const datesUniques = (liste) => new Set(liste.map((e) => e.date)).size === liste.length;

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
      && listeValide(d.favoris, platValide)
      && Array.isArray(d.garminIgnorees) && d.garminIgnorees.every(estIdentifiant)
      && listeValide(d.activites, activiteValide)
      && Array.isArray(d.jours) && d.jours.every(jourValide)
      && datesUniques(d.jours)
      && (d.plan === null || Plan.estValide(d.plan))
      && listeValide(d.changements, Plan.changementValide)
      && Array.isArray(d.points) && d.points.every(pointValide) && datesUniques(d.points)
      && Objectifs.listeValide(d.objectifs)
      && listeValide(d.alimentsPerso, Aliments.persoValide)
      && listeValide(d.unitesPerso, Portions.persoValide)
      && Besoin.profilValide(d.profil)
      && Repere.estValide(d.deficit)
      && Nicotine.estValide(d.nicotine)
      && Array.isArray(d.pesees) && d.pesees.every(Besoin.peseeValide) && datesUniques(d.pesees)
      && Array.isArray(d.joursComplets) && d.joursComplets.every(dateValide) && new Set(d.joursComplets).size === d.joursComplets.length;
  }

  // Version 1 : seulement des sorties. Version 2 : les repas et les favoris en plus.
  // Version 3 : les courses Garmin supprimées dans Foulée, pour qu'elles ne reviennent pas.
  // Version 4 : les autres activités, et les pas, le sommeil et la forme de chaque jour.
  // Version 5 : le plan d'entraînement, ses changements, et les points du matin.
  // Version 6 : les objectifs, et le test seul dans une sortie.
  // Version 7 : les aliments d'un repas ou d'un favori, et les aliments créés à la main. Les anciens repas ne changent pas.
  // Version 8 : l'unité d'un aliment compté à la pièce, et les poids d'unité réglés à la main.
  // Version 9 : le profil, les pesées, et les jours marqués « Journée complète ».
  // Version 10 : le genre « Vélo » dans le plan, et l'activité Garmin d'une séance faite.
  // Version 11 : l'option « Léger déficit », désactivée au départ.
  // Version 12 : la page Nicotine, vide au départ. Une valeur abîmée y est laissée de côté : elle ne bloque pas l'appli.
  function mettreAJour(donnees) {
    let d = donnees;
    if (estObjet(d) && d.version === 1) d = { ...d, version: 2, repas: [], favoris: [] };
    if (estObjet(d) && d.version === 2) d = { ...d, version: 3, garminIgnorees: [] };
    if (estObjet(d) && d.version === 3) d = { ...d, version: 4, activites: [], jours: [] };
    if (estObjet(d) && d.version === 4) d = { ...d, version: 5, plan: null, changements: [], points: [] };
    if (estObjet(d) && d.version === 5) d = { ...d, version: 6, objectifs: [] };
    if (estObjet(d) && d.version === 6) d = { ...d, version: 7, alimentsPerso: [] };
    if (estObjet(d) && d.version === 7) d = { ...d, version: 8, unitesPerso: [] };
    if (estObjet(d) && d.version === 8) d = { ...d, version: 9, profil: null, pesees: [], joursComplets: [] };
    if (estObjet(d) && d.version === 9) d = { ...d, version: 10 };
    if (estObjet(d) && d.version === 10) d = { ...d, version: 11, deficit: { periodes: [] } };
    if (estObjet(d) && d.version === 11) d = { ...d, version: 12, nicotine: null };
    if (estObjet(d) && d.version === 12) d = { ...d, nicotine: Nicotine.reparer(d.nicotine) };
    return d;
  }

  // --- Lecture et écriture ---

  function lire() {
    let texte;
    try {
      texte = localStorage.getItem(CLE);
    } catch (erreur) {
      throw new Error('Le téléphone refuse l\'accès aux données enregistrées.');
    }
    if (texte === null) return mettreAJour({ version: 1, sorties: [] });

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

  // Bien plus rapide que localeCompare quand il y a des milliers de sorties.
  const comparer = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const parCreation = (a, b) => comparer(String(a.creeLe || ''), String(b.creeLe || ''));

  // --- Sorties ---

  // De la plus récente à la plus ancienne.
  const listerSorties = () => lire().sorties.sort((a, b) => comparer(b.date, a.date)
    || comparer(b.heure || '', a.heure || '') || parCreation(b, a));
  const enregistrerSortie = (sortie) => enregistrerDans('sorties', sortie, sortieValide);

  function supprimerSortie(id) {
    const donnees = lire();
    const sortie = donnees.sorties.find((s) => s.id === id);
    if (sortie && sortie.garminId && !donnees.garminIgnorees.includes(sortie.garminId)) {
      donnees.garminIgnorees.push(sortie.garminId);
    }
    donnees.sorties = donnees.sorties.filter((s) => s.id !== id);
    ecrire(donnees);
  }

  // --- Courses venues de Garmin ---

  // Une course : { id, type, date, heure, distanceKm, dureeSec, fcMoyenne }.
  // Les informations absentes ne sont pas écrites : avec des milliers de courses, la place compte.
  function enSortie(course) {
    const sortie = {
      id: nouvelIdentifiant(), garminId: course.id, type: course.type, date: course.date, heure: course.heure,
      distanceKm: course.distanceKm, dureeSec: course.dureeSec, fcMoyenne: course.fcMoyenne,
      texte: '', creeLe: new Date().toISOString()
    };
    return sansVides(sortie);
  }

  function sansVides(objet) {
    return Object.fromEntries(Object.entries(objet).filter(([, valeur]) => valeur !== null && valeur !== undefined));
  }

  const courseValide = (c) => estObjet(c) && estIdentifiant(c.id) && sortieValide(enSortie(c));

  const dejaConnue = (donnees, course) => donnees.garminIgnorees.includes(course.id)
    || donnees.sorties.some((s) => s.garminId === course.id)
    || donnees.activites.some((a) => a.id === course.id);

  const estLiee = (donnees, sortie) => donnees.changements.some((c) => c.sortieId === sortie.id);

  // La sortie saisie à la main le même jour, avec la distance la plus proche. Sinon, celle d'une séance faite.
  function sortieRessemblante(donnees, course, dejaPrises) {
    const libres = donnees.sorties.filter((s) => !s.garminId && s.date === course.date && !dejaPrises.has(s.id));
    return (course.distanceKm && trouverProche(libres, course)) || libres.find((s) => estLiee(donnees, s)) || null;
  }

  function trouverProche(libres, course) {
    const ecart = (s) => Math.abs(s.distanceKm - course.distanceKm);
    return libres
      .filter((s) => s.distanceKm && ecart(s) <= course.distanceKm * ECART_DOUBLON + 1e-9)
      .sort((a, b) => ecart(a) - ecart(b))[0] || null;
  }

  // Ajoute les nouvelles courses, et les autres activités à part. Les courses qui ressemblent à une sortie saisie à la main
  // ne sont pas ajoutées : elles sont renvoyées dans « attente », pour demander quoi faire.
  // Une course déjà connue n'est jamais modifiée.
  // Avec « garderPlace », l'import s'arrête avant de remplir complètement le téléphone.
  function importer(elements, garderPlace) {
    const donnees = lire();
    const connues = new Set([
      ...donnees.garminIgnorees, ...donnees.sorties.map((s) => s.garminId), ...donnees.activites.map((a) => a.id)
    ]);
    const vues = new Set();
    const dejaPrises = new Set();
    const attente = [];
    let ajoutees = 0;
    elements.forEach((element) => {
      if (!activiteValide(element) || vues.has(element.id) || connues.has(element.id)) return;
      vues.add(element.id);
      donnees.activites.push(sansVides(element));
      ajoutees++;
    });
    const courses = elements.filter(courseValide);
    const seule = (course) => !courses.some((c) => c.date === course.date && c.id !== course.id)
      && !donnees.sorties.some((s) => s.date === course.date && s.garminId);
    courses.forEach((course) => {
      if (vues.has(course.id) || connues.has(course.id)) return;
      vues.add(course.id);
      const sortie = sortieRessemblante(donnees, course, dejaPrises);
      if (sortie && !sortie.distanceKm && !sortie.dureeSec && seule(course)) {
        completer(sortie, course); // racontée avec « C'est fait », sans chiffre : rien à demander
        ajoutees++;
      } else if (sortie) {
        dejaPrises.add(sortie.id);
        attente.push({ course, sortie });
      } else {
        donnees.sorties.push(enSortie(course));
        ajoutees++;
      }
    });
    if (ajoutees && garderPlace) ecrireEnGardantDeLaPlace(donnees);
    else if (ajoutees) ecrire(donnees);
    return { ajoutees, attente };
  }

  // Un gros import ne doit pas prendre la place des prochains récits et repas.
  function ecrireEnGardantDeLaPlace(donnees) {
    const avant = localStorage.getItem(CLE);
    try {
      localStorage.setItem(CLE, JSON.stringify(donnees));
      localStorage.setItem(CLE_RESERVE, '0'.repeat(PLACE_GARDEE));
    } catch (erreur) {
      localStorage.removeItem(CLE_RESERVE);
      if (avant === null) localStorage.removeItem(CLE);
      else localStorage.setItem(CLE, avant);
      throw new Error('Il n\'y a plus assez de place sur ce téléphone pour importer d\'autres courses. Rien n\'a été perdu.');
    }
    localStorage.removeItem(CLE_RESERVE);
  }

  // Ajoute la course à part, même si une sortie lui ressemble.
  function ajouterCourse(course) {
    const donnees = lire();
    if (!courseValide(course) || dejaConnue(donnees, course)) return;
    donnees.sorties.push(enSortie(course));
    ecrire(donnees);
  }

  // Les chiffres viennent de Garmin. Le récit, l'effort et la douleur ne changent pas.
  function completer(sortie, course) {
    sortie.garminId = course.id;
    ['type', 'heure', 'distanceKm', 'dureeSec', 'fcMoyenne'].forEach((nom) => {
      if (course[nom] !== null && course[nom] !== undefined) sortie[nom] = course[nom];
    });
    sortie.modifieLe = new Date().toISOString();
  }

  function reunirCourse(course, sortieId) {
    const donnees = lire();
    const sortie = donnees.sorties.find((s) => s.id === sortieId && !s.garminId);
    if (!sortie) throw new Error('Cette sortie n\'existe plus.');
    if (!courseValide(course) || dejaConnue(donnees, course)) return;
    completer(sortie, course);
    ecrire(donnees);
  }

  // --- Autres activités et données du jour ---

  const listerActivites = () => lire().activites;

  function supprimerActivite(id) {
    const donnees = lire();
    if (!donnees.garminIgnorees.includes(id)) donnees.garminIgnorees.push(id);
    donnees.activites = donnees.activites.filter((a) => a.id !== id);
    ecrire(donnees);
  }

  // Complète les jours. Une donnée absente n'efface jamais celle qu'on avait déjà.
  function enregistrerJours(jours, instant) {
    const donnees = lire();
    const parDate = new Map(donnees.jours.map((j) => [j.date, j]));
    jours.filter(jourValide).forEach((recu) => {
      const jour = parDate.get(recu.date) || { date: recu.date };
      Object.keys(DONNEES_DU_JOUR).forEach((nom) => {
        if (recu[nom] !== null && recu[nom] !== undefined) jour[nom] = recu[nom];
      });
      if (recu.pas) jour.pasLusLe = instant;
      if (Object.keys(jour).length > 1) parDate.set(jour.date, jour);
    });
    donnees.jours = [...parDate.values()];
    ecrire(donnees);
  }

  // --- Plan et point du matin ---

  function remplacerPlan(nouveau) {
    const donnees = lire();
    Object.assign(donnees, Plan.remplacer(donnees.plan, donnees.changements, nouveau, Outils.dateDuJour()));
    ecrire(verifierDonnees(donnees));
  }

  function supprimerPlan() {
    ecrire({ ...lire(), plan: null, changements: [] });
  }

  // Le seul chemin pour changer le plan, à la main ou après une proposition acceptée.
  // Avec une liste d'adaptations, tout s'applique ou rien.
  function adapterPlan(adaptations) {
    const donnees = lire();
    [].concat(adaptations).forEach((adaptation) => {
      donnees.changements = Plan.adapter(donnees.plan, donnees.changements, adaptation);
    });
    ecrire(donnees);
  }

  // Complète le point d'un jour, et renvoie le résultat.
  function enregistrerPoint(changement) {
    const donnees = lire();
    const position = donnees.points.findIndex((p) => p.date === changement.date);
    const point = { ...donnees.points[position], ...changement };
    if (!pointValide(point)) throw new Error('Une des réponses n\'est pas valide.');
    if (position === -1) donnees.points.push(point);
    else donnees.points[position] = point;
    ecrire(donnees);
    return point;
  }

  // --- Objectifs ---

  // « changer » reçoit la liste et renvoie la nouvelle. Voir objectifs.js.
  function changerObjectifs(changer) {
    const donnees = lire();
    donnees.objectifs = changer(donnees.objectifs);
    if (!Objectifs.listeValide(donnees.objectifs)) throw new Error('Une des valeurs n\'est pas valide.');
    ecrire(donnees);
  }

  function enregistrerTest(sortieId, test) {
    const donnees = lire();
    const sortie = donnees.sorties.find((s) => s.id === sortieId);
    if (!sortie) throw new Error('Cette sortie n\'existe plus.');
    if (!testValide(test)) throw new Error('Une des valeurs n\'est pas valide.');
    sortie.test = { distanceKm: test.distanceKm, dureeSec: test.dureeSec };
    ecrire(donnees);
  }

  // --- Repas ---

  // Les repas d'un jour, du matin au soir.
  const listerRepas = (date) => lire().repas
    .filter((r) => r.date === date)
    .sort((a, b) => a.heure.localeCompare(b.heure) || parCreation(a, b));
  const trouverRepas = (id) => lire().repas.find((r) => r.id === id) || null;
  const enregistrerRepas = (repas) => enregistrerDans('repas', { estimation: null, ...repas }, repasValide);
  const supprimerRepas = (id) => supprimerDans('repas', id);

  // « changer » reçoit la liste des repas et renvoie la nouvelle, sans modifier l'ancienne. Voir repas.js.
  // Renvoie de quoi annuler : seuls les repas touchés reviennent, les autres gardent leurs changements plus récents.
  // « nouveauxPerso » : des aliments à ajouter à « Mes aliments » dans la même écriture. Tout est enregistré, ou rien.
  function changerRepas(changer, nouveauxPerso = []) {
    const donnees = lire();
    const avant = donnees.repas;
    const apres = changer(avant);
    if (!listeValide(apres, repasValide)) throw new Error('Une des valeurs n\'est pas valide.');
    const alimentsPerso = [...donnees.alimentsPerso, ...nouveauxPerso];
    if (!listeValide(alimentsPerso, Aliments.persoValide)) throw new Error('Une des valeurs n\'est pas valide.');
    ecrire({ ...donnees, repas: apres, alimentsPerso });
    const anciens = avant.filter((r) => !apres.includes(r));
    const nouveaux = new Set(apres.filter((r) => !avant.includes(r)).map((r) => r.id));
    return () => {
      const actuelles = lire();
      const remis = new Set(anciens.map((r) => r.id));
      actuelles.repas = [...actuelles.repas.filter((r) => !nouveaux.has(r.id) && !remis.has(r.id)), ...anciens];
      actuelles.alimentsPerso = actuelles.alimentsPerso.filter((a) => !nouveauxPerso.some((n) => n.id === a.id));
      ecrire(actuelles);
    };
  }

  function changerAlimentsPerso(changer) {
    const donnees = lire();
    donnees.alimentsPerso = changer(donnees.alimentsPerso);
    if (!listeValide(donnees.alimentsPerso, Aliments.persoValide)) throw new Error('Une des valeurs n\'est pas valide.');
    ecrire(donnees);
  }

  function changerUnitesPerso(changer) {
    const donnees = lire();
    donnees.unitesPerso = changer(donnees.unitesPerso);
    if (!listeValide(donnees.unitesPerso, Portions.persoValide)) throw new Error('Une des valeurs n\'est pas valide.');
    ecrire(donnees);
  }

  // --- Profil, poids et jours complets ---

  // « changements » : { profil, pesees, deficit }. Tout s'enregistre, ou rien. Une information vide n'est pas gardée.
  // « pesees » : une fonction qui reçoit la liste et renvoie la nouvelle.
  function changerProfil({ profil, pesees, deficit }) {
    const donnees = lire();
    if (profil) {
      const complet = sansVides({ ...donnees.profil, ...profil });
      donnees.profil = Object.keys(complet).length ? complet : null;
    }
    if (pesees) donnees.pesees = pesees(donnees.pesees).sort((a, b) => comparer(a.date, b.date));
    donnees.deficit = deficit ? Repere.changer(donnees, deficit, Outils.dateDuJour()) : Repere.surveiller(donnees, Outils.dateDuJour());
    ecrire(verifierSaisie(donnees));
  }

  function verifierSaisie(donnees) {
    if (!donneesValides(donnees)) throw new Error('Une des valeurs n\'est pas valide.');
    return donnees;
  }

  // « changer » reçoit la page Nicotine et renvoie la nouvelle. Voir nicotine.js.
  function changerNicotine(changer) {
    const donnees = lire();
    ecrire(verifierSaisie({ ...donnees, nicotine: changer(donnees.nicotine || Nicotine.creerVide()) }));
  }

  function marquerJour(date, complet) {
    const donnees = lire();
    const autres = donnees.joursComplets.filter((d) => d !== date);
    ecrire(verifierSaisie({ ...donnees, joursComplets: complet ? [...autres, date].sort() : autres }));
  }

  // --- Favoris ---

  const enregistrerFavori = (favori) => enregistrerDans('favoris', favori, platValide);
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

  function remplacer(donnees) {
    const verifiees = verifierDonnees(donnees);
    ecrire({ ...verifiees, deficit: Repere.surveiller(verifiees, Outils.dateDuJour()) });
  }

  return {
    VERSION, lire, nouvelIdentifiant,
    listerSorties, enregistrerSortie, supprimerSortie,
    importer, ajouterCourse, reunirCourse,
    listerActivites, supprimerActivite, enregistrerJours,
    remplacerPlan, supprimerPlan, adapterPlan, enregistrerPoint, changerObjectifs, enregistrerTest,
    listerRepas, trouverRepas, enregistrerRepas, supprimerRepas, changerRepas, changerAlimentsPerso, changerUnitesPerso,
    changerProfil, marquerJour, changerNicotine,
    listerFavoris, ajouterFavori, enregistrerFavori, supprimerFavori,
    photosUtilisees, verifierDonnees, remplacer
  };
})();
