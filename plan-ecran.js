// Affichage du plan : la semaine et une séance dans Courir, « Mon plan » dans les Réglages.
const PlanEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer, formaterDate } = Outils;
  const TAILLE_MAXIMUM = 2000000; // un plan est un petit fichier de texte

  let semaineAffichee = null; // le lundi de la semaine choisie, ou null pour la semaine en cours
  let seanceOuverte = null;   // l'identifiant de la séance affichée en détail

  const lirePlan = () => {
    const donnees = Stockage.lire();
    return { ...donnees, seances: Plan.listerSeances(donnees.plan, donnees.changements) };
  };
  const prevenir = () => document.dispatchEvent(new Event('foulee:plan'));

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  function decrireEtat(s) {
    if (s.etat === 'faite') return '✓ Faite';
    if (s.etat === 'passee') return 'Sautée';
    return s.date < Outils.dateDuJour() ? 'Pas faite' : '';
  }

  // --- La course ou l'activité du jour est-elle la séance ? ---

  function creerProposition(seance, faite, apres) {
    const carte = creer('div', 'brouillon question-seance');
    const course = Activites.estCourse(faite.type);
    const duree = faite.dureeSec ? Activites.formaterHeures(faite.dureeSec).replace(/ /g, '\u00a0') : '';
    const chiffres = faite.distanceKm ? Activites.formaterDistance(faite.distanceKm) : duree;
    const question = creer('p', '', course ? 'C\'était ta séance ?' : [Activites.nom(faite.type), duree].filter(Boolean).join(', ') + '\u00a0: c\'était ta séance\u00a0?');
    question.append(creer('span', 'precision', [seance.titre, course && chiffres ? chiffres + ' courus' : ''].filter(Boolean).join(' · ')));
    const erreur = creer('p', 'message erreur');
    const repondre = (action) => () => {
      try {
        Stockage.adapterPlan({ seanceId: seance.id, action, ...Plan.lier(faite) });
        apres();
        prevenir();
      } catch (e) {
        erreur.textContent = e.message;
      }
    };
    const boutons = creer('div', 'boutons');
    boutons.append(creerBouton('bouton-secondaire', 'Non', repondre('refuser')), creerBouton('bouton-secondaire', 'Oui', repondre('faire')));
    carte.append(question, boutons, erreur);
    return carte;
  }

  // --- La semaine ---

  function afficherSemaine() {
    const donnees = Stockage.lire();
    const { plan, seances } = lirePlan();
    el('plan-vide').hidden = Boolean(plan);
    el('plan-semaine').hidden = !plan;
    if (!plan) return;

    const debuts = plan.semaines.map((s) => s.debut);
    const premiere = debuts[0];
    const derniere = debuts[debuts.length - 1];
    let debut = semaineAffichee || Outils.lundiDe(Outils.dateDuJour());
    if (debut < premiere) debut = premiere;
    if (debut > derniere) debut = derniere;
    el('plan-precedente').disabled = debut === premiere;
    el('plan-suivante').disabled = debut === derniere;
    el('plan-precedente').onclick = () => { semaineAffichee = Outils.decalerDate(debut, -7); afficherSemaine(); };
    el('plan-suivante').onclick = () => { semaineAffichee = Outils.decalerDate(debut, 7); afficherSemaine(); };

    const semaine = plan.semaines.find((s) => s.debut === debut);
    el('plan-titre').textContent = 'Semaine du ' + Outils.formaterJour(debut);
    el('plan-phase').textContent = semaine ? [semaine.phase, semaine.allegee ? 'semaine allégée' : null].filter(Boolean).join(' · ') : '';

    const fin = Outils.decalerDate(debut, 6);
    el('plan-alertes').replaceChildren(...Plan.trouverEnchainements(seances)
      .filter(([a, b]) => b.date >= debut && a.date <= fin)
      .map(([a, b]) => creer('p', 'message attention', '⚠︎ Deux séances exigeantes se suivent : « ' + a.titre + ' » et « ' + b.titre + ' ».')));

    const propositions = Plan.proposerFaites(seances, donnees);
    const lireJour = Semaine.preparer(donnees, Outils.dateDuJour());
    const jours = [];
    for (let i = 0; i < 7; i++) {
      jours.push(creerJour(lireJour(Outils.decalerDate(debut, i)), propositions));
    }
    el('plan-jours').replaceChildren(...jours);
  }

  function creerJour(jour, propositions) {
    const { date, seances } = jour;
    const present = date === Outils.dateDuJour();
    const ligne = creer('li', present ? 'plan-jour jour-present' : 'plan-jour');
    const contenu = creer('div', 'plan-seances');
    ligne.append(Semaine.creerRond(jour), contenu);
    contenu.append(creer('p', 'plan-date', Outils.formaterCourt(date) + (present ? ' · aujourd\'hui' : '')));
    if (!seances.length) contenu.append(creer('p', 'plan-repos', 'Repos'));
    seances.forEach((s) => {
      const bouton = creerBouton(s.etat === 'passee' ? 'seance-passee' : '', undefined, () => ouvrirSeance(s.id));
      const textes = creer('span', 'course-textes');
      textes.append(creer('b', '', s.titre));
      const infos = [Plan.resumer(s), s.date !== s.jourPrevu ? 'déplacée, prévue ' + Outils.formaterJour(s.jourPrevu, true) : ''].filter(Boolean).join(' · ');
      if (infos) textes.append(creer('span', '', infos));
      bouton.append(textes);
      const etat = decrireEtat(s);
      if (etat) bouton.append(creer('span', s.etat === 'faite' ? 'seance-etat faite' : 'seance-etat', etat));
      bouton.append(Icones.creer('suivant'));
      contenu.append(bouton);
      if (propositions.has(s.id)) contenu.append(creerProposition(s, propositions.get(s.id), () => {}));
    });
    return ligne;
  }

  // --- Une séance ---

  function ouvrirSeance(id) {
    seanceOuverte = id;
    el('seance-message').textContent = '';
    if (!afficherSeance()) return;
    el('courir-liste').hidden = true;
    el('courir-seance').hidden = false;
    window.scrollTo(0, 0);
    el('seance-titre').focus({ preventScroll: true });
  }

  function afficherSeance() {
    const donnees = lirePlan();
    const { seances, sorties, activites } = donnees;
    const s = seances.find((x) => x.id === seanceOuverte);
    if (!s) return false;
    el('seance-titre').textContent = s.titre;
    el('seance-quand').textContent = formaterDate(s.date, true) + (s.date !== s.jourPrevu ? ' (prévue ' + Outils.formaterJour(s.jourPrevu, true) + ')' : '');
    const sortie = s.sortieId && sorties.find((x) => x.id === s.sortieId);
    const activite = s.activiteId && activites.find((x) => x.id === s.activiteId);
    const lignes = [
      ['Genre', Plan.GENRES[s.genre] + (s.facultative ? ', facultative' : '')],
      ['Durée', s.dureeMin ? s.dureeMin + ' min' : null],
      ['Distance', s.distanceKm ? Plan.formaterKm(s.distanceKm) : null],
      ['Cœur, maximum', s.fcMax ? s.fcMax + ' bpm' : null],
      ['État', decrireEtat(s) || 'À faire'],
      ['Course faite', sortie ? [sortie.distanceKm ? Activites.formaterDistance(sortie.distanceKm) : null, sortie.dureeSec ? Activites.formaterDuree(sortie.dureeSec) : null].filter(Boolean).join(' · ') : null],
      ['Activité faite', activite ? [Activites.nom(activite.type), activite.dureeSec ? Activites.formaterHeures(activite.dureeSec) : null].filter(Boolean).join(' · ') : null]
    ];
    el('seance-chiffres').replaceChildren(...lignes.filter((l) => l[1]).map(([nom, valeur]) => {
      const bloc = creer('div');
      bloc.append(creer('dt', '', nom), creer('dd', '', valeur));
      return bloc;
    }));
    el('seance-detail').textContent = s.detail;
    el('seance-legere').textContent = s.legere ? 'Version légère : ' + s.legere : '';

    const proposition = Plan.proposerFaites(seances, donnees).get(s.id);
    el('seance-proposition').replaceChildren(...(proposition ? [creerProposition(s, proposition, afficherSeance)] : []));

    // Le jour : seulement ceux de la même semaine.
    el('seance-deplacer').hidden = Boolean(s.etat);
    const choix = el('seance-jour');
    choix.replaceChildren(...[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const date = Outils.decalerDate(s.semaine, i);
      return new Option(Outils.formaterJour(date, true) + (date === s.jourPrevu ? ' (jour prévu)' : ''), date);
    }));
    choix.value = s.date;

    const boutons = [];
    if (!s.etat) {
      boutons.push(['Marquer comme faite', 'faire', 'Séance faite.'], ['Sauter cette séance', 'passer', 'Séance sautée. Elle n\'est pas ajoutée aux jours suivants.']);
    } else boutons.push([s.etat === 'passee' ? 'Remettre cette séance' : 'Remettre à faire', 'remettre', 'Séance remise à faire.']);
    if (s.date !== s.jourPrevu) boutons.push(['Revenir au plan d\'origine', 'retablir', 'Séance remise comme dans le plan.']);
    el('seance-boutons').replaceChildren(...boutons.map(([nom, action, message]) => creerBouton('bouton-secondaire', nom, () => changer({ action }, message))));
    return true;
  }

  function changer(adaptation, message) {
    const zone = el('seance-message');
    zone.classList.remove('erreur');
    try {
      Stockage.adapterPlan({ seanceId: seanceOuverte, ...adaptation });
      afficherSeance();
      const { seances } = lirePlan();
      const suite = Plan.trouverEnchainements(seances).find((paire) => paire.some((s) => s.id === seanceOuverte));
      zone.textContent = message + (suite && adaptation.action !== 'faire'
        ? ' Attention : « ' + suite[0].titre + ' » et « ' + suite[1].titre + ' » se suivent. C\'est toi qui choisis.' : '');
      prevenir();
    } catch (erreur) {
      zone.classList.add('erreur');
      zone.textContent = erreur.message;
    }
  }

  el('seance-jour').addEventListener('change', () => {
    const date = el('seance-jour').value;
    changer({ action: 'deplacer', date }, 'Séance placée ' + Outils.formaterJour(date, true) + '.');
  });

  // --- Réglages : Mon plan ---

  function decrirePlan(plan) {
    const seances = Plan.listerSeances(plan, []);
    return '« ' + plan.nom + ' », ' + (seances.length > 1 ? seances.length + ' séances' : '1 séance')
      + ', du ' + Outils.formaterJour(seances[0].jourPrevu) + ' au ' + formaterDate(seances[seances.length - 1].jourPrevu, true).toLowerCase()
      + (plan.course ? '. Course : ' + plan.course.nom + ', ' + formaterDate(plan.course.date, true).toLowerCase() + (plan.course.dateConfirmee ? '' : ' (date à confirmer)') : '');
  }

  function afficherReglages(message, estErreur) {
    let plan = null;
    try {
      ({ plan } = Stockage.lire());
    } catch (erreur) { /* déjà expliqué dans les autres écrans */ }
    el('plan-etat').textContent = plan ? decrirePlan(plan) + '.' : 'Aucun plan pour l\'instant. Ton assistant te l\'envoie dans un fichier.';
    el('plan-importer').textContent = plan ? 'Remplacer le plan' : 'Importer un plan';
    el('plan-supprimer').hidden = !plan;
    el('plan-message').classList.toggle('erreur', Boolean(estErreur));
    el('plan-message').textContent = message || '';
  }

  // Pour un fichier choisi ici, ou un plan envoyé par l'assistant. Renvoie faux si on préfère ne rien changer.
  function confirmerPlan(nouveau) {
    const { plan } = Stockage.lire();
    const question = (plan ? 'Remplacer le plan actuel par ' : 'Importer ') + decrirePlan(nouveau) + ' ?'
      + (plan ? ' Les séances des jours passés et celles déjà faites sont gardées.' : '');
    if (!confirm(question)) return false;
    Stockage.remplacerPlan(nouveau);
    Outils.demanderConservation();
    semaineAffichee = null;
    afficherReglages(plan ? 'Plan remplacé.' : 'Plan importé.');
    prevenir();
    return true;
  }

  el('plan-importer').addEventListener('click', () => el('plan-fichier').click());
  el('plan-fichier').addEventListener('change', async () => {
    const fichier = el('plan-fichier').files[0];
    if (!fichier) return;
    try {
      if (fichier.size > TAILLE_MAXIMUM) throw new Error('Ce fichier est trop gros pour être un plan.');
      const nouveau = Plan.verifierFichier(await fichier.text());
      if (!confirmerPlan(nouveau)) afficherReglages('Import annulé. Rien n\'a changé.');
    } catch (erreur) {
      afficherReglages(erreur.message + ' Rien n\'a changé.', true);
    } finally {
      el('plan-fichier').value = '';
    }
  });

  el('plan-supprimer').addEventListener('click', () => {
    if (!confirm('Supprimer le plan ? Les séances et ce que tu as noté dessus seront effacés. Tes courses restent.')) return;
    try {
      Stockage.supprimerPlan();
      semaineAffichee = null;
      afficherReglages('Plan supprimé.');
      prevenir();
    } catch (erreur) {
      afficherReglages(erreur.message, true);
    }
  });

  el('bouton-reglages').addEventListener('click', () => afficherReglages());
  document.addEventListener('foulee:donnees-restaurees', () => {
    semaineAffichee = null;
    afficherReglages();
  });
  document.querySelector('.onglets [data-page="courir"]').addEventListener('click', () => { semaineAffichee = null; });

  return { afficherSemaine, ouvrirSeance, creerProposition, decrirePlan, confirmerPlan };
})();
