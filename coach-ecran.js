// Aujourd'hui : la carte du coach, les deux questions du matin et l'alerte santé.
// Les règles sont dans coach.js. La carte montre la décision, le panneau l'explique.
const CoachEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const { choixActif } = Coach;
  const existe = (v) => v !== null && v !== undefined;

  let jourAffiche = null;
  let douleurEnCours = false;  // « Oui » touché, mais douleur pas encore enregistrée
  let vue = null;              // ce qui est affiché : { decision, point, seances, plan, toutes, douleurs, trouvees }
  let recente = null;          // le dernier geste, qu'on peut annuler quelques secondes : { id, action, le }
  let minuterie;
  const SECONDES_POUR_ANNULER = 8;
  const DOUBLE_APPUI_MS = 600; // un double appui sur « C'est fait » ne doit pas annuler aussitôt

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
    const { plan } = donnees;
    const toutes = Plan.listerSeances(plan, donnees.changements);
    const seances = toutes.filter((s) => s.date === date && s.etat !== 'passee');
    const decision = Coach.decider({ ...donnees, date, seances });
    const point = garderDecision(donnees.points.find((p) => p.date === date) || { date }, decision, seances, plan);
    const douleurs = Coach.listerDouleurs(donnees, Outils.decalerDate(date, 1 - Coach.SEUILS.consulterJours), date);
    const trouvees = Plan.proposerFaites(toutes, donnees); // séance → course ou activité Garmin qui lui ressemble
    vue = { decision, point, seances, plan, toutes, douleurs, trouvees };

    afficherQuestions();
    afficherCarte();
    afficherSante();
    afficherChoix();
    Panneau.actualiser('coach', ...creerExplications());
    if (Panneau.montre('sante')) decision.consulter ? Panneau.actualiser('sante', ...creerSante()) : Panneau.fermer();

    el('coach-propositions').replaceChildren(...seances.filter((s) => trouvees.has(s.id))
      .map((s) => PlanEcran.creerProposition(s, trouvees.get(s.id), () => {})));
    afficherHier();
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
  const nommer = (seances) => seances.map((s) => s.titre).join(' + ');
  const prevues = (seances) => seances.map((s) => ({ id: s.id, titre: s.titre, infos: Plan.resumer(s), texte: s.detail }));

  // Les séances retenues, après l'avis du coach et le choix de Vincent.
  function listerRetenues({ decision, point, seances }) {
    const choix = seances.length ? choixActif(point) : null;
    if (choix === 'repos') return { choix, liste: [] };
    if (choix === 'prevue') return { choix, liste: prevues(seances) };
    if (choix === 'legere' && decision.couleur === 'vert') return { choix, liste: seances.map((s) => Coach.alleger(s, false)) };
    return { choix, liste: decision.seances };
  }

  // La carte : { couleur, icone, titre, sous }, au-dessus des lignes de séances.
  // Sans « titre », une petite mention suffit : ce sont les séances qui comptent.
  function resumerCarte({ decision, point, seances, plan }) {
    const { choix, liste } = listerRetenues({ decision, point, seances });
    const ecrire = (couleur, icone, titre, sous = '') => ({ couleur, icone, titre, sous });

    if (choix === 'repos') return ecrire('repos', 'lune', 'Repos', 'Ton choix');
    if (choix === 'prevue') return ecrire(decision.couleur, 'alerte', '', 'Ton choix, pas l\'avis du coach');
    if (decision.couleur === 'rouge') {
      const reste = decision.motif === 'fatigue' ? 'Marche tranquille possible'
        : liste.length ? 'Pas de course, gainage possible' : 'Pas de course ni de renforcement';
      return ecrire('rouge', 'pause', 'Repos', reste);
    }
    if (!seances.length) return plan ? ecrire('repos', 'lune', 'Repos prévu') : ecrire('repos', 'lune', 'Pas encore de plan', 'Importe-le dans les Réglages');
    if (decision.couleur === 'vert' && !choix) return ecrire('vert', 'coche', '');
    return ecrire('orange', 'moins', '', choix ? 'Ton choix : version légère' : decision.titre);
  }

  // --- Une ligne par séance ---

  // Les séances retenues, et celles déjà faites. Une séance mise de côté par le coach n'a pas de ligne.
  // Avant les réponses du matin, le coach n'a pas encore d'avis : ce sont les séances du plan.
  function listerLignes(pret) {
    const { seances } = vue;
    const liste = pret ? listerRetenues(vue).liste : prevues(seances);
    return seances.map((seance) => ({ seance, retenue: liste.find((x) => x.id === seance.id) }))
      .filter(({ seance, retenue }) => retenue || seance.etat === 'faite');
  }

  // Durée et cœur. Pour une version légère, son texte passe avant.
  function decrireLigne({ version, infos, texte }) {
    return (version === 'legere' ? [texte.replace(/\.$/, ''), infos] : [infos]).filter(Boolean).join(' · ');
  }

  function creerLigne({ seance, retenue }) {
    const faite = seance.etat === 'faite';
    const ligne = creer('li', 'coach-seance-ligne');
    const textes = creer('div', 'coach-seance-textes');
    const titre = creer('h2');
    const nom = !faite && retenue ? retenue.titre.replace(/, version légère$/, '') : seance.titre;
    const detail = creerBouton('', nom, ouvrir);
    detail.id = 'seance-ouvrir-' + seance.id;
    titre.append(detail);
    const infos = faite ? 'Faite' : decrireLigne(retenue);
    textes.append(titre, ...(infos ? [creer('p', '', infos)] : []));
    ligne.append(textes);
    if (faite) {
      if (recente && recente.id === seance.id) {
        const annuler = creerBouton('coach-annuler', 'Annuler', annulerGeste);
        annuler.id = 'seance-annuler-' + seance.id;
        annuler.setAttribute('aria-label', 'Annuler, remettre ' + seance.titre + ' à faire');
        ligne.append(annuler);
      }
      const coche = creerBouton('coach-coche', undefined, () => ouvrirFaite(seance));
      coche.id = 'seance-fait-' + seance.id;
      coche.setAttribute('aria-label', seance.titre + ' : faite. Remettre à faire');
      coche.append(Icones.creer('coche'));
      ligne.append(coche);
    } else if (!(estCourue(seance) && vue.trouvees.has(seance.id))) { // sinon, « C'était ta séance ? » suffit
      const fait = creerBouton('coach-fait', 'C\'est fait', () => (estCourue(seance) ? raconter(seance) : marquerFaite(seance.id, Plan.lier(vue.trouvees.get(seance.id)))));
      fait.id = 'seance-fait-' + seance.id;
      fait.setAttribute('aria-label', 'Marquer ' + nom + ' comme fait');
      ligne.append(fait);
    }
    return ligne;
  }

  const estCourue = (s) => Plan.GENRES_COURUS.includes(s.genre);
  const raconter = (s) => document.dispatchEvent(new CustomEvent('foulee:raconter-seance', { detail: s.id }));

  // Redessine sans perdre la place de VoiceOver ou du clavier.
  function remplacer(zone, elements) {
    const id = zone.contains(document.activeElement) ? document.activeElement.id : '';
    zone.replaceChildren(...elements);
    const cible = id && (el(id) || el(id.replace('seance-annuler-', 'seance-fait-')));
    if (cible) cible.focus({ preventScroll: true });
  }

  // --- Faite, sautée, annulée ---

  // Renvoie faux si rien n'a changé. Une séance qui a déjà cet état n'est pas touchée : un double appui ne compte qu'une fois.
  function changerSeance(id, action, lien = {}) {
    const { plan, changements } = Stockage.lire();
    const seance = Plan.listerSeances(plan, changements).find((s) => s.id === id);
    if (seance && seance.etat === { faire: 'faite', passer: 'passee', remettre: null }[action]) return false;
    try {
      Stockage.adapterPlan({ seanceId: id, action, ...lien });
      Outils.demanderConservation();
      el('coach-erreur').textContent = '';
    } catch (erreur) {
      el('coach-erreur').textContent = erreur.message;
      return false;
    }
    clearTimeout(minuterie);
    recente = null;
    if (action !== 'remettre') {
      recente = { id, action, titre: seance.titre, le: Date.now() };
      minuterie = setTimeout(() => {
        recente = null;
        if (!el('page-aujourdhui').hidden) actualiser();
      }, SECONDES_POUR_ANNULER * 1000);
    }
    el('coach-annonce').textContent = seance.titre + ' : ' + { faire: 'faite', passer: 'sautée', remettre: 'à faire' }[action] + '.';
    document.dispatchEvent(new Event('foulee:plan'));
    return true;
  }

  const vientDeToucher = () => recente !== null && Date.now() - recente.le < DOUBLE_APPUI_MS;
  const marquerFaite = (id, lien) => changerSeance(id, 'faire', lien);

  function annulerGeste() {
    if (!recente || vientDeToucher()) return;
    changerSeance(recente.id, 'remettre');
  }

  function ouvrirFaite(seance) {
    if (vientDeToucher()) return;
    Panneau.ouvrir('faite', seance.titre, [
      creer('p', '', 'Cette séance est notée comme faite.' + (seance.sortieId ? ' Si tu la remets à faire, ta sortie reste dans Courir.' : '')),
      creerBouton('bouton-secondaire bouton-carte', 'Remettre à faire', () => {
        Panneau.fermer();
        changerSeance(seance.id, 'remettre');
      })
    ]);
  }

  // Une séance d'hier oubliée : une seule question à la fois, et seulement le lendemain.
  function afficherHier() {
    const hier = Outils.decalerDate(jourAffiche, -1);
    const repondue = recente && vue.toutes.find((s) => s.id === recente.id && s.date === hier);
    const oubliee = vue.toutes.find((s) => s.date === hier && !s.etat);
    const ligne = creer('div', 'coach-hier');
    if (repondue) {
      const annuler = creerBouton('bouton-texte', 'Annuler', annulerGeste);
      annuler.id = 'hier-annuler';
      ligne.append(creer('p', '', 'Hier : ' + repondue.titre + '. ' + (repondue.etat === 'faite' ? 'Faite.' : 'Sautée.')), annuler);
    } else if (oubliee) {
      const trouvee = vue.trouvees.get(oubliee.id);
      const reponse = (nom, action) => {
        const bouton = creerBouton('bouton-secondaire', nom, action);
        bouton.id = 'hier-' + nom.toLowerCase();
        bouton.setAttribute('aria-label', nom + ', ' + oubliee.titre + ' d\'hier');
        return bouton;
      };
      ligne.append(creer('p', '', 'Hier : ' + oubliee.titre + '. Fait ?'),
        reponse('Non', () => changerSeance(oubliee.id, 'passer')),
        reponse('Oui', () => (estCourue(oubliee) && !trouvee ? raconter(oubliee) : marquerFaite(oubliee.id, Plan.lier(trouvee)))));
    }
    remplacer(el('coach-hier'), repondue || oubliee ? [ligne] : []);
  }

  function afficherCarte() {
    const { decision, point } = vue;
    const pret = aRepondu(point) && !douleurEnCours;
    const carte = el('carte-coach');
    el('coach-decision').hidden = !pret;
    remplacer(el('coach-seances'), listerLignes(pret).map(creerLigne));
    // Les lignes viennent entre l'avis et ses raisons, ou sous les questions.
    // Déplacées seulement si besoin : déplacer un bouton lui fait perdre la place de VoiceOver.
    const place = pret ? el('coach-place-seances') : carte;
    if (el('coach-seances').parentElement !== place) place.append(el('coach-seances'), el('coach-propositions'));
    document.body.dataset.coach = ''; // le rond du jour prend la couleur du coach
    if (!pret) {
      carte.className = 'coach coach-questions';
      return;
    }
    const { couleur, icone, titre, sous } = resumerCarte(vue);
    carte.className = 'coach coach-' + couleur;
    document.body.dataset.coach = couleur;
    el('coach-entete').hidden = !titre;
    el('coach-mention').hidden = Boolean(titre) || !sous;
    el('coach-mention').replaceChildren(...(titre || !sous ? [] : [Icones.creer(icone), creer('span', '', sous)]));
    el('coach-icone').replaceChildren(Icones.creer(icone));
    el('coach-ouvrir').textContent = titre;
    el('coach-sous').textContent = titre ? sous : '';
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
  // Toute la carte se touche, sauf ses boutons et ses questions.
  el('carte-coach').addEventListener('click', (event) => {
    if (!el('coach-decision').hidden && !vientDeToucher() && !event.target.closest('button, .question-seance')) ouvrir();
  });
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

  return { afficher, ouvrir, marquerFaite };
})();
