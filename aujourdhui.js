// Onglet Aujourd'hui : la date, la semaine, les tuiles et les activités du jour.
// La carte du coach est dans coach-ecran.js, les tuiles dans tuiles.js, les messages dans assistant.js.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  // --- La course visée ---

  // Suit l'objectif principal. Sans objectif de course, on garde la course du plan.
  function afficherCompteARebours({ objectifs, plan }, date) {
    const course = Objectifs.principal(objectifs, 'course') || (plan && plan.course);
    const jours = course ? Outils.ecartJours(date, course.date) : -1;
    const pastille = el('compte-a-rebours');
    pastille.hidden = jours < 0;
    if (jours < 0) return;
    const quand = jours === 0 ? 'C\'est aujourd\'hui' : jours === 1 ? 'Demain' : 'Dans ' + jours + ' jours';
    el('compte-a-rebours-texte').textContent = jours ? 'J-' + jours : 'Jour J';
    pastille.setAttribute('aria-label', quand + ' : ' + course.nom);
    pastille.onclick = () => Panneau.ouvrir('course', course.nom, [
      creer('p', 'grand-chiffre', quand),
      creer('p', '', [Outils.formaterDate(course.date, true), course.distanceKm ? Objectifs.nommerDistance(course.distanceKm) : ''].filter(Boolean).join(' · ') + (course.dateConfirmee ? '' : ' (date à confirmer)')),
      creerBouton('bouton-secondaire bouton-carte', 'Mes objectifs', () => afficherPage('objectifs'))
    ]);
  }

  // --- La semaine ---

  function afficherSemaine(donnees, date) {
    const lireJour = Semaine.preparer(donnees, date);
    const lundi = Outils.lundiDe(date);
    el('semaine').replaceChildren(...LETTRES.map((lettre, i) => {
      const jour = lireJour(Outils.decalerDate(lundi, i));
      const estAujourdhui = jour.date === date;
      const bouton = creerBouton('jour-semaine' + (estAujourdhui ? ' jour-present' : ''), undefined, () => {
        if (estAujourdhui && donnees.plan) CoachEcran.ouvrir();
        else ouvrirJour(jour, donnees);
      });
      bouton.setAttribute('aria-label', Outils.formaterJour(jour.date, true) + (estAujourdhui ? ', aujourd\'hui' : '') + ' : ' + [jour.mot, ...jour.seances.map((s) => s.titre)].join(', '));
      if (estAujourdhui) bouton.setAttribute('aria-current', 'date');
      bouton.append(creer('span', '', lettre), Semaine.creerRond(jour), creer('span', 'jour-numero', String(Number(jour.date.slice(8)))));
      const element = creer('li');
      element.append(bouton);
      return element;
    }));
  }

  function ouvrirJour({ date, mot, seances, faites }, donnees) {
    const contenu = seances.flatMap((s) => {
      const bloc = creer('div', 'coach-seance');
      bloc.append(creer('p', 'coach-seance-titre', s.titre), creer('p', 'coach-seance-infos', [Plan.GENRES[s.genre], Plan.resumer(s)].filter(Boolean).join(' · ')));
      if (s.detail) bloc.append(creer('p', 'coach-seance-texte', s.detail));
      return [bloc, creerBouton('bouton-secondaire bouton-carte', 'Déplacer ou changer', () => document.dispatchEvent(new CustomEvent('foulee:ouvrir-seance', { detail: s.id })))];
    });
    if (!seances.length) contenu.push(creer('p', '', donnees.plan ? 'Repos prévu.' : 'Pas encore de plan. Importe-le dans les Réglages, partie « Mon plan ».'));
    if (faites.length) contenu.push(creer('h3', '', 'Fait'), creerActivites(faites));
    Panneau.ouvrir('jour', Outils.formaterDate(date, true) + (seances.length ? ' · ' + mot : ''), contenu);
  }

  // --- Les activités du jour ---

  function creerActivites(liste) {
    const zone = creer('ul', 'lignes');
    zone.append(...[...liste].sort(Activites.plusRecente).reverse().map((a) => {
      const course = Activites.estCourse(a.type);
      const infos = [a.distanceKm ? Activites.formaterDistance(a.distanceKm) : null, a.dureeSec ? Activites.formaterHeures(a.dureeSec) : null].filter(Boolean).join(' · ');
      const ligne = course ? creerBouton('', undefined, () => document.dispatchEvent(new CustomEvent('foulee:ouvrir-sortie', { detail: a.id }))) : creer('p', 'activite-courte');
      ligne.append(Icones.creer(Icones.pourActivite(a.type)), creer('span', 'activite-nom', Activites.nom(a.type)), creer('span', 'aliment-infos', infos));
      const element = creer('li');
      element.append(ligne);
      return element;
    }));
    return zone;
  }

  // --- Affichage ---

  // Une phrase seulement s'il y a quelque chose à régler.
  function afficherEtat() {
    const probleme = Garmin.probleme();
    el('aujourdhui-etat').textContent = !Garmin.estConnecte() ? 'Connecte Garmin dans les Réglages pour remplir ces tuiles.'
      : probleme || (Garmin.relaisAncien() ? 'Ton relais doit être mis à jour. Voir les Réglages.' : '');
    el('aujourdhui-etat').classList.toggle('attention', Boolean(probleme));
  }

  function afficher() {
    const date = Outils.dateDuJour();
    el('aujourdhui-date').textContent = Outils.formaterDate(date, true);
    afficherEtat();
    try {
      const donnees = Stockage.lire();
      afficherCompteARebours(donnees, date);
      CoachEcran.afficher(donnees, date);
      afficherSemaine(donnees, date);
      Tuiles.afficher(el('tuiles'), donnees);
      NicotineEcran.afficherLigne(donnees, date);
      const activites = [...donnees.sorties, ...donnees.activites].filter((a) => a.date === date);
      el('activites-du-jour').replaceChildren(...(activites.length ? [creerActivites(activites)] : []));
      el('aujourdhui-objectifs').replaceChildren(...ObjectifsEcran.creerInvitations(donnees, date, false));
      Assistant.afficherCartes(donnees, date);
      el('aujourdhui-contenu').hidden = false;
      el('aujourdhui-erreur').textContent = '';
    } catch (erreur) {
      el('aujourdhui-contenu').hidden = true;
      el('aujourdhui-erreur').textContent = erreur.message;
    }
  }

  document.addEventListener('foulee:page', () => { if (!el('page-aujourdhui').hidden) afficher(); });
  ['foulee:garmin', 'foulee:donnees-restaurees', 'foulee:plan', 'foulee:coach', 'foulee:assistant', 'foulee:objectifs', 'foulee:nicotine'].forEach((nom) => document.addEventListener(nom, () => {
    if (!el('page-aujourdhui').hidden) afficher();
  }));
  // L'appli peut rester ouverte en arrière-plan jusqu'au lendemain.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') afficher();
  });
  afficher();
})();
