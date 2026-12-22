// L'écran Progrès : les invitations, puis quatre cartes. Les calculs sont dans progres.js, les dessins dans graphiques.js.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer, dateDuJour } = Outils;
  const { formaterAllure, formaterDistance } = Activites;
  const formaterDuree = (sec) => Activites.formaterDuree(sec).replace(/ /g, '\u00a0'); // jamais coupée en bout de ligne
  const PERIODES = { trois: 91, six: 182 };

  let periode = 'trois';
  let pointChoisi = null;     // l'identifiant d'une sortie
  let semaineChoisie = null;  // un lundi
  let testCorrige = null;     // la sortie dont on corrige le test
  let position = 0;           // pour revenir au même endroit après avoir lu une sortie

  const km = (valeur) => valeur.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km';
  const jour = (date) => Outils.formaterJour(date) + (date.slice(0, 4) === dateDuJour().slice(0, 4) ? '' : ' ' + date.slice(0, 4));
  const pluriel = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  function ouvrirSortie(id) {
    position = window.scrollY;
    document.dispatchEvent(new CustomEvent('foulee:ouvrir-sortie', { detail: id }));
  }

  // --- Carte 1 : le temps estimé ---

  // Une estimation n'est pas exacte à la seconde : on arrondit à 10 s, ou à la minute au-delà d'une heure.
  function arrondirTemps({ bas, haut }) {
    const pas = haut >= 3600 ? 60 : 10;
    return { bas: Math.floor(bas / pas) * pas, haut: Math.ceil(haut / pas) * pas };
  }

  function decrireEcart({ bas, haut }, vise) {
    const temps = formaterDuree(vise);
    if (vise < bas) return 'Temps visé : ' + temps + '. Il te reste entre ' + formaterDuree(bas - vise) + ' et ' + formaterDuree(haut - vise) + ' à gagner.';
    if (vise > haut) return 'Temps visé : ' + temps + '. Tu es déjà plus rapide, de ' + formaterDuree(vise - haut) + ' à ' + formaterDuree(vise - bas) + '.';
    return 'Temps visé : ' + temps + '. Il est dans la fourchette.';
  }

  function decrireSource(e, fc) {
    if (e.etat === 'footings') {
      return 'Estimation large, d\'après tes ' + e.nombre + ' derniers footings autour de ' + fc + ' bpm (' + formaterAllure(1, e.allure) + ').';
    }
    const { genre, sortie, distanceKm, dureeSec } = e.reference;
    const nom = { test: 'ton test', course: 'ta course', effort: 'ta sortie' }[genre];
    return 'D\'après ' + nom + ' de ' + formaterDistance(distanceKm) + ' en ' + formaterDuree(dureeSec) + ', le ' + jour(sortie.date)
      + (genre === 'effort' ? ', avec un effort de ' + sortie.effort + '/10' : '') + '.';
  }

  function decrireManque(e, distance) {
    if (e.etat === 'court') {
      return 'Ta plus longue sortie des 8 dernières semaines fait ' + km(e.plusLongue) + '. Il en faut une d\'au moins ' + km(distance / 2) + ' pour estimer un temps.';
    }
    if (e.raison === 'courses') return 'Aucune course avec une distance depuis 8 semaines.';
    if (e.raison === 'objectif') return 'Il faut un test, une course à fond, ou un objectif d\'allure en footing pour estimer ton temps.';
    return 'Pas encore assez de données. Il faut un test, une course à fond, ou au moins 3 footings à ta fréquence visée depuis 6 semaines (' + (e.nombre || 'aucun') + ' pour l\'instant).';
  }

  function afficherTemps(donnees, date, course, allure) {
    const zone = el('progres-temps');
    el('progres-temps-titre').textContent = course ? 'Mon ' + Objectifs.nommerDistance(course.distanceKm) + ' aujourd\'hui' : 'Mon temps aujourd\'hui';
    if (!course) {
      zone.replaceChildren(
        creer('p', '', 'Choisis une course comme objectif : ton temps du jour sera estimé pour sa distance.'),
        creerBouton('bouton-secondaire bouton-carte', 'Ajouter une course', () => ObjectifsEcran.aller(() => ObjectifsEcran.ouvrirCourse(null)))
      );
      return;
    }
    const e = Progres.estimer(donnees, date, course.distanceKm, allure && allure.fc);
    const contenu = [];
    if (e.haut) {
      const fourchette = arrondirTemps(e);
      contenu.push(creer('p', 'grand-chiffre', 'Entre ' + formaterDuree(fourchette.bas) + ' et ' + formaterDuree(fourchette.haut)), creer('p', '', decrireSource(e, allure && allure.fc)));
      if (course.tempsViseSec) contenu.push(creer('p', 'fort', decrireEcart(fourchette, course.tempsViseSec)));
      else contenu.push(creerBouton('bouton-texte', 'Ajouter ton temps visé', () => ObjectifsEcran.aller(() => ObjectifsEcran.ouvrirCourse(course))));
      if (course.tempsIdealSec) contenu.push(creer('p', '', 'Temps idéal : ' + formaterDuree(course.tempsIdealSec) + '.'));
      if (e.douleur) contenu.push(creer('p', 'attention', 'Ce serait ton temps sans douleur et en pleine forme.'));
      if (e.reference && e.reference.sortie.test) {
        contenu.push(creerBouton('bouton-texte', 'Corriger le test', () => { testCorrige = e.reference.sortie.id; afficher(); }));
      }
    } else contenu.push(creer('p', '', decrireManque(e, course.distanceKm)));
    zone.replaceChildren(...contenu);
  }

  // Le test seul, sans l'échauffement. Une saisie commencée n'est pas effacée par une mise à jour.
  function afficherTest(donnees, date) {
    const zone = el('progres-test');
    const corrige = testCorrige && donnees.sorties.find((s) => s.id === testCorrige);
    const attendu = Progres.testAPreciser(donnees, date);
    const demande = corrige ? { sortie: corrige, seance: null } : attendu;
    if (!demande) {
      zone.replaceChildren();
      return;
    }
    const { sortie, seance } = demande;
    if (zone.firstElementChild && zone.firstElementChild.dataset.sortie === sortie.id) return;

    const formulaire = creer('form', 'brouillon formulaire-test');
    formulaire.dataset.sortie = sortie.id;
    formulaire.noValidate = true;
    formulaire.autocomplete = 'off';
    const champ = (nom, valeur, mode) => {
      const etiquette = creer('label');
      const saisie = creer('input');
      Object.assign(saisie, { type: 'text', inputMode: mode, maxLength: 7, value: valeur || '' });
      etiquette.append(saisie, creer('span', '', nom));
      return { etiquette, saisie };
    };
    const distance = champ('kilomètres', String((sortie.test && sortie.test.distanceKm) || (seance && seance.distanceKm) || '').replace('.', ','), 'decimal');
    const parties = ['heures', 'minutes', 'secondes'].map((nom) => champ(nom, '', 'numeric'));
    if (sortie.test) Outils.ecrireDuree(sortie.test.dureeSec, ...parties.map((p) => p.saisie));
    const champs = creer('div', 'quatre-colonnes');
    champs.append(distance.etiquette, ...parties.map((p) => p.etiquette));
    const erreur = creer('p', 'message erreur');
    erreur.setAttribute('role', 'alert');

    const enregistrer = (distanceKm, dureeSec) => {
      if (!(distanceKm >= Progres.SEUILS.testKm)) return void (erreur.textContent = 'La distance n\'est pas valide. Il faut au moins 1 km.');
      if (!(dureeSec > 0)) return void (erreur.textContent = 'Le temps n\'est pas valide. Les secondes vont de 0 à 59.');
      try {
        Stockage.enregistrerTest(sortie.id, { distanceKm, dureeSec });
      } catch (e) {
        return void (erreur.textContent = e.message);
      }
      testCorrige = null;
      if (document.activeElement) document.activeElement.blur();
      zone.replaceChildren();
      document.dispatchEvent(new Event('foulee:saisie'));
    };
    const boutons = creer('div', 'pile');
    const valider = creer('button', 'bouton-secondaire', 'Enregistrer');
    valider.type = 'submit';
    boutons.append(valider);
    if (sortie.distanceKm && sortie.dureeSec) {
      boutons.append(creerBouton('bouton-texte', 'Le test, c\'était toute la sortie', () => enregistrer(sortie.distanceKm, sortie.dureeSec)));
    }
    formulaire.append(
      creer('p', 'doublon-titre', 'Ton test du ' + jour(sortie.date)),
      creer('p', '', 'Quelle distance et quel temps pour le test seul, sans l\'échauffement ni le retour au calme ?'),
      champs, boutons, erreur
    );
    formulaire.addEventListener('submit', (event) => {
      event.preventDefault();
      enregistrer(Outils.lireDistance(distance.saisie), Outils.lireDuree(...parties.map((p) => p.saisie)));
    });
    Outils.cacherOngletsPendantSaisie(formulaire);
    zone.replaceChildren(formulaire);
  }

  // --- Carte 2 : l'allure ---

  function creerTableau(id, titres, lignes) {
    const details = creer('details', 'tableau-graphique');
    const ancien = el(id).querySelector('details');
    details.append(creer('summary', '', 'Voir les chiffres'));
    // Rempli seulement à l'ouverture : il peut y avoir des centaines de lignes.
    const remplir = () => {
      if (!details.open || details.querySelector('table')) return;
      const tableau = creer('table');
      const entete = creer('tr');
      entete.append(...titres.map((t) => creer('th', '', t)));
      tableau.append(entete, ...lignes().map((cellules) => {
        const ligne = creer('tr');
        ligne.append(...cellules.map((c) => creer('td', '', c)));
        return ligne;
      }));
      details.append(tableau);
    };
    details.addEventListener('toggle', remplir);
    details.open = Boolean(ancien && ancien.open);
    remplir();
    return details;
  }

  function creerDetail(titre, textes, liens) {
    const bloc = creer('div', 'detail-graphique');
    bloc.append(creer('p', 'fort', titre), ...textes.map((t) => creer('p', '', t)));
    liens.forEach(([nom, id]) => bloc.append(creerBouton('bouton-texte', nom, () => ouvrirSortie(id))));
    return bloc;
  }

  function creerZoneDetail(contenu, aide) {
    const zone = creer('div');
    zone.setAttribute('role', 'status');
    zone.append(contenu || creer('p', 'aide', aide));
    return zone;
  }

  function afficherAllure(donnees, date, objectif) {
    const zone = el('progres-allure');
    el('progres-allure-titre').textContent = objectif ? 'Mon allure à ' + objectif.fc + ' bpm' : 'Mon allure en footing';
    el('progres-periode').hidden = !objectif;
    if (!objectif) {
      zone.replaceChildren(
        creer('p', '', 'Choisis une allure à atteindre à une fréquence cardiaque donnée. Tu verras ici si tu cours plus vite pour le même effort.'),
        creerBouton('bouton-secondaire bouton-carte', 'Ajouter une allure', () => ObjectifsEcran.aller(() => ObjectifsEcran.ouvrirAllure(null)))
      );
      return;
    }
    const { SEUILS } = Progres;
    const bande = 'cœur entre ' + (objectif.fc - SEUILS.fcSous) + ' et ' + (objectif.fc + SEUILS.fcSur) + ' bpm';
    const tous = Progres.listerAllures(donnees.sorties, objectif.fc);
    if (!tous.length) {
      zone.replaceChildren(creer('p', '', 'Aucune course d\'au moins 3 km avec le ' + bande + ' pour l\'instant.'));
      return;
    }
    // « Tout » commence à la première course, avec toujours au moins 3 mois à l'écran.
    const troisMois = Outils.decalerDate(date, -PERIODES.trois);
    const debut = periode === 'tout' ? [tous[0].date, troisMois].sort()[0] : Outils.decalerDate(date, -PERIODES[periode]);
    const points = tous.filter((p) => p.date >= debut);
    const derniere = tous[tous.length - 1];
    const contenu = [];

    if (derniere.tendance) {
      const ecart = Math.round(derniere.tendance) - objectif.allureSec;
      contenu.push(creer('p', 'fort', 'Tendance : ' + formaterAllure(1, derniere.tendance) + '. '
        + (ecart > 0 ? 'Encore ' + ecart + ' s par km à gagner.' : 'Allure visée atteinte.')));
    } else contenu.push(creer('p', '', 'La tendance apparaît à partir de 3 courses (' + tous.length + ' pour l\'instant).'));

    if (!points.length) {
      contenu.push(creer('p', '', 'Aucune course avec le ' + bande + ' sur cette période. La dernière date du ' + jour(derniere.date) + '.'));
      zone.replaceChildren(...contenu);
      return;
    }
    const choisi = points.find((p) => p.id === pointChoisi);
    const resume = 'Graphique de ' + pluriel(points.length, 'course') + ', ' + bande + ', du ' + jour(debut) + ' au ' + jour(date)
      + '. Allure la plus rapide : ' + formaterAllure(1, Math.min(...points.map((p) => p.allure))) + ', la plus lente : ' + formaterAllure(1, Math.max(...points.map((p) => p.allure)))
      + (derniere.tendance ? '. Tendance actuelle : ' + formaterAllure(1, derniere.tendance) : '') + '. Allure visée : ' + formaterAllure(1, objectif.allureSec) + '.';
    contenu.push(
      Graphiques.dessinerAllures({
        points, debut, fin: date, largeur: largeurDe(zone), choisi: pointChoisi, resume,
        cible: { allure: objectif.allureSec, nom: 'Allure visée ' + formaterAllure(1, objectif.allureSec).replace(' /km', '') },
        auChoix: (id) => { pointChoisi = id; afficher(); }
      }),
      creerZoneDetail(choisi && creerDetail(formaterAllure(1, choisi.allure), [
        Outils.formaterDate(choisi.date), formaterDistance(choisi.distanceKm) + ' en ' + formaterDuree(choisi.dureeSec) + ' · ' + choisi.fcMoyenne + ' bpm'
      ], [['Voir la sortie', choisi.id]]), 'Un point par course, la ligne montre la tendance. Touche un point pour le détail.'),
      creerTableau('progres-allure', ['Date', 'Distance', 'Allure', 'Cœur'], () => [...points].reverse()
        .map((p) => [p.date.split('-').reverse().join('/'), km(p.distanceKm), formaterAllure(1, p.allure), p.fcMoyenne + ' bpm']))
    );
    zone.replaceChildren(...contenu);
  }

  // --- Carte 3 : les kilomètres ---

  function decrireSemaine(s) {
    const textes = [s.aVenir ? null : km(s.couru) + ' courus'];
    if (s.prevu !== null) {
      textes.push((s.estime ? 'Environ ' : '') + km(s.prevu) + ' prévus'
        + (s.inconnues ? ', sans compter ' + pluriel(s.inconnues, 'séance') + ' de distance inconnue' : ''));
    } else if (s.aVenir) textes.push('Rien dans le plan');
    return textes.filter(Boolean);
  }

  function afficherSemaines(donnees, date, objectif) {
    const zone = el('progres-semaines');
    const semaines = Progres.listerSemaines(donnees, date, objectif && objectif.fc);
    const avecPlan = semaines.some((s) => s.prevu !== null);
    if (!semaines.some((s) => s.couru) && !avecPlan) {
      zone.replaceChildren(creer('p', '', 'Aucun kilomètre depuis 8 semaines, et pas de plan.'));
      return;
    }
    const actuelle = semaines.find((s) => s.actuelle);
    const choisie = semaines.find((s) => s.debut === semaineChoisie);
    const contenu = [creer('p', 'fort', 'Cette semaine : ' + decrireSemaine(actuelle).join(', ').replace('Environ', 'environ') + '.')];
    if (avecPlan) {
      const legende = creer('p', 'legende');
      legende.append(creer('span', 'cle-couru'), 'Couru', creer('span', 'cle-prevu'), 'Prévu');
      contenu.push(legende);
    }
    const passees = semaines.filter((s) => !s.aVenir && !s.actuelle);
    contenu.push(
      Graphiques.dessinerSemaines({
        semaines, largeur: largeurDe(zone), choisi: semaineChoisie,
        auChoix: (debut) => { semaineChoisie = debut; afficher(); },
        resume: 'Graphique des kilomètres par semaine, du ' + jour(semaines[0].debut) + ' au ' + jour(semaines[semaines.length - 1].debut)
          + '. Semaines passées : de ' + km(Math.min(...passees.map((s) => s.couru))) + ' à ' + km(Math.max(...passees.map((s) => s.couru))) + '.'
      }),
      creerZoneDetail(choisie && creerDetail('Semaine du ' + jour(choisie.debut), decrireSemaine(choisie),
        choisie.sorties.map((s) => ['Voir la sortie : ' + Outils.formaterDate(s.date).split(' ').slice(0, 2).join(' ').toLowerCase() + (s.distanceKm ? ', ' + formaterDistance(s.distanceKm) : ''), s.id])),
      'Touche une barre pour le détail.'),
      creerTableau('progres-semaines', avecPlan ? ['Semaine du', 'Couru', 'Prévu'] : ['Semaine du', 'Couru'], () => semaines.filter((s) => avecPlan || !s.aVenir)
        .map((s) => [s.debut.split('-').reverse().join('/'), s.aVenir ? '–' : km(s.couru), s.prevu === null ? '–' : (s.estime ? '≈ ' : '') + km(s.prevu)].slice(0, avecPlan ? 3 : 2)))
    );
    zone.replaceChildren(...contenu);
  }

  // --- Carte 4 : les repères ---

  function afficherReperes(donnees, date) {
    const { plusLongue, plusLongueRecente, moyenne, sansDouleur } = Progres.calculerReperes(donnees, date);
    const lignes = [
      ['Plus longue sortie', plusLongue ? formaterDistance(plusLongue.distanceKm) : 'Aucune', plusLongue ? 'Le ' + jour(plusLongue.date) : ''],
      ['Plus longue, 8 dernières semaines', plusLongueRecente ? formaterDistance(plusLongueRecente.distanceKm) : 'Aucune', plusLongueRecente ? 'Le ' + jour(plusLongueRecente.date) : ''],
      ['Moyenne par semaine', km(moyenne), '4 dernières semaines complètes']
    ];
    if (sansDouleur !== null) lignes.push(['Courses sans douleur depuis', sansDouleur + ' sur ' + Coach.SEUILS.prudenceCourses, 'Sans compter aujourd\'hui']);
    el('progres-reperes').replaceChildren(...lignes.map(([nom, valeur, precision]) => {
      const bloc = creer('div');
      const reponse = creer('dd', '', valeur);
      if (precision) reponse.append(creer('span', 'precision', precision));
      bloc.append(creer('dt', '', nom), reponse);
      return bloc;
    }));
  }

  // --- L'écran ---

  const largeurDe = (zone) => Math.max(240, Math.floor(zone.clientWidth) || 342);

  function afficher() {
    if (el('page-progres').hidden) return;
    let donnees;
    try {
      donnees = Stockage.lire();
    } catch (erreur) {
      el('progres-contenu').hidden = true;
      el('progres-erreur').textContent = erreur.message;
      return;
    }
    el('progres-contenu').hidden = false;
    el('progres-erreur').textContent = '';
    const date = dateDuJour();
    const course = Objectifs.principal(donnees.objectifs, 'course');
    const allure = Objectifs.principal(donnees.objectifs, 'allure');
    el('progres-invitations').replaceChildren(...ObjectifsEcran.creerInvitations(donnees, date, true));
    afficherTest(donnees, date);
    afficherTemps(donnees, date, course, allure);
    afficherAllure(donnees, date, allure);
    afficherSemaines(donnees, date, allure);
    afficherReperes(donnees, date);
  }

  el('progres-objectifs').addEventListener('click', () => ObjectifsEcran.aller());
  document.querySelectorAll('input[name="progres-periode"]').forEach((choix) => choix.addEventListener('change', () => {
    periode = choix.value;
    afficher();
  }));

  // « foulee:page » : l'écran vient de s'ouvrir.
  document.addEventListener('foulee:page', () => {
    if (el('page-progres').hidden) return;
    afficher();
    window.scrollTo(0, position);
    position = 0;
  });
  ['foulee:garmin', 'foulee:donnees-restaurees', 'foulee:plan', 'foulee:coach', 'foulee:saisie', 'foulee:objectifs']
    .forEach((nom) => document.addEventListener(nom, afficher));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') afficher();
  });
  // Le téléphone a été tourné : les graphiques changent de largeur.
  let largeur = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === largeur) return;
    largeur = window.innerWidth;
    afficher();
  });
  afficher();
})();
