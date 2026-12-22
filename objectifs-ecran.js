// La page « Mes objectifs », et les invitations montrées aussi dans Progrès et Aujourd'hui.
// Les règles sont dans objectifs.js.
const ObjectifsEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer, formaterDate, dateDuJour } = Outils;

  const vues = { liste: el('objectifs-liste'), course: el('objectif-course'), allure: el('objectif-allure'), resultat: el('objectif-resultat') };
  const temps = (nom) => ['heures', 'minutes', 'secondes'].map((partie) => el('objectif-' + nom + '-' + partie));

  let ouvert = null; // l'objectif du formulaire, ou null pour un nouveau

  // --- Mise en forme ---

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  function creerCarte(titre, textes, boutons) {
    const carte = creer('div', 'brouillon');
    carte.append(creer('p', 'doublon-titre', titre), ...textes.map((t) => creer('p', '', t)));
    const zone = creer('div', boutons.length > 2 ? 'pile' : 'boutons');
    zone.append(...boutons.map(([nom, action]) => creerBouton('bouton-secondaire', nom, action)));
    if (boutons.length) carte.append(zone);
    return carte;
  }

  function decrire(o) {
    if (o.genre === 'allure') return [o.date ? 'Pour le ' + Outils.formaterJour(o.date) + ' ' + o.date.slice(0, 4) : 'Sans date'];
    return [
      Objectifs.nommerDistance(o.distanceKm) + ' · ' + formaterDate(o.date) + (o.dateConfirmee ? '' : ' (à confirmer)'),
      [
        o.tempsViseSec ? 'Temps visé : ' + Activites.formaterDuree(o.tempsViseSec) : 'Temps visé à ajouter',
        o.tempsIdealSec ? 'idéal : ' + Activites.formaterDuree(o.tempsIdealSec) : null
      ].filter(Boolean).join(' · ')
    ];
  }

  function decrireResultat(o) {
    const { le, issue, tempsSec } = o.termine;
    const jour = Outils.formaterJour(le) + ' ' + le.slice(0, 4);
    if (issue === 'non-courue') return 'Pas courue';
    if (issue === 'atteint') return 'Atteint le ' + jour;
    if (!tempsSec) return 'Courue le ' + jour;
    const fin = !o.tempsViseSec ? '' : tempsSec <= o.tempsViseSec ? ', temps visé atteint' : ', temps visé : ' + Activites.formaterDuree(o.tempsViseSec);
    return 'Courue en ' + Activites.formaterDuree(tempsSec) + fin;
  }

  // --- Navigation ---

  function montrer(nom) {
    Object.keys(vues).forEach((cle) => { vues[cle].hidden = cle !== nom; });
    window.scrollTo(0, 0);
  }

  function changer(action, message) {
    try {
      Stockage.changerObjectifs(action);
    } catch (erreur) {
      dire(erreur.message, true);
      return false;
    }
    Outils.demanderConservation();
    document.dispatchEvent(new Event('foulee:saisie'));
    document.dispatchEvent(new Event('foulee:objectifs'));
    dire(message);
    return true;
  }

  function dire(message, estErreur) {
    el('objectifs-message').classList.toggle('erreur', Boolean(estErreur));
    el('objectifs-message').textContent = message || '';
  }

  // Depuis un autre écran : ouvre la page, puis le formulaire demandé.
  function aller(ouvrirVue) {
    montrer('liste');
    dire('');
    afficherPage('objectifs');
    if (ouvrirVue) ouvrirVue();
  }

  // --- Invitations ---

  // Ce qui attend une réponse. « tout » : aussi ce qui concerne le plan et le choix du principal.
  function creerInvitations({ objectifs, plan }, date, tout) {
    const cartes = Objectifs.aConfirmer(objectifs, date).map((o) => creerCarte('Tu l\'as courue ?', [o.nom + ', prévue le ' + Outils.formaterJour(o.date) + '.'], [
      ['Oui', () => aller(() => ouvrirResultat(o))],
      ['La date a changé', () => aller(() => ouvrirCourse(o))],
      ['Non, pas courue', () => changer((liste) => Objectifs.terminer(liste, o.id, { le: o.date, issue: 'non-courue' }), 'Course rangée dans « Terminés ».')]
    ]));
    if (!tout) return cartes;

    const course = Objectifs.coursePossible(objectifs, plan, date);
    if (course) {
      cartes.push(creerCarte('Ton plan prépare une course', [course.nom + ', ' + formaterDate(course.date, true).toLowerCase() + '. En faire ton objectif ?'], [
        ['Créer l\'objectif', () => aller(() => ouvrirCourse(null, course))]
      ]));
    }
    ['course', 'allure'].forEach((genre) => {
      const restants = Objectifs.enCours(objectifs, genre);
      if (!restants.length || Objectifs.principal(objectifs, genre)) return;
      cartes.push(creerCarte(genre === 'course' ? 'Quelle est ta prochaine course ?' : 'Quelle est ta prochaine allure visée ?', [],
        restants.map((o) => [Objectifs.nommer(o), () => suivre(o)])));
    });
    if (Objectifs.planDifferent(objectifs, plan)) {
      cartes.push(creer('p', 'message attention', 'Ton plan prépare encore une autre course. Demande un nouveau plan à ton assistant.'));
    }
    return cartes;
  }

  const suivre = (o) => changer((liste) => Objectifs.choisirPrincipal(liste, o.id), '« ' + Objectifs.nommer(o) + ' » est ton objectif principal.');

  // --- Liste ---

  function creerObjectif(o) {
    const ligne = creer('li');
    ligne.append(creer('p', 'objectif-nom', Objectifs.nommer(o)));
    if (o.principal) ligne.append(creer('p', 'objectif-principal', '★ Objectif principal'));
    ligne.append(...decrire(o).map((t) => creer('p', 'aide', t)));
    const boutons = creer('div', 'objectif-boutons');
    boutons.append(creerBouton('bouton-texte', 'Modifier', () => (o.genre === 'course' ? ouvrirCourse(o) : ouvrirAllure(o))));
    if (!o.principal) boutons.append(creerBouton('bouton-texte', 'Choisir comme principal', () => suivre(o)));
    boutons.append(creerBouton('bouton-texte', 'Atteint', () => {
      if (!confirm('Marquer « ' + Objectifs.nommer(o) + ' » comme atteint ?')) return;
      changer((liste) => Objectifs.terminer(liste, o.id, { le: dateDuJour(), issue: 'atteint' }), 'Bravo ! Objectif atteint. Tu peux choisir ou ajouter le suivant.');
    }));
    ligne.append(boutons);
    return ligne;
  }

  function creerTermine(o) {
    const ligne = creer('li');
    ligne.append(creer('p', 'objectif-nom', Objectifs.nommer(o)), creer('p', 'aide', decrireResultat(o)));
    if (o.genre === 'course') ligne.append(creer('p', 'aide', decrire(o)[0]));
    const boutons = creer('div', 'objectif-boutons');
    boutons.append(
      creerBouton('bouton-texte', 'Remettre en cours', () => changer((liste) => Objectifs.reprendre(liste, o.id), 'Objectif remis en cours.')),
      creerBouton('bouton-texte danger', 'Supprimer', () => supprimer(o))
    );
    ligne.append(boutons);
    return ligne;
  }

  function supprimer(o) {
    if (!confirm('Supprimer « ' + Objectifs.nommer(o) + ' » ? Tes courses ne sont pas touchées.')) return;
    if (changer((liste) => Objectifs.supprimer(liste, o.id), 'Objectif supprimé.')) montrer('liste');
  }

  function afficher() {
    let donnees;
    try {
      donnees = Stockage.lire();
    } catch (erreur) {
      dire(erreur.message, true);
      return;
    }
    const { objectifs } = donnees;
    const date = dateDuJour();
    const enCours = Objectifs.enCours(objectifs).sort((a, b) => b.principal - a.principal || ((a.date || '9999') < (b.date || '9999') ? -1 : 1));
    const termines = objectifs.filter((o) => o.termine).sort((a, b) => (a.termine.le < b.termine.le ? 1 : -1));
    el('objectifs-invitations').replaceChildren(...creerInvitations(donnees, date, true));
    el('objectifs-vide').hidden = enCours.length > 0;
    [['course', 'courses'], ['allure', 'allures']].forEach(([genre, nom]) => {
      const liste = enCours.filter((o) => o.genre === genre);
      el('objectifs-' + nom).replaceChildren(...liste.map(creerObjectif));
      el('objectifs-' + nom + '-titre').hidden = !liste.length;
    });
    el('objectifs-termines').replaceChildren(...termines.map(creerTermine));
    el('objectifs-termines-titre').hidden = !termines.length;
  }

  // --- Formulaire d'une course ---

  Object.entries(Objectifs.DISTANCES).sort((a, b) => a[0] - b[0]).forEach(([km, nom]) => el('objectif-distance').add(new Option(nom.charAt(0).toUpperCase() + nom.slice(1), km)));
  el('objectif-distance').add(new Option('Autre', 'autre'));
  const actualiserDistance = () => { el('objectif-autre').hidden = el('objectif-distance').value !== 'autre'; };
  el('objectif-distance').addEventListener('change', actualiserDistance);

  // « modele » : la course du plan, pour préremplir.
  function ouvrirCourse(objectif, modele) {
    ouvert = objectif;
    const o = objectif || modele || {};
    el('objectif-course-titre').textContent = objectif ? 'Modifier la course' : 'Nouvelle course';
    el('objectif-nom').value = o.nom || '';
    const connue = Object.keys(Objectifs.DISTANCES).find((d) => o.distanceKm && Objectifs.memeDistance(Number(d), o.distanceKm));
    el('objectif-distance').value = connue || (o.distanceKm ? 'autre' : '10');
    el('objectif-km').value = o.distanceKm && !connue ? String(o.distanceKm).replace('.', ',') : '';
    el('objectif-date').value = o.date || '';
    el('objectif-a-confirmer').checked = o.dateConfirmee === false;
    Outils.ecrireDuree(o.tempsViseSec, ...temps('vise'));
    Outils.ecrireDuree(o.tempsIdealSec, ...temps('ideal'));
    el('objectif-course-supprimer').hidden = !objectif;
    el('objectif-course-erreur').textContent = '';
    actualiserDistance();
    montrer('course');
    el('objectif-course-titre').focus({ preventScroll: true });
  }

  function signaler(zone, message, champ) {
    el(zone).textContent = message;
    if (champ) {
      champ.focus();
      champ.scrollIntoView({ block: 'center' });
    }
  }

  function enregistrerObjectif(valeurs, zone, message) {
    const maintenant = new Date().toISOString();
    const objectif = { principal: false, creeLe: maintenant, ...(ouvert || {}), ...valeurs, id: ouvert ? ouvert.id : Stockage.nouvelIdentifiant(), modifieLe: maintenant };
    if (!changer((liste) => {
      // Le principal a pu changer pendant la saisie.
      const actuel = liste.find((x) => x.id === objectif.id);
      return Objectifs.enregistrer(liste, actuel ? { ...objectif, principal: actuel.principal } : objectif);
    }, message)) {
      el(zone).textContent = el('objectifs-message').textContent;
      return;
    }
    if (document.activeElement) document.activeElement.blur();
    montrer('liste');
  }

  vues.course.addEventListener('submit', (event) => {
    event.preventDefault();
    const zone = 'objectif-course-erreur';
    const autre = el('objectif-distance').value === 'autre';
    const distanceKm = autre ? Outils.lireDistance(el('objectif-km')) : Number(el('objectif-distance').value);
    const vise = Outils.lireDuree(...temps('vise'));
    const ideal = Outils.lireDuree(...temps('ideal'));
    const correct = (v) => v === null || (v >= 60 && v <= 1000000);
    if (!el('objectif-nom').value.trim()) return signaler(zone, 'Donne un nom à la course.', el('objectif-nom'));
    if (!(distanceKm > 0)) return signaler(zone, 'La distance n\'est pas valide. Exemple : 15.', el('objectif-km'));
    if (!el('objectif-date').value) return signaler(zone, 'Choisis une date. Tu peux cocher « à confirmer ».', el('objectif-date'));
    if (!correct(vise)) return signaler(zone, 'Le temps visé n\'est pas valide. Les secondes vont de 0 à 59.', temps('vise')[1]);
    if (!correct(ideal)) return signaler(zone, 'Le temps idéal n\'est pas valide. Les secondes vont de 0 à 59.', temps('ideal')[1]);
    if (vise && ideal && ideal > vise) return signaler(zone, 'Le temps idéal doit être plus rapide que le temps visé.', temps('ideal')[1]);
    enregistrerObjectif({
      genre: 'course', nom: el('objectif-nom').value.trim(), distanceKm, date: el('objectif-date').value,
      dateConfirmee: !el('objectif-a-confirmer').checked, tempsViseSec: vise, tempsIdealSec: ideal
    }, zone, 'Course enregistrée.');
  });

  // --- Formulaire d'une allure ---

  function ouvrirAllure(objectif) {
    ouvert = objectif;
    const o = objectif || {};
    el('objectif-allure-titre').textContent = objectif ? 'Modifier l\'allure visée' : 'Nouvelle allure en footing';
    el('objectif-allure-minutes').value = o.allureSec ? Math.floor(o.allureSec / 60) : '';
    el('objectif-allure-secondes').value = o.allureSec ? String(o.allureSec % 60).padStart(2, '0') : '';
    el('objectif-fc').value = o.fc || '';
    el('objectif-allure-date').value = o.date || '';
    el('objectif-allure-supprimer').hidden = !objectif;
    el('objectif-allure-erreur').textContent = '';
    montrer('allure');
    el('objectif-allure-titre').focus({ preventScroll: true });
  }

  vues.allure.addEventListener('submit', (event) => {
    event.preventDefault();
    const zone = 'objectif-allure-erreur';
    const minutes = Outils.lireEntier(el('objectif-allure-minutes'));
    const secondes = Outils.lireEntier(el('objectif-allure-secondes')) || 0;
    const allureSec = minutes * 60 + secondes;
    const fc = Outils.lireEntier(el('objectif-fc'));
    if (!(allureSec >= 120 && allureSec <= 1200 && secondes < 60) || Number.isNaN(Outils.lireEntier(el('objectif-allure-secondes')))) {
      return signaler(zone, 'L\'allure n\'est pas valide. Exemple : 6 min 30 s par km.', el('objectif-allure-minutes'));
    }
    if (!(fc >= 80 && fc <= 220)) return signaler(zone, 'La fréquence cardiaque doit être entre 80 et 220.', el('objectif-fc'));
    enregistrerObjectif({ genre: 'allure', allureSec, fc, date: el('objectif-allure-date').value || null }, zone, 'Allure visée enregistrée.');
  });

  // --- Résultat d'une course ---

  let courses = [];

  function ouvrirResultat(objectif) {
    ouvert = objectif;
    const ecart = (s) => Math.abs((s.distanceKm || 0) - objectif.distanceKm);
    courses = Stockage.lire().sorties.filter((s) => s.date === objectif.date).sort((a, b) => ecart(a) - ecart(b));
    el('resultat-titre').textContent = objectif.nom;
    el('resultat-sortie').replaceChildren(
      ...courses.map((s) => new Option([s.heure, s.distanceKm ? Activites.formaterDistance(s.distanceKm) : null, s.dureeSec ? Activites.formaterDuree(s.dureeSec) : null].filter(Boolean).join(' · ') || 'Sortie sans chiffres', s.id)),
      new Option('Aucune de ces courses', '')
    );
    el('resultat-choix').hidden = !courses.length;
    el('resultat-aucune').hidden = courses.length > 0;
    el('resultat-erreur').textContent = '';
    remplirTemps();
    montrer('resultat');
    el('resultat-titre').focus({ preventScroll: true });
  }

  function remplirTemps() {
    const sortie = courses.find((s) => s.id === el('resultat-sortie').value);
    Outils.ecrireDuree(sortie ? sortie.dureeSec : null, ...temps('resultat'));
  }
  el('resultat-sortie').addEventListener('change', remplirTemps);

  vues.resultat.addEventListener('submit', (event) => {
    event.preventDefault();
    const duree = Outils.lireDuree(...temps('resultat'));
    if (duree !== null && !(duree > 0 && duree <= 1000000)) return signaler('resultat-erreur', 'Le temps n\'est pas valide. Les secondes vont de 0 à 59.', temps('resultat')[1]);
    const termine = { le: ouvert.date, issue: 'courue', tempsSec: duree, sortieId: el('resultat-sortie').value || null };
    if (!changer((liste) => Objectifs.terminer(liste, ouvert.id, termine), 'Résultat enregistré. Quel est ton prochain objectif ?')) {
      el('resultat-erreur').textContent = el('objectifs-message').textContent;
      return;
    }
    if (document.activeElement) document.activeElement.blur();
    montrer('liste');
  });

  // --- Boutons ---

  el('objectifs-ajouter-course').addEventListener('click', () => ouvrirCourse(null));
  el('objectifs-ajouter-allure').addEventListener('click', () => ouvrirAllure(null));
  ['course', 'allure'].forEach((genre) => {
    el('objectif-' + genre + '-annuler').addEventListener('click', () => montrer('liste'));
    el('objectif-' + genre + '-supprimer').addEventListener('click', () => supprimer(ouvert));
    Outils.cacherOngletsPendantSaisie(vues[genre]);
  });
  el('resultat-annuler').addEventListener('click', () => montrer('liste'));
  Outils.cacherOngletsPendantSaisie(vues.resultat);
  el('reglages-objectifs').addEventListener('click', () => aller());

  document.addEventListener('foulee:donnees-restaurees', () => montrer('liste'));
  ['foulee:page', 'foulee:objectifs', 'foulee:plan', 'foulee:donnees-restaurees', 'foulee:garmin'].forEach((nom) => document.addEventListener(nom, () => {
    if (!el('page-objectifs').hidden) afficher();
  }));

  return { aller, ouvrirCourse, ouvrirAllure, creerInvitations };
})();
