// Le plan d'entraînement : vérifier un fichier, le remplacer, l'adapter.
// Ces fonctions ne lisent et n'enregistrent rien. L'affichage est dans plan-ecran.js.
//
// Le plan d'origine n'est jamais modifié. Les changements sont rangés à part, un par séance :
//   { id, date (nouveau jour), etat ('faite' ou 'passee'), sortieId (la course faite), activiteId (l'autre activité Garmin faite),
//     refus (courses et activités refusées) }
// « passee » s'affiche « sautée ».
const Plan = (() => {
  const GENRES = {
    footing: 'Footing', qualite: 'Qualité', longue: 'Sortie longue', test: 'Test',
    course: 'Course', renfo: 'Renforcement', gainage: 'Gainage', velo: 'Vélo'
  };
  const GENRES_COURUS = ['footing', 'qualite', 'longue', 'test', 'course'];
  const GENRES_ESPACES = ['qualite', 'longue', 'test']; // à ne pas enchaîner deux jours de suite
  const ACTIONS = ['deplacer', 'passer', 'faire', 'refuser', 'remettre', 'retablir'];
  const SEMAINES_MAXIMUM = 200;

  const estObjet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const absent = (v) => v === null || v === undefined;

  function dateValide(texte) {
    if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
    const d = new Date(texte + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
  }

  const formaterKm = (km) => km.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km';

  // --- Vérifier un fichier ---

  function exiger(condition, ou, probleme) {
    if (!condition) throw new Error(ou + ' : ' + probleme + '.');
  }

  function lireTexte(valeur, ou, nom, maximum, obligatoire) {
    if (!obligatoire && absent(valeur)) return '';
    exiger(typeof valeur === 'string' && valeur.length <= maximum && (!obligatoire || valeur.trim()), ou, '« ' + nom + ' » manque ou n\'est pas valide');
    return valeur.trim();
  }

  function lireNombre(valeur, ou, nom, minimum, maximum, entier) {
    if (absent(valeur)) return null;
    exiger(Number.isFinite(valeur) && valeur >= minimum && valeur <= maximum && (!entier || Number.isInteger(valeur)), ou, '« ' + nom + ' » n\'est pas valide');
    return valeur;
  }

  function lireOuiNon(valeur, ou, nom) {
    exiger(absent(valeur) || typeof valeur === 'boolean', ou, '« ' + nom + ' » doit être true ou false');
    return valeur === true;
  }

  function lireSeance(s, debut, ou) {
    exiger(estObjet(s), ou, 'elle est illisible');
    const id = lireTexte(s.id, ou, 'id', 100, true);
    const ici = ou + ' (' + id + ')';
    exiger(dateValide(s.date), ici, 'la date n\'existe pas');
    exiger(Outils.lundiDe(s.date) === debut, ici, 'la date n\'est pas dans la semaine du ' + debut);
    exiger(typeof s.genre === 'string' && Object.hasOwn(GENRES, s.genre), ici, 'le genre n\'est pas connu');
    return {
      id, date: s.date, genre: s.genre,
      titre: lireTexte(s.titre, ici, 'titre', 200, true),
      detail: lireTexte(s.detail, ici, 'detail', 5000),
      dureeMin: lireNombre(s.dureeMin, ici, 'dureeMin', 1, 1440, true),
      distanceKm: lireNombre(s.distanceKm, ici, 'distanceKm', 0.01, 1000),
      fcMax: lireNombre(s.fcMax, ici, 'fcMax', 30, 250, true),
      facultative: lireOuiNon(s.facultative, ici, 'facultative'),
      legere: lireTexte(s.legere, ici, 'legere', 5000)
    };
  }

  // Renvoie un plan propre { nom, course, semaines }, ou une erreur qui dit où est le problème.
  function verifier(p) {
    const ou = 'Le plan';
    exiger(estObjet(p), ou, 'il est illisible');
    const nom = lireTexte(p.nom, ou, 'nom', 200, true);
    let course = null;
    if (!absent(p.course)) {
      exiger(estObjet(p.course), 'La course', 'elle est illisible');
      exiger(dateValide(p.course.date), 'La course', 'la date n\'existe pas');
      course = {
        nom: lireTexte(p.course.nom, 'La course', 'nom', 200, true),
        date: p.course.date,
        distanceKm: lireNombre(p.course.distanceKm, 'La course', 'distanceKm', 0.01, 1000),
        dateConfirmee: lireOuiNon(p.course.dateConfirmee, 'La course', 'dateConfirmee')
      };
    }
    exiger(Array.isArray(p.semaines) && p.semaines.length > 0 && p.semaines.length <= SEMAINES_MAXIMUM, ou, 'il n\'y a pas de semaines, ou il y en a trop');
    const debuts = new Set();
    const ids = new Set();
    const semaines = p.semaines.map((semaine, i) => {
      const ici = 'Semaine ' + (i + 1);
      exiger(estObjet(semaine) && dateValide(semaine.debut), ici, 'la date de début n\'existe pas');
      exiger(Outils.lundiDe(semaine.debut) === semaine.debut, ici, 'le début n\'est pas un lundi');
      exiger(!debuts.has(semaine.debut), ici, 'elle est en double');
      debuts.add(semaine.debut);
      exiger(Array.isArray(semaine.seances) && semaine.seances.length <= 50, ici, 'la liste des séances manque');
      return {
        debut: semaine.debut,
        phase: lireTexte(semaine.phase, ici, 'phase', 200),
        allegee: lireOuiNon(semaine.allegee, ici, 'allegee'),
        seances: semaine.seances.map((s, j) => {
          const seance = lireSeance(s, semaine.debut, ici + ', séance ' + (j + 1));
          exiger(!ids.has(seance.id), ici, 'l\'identifiant « ' + seance.id + ' » est en double');
          ids.add(seance.id);
          return seance;
        })
      };
    });
    exiger(ids.size > 0, ou, 'il n\'y a aucune séance');
    return { nom, course, semaines: semaines.sort((a, b) => (a.debut < b.debut ? -1 : 1)) };
  }

  function verifierFichier(texte) {
    let contenu = null;
    try {
      contenu = JSON.parse(texte.replace(/^\uFEFF/, ''));
    } catch (erreur) { /* traité juste en dessous */ }
    if (!estObjet(contenu) || contenu.application !== 'foulee-plan') throw new Error('Ce fichier n\'est pas un plan pour Foulée.');
    if (contenu.version !== 1) throw new Error('Ce plan est fait pour une autre version de l\'appli.');
    return verifier(contenu);
  }

  // Pour relire les données du téléphone ou d'une sauvegarde.
  function estValide(plan) {
    try {
      verifier(plan);
      return true;
    } catch (erreur) {
      return false;
    }
  }

  function changementValide(c) {
    return estObjet(c)
      && typeof c.id === 'string' && c.id !== ''
      && (absent(c.date) || dateValide(c.date))
      && (absent(c.etat) || c.etat === 'faite' || c.etat === 'passee')
      && (absent(c.sortieId) || typeof c.sortieId === 'string')
      && (absent(c.activiteId) || typeof c.activiteId === 'string')
      && (absent(c.refus) || (Array.isArray(c.refus) && c.refus.every((r) => typeof r === 'string')));
  }

  // --- Lire le plan ---

  // Toutes les séances, avec les changements. « date » est le jour actuel, « jourPrevu » celui du plan.
  function listerSeances(plan, changements) {
    if (!plan) return [];
    const parId = new Map(changements.map((c) => [c.id, c]));
    return plan.semaines.flatMap((semaine) => semaine.seances.map((s) => {
      const c = parId.get(s.id) || {};
      return {
        ...s, semaine: semaine.debut, jourPrevu: s.date, date: c.date || s.date,
        etat: c.etat || null, sortieId: c.sortieId || null, activiteId: c.activiteId || null, refus: c.refus || []
      };
    })).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  function resumer(s) {
    return [
      s.dureeMin ? s.dureeMin + ' min' : null,
      s.distanceKm ? formaterKm(s.distanceKm) : null,
      s.fcMax ? 'FC max ' + s.fcMax : null,
      s.facultative ? 'facultative' : null
    ].filter(Boolean).join(' · ');
  }

  // Les séances exigeantes placées le même jour, ou deux jours de suite.
  function trouverEnchainements(seances) {
    const dures = seances.filter((s) => GENRES_ESPACES.includes(s.genre) && s.etat !== 'passee');
    return dures.slice(1).map((s, i) => [dures[i], s]).filter(([a, b]) => Outils.ecartJours(a.date, b.date) <= 1);
  }

  // Pour chaque séance de course sans réponse : la sortie du même jour la plus proche.
  // Une sortie n'est proposée qu'une fois. Renvoie une Map : id de la séance → sortie.
  function proposerSorties(seances, sorties) {
    const prises = new Set(seances.map((s) => s.sortieId).filter(Boolean));
    const propositions = new Map();
    const ecart = (seance, sortie) => {
      if (seance.dureeMin && sortie.dureeSec) return Math.abs(sortie.dureeSec / 60 - seance.dureeMin) / seance.dureeMin;
      if (seance.distanceKm && sortie.distanceKm) return Math.abs(sortie.distanceKm - seance.distanceKm) / seance.distanceKm;
      return 1;
    };
    seances.filter((s) => !s.etat && GENRES_COURUS.includes(s.genre)).forEach((seance) => {
      const choix = sorties
        .filter((s) => s.date === seance.date && !prises.has(s.id) && !seance.refus.includes(s.id))
        .sort((a, b) => ecart(seance, a) - ecart(seance, b))[0];
      if (!choix) return;
      prises.add(choix.id);
      propositions.set(seance.id, choix);
    });
    return propositions;
  }

  const convient = (genre, type) => (genre === 'velo' ? Activites.estVelo(type) : !GENRES_COURUS.includes(genre) && Activites.estRenforcement(type));

  // L'activité Garmin de chaque séance qui n'est pas une course : celle confirmée, sinon la durée la plus proche le même jour.
  // Une activité ne sert qu'une fois. Renvoie une Map : id de la séance → activité.
  function associerActivites(seances, activites) {
    const parId = new Map(activites.map((a) => [a.id, a]));
    const parJour = new Map();
    activites.forEach((a) => parJour.set(a.date, [...(parJour.get(a.date) || []), a]));
    const liens = new Map(seances.filter((s) => parId.has(s.activiteId)).map((s) => [s.id, parId.get(s.activiteId)]));
    const prises = new Set([...liens.values()].map((a) => a.id));
    const ecart = (s, a) => (s.dureeMin && a.dureeSec ? Math.abs(a.dureeSec / 60 - s.dureeMin) : 100000);
    seances.filter((s) => s.etat !== 'passee' && !liens.has(s.id))
      .flatMap((s) => (parJour.get(s.date) || []).filter((a) => convient(s.genre, a.type) && !s.refus.includes(a.id)).map((a) => ({ s, a, ecart: ecart(s, a) })))
      .sort((x, y) => x.ecart - y.ecart || (y.s.etat === 'faite') - (x.s.etat === 'faite'))
      .forEach(({ s, a }) => {
        if (liens.has(s.id) || prises.has(a.id)) return;
        liens.set(s.id, a);
        prises.add(a.id);
      });
    return liens;
  }

  // « C'était ta séance ? » : pour chaque séance sans réponse, la course ou l'activité Garmin qui lui ressemble.
  function proposerFaites(seances, { sorties, activites }) {
    const activitesTrouvees = associerActivites(seances, activites);
    return new Map([
      ...proposerSorties(seances, sorties),
      ...seances.filter((s) => !s.etat && activitesTrouvees.has(s.id)).map((s) => [s.id, activitesTrouvees.get(s.id)])
    ]);
  }

  // De quoi garder, dans une adaptation, la course ou l'activité faite.
  const lier = (faite) => (!faite ? {} : Activites.estCourse(faite.type) ? { sortieId: faite.id } : { activiteId: faite.id });

  // --- Adapter ---

  // Une adaptation : { seanceId, action, date, sortieId, activiteId }. Un futur chat pourra en proposer sous cette même forme.
  //   deplacer  vers « date », dans la même semaine
  //   passer    la séance est sautée
  //   faire     la séance est faite, avec « sortieId » ou « activiteId » si on sait laquelle
  //   refuser   cette course ou cette activité n'est pas la séance
  //   remettre  plus faite ni sautée, mais le jour choisi reste
  //   retablir  comme dans le plan d'origine
  // Renvoie la nouvelle liste de changements, sans modifier l'ancienne.
  function adapter(plan, changements, adaptation) {
    const { seanceId, action, date, sortieId, activiteId } = estObjet(adaptation) ? adaptation : {};
    const seance = listerSeances(plan, changements).find((s) => s.id === seanceId);
    if (!seance) throw new Error('Cette séance n\'existe plus dans le plan.');
    if (!ACTIONS.includes(action)) throw new Error('Ce changement n\'est pas possible.');
    const autres = changements.filter((c) => c.id !== seanceId);
    if (action === 'retablir') return autres;

    const c = { ...(changements.find((x) => x.id === seanceId) || { id: seanceId }) };
    if (action === 'deplacer') {
      if (!dateValide(date) || Outils.lundiDe(date) !== seance.semaine) throw new Error('Choisis un jour de la même semaine.');
      if (date === seance.jourPrevu) delete c.date;
      else c.date = date;
    } else if (action === 'refuser') {
      const refusee = sortieId || activiteId;
      if (typeof refusee !== 'string') throw new Error('Cette activité n\'existe plus.');
      c.refus = [...new Set([...(c.refus || []), refusee])];
    } else {
      delete c.etat;
      delete c.sortieId;
      delete c.activiteId;
      if (action === 'passer') c.etat = 'passee';
      if (action === 'faire') {
        c.etat = 'faite';
        if (typeof sortieId === 'string') c.sortieId = sortieId;
        else if (typeof activiteId === 'string') c.activiteId = activiteId;
      }
    }
    return Object.keys(c).length > 1 ? [...autres, c] : autres;
  }

  // --- Remplacer ---

  // Un nouveau plan remplace ce qui reste à faire. Les séances passées et celles déjà faites sont gardées.
  function remplacer(ancien, changements, nouveau, aujourdhui) {
    if (!ancien) return { plan: nouveau, changements: [] };
    const memes = (a, b) => a.id === b.id && a.jourPrevu === b.jourPrevu && a.genre === b.genre;
    const avant = listerSeances(ancien, changements);
    const gardees = avant.filter((s) => s.date < aujourdhui || s.etat === 'faite');
    const aUnPasse = avant.some((s) => s.date < aujourdhui);

    // Une séance identique dans les deux plans garde son déplacement.
    const reprises = changements.filter((c) => !gardees.some((g) => g.id === c.id)
      && listerSeances(nouveau, []).some((n) => avant.some((a) => a.id === c.id && memes(a, n))));
    const nouvelles = listerSeances(nouveau, reprises).filter((n) => (n.date >= aujourdhui || !aUnPasse)
      && !gardees.some((g) => memes(g, n) || (g.jourPrevu >= aujourdhui && g.jourPrevu === n.jourPrevu && g.genre === n.genre)));

    // Deux plans différents peuvent utiliser les mêmes identifiants.
    const pris = new Set([...nouvelles, ...gardees].map((s) => s.id));
    const nouveauxIds = new Map();
    gardees.filter((g) => nouvelles.some((n) => n.id === g.id)).forEach((g) => {
      const base = g.id.replace(/^avant-\d+-/, '').slice(0, 80);
      let n = 1;
      while (pris.has('avant-' + n + '-' + base)) n++;
      nouveauxIds.set(g.id, 'avant-' + n + '-' + base);
      pris.add('avant-' + n + '-' + base);
    });
    const renommer = (id) => nouveauxIds.get(id) || id;

    const semaines = new Map();
    const ajouterSemaine = ({ debut, phase, allegee }) => semaines.set(debut, { debut, phase, allegee, seances: [] });
    const finie = (semaine) => Outils.decalerDate(semaine.debut, 6) < aujourdhui;
    ancien.semaines.filter((s) => finie(s) || gardees.some((g) => g.semaine === s.debut)).forEach(ajouterSemaine);
    nouveau.semaines.filter((s) => !finie(s) || !aUnPasse).forEach(ajouterSemaine);
    const ranger = (plan, seances, nommer) => plan.semaines.forEach((semaine) => semaine.seances.forEach((s) => {
      if (seances.some((x) => x.id === s.id)) semaines.get(semaine.debut).seances.push({ ...s, id: nommer(s.id) });
    }));
    ranger(ancien, gardees, renommer);
    ranger(nouveau, nouvelles, (id) => id);

    return {
      plan: { nom: nouveau.nom, course: nouveau.course, semaines: [...semaines.values()].sort((a, b) => (a.debut < b.debut ? -1 : 1)) },
      changements: [
        ...changements.filter((c) => gardees.some((g) => g.id === c.id)).map((c) => ({ ...c, id: renommer(c.id) })),
        ...reprises.filter((c) => nouvelles.some((n) => n.id === c.id))
      ]
    };
  }

  // Vrai si importer ce plan ne changerait rien.
  function estDejaLa(ancien, changements, nouveau, aujourdhui) {
    if (!ancien) return false;
    const enTexte = (plan) => JSON.stringify([plan.nom, plan.course, plan.semaines.map((s) => [
      s.debut, s.phase, s.allegee, [...s.seances].sort((a, b) => (a.id < b.id ? -1 : 1))
    ])]);
    return enTexte(remplacer(ancien, changements, nouveau, aujourdhui).plan) === enTexte(ancien);
  }

  return {
    GENRES, GENRES_COURUS, verifierFichier, estDejaLa, estValide, changementValide, listerSeances, resumer, formaterKm,
    trouverEnchainements, proposerSorties, associerActivites, proposerFaites, lier, adapter, remplacer
  };
})();
