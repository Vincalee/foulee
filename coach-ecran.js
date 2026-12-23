// Aujourd'hui : la carte du coach, les deux questions du matin et l'alerte santé.
// Les règles sont dans coach.js. La carte montre la décision, le panneau l'explique.
const CoachEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const { choixActif } = Coach;
  const existe = (v) => v !== null && v !== undefined;

  let jourAffiche = null;
  let douleurEnCours = false;  // « Oui » touché, mais douleur pas encore enregistrée
  let vue = null;              // ce qui est affiché : { decision, point, seances, plan, toutes, douleurs }

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  // --- Affichage ---

  function afficher(donnees, date) {
    if (jourAffiche !== date) {
      jourAffiche = date;
      douleurEnCours = false;
      if (Panneau.montre('reponses')) Panneau.fermer();
    }
    const { plan, sorties } = donnees;
    const toutes = Plan.listerSeances(plan, donnees.changements);
    const seances = toutes.filter((s) => s.date === date && s.etat !== 'passee');
    const decision = Coach.decider({ ...donnees, date, seances });
    const point = garderDecision(donnees.points.find((p) => p.date === date) || { date }, decision, seances, plan);
    const douleurs = Coach.listerDouleurs(donnees, Outils.decalerDate(date, 1 - Coach.SEUILS.consulterJours), date);
    vue = { decision, point, seances, plan, toutes, douleurs };

    afficherQuestions();
    afficherCarte();
    afficherSante();
    afficherChoix();
    Panneau.actualiser('coach', ...creerExplications());
    if (Panneau.montre('sante')) decision.consulter ? Panneau.actualiser('sante', ...creerSante()) : Panneau.fermer();

    const duJour = Plan.proposerSorties(toutes, sorties);
    el('coach-propositions').replaceChildren(...seances.filter((s) => duJour.has(s.id))
      .map((s) => PlanEcran.creerProposition(s, duJour.get(s.id), () => {})));
  }

  // Garde la décision du jour, pour pouvoir dire pourquoi elle a changé. N'écrit que si quelque chose change.
  function garderDecision(point, decision, seances, plan) {
    const nouvelle = {
      cle: Coach.ecrireCle(decision),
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

  const estRougeDouleur = (decision) => decision.couleur === 'rouge' && decision.motif === 'douleur';
  const aRepondu = ({ ressenti, douleur }) => existe(ressenti) && douleur !== undefined;
  const mesurer = (s) => [s.dureeMin ? s.dureeMin + ' min' : null, s.distanceKm ? Plan.formaterKm(s.distanceKm) : null].filter(Boolean).join(' · ');
  const nommer = (seances) => seances.map((s) => s.titre).join(' + ');
  const prevues = (seances) => seances.map((s) => ({ titre: s.titre, infos: Plan.resumer(s), texte: s.detail }));

  // Les séances retenues, après l'avis du coach et le choix de Vincent.
  function listerRetenues({ decision, point, seances }) {
    const choix = seances.length ? choixActif(point) : null;
    if (choix === 'repos') return { choix, liste: [] };
    if (choix === 'prevue') return { choix, liste: prevues(seances) };
    if (choix === 'legere' && decision.couleur === 'vert') return { choix, liste: seances.map((s) => Coach.alleger(s, false)) };
    return { choix, liste: decision.seances };
  }

  // La carte en trois informations : { couleur, icone, titre, sous }.
  function resumerCarte({ decision, point, seances, plan }) {
    const { choix, liste } = listerRetenues({ decision, point, seances });
    const faites = seances.filter((s) => s.etat === 'faite').length;
    const etat = !faites ? '' : faites === seances.length ? 'Faite' : faites + ' faite sur ' + seances.length;
    const ecrire = (couleur, icone, titre, ...sous) => ({ couleur, icone, titre, sous: [etat, ...sous].filter(Boolean).join(' · ') });

    if (choix === 'repos') return ecrire('repos', 'lune', 'Repos', 'Ton choix');
    if (choix === 'prevue') return ecrire(decision.couleur, 'alerte', nommer(seances), 'Ton choix, pas l\'avis du coach');
    if (decision.couleur === 'rouge') {
      const reste = decision.motif === 'fatigue' ? 'Marche tranquille possible'
        : liste.length ? 'Pas de course, gainage possible' : 'Pas de course ni de renforcement';
      return ecrire('rouge', 'pause', 'Repos', reste);
    }
    if (!seances.length) return plan ? ecrire('repos', 'lune', 'Repos prévu') : ecrire('repos', 'lune', 'Pas encore de plan', 'Importe-le dans les Réglages');
    if (decision.couleur === 'vert' && !choix) return ecrire('vert', 'coche', nommer(seances), seances.map(mesurer).filter(Boolean).join(' + '));
    const titre = liste.map((s) => s.titre.replace(/, version légère$/, '')).join(' + ');
    const seule = liste.length === 1 ? (liste[0].version === 'facile' ? liste[0].infos : liste[0].texte) : '';
    return ecrire('orange', 'moins', titre, choix ? 'Ton choix' : '', liste.some((s) => s.version) ? 'Version légère' : '', seule);
  }

  function afficherCarte() {
    const { decision, point, seances } = vue;
    const pret = aRepondu(point) && !douleurEnCours;
    const carte = el('carte-coach');
    el('coach-decision').hidden = !pret;
    document.body.dataset.coach = ''; // le rond du jour prend la couleur du coach
    if (!pret) {
      carte.className = 'coach coach-questions';
      const prevu = seances.filter((s) => s.etat !== 'faite');
      el('coach-prevu').textContent = prevu.length ? 'Prévu : ' + nommer(prevu) + (prevu.length === 1 && mesurer(prevu[0]) ? ', ' + mesurer(prevu[0]) : '') : '';
      return;
    }
    const { couleur, icone, titre, sous } = resumerCarte(vue);
    carte.className = 'coach coach-' + couleur;
    document.body.dataset.coach = couleur;
    el('coach-icone').replaceChildren(Icones.creer(icone));
    el('coach-ouvrir').textContent = titre;
    el('coach-sous').textContent = sous;
    el('coach-pastilles').replaceChildren(...creerPastilles(decision));
  }

  // Les raisons, en quatre pastilles. Une alerte l'emporte sur une donnée absente.
  const PASTILLES = [
    ['Nuit', 'lune', ['nuit']], ['Cœur', 'coeur', ['vfc', 'fcRepos']], ['Énergie', 'eclair', ['batterie', 'veille']], ['Corps', 'coche', ['ressenti', 'douleur', 'prudence']]
  ];

  function creerPastilles(decision) {
    return PASTILLES.map(([nom, icone, codes]) => {
      const enCause = decision.signaux.some((s) => codes.includes(s.code)) || (nom === 'Corps' && decision.consulter);
      const absente = !enCause && decision.manques.some((code) => codes.includes(code));
      const pastille = creer('li', enCause ? 'raison raison-en-cause' : 'raison');
      pastille.append(Icones.creer(enCause ? 'alerte' : absente ? 'question' : icone), creer('span', '', nom));
      pastille.append(creer('span', 'cache', enCause ? ' : à surveiller' : absente ? ' : donnée absente' : ' : dans tes habitudes'));
      return pastille;
    });
  }

  // --- L'alerte santé : jamais masquée, avec les règles de coach.js ---

  function trouverEndroit(douleurs) {
    const pire = [...douleurs].sort((a, b) => (b.intensite || 0) - (a.intensite || 0) || (a.date < b.date ? 1 : -1))[0];
    return pire && pire.endroit && pire.endroit !== 'autre' ? Outils.ENDROITS[pire.endroit] : 'Douleur';
  }

  function afficherSante() {
    const { decision, douleurs, point, seances } = vue;
    el('coach-sante').hidden = !decision.consulter;
    if (decision.consulter) el('coach-sante-texte').textContent = trouverEndroit(douleurs) + ' : vois un médecin avant de recourir';
    el('coach-avertissement').textContent = seances.length && choixActif(point) === 'prevue' && estRougeDouleur(decision)
      ? 'Tu as noté une douleur. Courir dessus peut l\'aggraver. Arrête-toi si elle est là.' : '';
  }

  function creerSante() {
    const liste = creer('ul', 'explication');
    liste.append(...[...vue.douleurs].sort((a, b) => (a.date < b.date ? 1 : -1)).map((d) => creer('li', '', [
      Outils.formaterCourt(d.date), d.endroit ? Outils.ENDROITS[d.endroit].toLowerCase() : '', d.intensite ? d.intensite + '/10' : '', d.marche ? 'même en marchant' : ''
    ].filter(Boolean).join(' · '))));
    return ['Avant de recourir', [
      creer('p', 'fort', 'Cette douleur revient ou elle est forte : parles-en à un médecin ou à un kiné.'),
      creer('p', '', 'Tes douleurs des ' + Coach.SEUILS.consulterJours + ' derniers jours :'), liste,
      creer('p', '', 'Ce message apparaît après ' + Coach.SEUILS.consulterFois + ' jours avec douleur en ' + Coach.SEUILS.consulterJours + ' jours, ou une douleur de ' + Coach.SEUILS.consulterIntensite + '/10 ou plus.')
    ]];
  }

  // --- Le panneau : la séance, les raisons, demain ---

  function creerSeance({ titre, infos, texte }) {
    const bloc = creer('div', 'coach-seance');
    bloc.append(creer('p', 'coach-seance-titre', titre));
    if (infos) bloc.append(creer('p', 'coach-seance-infos', infos));
    if (texte) bloc.append(creer('p', 'coach-seance-texte', texte));
    return bloc;
  }

  // Avec l'alerte santé, on n'écrit jamais « aucun signal » ni « pas de douleur » à côté.
  function expliquer({ explication, consulter }) {
    if (!consulter) return explication;
    return explication.replace(/^Aucun signal de fatigue( et pas de douleur)?/, 'Une douleur récente est à montrer à un médecin');
  }

  function creerExplications() {
    const { decision, point, seances, plan, toutes } = vue;
    const { choix, liste } = listerRetenues(vue);
    const lignes = (classe, ...textes) => textes.filter(Boolean).map((t) => creer('p', classe, t));
    const misDeCote = !choix && decision.couleur === 'rouge' && seances.filter((s) => !liste.some((x) => x.id === s.id));
    const faites = seances.filter((s) => s.etat === 'faite');
    const reste = seances.some((s) => s.etat !== 'faite');
    const demain = Outils.decalerDate(jourAffiche, 1);
    const suite = toutes.filter((s) => s.date === demain && s.etat !== 'passee');
    const titre = !plan && decision.couleur === 'repos' ? 'Pas encore de plan' : decision.titre;
    return [titre, [
      ...lignes('fort', { repos: 'Ton choix : repos. La séance n\'est pas reportée.', legere: 'Ton choix : la version légère.', prevue: 'Ton choix : la séance prévue.' }[choix],
        misDeCote && misDeCote.length ? 'Mis de côté : ' + nommer(misDeCote) + '.' : ''),
      ...liste.map(creerSeance),
      ...lignes('fort faite', faites.length ? '✓ Faite : ' + nommer(faites) : ''),
      ...(!plan && !choix ? lignes('', 'Importe ton plan dans les Réglages, partie « Mon plan ».') : []),
      creer('h3', '', 'Pourquoi'), ...lignes('', expliquer(decision), point.decision.changement),
      ...(plan ? [creer('h3', '', 'Demain'), creer('p', '', suite.length ? suite.map((s) => s.titre + (Plan.resumer(s) ? ' (' + Plan.resumer(s) + ')' : '')).join(' et ') + '.' : 'Repos prévu.')] : []),
      creer('h3', '', 'Mes réponses'), ...lignes('', decrireReponses(point, decision.consulter)),
      creerBouton('bouton-secondaire bouton-carte', aRepondu(point) ? 'Modifier mes réponses' : 'Répondre', ouvrirReponses),
      !choix && reste && decision.couleur !== 'vert' ? creerBouton('bouton-texte', 'Faire quand même la séance prévue', choisir('prevue')) : null
    ]];
  }

  function decrireReponses({ ressenti, douleur: d }, consulter) {
    return [
      existe(ressenti) ? 'Ressenti ' + ressenti + '/5' : 'Ressenti : pas de réponse',
      d ? 'Douleur ' + d.intensite + '/10, ' + Outils.ENDROITS[d.endroit].toLowerCase() + (d.marche ? ', même en marchant' : '')
        : d === false ? (consulter ? 'Douleur ce matin : non' : 'Pas de douleur') : 'Douleur : pas de réponse'
    ].join(' · ');
  }

  const ouvrir = () => Panneau.ouvrir('coach', ...creerExplications());
  el('coach-ouvrir').addEventListener('click', ouvrir);
  el('coach-sante').addEventListener('click', () => Panneau.ouvrir('sante', ...creerSante()));

  // --- « Je ne le sens pas » ---

  const choisir = (quoi) => () => {
    if (quoi === 'prevue' && estRougeDouleur(vue.decision)
      && !confirm('Tu as noté une douleur aujourd\'hui. Faire la séance prévue peut l\'aggraver. La choisir quand même ?')) return;
    const fait = enregistrer({ choix: quoi ? { quoi, cle: vue.point.decision.cle } : null });
    if (fait) Panneau.fermer();
  };

  function afficherChoix() {
    const { decision, point, seances } = vue;
    const zone = el('coach-choix');
    if (!seances.some((s) => s.etat !== 'faite')) zone.replaceChildren(); // rien à décider
    else if (choixActif(point)) zone.replaceChildren(creerBouton('bouton-contour', 'Revenir à l\'avis du coach', choisir(null)));
    else if (decision.couleur === 'rouge') zone.replaceChildren();
    else {
      zone.replaceChildren(creerBouton('bouton-contour', 'Je ne le sens pas', () => {
        const boutons = creer('div', 'boutons');
        boutons.append(creerBouton('bouton-secondaire', 'Repos', choisir('repos')), creerBouton('bouton-secondaire', 'Version légère', choisir('legere')));
        Panneau.ouvrir('choix', 'Je ne le sens pas', [creer('p', '', 'La séance n\'est pas reportée. Tu peux revenir en arrière.'), boutons]);
      }));
    }
  }

  // --- Les deux questions ---

  const formulaire = el('point-formulaire');
  Object.entries(Outils.ENDROITS).forEach(([valeur, nom]) => el('point-endroit').add(new Option(nom, valeur)));

  // Dans la carte : une question à la fois. Dans le panneau : les deux, pour corriger.
  function afficherQuestions() {
    const { point } = vue;
    const corrige = Panneau.montre('reponses');
    if (!corrige) el('coach-questions').append(formulaire);
    el('coach-questions').hidden = corrige || (aRepondu(point) && !douleurEnCours);
    const montrerDouleur = corrige || douleurEnCours || existe(point.ressenti);
    el('point-ressenti').hidden = !corrige && (existe(point.ressenti) || douleurEnCours);
    el('point-douleur').hidden = !montrerDouleur;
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

  function ouvrirReponses() {
    Panneau.ouvrir('reponses', 'Mes réponses', [formulaire, creerBouton('bouton-texte', 'Terminé', () => { douleurEnCours = false; ouvrir(); actualiser(); })]);
    afficherQuestions();
  }
  document.addEventListener('foulee:panneau-ferme', () => {
    if (formulaire.closest('#coach-questions')) return;
    douleurEnCours = false;
    if (vue && !el('page-aujourdhui').hidden) actualiser();
  });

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
      Panneau.fermer();
      el('coach-erreur').textContent = erreur.message;
      return false;
    }
    actualiser();
    return true;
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
    const corrige = Panneau.montre('reponses');
    const douleur = { endroit, intensite: Number(el('point-intensite').value), marche: formulaire.elements['point-marche'].value === 'oui' };
    if (enregistrer({ douleur }) && corrige) ouvrir();
  });

  return { afficher, ouvrir };
})();
