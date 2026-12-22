// Onglet Courir : la liste des sorties, le formulaire et le détail d'une sortie.
// Dans la vue « Tout », les autres activités Garmin s'y ajoutent. La vue « Plan » est dans plan-ecran.js.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer, dateDuJour, formaterDate, lireEntier } = Outils;
  const { formaterDistance, formaterDuree, formaterAllure } = Activites;

  const { ENDROITS } = Outils;
  const COTES = { gauche: 'Gauche', droite: 'Droite', deux: 'Les deux' };


  const MOIS_AU_DEBUT = 3;
  const MOIS_EN_PLUS = 12;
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
  let ouverteDepuisProgres = false;
  let toutAfficher = false;   // vue « Tout » au lieu de « Courses »
  let voirPlan = false;       // vue « Plan »
  let sortieModifiee = null;  // la sortie en cours de modification, ou null pour une nouvelle
  let moisAffiches = MOIS_AU_DEBUT;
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
    el('historique').replaceChildren();
    el('courir-voir-plus').hidden = true;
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
      const mois = regrouperParMois(sorties);
      el('historique').append(...mois.slice(0, moisAffiches).map(creerMois));
      el('courir-voir-plus').hidden = mois.length <= moisAffiches;
    } catch (erreur) {
      el('plan-vue').hidden = true;
      zoneMessage.classList.add('erreur');
      zoneMessage.textContent = erreur.message;
    }
  }

  // Les sorties arrivent déjà triées, de la plus récente à la plus ancienne.
  function regrouperParMois(sorties) {
    const groupes = new Map();
    sorties.forEach((sortie) => {
      const cle = sortie.date.slice(0, 7);
      if (!groupes.has(cle)) groupes.set(cle, []);
      groupes.get(cle).push(sortie);
    });
    return [...groupes.values()];
  }

  // Dans « Tout », pas de kilomètres : on n'additionne pas le vélo et la course.
  function resumeMois(sorties) {
    const total = (nom) => sorties.reduce((somme, s) => somme + (s[nom] || 0), 0);
    const pluriel = sorties.length > 1 ? 's' : '';
    if (toutAfficher) {
      const duree = total('dureeSec');
      return sorties.length + ' activité' + pluriel + (duree ? ' · ' + Activites.formaterHeures(duree) : '');
    }
    const km = total('distanceKm');
    return sorties.length + ' sortie' + pluriel + (km ? ' · ' + km.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' km' : '');
  }

  function creerMois(sorties) {
    const entete = creer('div', 'mois');
    entete.append(creer('h2', '', Outils.formaterMois(sorties[0].date)), creer('span', 'mois-infos', resumeMois(sorties)));
    const liste = creer('ul', 'historique');
    liste.append(...sorties.map((s) => (Activites.estCourse(s.type) ? creerLigne(s) : creerLigneActivite(s))));
    const bloc = creer('section');
    bloc.append(entete, liste);
    return bloc;
  }

  document.querySelectorAll('input[name="courir-vue"]').forEach((choix) => choix.addEventListener('change', () => {
    toutAfficher = choix.value === 'tout';
    voirPlan = choix.value === 'plan';
    moisAffiches = MOIS_AU_DEBUT;
    remplirListe();
  }));

  el('courir-voir-plus').addEventListener('click', () => {
    const dejaLa = el('historique').children.length;
    moisAffiches += MOIS_EN_PLUS;
    remplirListe();
    const premierNouveau = el('historique').children[dejaLa];
    if (premierNouveau) premierNouveau.querySelector('button').focus({ preventScroll: true });
  });

  // --- Garmin ---

  function afficherGarmin() {
    el('courir-garmin').hidden = !Garmin.estConnecte();
    const { texte, estErreur } = Garmin.resume();
    el('garmin-etat').textContent = texte;
    el('garmin-etat').classList.toggle('erreur', estErreur);
    el('courir-rappel').textContent = Garmin.rappelExpiration();
    el('garmin-doublons').replaceChildren();
    el('garmin-doublons').append(...Garmin.propositions().map(creerDoublon));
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

  function creerLigne(sortie) {
    const bouton = creer('button');
    bouton.type = 'button';
    bouton.append(creer('span', 'sortie-date', quand(sortie)));

    const duree = sortie.dureeSec ? formaterDuree(sortie.dureeSec) : null;
    const titre = sortie.distanceKm ? formaterDistance(sortie.distanceKm) : duree || sortie.texte.trim() || 'Sortie sans détail';
    bouton.append(creer('span', 'sortie-titre', titre));

    const infos = [
      nomType(sortie, toutAfficher),
      sortie.distanceKm ? duree : null,
      formaterAllure(sortie.distanceKm, sortie.dureeSec),
      sortie.effort ? 'Effort ' + sortie.effort + '/10' : null
    ].filter(Boolean);
    if (infos.length) bouton.append(creer('span', 'sortie-infos', infos.join(' · ')));

    if (sortie.douleur) {
      const resume = resumeDouleur(sortie.douleur);
      bouton.append(creer('span', 'sortie-douleur', '⚠︎ Douleur' + (resume ? ' : ' + resume : '')));
    }

    bouton.addEventListener('click', () => afficherDetail(sortie));
    const ligne = creer('li');
    ligne.append(bouton);
    if (attendUnRecit(sortie)) {
      const raconter = creer('button', 'bouton-raconter', 'Raconte ta sortie');
      raconter.type = 'button';
      raconter.addEventListener('click', () => commencer(sortie));
      ligne.append(raconter);
    }
    return ligne;
  }

  function creerLigneActivite(activite) {
    const bouton = creer('button');
    bouton.type = 'button';
    const infos = [
      activite.dureeSec ? formaterDuree(activite.dureeSec) : null,
      activite.distanceKm ? formaterDistance(activite.distanceKm) : null,
      activite.fcMoyenne ? activite.fcMoyenne + ' bpm' : null
    ].filter(Boolean);
    bouton.append(creer('span', 'sortie-date', quand(activite)), creer('span', 'sortie-titre', Activites.nom(activite.type)));
    if (infos.length) bouton.append(creer('span', 'sortie-infos', infos.join(' · ')));
    bouton.addEventListener('click', () => afficherDetail(activite));
    const ligne = creer('li');
    ligne.append(bouton);
    return ligne;
  }

  // --- Détail ---

  // « depuisProgres » : la flèche ramène à l'écran Progrès.
  function afficherDetail(sortie, depuisProgres) {
    if (!vues.liste.hidden) positionListe = window.scrollY;
    sortieOuverte = sortie;
    ouverteDepuisProgres = Boolean(depuisProgres);
    el('bouton-retour-liste').textContent = ouverteDepuisProgres ? '‹ Progrès' : '‹ Toutes les sorties';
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

  function ouvrirFormulaire(sortie) {
    sortieModifiee = sortie;
    const s = sortie || {};
    const duree = s.dureeSec || 0;

    el('formulaire-titre').textContent = sortie ? 'Modifier la sortie' : 'Nouvelle sortie';
    el('formulaire-erreur').textContent = '';
    champs.date.value = s.date || dateDuJour();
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
      champs: Object.fromEntries(Object.entries(champs).map(([nom, champ]) => [nom, champ.value])),
      effort: curseurEffort.lire(),
      douleur: douleurChoisie(),
      intensite: curseurIntensite.lire()
    });
  }

  function reprendreBrouillon(brouillon) {
    if (!brouillon) return afficherListe();
    let sortie = null;
    try {
      sortie = Stockage.listerSorties().find((s) => s.id === brouillon.id) || null;
    } catch (erreur) {
      el('courir-message').classList.add('erreur');
      el('courir-message').textContent = erreur.message;
      return;
    }
    ouvrirFormulaire(sortie);
    Object.entries(champs).forEach(([nom, champ]) => {
      if (typeof brouillon.champs[nom] === 'string') champ.value = brouillon.champs[nom];
    });
    curseurEffort.definir(brouillon.effort || null);
    curseurIntensite.definir(brouillon.intensite || null);
    formulaire.elements.douleur.value = brouillon.douleur ? 'oui' : 'non';
    actualiserDouleur();
    actualiserAllure();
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

    const sortie = {
      ...(sortieModifiee || {}),
      date,
      distanceKm: distance,
      dureeSec: duree,
      fcMoyenne: fc,
      texte: champs.texte.value.trim(),
      effort: curseurEffort.lire(),
      douleur: douleurChoisie()
        ? { endroit: champs.endroit.value || null, cote: champs.cote.value || null, intensite: curseurIntensite.lire() }
        : null
    };

    try {
      Stockage.enregistrerSortie(sortie);
    } catch (erreur) {
      // On reste sur le formulaire : rien de ce qui a été saisi n'est perdu.
      return signalerErreur(erreur.message + ' Ta saisie est toujours là.');
    }
    Brouillons.effacer('courir');
    Outils.demanderConservation();
    document.dispatchEvent(new Event('foulee:saisie'));
    document.activeElement.blur();
    afficherListe(sortieModifiee ? 'Sortie modifiée.' : 'Sortie enregistrée.');
  }

  // --- Boutons ---

  el('bouton-jai-couru').addEventListener('click', () => commencer(null));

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
    if (sortieModifiee) afficherDetail(sortieModifiee);
    else afficherListe();
  });

  // Un point d'un graphique, dans Progrès. Une saisie commencée reste proposée dans la liste.
  document.addEventListener('foulee:ouvrir-sortie', (event) => {
    const sortie = Stockage.listerSorties().find((s) => s.id === event.detail);
    if (!sortie) return;
    afficherPage('courir');
    afficherDetail(sortie, true);
  });

  el('bouton-retour-liste').addEventListener('click', () => {
    if (ouverteDepuisProgres) {
      afficherListe();
      afficherPage('progres');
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

  el('garmin-actualiser').addEventListener('click', () => Garmin.actualiser());

  el('bouton-retour-plan').addEventListener('click', () => afficherListe());
  document.addEventListener('foulee:plan', () => {
    listeAncienne = true;
    if (!vues.liste.hidden && !el('page-courir').hidden) remplirListe();
  });

  // Une mise à jour Garmin complète la liste, sans déranger un formulaire ou un détail ouvert.
  document.addEventListener('foulee:garmin', () => {
    el('garmin-actualiser').disabled = Garmin.enMiseAJour();
    listeAncienne = true;
    if (!vues.liste.hidden && !el('page-courir').hidden) remplirListe();
  });
  el('bouton-retour').addEventListener('click', () => {
    if (listeAncienne && !vues.liste.hidden && !el('page-courir').hidden) remplirListe();
  });

  Outils.cacherOngletsPendantSaisie(formulaire);
  afficherListe();
})();
