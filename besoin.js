// Le besoin estimé en calories, jour par jour. Pas d'IA : les mêmes données donnent toujours les mêmes chiffres.
// Ces fonctions ne lisent et n'enregistrent rien. Les formules, leurs sources et leurs limites : voir RETOURS.md, étape 14.
const Besoin = (() => {
  const REGLAGES = {
    // Base : Mifflin-St Jeor, 1990
    parKg: 10, parCm: 6.25, parAn: 5, homme: 5, femme: -161,
    activite: { assis: 1.4, mixte: 1.55, physique: 1.7 }, // la journée, sans le sport

    // Sport, en kcal par kg
    courseParKm: 0.9,
    marcheParKm: 0.5,
    renfoParHeure: 3,           // renforcement et gainage, sans donnée de Garmin
    veloParHeure: 5,            // vélo du plan, sans donnée de Garmin : effort léger, repos déjà déduit
    marcheKmParHeure: 5,        // pour une marche sans distance ni calories
    allureSec: 390,             // par km, pour une séance sans distance, si aucune course récente n'en donne une
    allureJours: 42,            // sinon : allure médiane des courses de cette période
    allureMinimum: 3,           //   s'il y en a au moins autant
    partLegere: 2 / 3,          // version légère dont le texte ne donne pas une durée claire

    fourchette: 0.1,            // ± 10 %
    arrondi: 50,

    // Repères, en grammes par kg
    glucides: [3, 5],
    glucidesHauts: [5, 7],      // qualité, sortie longue, test, course, et certaines veilles
    proteines: [1.4, 1.8],
    longueKm: 12                // au-dessus : la veille compte aussi
  };

  const SEXES = { homme: 'Homme', femme: 'Femme' };
  const ACTIVITES = { assis: 'Surtout assis', mixte: 'Debout ou mixte', physique: 'Physique' };
  const LIMITES = { tailleCm: [100, 250], age: [10, 110], kg: [30, 300] };
  const GENRES_EXIGEANTS = ['qualite', 'longue', 'test', 'course'];
  const MARCHES = ['walking', 'casual_walking', 'speed_walking', 'indoor_walking', 'treadmill_walking'];
  const RANDONNEES = ['hiking', 'rucking', 'snow_shoe', 'snowshoeing'];
  const parHeure = (genre) => (genre === 'velo' ? REGLAGES.veloParHeure : REGLAGES.renfoParHeure);
  const NOMS = {
    footing: 'ton footing', qualite: 'ta séance de qualité', longue: 'ta sortie longue', test: 'ton test', course: 'ta course',
    renfo: 'ton renforcement', gainage: 'ton gainage', velo: 'ton vélo', libre: 'ta course à pied'
  };

  const existe = (v) => v !== null && v !== undefined;
  const entre = (v, [min, max]) => Number.isFinite(v) && v >= min && v <= max;

  // --- Profil et poids ---

  function calculerAge(naissance, date) {
    const annees = Number(date.slice(0, 4)) - Number(naissance.slice(0, 4));
    return date.slice(5) < naissance.slice(5) ? annees - 1 : annees;
  }

  const profilComplet = (p) => Boolean(p && p.sexe && p.dateNaissance && p.tailleCm && p.activite);

  // La dernière pesée connue ce jour-là. Avant la première pesée : la première.
  function trouverPoids(pesees, date) {
    const triees = [...pesees].sort((a, b) => (a.date < b.date ? -1 : 1));
    return triees.filter((p) => p.date <= date).pop() || triees[0] || null;
  }

  const calculerRepos = (profil, kg, date) => REGLAGES.parKg * kg + REGLAGES.parCm * profil.tailleCm
    - REGLAGES.parAn * calculerAge(profil.dateNaissance, date) + REGLAGES[profil.sexe];

  // --- Séances ---

  // « 25 min, avec de la marche » donne 25 min. « 4 x 2 min » ou deux durées : pas assez clair, on ne devine pas.
  function lireLegere(texte) {
    if (/\d\s*[x×]\s*\d/i.test(texte)) return null;
    const durees = [...texte.matchAll(/(?:(\d+)\s*h\s*(\d{1,2})?(?!\p{L})|(\d+)\s*min(?:utes?)?(?!\p{L}))/giu)];
    const distances = [...texte.matchAll(/(\d+(?:[.,]\d+)?)\s*km/gi)];
    if (durees.length === 1) {
      const [, h, m, minutes] = durees[0];
      return { min: minutes ? Number(minutes) : Number(h) * 60 + Number(m || 0), km: null };
    }
    return !durees.length && distances.length === 1 ? { min: null, km: Number(distances[0][1].replace(',', '.')) } : null;
  }

  // La durée et la distance d'une séance du plan. « version » : absente, 'legere' ou 'facile' (voir coach.js).
  function mesurer(s, version, allure) {
    let min = s.dureeMin;
    let km = s.distanceKm;
    if (version === 'facile') {
      const facile = Coach.SEUILS.footingFacileMin;
      min = Math.min(min || facile, facile);
      km = Math.min(min * 60 / allure, km || Infinity);
    } else if (version === 'legere') {
      const lue = lireLegere(s.legere);
      if (lue) ({ min, km } = lue);
      else {
        min = min && min * REGLAGES.partLegere;
        km = km && km * REGLAGES.partLegere;
      }
    }
    const estime = !km && Boolean(min);
    if (estime) km = min * 60 / allure;
    return { min: min ? Math.round(min) : null, km: km || null, estime };
  }

  // Prépare tout une seule fois, pour répondre vite jour par jour. « donnees » : ce que renvoie Stockage.lire().
  function preparer(donnees, aujourdhui) {
    const seances = Plan.listerSeances(donnees.plan, donnees.changements);
    const proposees = Plan.proposerSorties(seances, donnees.sorties);
    const associees = Plan.associerActivites(seances, donnees.activites); // confirmées ou non : jamais comptées deux fois
    const ranger = (liste) => {
      const parJour = new Map();
      liste.forEach((e) => parJour.set(e.date, [...(parJour.get(e.date) || []), e]));
      return (date) => parJour.get(date) || [];
    };
    const seancesDu = ranger(seances);
    const sortiesDu = ranger(donnees.sorties);
    const activitesDu = ranger(donnees.activites);
    const chiffrees = donnees.sorties.filter((s) => s.distanceKm > 0 && s.dureeSec > 0);
    const allures = new Map();

    function trouverAllure(date) {
      const fin = date < aujourdhui ? date : aujourdhui;
      if (!allures.has(fin)) {
        const debut = Outils.decalerDate(fin, -REGLAGES.allureJours);
        const recentes = chiffrees.filter((s) => s.date > debut && s.date <= fin).map((s) => s.dureeSec / s.distanceKm);
        allures.set(fin, recentes.length >= REGLAGES.allureMinimum ? Coach.mediane(recentes) : REGLAGES.allureSec);
      }
      return allures.get(fin);
    }

    // Ce que devient chaque séance du jour, après l'avis du coach et le choix de Vincent. Une séance absente est annulée.
    function trouverVersions(date, duJour) {
      const point = donnees.points.find((p) => p.date === date) || {};
      const decision = Coach.decider({ ...donnees, date, seances: duJour });
      const choix = Coach.choixActif({ choix: point.choix, decision: { cle: Coach.ecrireCle(decision) } });
      if (choix === 'repos') return new Map();
      if (choix === 'prevue') return new Map(duJour.map((s) => [s.id, undefined]));
      const retenues = choix === 'legere' && decision.couleur === 'vert' ? duJour.map((s) => Coach.alleger(s, false)) : decision.seances;
      return new Map(retenues.map((s) => [s.id, s.version]));
    }

    // Le sport du jour, sans jamais compter deux fois la même séance :
    //   { nom, texte, genre, faite, legere, km, min, sport, calculer(kg, repos) → kcal ou null si on ne sait pas }
    function listerSport(date) {
      const allure = trouverAllure(date);
      const duJour = seancesDu(date).filter((s) => s.etat !== 'passee');
      const sorties = date <= aujourdhui ? sortiesDu(date) : [];
      const activites = date <= aujourdhui ? activitesDu(date) : [];
      const liees = new Map();     // sortie ou activité → séance qu'elle remplace
      const remplacees = new Set();
      const lier = (seance, faite) => {
        if (faite) liees.set(faite.id, seance);
        remplacees.add(seance.id);
      };
      const toutes = new Set(donnees.sorties.map((s) => s.id));
      duJour.filter((s) => Plan.GENRES_COURUS.includes(s.genre)).forEach((s) => {
        if (s.sortieId && toutes.has(s.sortieId)) lier(s, sorties.find((x) => x.id === s.sortieId));
        else if (proposees.has(s.id)) lier(s, proposees.get(s.id));
      });
      seances.filter((s) => associees.has(s.id)).forEach((s) => liees.set(associees.get(s.id).id, s));
      seances.filter((s) => s.sortieId && s.date !== date).forEach((s) => { // faite un autre jour que prévu
        if (sorties.some((x) => x.id === s.sortieId)) liees.set(s.sortieId, s);
      });
      duJour.filter((s) => s.etat === 'faite' && !remplacees.has(s.id)).concat(duJour.filter((s) => s.etat !== 'faite')).forEach((s) => {
        if (remplacees.has(s.id)) return;
        if (!Plan.GENRES_COURUS.includes(s.genre)) {
          if (associees.has(s.id)) remplacees.add(s.id);
          return;
        }
        if (s.etat !== 'faite') return;
        const choix = sorties.filter((x) => !liees.has(x.id) && !s.refus.includes(x.id));
        const ecart = (x) => Math.abs((x.dureeSec || 0) / 60 - (s.dureeMin || 0));
        if (choix.length) lier(s, choix.sort((a, b) => ecart(a) - ecart(b))[0]);
      });

      const restantes = duJour.filter((s) => !remplacees.has(s.id) && (s.etat === 'faite' || date >= aujourdhui));
      const versions = restantes.length && date <= aujourdhui ? trouverVersions(date, duJour) : null;
      return [
        ...sorties.map((s) => decrireSortie(s, liees.get(s.id), allure)),
        ...activites.map((a) => decrireActivite(a, liees.get(a.id))),
        // Une séance notée « faite » compte, même si le coach avait dit autre chose.
        ...restantes.filter((s) => !versions || versions.has(s.id) || s.etat === 'faite')
          .map((s) => decrireSeance(s, versions ? versions.get(s.id) : undefined, allure))
      ];
    }

    const sportDuJour = new Map();
    function sportDu(date) {
      if (!sportDuJour.has(date)) sportDuJour.set(date, listerSport(date));
      return sportDuJour.get(date);
    }

    // Une séance qui demande plus de glucides le jour même, et parfois la veille.
    const estExigeante = (e) => (GENRES_EXIGEANTS.includes(e.genre) && !(e.legere && e.genre === 'longue')) || e.km > REGLAGES.longueKm && e.courue;
    const comptePourLaVeille = (e) => ['test', 'course'].includes(e.genre) || (e.courue && e.km > REGLAGES.longueKm);

    // Tout ce que Foulée sait dire d'un jour. « besoin » est null sans profil complet ou sans poids.
    function jour(date) {
      const sport = sportDu(date);
      const pesee = trouverPoids(donnees.pesees, date);
      const kg = pesee ? pesee.kg : null;
      const lendemain = sportDu(Outils.decalerDate(date, 1)).find(comptePourLaVeille) || null;
      const exigeante = sport.find(estExigeante) || null;
      const resultat = { date, kg, lendemain, exigeante, jourDeSport: sport.some((e) => e.sport), sport, besoin: null, glucides: null, proteines: null };
      if (!kg) return resultat;
      const enGrammes = ([bas, haut]) => ({ bas: Math.round(bas * kg / 5) * 5, haut: Math.round(haut * kg / 5) * 5 });
      resultat.glucides = enGrammes(exigeante || lendemain ? REGLAGES.glucidesHauts : REGLAGES.glucides);
      resultat.proteines = enGrammes(REGLAGES.proteines);
      if (!profilComplet(donnees.profil) || donnees.profil.dateNaissance > date) return resultat;

      const repos = calculerRepos(donnees.profil, kg, date);
      const base = repos * REGLAGES.activite[donnees.profil.activite];
      const detail = sport.map((e) => ({ ...e, kcal: e.calculer(kg, repos) }));
      const total = base + detail.reduce((somme, e) => somme + (e.kcal || 0), 0);
      const arrondir = (v) => Math.round(v / REGLAGES.arrondi) * REGLAGES.arrondi;
      resultat.besoin = {
        repos, base, sport: detail, total,
        bas: arrondir(total * (1 - REGLAGES.fourchette)), haut: arrondir(total * (1 + REGLAGES.fourchette))
      };
      return resultat;
    }

    return { jour };
  }

  const ecrireKm = (km) => Plan.formaterKm(km);
  const quantifier = (texte) => (texte ? ' de ' + texte : '');

  function decrireSortie(s, seance, allure) {
    const genre = seance ? seance.genre : 'libre';
    const km = s.distanceKm || (s.dureeSec ? s.dureeSec / allure : null);
    return {
      nom: NOMS[genre], genre, faite: true, legere: false, courue: true, sport: true, km, min: s.dureeSec ? Math.round(s.dureeSec / 60) : null,
      texte: NOMS[genre] + quantifier(s.distanceKm ? ecrireKm(s.distanceKm) : s.dureeSec ? Activites.formaterHeures(s.dureeSec) : ''),
      calculer: (kg) => (km ? REGLAGES.courseParKm * kg * km : null)
    };
  }

  function decrireActivite(a, seance) {
    const type = Activites.simplifier(a.type);
    const marche = MARCHES.includes(type);
    const randonnee = RANDONNEES.includes(type);
    const genre = seance ? seance.genre : Activites.estRenforcement(type) ? 'renfo' : 'autre';
    const nom = seance ? NOMS[genre] : marche ? 'ta marche' : randonnee ? 'ta randonnée' : type === 'strength_training' ? NOMS.renfo
      : Activites.estVelo(type) ? NOMS.velo : 'ton activité « ' + Activites.nom(a.type) + ' »';
    const heures = (a.dureeSec || 0) / 3600;
    return {
      nom, genre, faite: true, legere: false, courue: false, sport: !marche, km: a.distanceKm || null, min: a.dureeSec ? Math.round(a.dureeSec / 60) : null,
      texte: nom + quantifier(a.distanceKm ? ecrireKm(a.distanceKm) : a.dureeSec ? Activites.formaterHeures(a.dureeSec) : ''),
      calculer(kg, repos) {
        if ((marche || randonnee) && a.distanceKm) return REGLAGES.marcheParKm * kg * a.distanceKm;
        // Garmin compte aussi ce que le corps dépense au repos. Cette part est déjà dans la base.
        if (a.calories) return Math.max(0, a.calories - repos / 24 * heures);
        if (['renfo', 'gainage', 'velo'].includes(genre)) return heures ? parHeure(genre) * kg * heures : null;
        if (marche || randonnee) return heures ? REGLAGES.marcheParKm * kg * heures * REGLAGES.marcheKmParHeure : null;
        return null;
      }
    };
  }

  function decrireSeance(s, version, allure) {
    const courue = Plan.GENRES_COURUS.includes(s.genre);
    const genre = version === 'facile' ? 'footing' : s.genre;
    const { min, km, estime } = mesurer(s, version, allure);
    const quantite = min ? min + ' min' : km && courue ? ecrireKm(km) : '';
    return {
      nom: NOMS[genre], genre, faite: s.etat === 'faite', legere: Boolean(version), courue, sport: true, estime: courue && estime,
      km: courue ? km : null, min, texte: NOMS[genre] + quantifier(quantite) + (version ? ', en version légère' : ''),
      calculer: (kg) => (courue ? (km ? REGLAGES.courseParKm * kg * km : null) : min ? parHeure(s.genre) * kg * min / 60 : null)
    };
  }

  const ecrireFourchette = ({ bas, haut }, unite) => bas.toLocaleString('fr-FR') + ' à ' + haut.toLocaleString('fr-FR') + ' ' + unite;
  const enListe = (mots) => (mots.length < 2 ? mots.join('') : mots.slice(0, -1).join(', ') + ' et ' + mots[mots.length - 1]);
  const decrireSport = (sport) => enListe(sport.map((e) => e.texte));

  // --- Vérification ---

  function dateValide(texte) {
    if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
    const d = new Date(texte + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
  }

  // Chaque information du profil peut manquer.
  const TESTS = {
    sexe: (v) => typeof v === 'string' && Object.hasOwn(SEXES, v),
    dateNaissance: (v) => dateValide(v) && v >= '1900-01-01',
    tailleCm: (v) => Number.isInteger(v) && entre(v, LIMITES.tailleCm),
    activite: (v) => typeof v === 'string' && Object.hasOwn(ACTIVITES, v)
  };
  const profilValide = (p) => p === null || (typeof p === 'object' && !Array.isArray(p) && Object.entries(TESTS).every(([nom, test]) => !existe(p[nom]) || test(p[nom])));
  const ageValide = (naissance, date) => naissance <= date && entre(calculerAge(naissance, date), LIMITES.age);
  const kgValide = (kg) => entre(kg, LIMITES.kg);
  const peseeValide = (p) => typeof p === 'object' && p !== null && dateValide(p.date) && kgValide(p.kg);

  return {
    REGLAGES, SEXES, ACTIVITES, LIMITES, TESTS, calculerAge, profilComplet, trouverPoids, calculerRepos, lireLegere, preparer,
    ecrireFourchette, decrireSport, dateValide, profilValide, ageValide, kgValide, peseeValide
  };
})();
