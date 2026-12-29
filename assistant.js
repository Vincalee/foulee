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
  // Sans l'accord donné dans la page Nicotine, ses cartes n'y sont pas du tout, même leur titre.
  function listerReponses(etat, donnees, aujourdhui) {
    const partage = Boolean(donnees.nicotine) && donnees.nicotine.partage === true;
    return [
      ...etat.reponses.filter((r) => partage || !r.nicotine).map(({ nicotine, ...r }) => r),
      ...enAttente(etat).filter((p) => partage || !p.nicotine).map((p) => {
        const { raison } = Boite.essayer(p, donnees, aujourdhui);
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
      reponses: [...anciennes, { id: proposition.id, titre: proposition.titre, reponse, le: new Date().toISOString(), ...(proposition.nicotine ? { nicotine: true } : {}), ...(raison ? { raison } : {}), ...(modifications && modifications.length ? { modifications } : {}) }]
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

  function repondreAuPlan(etat, accepte) {
    if (accepte && !PlanEcran.confirmerPlan(etat.plan)) return; // rien ne change, la carte reste
    changerEtat({ planTraite: etat.empreintePlan });
    planifier();
  }

  // --- Le contenu d'un message, dans le panneau ---

  function creerCarte(contenu, boutons) {
    const carte = creer('section', 'carte-assistant');
    const erreur = creer('p', 'message erreur');
    const zone = creer('div', 'boutons');
    const pied = creer('div', 'carte-pied'); // reste visible en bas du panneau
    pied.append(erreur, zone);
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
    carte.append(creer('p', 'aide', 'Ton assistant'), ...contenu, pied);
    return carte;
  }

  const totauxVus = new Map(); // carte → le total du jour quand elle a été montrée la première fois

  // Une journée remplace le total du jour. Les réglages complètent la page. Rien n'est appliqué si la page a changé depuis l'affichage.
  function creerNicotine(p, donnees, contenu, fermer) {
    const { journee } = p.nicotine;
    const decrire = (n) => JSON.stringify([Nicotine.comparer(n, p.nicotine), journee ? Nicotine.trouverJour(n, journee.date) : null]);
    const affiche = decrire(donnees.nicotine);
    if (journee) {
      const jour = Nicotine.trouverJour(donnees.nicotine, journee.date);
      const [avant, apres] = [Nicotine.compter(jour), journee.lignes.reduce((s, l) => s + l.nombre, 0)];
      const ecrire = (j) => (j ? String(Nicotine.compter(j)) : 'rien');
      if (!totauxVus.has(p.id)) totauxVus.set(p.id, ecrire(jour));
      const total = creer('p', 'grand-chiffre', (jour ? avant : '—') + ' → ' + apres);
      total.setAttribute('aria-label', (jour ? 'De ' + avant : 'Rien de noté, puis') + (jour ? ' à ' : ' ') + Nicotine.ecrirePastilles(apres));
      contenu.push(creer('p', 'repas-quand', 'Pastilles · ' + Outils.formaterDate(journee.date, true)), total);
      if (totauxVus.get(p.id) !== ecrire(jour)) contenu.push(creer('p', 'attention', 'Le total de ce jour a changé entre-temps : ' + totauxVus.get(p.id) + ' avant, ' + ecrire(jour) + ' maintenant. Cette carte est à jour.'));
    }
    const lignes = Nicotine.comparer(donnees.nicotine, p.nicotine);
    const liste = creer('ul', 'changements');
    liste.append(...(lignes.length ? lignes : ['Aucune pastille']).map((ligne) => creer('li', '', ligne)));
    contenu.push(liste, creer('p', 'aide', journee ? 'Ce total remplace celui du jour. Les heures déjà notées sont gardées.' : 'Enregistré dans la page Nicotine.'));
    return creerCarte(contenu, [
      ['Refuser', fermer('refusee')],
      ['Accepter', () => {
        if (decrire(Stockage.lire().nicotine) !== affiche) return; // la carte se redessine avec les nouvelles valeurs
        if (repondre(p, 'acceptee', {}, () => Stockage.changerNicotine((n) => Nicotine.appliquerCarte(n, p.nicotine, Stockage.nouvelIdentifiant)))) document.dispatchEvent(new Event('foulee:nicotine'));
        planifier();
      }]
    ]);
  }

  function creerProposition(p, donnees, aujourdhui) {
    const { lignes, alertes, raison } = Boite.essayer(p, donnees, aujourdhui);
    const contenu = p.message ? [creer('p', 'message-assistant', p.message)] : [];
    const fermer = (reponse, texte) => () => { repondre(p, reponse, { raison: texte }); planifier(); };
    if (raison) {
      contenu.push(creer('p', 'attention', raison === Repere.INADAPTE ? raison : 'Plus valable : ' + raison));
      return creerCarte(contenu, [['D\'accord', fermer('plus-valable', raison)]]);
    }
    if (p.profil) {
      const valeurs = Boite.comparerProfil(p.profil, donnees);
      const liste = creer('ul', 'changements');
      liste.append(...valeurs.map((ligne) => creer('li', '', ligne)));
      const avis = p.profil.deficit && p.profil.deficit.actif
        ? [creer('p', '', 'Ton repère passe au bas de ta zone les jours sans course, et se met en pause en cas de douleur. Demande l\'avis d\'un médecin ou d\'un diététicien du sport, surtout en cas de blessure.')] : [];
      return creerCarte([...contenu, liste, ...avis, creer('p', 'aide', 'Enregistré dans « Mon profil », dans les Réglages.')], [
        ['Refuser', fermer('refusee')],
        ['Accepter', () => {
          // Comme pour le plan : on n'applique que ce qui est écrit sur la carte.
          const actuelles = Stockage.lire();
          if (Boite.comparerProfil(p.profil, actuelles).join() !== valeurs.join()) return;
          const { poids, deficit, ...profil } = p.profil;
          if (poids && !ProfilEcran.confirmerEcart(actuelles.pesees, poids)) return;
          const enregistrer = () => Stockage.changerProfil({ profil, deficit, pesees: poids && ((liste) => [...liste.filter((x) => x.date !== poids.date), poids]) });
          if (repondre(p, 'acceptee', {}, enregistrer)) document.dispatchEvent(new Event('foulee:profil'));
          planifier();
        }]
      ]);
    }
    if (p.nicotine) return creerNicotine(p, donnees, contenu, fermer);
    if (!lignes.length) return creerCarte(contenu, [['J\'ai lu', fermer('lue')]]);
    const liste = creer('ul', 'changements');
    liste.append(...lignes.map((ligne) => creer('li', '', ligne)));
    contenu.push(liste, ...alertes.map((a) => creer('p', 'attention', '⚠︎ ' + a)));
    return creerCarte(contenu, [
      ['Refuser', fermer('refusee')],
      ['Accepter', () => {
        // Le plan a pu changer depuis l'affichage : on n'applique que ce qui est écrit sur la carte.
        const maintenant = Boite.essayer(p, Stockage.lire(), Outils.dateDuJour());
        if (maintenant.raison || maintenant.lignes.join() !== lignes.join()) return;
        if (repondre(p, 'acceptee', {}, () => appliquerAuPlan(p))) document.dispatchEvent(new Event('foulee:plan'));
        planifier();
      }]
    ]);
  }

  // --- Les messages repliés, dans Aujourd'hui et Manger ---

  // Tout ce qui attend une réponse : [{ cle, titre, repas, creer }]. « creer » prépare le contenu du panneau.
  function listerMessages(donnees, aujourdhui) {
    const etat = lireEtat();
    if (!etat.actif) return [];
    const attente = enAttente(etat);
    const messages = attente.filter((p) => p.repas).map((p) => ({ cle: p.id, titre: p.titre, repas: p }));
    if (etat.plan && etat.empreintePlan !== etat.planTraite && !Plan.estDejaLa(donnees.plan, donnees.changements, etat.plan, aujourdhui)) {
      messages.push({ cle: 'plan ' + etat.empreintePlan, titre: 'Ton assistant a préparé un nouveau plan', creer: () => creerCarte([creer('p', '', PlanEcran.decrirePlan(etat.plan) + '.')], [
        ['Refuser', () => repondreAuPlan(etat, false)],
        [donnees.plan ? 'Remplacer' : 'Importer', () => repondreAuPlan(etat, true)]
      ]) });
    }
    return [...messages, ...attente.filter((p) => !p.repas).map((p) => ({ cle: p.id, titre: p.titre, creer: () => creerProposition(p, donnees, aujourdhui) }))];
  }

  const dernierVu = new Map(); // zone → la clé du message montré

  // Une carte à la fois. Aucune réponse ici : il faut ouvrir le message pour répondre.
  // « avis » : des phrases à montrer sous la carte.
  function afficherMessages(zone, messages, donnees, avis = []) {
    const i = Math.max(0, messages.findIndex((m) => m.cle === dernierVu.get(zone)));
    zone.replaceChildren(...(messages.length ? [creerRepliee(zone, messages, i, donnees, avis)] : []), ...avis.map((texte) => creer('p', 'aide attention', texte)));
    rafraichirPanneau(messages, donnees);
  }

  function creerRepliee(zone, messages, i, donnees, avis) {
    const message = messages[i];
    const carte = creer('section', 'message-replie');
    carte.setAttribute('aria-label', 'Message de ton assistant');
    const icone = creer('span', 'case-icone case-remplie');
    icone.append(Icones.creer(message.repas ? message.repas.repas.moment : 'bulle'));
    const textes = creer('div', 'message-textes');
    textes.append(creer('h2', '', message.titre));
    if (messages.length > 1) {
      const suivant = creer('button', 'message-nombre', i + 1 + ' sur ' + messages.length);
      suivant.type = 'button';
      suivant.setAttribute('aria-label', 'Message ' + (i + 1) + ' sur ' + messages.length + '. Voir le suivant');
      suivant.append(Icones.creer('suivant'));
      suivant.addEventListener('click', () => {
        dernierVu.set(zone, messages[(i + 1) % messages.length].cle);
        afficherMessages(zone, messages, donnees, avis);
        zone.querySelector('.message-nombre').focus({ preventScroll: true });
      });
      textes.append(suivant);
    }
    const lire = creer('button', 'bouton-lire', 'Lire');
    lire.type = 'button';
    lire.setAttribute('aria-label', 'Lire : ' + message.titre);
    lire.addEventListener('click', () => {
      dernierVu.set(zone, message.cle);
      Panneau.ouvrir('message ' + message.cle, message.titre, creerContenu(message, donnees));
      ouvert = message.cle;
    });
    carte.append(icone, textes, lire);
    return carte;
  }

  let ouvert = null; // la clé du message ouvert dans le panneau

  function creerContenu(message, donnees) {
    if (message.repas) {
      RepasPropose.afficher('repas-message', [message.repas], donnees, actionsRepas);
      return [el('repas-message')];
    }
    try {
      return [message.creer()];
    } catch (erreur) {
      return [creer('p', 'attention', 'Ce message n\'a pas pu être affiché.')];
    }
  }

  // Le message ouvert suit les changements, et se ferme une fois la réponse donnée.
  function rafraichirPanneau(messages, donnees) {
    if (!ouvert || !Panneau.montre('message ' + ouvert)) {
      ouvert = null;
      return;
    }
    const message = messages.find((m) => m.cle === ouvert);
    if (!message) Panneau.fermer();
    else if (message.repas) RepasPropose.afficher('repas-message', [message.repas], donnees, actionsRepas); // sans interrompre une saisie
    else Panneau.actualiser('message ' + ouvert, message.titre, creerContenu(message, donnees));
  }

  function afficherCartes(donnees, aujourdhui) {
    const etat = lireEtat();
    // Le reste des soucis se lit dans les Réglages. Ces deux-là demandent d'agir.
    const aRegler = erreurActuelle && ['cle-github', 'boite-publique'].includes(erreurActuelle.code) ? erreurActuelle.message : '';
    afficherMessages(el('assistant-cartes'), listerMessages(donnees, aujourdhui), donnees, etat.actif ? [etat.avertissement, aRegler].filter(Boolean) : []);
  }

  // --- « Chercher un message », dans les Réglages. Tirer un écran vers le bas fait la même chose. ---

  const recherches = [...document.querySelectorAll('.boite-recherche')].map((zone) => ({ zone, texte: zone.querySelector('p'), bouton: zone.querySelector('button') }));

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

  function decrireRecherche(avant, surPlace) {
    if (erreurActuelle) return erreurActuelle.message;
    const nouveaux = listerAttente().filter((m) => !avant.some((a) => a.cle === m.cle));
    const ailleurs = nouveaux.some((m) => !m.repas) ? ' À lire dans Aujourd\'hui.' : nouveaux.length ? ' À lire dans Aujourd\'hui ou Manger.' : '';
    const texte = !nouveaux.length ? 'Rien de nouveau.' : (nouveaux.length === 1 ? 'Un nouveau message.' : nouveaux.length + ' nouveaux messages.') + (surPlace ? '' : ailleurs);
    return [texte, surPlace ? '' : lireEtat().avertissement].filter(Boolean).join(' ');
  }

  // Lit la boîte tout de suite. Renvoie une phrase, vide si l'assistant n'est pas activé.
  async function chercher(surPlace) {
    const avant = listerAttente();
    await verifier(true);
    return estPret() ? decrireRecherche(avant, surPlace) : '';
  }

  recherches.forEach(({ texte, bouton }) => bouton.addEventListener('click', async () => {
    texte.classList.remove('erreur');
    texte.textContent = 'Recherche…';
    const resultat = await chercher();
    texte.classList.toggle('erreur', Boolean(erreurActuelle));
    texte.textContent = resultat;
  }));

  function afficherDansManger() {
    afficherRecherches();
    if (el('page-manger').hidden) return;
    try {
      const donnees = Stockage.lire();
      afficherMessages(el('manger-repas'), listerMessages(donnees, Outils.dateDuJour()).filter((m) => m.repas), donnees);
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
  ['foulee:saisie', 'foulee:coach', 'foulee:plan', 'foulee:profil', 'foulee:nicotine', 'foulee:donnees-restaurees'].forEach((nom) => document.addEventListener(nom, planifier));
  // Un accord donné ou retiré part tout de suite, sans attendre les 10 minutes.
  document.addEventListener('foulee:partage', () => { synchroniser(false); planifier(); });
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

  return { afficherCartes, chercher };
})();
