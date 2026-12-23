// Récupère les activités, les pas et la forme chez Garmin, en passant par le relais privé (voir relais/GUIDE.md).
// L'adresse et le mot de passe du relais restent sur ce téléphone, à part des données :
// ils ne sont donc jamais dans une sauvegarde. La clé Garmin, elle, n'arrive jamais ici.
const Garmin = (() => {
  const CLE = 'foulee-garmin';
  const MINUTES_ENTRE_MISES_A_JOUR = 15;
  const PREMIERE_FOIS_JOURS = 30;
  const MARGE_JOURS = 7;       // on relit un peu en arrière, pour les montres synchronisées en retard
  const RETOUR_MAXIMUM = 365;
  const JOURS_PAR_DEMANDE = 31;       // limite du relais pour les activités
  const JOURS_DE_FORME_PAR_DEMANDE = 7; // limite du relais pour les pas et la forme
  const MARGE_JOURS_DE_FORME = 3;       // les jours récents changent encore : on les relit
  const DELAI_MS = 45000;
  const RAPPEL_JOURS = 7;
  const DEBUT_HISTORIQUE = '2008-01-01';
  const JOURS_SANS_ACTIVITE = 731; // 24 mois
  const PAUSE_MS = 800;

  const MESSAGES = {
    'adresse-inconnue': 'Ton relais doit être mis à jour.',
    'configuration': 'Le relais n\'est pas bien réglé. Vérifie les deux secrets chez Cloudflare.',
    'mot-de-passe': 'Le relais refuse ce mot de passe.',
    'cle-garmin': 'Garmin refuse la clé du relais. Elle a peut-être expiré : crée-en une nouvelle et remplace-la chez Cloudflare.',
    'trop-de-demandes': 'Garmin a reçu trop de demandes. Réessaie plus tard.',
    'garmin-en-panne': 'Garmin ne répond pas correctement. Réessaie plus tard.',
    'boite-fermee': 'La boîte aux lettres n\'est pas ouverte : il manque la clé GitHub chez Cloudflare.',
    'boite-publique': 'Le dépôt de la boîte aux lettres n\'est pas privé. Rien n\'a été envoyé.',
    'boite-introuvable': 'Le relais ne trouve pas ton dépôt privé. Vérifie que la clé GitHub est bien pour lui.',
    'boite-occupee': 'Un autre envoi était en cours. Réessaie dans un instant.',
    'cle-github': 'GitHub refuse la clé de la boîte aux lettres. Elle a peut-être expiré : crée-en une nouvelle et remplace-la chez Cloudflare.',
    'limite-github': 'GitHub a reçu trop de demandes. Réessaie plus tard.',
    'github-en-panne': 'GitHub ne répond pas correctement. Réessaie plus tard.',
    'trop-gros': 'Un fichier de la boîte aux lettres est trop gros.',
    'contenu': 'Un fichier de la boîte aux lettres est illisible.'
  };
  const RELAIS_INCONNU = 'Le relais ne répond pas comme prévu. Vérifie son adresse.';
  const SANS_RESEAU = 'Impossible de joindre le relais. Vérifie ta connexion internet.';

  // --- Ce qui est gardé sur le téléphone ---

  function lireEtat() {
    try {
      const etat = JSON.parse(localStorage.getItem(CLE));
      return etat && typeof etat.adresse === 'string' && typeof etat.motDePasse === 'string' ? etat : null;
    } catch (erreur) {
      return null;
    }
  }

  function ecrireEtat(etat) {
    try {
      localStorage.setItem(CLE, JSON.stringify(etat));
    } catch (erreur) {
      throw new Error('L\'enregistrement a échoué. Le stockage du téléphone est peut-être plein ou bloqué.');
    }
  }

  // Ne change rien si la connexion a été coupée entre-temps.
  function changerEtat(changements) {
    const etat = lireEtat();
    if (etat) ecrireEtat({ ...etat, ...changements });
  }

  const estConnecte = () => lireEtat() !== null;

  // Le premier relais ne connaît que les courses. On le sait après la première mise à jour.
  function relaisAncien() {
    const etat = lireEtat();
    return Boolean(etat) && etat.relaisRecent === false;
  }

  const prevenir = () => document.dispatchEvent(new Event('foulee:garmin'));

  let connexion = 0;   // augmente à chaque connexion ou déconnexion
  let enCours = null;  // la mise à jour en train de se faire
  let erreurActuelle = '';
  let parcours = null; // l'import de l'historique en train de se faire
  let erreurHistorique = '';

  // --- Demandes au relais ---

  function verifierAdresse(texte) {
    const saisie = texte.trim();
    let adresse = null;
    try {
      adresse = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(saisie) ? saisie : 'https://' + saisie);
    } catch (erreur) { /* traité juste en dessous */ }
    if (!saisie || !adresse || !adresse.hostname.includes('.') || adresse.username || adresse.password) {
      throw new Error('L\'adresse du relais n\'est pas valide.');
    }
    if (adresse.protocol !== 'https:') throw new Error('L\'adresse du relais doit commencer par https://');
    return adresse.origin;
  }

  // « options » : { method, body } pour un envoi, rien pour une lecture.
  async function demander({ adresse, motDePasse }, chemin, options = {}) {
    const arret = new AbortController();
    const minuterie = setTimeout(() => arret.abort(), DELAI_MS);
    let statutCorrect;
    let contenu = null;
    try {
      const reponse = await fetch(adresse + chemin, {
        ...options,
        headers: { Authorization: 'Bearer ' + encodeURIComponent(motDePasse), ...(options.body ? { 'Content-Type': 'text/plain' } : {}) },
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', signal: arret.signal
      });
      statutCorrect = reponse.ok;
      contenu = await reponse.text();
    } catch (erreur) {
      throw new Error(SANS_RESEAU);
    } finally {
      clearTimeout(minuterie);
    }
    try {
      contenu = JSON.parse(contenu);
    } catch (erreur) {
      throw new Error(RELAIS_INCONNU);
    }
    if (!statutCorrect || !contenu) {
      const erreur = new Error((contenu && MESSAGES[contenu.erreur]) || RELAIS_INCONNU);
      erreur.code = contenu && contenu.erreur;
      throw erreur;
    }
    return contenu;
  }

  // Pour la boîte aux lettres, qui passe par le même relais.
  async function demanderAuRelais(chemin, options) {
    const etat = lireEtat();
    if (!etat) throw new Error('Le relais n\'est pas connecté.');
    if (navigator.onLine === false) throw new Error(SANS_RESEAU);
    return demander(etat, chemin, options);
  }

  // --- Connexion ---

  async function connecter(adresseSaisie, motDePasseSaisi, expiration) {
    const adresse = verifierAdresse(adresseSaisie);
    const motDePasse = motDePasseSaisi.trim().normalize('NFC');
    if (!motDePasse) throw new Error('Saisis le mot de passe du relais.');

    const numero = ++connexion;
    const reponse = await demander({ adresse, motDePasse }, '/test');
    if (reponse.ok !== true) throw new Error(RELAIS_INCONNU);
    if (numero !== connexion) return;
    ecrireEtat({ adresse, motDePasse, relaisRecent: reponse.version >= 2, expiration: expiration || null, jusquau: null, derniereMaj: null, dernierEssai: null, attente: [] });
    erreurActuelle = '';
    prevenir();
    await actualiser();
  }

  function deconnecter() {
    connexion++;
    localStorage.removeItem(CLE);
    erreurActuelle = erreurHistorique = '';
    enCours = parcours = null;
    prevenir();
  }

  // --- Mise à jour ---

  // Demande les activités sans donner de dates : un relais récent répond que les dates
  // manquent, un ancien que la demande n'existe pas. Garmin n'est pas appelé.
  async function verifierRelais(etat) {
    try {
      await demander(etat, '/activites');
    } catch (erreur) {
      if (erreur.code === 'adresse-inconnue') return false;
      if (erreur.code !== 'dates') throw erreur;
    }
    return true;
  }

  async function mettreAJour(etat, numero) {
    const fin = Outils.dateDuJour();
    const ilYA30Jours = Outils.decalerDate(fin, -PREMIERE_FOIS_JOURS);
    const recent = etat.relaisRecent || await verifierRelais(etat);
    let debut = ilYA30Jours;
    if (etat.jusquau) {
      const dernier = etat.jusquau < fin ? etat.jusquau : fin;
      const limite = Outils.decalerDate(fin, -RETOUR_MAXIMUM);
      debut = Outils.decalerDate(dernier, -MARGE_JOURS);
      if (debut < limite) debut = limite;
      // Le relais vient d'être mis à jour : on relit 30 jours, pour avoir aussi les autres activités.
      if (recent && !etat.relaisRecent && debut > ilYA30Jours) debut = ilYA30Jours;
    }

    const activites = [];
    while (debut <= fin) {
      const dernierJour = Outils.decalerDate(debut, JOURS_PAR_DEMANDE - 1);
      const jusqua = dernierJour < fin ? dernierJour : fin;
      activites.push(...await demanderActivites(etat, recent, debut, jusqua));
      debut = Outils.decalerDate(jusqua, 1);
    }

    if (numero !== connexion) return;
    ranger(activites, { jusquau: fin, derniereMaj: Date.now(), relaisRecent: recent });
    if (recent) await mettreAJourJours(etat, numero);
  }

  // Les pas, le sommeil et la forme : 30 jours la première fois, puis les jours récents.
  // Du plus récent au plus ancien, pour remplir l'écran Aujourd'hui en premier.
  async function mettreAJourJours(etat, numero) {
    const aujourdhui = Outils.dateDuJour();
    let premier = Outils.decalerDate(aujourdhui, 1 - PREMIERE_FOIS_JOURS);
    if (etat.jusquauJours) {
      const dernier = etat.jusquauJours < aujourdhui ? etat.jusquauJours : aujourdhui;
      const reprise = Outils.decalerDate(dernier, -MARGE_JOURS_DE_FORME);
      if (reprise > premier) premier = reprise;
    }
    for (let fin = aujourdhui; fin >= premier; fin = Outils.decalerDate(fin, -JOURS_DE_FORME_PAR_DEMANDE)) {
      let debut = Outils.decalerDate(fin, 1 - JOURS_DE_FORME_PAR_DEMANDE);
      if (debut < premier) debut = premier;
      const { jours } = await demander(etat, '/jours?debut=' + debut + '&fin=' + fin);
      if (numero !== connexion) return;
      if (!Array.isArray(jours)) throw new Error(RELAIS_INCONNU);
      Stockage.enregistrerJours(jours, Date.now());
    }
    changerEtat({ jusquauJours: aujourdhui });
  }

  // Avec « tout » : toutes les activités. Sinon, seulement les courses, comme avec l'ancien relais.
  async function demanderActivites(etat, tout, debut, fin) {
    const reponse = await demander(etat, (tout ? '/activites' : '/courses') + '?debut=' + debut + '&fin=' + fin);
    const activites = tout ? reponse.activites : reponse.courses;
    if (!Array.isArray(activites)) throw new Error(RELAIS_INCONNU);
    return activites;
  }

  // Les activités sont enregistrées avant l'avancement : au pire, une période est relue.
  function ranger(activites, avancement, garderPlace) {
    const etat = lireEtat();
    const { attente } = Stockage.importer([...(etat.attente || []), ...activites], garderPlace);
    changerEtat({ ...avancement, attente: attente.map((p) => p.course) });
  }

  // Ne lance jamais deux mises à jour à la fois. Une erreur est affichée, jamais bloquante.
  // Pendant l'import de l'historique, elle attend son tour.
  function actualiser() {
    return parcours ? Promise.resolve() : lancerMiseAJour();
  }

  function lancerMiseAJour() {
    if (enCours) return enCours;
    const etat = lireEtat();
    if (!etat) return Promise.resolve();
    const numero = connexion;

    const travail = (async () => {
      try {
        if (navigator.onLine === false) throw new Error(SANS_RESEAU);
        changerEtat({ dernierEssai: Date.now() });
        await mettreAJour(etat, numero);
        if (numero === connexion) erreurActuelle = '';
      } catch (erreur) {
        if (numero === connexion) {
          erreurActuelle = erreur.message;
          if (erreur.code === 'adresse-inconnue') changerEtat({ relaisRecent: false }); // l'ancien relais a été remis
        }
      }
      if (enCours === travail) enCours = null;
      if (numero === connexion) prevenir();
    })();
    enCours = travail;
    prevenir();
    return travail;
  }

  function actualiserSiBesoin() {
    const etat = lireEtat();
    if (!etat || parcours || navigator.onLine === false) return;
    const ecoule = Date.now() - (etat.dernierEssai || 0);
    if (ecoule >= 0 && ecoule < MINUTES_ENTRE_MISES_A_JOUR * 60000) return;
    actualiser();
  }

  // --- Tout l'historique ---

  // L'avancement est gardé dans l'état, sous « historique » :
  //   tout         vrai si toutes les activités sont lues, faux ou absent pour les courses seules
  //   fin          dernier jour de la prochaine période à lire, en remontant le temps
  //   repere       date de la plus ancienne activité trouvée, ou point de départ
  //   trouvees     nombre d'activités trouvées
  //   plusAncienne date de la plus ancienne activité trouvée, ou null
  //   fini         null, « vide » (24 mois sans activité), « debut » (2008) ou « refus » (Garmin ne va pas plus loin)

  const attendre = (ms) => new Promise((reussir) => setTimeout(reussir, ms));

  // Renvoie les activités, ou null si Garmin refuse cette période alors que le reste fonctionne.
  async function lirePeriode(etat, tout, debut, fin) {
    for (let essai = 1; essai <= 2; essai++) {
      try {
        return await demanderActivites(etat, tout, debut, fin);
      } catch (erreur) {
        if (erreur.code !== 'cle-garmin' && erreur.code !== 'garmin-en-panne') throw erreur;
        await attendre(PAUSE_MS * 2);
      }
    }
    await demander(etat, '/test'); // si la clé est refusée partout ou Garmin en panne, l'erreur vient d'ici
    return null;
  }

  // Évite que l'écran s'éteigne pendant l'import, si le téléphone le permet.
  async function garderEcranAllume() {
    try {
      return await navigator.wakeLock.request('screen');
    } catch (erreur) {
      return null;
    }
  }

  async function importerHistorique() {
    if (parcours || !estConnecte()) return;
    const numero = connexion;
    const actuel = { arret: false };
    parcours = actuel;
    erreurHistorique = '';
    prevenir();
    const ecran = await garderEcranAllume();
    try {
      if (enCours) await enCours;
      // Sans première mise à jour, on ne sait pas encore ce que le relais sait faire.
      if (numero === connexion && !(lireEtat().jusquau && lireEtat().relaisRecent)) {
        await lancerMiseAJour();
        if (numero === connexion && (erreurActuelle || !lireEtat().jusquau)) throw new Error(erreurActuelle || SANS_RESEAU);
      }
      if (numero === connexion) await remonterLeTemps(actuel, numero);
    } catch (erreur) {
      if (numero === connexion) erreurHistorique = erreur.message;
    }
    if (ecran) ecran.release().catch(() => {});
    if (parcours !== actuel) return;
    parcours = null;
    prevenir();
    actualiserSiBesoin();
  }

  async function remonterLeTemps(actuel, numero) {
    const etat = lireEtat();
    // Les 30 derniers jours sont déjà lus par la mise à jour normale.
    const depart = Outils.decalerDate(Outils.dateDuJour(), -PREMIERE_FOIS_JOURS - 1);
    const tout = Boolean(etat.relaisRecent);
    let h = etat.historique;
    // Un import des courses seules est refait en entier avec le nouveau relais : ce qui est déjà là n'est pas ajouté deux fois.
    if (!h || (tout && !h.tout)) h = { tout, fin: depart, repere: depart, trouvees: 0, plusAncienne: null, fini: null };
    else if (h.fini) h = { ...h, fini: null, repere: h.fin }; // « Chercher encore plus loin »
    changerEtat({ historique: h });
    prevenir();

    while (!actuel.arret) {
      let debut = Outils.decalerDate(h.fin, 1 - JOURS_PAR_DEMANDE);
      if (debut < DEBUT_HISTORIQUE) debut = DEBUT_HISTORIQUE;
      const activites = await lirePeriode(etat, h.tout, debut, h.fin);
      if (numero !== connexion) return;

      if (activites === null) {
        h = { ...h, fini: 'refus' };
        changerEtat({ historique: h });
        return;
      }
      const ancienne = activites.map((a) => a.date).sort()[0];
      h = {
        ...h,
        fin: Outils.decalerDate(debut, -1),
        trouvees: h.trouvees + activites.length,
        repere: ancienne || h.repere,
        plusAncienne: ancienne || h.plusAncienne
      };
      if (debut === DEBUT_HISTORIQUE) h.fini = 'debut';
      else if (h.fin < Outils.decalerDate(h.repere, -JOURS_SANS_ACTIVITE)) h.fini = 'vide';
      ranger(activites, { historique: h }, true);
      if (h.fini) return;
      prevenir();
      await attendre(PAUSE_MS);
      if (numero !== connexion) return;
    }
  }

  // --- Doublons possibles ---

  // Les courses qui ressemblent à une sortie saisie à la main : [{ course, sortie }].
  // Si la sortie a changé ou disparu entre-temps, la course est simplement ajoutée.
  function propositions() {
    const etat = lireEtat();
    if (!etat || !etat.attente || !etat.attente.length) return [];
    const { attente } = Stockage.importer(etat.attente);
    if (attente.length !== etat.attente.length) changerEtat({ attente: attente.map((p) => p.course) });
    return attente;
  }

  function decider(course, sortieId) {
    if (sortieId) Stockage.reunirCourse(course, sortieId);
    else Stockage.ajouterCourse(course);
    const etat = lireEtat();
    if (etat) changerEtat({ attente: etat.attente.filter((c) => c.id !== course.id) });
  }

  // --- Textes affichés ---

  function rappelExpiration() {
    const etat = lireEtat();
    if (!etat || !etat.expiration) return '';
    const jour = Outils.dateDuJour();
    if (etat.expiration < jour) return 'Ta clé Garmin a expiré. Pense à la renouveler.';
    if (Outils.decalerDate(etat.expiration, -RAPPEL_JOURS) > jour) return '';
    return 'Ta clé Garmin expire le ' + Outils.formaterDate(etat.expiration, true).toLowerCase() + '. Pense à la renouveler.';
  }

  // Une phrase sur l'état actuel : { texte, estErreur }.
  function resume() {
    const etat = lireEtat();
    if (!etat) return { texte: '', estErreur: false };
    if (parcours) return { texte: 'Import de l\'historique en cours…', estErreur: false };
    if (enCours) return { texte: 'Mise à jour en cours…', estErreur: false };
    if (erreurActuelle) return { texte: erreurActuelle, estErreur: true };
    if (!etat.derniereMaj) return { texte: 'Pas encore de mise à jour.', estErreur: false };
    const d = new Date(etat.derniereMaj);
    const quand = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
      + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return { texte: 'Garmin mis à jour le ' + quand + '.', estErreur: false };
  }

  // Ce qui mérite d'être dit sur les écrans : une erreur, ou une mise à jour de plus de 24 h. Sinon, rien.
  function probleme() {
    const etat = lireEtat();
    if (!etat || enCours || parcours) return '';
    if (erreurActuelle) return erreurActuelle;
    const heures = etat.derniereMaj ? (Date.now() - etat.derniereMaj) / 3600000 : 0;
    if (heures <= 24) return '';
    const jours = Math.floor(heures / 24);
    return 'Garmin n\'est pas à jour depuis ' + jours + (jours > 1 ? ' jours.' : ' jour.') + ' Tire l\'écran vers le bas.';
  }

  // --- La partie « Garmin » des Réglages ---

  const el = (id) => document.getElementById(id);
  const formulaire = el('garmin-formulaire');
  const zoneMessage = el('garmin-message');
  const champExpiration = el('garmin-expiration');

  function afficherMessage(texte, estErreur) {
    zoneMessage.classList.toggle('erreur', Boolean(estErreur));
    zoneMessage.textContent = texte;
  }

  function compter(h) {
    const nom = h.tout ? 'activité' : 'course';
    if (h.trouvees === 0) return 'aucune ' + nom + ' trouvée';
    return h.trouvees === 1 ? '1 ' + nom + ' trouvée' : h.trouvees.toLocaleString('fr-FR') + ' ' + nom + 's trouvées';
  }

  // Ce que dit la partie « Historique », et le nom de son bouton (null pour le cacher).
  function decrireHistorique(h, relaisRecent) {
    if (parcours) {
      if (parcours.arret) return ['Arrêt en cours…', null];
      return [h ? 'Lecture de ' + Outils.formaterMois(h.fin).toLowerCase() + '… ' + compter(h) + '.' : 'Préparation…', null];
    }
    if (!h) return ['Fais d\'abord une sauvegarde. L\'import dure quelques minutes : garde l\'appli ouverte.', 'Importer tout mon historique'];
    if (relaisRecent && !h.tout) {
      return ['Tu peux maintenant ajouter la marche, le vélo, le renforcement… Tout est relu depuis le début, sans rien ajouter deux fois. Fais d\'abord une sauvegarde.', 'Compléter avec mes autres activités'];
    }
    if (!h.fini) return ['En pause à ' + Outils.formaterMois(h.fin).toLowerCase() + ', ' + compter(h) + '.', 'Reprendre'];

    const bilan = h.trouvees
      ? 'Import terminé : ' + compter(h) + '. La plus ancienne date du ' + Outils.formaterDate(h.plusAncienne, true).toLowerCase() + '. '
      : 'Import terminé : aucune ' + (h.tout ? 'activité' : 'course') + ' plus ancienne. ';
    if (h.fini === 'debut') return [bilan + 'Foulée est remontée jusqu\'en 2008.', null];
    const raison = h.fini === 'refus'
      ? 'Garmin ne donne rien avant ' + Outils.formaterMois(h.fin).toLowerCase() + ', sans doute parce que c\'est trop ancien.'
      : 'Il n\'y a aucune ' + (h.tout ? 'activité' : 'course') + ' pendant les 24 mois d\'avant.';
    return [bilan + raison, 'Chercher encore plus loin'];
  }

  function afficherHistorique({ historique, relaisRecent }) {
    const [texte, nomBouton] = decrireHistorique(historique, relaisRecent);
    el('historique-etat').textContent = texte;
    el('historique-erreur').textContent = erreurHistorique;
    el('historique-lancer').hidden = !nomBouton;
    if (nomBouton) el('historique-lancer').textContent = nomBouton;
    el('historique-arreter').hidden = !parcours || parcours.arret;
  }

  el('historique-lancer').addEventListener('click', importerHistorique);
  el('historique-arreter').addEventListener('click', () => {
    if (parcours) parcours.arret = true;
    prevenir();
  });

  function afficherReglages() {
    const etat = lireEtat();
    formulaire.hidden = Boolean(etat);
    el('garmin-connecte').hidden = !etat;
    el('garmin-rappel').textContent = rappelExpiration();
    if (!etat) return;
    el('garmin-relais').textContent = 'Connecté à ' + new URL(etat.adresse).hostname;
    if (document.activeElement !== champExpiration) champExpiration.value = etat.expiration || '';
    el('garmin-relais-ancien').hidden = !relaisAncien();
    afficherHistorique(etat);
    const { texte, estErreur } = resume();
    afficherMessage(texte, estErreur);
  }

  formulaire.addEventListener('submit', async (event) => {
    event.preventDefault();
    const bouton = el('garmin-connecter');
    bouton.disabled = true;
    afficherMessage('Connexion en cours…');
    try {
      await connecter(el('garmin-adresse').value, el('garmin-mot-de-passe').value, champExpiration.value);
      el('garmin-mot-de-passe').value = '';
    } catch (erreur) {
      afficherMessage(erreur.message, true);
    } finally {
      bouton.disabled = false;
    }
  });

  el('garmin-deconnecter').addEventListener('click', () => {
    if (!confirm('Déconnecter Garmin ? L\'adresse et le mot de passe du relais seront effacés de ce téléphone. Tes sorties restent.')) return;
    deconnecter();
    champExpiration.value = '';
    afficherMessage('Garmin est déconnecté.');
  });

  champExpiration.addEventListener('change', () => {
    try {
      changerEtat({ expiration: champExpiration.value || null });
      prevenir();
    } catch (erreur) {
      afficherMessage(erreur.message, true);
    }
  });

  el('garmin-actualiser').addEventListener('click', () => actualiser());
  document.addEventListener('foulee:garmin', () => {
    el('garmin-actualiser').disabled = Boolean(enCours || parcours);
    afficherReglages();
  });

  // Après une restauration, on relit les 30 derniers jours pour compléter,
  // et l'historique peut être importé à nouveau.
  document.addEventListener('foulee:donnees-restaurees', () => {
    if (!estConnecte()) return;
    connexion++;
    enCours = parcours = null;
    erreurHistorique = '';
    changerEtat({ jusquau: null, jusquauJours: null, attente: [], dernierEssai: null, historique: null });
    prevenir();
    actualiserSiBesoin();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') actualiserSiBesoin();
  });
  // Une fois tous les écrans prêts.
  window.addEventListener('load', actualiserSiBesoin);
  afficherReglages();

  return { estConnecte, demanderAuRelais, relaisAncien, enMiseAJour: () => Boolean(enCours || parcours), actualiser, propositions, decider, rappelExpiration, resume, probleme };
})();
