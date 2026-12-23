// Onglet Manger : la journée en quatre parties, et les photos ou notes d'un repas.
// Chercher et peser les aliments : voir aliment-ecran.js. Les calculs : voir aliments.js.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const { MOMENTS, ecrireKcal } = Aliments;
  const { montrerVue } = AlimentEcran;
  const MACROS = ['proteines', 'glucides', 'lipides'];

  const vues = { liste: el('manger-liste'), formulaire: el('manger-formulaire'), detail: el('manger-detail') };
  const formulaire = vues.formulaire;
  const champs = { texte: el('repas-texte'), date: el('repas-date'), heure: el('repas-heure'), calories: el('repas-calories') };

  let repasDeplie = null;      // le repas ouvert dans la journée : « dejeuner »…
  let jourAffiche = null;      // null veut dire « aujourd'hui », même si minuit passe
  let repasOuvert = null;      // le repas affiché en détail
  let repasModifie = null;     // le repas en cours de modification, ou null pour un nouveau
  let photoId = null;          // la photo du formulaire
  let momentChoisi = false;    // vrai si le moment a été choisi à la main
  let preparation = 0;         // change à chaque photo choisie, pour ignorer les anciennes
  let photoEnPreparation = false;
  let etatInitial = '';

  // --- Mise en forme ---

  const jour = () => jourAffiche || Outils.dateDuJour();
  const aDesCalories = (repas) => repas.calories !== null && repas.calories !== undefined;

  function nomDuJour(date) {
    if (date === Outils.dateDuJour()) return 'Aujourd\'hui';
    if (date === Outils.decalerDate(Outils.dateDuJour(), -1)) return 'Hier';
    return Outils.formaterDate(date);
  }

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  // --- La journée ---

  function afficherListe(message) {
    const zoneMessage = el('manger-message');
    zoneMessage.classList.remove('erreur');
    zoneMessage.textContent = message || '';
    Brouillons.proposer('manger', el('manger-brouillon'), reprendreBrouillon,
      (brouillon) => Photos.nettoyer([brouillon && brouillon.photoId]));
    Brouillons.proposer('aliment', el('aliment-brouillon'), AlimentEcran.reprendreBrouillon);
    afficherJour();
    montrerVue('liste');
  }

  function signalerDansListe(erreur) {
    el('manger-message').classList.add('erreur');
    el('manger-message').textContent = erreur.message;
  }

  function afficherJour() {
    const date = jour();
    el('jour-titre').textContent = nomDuJour(date);
    el('jour-suivant').disabled = date >= Outils.dateDuJour();
    try {
      const repas = Stockage.listerRepas(date);
      const veille = Stockage.listerRepas(Outils.decalerDate(date, -1));
      el('jour-parties').replaceChildren(...Object.keys(MOMENTS).map((moment) => creerPartie(date, moment,
        Repas.dansPartie(repas, date, moment), Repas.dansPartie(veille, Outils.decalerDate(date, -1), moment))));
      TendancesEcran.afficherJour(date, Aliments.totaliser(repas));
    } catch (erreur) {
      el('jour-total').replaceChildren();
      ['jour-parties', 'jour-besoin', 'jour-complet'].forEach((id) => el(id).replaceChildren());
      signalerDansListe(erreur);
    }
  }

  // « Pizza au restaurant : protéines, glucides, lipides inconnus. »
  function decrireInconnus(total, noms) {
    const parAliment = new Map();
    MACROS.forEach((n) => total[n].inconnus.forEach((nom) => parAliment.set(nom, [...(parAliment.get(nom) || []), Aliments.NOMS[n]])));
    return [...parAliment].map(([nom, valeurs]) => (noms.get(nom) || nom) + ' : ' + valeurs.join(', ') + (valeurs.length === 1 && valeurs[0] === 'protéines' ? ' inconnues.' : ' inconnus.'));
  }

  // Un repas : une ligne repliée. Un seul est ouvert à la fois.
  function creerPartie(date, moment, repas, veille) {
    const total = Aliments.totaliser(repas);
    const lignes = repas.flatMap((r) => (r.aliments || []).map((ligne) => ({ repas: r, ligne })));
    const notes = repas.filter((r) => r.texte || r.photoId || aDesCalories(r));
    const vide = !lignes.length && !notes.length;
    const ouvert = repasDeplie === moment;
    const partie = creer('section', 'partie');
    partie.dataset.moment = moment;

    const entete = creer('div', 'partie-entete');
    const bouton = creerBouton('partie-ouvrir', undefined, () => {
      repasDeplie = ouvert ? null : moment;
      afficherJour();
      el('partie-' + moment).focus({ preventScroll: true });
    });
    bouton.id = 'partie-' + moment;
    bouton.setAttribute('aria-expanded', String(ouvert));
    const icone = creer('span', vide ? 'case-icone' : 'case-icone case-remplie');
    icone.append(Icones.creer(moment));
    const textes = creer('span', 'course-textes');
    const apercu = [...lignes.slice(0, 4).map(({ ligne }) => Noms.ecrire(ligne)), ...notes.map((r) => r.texte || 'Photo')].join(', ');
    textes.append(creer('b', '', MOMENTS[moment]), creer('span', '', vide ? 'Rien de noté' : apercu));
    bouton.append(icone, textes);
    if (!total.vide) {
      const kcal = creer('span', 'partie-total', (total.kcal.inconnus.length ? '≥ ' : '') + Math.round(total.kcal.valeur).toLocaleString('fr-FR'));
      kcal.append(' ', creer('small', '', 'kcal'));
      bouton.append(kcal);
    }
    entete.append(bouton);
    if (vide) {
      const ajouter = creerBouton('bouton-icone bouton-plus', undefined, () => commencerAjout(date, moment));
      ajouter.setAttribute('aria-label', 'Ajouter un aliment, ' + MOMENTS[moment].toLowerCase());
      ajouter.append(Icones.creer('plus'));
      entete.append(ajouter);
    } else bouton.append(Icones.creer(ouvert ? 'bas' : 'suivant'));
    partie.append(entete);
    if (!ouvert) return partie;

    const contenu = creer('div', 'partie-contenu');
    if (!vide) {
      const liste = creer('ul', 'lignes');
      liste.append(...lignes.map((l) => creerLigne(l.repas, l.ligne)), ...notes.map(creerNote));
      contenu.append(liste);
    }
    if (!total.vide) contenu.append(Jauge.creerBarres(total));
    const noms = new Map(lignes.map(({ ligne }) => [ligne.nom, Noms.ecrire(ligne)]));
    contenu.append(...decrireInconnus(total, noms).map((t) => creer('p', 'aide', t)));

    // Les autres actions : dans « … » pour un repas rempli, directement là pour un repas vide.
    const autres = [['Photo ou note', () => commencer(null, { date, moment })]];
    if (!total.vide) autres.push(['Garder en favori', () => AlimentEcran.garderEnFavori(date, moment)]);
    if (veille.some((r) => (r.aliments && r.aliments.length) || r.calories)) {
      autres.push(['Copier depuis ' + (date === Outils.dateDuJour() ? 'hier' : 'la veille'), () => AlimentEcran.copierDepuisHier(date, moment)]);
    }
    const boutons = creer('div', 'partie-boutons');
    boutons.append(creerBouton('bouton-secondaire', 'Ajouter un aliment', () => commencerAjout(date, moment)));
    if (vide) {
      contenu.append(boutons, ...autres.map(([nom, action]) => creerBouton('bouton-texte', nom, action)));
    } else {
      const plus = creerBouton('bouton-secondaire bouton-points', undefined, () => {
        const pile = creer('div', 'pile');
        pile.append(...autres.map(([nom, action]) => creerBouton('bouton-secondaire', nom, () => { Panneau.fermer(); action(); })));
        Panneau.ouvrir('repas-actions', MOMENTS[moment], [pile]);
      });
      plus.setAttribute('aria-label', 'Autres actions, ' + MOMENTS[moment].toLowerCase());
      plus.append(Icones.creer('points'));
      boutons.append(plus);
      contenu.append(boutons);
    }
    partie.append(contenu);
    return partie;
  }

  function commencerAjout(date, moment) {
    repasDeplie = moment; // au retour, le repas est ouvert
    AlimentEcran.ouvrir(date, moment);
  }

  function creerLigne(repas, ligne) {
    const bouton = creerBouton('', '', () => AlimentEcran.corriger(repas, ligne));
    const infos = [ligne.source === 'calories' ? 'Calories seulement' : Portions.ecrireLigne(ligne), ligne.source === 'calories' ? '' : Aliments.trouverCuisson(ligne.nom)];
    const textes = creer('span');
    textes.append(creer('span', 'aliment-nom', Noms.ecrire(ligne)), creer('span', 'aliment-infos', infos.filter(Boolean).join(' · ')));
    bouton.append(textes, creer('span', 'ligne-kcal', ecrireKcal(Aliments.calculer(ligne)[0])));
    const element = creer('li');
    element.append(bouton);
    return element;
  }

  // Une photo ou un texte. Les calories écrites à la main avant la table restent comptées.
  function creerNote(repas) {
    const bouton = creerBouton(repas.photoId ? 'avec-photo' : '', '', () => afficherDetail(repas));
    if (repas.photoId) {
      const image = creer('img', 'mini-photo');
      image.alt = repas.texte ? '' : 'Photo du repas';
      bouton.append(image);
      Photos.afficher(image, repas.photoId);
    }
    const textes = creer('span');
    textes.append(creer('span', 'aliment-nom note', repas.texte || 'Photo'), creer('span', 'aliment-infos', repas.heure));
    bouton.append(textes);
    if (aDesCalories(repas)) bouton.append(creer('span', 'ligne-kcal', ecrireKcal(repas.calories)));
    const element = creer('li');
    element.append(bouton);
    return element;
  }

  function changerJour(decalage) {
    const nouveau = Outils.decalerDate(jour(), decalage);
    jourAffiche = nouveau >= Outils.dateDuJour() ? null : nouveau;
    repasDeplie = null;
    AlimentEcran.fermerAnnulation();
    el('manger-message').textContent = '';
    afficherJour();
  }

  // --- Détail ---

  function afficherDetail(repas) {
    AlimentEcran.fermerAnnulation();
    repasOuvert = repas;
    el('repas-titre').textContent = MOMENTS[repas.moment];
    el('repas-quand').textContent = Outils.formaterDate(repas.date, true) + ', ' + repas.heure;
    el('repas-detail-calories').textContent = aDesCalories(repas) ? ecrireKcal(repas.calories) : '';
    el('repas-detail-texte').textContent = repas.texte;
    el('repas-detail-erreur').textContent = '';

    const image = el('repas-photo');
    image.hidden = !repas.photoId;
    image.removeAttribute('src');
    image.alt = repas.texte || 'Photo du repas';
    if (repas.photoId) Photos.afficher(image, repas.photoId);

    actualiserEtoile();
    montrerVue('detail');
    el('repas-titre').focus({ preventScroll: true });
  }

  const estFavori = (repas) => Boolean(repas.favoriId) && Stockage.listerFavoris().some((f) => f.id === repas.favoriId);

  function actualiserEtoile() {
    let favori = false;
    try {
      favori = estFavori(repasOuvert);
    } catch (erreur) {
      el('repas-detail-erreur').textContent = erreur.message;
    }
    el('bouton-favori').setAttribute('aria-pressed', String(favori));
    el('favori-etoile').textContent = favori ? '★' : '☆';
  }

  el('bouton-favori').addEventListener('click', () => {
    el('repas-detail-erreur').textContent = '';
    try {
      if (estFavori(repasOuvert)) {
        Stockage.supprimerFavori(repasOuvert.favoriId);
        // Le favori pouvait avoir une autre photo, si le repas a été modifié depuis.
        Photos.nettoyer();
      } else {
        Stockage.ajouterFavori(repasOuvert.id);
        repasOuvert = Stockage.trouverRepas(repasOuvert.id);
      }
    } catch (erreur) {
      el('repas-detail-erreur').textContent = erreur.message;
      return;
    }
    actualiserEtoile();
  });

  // --- Photo du formulaire ---

  function definirPhoto(id) {
    photoId = id;
    Photos.garder(id);
    const apercu = el('repas-apercu');
    apercu.hidden = !id;
    apercu.removeAttribute('src');
    apercu.alt = 'Aperçu de la photo';
    if (id) Photos.afficher(apercu, id);
    el('photo-choisir').textContent = id ? 'Changer' : 'Ajouter une photo';
    el('photo-retirer').hidden = !id;
  }

  function signalerPhoto(texte, estErreur) {
    el('photo-etat').classList.toggle('erreur', Boolean(estErreur));
    el('photo-etat').textContent = texte;
  }

  function finirPreparation() {
    photoEnPreparation = false;
    el('repas-enregistrer').disabled = false;
  }

  el('photo-choisir').addEventListener('click', () => {
    garderBrouillon(); // l'iPhone peut fermer l'appli pendant la prise de vue
    el('photo-fichier').click();
  });

  el('photo-fichier').addEventListener('change', async () => {
    const fichier = el('photo-fichier').files[0];
    if (!fichier) return;
    const numero = ++preparation;
    photoEnPreparation = true;
    el('repas-enregistrer').disabled = true;
    signalerPhoto('Préparation de la photo…');
    try {
      const nouvelle = await Photos.ajouter(fichier);
      if (numero !== preparation) { // le formulaire a été fermé ou une autre photo choisie
        Photos.nettoyer([nouvelle]);
        return;
      }
      const ancienne = photoId;
      definirPhoto(nouvelle);
      garderBrouillon();
      Photos.nettoyer([ancienne]);
      signalerPhoto('');
    } catch (erreur) {
      if (numero !== preparation) return;
      signalerPhoto(erreur.message, true);
    } finally {
      if (numero === preparation) finirPreparation();
      el('photo-fichier').value = '';
    }
  });

  el('photo-retirer').addEventListener('click', () => {
    const ancienne = photoId;
    preparation++;
    finirPreparation();
    signalerPhoto('');
    definirPhoto(null);
    garderBrouillon();
    Photos.nettoyer([ancienne]);
  });

  // --- Formulaire ---

  Object.entries(MOMENTS).forEach(([valeur, nom]) => {
    const etiquette = creer('label');
    const bouton = creer('input');
    bouton.type = 'radio';
    bouton.name = 'moment';
    bouton.value = valeur;
    etiquette.append(bouton, creer('span', '', nom));
    el('repas-moments').append(etiquette);
  });

  function lireFormulaire() {
    return {
      texte: champs.texte.value,
      date: champs.date.value,
      heure: champs.heure.value,
      calories: champs.calories.value,
      moment: formulaire.elements.moment.value
    };
  }

  const etatFormulaire = () => JSON.stringify([lireFormulaire(), photoId]);

  function remplirFormulaire(valeurs) {
    Object.keys(champs).forEach((nom) => { champs[nom].value = valeurs[nom] === undefined ? '' : valeurs[nom]; });
    formulaire.elements.moment.value = MOMENTS[valeurs.moment] ? valeurs.moment : 'collation';
  }

  // Seuls les repas d'avant la table gardent leurs calories écrites à la main.
  const montrerCalories = () => { el('repas-calories-champ').hidden = !champs.calories.value; };

  function garderBrouillon() {
    if (formulaire.hidden) return;
    if (etatFormulaire() === etatInitial) Brouillons.effacer('manger');
    else Brouillons.ecrire('manger', { id: repasModifie ? repasModifie.id : null, champs: lireFormulaire(), photoId, momentChoisi });
  }

  // « lieu » : le jour et la partie de la journée d'où vient l'ajout.
  function ouvrirFormulaire(repas, lieu) {
    AlimentEcran.fermerAnnulation();
    repasModifie = repas;
    momentChoisi = true;
    const { date, moment } = lieu || { date: jour(), moment: 'dejeuner' };
    el('repas-formulaire-titre').textContent = repas ? 'Modifier le repas' : 'Photo ou note';
    el('repas-erreur').textContent = '';
    signalerPhoto('');
    preparation++;
    finirPreparation();
    remplirFormulaire(repas
      ? { ...repas, calories: aDesCalories(repas) ? repas.calories : '' }
      : { date, heure: Repas.heurePour(date, moment), moment });
    montrerCalories();
    definirPhoto(repas ? repas.photoId || null : null);
    etatInitial = etatFormulaire();
    montrerVue('formulaire');
    el('repas-formulaire-titre').focus({ preventScroll: true });
  }

  function reprendreBrouillon(brouillon) {
    if (!brouillon) return afficherListe();
    let repas = null;
    try {
      repas = brouillon.id ? Stockage.trouverRepas(brouillon.id) : null;
    } catch (erreur) {
      signalerDansListe(erreur);
      return;
    }
    ouvrirFormulaire(repas);
    remplirFormulaire(brouillon.champs);
    montrerCalories();
    momentChoisi = Boolean(brouillon.momentChoisi);
    definirPhoto(brouillon.photoId || null);
  }

  // À la fermeture : on oublie le brouillon et on efface les photos devenues inutiles.
  function fermerFormulaire() {
    const photos = [photoId, repasModifie && repasModifie.photoId];
    preparation++;
    finirPreparation();
    Brouillons.effacer('manger');
    Photos.garder(null);
    Photos.nettoyer(photos);
  }

  function signalerErreur(message, champ) {
    el('repas-erreur').textContent = message;
    if (champ) {
      champ.focus();
      champ.scrollIntoView({ block: 'center' });
    }
  }

  function enregistrer() {
    if (photoEnPreparation) return;
    el('repas-erreur').textContent = '';
    const valeurs = lireFormulaire();
    const texte = valeurs.texte.trim();
    const calories = Outils.lireEntier(champs.calories);

    if (!texte && !photoId) return signalerErreur('Ajoute une photo ou écris ce que tu as mangé.', champs.texte);
    if (!valeurs.date) return signalerErreur('Choisis une date.', champs.date);
    if (valeurs.date > Outils.dateDuJour()) return signalerErreur('Cette date est dans le futur.', champs.date);
    if (!valeurs.heure) return signalerErreur('Choisis une heure.', champs.heure);
    if (calories !== null && !(calories <= 10000)) return signalerErreur('Les calories doivent être un nombre entre 0 et 10 000.', champs.calories);

    try {
      Stockage.enregistrerRepas({
        ...(repasModifie || {}),
        date: valeurs.date,
        heure: valeurs.heure.slice(0, 5),
        moment: valeurs.moment,
        texte,
        photoId,
        calories
      });
    } catch (erreur) {
      // On reste sur le formulaire : rien de ce qui a été saisi n'est perdu.
      return signalerErreur(erreur.message + ' Ta saisie est toujours là.');
    }
    fermerFormulaire();
    Outils.demanderConservation();
    document.activeElement.blur();
    jourAffiche = valeurs.date === Outils.dateDuJour() ? null : valeurs.date;
    afficherListe(repasModifie ? 'Repas modifié.' : 'Enregistré.');
  }

  // --- Boutons ---

  function commencer(repas, lieu) {
    const ancien = Brouillons.lire('manger');
    if (!Brouillons.peutCommencer('manger')) return;
    Brouillons.effacer('manger');
    if (ancien) Photos.nettoyer([ancien.photoId]);
    ouvrirFormulaire(repas, lieu);
  }

  formulaire.addEventListener('submit', (event) => {
    event.preventDefault();
    enregistrer();
  });
  formulaire.addEventListener('change', (event) => {
    if (event.target.name === 'moment') momentChoisi = true;
    if (event.target === champs.heure && champs.heure.value && !momentChoisi) {
      formulaire.elements.moment.value = Repas.momentSelonHeure(champs.heure.value);
    }
  });
  ['input', 'change'].forEach((type) => formulaire.addEventListener(type, garderBrouillon));

  el('repas-annuler').addEventListener('click', () => {
    if (etatFormulaire() !== etatInitial && !confirm('Abandonner ce que tu as saisi ?')) return;
    fermerFormulaire();
    if (repasModifie) afficherDetail(repasModifie);
    else afficherListe();
  });

  el('repas-retour').addEventListener('click', () => afficherListe());
  el('repas-modifier').addEventListener('click', () => commencer(repasOuvert));
  el('repas-supprimer').addEventListener('click', () => {
    if (!confirm('Supprimer ce repas ? Il sera effacé définitivement.')) return;
    try {
      Stockage.supprimerRepas(repasOuvert.id);
    } catch (erreur) {
      el('repas-detail-erreur').textContent = erreur.message;
      return;
    }
    Photos.nettoyer([repasOuvert.photoId]);
    afficherListe('Repas supprimé.');
  });

  el('jour-precedent').addEventListener('click', () => changerJour(-1));
  el('jour-suivant').addEventListener('click', () => changerJour(1));

  // Toucher l'onglet ramène à la journée. Un formulaire commencé, lui, reste ouvert.
  document.querySelector('.onglets [data-page="manger"]').addEventListener('click', () => {
    if (formulaire.hidden && !AlimentEcran.saisieEnCours()) afficherListe();
  });
  document.addEventListener('foulee:page', () => {
    if (el('page-manger').hidden) return;
    AlimentEcran.chargerTable();
    if (!vues.liste.hidden) afficherJour(); // une course a pu être notée entre-temps
  });
  // aliment-ecran.js a fini : retour à la journée.
  document.addEventListener('foulee:manger-jour', (event) => afficherListe(event.detail));

  // Un repas de l'assistant vient d'être ajouté ou annulé, ou le besoin du jour a pu changer.
  ['foulee:repas', 'foulee:profil', 'foulee:garmin', 'foulee:plan', 'foulee:coach', 'foulee:saisie'].forEach((nom) => document.addEventListener(nom, () => {
    if (!vues.liste.hidden) afficherJour();
  }));
  document.addEventListener('foulee:manger-date', (event) => {
    jourAffiche = event.detail >= Outils.dateDuJour() ? null : event.detail;
    afficherListe();
  });

  document.addEventListener('foulee:donnees-restaurees', () => {
    AlimentEcran.fermerAnnulation();
    if (formulaire.hidden) afficherListe();
  });

  // Au retour dans l'appli, « Aujourd'hui » peut avoir changé.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !vues.liste.hidden) afficherJour();
  });

  Outils.cacherOngletsPendantSaisie(formulaire);
  afficherListe();
  if (!el('page-manger').hidden) AlimentEcran.chargerTable();
  Photos.nettoyer();
})();
