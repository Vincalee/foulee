// « Mon assistant » : envoie l'état de Foulée dans la boîte aux lettres privée, et affiche ses propositions.
// Désactivé par défaut. Tout passe par le relais. Rien n'est appliqué sans un geste.
// Cet état reste sur ce téléphone, à part des données : il n'est jamais dans une sauvegarde.
const Assistant = (() => {
  const CLE = 'foulee-assistant';
  const MINUTES_ENTRE_ENVOIS = 10;
  const MS_ENTRE_LECTURES = 60000;    // la boîte se lit plus souvent qu'elle ne s'écrit
  const ATTENTE_MS = 3000;            // laisse finir la saisie avant d'envoyer
  const PAUSE_APRES_ECHEC_MS = 60000;
  const REPONSES_GARDEES = 200;

  const el = (id) => document.getElementById(id);
  const { creer } = Outils;

  // --- État ---

  // actif, derniereLecture (essayée), dernierPassage, dernierEnvoi, empreinteRecent, empreinteHistorique, jourHistorique,
  // propositions (reçues), avertissement, reponses [{ id, titre, reponse, le, raison, modifications }],
  // plan (reçu), empreintePlan, planTraite (empreinte du dernier plan accepté ou refusé)
  function lireEtat() {
    let etat = null;
    try {
      etat = JSON.parse(localStorage.getItem(CLE));
    } catch (erreur) { /* on repart de zéro */ }
    return { actif: false, propositions: [], reponses: [], avertissement: '', plan: null, ...(etat && typeof etat === 'object' ? etat : {}) };
  }

  function changerEtat(changements) {
    try {
      localStorage.setItem(CLE, JSON.stringify({ ...lireEtat(), ...changements }));
    } catch (erreur) {
      throw new Error('L\'enregistrement a échoué. Le stockage du téléphone est peut-être plein ou bloqué.');
    }
  }

  let session = 0;       // augmente à chaque activation ou arrêt
  let enCours = null;
  let enLecture = false; // vrai si l'échange en cours ne fait que lire
  let lueLe = 0;         // la dernière lecture réussie
  let minuterie = null;
  let dernierEchec = 0;
  let erreurActuelle = null; // { message, code }

  const prevenir = () => document.dispatchEvent(new Event('foulee:assistant'));

  // --- Échanges ---

  // Renvoie le contenu, null si le fichier n'existe pas, ou undefined s'il est inutilisable.
  async function recevoir(chemin) {
    try {
      return (await Garmin.demanderAuRelais(chemin)).contenu;
    } catch (erreur) {
      if (erreur.code === 'contenu' || erreur.code === 'trop-gros') return undefined;
      throw erreur;
    }
  }

  const depuisPeu = (instant) => Boolean(instant) && Date.now() >= instant && Date.now() - instant < MS_ENTRE_LECTURES;

  async function lireBoite(numero) {
    changerEtat({ derniereLecture: Date.now() });
    const propositions = await recevoir('/boite/propositions');
    if (numero !== session) return;
    const plan = await recevoir('/boite/plan');
    if (numero !== session) return;
    await ranger(propositions, plan);
    if (numero !== session) return;
    lueLe = Date.now();
    prevenir();
  }

  // D'abord lire, ensuite écrire : un ancien relais se reconnaît ainsi avant tout envoi.
  async function echanger(numero, force) {
    if (force || !depuisPeu(lueLe)) await lireBoite(numero);
    if (numero !== session) return;

    const aujourdhui = Outils.dateDuJour();
    const donnees = Stockage.lire();
    const etat = lireEtat();
    const recent = Boite.preparerRecent(donnees, aujourdhui, listerReponses(etat, donnees, aujourdhui), etat.avertissement ? [etat.avertissement] : []);
    const empreinteRecent = await Boite.calculerEmpreinte(recent);
    if (numero !== session) return;
    if (force || empreinteRecent !== etat.empreinteRecent) {
      await envoyer('/boite/recent', recent);
      if (numero !== session) return;
      changerEtat({ empreinteRecent, dernierEnvoi: Date.now() });
    }

    if (etat.jourHistorique !== aujourdhui) {
      const historique = Boite.preparerHistorique(donnees, aujourdhui);
      // La date limite avance chaque jour : elle ne compte pas comme un changement.
      const empreinteHistorique = await Boite.calculerEmpreinte([historique.courses, historique.activites]);
      if (numero !== session) return;
      if (empreinteHistorique !== etat.empreinteHistorique) {
        await envoyer('/boite/historique', historique);
        if (numero !== session) return;
        changerEtat({ empreinteHistorique, jourHistorique: aujourdhui, dernierEnvoi: Date.now() });
      }
    }
    changerEtat({ dernierPassage: Date.now() });
  }

  async function envoyer(chemin, contenu) {
    const { application, version, ...reste } = contenu;
    const corps = Boite.encoder({ application, version, envoyeLe: new Date().toISOString(), ...reste });
    const reponse = await Garmin.demanderAuRelais(chemin, { method: 'PUT', body: corps });
    if (reponse.ok !== true) throw new Error('Le relais ne répond pas comme prévu.');
  }

  // Garde ce qui vient d'arriver, après vérification.
  async function ranger(contenuPropositions, contenuPlan) {
    const { propositions, avertissement } = Boite.verifierPropositions(contenuPropositions);
    const messages = avertissement ? [avertissement] : [];
    let plan = null;
    let empreintePlan = null;
    if (contenuPlan !== null) {
      try {
        plan = Plan.verifierFichier(JSON.stringify(contenuPlan) || '');
        empreintePlan = await Boite.calculerEmpreinte(plan);
      } catch (erreur) {
        plan = null;
        messages.push('Le nouveau plan de ton assistant est illisible. Il a été ignoré.');
      }
    }
    changerEtat({ propositions, avertissement: messages.join(' '), plan, empreintePlan });
  }

  const estPret = () => lireEtat().actif && Garmin.estConnecte();

  // Lit et envoie. Si une lecture est en cours, l'envoi la suit.
  function synchroniser(force) {
    clearTimeout(minuterie);
    minuterie = null;
    if (enCours && enLecture) return enCours.then(() => synchroniser(force));
    if (enCours) return enCours;
    return estPret() ? lancer((numero) => echanger(numero, force), false) : Promise.resolve();
  }

  // Lit seulement, au plus une fois par minute. Le bouton « Chercher un message » n'attend pas.
  function verifier(bouton) {
    if (enCours) return enCours;
    if (!estPret() || (!bouton && (navigator.onLine === false || depuisPeu(lireEtat().derniereLecture)))) return Promise.resolve();
    return lancer(lireBoite, true);
  }

  // Ne lance jamais deux échanges à la fois. Un échec n'empêche rien d'autre.
  function lancer(echange, lectureSeule) {
    const numero = session;
    enLecture = lectureSeule;
    const travail = (async () => {
      try {
        await echange(numero);
        if (numero === session) erreurActuelle = null;
      } catch (erreur) {
        if (numero === session) {
          erreurActuelle = { message: erreur.message, code: erreur.code };
          dernierEchec = Date.now();
        }
      }
      if (enCours === travail) enCours = null;
      if (numero === session) prevenir();
    })();
    enCours = travail;
    prevenir();
    return travail;
  }

  // Prévoit un échange dès que possible : après la saisie, et au plus une fois toutes les 10 minutes.
  function planifier() {
    const etat = lireEtat();
    if (!etat.actif || !Garmin.estConnecte() || navigator.onLine === false) return;
    const maintenant = Date.now();
    const depuis = maintenant - (etat.dernierPassage || 0);
    let attente = ATTENTE_MS;
    if (depuis >= 0) attente = Math.max(attente, MINUTES_ENTRE_ENVOIS * 60000 - depuis);
    attente = Math.max(attente, dernierEchec + PAUSE_APRES_ECHEC_MS - maintenant);
    clearTimeout(minuterie);
    minuterie = setTimeout(() => {
      minuterie = null;
      if (Garmin.enMiseAJour()) return; // la fin de la mise à jour Garmin relancera
      synchroniser(false);
    }, attente);
  }

  // --- Activer, arrêter ---

  // On essaie d'abord de lire la boîte. Si ça échoue, rien n'est activé et rien n'est envoyé.
  async function activer() {
    if (!Garmin.estConnecte()) throw new Error('Connecte d\'abord ton relais, dans la partie Garmin.');
    const numero = ++session;
    lueLe = 0;
    await recevoir('/boite/propositions');
    if (numero !== session) return;
    changerEtat({ actif: true, dernierPassage: null, empreinteRecent: null, empreinteHistorique: null, jourHistorique: null });
    erreurActuelle = null;
    await synchroniser(true);
  }

  function arreter() {
    session++;
    clearTimeout(minuterie);
    minuterie = enCours = erreurActuelle = null;
    changerEtat({ actif: false, propositions: [], plan: null, empreintePlan: null, avertissement: '' });
    prevenir();
  }

  // --- Réponses ---

  const enAttente = (etat) => etat.propositions.filter((p) => !etat.reponses.some((r) => r.id === p.id));

  // Ce que l'assistant saura : les réponses données, et ce qui attend encore.
  function listerReponses(etat, donnees, aujourdhui) {
    return [
      ...etat.reponses,
      ...enAttente(etat).map((p) => {
        const { raison } = Boite.essayer(p, donnees.plan, donnees.changements, aujourdhui);
        return { id: p.id, titre: p.titre, reponse: 'en-attente', ...(raison ? { raison: 'Plus valable : ' + raison } : {}) };
      })
    ];
  }

  // La réponse est notée avant de changer le plan ou le repas : une proposition ne peut pas s'appliquer deux fois.
  // « details » : { raison, modifications }. « appliquer » fait le changement. Renvoie false s'il y avait déjà une réponse.
  function repondre(proposition, reponse, details, appliquer) {
    const etat = lireEtat();
    if (!etat.actif || etat.reponses.some((r) => r.id === proposition.id)) return false;
    const { raison, modifications } = details || {};
    // Les réponses aux propositions encore dans la boîte sont toujours gardées, sinon elles reviendraient.
    const presentes = new Set(etat.propositions.map((p) => p.id));
    const anciennes = etat.reponses.filter((r, i) => presentes.has(r.id) || i >= etat.reponses.length - REPONSES_GARDEES);
    changerEtat({
      reponses: [...anciennes, { id: proposition.id, titre: proposition.titre, reponse, le: new Date().toISOString(), ...(raison ? { raison } : {}), ...(modifications && modifications.length ? { modifications } : {}) }]
    });
    if (!appliquer) return true;
    try {
      appliquer();
    } catch (erreur) {
      changerEtat({ reponses: etat.reponses });
      throw erreur;
    }
    return true;
  }

  function appliquerAuPlan(proposition) {
    if (!proposition.changements.length) return;
    Stockage.adapterPlan(proposition.changements);
  }

  // Les repas : la carte est dans repas-propose.js.
  const actionsRepas = {
    repondre: (...reponse) => {
      const fait = repondre(...reponse);
      planifier();
      return fait;
    },
    // Après « Annuler », la proposition attend de nouveau.
    oublier: (id) => {
      changerEtat({ reponses: lireEtat().reponses.filter((r) => r.id !== id) });
      planifier();
    }
  };

  function afficherRepas(place, donnees) {
    const etat = lireEtat();
    RepasPropose.afficher(place, etat.actif ? enAttente(etat).filter((p) => p.repas) : [], donnees, actionsRepas);
  }

  function repondreAuPlan(etat, accepte) {
    if (accepte && !PlanEcran.confirmerPlan(etat.plan)) return; // rien ne change, la carte reste
    changerEtat({ planTraite: etat.empreintePlan });
    planifier();
  }

  // --- Cartes, en haut d'Aujourd'hui ---

  function creerCarte(titre, contenu, boutons) {
    const carte = creer('section', 'brouillon carte-assistant');
    const erreur = creer('p', 'message erreur');
    const zone = creer('div', 'boutons');
    boutons.forEach(([nom, action]) => {
      const bouton = creer('button', 'bouton-secondaire', nom);
      bouton.type = 'button';
      bouton.addEventListener('click', () => {
        try {
          action();
          prevenir();
        } catch (e) {
          erreur.textContent = e.message;
        }
      });
      zone.append(bouton);
    });
    carte.append(creer('p', 'aide', 'Ton assistant'), creer('h2', '', titre), ...contenu, zone, erreur);
    return carte;
  }

  function creerProposition(p, donnees, aujourdhui) {
    const { lignes, alertes, raison } = Boite.essayer(p, donnees.plan, donnees.changements, aujourdhui);
    const contenu = p.message ? [creer('p', 'message-assistant', p.message)] : [];
    const fermer = (reponse, texte) => () => { repondre(p, reponse, { raison: texte }); planifier(); };
    if (raison) {
      contenu.push(creer('p', 'attention', 'Plus valable : ' + raison));
      return creerCarte(p.titre, contenu, [['D\'accord', fermer('plus-valable', raison)]]);
    }
    if (p.profil) {
      const valeurs = Boite.comparerProfil(p.profil, donnees);
      const liste = creer('ul', 'changements');
      liste.append(...valeurs.map((ligne) => creer('li', '', ligne)));
      return creerCarte(p.titre, [...contenu, liste, creer('p', 'aide', 'Enregistré dans « Mon profil », dans les Réglages.')], [
        ['Refuser', fermer('refusee')],
        ['Accepter', () => {
          // Comme pour le plan : on n'applique que ce qui est écrit sur la carte.
          const actuelles = Stockage.lire();
          if (Boite.comparerProfil(p.profil, actuelles).join() !== valeurs.join()) return;
          const { poids, ...profil } = p.profil;
          if (poids && !ProfilEcran.confirmerEcart(actuelles.pesees, poids)) return;
          const enregistrer = () => Stockage.changerProfil({ profil, pesees: poids && ((liste) => [...liste.filter((x) => x.date !== poids.date), poids]) });
          if (repondre(p, 'acceptee', {}, enregistrer)) document.dispatchEvent(new Event('foulee:profil'));
          planifier();
        }]
      ]);
    }
    if (!lignes.length) return creerCarte(p.titre, contenu, [['J\'ai lu', fermer('lue')]]);
    const liste = creer('ul', 'changements');
    liste.append(...lignes.map((ligne) => creer('li', '', ligne)));
    contenu.push(liste, ...alertes.map((a) => creer('p', 'attention', '⚠︎ ' + a)));
    return creerCarte(p.titre, contenu, [
      ['Refuser', fermer('refusee')],
      ['Accepter', () => {
        // Le plan a pu changer depuis l'affichage : on n'applique que ce qui est écrit sur la carte.
        const { plan, changements } = Stockage.lire();
        const maintenant = Boite.essayer(p, plan, changements, Outils.dateDuJour());
        if (maintenant.raison || maintenant.lignes.join() !== lignes.join()) return;
        if (repondre(p, 'acceptee', {}, () => appliquerAuPlan(p))) document.dispatchEvent(new Event('foulee:plan'));
        planifier();
      }]
    ]);
  }

  function afficherCartes(donnees, aujourdhui) {
    afficherRepas('aujourdhui-repas', donnees);
    const etat = lireEtat();
    const cartes = [];
    if (etat.actif) {
      if (etat.plan && etat.empreintePlan !== etat.planTraite && !Plan.estDejaLa(donnees.plan, donnees.changements, etat.plan, aujourdhui)) {
        cartes.push(creerCarte('Ton assistant a préparé un nouveau plan', [creer('p', '', PlanEcran.decrirePlan(etat.plan) + '.')], [
          ['Refuser', () => repondreAuPlan(etat, false)],
          [donnees.plan ? 'Remplacer' : 'Importer', () => repondreAuPlan(etat, true)]
        ]));
      }
      enAttente(etat).filter((p) => !p.repas).forEach((p) => {
        try {
          cartes.push(creerProposition(p, donnees, aujourdhui));
        } catch (erreur) { // une carte en erreur n'empêche pas les autres
          cartes.push(creer('p', 'aide attention', 'Une proposition de ton assistant n\'a pas pu être affichée.'));
        }
      });
      // Le reste des soucis se lit dans les Réglages. Ces deux-là demandent d'agir.
      const aRegler = erreurActuelle && ['cle-github', 'boite-publique'].includes(erreurActuelle.code) ? erreurActuelle.message : '';
      [etat.avertissement, aRegler].filter(Boolean).forEach((texte) => cartes.push(creer('p', 'aide attention', texte)));
    }
    el('assistant-cartes').replaceChildren(...cartes);
  }

  // --- « Chercher un message », dans Aujourd'hui et Manger ---

  const recherches = [...document.querySelectorAll('.boite-recherche')].map((zone) => ({
    zone, texte: zone.querySelector('p'), bouton: zone.querySelector('button'), dansManger: Boolean(zone.closest('#page-manger'))
  }));

  function afficherRecherches() {
    recherches.forEach(({ zone, bouton }) => {
      zone.hidden = !estPret();
      bouton.disabled = Boolean(enCours);
    });
  }

  // Ce qui attend une réponse : les propositions, et le nouveau plan.
  function listerAttente() {
    const etat = lireEtat();
    return [...enAttente(etat).map((p) => ({ cle: p.id, repas: Boolean(p.repas) })),
      ...(etat.plan && etat.empreintePlan !== etat.planTraite ? [{ cle: 'plan ' + etat.empreintePlan, repas: false }] : [])];
  }

  function decrireRecherche(avant, dansManger) {
    if (erreurActuelle) return erreurActuelle.message;
    const nouveaux = listerAttente().filter((m) => !avant.some((a) => a.cle === m.cle));
    const ailleurs = dansManger && nouveaux.some((m) => !m.repas) ? ' À lire dans Aujourd\'hui.' : '';
    const texte = !nouveaux.length ? 'Rien de nouveau.' : (nouveaux.length === 1 ? 'Un nouveau message.' : nouveaux.length + ' nouveaux messages.') + ailleurs;
    return [texte, dansManger ? lireEtat().avertissement : ''].filter(Boolean).join(' ');
  }

  recherches.forEach(({ texte, bouton, dansManger }) => bouton.addEventListener('click', async () => {
    const avant = listerAttente();
    texte.classList.remove('erreur');
    texte.textContent = 'Recherche…';
    await verifier(true);
    texte.classList.toggle('erreur', Boolean(erreurActuelle));
    texte.textContent = decrireRecherche(avant, dansManger);
  }));

  function afficherDansManger() {
    afficherRecherches();
    if (el('page-manger').hidden) return;
    try {
      afficherRepas('manger-repas', Stockage.lire());
    } catch (erreur) { /* Manger affiche déjà que les données sont illisibles */ }
  }
  ['foulee:assistant', 'foulee:garmin', 'foulee:page', 'foulee:repas', 'foulee:manger-jour', 'foulee:donnees-restaurees'].forEach((nom) => document.addEventListener(nom, afficherDansManger));
  document.addEventListener('foulee:page', () => recherches.forEach(({ texte }) => { texte.textContent = ''; }));

  // --- Réglages ---

  function afficherReglages(message, estErreur) {
    const etat = lireEtat();
    el('assistant-activer').hidden = etat.actif;
    el('assistant-envoyer').hidden = el('assistant-arreter').hidden = !etat.actif;
    el('assistant-envoyer').disabled = Boolean(enCours);
    let texte = message || '';
    if (!message && etat.actif) {
      const quand = etat.dernierEnvoi && new Date(etat.dernierEnvoi);
      texte = enCours ? 'Échange en cours…' : [
        erreurActuelle ? erreurActuelle.message : '',
        quand ? 'Dernier envoi le ' + quand.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + quand.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '.' : 'Rien n\'a encore été envoyé.',
        etat.avertissement
      ].filter(Boolean).join(' ');
    }
    el('assistant-message').classList.toggle('erreur', Boolean(message ? estErreur : erreurActuelle && !enCours));
    el('assistant-message').textContent = texte;
  }

  el('assistant-activer').addEventListener('click', async () => {
    el('assistant-activer').disabled = true;
    afficherReglages('Ouverture de la boîte aux lettres…');
    try {
      await activer();
      afficherReglages();
    } catch (erreur) {
      afficherReglages(erreur.message + ' Rien n\'a été envoyé.', true);
    } finally {
      el('assistant-activer').disabled = false;
    }
  });
  el('assistant-envoyer').addEventListener('click', () => synchroniser(true));
  el('assistant-arreter').addEventListener('click', () => {
    if (!confirm('Arrêter les envois ? Ce qui est déjà envoyé reste dans ton dépôt privé, chez GitHub.')) return;
    arreter();
    afficherReglages('Les envois sont arrêtés.');
  });
  el('bouton-reglages').addEventListener('click', () => afficherReglages());
  document.addEventListener('foulee:assistant', () => afficherReglages());

  // --- Quand envoyer ---

  document.addEventListener('foulee:garmin', () => {
    if (!Garmin.estConnecte()) {
      if (lireEtat().actif) arreter(); // sans relais, plus d'envoi : il faudra réactiver
    } else if (!Garmin.enMiseAJour()) planifier();
  });
  ['foulee:saisie', 'foulee:coach', 'foulee:plan', 'foulee:profil', 'foulee:donnees-restaurees'].forEach((nom) => document.addEventListener(nom, planifier));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    afficherDansManger(); // minuit a pu passer
    verifier();
    planifier();
  });
  window.addEventListener('load', () => {
    afficherDansManger();
    verifier();
    planifier();
  });
  afficherReglages();

  return { afficherCartes };
})();
