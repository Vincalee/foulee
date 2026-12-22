// Les calculs de « Mes tendances » : jours complets, moyennes et poids. Ces fonctions n'enregistrent et n'affichent rien.
const Tendances = (() => {
  const REGLAGES = {
    joursMinimum: 3,      // jours complets pour donner une moyenne
    phraseJours: 7,       // la phrase « un peu moins que ton besoin » regarde ces derniers jours,
    phraseComplets: 5,    //   s'il y en a au moins autant de complets
    poidsJours: 7,        // tendance du poids : moyenne des pesées de ces derniers jours
    poidsPesees: 3,       //   dès ce nombre de pesées
    ecartKg: 5,           // confirmation si une pesée s'écarte autant
    ecartJours: 30        //   d'une pesée de moins de 30 jours
  };
  const REPAS_PRINCIPAUX = ['petit-dejeuner', 'dejeuner', 'diner'];

  const moyenne = (valeurs) => (valeurs.length ? valeurs.reduce((a, b) => a + b, 0) / valeurs.length : null);

  // Un jour sans calories n'est jamais complet, même s'il a été marqué avant qu'un repas soit supprimé.
  function decrireJour(donnees, date, repasDuJour) {
    const total = Aliments.totaliser(repasDuJour);
    const parMoment = Object.fromEntries(Object.keys(Aliments.MOMENTS).map((moment) => {
      const t = Aliments.totaliser(Repas.dansPartie(repasDuJour, date, moment));
      return [moment, t.vide ? null : t.kcal.valeur];
    }));
    const troisRepas = REPAS_PRINCIPAUX.every((moment) => parMoment[moment] > 0);
    const marque = donnees.joursComplets.includes(date);
    const mange = !total.vide && total.kcal.valeur > 0;
    return { date, total, parMoment, troisRepas, marque, mange, complet: mange && (marque || troisRepas) };
  }

  // « nombre » jours, jusqu'à « fin ». Chaque jour a aussi son besoin et son sport : voir besoin.js.
  function listerJours(donnees, calcul, fin, nombre) {
    const debut = Outils.decalerDate(fin, 1 - nombre);
    const parJour = new Map();
    donnees.repas.filter((r) => r.date >= debut && r.date <= fin).forEach((r) => parJour.set(r.date, [...(parJour.get(r.date) || []), r]));
    return Array.from({ length: nombre }, (_, i) => {
      const date = Outils.decalerDate(debut, i);
      return { ...decrireJour(donnees, date, parJour.get(date) || []), ...calcul.jour(date) };
    });
  }

  // null s'il n'y a pas assez de jours complets.
  function calculerMoyennes(jours) {
    const complets = jours.filter((j) => j.complet);
    if (complets.length < REGLAGES.joursMinimum) return null;
    const resumer = (liste) => ({ nombre: liste.length, kcal: moyenne(liste.map((j) => j.total.kcal.valeur)) });
    // Un jour noté seulement en calories ne dit rien des protéines : il ne compte pas dans leur moyenne.
    // Une valeur inconnue dans un aliment : la moyenne est « au moins ». Trop peu de jours : null.
    const nutriments = Object.fromEntries(['proteines', 'glucides', 'lipides'].map((n) => {
      const connus = complets.filter((j) => j.total[n].connus > 0);
      return [n, connus.length < REGLAGES.joursMinimum ? null : {
        nombre: connus.length, valeur: moyenne(connus.map((j) => j.total[n].valeur)), auMoins: connus.some((j) => j.total[n].inconnus.length > 0)
      }];
    }));
    return { ...resumer(complets), sport: resumer(complets.filter((j) => j.jourDeSport)), repos: resumer(complets.filter((j) => !j.jourDeSport)), nutriments };
  }

  // Vrai si la moyenne des jours complets est sous le bas du besoin. « jours » : les 7 derniers.
  function mangePeu(jours) {
    const complets = jours.slice(-REGLAGES.phraseJours).filter((j) => j.complet && j.besoin);
    return complets.length >= REGLAGES.phraseComplets
      && moyenne(complets.map((j) => j.total.kcal.valeur)) < moyenne(complets.map((j) => j.besoin.bas));
  }

  // --- Poids ---

  const trier = (pesees) => [...pesees].sort((a, b) => (a.date < b.date ? -1 : 1));

  // Une « tendance » par pesée, à partir de la troisième.
  function suivrePoids(pesees) {
    const triees = trier(pesees);
    return triees.map((p, i) => ({
      ...p,
      tendance: i + 1 < REGLAGES.poidsPesees ? null
        : moyenne(triees.filter((x) => x.date <= p.date && x.date > Outils.decalerDate(p.date, -REGLAGES.poidsJours)).map((x) => x.kg))
    }));
  }

  // La pesée récente dont celle-ci s'écarte beaucoup, ou null. Pour une ancienne pesée ajoutée après coup, la suivante sert aussi.
  function trouverEcart(pesees, { date, kg }) {
    const autres = trier(pesees.filter((p) => p.date !== date && Math.abs(Outils.ecartJours(p.date, date)) < REGLAGES.ecartJours));
    const voisine = autres.filter((p) => p.date < date).pop() || autres[0];
    return voisine && Math.abs(voisine.kg - kg) > REGLAGES.ecartKg + 1e-9 ? voisine : null;
  }

  return { REGLAGES, decrireJour, listerJours, calculerMoyennes, mangePeu, suivrePoids, trouverEcart };
})();
