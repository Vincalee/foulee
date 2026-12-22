// Les calculs de l'écran Progrès. Pas d'IA : les mêmes données donnent toujours les mêmes chiffres.
// Ces fonctions ne lisent et n'enregistrent rien. L'affichage est dans progres-ecran.js.
// « donnees » : ce que renvoie Stockage.lire(). « date » : aujourd'hui.
const Progres = (() => {
  const SEUILS = {
    // Temps estimé, d'après un effort de référence
    puissance: 1.06,            // temps × (distance visée ÷ distance courue) ^ 1,06
    marge: 0.02,                // ± 2 %
    margeLoin: 0.05,            // ± 5 % si la distance visée est bien plus longue
    rapportLoin: 2.5,           // à partir de ce rapport de distances
    referenceJours: 12 * 7,     // un effort plus ancien ne compte plus
    referenceKm: 3,             // distance minimale d'une course dure
    referenceEffort: 9,         // effort minimal d'une course dure
    testKm: 1,                  // distance minimale d'un test ou d'une course officielle

    // Temps estimé, d'après les footings
    footingsJours: 6 * 7,
    footingsMinimum: 3,
    gainRapide: 65,             // l'allure sur 10 km est plus rapide que le footing
    gainLent: 35,               //   de 35 à 65 secondes par km

    // Dans tous les cas : pas de temps si la plus longue sortie récente est trop courte
    longueJours: 8 * 7,
    longuePart: 0.5,            // part de la distance visée

    // Allure à une fréquence cardiaque donnée
    allureKm: 3,
    fcSous: 2,
    fcSur: 4,
    tendanceCourses: 5,         // médiane des 5 dernières
    tendanceMinimum: 3,         // pas de tendance avant

    // Kilomètres par semaine
    semainesPassees: 8,
    semainesAVenir: 4,
    moyenneSemaines: 4
  };

  const chiffree = (s) => s.distanceKm > 0 && s.dureeSec > 0;
  const parDate = (a, b) => (a.date + (a.heure || '') < b.date + (b.heure || '') ? -1 : 1);
  // Les sorties des « jours » derniers jours, aujourd'hui compris.
  const recentes = (sorties, date, jours) => sorties.filter((s) => s.date > Outils.decalerDate(date, -jours) && s.date <= date);

  // --- Allure à une fréquence donnée ---

  // Un point par course de la bande cardio, de la plus ancienne à la plus récente.
  function listerAllures(sorties, fc) {
    const points = sorties
      .filter((s) => chiffree(s) && s.distanceKm >= SEUILS.allureKm && s.fcMoyenne >= fc - SEUILS.fcSous && s.fcMoyenne <= fc + SEUILS.fcSur)
      .sort(parDate)
      .map((s) => ({ id: s.id, date: s.date, distanceKm: s.distanceKm, dureeSec: s.dureeSec, fcMoyenne: s.fcMoyenne, allure: s.dureeSec / s.distanceKm }));
    return points.map((p, i) => ({
      ...p,
      tendance: i + 1 < SEUILS.tendanceMinimum ? null
        : Coach.mediane(points.slice(Math.max(0, i + 1 - SEUILS.tendanceCourses), i + 1).map((x) => x.allure))
    }));
  }

  // L'allure actuelle en footing : { allure, nombre }. « allure » est null s'il n'y a pas assez de courses.
  function allureActuelle(sorties, date, fc) {
    const points = listerAllures(recentes(sorties, date, SEUILS.footingsJours), fc);
    const dernieres = points.slice(-SEUILS.tendanceCourses);
    return { nombre: points.length, allure: points.length < SEUILS.footingsMinimum ? null : Coach.mediane(dernieres.map((p) => p.allure)) };
  }

  // --- Temps estimé ---

  const convertir = (sec, km, distance) => sec * (distance / km) ** SEUILS.puissance;

  function seancesReliees(donnees, genre) {
    return Plan.listerSeances(donnees.plan, donnees.changements)
      .filter((s) => s.genre === genre && s.etat === 'faite' && s.sortieId);
  }

  // Un test fait avec un échauffement : il faut la distance et le temps du test seul. Renvoie { sortie, seance } ou null.
  function testAPreciser(donnees, date) {
    const sorties = recentes(donnees.sorties, date, SEUILS.referenceJours);
    return seancesReliees(donnees, 'test')
      .map((seance) => ({ seance, sortie: sorties.find((s) => s.id === seance.sortieId) }))
      .filter(({ sortie }) => sortie && !sortie.test)
      .sort((a, b) => parDate(b.sortie, a.sortie))[0] || null;
  }

  // Les efforts récents à fond. Le meilleur est celui qui donne le temps le plus rapide sur la distance visée.
  function trouverReference(donnees, date, distance) {
    const ids = (genre) => new Set(seancesReliees(donnees, genre).map((s) => s.sortieId));
    const tests = ids('test');
    const courses = ids('course');
    const resultats = new Map(donnees.objectifs
      .filter((o) => o.termine && o.termine.issue === 'courue' && o.termine.sortieId && o.termine.tempsSec)
      .map((o) => [o.termine.sortieId, { distanceKm: o.distanceKm, dureeSec: o.termine.tempsSec }]));

    return recentes(donnees.sorties, date, SEUILS.referenceJours).map((sortie) => {
      const seul = sortie.test || resultats.get(sortie.id);
      const mesure = seul || sortie;
      let genre = null;
      if (tests.has(sortie.id)) genre = seul ? 'test' : null; // sans précision, l'échauffement fausserait tout
      else if (courses.has(sortie.id) || resultats.has(sortie.id)) genre = 'course';
      else if (sortie.test) genre = 'test'; // précisé un jour, même si le plan a changé depuis
      else if (sortie.effort >= SEUILS.referenceEffort && sortie.distanceKm >= SEUILS.referenceKm) genre = 'effort';
      if (!genre || !chiffree(mesure) || mesure.distanceKm < SEUILS.testKm) return null;
      return { genre, sortie, distanceKm: mesure.distanceKm, dureeSec: mesure.dureeSec, temps: convertir(mesure.dureeSec, mesure.distanceKm, distance) };
    }).filter(Boolean).sort((a, b) => a.temps - b.temps)[0] || null;
  }

  // Renvoie toujours { etat, douleur }, avec « bas » et « haut » en secondes si un temps est possible.
  //   reference : d'après un effort      footings : d'après les footings
  //   court : sorties trop courtes       manque : pas assez de données
  function estimer(donnees, date, distance, fc) {
    const douleur = Coach.listerDouleurs(donnees, Outils.decalerDate(date, -Coach.SEUILS.prudenceJours), date).length > 0;
    const plusLongue = Math.max(0, ...recentes(donnees.sorties, date, SEUILS.longueJours).map((s) => s.distanceKm || 0));
    if (!plusLongue) return { etat: 'manque', raison: 'courses', douleur };
    if (plusLongue < distance * SEUILS.longuePart) return { etat: 'court', plusLongue, minimum: distance * SEUILS.longuePart, douleur };

    const reference = trouverReference(donnees, date, distance);
    if (reference) {
      const marge = distance / reference.distanceKm > SEUILS.rapportLoin ? SEUILS.margeLoin : SEUILS.marge;
      return { etat: 'reference', reference, bas: reference.temps * (1 - marge), haut: reference.temps * (1 + marge), douleur };
    }
    if (!fc) return { etat: 'manque', raison: 'objectif', douleur };
    const { allure, nombre } = allureActuelle(donnees.sorties, date, fc);
    if (allure === null) return { etat: 'manque', raison: 'footings', nombre, douleur };
    return {
      etat: 'footings', allure, nombre: Math.min(nombre, SEUILS.tendanceCourses), douleur,
      bas: convertir(10 * (allure - SEUILS.gainRapide), 10, distance),
      haut: convertir(10 * (allure - SEUILS.gainLent), 10, distance)
    };
  }

  // --- Kilomètres par semaine ---

  const additionner = (sorties) => sorties.reduce((total, s) => total + (s.distanceKm || 0), 0);

  // Pour estimer les séances sans distance. Sans objectif d'allure, on prend toutes les courses récentes.
  function allurePourEstimer(donnees, date, fc) {
    const { allure } = fc ? allureActuelle(donnees.sorties, date, fc) : { allure: null };
    if (allure !== null) return allure;
    const dernieres = recentes(donnees.sorties, date, SEUILS.footingsJours).filter(chiffree).sort(parDate).slice(-SEUILS.tendanceCourses);
    return dernieres.length ? Coach.mediane(dernieres.map((s) => s.dureeSec / s.distanceKm)) : null;
  }

  // « prevu » est null si le plan ne parle pas de cette semaine.
  function listerSemaines(donnees, date, fc) {
    const allure = allurePourEstimer(donnees, date, fc);
    const actuelle = Outils.lundiDe(date);
    const seances = Plan.listerSeances(donnees.plan, donnees.changements)
      .filter((s) => Plan.GENRES_COURUS.includes(s.genre) && !s.facultative && s.etat !== 'passee');
    const semaines = [];
    for (let i = -SEUILS.semainesPassees; i <= SEUILS.semainesAVenir; i++) {
      const debut = Outils.decalerDate(actuelle, 7 * i);
      const fin = Outils.decalerDate(debut, 6);
      const sorties = donnees.sorties.filter((s) => s.date >= debut && s.date <= fin && s.date <= date).sort(parDate);
      const semaine = { debut, actuelle: i === 0, aVenir: i > 0, couru: additionner(sorties), sorties, prevu: null, estime: false, inconnues: 0 };
      if (donnees.plan && donnees.plan.semaines.some((s) => s.debut === debut)) {
        semaine.prevu = 0;
        seances.filter((s) => s.semaine === debut).forEach((s) => {
          if (s.distanceKm) semaine.prevu += s.distanceKm;
          else if (s.dureeMin && allure) {
            semaine.prevu += (s.dureeMin * 60) / allure;
            semaine.estime = true;
          } else semaine.inconnues++;
        });
      }
      semaines.push(semaine);
    }
    return semaines;
  }

  // --- Repères ---

  function calculerReperes(donnees, date) {
    const plusLongue = (sorties) => sorties.filter((s) => s.distanceKm).sort((a, b) => b.distanceKm - a.distanceKm || parDate(b, a))[0] || null;
    const lundi = Outils.lundiDe(date);
    const debut = Outils.decalerDate(lundi, -7 * SEUILS.moyenneSemaines);
    return {
      plusLongue: plusLongue(donnees.sorties),
      plusLongueRecente: plusLongue(recentes(donnees.sorties, date, SEUILS.longueJours)),
      moyenne: additionner(donnees.sorties.filter((s) => s.date >= debut && s.date < lundi)) / SEUILS.moyenneSemaines,
      sansDouleur: Coach.coursesDepuisDouleur({ ...donnees, date }) // null s'il n'y a rien à surveiller
    };
  }

  return { SEUILS, listerAllures, allureActuelle, testAPreciser, trouverReference, estimer, listerSemaines, calculerReperes };
})();
