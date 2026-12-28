// Onglet Courir : le mois en calendrier, sa liste courte, le formulaire et le détail d'une sortie.
// Dans la vue « Tout », les autres activités Garmin s'y ajoutent. La vue « Plan » est dans plan-ecran.js.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer, dateDuJour, formaterDate, lireEntier } = Outils;
  const { formaterDistance, formaterDuree, formaterAllure } = Activites;

  const { ENDROITS } = Outils;
  const COTES = { gauche: 'Gauche', droite: 'Droite', deux: 'Les deux' };


  const LIGNES_AU_DEBUT = 5;
  const JOURS_POUR_RACONTER = 30;

  const vues = { liste: el('courir-liste'), formulaire: el('courir-formulaire'), detail: el('courir-detail'), seance: el('courir-seance') };
  const formulaire = vues.formulaire;
  const champs = {
    date: el('champ-date'),
    distance: el('champ-distance'),
    heures: el('champ-heures'),
    minutes: el('champ-minutes'),
    secondes: el('champ-secondes'),
    fc: el('champ-fc'),
    texte: el('champ-texte'),
    endroit: el('champ-endroit'),
    cote: el('champ-cote')
  };

  let sortieOuverte = null;   // la sortie ou l'activité affichée en détail
  let ouverteDepuis = null;   // l'écran où revenir (« progres », « aujourdhui »), ou null pour la liste
  let toutAfficher = false;   // vue « Tout » au lieu de « Courses »
  let voirPlan = false;       // vue « Plan »
  let sortieModifiee = null;  // la sortie en cours de modification, ou null pour une nouvelle
  let seanceLiee = null;      // la séance à marquer comme faite une fois la sortie racontée, ou null
  let moisAffiche = null;     // « 2026-12 », ou null pour le mois en cours
  let listeEntiere = false;   // toutes les lignes du mois, ou seulement les premières
  let positionListe = 0;      // pour revenir au même endroit après avoir lu une sortie
  let listeAncienne = false;  // des sorties sont arrivées pendant qu'on était dans les Réglages
  let etatInitial = '';       // pour savoir si le formulaire a été modifié

  // --- Mise en forme ---

  // Rien à préciser pour une course sur route, sauf au milieu des autres activités.
  function nomType(sortie, precis) {
    return precis || (sortie.type && sortie.type !== 'route') ? Activites.nom(sortie.type) : null;
  }


  function motEffort(valeur) {
    if (valeur <= 3) return 'facile';
    if (valeur <= 6) return 'modéré';
    if (valeur <= 8) return 'dur';
    return 'très dur';
  }

  function resumeDouleur(douleur) {
    const morceaux = [];
    if (douleur.endroit) morceaux.push(ENDROITS[douleur.endroit]);
    if (douleur.cote) morceaux.push(COTES[douleur.cote].toLowerCase());
    if (douleur.intensite) morceaux.push(douleur.intensite + '/10');
    return morceaux.join(', ');
  }

  // --- Changement de vue ---

  function montrerVue(nom) {
    Object.keys(vues).forEach((cle) => { vues[cle].hidden = cle !== nom; });
    window.scrollTo(0, 0);
  }

  // --- Liste ---

  function afficherListe(message) {
    el('courir-message').classList.remove('erreur');
    el('courir-message').textContent = message || '';
    remplirListe();
    montrerVue('liste');
  }

  function remplirListe() {
    const zoneMessage = el('courir-message');
    listeAncienne = false;
    [el('courir-mois'), el('historique')].forEach((zone) => zone.replaceChildren());
    el('historique').hidden = el('courir-voir-plus').hidden = true;
    el('courir-vide').hidden = true;
    el('plan-vue').hidden = !voirPlan;
    Brouillons.proposer('courir', el('courir-brouillon'), reprendreBrouillon);

    try {
      afficherGarmin(); // en premier : elle peut ajouter des sorties
      if (voirPlan) {
        PlanEcran.afficherSemaine();
        return;
      }
      let sorties = Stockage.listerSorties();
      if (toutAfficher) sorties = [...sorties, ...Stockage.listerActivites()].sort(Activites.plusRecente);
      el('courir-vide').hidden = sorties.length > 0;
      if (!sorties.length) return;
      el('historique').hidden = false;
      afficherMois(sorties);
    } catch (erreur) {
      el('plan-vue').hidden = true;
      zoneMessage.classList.add('erreur');
      zoneMessage.textContent = erreur.message;
    }
  }

  // --- Le mois ---

  function afficherMois(sorties) {
    const present = dateDuJour().slice(0, 7);
    const premier = sorties.length ? sorties[sorties.length - 1].date.slice(0, 7) : present;
    const dernier = sorties.length && sorties[0].date.slice(0, 7) > present ? sorties[0].date.slice(0, 7) : present;
    const mois = !moisAffiche || moisAffiche > dernier ? present : moisAffiche < premier ? premier : moisAffiche;
    const duMois = sorties.filter((s) => s.date.startsWith(mois));

    el('courir-mois').replaceChildren(Calendrier.creerMois({ mois, premier, dernier, sorties: duMois, tout: toutAfficher, ouvrir: ouvrirJour, changer: (nouveau) => {
      moisAffiche = nouveau;
      listeEntiere = false;
      remplirListe();
    } }));

    const visibles = listeEntiere || duMois.length <= LIGNES_AU_DEBUT + 1 ? duMois : duMois.slice(0, LIGNES_AU_DEBUT);
    el('historique').replaceChildren(...(duMois.length ? visibles.map(creerLigne) : [creer('li', 'courses-vide', toutAfficher ? 'Aucune activité ce mois-ci.' : 'Aucune course ce mois-ci.')]));
    el('courir-voir-plus').hidden = visibles.length === duMois.length;
    el('courir-voir-plus').textContent = 'Voir les ' + (duMois.length - visibles.length) + ' autres';
  }

  // Un jour du calendrier. Plusieurs sorties : on choisit dans le panneau.
  function ouvrirJour(date, sorties) {
    if (sorties.length === 1) {
      afficherDetail(sorties[0]);
      return;
    }
    const liste = creer('ul', 'courses');
    liste.append(...sorties.map(creerLigne));
    Panneau.ouvrir('jour-couru', Outils.formaterDate(date, true), [liste]);
  }

  document.querySelectorAll('input[name="courir-vue"]').forEach((choix) => choix.addEventListener('change', () => {
    toutAfficher = choix.value === 'tout';
    voirPlan = choix.value === 'plan';
    listeEntiere = false;
    remplirListe();
  }));

  el('courir-voir-plus').addEventListener('click', () => {
    const dejaLa = el('historique').children.length;
    listeEntiere = true;
    remplirListe();
    const premiereNouvelle = el('historique').children[dejaLa];
    if (premiereNouvelle) premiereNouvelle.querySelector('button').focus({ preventScroll: true });
  });

  // --- Garmin ---

  // Rien à dire quand tout va bien : tirer l'écran vers le bas actualise.
  function afficherGarmin() {
    const connecte = Garmin.estConnecte();
    el('bouton-jai-couru').hidden = connecte;
    el('courir-plus').hidden = !connecte;
    el('garmin-etat').textContent = Garmin.probleme();
    el('courir-rappel').textContent = Garmin.rappelExpiration();
    el('garmin-doublons').replaceChildren(...Garmin.propositions().map(creerDoublon));
  }

  function decrireChiffres(s) {
    return [s.distanceKm ? formaterDistance(s.distanceKm) : null, s.dureeSec ? formaterDuree(s.dureeSec) : null].filter(Boolean).join(' en ');
  }

  // Une course Garmin qui ressemble à une sortie saisie à la main.
  function creerDoublon({ course, sortie }) {
    const carte = creer('div', 'brouillon');
    const recit = sortie.texte.trim();
    carte.append(
      creer('p', 'doublon-titre', 'Est-ce la même sortie ?'),
      creer('p', '', formaterDate(course.date)),
      creer('p', '', 'Garmin : ' + decrireChiffres(course) + (course.heure ? ', à ' + course.heure : '')),
      creer('p', '', 'Toi : ' + decrireChiffres(sortie) + (recit ? ', « ' + (recit.length > 60 ? recit.slice(0, 60) + '…' : recit) + ' »' : '')),
      creer('p', 'aide', 'Les réunir garde ton récit et prend les chiffres de Garmin.')
    );
    const boutons = creer('div', 'boutons');
    [['Garder les deux', null, 'Sortie Garmin ajoutée.'], ['Réunir', sortie.id, 'Sorties réunies.']].forEach(([nom, sortieId, message]) => {
      const bouton = creer('button', 'bouton-secondaire', nom);
      bouton.type = 'button';
      bouton.addEventListener('click', () => {
        try {
          Garmin.decider(course, sortieId);
          afficherListe(message);
        } catch (erreur) {
          el('courir-message').classList.add('erreur');
          el('courir-message').textContent = erreur.message;
        }
      });
      boutons.append(bouton);
    });
    carte.append(boutons);
    return carte;
  }

  const quand = (sortie, longue) => formaterDate(sortie.date, longue) + (sortie.heure ? ' à ' + sortie.heure : '');
  const attendUnRecit = (sortie) => Boolean(sortie.garminId) && !sortie.texte.trim() && !sortie.effort && !sortie.douleur
    && sortie.date >= Outils.decalerDate(dateDuJour(), -JOURS_POUR_RACONTER);

  // Une ligne : la distance (ou l'icône, dans « Tout »), la date, la durée et l'allure. À droite, la douleur ou le récit à faire.
  function creerLigne(sortie) {
    const course = Activites.estCourse(sortie.type);
    const ligne = creer('li', 'course');
    const bouton = creer('button', 'course-ouvrir');
    bouton.type = 'button';
    const jour = Outils.formaterCourt(sortie.date);
    const distance = sortie.distanceKm ? formaterDistance(sortie.distanceKm) : null;
    const duree = sortie.dureeSec ? Activites.formaterHeures(sortie.dureeSec) : null;
    const textes = creer('span', 'course-textes');
    if (toutAfficher) {
      const icone = creer('span', course ? 'case-icone case-remplie' : 'case-icone');
      icone.append(Icones.creer(Icones.pourActivite(sortie.type)));
      bouton.append(icone);
      textes.append(creer('b', '', Activites.nom(sortie.type)), creer('span', '', [jour, duree, distance].filter(Boolean).join(' · ')));
    } else {
      const km = creer('span', 'course-km', distance ? sortie.distanceKm.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–');
      km.append(' ', creer('small', '', 'km'));
      bouton.append(km);
      const infos = [duree, formaterAllure(sortie.distanceKm, sortie.dureeSec), nomType(sortie)].filter(Boolean).join(' · ');
      textes.append(creer('b', '', jour), creer('span', '', infos || sortie.texte.trim() || 'Sans détail'));
    }
    bouton.append(textes);
    if (sortie.douleur) {
      const douleur = creer('span', 'course-douleur');
      douleur.append(Icones.creer('alerte', 'Douleur'), sortie.douleur.intensite ? sortie.douleur.intensite + '/10' : 'Douleur');
      bouton.append(douleur);
    }
    const ouvrir = (action) => () => {
      Panneau.fermer();
      action(sortie);
    };
    bouton.addEventListener('click', ouvrir((s) => afficherDetail(s)));
    ligne.append(bouton);
    if (course && attendUnRecit(sortie)) {
      const raconter = creer('button', 'bouton-icone bouton-raconter');
      raconter.type = 'button';
      raconter.setAttribute('aria-label', 'Raconte ta sortie, ' + Outils.formaterJour(sortie.date, true));
      raconter.append(Icones.creer('bulle'));
      raconter.addEventListener('click', ouvrir(commencer));
      ligne.append(raconter);
    }
    return ligne;
  }

  // --- Détail ---

  // « depuis » : la flèche ramène à cet écran, au lieu de la liste.
  function afficherDetail(sortie, depuis) {
    if (!vues.liste.hidden) positionListe = window.scrollY;
    sortieOuverte = sortie;
    ouverteDepuis = depuis || null;
    el('bouton-retour-liste').textContent = ouverteDepuis ? '‹ ' + { progres: 'Progrès', aujourdhui: 'Aujourd\'hui' }[ouverteDepuis] : '‹ Toutes les sorties';
    el('detail-titre').textContent = quand(sortie, true);
    el('detail-erreur').textContent = '';

    const estCourse = Activites.estCourse(sortie.type);
    el('bouton-modifier').hidden = !estCourse; // rien à raconter pour les autres activités

    const lignes = [
      ['Type', nomType(sortie, !estCourse)],
      ['Distance', sortie.distanceKm ? formaterDistance(sortie.distanceKm) : null],
      ['Durée', sortie.dureeSec ? formaterDuree(sortie.dureeSec) : null],
      ['Allure', estCourse ? formaterAllure(sortie.distanceKm, sortie.dureeSec) : null],
      ['Fréquence cardiaque', sortie.fcMoyenne ? sortie.fcMoyenne + ' bpm' : null],
      ['Calories', sortie.calories ? sortie.calories + ' kcal' : null],
      ['Effort', sortie.effort ? sortie.effort + '/10, ' + motEffort(sortie.effort) : null],
      ['Douleur', !estCourse ? null : sortie.douleur ? resumeDouleur(sortie.douleur) || 'Oui' : 'Non']
    ];
    el('detail-chiffres').replaceChildren(...lignes.filter((ligne) => ligne[1]).map(([nom, valeur]) => {
      const bloc = creer('div');
      bloc.append(creer('dt', '', nom), creer('dd', '', valeur));
      return bloc;
    }));
    el('detail-texte').textContent = sortie.texte || '';
    montrerVue('detail');
    el('detail-titre').focus({ preventScroll: true });
  }

  // --- Curseurs : « non indiqué » tant qu'on n'y a pas touché ---

  function creerCurseur(idChamp, idValeur, decrire, auChangement) {
    const champ = el(idChamp);
    const affichage = el(idValeur);
    let valeur = null;

    function definir(nouvelle) {
      valeur = nouvelle;
      champ.value = nouvelle === null ? 5 : nouvelle;
      const description = nouvelle === null ? 'Non indiqué' : decrire(nouvelle);
      affichage.textContent = description;
      champ.setAttribute('aria-valuetext', description);
      champ.classList.toggle('non-indique', nouvelle === null);
      affichage.classList.toggle('non-indique-texte', nouvelle === null);
      if (auChangement) auChangement(nouvelle);
    }
    // « click » compte aussi : on peut vouloir garder la position du milieu.
    ['input', 'click'].forEach((type) => champ.addEventListener(type, () => definir(Number(champ.value))));
    return { definir, lire: () => valeur };
  }

  const curseurEffort = creerCurseur('champ-effort', 'effort-valeur',
    (v) => v + '/10, ' + motEffort(v),
    (v) => { el('effort-effacer').hidden = v === null; });
  const curseurIntensite = creerCurseur('champ-intensite', 'intensite-valeur', (v) => v + '/10');
  el('effort-effacer').addEventListener('click', () => curseurEffort.definir(null));

  // --- Formulaire ---

  Object.entries(ENDROITS).forEach(([valeur, nom]) => champs.endroit.add(new Option(nom, valeur)));
  Object.entries(COTES).forEach(([valeur, nom]) => champs.cote.add(new Option(nom, valeur)));

  const douleurChoisie = () => formulaire.elements.douleur.value === 'oui';

  function actualiserDouleur() {
    el('douleur-details').hidden = !douleurChoisie();
  }

  const lireDistance = () => Outils.lireDistance(champs.distance);
  const lireDuree = () => Outils.lireDuree(champs.heures, champs.minutes, champs.secondes);

  function actualiserAllure() {
    el('allure-calculee').textContent = formaterAllure(lireDistance(), lireDuree()) || '–';
  }

  function etatFormulaire() {
    return JSON.stringify([
      Object.values(champs).map((champ) => champ.value),
      curseurEffort.lire(), douleurChoisie(), curseurIntensite.lire()
    ]);
  }

  function ouvrirFormulaire(sortie, seance) {
    sortieModifiee = sortie;
    seanceLiee = seance || null;
    const s = sortie || {};
    const duree = s.dureeSec || 0;

    el('formulaire-titre').textContent = seance ? 'Raconte ta sortie' : sortie ? 'Modifier la sortie' : 'Nouvelle sortie';
    el('formulaire-seance').hidden = !seance;
    el('formulaire-seance').textContent = seance ? '« ' + seance.titre + ' » sera marquée comme faite.' + (Garmin.estConnecte() ? ' Garmin ajoutera la distance et la durée.' : '') : '';
    el('formulaire-erreur').textContent = '';
    champs.date.value = s.date || (seance && seance.date <= dateDuJour() ? seance.date : dateDuJour());
    champs.distance.value = s.distanceKm ? String(s.distanceKm).replace('.', ',') : '';
    Outils.ecrireDuree(duree, champs.heures, champs.minutes, champs.secondes);
    champs.fc.value = s.fcMoyenne || '';
    champs.texte.value = s.texte || '';
    curseurEffort.definir(s.effort || null);

    const douleur = s.douleur || {};
    formulaire.elements.douleur.value = s.douleur ? 'oui' : 'non';
    champs.endroit.value = douleur.endroit || '';
    champs.cote.value = douleur.cote || '';
    curseurIntensite.definir(douleur.intensite || null);

    actualiserDouleur();
    actualiserAllure();
    etatInitial = etatFormulaire();
    montrerVue('formulaire');
    el('formulaire-titre').focus({ preventScroll: true });
  }

  function garderBrouillon() {
    if (formulaire.hidden) return;
    if (etatFormulaire() === etatInitial) {
      Brouillons.effacer('courir');
      return;
    }
    Brouillons.ecrire('courir', {
      id: sortieModifiee ? sortieModifiee.id : null,
      seanceId: seanceLiee ? seanceLiee.id : null,
      champs: Object.fromEntries(Object.entries(champs).map(([nom, champ]) => [nom, champ.value])),
      effort: curseurEffort.lire(),
      douleur: douleurChoisie(),
      intensite: curseurIntensite.lire()
    });
  }

  function reprendreBrouillon(brouillon) {
    if (!brouillon) return afficherListe();
    let sortie = null;
    let seance = null;
    try {
      seance = trouverSeance(brouillon.seanceId);
      sortie = Stockage.listerSorties().find((s) => s.id === brouillon.id) || null;
    } catch (erreur) {
      el('courir-message').classList.add('erreur');
      el('courir-message').textContent = erreur.message;
      return;
    }
    ouvrirFormulaire(sortie, seance);
    Object.entries(champs).forEach(([nom, champ]) => {
      if (typeof brouillon.champs[nom] === 'string') champ.value = brouillon.champs[nom];
    });
    curseurEffort.definir(brouillon.effort || null);
    curseurIntensite.definir(brouillon.intensite || null);
    formulaire.elements.douleur.value = brouillon.douleur ? 'oui' : 'non';
    actualiserDouleur();
    actualiserAllure();
  }

  // Une séance encore à faire, ou null.
  function trouverSeance(id) {
    const { plan, changements } = Stockage.lire();
    return Plan.listerSeances(plan, changements).find((s) => s.id === id && s.etat !== 'faite') || null;
  }

  // Garmin a pu apporter la course pendant la saisie : le récit va dedans, au lieu de créer une deuxième sortie.
  function trouverCourseArrivee(seance) {
    const donnees = Stockage.lire();
    const course = Plan.proposerSorties(Plan.listerSeances(donnees.plan, donnees.changements), donnees.sorties).get(seance.id);
    return course && course.garminId && !course.texte.trim() ? course : null;
  }

  // Ouvre le formulaire, sauf si on préfère garder une saisie interrompue.
  function commencer(sortie) {
    if (!Brouillons.peutCommencer('courir')) return;
    Brouillons.effacer('courir');
    ouvrirFormulaire(sortie);
  }

  function signalerErreur(message, champ) {
    el('formulaire-erreur').textContent = message;
    if (champ) {
      champ.focus();
      champ.scrollIntoView({ block: 'center' });
    }
  }

  function enregistrer() {
    el('formulaire-erreur').textContent = '';
    const date = champs.date.value;
    const distance = lireDistance();
    const duree = lireDuree();
    const fc = lireEntier(champs.fc);

    if (!date) return signalerErreur('Choisis une date.', champs.date);
    if (date > dateDuJour()) return signalerErreur('Cette date est dans le futur.', champs.date);
    if (distance !== null && !(distance > 0)) return signalerErreur('La distance n\'est pas valide. Exemple : 8,5.', champs.distance);
    if (duree !== null && !(duree > 0)) return signalerErreur('La durée n\'est pas valide. Les secondes vont de 0 à 59.', champs.minutes);
    if (fc !== null && !(fc >= 30 && fc <= 250)) return signalerErreur('La fréquence cardiaque doit être entre 30 et 250.', champs.fc);

    const arrivee = seanceLiee && date === seanceLiee.date && distance === null && duree === null ? trouverCourseArrivee(seanceLiee) : null;
    const sortie = {
      ...(sortieModifiee || arrivee || {}),
      date,
      ...(arrivee ? {} : { distanceKm: distance, dureeSec: duree }),
      ...(arrivee && fc === null ? {} : { fcMoyenne: fc }),
      texte: champs.texte.value.trim(),
      effort: curseurEffort.lire(),
      douleur: douleurChoisie()
        ? { endroit: champs.endroit.value || null, cote: champs.cote.value || null, intensite: curseurIntensite.lire() }
        : null
    };

    let enregistree;
    try {
      enregistree = Stockage.enregistrerSortie(sortie);
    } catch (erreur) {
      // On reste sur le formulaire : rien de ce qui a été saisi n'est perdu.
      return signalerErreur(erreur.message + ' Ta saisie est toujours là.');
    }
    Brouillons.effacer('courir');
    Outils.demanderConservation();
    document.dispatchEvent(new Event('foulee:saisie'));
    document.activeElement.blur();
    if (seanceLiee) {
      const { id } = seanceLiee;
      seanceLiee = null;
      afficherListe('Sortie enregistrée.');
      afficherPage('aujourdhui');
      CoachEcran.marquerFaite(id, { sortieId: enregistree.id });
      return;
    }
    afficherListe(sortieModifiee ? 'Sortie modifiée.' : 'Sortie enregistrée.');
  }

  // --- Boutons ---

  ['bouton-jai-couru', 'courir-plus'].forEach((id) => el(id).addEventListener('click', () => commencer(null)));

  formulaire.addEventListener('submit', (event) => {
    event.preventDefault();
    enregistrer();
  });
  formulaire.addEventListener('input', actualiserAllure);
  formulaire.addEventListener('change', actualiserDouleur);
  ['input', 'change', 'click'].forEach((type) => formulaire.addEventListener(type, garderBrouillon));

  el('bouton-annuler').addEventListener('click', () => {
    if (etatFormulaire() !== etatInitial && !confirm('Abandonner ce que tu as saisi ?')) return;
    Brouillons.effacer('courir');
    if (seanceLiee) {
      seanceLiee = null;
      afficherListe();
      afficherPage('aujourdhui');
    } else if (sortieModifiee) afficherDetail(sortieModifiee);
    else afficherListe();
  });

  // Un point d'un graphique dans Progrès, ou une course dans Aujourd'hui. Une saisie commencée reste proposée dans la liste.
  document.addEventListener('foulee:ouvrir-sortie', (event) => {
    const sortie = Stockage.listerSorties().find((s) => s.id === event.detail);
    if (!sortie) return;
    const depuis = ['progres', 'aujourdhui'].includes(pageActuelle) ? pageActuelle : null;
    afficherPage('courir');
    afficherDetail(sortie, depuis);
  });

  // « C'est fait » pour une course, dans Aujourd'hui : on raconte d'abord, car la douleur compte pour la suite.
  document.addEventListener('foulee:raconter-seance', (event) => {
    const seance = trouverSeance(event.detail);
    if (!seance || !Brouillons.peutCommencer('courir')) return;
    Brouillons.effacer('courir');
    afficherPage('courir');
    ouvrirFormulaire(null, seance);
  });

  // Une séance touchée dans Aujourd'hui : elle s'ouvre dans la vue « Plan ».
  document.addEventListener('foulee:ouvrir-seance', (event) => {
    document.querySelector('input[name="courir-vue"][value="plan"]').checked = true;
    voirPlan = true;
    toutAfficher = false;
    afficherPage('courir');
    afficherListe();
    PlanEcran.ouvrirSeance(event.detail);
  });

  el('bouton-retour-liste').addEventListener('click', () => {
    if (ouverteDepuis) {
      const page = ouverteDepuis;
      afficherListe();
      afficherPage(page);
      return;
    }
    afficherListe();
    window.scrollTo(0, positionListe);
  });
  el('bouton-modifier').addEventListener('click', () => commencer(sortieOuverte));
  el('bouton-supprimer').addEventListener('click', () => {
    const estCourse = Activites.estCourse(sortieOuverte.type);
    if (!confirm('Supprimer cette ' + (estCourse ? 'sortie' : 'activité') + ' ? Elle sera effacée définitivement.')) return;
    try {
      if (estCourse) Stockage.supprimerSortie(sortieOuverte.id);
      else Stockage.supprimerActivite(sortieOuverte.id);
    } catch (erreur) {
      el('detail-erreur').textContent = erreur.message;
      return;
    }
    document.dispatchEvent(new Event('foulee:saisie'));
    afficherListe(estCourse ? 'Sortie supprimée.' : 'Activité supprimée.');
  });

  // Toucher l'onglet Courir depuis une sortie ramène à la liste.
  // Un formulaire commencé, lui, reste ouvert.
  document.querySelector('.onglets [data-page="courir"]').addEventListener('click', () => {
    if (vues.formulaire.hidden) afficherListe();
  });

  document.addEventListener('foulee:donnees-restaurees', () => {
    if (vues.formulaire.hidden) afficherListe();
  });

  el('bouton-retour-plan').addEventListener('click', () => afficherListe());
  document.addEventListener('foulee:plan', () => {
    listeAncienne = true;
    if (!vues.liste.hidden && !el('page-courir').hidden) remplirListe();
  });

  // Une mise à jour Garmin complète la liste, sans déranger un formulaire ou un détail ouvert.
  document.addEventListener('foulee:garmin', () => {
    listeAncienne = true;
    if (!vues.liste.hidden && !el('page-courir').hidden) remplirListe();
  });
  el('bouton-retour').addEventListener('click', () => {
    if (listeAncienne && !vues.liste.hidden && !el('page-courir').hidden) remplirListe();
  });

  Outils.cacherOngletsPendantSaisie(formulaire);
  afficherListe();
})();
