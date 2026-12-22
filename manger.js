// Onglet Manger : la journée, les favoris, le formulaire et le détail d'un repas.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;

  const MOMENTS = { 'petit-dejeuner': 'Petit-déjeuner', dejeuner: 'Déjeuner', diner: 'Dîner', collation: 'Collation' };

  const vues = { liste: el('manger-liste'), formulaire: el('manger-formulaire'), detail: el('manger-detail') };
  const formulaire = vues.formulaire;
  const champs = { texte: el('repas-texte'), date: el('repas-date'), heure: el('repas-heure'), calories: el('repas-calories') };

  let jourAffiche = null;      // null veut dire « aujourd'hui », même si minuit passe
  let repasOuvert = null;      // le repas affiché en détail
  let repasModifie = null;     // le repas en cours de modification, ou null pour un nouveau
  let photoId = null;          // la photo du formulaire
  let momentChoisi = false;    // vrai si le moment a été choisi à la main
  let preparation = 0;         // change à chaque photo choisie, pour ignorer les anciennes
  let photoEnPreparation = false;
  let etatInitial = '';
  let retraitFavoris = false;

  // --- Mise en forme ---

  const jour = () => jourAffiche || Outils.dateDuJour();
  const formaterCalories = (n) => n.toLocaleString('fr-FR') + ' kcal';
  const aDesCalories = (repas) => repas.calories !== null && repas.calories !== undefined;

  function momentSelonHeure(heure) {
    const h = Number(heure.slice(0, 2));
    if (h >= 5 && h < 11) return 'petit-dejeuner';
    if (h >= 11 && h < 15) return 'dejeuner';
    if (h >= 18 && h < 23) return 'diner';
    return 'collation';
  }

  function nomDuJour(date) {
    if (date === Outils.dateDuJour()) return 'Aujourd\'hui';
    if (date === Outils.decalerDate(Outils.dateDuJour(), -1)) return 'Hier';
    return Outils.formaterDate(date);
  }

  // Une photo, ou le texte si le plat n'a pas de photo.
  function creerVignette(plat) {
    const vignette = creer('span', 'vignette');
    if (plat.photoId) {
      const image = creer('img');
      image.alt = plat.texte || 'Photo du repas';
      vignette.append(image);
      Photos.afficher(image, plat.photoId);
    } else {
      vignette.append(creer('span', 'vignette-texte', plat.texte));
    }
    return vignette;
  }

  function montrerVue(nom) {
    Object.keys(vues).forEach((cle) => { vues[cle].hidden = cle !== nom; });
    window.scrollTo(0, 0);
  }

  // --- La journée ---

  function afficherListe(message) {
    const zoneMessage = el('manger-message');
    zoneMessage.classList.remove('erreur');
    zoneMessage.textContent = message || '';
    Brouillons.proposer('manger', el('manger-brouillon'), reprendreBrouillon,
      (brouillon) => Photos.nettoyer([brouillon && brouillon.photoId]));
    afficherJour();
    montrerVue('liste');
  }

  function signalerDansListe(erreur) {
    el('manger-message').classList.add('erreur');
    el('manger-message').textContent = erreur.message;
  }

  function afficherJour() {
    const mosaique = el('mosaique');
    const total = el('jour-total');
    mosaique.replaceChildren();
    total.textContent = '';
    el('jour-titre').textContent = nomDuJour(jour());
    el('jour-suivant').disabled = jour() >= Outils.dateDuJour();

    try {
      const repas = Stockage.listerRepas(jour());
      el('jour-vide').hidden = repas.length > 0;
      repas.forEach((r) => mosaique.append(creerCase(r)));

      const comptes = repas.filter(aDesCalories);
      if (comptes.length) {
        const somme = comptes.reduce((s, r) => s + r.calories, 0);
        total.textContent = formaterCalories(somme) + ', ' + comptes.length + ' repas sur ' + repas.length;
      }
      afficherFavoris();
    } catch (erreur) {
      el('jour-vide').hidden = true;
      el('favoris').hidden = true;
      signalerDansListe(erreur);
    }
  }

  function creerCase(repas) {
    const bouton = creer('button');
    bouton.type = 'button';
    bouton.append(creerVignette(repas));
    bouton.append(creer('span', 'case-titre', MOMENTS[repas.moment]));
    bouton.append(creer('span', 'case-infos', repas.heure + (aDesCalories(repas) ? ' · ' + formaterCalories(repas.calories) : '')));
    bouton.addEventListener('click', () => afficherDetail(repas));
    const element = creer('li');
    element.append(bouton);
    return element;
  }

  function changerJour(decalage) {
    const nouveau = Outils.decalerDate(jour(), decalage);
    jourAffiche = nouveau >= Outils.dateDuJour() ? null : nouveau;
    el('manger-message').textContent = '';
    afficherJour();
  }

  // --- Favoris ---

  function afficherFavoris() {
    const favoris = Stockage.listerFavoris();
    if (!favoris.length) retraitFavoris = false;
    el('favoris').hidden = !favoris.length;
    el('favoris').classList.toggle('retrait', retraitFavoris);
    el('favoris-aide').textContent = retraitFavoris ? 'Touche le favori à retirer.' : 'Touche un favori pour l\'ajouter à maintenant.';
    el('favoris-gerer').textContent = retraitFavoris ? 'Terminé' : 'Retirer';
    el('favoris-liste').replaceChildren(...favoris.map((favori) => {
      const nom = favori.texte || 'Repas en photo';
      const bouton = creer('button');
      bouton.type = 'button';
      bouton.setAttribute('aria-label', (retraitFavoris ? 'Retirer des favoris : ' : 'Ajouter : ') + nom);
      bouton.append(creerVignette(favori));
      if (favori.photoId && favori.texte) bouton.append(creer('span', 'case-infos', favori.texte));
      bouton.addEventListener('click', () => (retraitFavoris ? retirerFavori(favori) : ajouterDepuisFavori(favori)));
      const element = creer('li');
      element.append(bouton);
      return element;
    }));
  }

  function ajouterDepuisFavori(favori) {
    const heure = Outils.heureActuelle();
    let repas;
    try {
      repas = Stockage.enregistrerRepas({
        date: Outils.dateDuJour(),
        heure,
        moment: momentSelonHeure(heure),
        texte: favori.texte,
        photoId: favori.photoId || null,
        calories: aDesCalories(favori) ? favori.calories : null,
        favoriId: favori.id
      });
    } catch (erreur) {
      signalerDansListe(erreur);
      return;
    }
    Outils.demanderConservation();
    jourAffiche = null;
    el('manger-message').textContent = '';
    afficherJour();
    proposerAnnulation(repas);
  }

  function retirerFavori(favori) {
    if (!confirm('Retirer ce repas des favoris ? Les repas déjà notés restent.')) return;
    try {
      Stockage.supprimerFavori(favori.id);
    } catch (erreur) {
      signalerDansListe(erreur);
      return;
    }
    Photos.nettoyer([favori.photoId]);
    afficherFavoris();
  }

  // --- « Annuler » visible quelques secondes ---

  let minuterieAnnulation;
  let repasAnnulable = null;

  function fermerAnnulation() {
    clearTimeout(minuterieAnnulation);
    repasAnnulable = null;
    el('annulation').hidden = true;
  }

  function proposerAnnulation(repas) {
    fermerAnnulation();
    repasAnnulable = repas;
    el('annulation-texte').textContent = 'Repas ajouté.';
    el('annulation').hidden = false;
    minuterieAnnulation = setTimeout(fermerAnnulation, 7000);
  }

  el('annulation-bouton').addEventListener('click', () => {
    const repas = repasAnnulable;
    fermerAnnulation();
    if (!repas) return;
    try {
      Stockage.supprimerRepas(repas.id);
    } catch (erreur) {
      signalerDansListe(erreur);
      return;
    }
    Photos.nettoyer([repas.photoId]);
    afficherListe('Ajout annulé.');
  });

  // --- Détail ---

  function afficherDetail(repas) {
    fermerAnnulation();
    repasOuvert = repas;
    el('repas-titre').textContent = MOMENTS[repas.moment];
    el('repas-quand').textContent = Outils.formaterDate(repas.date, true) + ', ' + repas.heure;
    el('repas-detail-calories').textContent = aDesCalories(repas) ? formaterCalories(repas.calories) : '';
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

  function garderBrouillon() {
    if (formulaire.hidden) return;
    if (etatFormulaire() === etatInitial) Brouillons.effacer('manger');
    else Brouillons.ecrire('manger', { id: repasModifie ? repasModifie.id : null, champs: lireFormulaire(), photoId, momentChoisi });
  }

  function ouvrirFormulaire(repas) {
    fermerAnnulation();
    repasModifie = repas;
    momentChoisi = Boolean(repas);
    const heure = Outils.heureActuelle();
    el('repas-formulaire-titre').textContent = repas ? 'Modifier le repas' : 'Nouveau repas';
    el('repas-erreur').textContent = '';
    signalerPhoto('');
    preparation++;
    finirPreparation();
    remplirFormulaire(repas
      ? { ...repas, calories: aDesCalories(repas) ? repas.calories : '' }
      : { date: Outils.dateDuJour(), heure, moment: momentSelonHeure(heure) });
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
    afficherListe(repasModifie ? 'Repas modifié.' : 'Repas enregistré.');
  }

  // --- Boutons ---

  el('bouton-ajouter-repas').addEventListener('click', () => commencer(null));

  function commencer(repas) {
    const ancien = Brouillons.lire('manger');
    if (!Brouillons.peutCommencer('manger')) return;
    Brouillons.effacer('manger');
    if (ancien) Photos.nettoyer([ancien.photoId]);
    ouvrirFormulaire(repas);
  }

  formulaire.addEventListener('submit', (event) => {
    event.preventDefault();
    enregistrer();
  });
  formulaire.addEventListener('change', (event) => {
    if (event.target.name === 'moment') momentChoisi = true;
    if (event.target === champs.heure && champs.heure.value && !momentChoisi) {
      formulaire.elements.moment.value = momentSelonHeure(champs.heure.value);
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
  el('favoris-gerer').addEventListener('click', () => {
    retraitFavoris = !retraitFavoris;
    afficherFavoris();
  });

  // Toucher l'onglet ramène à la liste. Un formulaire commencé, lui, reste ouvert.
  document.querySelector('.onglets [data-page="manger"]').addEventListener('click', () => {
    if (formulaire.hidden) afficherListe();
  });

  document.addEventListener('foulee:donnees-restaurees', () => {
    fermerAnnulation();
    if (formulaire.hidden) afficherListe();
  });

  // Au retour dans l'appli, « Aujourd'hui » peut avoir changé.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !vues.liste.hidden) afficherJour();
  });

  Outils.cacherOngletsPendantSaisie(formulaire);
  afficherListe();
  Photos.nettoyer();
})();
