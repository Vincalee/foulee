// Récupère les courses Garmin en passant par le relais privé (voir relais/GUIDE.md).
// L'adresse et le mot de passe du relais restent sur ce téléphone, à part des données :
// ils ne sont donc jamais dans une sauvegarde. La clé Garmin, elle, n'arrive jamais ici.
const Garmin = (() => {
  const CLE = 'foulee-garmin';
  const MINUTES_ENTRE_MISES_A_JOUR = 15;
  const PREMIERE_FOIS_JOURS = 30;
  const MARGE_JOURS = 7;       // on relit un peu en arrière, pour les montres synchronisées en retard
  const RETOUR_MAXIMUM = 365;
  const JOURS_PAR_DEMANDE = 31; // limite du relais
  const DELAI_MS = 45000;
  const RAPPEL_JOURS = 7;

  const MESSAGES = {
    'configuration': 'Le relais n\'est pas bien réglé. Vérifie les deux secrets chez Cloudflare.',
    'mot-de-passe': 'Le relais refuse ce mot de passe.',
    'cle-garmin': 'Garmin refuse la clé du relais. Elle a peut-être expiré : crée-en une nouvelle et remplace-la chez Cloudflare.',
    'trop-de-demandes': 'Garmin a reçu trop de demandes. Réessaie plus tard.',
    'garmin-en-panne': 'Garmin ne répond pas correctement. Réessaie plus tard.'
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
  const prevenir = () => document.dispatchEvent(new Event('foulee:garmin'));

  let connexion = 0;   // augmente à chaque connexion ou déconnexion
  let enCours = null;  // la mise à jour en train de se faire
  let erreurActuelle = '';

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

  async function demander({ adresse, motDePasse }, chemin) {
    const arret = new AbortController();
    const minuterie = setTimeout(() => arret.abort(), DELAI_MS);
    let statutCorrect;
    let contenu = null;
    try {
      const reponse = await fetch(adresse + chemin, {
        headers: { Authorization: 'Bearer ' + encodeURIComponent(motDePasse) },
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
    if (!statutCorrect || !contenu) throw new Error((contenu && MESSAGES[contenu.erreur]) || RELAIS_INCONNU);
    return contenu;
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
    ecrireEtat({ adresse, motDePasse, expiration: expiration || null, jusquau: null, derniereMaj: null, dernierEssai: null, attente: [] });
    erreurActuelle = '';
    prevenir();
    await actualiser();
  }

  function deconnecter() {
    connexion++;
    localStorage.removeItem(CLE);
    erreurActuelle = '';
    enCours = null;
    prevenir();
  }

  // --- Mise à jour ---

  async function mettreAJour(etat, numero) {
    const fin = Outils.dateDuJour();
    let debut = Outils.decalerDate(fin, -PREMIERE_FOIS_JOURS);
    if (etat.jusquau) {
      const dernier = etat.jusquau < fin ? etat.jusquau : fin;
      const limite = Outils.decalerDate(fin, -RETOUR_MAXIMUM);
      debut = Outils.decalerDate(dernier, -MARGE_JOURS);
      if (debut < limite) debut = limite;
    }

    const courses = [];
    while (debut <= fin) {
      const dernierJour = Outils.decalerDate(debut, JOURS_PAR_DEMANDE - 1);
      const jusqua = dernierJour < fin ? dernierJour : fin;
      const reponse = await demander(etat, '/courses?debut=' + debut + '&fin=' + jusqua);
      if (!Array.isArray(reponse.courses)) throw new Error(RELAIS_INCONNU);
      courses.push(...reponse.courses);
      debut = Outils.decalerDate(jusqua, 1);
    }

    if (numero !== connexion) return;
    const attente = (lireEtat() || etat).attente || [];
    const resultat = Stockage.importerCourses([...attente, ...courses]);
    changerEtat({ attente: resultat.attente.map((p) => p.course), jusquau: fin, derniereMaj: Date.now() });
  }

  // Ne lance jamais deux mises à jour à la fois. Une erreur est affichée, jamais bloquante.
  function actualiser() {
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
        if (numero === connexion) erreurActuelle = erreur.message;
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
    if (!etat || navigator.onLine === false) return;
    const ecoule = Date.now() - (etat.dernierEssai || 0);
    if (ecoule >= 0 && ecoule < MINUTES_ENTRE_MISES_A_JOUR * 60000) return;
    actualiser();
  }

  // --- Doublons possibles ---

  // Les courses qui ressemblent à une sortie saisie à la main : [{ course, sortie }].
  // Si la sortie a changé ou disparu entre-temps, la course est simplement ajoutée.
  function propositions() {
    const etat = lireEtat();
    if (!etat || !etat.attente || !etat.attente.length) return [];
    const { attente } = Stockage.importerCourses(etat.attente);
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
    if (enCours) return { texte: 'Mise à jour en cours…', estErreur: false };
    if (erreurActuelle) return { texte: erreurActuelle, estErreur: true };
    if (!etat.derniereMaj) return { texte: 'Pas encore de mise à jour.', estErreur: false };
    const d = new Date(etat.derniereMaj);
    const quand = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
      + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return { texte: 'Garmin mis à jour le ' + quand + '.', estErreur: false };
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

  function afficherReglages() {
    const etat = lireEtat();
    formulaire.hidden = Boolean(etat);
    el('garmin-connecte').hidden = !etat;
    el('garmin-rappel').textContent = rappelExpiration();
    if (!etat) return;
    el('garmin-relais').textContent = 'Connecté à ' + new URL(etat.adresse).hostname;
    champExpiration.value = etat.expiration || '';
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

  document.addEventListener('foulee:garmin', afficherReglages);

  // Après une restauration, on relit les 30 derniers jours pour compléter.
  document.addEventListener('foulee:donnees-restaurees', () => {
    if (!estConnecte()) return;
    connexion++;
    enCours = null;
    changerEtat({ jusquau: null, attente: [], dernierEssai: null });
    actualiserSiBesoin();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') actualiserSiBesoin();
  });
  // Une fois tous les écrans prêts.
  window.addEventListener('load', actualiserSiBesoin);
  afficherReglages();

  return { estConnecte, enMiseAJour: () => Boolean(enCours), actualiser, propositions, decider, rappelExpiration, resume };
})();
