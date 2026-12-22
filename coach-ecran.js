// Aujourd'hui, en haut : le compte à rebours, la décision du matin et les deux questions.
// Les règles sont dans coach.js.
const CoachEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const NOMS = { vert: 'Vert', orange: 'Orange', rouge: 'Rouge', repos: 'Repos' };
  const existe = (v) => v !== null && v !== undefined;

  let jourAffiche = null;
  let modification = false;    // les questions sont rouvertes pour corriger une réponse
  let choixOuvert = false;     // « Je ne le sens pas » vient d'être touché
  let douleurEnCours = false;  // « Oui » touché, mais douleur pas encore enregistrée

  // --- Affichage ---

  function afficher(donnees, date) {
    if (jourAffiche !== date) {
      jourAffiche = date;
      modification = false;
      choixOuvert = false;
      douleurEnCours = false;
    }
    const { plan, sorties } = donnees;
    const toutes = Plan.listerSeances(plan, donnees.changements);
    const seances = toutes.filter((s) => s.date === date && s.etat !== 'passee');
    const decision = Coach.decider({ ...donnees, date, seances });
    const point = garderDecision(donnees.points.find((p) => p.date === date) || { date }, decision, seances, plan);

    afficherCompteARebours(plan, date);
    afficherDecision(decision, point, seances, plan);
    afficherChoix(decision, point, seances);
    afficherQuestions(point);
    afficherDemain(plan, toutes, date);

    const duJour = Plan.proposerSorties(toutes, sorties);
    el('coach-propositions').replaceChildren(...seances.filter((s) => duJour.has(s.id))
      .map((s) => PlanEcran.creerProposition(s, duJour.get(s.id), () => {})));
  }

  function afficherCompteARebours(plan, date) {
    const course = plan && plan.course;
    const jours = course ? Outils.ecartJours(date, course.date) : -1;
    el('compte-a-rebours').hidden = jours < 0;
    if (jours < 0) return;
    el('compte-a-rebours').textContent = (jours === 0 ? 'C\'est aujourd\'hui : ' : jours === 1 ? 'Demain : ' : 'Dans ' + jours + ' jours : ')
      + course.nom + (course.distanceKm ? ', ' + Plan.formaterKm(course.distanceKm) : '') + (course.dateConfirmee ? '' : ' (date à confirmer)');
  }

  // Garde la décision du jour, pour pouvoir dire pourquoi elle a changé. N'écrit que si quelque chose change.
  function garderDecision(point, decision, seances, plan) {
    const nouvelle = {
      cle: JSON.stringify([decision.couleur, decision.motif, decision.titre, decision.seances.map((s) => [s.id, s.titre])]),
      seances: JSON.stringify(seances.map((s) => [s.id, s.titre])),
      faits: Object.fromEntries(decision.signaux.map((s) => [s.code, s.texte]))
    };
    if (!plan) return { ...point, decision: nouvelle };
    const avant = point.decision;
    if (avant && avant.cle === nouvelle.cle && JSON.stringify(avant.faits) === JSON.stringify(nouvelle.faits) && avant.seances === nouvelle.seances) return point;
    let changement = avant ? avant.changement : null;
    if (avant && avant.cle !== nouvelle.cle) changement = 'Changé à ' + Outils.heureActuelle() + ' : ' + Coach.expliquerChangement(avant, nouvelle) + '.';
    return Stockage.enregistrerPoint({ date: point.date, decision: { ...nouvelle, changement } });
  }

  // Un choix ne vaut que pour la décision qu'on avait sous les yeux. Le repos, lui, reste toujours possible.
  function choixActif({ choix, decision }) {
    return choix && (choix.quoi === 'repos' || choix.cle === decision.cle) ? choix.quoi : null;
  }

  function creerSeance({ titre, infos, texte }) {
    const bloc = creer('div', 'coach-seance');
    bloc.append(creer('p', 'coach-seance-titre', titre));
    if (infos) bloc.append(creer('p', 'coach-seance-infos', infos));
    if (texte) bloc.append(creer('p', 'coach-seance-texte', texte));
    return bloc;
  }

  const prevues = (seances) => seances.map((s) => ({ titre: s.titre, infos: Plan.resumer(s), texte: s.detail }));

  function afficherDecision(decision, point, seances, plan) {
    const pastille = el('coach-couleur');
    pastille.textContent = NOMS[decision.couleur];
    pastille.className = 'pastille pastille-' + decision.couleur;
    el('coach-titre').textContent = !plan && decision.couleur === 'repos' ? 'Pas encore de plan' : decision.titre;
    el('coach-explication').textContent = decision.explication;
    el('coach-changement').textContent = point.decision.changement || '';
    el('coach-consulter').textContent = decision.consulter ? 'Cette douleur revient ou elle est forte : parles-en à un médecin ou à un kiné.' : '';

    const choix = seances.length ? choixActif(point) : null;
    let liste = decision.seances;
    let ton = '';
    if (choix === 'repos') {
      ton = 'Ton choix : repos. La séance n\'est pas reportée.';
      liste = [];
    } else if (choix === 'legere') {
      ton = 'Ton choix : la version légère.';
      if (decision.couleur === 'vert') liste = seances.map((s) => Coach.alleger(s, false));
    } else if (choix === 'prevue') {
      ton = 'Ton choix : la séance prévue.';
      liste = prevues(seances);
    } else if (decision.couleur === 'rouge' && seances.length) {
      ton = 'Mis de côté : ' + seances.filter((s) => !liste.some((x) => x.id === s.id)).map((s) => s.titre).join(', ');
    }
    el('coach-choix-fait').textContent = ton;
    el('coach-avertissement').textContent = choix === 'prevue' && estRougeDouleur(decision)
      ? '⚠︎ Tu as noté une douleur. Courir dessus peut l\'aggraver. Arrête-toi si elle est là.' : '';
    if (!plan && !choix) el('coach-seances').replaceChildren(creer('p', '', 'Importe ton plan dans les Réglages, partie « Mon plan ».'));
    else el('coach-seances').replaceChildren(...liste.map(creerSeance));

    const faites = seances.filter((s) => s.etat === 'faite');
    el('coach-faite').textContent = faites.length ? '✓ Faite : ' + faites.map((s) => s.titre).join(', ') : '';
  }

  const estRougeDouleur = (decision) => decision.couleur === 'rouge' && decision.motif === 'douleur';

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  function afficherChoix(decision, point, seances) {
    const zone = el('coach-choix');
    zone.replaceChildren();
    if (!seances.some((s) => s.etat !== 'faite')) return; // rien à décider
    const choisir = (quoi) => () => {
      if (quoi === 'prevue' && estRougeDouleur(decision)
        && !confirm('Tu as noté une douleur aujourd\'hui. Faire la séance prévue peut l\'aggraver. La choisir quand même ?')) return;
      choixOuvert = false;
      enregistrer({ choix: quoi ? { quoi, cle: point.decision.cle } : null });
    };

    if (choixActif(point)) {
      zone.append(creerBouton('bouton-texte', 'Revenir à l\'avis du coach', choisir(null)));
    } else if (choixOuvert) {
      const boutons = creer('div', 'boutons');
      boutons.append(creerBouton('bouton-secondaire', 'Repos', choisir('repos')), creerBouton('bouton-secondaire', 'Version légère', choisir('legere')));
      zone.append(boutons, creerBouton('bouton-texte', 'Annuler', () => { choixOuvert = false; actualiser(); }));
    } else {
      if (decision.couleur !== 'rouge') {
        zone.append(creerBouton('bouton-secondaire', 'Je ne le sens pas', () => { choixOuvert = true; actualiser(); }));
      }
      if (decision.couleur !== 'vert') zone.append(creerBouton('bouton-texte', 'Faire quand même la séance prévue', choisir('prevue')));
    }
  }

  function afficherDemain(plan, seances, date) {
    const demain = Outils.decalerDate(date, 1);
    const liste = seances.filter((s) => s.date === demain && s.etat !== 'passee');
    el('coach-demain').hidden = !plan;
    el('coach-demain').textContent = 'Demain : ' + (liste.length
      ? liste.map((s) => s.titre + (Plan.resumer(s) ? ' (' + Plan.resumer(s) + ')' : '')).join(' et ')
      : 'repos prévu') + '.';
  }

  // --- Les deux questions ---

  const formulaire = el('point-formulaire');
  Object.entries(Outils.ENDROITS).forEach(([valeur, nom]) => el('point-endroit').add(new Option(nom, valeur)));

  function afficherQuestions(point) {
    const complet = existe(point.ressenti) && point.douleur !== undefined;
    const ferme = complet && !modification && !douleurEnCours;
    formulaire.hidden = ferme;
    el('point-resume').hidden = !ferme;
    if (ferme) {
      const d = point.douleur;
      el('point-texte').textContent = 'Ressenti ' + point.ressenti + '/5 · '
        + (d ? 'Douleur ' + d.intensite + '/10, ' + Outils.ENDROITS[d.endroit].toLowerCase() + (d.marche ? ', même en marchant' : '') : 'Pas de douleur');
      return;
    }
    el('point-fermer').hidden = !complet;
    formulaire.elements.ressenti.forEach((r) => { r.checked = Number(r.value) === point.ressenti; });
    if (douleurEnCours) return; // ne pas effacer ce qui est en train d'être rempli
    const d = point.douleur;
    formulaire.elements['point-douleur'].forEach((r) => { r.checked = r.value === (d ? 'oui' : d === false ? 'non' : ''); });
    el('point-details').hidden = !d;
    el('point-endroit').value = d ? d.endroit : '';
    el('point-intensite').value = d ? d.intensite : 1;
    formulaire.elements['point-marche'].value = d && d.marche ? 'oui' : 'non';
    el('point-erreur').textContent = '';
    decrireIntensite();
  }

  function decrireIntensite() {
    const texte = el('point-intensite').value + '/10';
    el('point-intensite-valeur').textContent = texte;
    el('point-intensite').setAttribute('aria-valuetext', texte);
  }

  function enregistrer(changement) {
    try {
      Stockage.enregistrerPoint({ date: jourAffiche, ...changement });
      Outils.demanderConservation();
      el('coach-erreur').textContent = '';
    } catch (erreur) {
      el('coach-erreur').textContent = erreur.message;
      return;
    }
    actualiser();
  }

  const actualiser = () => document.dispatchEvent(new Event('foulee:coach'));

  formulaire.addEventListener('submit', (event) => event.preventDefault());
  formulaire.addEventListener('change', (event) => {
    const { name, value } = event.target;
    if (name === 'ressenti') enregistrer({ ressenti: Number(value) });
    else if (name === 'point-douleur' && value === 'non') {
      douleurEnCours = false;
      enregistrer({ douleur: false });
    } else {
      // La douleur est enregistrée avec son bouton, une fois complète.
      douleurEnCours = true;
      el('point-details').hidden = false;
    }
  });
  el('point-intensite').addEventListener('input', () => {
    douleurEnCours = true;
    decrireIntensite();
  });
  el('point-enregistrer').addEventListener('click', () => {
    const endroit = el('point-endroit').value;
    if (!endroit) {
      el('point-erreur').textContent = 'Choisis l\'endroit.';
      return;
    }
    douleurEnCours = false;
    modification = false;
    enregistrer({ douleur: { endroit, intensite: Number(el('point-intensite').value), marche: formulaire.elements['point-marche'].value === 'oui' } });
  });
  el('point-modifier').addEventListener('click', () => { modification = true; actualiser(); });
  el('point-fermer').addEventListener('click', () => { modification = false; douleurEnCours = false; actualiser(); });

  return { afficher };
})();
