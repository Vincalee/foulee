// Onglet Manger : le besoin estimé du jour, « Journée complète », et « Mes tendances ».
// Les calculs sont dans besoin.js et tendances.js, les dessins dans graphiques-repas.js.
// L'écran informe, il ne juge pas : pas de rouge, d'alerte, de score ni de « calories restantes ».
const TendancesEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer, dateDuJour } = Outils;
  const { MOMENTS, NOMS, ecrireKcal, ecrireGrammes } = Aliments;
  const { ecrireFourchette } = Besoin;
  const MACROS = ['proteines', 'glucides', 'lipides'];
  const PERIODES_POIDS = { trois: 91, an: 365 };

  let mode = 'journee';
  let nombre = 7;
  let periodePoids = 'trois';
  const choisis = { calories: null, poids: null, proteines: null, glucides: null, lipides: null };

  const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
  const pluriel = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');
  const jourCourt = (date) => (date === dateDuJour() ? 'Aujourd\'hui' : majuscule(Outils.formaterJour(date, true)));
  const environ = (v) => (Math.round(v / 10) * 10).toLocaleString('fr-FR') + ' kcal';
  const largeurDe = (zone) => Math.max(240, Math.floor(zone.clientWidth) || 342);

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  // --- Ma journée : le besoin ---

  function creerLigne(nom, valeur, precision) {
    const bloc = creer('div');
    const reponse = creer('dd', '', valeur);
    if (precision) reponse.append(creer('span', 'precision', precision));
    bloc.append(creer('dt', '', nom), reponse);
    return bloc;
  }

  // Pourquoi les glucides sont plus hauts ce jour-là.
  function expliquerGlucides(jour) {
    if (jour.exigeante) return 'Plus haut avec ' + jour.exigeante.nom;
    if (jour.lendemain) return 'Plus haut avant ' + jour.lendemain.nom;
    return 'Repos ou séance courte';
  }

  // Les 7 prochains jours : le jour, la séance et le repère, en lignes courtes.
  function creerProchains(calcul, reperes) {
    const lignes = creer('dl', 'chiffres prochains-jours');
    lignes.append(...Array.from({ length: 7 }, (_, i) => Outils.decalerDate(dateDuJour(), i + 1)).map((date) => {
      const noms = calcul.jour(date).sport.filter((e) => e.sport).map((e) => e.nom.replace(/^(ton|ta) /, ''));
      const repere = reperes.du(date);
      const seance = (noms.join(' + ') || 'repos') + (repere.jour === 'veille de course' ? ', veille de course' : '');
      const bloc = creer('div');
      const nom = creer('dt', '', majuscule(Outils.formaterCourt(date)));
      nom.append(creer('span', 'precision', majuscule(seance)));
      bloc.append(nom, creer('dd', '', ecrireKcal(repere.kcal)));
      return bloc;
    }));
    return [creer('h3', '', 'Les 7 prochains jours'), lignes];
  }

  // Le repère, puis le calcul du besoin, dans le panneau.
  function creerCalcul(jour, donnees, calcul, reperes) {
    const { besoin } = jour;
    const lignes = creer('dl', 'chiffres');
    const { activite } = donnees.profil;
    lignes.append(
      creerLigne('Ta journée, sans le sport', environ(besoin.base), 'Au repos ' + environ(besoin.repos) + ', ×\u00a0' + Besoin.REGLAGES.activite[activite].toLocaleString('fr-FR')),
      ...besoin.sport.map((e) => creerLigne(majuscule(e.texte.replace(/^(ton|ta) /, '')), e.kcal === null ? 'Non comptée' : '+ ' + environ(e.kcal),
        (e.faite ? 'Faite' : 'Prévue') + (e.kcal === null ? ', sans donnée pour l\'estimer' : e.estime ? ', ' + Plan.formaterKm(e.km) + ' environ' : ''))),
      creerLigne('Estimation', ecrireFourchette(besoin, 'kcal'), environ(besoin.total) + ', à 10 % près'),
      creerLigne('Glucides', ecrireFourchette(jour.glucides, 'g'), expliquerGlucides(jour)),
      creerLigne('Protéines', ecrireFourchette(jour.proteines, 'g'), 'Tous les jours')
    );
    const repere = reperes.du(jour.date);
    return ['Besoin estimé', [
      creer('p', 'fort', 'Repère : environ ' + ecrireKcal(repere.kcal)),
      creer('p', '', repere.pourquoi),
      creer('p', '', 'Ta zone complète : ' + ecrireFourchette(besoin, 'kcal') + '.'),
      ...(jour.date === dateDuJour() ? creerProchains(calcul, reperes) : []),
      creer('h3', '', 'Le calcul'),
      creer('p', 'fort', (jour.date === dateDuJour() ? 'Aujourd\'hui' : jourCourt(jour.date)) + (besoin.sport.length ? ', avec ' + Besoin.decrireSport(besoin.sport) : ', jour de repos') + '.'),
      lignes,
      creer('p', 'aide', 'Estimation pour garder ton poids, calculée avec ' + ProfilEcran.enKg(jour.kg) + '. Formule de Mifflin-St Jeor (1990). Repères : ACSM (2016) et ISSN (2017). Ce sont des ordres de grandeur, pas un avis médical.'),
      creer('p', 'aide', 'Sur la jauge, l\'arc clair montre ta zone et le rond blanc ton repère. Sur les barres, le trait clair montre tes repères de protéines et de glucides. Les lipides n\'en ont pas.')
    ]];
  }

  // La dernière jauge montrée : elle ne s'anime que si son chiffre ou son jour a changé.
  let derniereJauge = '';

  function creerTotal(jour, total, donnees, calcul) {
    const { besoin } = jour;
    const reperes = Repere.preparer(donnees, calcul, dateDuJour());
    const chiffre = Math.round(total.kcal.valeur).toLocaleString('fr-FR');
    const sous = total.vide ? 'kcal notées' : total.kcal.inconnus.length ? 'kcal, au moins' : 'kcal';
    const contenu = [];
    if (besoin) {
      const cle = jour.date + chiffre;
      const repere = reperes.du(jour.date);
      const valeur = 'environ ' + repere.kcal.toLocaleString('fr-FR');
      const detailler = () => creerCalcul(jour, donnees, calcul, reperes);
      const jauge = creerBouton('jauge', undefined, () => Panneau.ouvrir('besoin', ...detailler()));
      jauge.setAttribute('aria-label', (total.vide ? 'Rien de compté' : Aliments.ecrireTotal(total.kcal, 'kcal')) + '. Repère : ' + valeur + ', ' + repere.jour);
      const legende = creer('span', 'jauge-besoin');
      legende.append(creer('span', 'cle-repere'), 'Repère : ' + valeur + ' · ' + repere.jour);
      jauge.append(Jauge.dessinerArc(total.kcal.valeur, sous, besoin, repere.kcal, cle !== derniereJauge), legende);
      derniereJauge = cle;
      contenu.push(jauge);
      if (repere.pause && jour.date === dateDuJour()) contenu.push(creer('p', 'pause-deficit', repere.pause));
      Panneau.actualiser('besoin', ...detailler());
    } else {
      const seul = creer('p', 'chiffre-seul', chiffre);
      seul.append(' ', creer('small', '', sous));
      contenu.push(seul);
      if (Panneau.montre('besoin')) Panneau.fermer();
    }
    if (besoin || !total.vide) contenu.push(Jauge.creerBarres(total, { proteines: jour.proteines, glucides: jour.glucides }, besoin));
    return contenu;
  }

  function creerRappels(jour, total, donnees) {
    const aujourdhui = jour.date === dateDuJour();
    const contenu = [];
    if (total.nonComptes) contenu.push(creer('p', 'aide', total.nonComptes === 1 ? 'Un repas noté sans calories n\'est pas compté.' : total.nonComptes + ' repas notés sans calories ne sont pas comptés.'));
    if (aujourdhui && !jour.besoin) {
      contenu.push(creerBouton('bouton-texte', 'Voir ton besoin : ' + (!Besoin.profilComplet(donnees.profil) ? 'remplis ton profil' : 'note ton poids'), ProfilEcran.ouvrir));
    }
    if (aujourdhui && donnees.deficit.arreteLe === jour.date) contenu.push(creer('p', '', 'Léger déficit arrêté. ' + Repere.INADAPTE));
    if (aujourdhui && jour.lendemain) contenu.push(creer('p', 'veille', 'Demain, ' + jour.lendemain.nom.replace(/^(ton|ta) /, '') + ' : pense aux glucides.'));
    return contenu;
  }

  // La petite coche à côté du jour. Allumée toute seule quand les trois repas sont notés.
  function creerComplet(jour) {
    if (!jour.mange) return [];
    const bouton = creerBouton('bouton-icone coche-jour', undefined, () => {
      if (jour.troisRepas) {
        Panneau.ouvrir('complet', 'Journée complète', [creer('p', '', 'Petit-déjeuner, déjeuner et dîner sont notés : ce jour compte dans tes moyennes.')]);
        return;
      }
      const zone = el('manger-message');
      zone.classList.remove('erreur');
      try {
        Stockage.marquerJour(jour.date, !jour.marque);
      } catch (erreur) {
        zone.classList.add('erreur');
        zone.textContent = erreur.message;
        return;
      }
      zone.textContent = jour.marque ? 'Ce jour n\'est plus marqué complet.' : 'Journée complète : ce jour compte dans tes moyennes.';
      document.dispatchEvent(new Event('foulee:profil'));
      const nouveau = el('jour-complet').querySelector('button');
      if (nouveau) nouveau.focus({ preventScroll: true });
    });
    bouton.setAttribute('aria-label', 'Journée complète');
    bouton.setAttribute('aria-pressed', String(jour.complet));
    const rond = creer('span', 'rond');
    rond.append(Icones.creer('coche'));
    bouton.append(rond);
    return [bouton];
  }

  // Appelé par manger.js, à chaque affichage de la journée.
  function afficherJour(date, total) {
    const donnees = Stockage.lire();
    const calcul = Besoin.preparer(donnees, dateDuJour());
    const jour = Tendances.listerJours(donnees, calcul, date, 1)[0];
    el('jour-total').replaceChildren(...creerTotal(jour, total, donnees, calcul));
    el('jour-besoin').replaceChildren(...creerRappels(jour, total, donnees));
    el('jour-complet').replaceChildren(...creerComplet(jour));
    if (mode === 'tendances') afficher();
  }

  // --- Mes tendances ---

  // Rempli à l'ouverture. Sert aussi à VoiceOver, qui ne peut pas toucher une barre.
  function creerTableau(zone, titres, lignes) {
    const details = creer('details', 'tableau-graphique');
    const ancien = zone.querySelector('details');
    details.append(creer('summary', '', 'Voir les chiffres'));
    const remplirTableau = () => {
      if (!details.open || details.querySelector('table')) return;
      const tableau = creer('table');
      const enLigne = (balise, cellules) => {
        const ligne = creer('tr');
        ligne.append(...cellules.map((c) => creer(balise, '', c)));
        return ligne;
      };
      tableau.append(enLigne('th', titres), ...lignes.map((cellules) => enLigne('td', cellules)));
      details.append(tableau);
    };
    details.addEventListener('toggle', remplirTableau);
    details.open = Boolean(ancien && ancien.open);
    remplirTableau();
    return details;
  }

  function creerDetail(titre, textes, bouton) {
    const zone = creer('div');
    zone.setAttribute('role', 'status');
    if (!titre) zone.append(creer('p', 'aide', textes[0]));
    else {
      const bloc = creer('div', 'detail-graphique');
      bloc.append(creer('p', 'fort', titre), ...textes.map((t) => creer('p', '', t)));
      if (bouton) bloc.append(bouton);
      zone.append(bloc);
    }
    return zone;
  }

  const choisir = (nom) => (valeur) => { choisis[nom] = choisis[nom] === valeur ? null : valeur; afficher(); };
  const trouverChoisi = (nom, jours) => jours.find((j) => j.date === choisis[nom]);
  const dateCourte = (date) => date.slice(8) + '/' + date.slice(5, 7);
  const ecrireSeance = (jour) => (jour.sport.length ? majuscule(Besoin.decrireSport(jour.sport)) + '.' : 'Jour de repos.');

  function creerLegende(cles) {
    const legende = creer('p', 'legende legende-tendances');
    cles.forEach(([classe, nom]) => {
      const cle = creer('span', 'cle');
      cle.append(creer('span', classe), nom);
      legende.append(cle);
    });
    return legende;
  }

  function decrireManque(jours) {
    const complets = jours.filter((j) => j.complet).length;
    return (complets ? pluriel(complets, 'jour') + (complets > 1 ? ' complets' : ' complet') : 'Aucun jour complet') + ' sur cette période. Il en faut au moins '
      + Tendances.REGLAGES.joursMinimum + ' pour une moyenne.';
  }

  function afficherCalories(donnees, jours, septJours) {
    const zone = el('tendances-calories');
    const moyennes = Tendances.calculerMoyennes(jours);
    const contenu = [];
    if (moyennes) {
      contenu.push(creer('p', 'grand-chiffre', ecrireKcal(moyennes.kcal) + ' par jour'), creer('p', 'aide', 'En moyenne, sur ' + moyennes.nombre + ' jours complets.'));
      const lignes = creer('dl', 'chiffres');
      [['Jours de sport', moyennes.sport], ['Jours de repos', moyennes.repos]].forEach(([nom, m]) => {
        lignes.append(creerLigne(nom, m.nombre ? ecrireKcal(m.kcal) : 'Aucun', m.nombre ? pluriel(m.nombre, 'jour') : ''));
      });
      contenu.push(lignes);
    } else contenu.push(creer('p', '', decrireManque(jours)));
    if (Tendances.mangePeu(septJours)) contenu.push(creer('p', 'fort', 'Tu manges peut-être un peu moins que ton besoin. Ça compte pour récupérer.'));

    const avecBesoin = jours.some((j) => j.besoin);
    contenu.push(creerLegende([['cle-sport', 'Sport'], ['cle-repos', 'Repos'], ['cle-prevu', 'Incomplet'], ...(avecBesoin ? [['cle-besoin', 'Besoin estimé']] : [])]));
    const complets = jours.filter((j) => j.complet);
    contenu.push(GraphiquesRepas.dessinerJours({
      jours: jours.map((j) => ({ date: j.date, valeur: j.total.kcal.valeur, sport: j.jourDeSport, plein: j.complet, bande: j.besoin })),
      largeur: largeurDe(zone), choisi: choisis.calories, auChoix: choisir('calories'),
      resume: 'Calories par jour, sur ' + jours.length + ' jours. ' + (complets.length
        ? pluriel(complets.length, 'jour') + (complets.length > 1 ? ' complets, de ' : ' complet, de ') + ecrireKcal(Math.min(...complets.map((j) => j.total.kcal.valeur))) + ' à ' + ecrireKcal(Math.max(...complets.map((j) => j.total.kcal.valeur))) + '.'
        : 'Aucun jour complet.') + (moyennes ? ' Moyenne : ' + ecrireKcal(moyennes.kcal) + '.' : '')
    }));
    const choisi = trouverChoisi('calories', jours);
    if (!choisi) contenu.push(creerDetail('', ['Touche un jour pour le détail.']));
    else {
      const parRepas = Object.keys(MOMENTS).filter((m) => choisi.parMoment[m] !== null).map((m) => MOMENTS[m] + ' : ' + ecrireKcal(choisi.parMoment[m]));
      contenu.push(creerDetail(jourCourt(choisi.date), [
        choisi.total.vide ? 'Rien de compté.' : 'Total : ' + Aliments.ecrireTotal(choisi.total.kcal, 'kcal') + (choisi.complet ? '.' : ', jour incomplet.'),
        ...parRepas,
        ...(choisi.besoin ? ['Besoin estimé : ' + ecrireFourchette(choisi.besoin, 'kcal') + '.'] : []),
        ecrireSeance(choisi)
      ], creerBouton('bouton-texte', 'Voir cette journée', () => {
        changerMode('journee');
        document.dispatchEvent(new CustomEvent('foulee:manger-date', { detail: choisi.date }));
      })));
    }
    contenu.push(creerTableau(zone, ['Jour', 'Calories', 'Besoin', ''], [...jours].reverse().map((j) => [
      dateCourte(j.date), j.total.vide ? '–' : ecrireKcal(j.total.kcal.valeur), j.besoin ? ecrireFourchette(j.besoin, '') : '–',
      [j.jourDeSport ? 'sport' : 'repos', j.complet ? '' : 'incomplet'].filter(Boolean).join(', ')
    ])));
    zone.replaceChildren(...contenu);
  }

  function afficherMacros(jours) {
    const zone = el('tendances-macros');
    const moyennes = Tendances.calculerMoyennes(jours);
    const contenu = moyennes ? [] : [creer('p', '', decrireManque(jours))];
    MACROS.forEach((n) => {
      const nom = majuscule(NOMS[n]);
      const m = moyennes && moyennes.nutriments[n];
      const texte = m ? (m.auMoins ? 'au moins ' : '') + ecrireGrammes(m.valeur) + ' par jour' : moyennes ? 'pas assez de valeurs' : '';
      const entete = creer('div', 'partie-entete');
      entete.append(creer('h3', '', nom), creer('p', 'partie-total', texte));
      const choisi = trouverChoisi(n, jours);
      const repere = choisi && choisi[n] && choisi[n].bas ? ' Repère : ' + ecrireFourchette(choisi[n], 'g') + '.' : '';
      contenu.push(entete, GraphiquesRepas.dessinerJours({
        jours: jours.map((j) => ({ date: j.date, valeur: j.total[n].valeur, sport: j.jourDeSport, plein: j.complet, bande: j[n] || null })),
        largeur: largeurDe(zone), hauteur: 120, choisi: choisis[n], auChoix: choisir(n),
        resume: nom + ' par jour, sur ' + jours.length + ' jours.' + (m ? ' Moyenne : ' + texte + '.' : '')
      }));
      if (choisi) contenu.push(creerDetail(jourCourt(choisi.date), [choisi.total.vide ? 'Rien de compté.' : majuscule(Aliments.ecrireTotal(choisi.total[n], n)) + '.' + repere]));
    });
    if (jours.some((j) => j.glucides)) contenu.push(creer('p', 'aide', 'La bande claire est un repère selon ton poids. Il n\'y en a pas pour les lipides.'));
    contenu.push(creerTableau(zone, ['Jour', 'Prot.', 'Gluc.', 'Lip.'], [...jours].reverse().map((j) => [dateCourte(j.date),
      ...MACROS.map((n) => (!j.total[n].connus ? '–' : (j.total[n].inconnus.length ? '≥ ' : '') + ecrireGrammes(j.total[n].valeur)))])));
    zone.replaceChildren(...contenu);
  }

  function afficherPoids(donnees, date) {
    const zone = el('tendances-poids');
    const toutes = Tendances.suivrePoids(donnees.pesees);
    el('tendances-periode-poids').hidden = !toutes.length;
    ProfilEcran.afficherPoids(el('tendances-saisie'), donnees);
    if (!toutes.length) {
      zone.replaceChildren(creer('p', '', 'Aucune pesée pour l\'instant. Tu peux en noter une quand tu veux.'));
      return;
    }
    const minimum = Outils.decalerDate(date, -PERIODES_POIDS.trois);
    const debut = periodePoids === 'tout' ? [toutes[0].date, minimum].sort()[0] : Outils.decalerDate(date, -PERIODES_POIDS[periodePoids]);
    const pesees = toutes.filter((p) => p.date >= debut && p.date <= date);
    const derniere = toutes[toutes.length - 1];
    const contenu = [creer('p', 'fort', 'Dernière pesée : ' + ProfilEcran.enKg(derniere.kg) + ', le ' + ProfilEcran.ecrireDate(derniere.date) + '.')];
    if (!pesees.length) contenu.push(creer('p', '', 'Aucune pesée sur cette période.'));
    else {
      const choisie = trouverChoisi('poids', pesees);
      const valeurs = pesees.map((p) => p.kg);
      contenu.push(
        GraphiquesRepas.dessinerPoids({
          pesees, debut, fin: date, largeur: largeurDe(zone), choisi: choisis.poids, auChoix: choisir('poids'),
          resume: 'Graphique de ' + pluriel(pesees.length, 'pesée') + ', entre ' + ProfilEcran.enKg(Math.min(...valeurs)) + ' et ' + ProfilEcran.enKg(Math.max(...valeurs)) + '.'
        }),
        choisie ? creerDetail(ProfilEcran.enKg(choisie.kg), ['Le ' + ProfilEcran.ecrireDate(choisie.date) + '.'],
          creerBouton('bouton-texte', 'Modifier ou supprimer', () => ProfilEcran.ouvrirSaisie(el('tendances-saisie'), choisie.date)))
          : creerDetail('', ['Un point par pesée' + (toutes.length >= Tendances.REGLAGES.poidsPesees ? ', la ligne montre la moyenne des 7 derniers jours' : '') + '. Touche un point pour le détail.'])
      );
    }
    contenu.push(creer('p', 'aide', 'D\'un jour à l\'autre, 1 à 2 kg d\'écart viennent surtout de l\'eau.'));
    zone.replaceChildren(...contenu);
  }

  function afficher() {
    if (mode !== 'tendances' || el('page-manger').hidden || el('manger-liste').hidden) return;
    const date = dateDuJour();
    try {
      const donnees = Stockage.lire();
      const calcul = Besoin.preparer(donnees, date);
      const jours = Tendances.listerJours(donnees, calcul, date, Math.max(nombre, 7));
      afficherCalories(donnees, jours.slice(-nombre), jours.slice(-7));
      afficherMacros(jours.slice(-nombre));
      afficherPoids(donnees, date);
      el('tendances-erreur').textContent = '';
    } catch (erreur) {
      el('tendances-erreur').textContent = erreur.message;
    }
  }

  function changerMode(nouveau) {
    mode = nouveau;
    document.querySelectorAll('input[name="manger-mode"]').forEach((c) => { c.checked = c.value === mode; });
    el('manger-journee').hidden = mode !== 'journee';
    el('manger-tendances').hidden = mode !== 'tendances';
    afficher();
  }

  const ecouterChoix = (nom, action) => document.querySelectorAll('input[name="' + nom + '"]').forEach((c) => c.addEventListener('change', () => { action(c.value); afficher(); }));
  ecouterChoix('manger-mode', changerMode);
  ecouterChoix('tendances-jours', (v) => { nombre = Number(v); });
  ecouterChoix('tendances-poids-periode', (v) => { periodePoids = v; });

  // L'écran vient de s'ouvrir : sa largeur est connue.
  document.addEventListener('foulee:page', afficher);
  let largeur = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === largeur) return;
    largeur = window.innerWidth;
    afficher();
  });

  return { afficherJour };
})();
