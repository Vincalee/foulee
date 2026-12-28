// L'état d'un jour, montré de la même façon dans Aujourd'hui et dans le plan.
const Semaine = (() => {
  const MOTS = { faite: 'fait', prevue: 'prévu', commencee: 'commencé', manquee: 'pas fait', passee: 'sauté', repos: 'repos' };

  // La marche n'est pas une séance : elle ne coche pas le jour.
  const estSport = (a) => !/walking/.test(a.type || '');

  // Renvoie une fonction : date → { date, etat, icone, mot, seances, faites }.
  //   seances : celles du plan ce jour-là      faites : les courses et activités de ce jour
  function preparer(donnees, aujourdhui) {
    const toutes = Plan.listerSeances(donnees.plan, donnees.changements);
    const proposees = Plan.proposerFaites(toutes, donnees);
    return (date) => {
      const seances = toutes.filter((s) => s.date === date);
      const faites = [...donnees.sorties, ...donnees.activites].filter((a) => a.date === date);
      const aVenir = date >= aujourdhui;
      // Rien n'est coché tout seul : aujourd'hui, une séance attend une réponse.
      const restantes = seances.filter((s) => !s.etat && (aVenir || !proposees.has(s.id)));
      let etat = 'repos';
      if (restantes.length && aVenir) etat = seances.some((s) => s.etat === 'faite') ? 'commencee' : 'prevue';
      else if (faites.some(estSport) || seances.some((s) => s.etat === 'faite')) etat = 'faite';
      else if (restantes.length) etat = 'manquee';
      else if (seances.length) etat = 'passee';
      const icone = { faite: 'coche', prevue: restantes.length ? Icones.GENRES[restantes[0].genre] : '', commencee: restantes.length ? Icones.GENRES[restantes[0].genre] : '', manquee: 'moins', passee: 'moins', repos: '' }[etat];
      return { date, etat, icone, mot: MOTS[etat], seances, faites };
    };
  }

  function creerRond({ etat, icone }) {
    const rond = Outils.creer('span', 'rond rond-' + etat);
    if (icone) rond.append(Icones.creer(icone));
    return rond;
  }

  return { preparer, creerRond };
})();
