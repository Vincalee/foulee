// Onglet Manger : chercher un aliment, donner son poids, créer le sien, garder un repas en favori.
// La journée, les photos et les notes sont dans manger.js.
const AlimentEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const { MOMENTS, ecrireKcal, ecrireGrammes, ecrirePoids } = Aliments;
  const POIDS_RAPIDES = [50, 100, 150, 200];
  const VUES = ['liste', 'formulaire', 'detail', 'ajout', 'poids', 'perso', 'calories', 'favori'];

  let lieu = null;          // { date, moment } : la partie de la journée choisie
  let table = null;         // les aliments de l'Anses, une fois chargés
  let perso = [];           // les aliments créés par Vincent
  let habitudes = new Map();
  let choisi = null;        // l'aliment de l'écran du poids
  let corrige = null;       // { repasId, ligne } si on corrige un aliment déjà ajouté
  let persoModifie = null;
  let lignesFavori = [];
  let retrait = false;

  const visible = (vue) => !el('manger-' + vue).hidden;

  function montrerVue(nom) {
    VUES.forEach((vue) => { el('manger-' + vue).hidden = vue !== nom; });
    // Sans le grand titre, le bouton « Ajouter » reste visible au-dessus du clavier.
    el('page-manger').classList.toggle('sans-titre', VUES.indexOf(nom) > 2);
    window.scrollTo(0, 0);
  }

  const revenirAuJour = (message) => document.dispatchEvent(new CustomEvent('foulee:manger-jour', { detail: message || '' }));

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  function signaler(zone, message, champ) {
    el(zone).textContent = message;
    if (!champ) return;
    champ.focus();
    champ.scrollIntoView({ block: 'center' });
  }

  // --- « Annuler », visible quelques secondes ---

  let minuterie;
  let annuler = null;

  function fermerAnnulation() {
    clearTimeout(minuterie);
    annuler = null;
    el('annulation').hidden = true;
  }

  function proposerAnnulation(texte, action) {
    fermerAnnulation();
    annuler = action;
    el('annulation-texte').textContent = texte;
    el('annulation').hidden = false;
    minuterie = setTimeout(fermerAnnulation, 7000);
  }

  el('annulation-bouton').addEventListener('click', () => {
    const action = annuler;
    fermerAnnulation();
    if (!action) return;
    try {
      action();
    } catch (erreur) {
      dire(erreur.message, true);
      return;
    }
    if (visible('ajout')) afficherAjout('Annulé.');
    else revenirAuJour('Annulé.');
  });

  // Change les repas, puis propose d'annuler. Renvoie false en cas d'échec.
  function changer(action, texte, zoneErreur) {
    let retour;
    try {
      retour = Stockage.changerRepas(action);
    } catch (erreur) {
      if (zoneErreur) el(zoneErreur).textContent = erreur.message;
      else dire(erreur.message, true);
      return false;
    }
    Outils.demanderConservation();
    proposerAnnulation(texte, retour);
    return true;
  }

  // --- Chercher ---

  function dire(message, estErreur) {
    const zone = el(visible('liste') ? 'manger-message' : 'ajout-message');
    zone.classList.toggle('erreur', Boolean(estErreur));
    zone.textContent = message || '';
  }

  // La table n'est chargée qu'ici, la première fois que Manger s'ouvre.
  async function chargerTable() {
    if (table) return;
    try {
      table = (await Aliments.charger()).aliments;
      el('ajout-table').textContent = '';
    } catch (erreur) {
      el('ajout-table').textContent = 'La table des aliments n\'a pas pu être lue. Ouvre Foulée une fois avec internet. Tes propres aliments restent disponibles.';
    }
    if (visible('ajout')) afficherResultats();
  }

  function ouvrir(date, moment) {
    fermerAnnulation();
    lieu = { date, moment };
    el('recherche').value = '';
    retrait = false;
    if (!table) el('ajout-table').textContent = 'Chargement de la table des aliments…';
    montrerVue('ajout');
    afficherAjout('');
    chargerTable();
    el('ajout-titre').focus({ preventScroll: true });
  }

  function afficherAjout(message) {
    const { date, moment } = lieu;
    el('ajout-titre').textContent = MOMENTS[moment];
    el('ajout-date').textContent = date === Outils.dateDuJour() ? '' : Outils.formaterDate(date, true);
    dire(message);
    try {
      const donnees = Stockage.lire();
      perso = Aliments.preparerPerso(donnees.alimentsPerso);
      habitudes = Aliments.trouverHabitudes(donnees.repas);
      const total = Aliments.totaliser(Repas.dansPartie(donnees.repas, date, moment));
      el('ajout-total').textContent = total.vide ? '' : 'Total du repas : ' + Aliments.ecrireTotal(total.kcal, 'kcal');
      afficherFavoris(donnees.favoris);
    } catch (erreur) {
      dire(erreur.message, true);
      return;
    }
    afficherResultats();
  }

  const trouver = (cle) => (cle.startsWith('perso:') ? perso : table || []).find((a) => a.cle === cle);

  function creerMarques(aliment) {
    const cuisson = aliment.source === 'perso' ? '' : Aliments.trouverCuisson(aliment.nom);
    return [
      aliment.source === 'perso' ? creer('span', 'marque marque-perso', 'Perso') : null,
      cuisson ? creer('span', 'marque marque-' + cuisson.toLowerCase(), cuisson) : null
    ].filter(Boolean);
  }

  function creerResultat(aliment, precision) {
    const ligne = creer('li');
    const bouton = creerBouton('', '', () => ouvrirPoids(aliment, null));
    const infos = creer('span', 'aliment-infos');
    infos.append(...creerMarques(aliment), creer('span', '', ecrireKcal(aliment.pour100[0]) + ' pour 100 g' + (precision ? ' · ' + precision : '')));
    bouton.append(creer('span', 'aliment-nom', aliment.nom), infos);
    ligne.append(bouton);
    return ligne;
  }

  function afficherResultats() {
    const texte = el('recherche').value.trim();
    const court = texte.length < Aliments.LETTRES_MINIMUM;
    let liste;
    if (court) {
      liste = Aliments.proposerHabitudes(habitudes, 6, 10).map(({ cle, ligne }) => {
        // Les valeurs actuelles si l'aliment existe encore, sinon celles de la dernière fois.
        const aliment = trouver(cle) || { cle, source: ligne.source, ref: ligne.ref, nom: ligne.nom, groupe: '', pour100: ligne.pour100 };
        return creerResultat(aliment, 'dernier : ' + ecrirePoids(ligne.grammes));
      });
    } else liste = Aliments.chercher([...perso, ...(table || [])], texte, habitudes).map((a) => creerResultat(a));
    el('ajout-favoris').hidden = !court || !el('favoris-liste').childElementCount;
    el('resultats-titre').hidden = court && !liste.length;
    el('resultats-titre').textContent = court ? 'Récents et habituels' : liste.length ? 'Résultats' : 'Aucun résultat';
    el('resultats-aide').hidden = court || liste.length > 0 || !table;
    el('resultats').replaceChildren(...liste);
  }

  el('recherche').addEventListener('input', afficherResultats);
  // Le champ monte en haut : les résultats restent visibles au-dessus du clavier.
  el('recherche').addEventListener('focus', () => setTimeout(() => el('recherche').scrollIntoView({ block: 'start' }), 250));
  el('recherche-formulaire').addEventListener('submit', (event) => {
    event.preventDefault();
    el('recherche').blur(); // ferme le clavier pour voir toute la liste
  });
  el('ajout-retour').addEventListener('click', () => revenirAuJour());

  // --- Le poids ---

  function ouvrirPoids(aliment, correction) {
    choisi = aliment;
    corrige = correction;
    const habitude = habitudes.get(aliment.cle);
    const grammes = correction ? correction.ligne.grammes : null;
    el('poids-nom').textContent = aliment.nom;
    el('poids-marques').replaceChildren(...creerMarques(aliment));
    el('poids-pour100').textContent = 'Pour 100 g : ' + decrireValeurs(aliment.pour100);
    el('poids-boisson').hidden = !Aliments.estBoisson(aliment);
    el('poids-grammes').value = grammes ? String(grammes).replace('.', ',') : '';
    const rapides = POIDS_RAPIDES.map((g) => [g + ' g', g]);
    if (habitude && !correction) rapides.push(['Dernier : ' + ecrirePoids(habitude.ligne.grammes), habitude.ligne.grammes]);
    el('poids-rapides').replaceChildren(...rapides.map(([nom, g]) => creerBouton('bouton-rapide', nom, () => {
      el('poids-grammes').value = String(g).replace('.', ',');
      calculerPoids();
    })));
    el('poids-deplacer').hidden = !correction;
    if (correction) el('poids-moment').value = correction.moment;
    el('poids-supprimer').hidden = !correction;
    el('poids-perso').hidden = aliment.source !== 'perso' || !perso.some((a) => a.cle === aliment.cle);
    el('poids-valider').textContent = correction ? 'Enregistrer' : 'Ajouter';
    el('poids-erreur').textContent = '';
    calculerPoids();
    montrerVue('poids');
    el('poids-nom').focus({ preventScroll: true });
  }

  function decrireValeurs(valeurs) {
    return [ecrireKcal(valeurs[0]), ...Aliments.NUTRIMENTS.slice(1).map((n, i) => (valeurs[i + 1] === null
      ? Aliments.NOMS[n] + ' inconnu' + (n === 'proteines' || n === 'fibres' ? 'es' : 's') : Aliments.NOMS[n] + ' ' + ecrireGrammes(valeurs[i + 1])))].join(' · ');
  }

  function calculerPoids() {
    const grammes = Aliments.lireNombre(el('poids-grammes').value);
    const correct = Aliments.grammesValides(grammes);
    const valeurs = correct ? Aliments.calculer({ ...choisi, grammes }) : null;
    el('poids-kcal').textContent = valeurs ? ecrireKcal(valeurs[0]) : '– kcal';
    el('poids-valeurs').textContent = valeurs ? decrireValeurs(valeurs).split(' · ').slice(1).join(' · ') : 'Entre un poids pour voir le résultat.';
    if (correct) el('poids-erreur').textContent = '';
  }
  el('poids-grammes').addEventListener('input', calculerPoids);

  function fermerPoids(message) {
    if (document.activeElement) document.activeElement.blur();
    if (corrige) {
      revenirAuJour(message);
      return;
    }
    if (message) el('recherche').value = '';
    montrerVue('ajout');
    afficherAjout(message);
  }

  el('manger-poids').addEventListener('submit', (event) => {
    event.preventDefault();
    const grammes = Aliments.lireNombre(el('poids-grammes').value);
    if (!Aliments.grammesValides(grammes)) {
      return signaler('poids-erreur', grammes > Aliments.GRAMMES_MAXIMUM ? 'Le poids ne peut pas dépasser 5 000 g.' : 'Entre un poids en grammes. Exemple : 150.', el('poids-grammes'));
    }
    if (corrige) {
      const { repasId, ligne } = corrige;
      const moment = el('poids-moment').value;
      if (changer((liste) => Repas.deplacerLigne(liste, repasId, ligne.id, { ...ligne, grammes }, moment), 'Aliment modifié.', 'poids-erreur')) fermerPoids();
      return;
    }
    const ligne = { id: Repas.nouvelId(), source: choisi.source, ref: choisi.ref, nom: choisi.nom, grammes, pour100: choisi.pour100 };
    if (changer((liste) => Repas.ajouterLignes(liste, lieu.date, lieu.moment, [ligne]), 'Ajouté.', 'poids-erreur')) {
      fermerPoids(ligne.nom + ', ' + ecrirePoids(grammes) + ' : ' + ecrireKcal(Aliments.calculer(ligne)[0]) + '.');
    }
  });

  el('poids-annuler').addEventListener('click', () => fermerPoids());
  el('poids-supprimer').addEventListener('click', () => {
    if (changer((liste) => Repas.changerLigne(liste, corrige.repasId, corrige.ligne.id, null), 'Aliment supprimé.', 'poids-erreur')) fermerPoids();
  });
  el('poids-perso').addEventListener('click', () => ouvrirPerso(perso.find((a) => a.cle === choisi.cle)));

  // Toucher un aliment de la journée. Les valeurs restent celles du jour où il a été ajouté.
  function corriger(repas, ligne) {
    fermerAnnulation();
    lieu = { date: repas.date, moment: repas.moment };
    const correction = { repasId: repas.id, ligne, moment: repas.moment };
    if (ligne.source === 'calories') {
      ouvrirCalories(correction);
      return;
    }
    const cle = ligne.source + ':' + ligne.ref;
    try {
      perso = Aliments.preparerPerso(Stockage.lire().alimentsPerso);
    } catch (erreur) { /* le bouton « Modifier mon aliment » reste caché */ }
    const connu = trouver(cle);
    ouvrirPoids({ cle, source: ligne.source, ref: ligne.ref, nom: ligne.nom, groupe: connu ? connu.groupe : '', pour100: ligne.pour100 }, correction);
  }

  // --- Mon aliment ---

  const champsPerso = ['nom', ...Aliments.NUTRIMENTS].map((n) => el('perso-' + n));

  // Les formulaires un peu longs gardent un brouillon, comme les autres.
  function garderBrouillon(vue, champs, contexte) {
    const valeurs = champs.map((c) => c.value);
    if (valeurs.every((v) => !v.trim())) Brouillons.effacer('aliment');
    else Brouillons.ecrire('aliment', { champs: valeurs, vue, lieu, ...contexte });
  }

  function commencer() {
    if (!Brouillons.peutCommencer('aliment')) return false;
    Brouillons.effacer('aliment');
    return true;
  }

  function ouvrirPerso(aliment) {
    if (!commencer()) return;
    persoModifie = aliment || null;
    el('perso-titre').textContent = aliment ? 'Modifier mon aliment' : 'Créer mon aliment';
    const valeurs = aliment ? [aliment.nom, ...aliment.pour100] : [el('recherche').value.trim()];
    champsPerso.forEach((champ, i) => { champ.value = valeurs[i] === null || valeurs[i] === undefined ? '' : String(valeurs[i]).replace('.', i ? ',' : '.'); });
    el('perso-supprimer').hidden = !aliment;
    el('perso-aide').hidden = !aliment;
    el('perso-erreur').textContent = '';
    montrerVue('perso');
    el('perso-titre').focus({ preventScroll: true });
  }

  function fermerSaisie(message) {
    Brouillons.effacer('aliment');
    if (document.activeElement) document.activeElement.blur();
    if (corrige) {
      revenirAuJour(message);
      return;
    }
    montrerVue('ajout');
    afficherAjout(message);
  }

  el('manger-perso').addEventListener('input', () => garderBrouillon('perso', champsPerso, { persoId: persoModifie && persoModifie.ref }));
  el('manger-perso').addEventListener('submit', (event) => {
    event.preventDefault();
    const nom = el('perso-nom').value.trim();
    if (!nom) return signaler('perso-erreur', 'Donne un nom à ton aliment.', el('perso-nom'));
    const pour100 = [];
    for (const [i, n] of Aliments.NUTRIMENTS.entries()) {
      const champ = el('perso-' + n);
      const valeur = Aliments.lireNombre(champ.value);
      if (i === 0 && valeur === null) return signaler('perso-erreur', 'Écris les calories pour 100 g, en kcal.', champ);
      if (i === 0 && !(valeur <= 900)) return signaler('perso-erreur', 'Les calories pour 100 g vont de 0 à 900. Vérifie que ce ne sont pas des kJ.', champ);
      if (i && valeur !== null && !(valeur <= 100)) return signaler('perso-erreur', 'Pour 100 g, les ' + Aliments.NOMS[n] + ' vont de 0 à 100 g.', champ);
      pour100.push(valeur);
    }
    if (pour100.slice(1).reduce((s, v) => s + (v || 0), 0) > 105) return signaler('perso-erreur', 'Le total dépasse 100 g pour 100 g d\'aliment. Vérifie les valeurs.', el('perso-proteines'));
    const id = persoModifie ? persoModifie.ref : Stockage.nouvelIdentifiant();
    try {
      Stockage.changerAlimentsPerso((liste) => [...liste.filter((a) => a.id !== id), { id, nom, pour100 }]);
    } catch (erreur) {
      return signaler('perso-erreur', erreur.message + ' Ta saisie est toujours là.');
    }
    Outils.demanderConservation();
    const nouveau = !persoModifie;
    corrige = null;
    Brouillons.effacer('aliment');
    montrerVue('ajout');
    afficherAjout(nouveau ? '' : 'Aliment modifié. Les repas déjà notés ne changent pas.');
    // Un nouvel aliment sert tout de suite : il ne reste qu'à donner son poids.
    if (nouveau) ouvrirPoids(perso.find((a) => a.ref === id), null);
  });
  el('perso-annuler').addEventListener('click', () => fermerSaisie());
  el('perso-supprimer').addEventListener('click', () => {
    if (!confirm('Supprimer « ' + persoModifie.nom + ' » de tes aliments ? Les repas déjà notés ne changent pas.')) return;
    try {
      Stockage.changerAlimentsPerso((liste) => liste.filter((a) => a.id !== persoModifie.ref));
    } catch (erreur) {
      return signaler('perso-erreur', erreur.message);
    }
    fermerSaisie('Aliment supprimé.');
  });
  el('ajout-creer').addEventListener('click', () => { corrige = null; ouvrirPerso(null); });

  // --- Calories seulement ---

  const champsCalories = [el('calories-nom'), el('calories-kcal')];

  function ouvrirCalories(correction) {
    if (!commencer()) return;
    corrige = correction || null;
    const ligne = correction ? correction.ligne : { nom: el('recherche').value.trim(), kcal: '' };
    el('calories-nom').value = ligne.nom;
    el('calories-kcal').value = ligne.kcal;
    el('calories-deplacer').hidden = !correction;
    if (correction) el('calories-moment').value = correction.moment;
    el('calories-supprimer').hidden = !correction;
    el('calories-valider').textContent = correction ? 'Enregistrer' : 'Ajouter';
    el('calories-erreur').textContent = '';
    montrerVue('calories');
    el('calories-titre').focus({ preventScroll: true });
  }

  el('manger-calories').addEventListener('input', () => garderBrouillon('calories', champsCalories, { correction: corrige }));
  el('manger-calories').addEventListener('submit', (event) => {
    event.preventDefault();
    const nom = el('calories-nom').value.trim();
    const kcal = Outils.lireEntier(el('calories-kcal'));
    if (!nom) return signaler('calories-erreur', 'Écris un nom. Exemple : pizza au restaurant.', el('calories-nom'));
    if (kcal === null || !(kcal > 0 && kcal <= Aliments.KCAL_MAXIMUM)) return signaler('calories-erreur', 'Les calories doivent être un nombre entre 1 et 10 000.', el('calories-kcal'));
    const ligne = { id: corrige ? corrige.ligne.id : Repas.nouvelId(), source: 'calories', nom, kcal };
    const reussi = corrige
      ? changer((liste) => Repas.deplacerLigne(liste, corrige.repasId, ligne.id, ligne, el('calories-moment').value), 'Modifié.', 'calories-erreur')
      : changer((liste) => Repas.ajouterLignes(liste, lieu.date, lieu.moment, [ligne]), 'Ajouté.', 'calories-erreur');
    if (!reussi) return;
    if (!corrige) el('recherche').value = '';
    fermerSaisie(corrige ? '' : nom + ' : ' + ecrireKcal(kcal) + '.');
  });
  el('calories-annuler').addEventListener('click', () => fermerSaisie());
  el('calories-supprimer').addEventListener('click', () => {
    if (changer((liste) => Repas.changerLigne(liste, corrige.repasId, corrige.ligne.id, null), 'Supprimé.', 'calories-erreur')) fermerSaisie();
  });
  el('ajout-calories').addEventListener('click', () => ouvrirCalories(null));

  function reprendreBrouillon(brouillon) {
    if (!brouillon || !brouillon.lieu) return revenirAuJour();
    lieu = brouillon.lieu;
    el('recherche').value = '';
    try {
      perso = Aliments.preparerPerso(Stockage.lire().alimentsPerso);
    } catch (erreur) { /* signalé par l'écran suivant */ }
    chargerTable();
    Brouillons.effacer('aliment');
    // Si l'aliment corrigé n'existe plus, la saisie devient un nouvel aliment.
    const repas = brouillon.correction && Stockage.trouverRepas(brouillon.correction.repasId);
    const existeEncore = repas && (repas.aliments || []).some((l) => l.id === brouillon.correction.ligne.id);
    corrige = null;
    if (brouillon.vue === 'perso') ouvrirPerso(perso.find((a) => a.ref === brouillon.persoId));
    else ouvrirCalories(existeEncore ? brouillon.correction : null);
    const champs = brouillon.vue === 'perso' ? champsPerso : champsCalories;
    champs.forEach((champ, i) => { champ.value = brouillon.champs[i] || ''; });
    garderBrouillon(brouillon.vue, champs, { persoId: brouillon.persoId, correction: corrige });
  }

  // --- Repas favoris ---

  function decrireFavori(favori) {
    const lignes = favori.aliments || [];
    const total = Aliments.totaliser([{ ...favori, date: '', moment: '' }]);
    return [lignes.length ? lignes.length + ' aliment' + (lignes.length > 1 ? 's' : '') : null, total.vide ? null : Aliments.ecrireTotal(total.kcal, 'kcal')].filter(Boolean).join(' · ');
  }

  function afficherFavoris(favoris) {
    if (!favoris.length) retrait = false;
    el('favoris-gerer').textContent = retrait ? 'Terminé' : 'Retirer';
    el('favoris-aide').textContent = retrait ? 'Touche le favori à retirer.' : 'Touche un favori pour l\'ajouter à ce repas.';
    el('ajout-favoris').classList.toggle('retrait', retrait);
    el('favoris-liste').replaceChildren(...favoris.map((favori) => {
      const nom = favori.texte || 'Repas en photo';
      const bouton = creerBouton(favori.photoId ? 'avec-photo' : '', '', () => (retrait ? retirerFavori(favori) : ajouterFavori(favori)));
      bouton.setAttribute('aria-label', (retrait ? 'Retirer des favoris : ' : 'Ajouter : ') + nom);
      if (favori.photoId) {
        const image = creer('img', 'mini-photo');
        image.alt = '';
        bouton.append(image);
        Photos.afficher(image, favori.photoId);
      }
      const textes = creer('span');
      textes.append(creer('span', 'aliment-nom', nom), creer('span', 'aliment-infos', decrireFavori(favori)));
      bouton.append(textes);
      const ligne = creer('li');
      ligne.append(bouton);
      return ligne;
    }));
  }

  function ajouterFavori(favori) {
    const { date, moment } = lieu;
    const nom = favori.texte || 'Repas en photo';
    const reussi = changer((liste) => {
      const avecLignes = Repas.ajouterLignes(liste, date, moment, Repas.copierLignes([{ texte: '', aliments: favori.aliments }]));
      if (favori.aliments) return avecLignes;
      // Un favori d'avant : une photo ou un texte, avec ses calories écrites à la main.
      return [...avecLignes, {
        id: Stockage.nouvelIdentifiant(), date, moment, heure: Repas.heurePour(date, moment), texte: favori.texte, photoId: favori.photoId || null,
        calories: favori.calories === undefined ? null : favori.calories, favoriId: favori.id, creeLe: new Date().toISOString()
      }];
    }, '« ' + nom + ' » ajouté.');
    if (reussi) revenirAuJour();
  }

  function retirerFavori(favori) {
    if (!confirm('Retirer ce repas des favoris ? Les repas déjà notés restent.')) return;
    try {
      Stockage.supprimerFavori(favori.id);
    } catch (erreur) {
      dire(erreur.message, true);
      return;
    }
    Photos.nettoyer([favori.photoId]);
    afficherAjout('Favori retiré.');
  }

  el('favoris-gerer').addEventListener('click', () => {
    retrait = !retrait;
    afficherAjout('');
  });

  // Garde tous les aliments d'une partie de la journée, sous un nom.
  function garderEnFavori(date, moment) {
    fermerAnnulation();
    lieu = { date, moment };
    corrige = null;
    lignesFavori = Repas.copierLignes(Repas.dansPartie(Stockage.lire().repas, date, moment));
    el('favori-nom').value = '';
    el('favori-lignes').replaceChildren(...lignesFavori.map((l) => creer('li', '', l.nom + (l.source === 'calories' ? ', ' + ecrireKcal(l.kcal) : ', ' + ecrirePoids(l.grammes)))));
    el('favori-erreur').textContent = '';
    montrerVue('favori');
    el('favori-titre').focus({ preventScroll: true });
  }

  el('manger-favori').addEventListener('submit', (event) => {
    event.preventDefault();
    const nom = el('favori-nom').value.trim();
    if (!nom) return signaler('favori-erreur', 'Donne un nom à ce repas.', el('favori-nom'));
    try {
      Stockage.enregistrerFavori({ texte: nom, aliments: lignesFavori });
    } catch (erreur) {
      return signaler('favori-erreur', erreur.message);
    }
    if (document.activeElement) document.activeElement.blur();
    revenirAuJour('Repas gardé dans tes favoris. Tu le retrouveras avec « Ajouter un aliment ».');
  });
  el('favori-annuler').addEventListener('click', () => revenirAuJour());

  function copierDepuisHier(date, moment) {
    const lignes = Repas.copierLignes(Repas.dansPartie(Stockage.lire().repas, Outils.decalerDate(date, -1), moment));
    if (changer((liste) => Repas.ajouterLignes(liste, date, moment, lignes), 'Repas copié.')) revenirAuJour();
  }

  // --- Préparation de l'écran ---

  ['poids-moment', 'calories-moment'].forEach((id) => Object.entries(MOMENTS).forEach(([valeur, nom]) => el(id).add(new Option(nom, valeur))));
  ['manger-ajout', 'manger-poids', 'manger-perso', 'manger-calories', 'manger-favori'].forEach((id) => Outils.cacherOngletsPendantSaisie(el(id)));

  const estOuvert = () => VUES.slice(3).some(visible);
  const saisieEnCours = () => visible('perso') || visible('calories') || visible('favori');

  return { montrerVue, chargerTable, ouvrir, corriger, garderEnFavori, copierDepuisHier, reprendreBrouillon, proposerAnnulation, fermerAnnulation, estOuvert, saisieEnCours };
})();
