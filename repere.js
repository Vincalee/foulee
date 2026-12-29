// Où viser dans la zone du besoin, selon le jour, et l'option « Léger déficit les jours sans course ».
// Pas d'IA : les mêmes données donnent toujours le même repère. Ces fonctions ne lisent et n'enregistrent rien.
// Le repère ne sort jamais de la zone calculée par besoin.js.
const Repere = (() => {
  const REGLAGES = {
    places: [0, 0.5, 0.75],   // le bas, le milieu, et à mi-chemin entre le milieu et le haut
    arrondi: 50,
    longueKm: 12,             // une course hors plan plus longue compte comme une sortie longue
    pauseJours: 7,            // période regardée pour une douleur ou des repas trop légers
    pauseComplets: 3,         // jours complets pour juger les repas
    ageMinimum: 18,
    indiceMinimum: 20         // poids / taille², jamais affiché
  };
  const [BAS, MILIEU, HAUT] = [0, 1, 2];
  const PLACES = ['le bas de ta zone', 'le milieu de ta zone', 'entre le milieu et le haut de ta zone'];
  const GENRES_HAUTS = ['qualite', 'longue', 'test', 'course'];
  const INADAPTE = 'Cette option n\'est pas adaptée à ton profil. Parles-en à un médecin.';
  const PAUSES = {
    douleur: 'Déficit en pause : tu as noté une douleur. Ton corps a besoin d\'énergie pour réparer.',
    rouge: 'Déficit en pause : le coach est au rouge. Ton corps a besoin d\'énergie pour récupérer.',
    repas: 'Déficit en pause. Tu manges un peu peu ces jours-ci. Vise le milieu.'
  };

  const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

  // --- L'option : { periodes: [{ debut, fin }], arreteLe } ---
  // « fin » : dernier jour compris, absent si l'option est active. Les jours passés gardent ainsi leur propre règle.
  // « arreteLe » : le jour où l'appli l'a arrêtée d'elle-même.

  function estValide(deficit) {
    if (typeof deficit !== 'object' || deficit === null || !Array.isArray(deficit.periodes)) return false;
    const { periodes, arreteLe } = deficit;
    return (arreteLe === undefined || Besoin.dateValide(arreteLe)) && periodes.every((p, i) => typeof p === 'object' && p !== null
      && Besoin.dateValide(p.debut)
      && (p.fin === undefined ? i === periodes.length - 1 : Besoin.dateValide(p.fin) && p.fin >= p.debut)
      && (i === 0 || periodes[i - 1].fin < p.debut));
  }

  // La période active ou à venir, ou null.
  const trouverActive = ({ periodes }) => periodes.find((p) => p.fin === undefined) || null;

  // Garde-fous : 18 ans, profil complet, poids noté et pas trop bas pour la taille.
  function estPossible({ profil, pesees }, date) {
    const pesee = Besoin.trouverPoids(pesees, date);
    if (!Besoin.profilComplet(profil) || !pesee) return false;
    return Besoin.calculerAge(profil.dateNaissance, date) >= REGLAGES.ageMinimum
      && pesee.kg / (profil.tailleCm / 100) ** 2 >= REGLAGES.indiceMinimum;
  }

  function arreter({ periodes }, aujourdhui) {
    return {
      periodes: periodes.filter((p) => p.fin !== undefined || p.debut < aujourdhui)
        .map((p) => (p.fin === undefined ? { debut: p.debut, fin: Outils.decalerDate(aujourdhui, -1) } : p))
    };
  }

  // demande : { actif, debut }. Renvoie la nouvelle option, ou s'arrête avec une phrase claire.
  function changer(donnees, { actif, debut }, aujourdhui) {
    const active = trouverActive(donnees.deficit);
    if (!actif) return active ? arreter(donnees.deficit, aujourdhui) : donnees.deficit;
    if (!estPossible(donnees, aujourdhui)) throw new Error(INADAPTE);
    if (!Besoin.dateValide(debut) || debut < aujourdhui) throw new Error('Choisis aujourd\'hui ou une date à venir.');
    if (active && active.debut <= aujourdhui && debut === aujourdhui) return donnees.deficit;
    return { periodes: [...arreter(donnees.deficit, aujourdhui).periodes, { debut }] };
  }

  // Après une pesée ou un changement de profil : l'option s'arrête si elle n'est plus adaptée.
  function surveiller(donnees, aujourdhui) {
    if (!trouverActive(donnees.deficit) || estPossible(donnees, aujourdhui)) return donnees.deficit;
    return { ...arreter(donnees.deficit, aujourdhui), arreteLe: aujourdhui };
  }

  // --- Le repère ---

  // Le nom du jour : la séance qui compte le plus.
  const nommer = (e) => e.nom.replace(/^(ton|ta) /, '');
  function classer(e) {
    if (GENRES_HAUTS.includes(e.genre) || (e.genre === 'libre' && e.km > REGLAGES.longueKm)) return HAUT;
    return e.courue ? MILIEU : BAS;
  }

  // « calcul » : ce que renvoie Besoin.preparer(donnees, aujourdhui).
  function preparer(donnees, calcul, aujourdhui) {
    const seances = Plan.listerSeances(donnees.plan, donnees.changements);
    const repas = new Map();
    donnees.repas.forEach((r) => repas.set(r.date, [...(repas.get(r.date) || []), r]));
    const complets = new Map();

    // Les calories et le bas de la zone d'un jour complet, ou null.
    function lireComplet(date) {
      if (!complets.has(date)) {
        const { besoin } = repas.has(date) ? calcul.jour(date) : {};
        const jour = besoin && Tendances.decrireJour(donnees, date, repas.get(date));
        complets.set(date, jour && jour.complet ? { kcal: jour.total.kcal.valeur, bas: besoin.bas } : null);
      }
      return complets.get(date);
    }

    function mangePeu(date) {
      const jours = Array.from({ length: REGLAGES.pauseJours }, (_, i) => lireComplet(Outils.decalerDate(date, -i))).filter(Boolean);
      const somme = (nom) => jours.reduce((total, j) => total + j[nom], 0);
      return jours.length >= REGLAGES.pauseComplets && somme('kcal') < somme('bas');
    }

    // La carte du coach ce jour-là. Demain, elle n'existe pas encore.
    const estRouge = (date) => date <= aujourdhui
      && Coach.decider({ ...donnees, date, seances: seances.filter((s) => s.date === date && s.etat !== 'passee') }).couleur === 'rouge';

    // La pause se lève seule : chaque jour regarde ses 7 derniers jours. L'alerte santé vient toujours d'une douleur de cette période.
    function trouverPause(date) {
      if (Coach.listerDouleurs(donnees, Outils.decalerDate(date, 1 - REGLAGES.pauseJours), date).length) return 'douleur';
      if (estRouge(date)) return 'rouge';
      return mangePeu(date) ? 'repas' : null;
    }

    const enDeficit = (date) => donnees.deficit.periodes.some((p) => p.debut <= date && (p.fin === undefined || date <= p.fin))
      && estPossible(donnees, date);

    // Une grosse séance du plan le lendemain. Sautée ou déjà faite en avance, elle ne compte pas. Un footing non plus.
    function estVeille(date) {
      const lendemain = Outils.decalerDate(date, 1);
      return seances.some((s) => s.date === lendemain && GENRES_HAUTS.includes(s.genre) && s.etat !== 'passee'
        && !(s.etat === 'faite' && lendemain > aujourdhui));
    }

    // { kcal, jour (« jour de repos »), veille, pourquoi, pause (une phrase, ou null) }, ou null sans besoin estimé.
    function du(date) {
      const { besoin, sport } = calcul.jour(date);
      if (!besoin) return null;
      const duJour = sport.filter((e) => e.sport).sort((a, b) => classer(b) - classer(a));
      const deficit = enDeficit(date);
      const pause = deficit ? trouverPause(date) : null;
      let place = duJour.length ? classer(duJour[0]) : BAS;
      let jour = duJour.length ? nommer(duJour[0]) : 'jour de repos';
      const veille = deficit && place === BAS && estVeille(date);
      if (veille) {
        place = MILIEU;
        jour = 'veille de grosse séance';
      }
      if (!deficit || pause) place = MILIEU;
      const { bas, haut } = besoin;
      return {
        kcal: Math.round((bas + (haut - bas) * REGLAGES.places[place]) / REGLAGES.arrondi) * REGLAGES.arrondi,
        jour,
        veille,
        pause: pause && PAUSES[pause],
        pourquoi: pause ? PAUSES[pause] : deficit ? majuscule(jour) + ' : ' + PLACES[place] + '.' : 'Le milieu de ta zone, comme tous les jours.'
      };
    }

    return { du };
  }

  return { REGLAGES, INADAPTE, estValide, trouverActive, estPossible, changer, surveiller, preparer };
})();
