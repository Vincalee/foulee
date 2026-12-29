// « Mon profil », dans les Réglages, et la saisie du poids, aussi utilisée dans « Mes tendances ».
const ProfilEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer, dateDuJour } = Outils;
  const enKg = (kg) => kg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' kg';
  const ecrireDate = (date) => Outils.formaterJour(date) + (date.slice(0, 4) === dateDuJour().slice(0, 4) ? '' : ' ' + date.slice(0, 4));
  const prevenir = () => document.dispatchEvent(new Event('foulee:profil'));

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  // --- Profil ---

  const champs = { sexe: el('profil-sexe'), dateNaissance: el('profil-naissance'), tailleCm: el('profil-taille'), activite: el('profil-activite') };
  Object.entries(Besoin.SEXES).forEach(([valeur, nom]) => champs.sexe.add(new Option(nom, valeur)));
  Object.entries(Besoin.ACTIVITES).forEach(([valeur, nom]) => champs.activite.add(new Option(nom, valeur)));

  function decrireAge() {
    const naissance = champs.dateNaissance.value;
    el('profil-age').textContent = naissance && Besoin.ageValide(naissance, dateDuJour()) ? Besoin.calculerAge(naissance, dateDuJour()) + ' ans' : '';
  }

  function remplir() {
    let profil = null;
    try {
      profil = Stockage.lire().profil;
    } catch (erreur) { /* signalé à l'enregistrement */ }
    Object.entries(champs).forEach(([nom, champ]) => { champ.value = (profil && profil[nom]) || ''; });
    decrireAge();
  }

  function dire(message, estErreur) {
    el('profil-message').classList.toggle('erreur', Boolean(estErreur));
    el('profil-message').textContent = message;
  }

  el('profil-formulaire').addEventListener('input', () => { decrireAge(); dire(''); });
  el('profil-formulaire').addEventListener('submit', (event) => {
    event.preventDefault();
    const taille = Outils.lireEntier(champs.tailleCm);
    const naissance = champs.dateNaissance.value || null;
    if (taille !== null && !Besoin.TESTS.tailleCm(taille)) return dire('La taille va de 100 à 250 cm. Exemple : 175.', true);
    if (naissance && !Besoin.ageValide(naissance, dateDuJour())) return dire('Vérifie ta date de naissance.', true);
    try {
      Stockage.changerProfil({ profil: { sexe: champs.sexe.value || null, dateNaissance: naissance, tailleCm: taille, activite: champs.activite.value || null } });
    } catch (erreur) {
      return dire(erreur.message, true);
    }
    Outils.demanderConservation();
    if (document.activeElement) document.activeElement.blur();
    dire('Profil enregistré.');
    prevenir();
  });
  Outils.cacherOngletsPendantSaisie(el('profil-formulaire'));

  // Ouvre les Réglages, directement sur « Mon profil ».
  function ouvrir() {
    el('bouton-reglages').click();
    el('titre-profil').scrollIntoView({ block: 'start' });
    window.scrollBy(0, -60);
    el('titre-profil').focus({ preventScroll: true });
  }

  // --- Léger déficit ---

  function direDeficit(message, estErreur) {
    el('deficit-message').classList.toggle('erreur', Boolean(estErreur));
    el('deficit-message').textContent = message;
  }

  function afficherDeficit({ deficit }) {
    const active = Repere.trouverActive(deficit);
    const commence = active && active.debut <= dateDuJour();
    el('deficit-etat').textContent = active ? (commence ? 'Activé depuis le ' : 'Prévu à partir du ') + ecrireDate(active.debut) + '.'
      : deficit.arreteLe ? 'Arrêté le ' + ecrireDate(deficit.arreteLe) + '. ' + Repere.INADAPTE : 'Désactivé.';
    el('deficit-formulaire').hidden = Boolean(active);
    el('deficit-arreter').hidden = !active;
    const champ = el('deficit-debut');
    champ.min = dateDuJour();
    if (!champ.value || champ.value < dateDuJour()) champ.value = dateDuJour();
  }

  function changerDeficit(demande, message) {
    try {
      Stockage.changerProfil({ deficit: demande });
    } catch (erreur) {
      return direDeficit(erreur.message, true);
    }
    prevenir();
    direDeficit(message);
    el(demande.actif ? 'deficit-arreter' : 'deficit-debut').focus({ preventScroll: true });
  }

  el('deficit-formulaire').addEventListener('submit', (event) => {
    event.preventDefault();
    const debut = el('deficit-debut').value;
    changerDeficit({ actif: true, debut }, 'Léger déficit activé.');
  });
  el('deficit-arreter').addEventListener('click', () => changerDeficit({ actif: false }, 'Léger déficit arrêté.'));
  Outils.cacherOngletsPendantSaisie(el('deficit-formulaire'));

  // --- Poids ---

  // « 70 », « 70,5 » ou « 70.5 ». Renvoie null si ce n'est pas un poids possible.
  function lireKg(texte) {
    const t = texte.trim();
    const kg = /^\d{2,3}([.,]\d)?$/.test(t) ? Number(t.replace(',', '.')) : NaN;
    return Besoin.kgValide(kg) ? kg : null;
  }

  // Vrai si l'écart est petit, ou si Vincent confirme.
  function confirmerEcart(pesees, pesee) {
    const voisine = Tendances.trouverEcart(pesees, pesee);
    return !voisine || confirm('Tu as noté ' + enKg(voisine.kg) + ' le ' + ecrireDate(voisine.date) + '. Enregistrer quand même ' + enKg(pesee.kg) + ' ?');
  }

  // « corrigee » : la pesée à modifier, ou null pour une nouvelle.
  function creerFormulaire(zone, corrigee, fermer) {
    const formulaire = creer('form', 'formulaire saisie-poids');
    formulaire.noValidate = true;
    formulaire.autocomplete = 'off';
    const creerChamp = (nom, type, valeur) => {
      const champ = creer('div', 'champ');
      const saisie = creer('input');
      saisie.type = type;
      saisie.id = zone.id + '-' + type;
      saisie.value = valeur;
      const etiquette = creer('label', '', nom);
      etiquette.htmlFor = saisie.id;
      champ.append(etiquette, saisie);
      return { champ, saisie };
    };
    const poids = creerChamp('Poids (kg)', 'text', corrigee ? String(corrigee.kg).replace('.', ',') : '');
    Object.assign(poids.saisie, { inputMode: 'decimal', maxLength: 5, placeholder: 'Ex. : 70,5' });
    const jour = creerChamp('Date', 'date', corrigee ? corrigee.date : dateDuJour());
    jour.saisie.max = dateDuJour();
    const cote = creer('div', 'deux-champs');
    cote.append(poids.champ, jour.champ);
    const erreur = creer('p', 'message erreur');
    erreur.setAttribute('role', 'alert');
    const boutons = creer('div', 'boutons');
    const valider = creer('button', 'bouton-principal', 'Enregistrer');
    boutons.append(creerBouton('bouton-secondaire', 'Annuler', fermer), valider);

    const enregistrer = (pesees) => {
      try {
        Stockage.changerProfil({ pesees });
      } catch (e) {
        erreur.textContent = e.message;
        return;
      }
      Outils.demanderConservation();
      if (document.activeElement) document.activeElement.blur();
      fermer();
      prevenir();
    };
    formulaire.addEventListener('submit', (event) => {
      event.preventDefault();
      const kg = lireKg(poids.saisie.value);
      const date = jour.saisie.value;
      if (kg === null) return void (erreur.textContent = 'Le poids va de 30 à 300 kg, avec un chiffre après la virgule au plus. Exemple : 70,5.');
      if (!Besoin.dateValide(date)) return void (erreur.textContent = 'Choisis une date.');
      if (date > dateDuJour()) return void (erreur.textContent = 'Cette date est dans le futur.');
      let autres;
      try {
        autres = Stockage.lire().pesees.filter((p) => !corrigee || p.date !== corrigee.date);
      } catch (e) {
        return void (erreur.textContent = e.message);
      }
      const memeJour = autres.find((p) => p.date === date);
      if (memeJour && !confirm('Tu as déjà noté ' + enKg(memeJour.kg) + ' ce jour-là. Remplacer par ' + enKg(kg) + ' ?')) return;
      if (!confirmerEcart(autres, { date, kg })) return;
      enregistrer((liste) => [...liste.filter((p) => p.date !== date && (!corrigee || p.date !== corrigee.date)), { date, kg }]);
    });
    formulaire.append(cote, erreur, boutons);
    if (corrigee) {
      formulaire.append(creerBouton('bouton-texte danger', 'Supprimer cette pesée', () => {
        if (confirm('Supprimer la pesée du ' + ecrireDate(corrigee.date) + ' ?')) enregistrer((liste) => liste.filter((p) => p.date !== corrigee.date));
      }));
    }
    Outils.cacherOngletsPendantSaisie(formulaire);
    return formulaire;
  }

  const ouvertes = new Map(); // zone → la date de la pesée à corriger, ou « nouvelle »

  // Le bouton « Noter mon poids », puis le formulaire, et la liste des pesées. Une saisie commencée n'est pas effacée.
  function afficherPoids(zone, donnees) {
    const ouverte = ouvertes.get(zone.id);
    if (ouverte && zone.querySelector('.saisie-poids') && zone.dataset.ouverte === ouverte) return;
    zone.dataset.ouverte = ouverte || '';
    const pesees = [...donnees.pesees].sort((a, b) => (a.date < b.date ? 1 : -1));
    if (ouverte) {
      const corrigee = pesees.find((p) => p.date === ouverte) || null;
      zone.replaceChildren(creerFormulaire(zone, corrigee, () => {
        ouvertes.delete(zone.id);
        afficherPoids(zone, Stockage.lire());
      }));
      return;
    }
    const contenu = [creerBouton('bouton-secondaire bouton-carte', 'Noter mon poids', () => ouvrirSaisie(zone, null))];
    if (pesees.length) {
      const details = creer('details', 'tableau-graphique');
      const liste = creer('ul', 'lignes');
      details.append(creer('summary', '', pesees.length === 1 ? 'Voir ma pesée' : 'Voir mes ' + pesees.length + ' pesées'), liste);
      details.addEventListener('toggle', () => {
        if (!details.open || liste.childElementCount) return;
        liste.append(...pesees.map((p) => {
          const bouton = creerBouton('', '', () => ouvrirSaisie(zone, p.date));
          bouton.append(creer('span', '', ecrireDate(p.date)), creer('span', 'ligne-kcal', enKg(p.kg)));
          const ligne = creer('li');
          ligne.append(bouton);
          return ligne;
        }));
      });
      contenu.push(details);
    }
    zone.replaceChildren(...contenu);
  }

  function ouvrirSaisie(zone, date) {
    ouvertes.set(zone.id, date || 'nouvelle');
    zone.dataset.ouverte = '';
    afficherPoids(zone, Stockage.lire());
    zone.querySelector('input').focus();
  }

  // --- Affichage ---

  function afficher() {
    try {
      const donnees = Stockage.lire();
      const derniere = Besoin.trouverPoids(donnees.pesees, dateDuJour());
      el('profil-dernier-poids').textContent = derniere ? 'Dernière pesée : ' + enKg(derniere.kg) + ', le ' + ecrireDate(derniere.date) + '.' : 'Aucune pesée pour l\'instant.';
      afficherPoids(el('profil-poids'), donnees);
      afficherDeficit(donnees);
    } catch (erreur) {
      dire(erreur.message, true);
    }
  }

  el('bouton-reglages').addEventListener('click', () => { remplir(); dire(''); direDeficit(''); afficher(); });
  document.addEventListener('foulee:profil', () => { remplir(); afficher(); });
  document.addEventListener('foulee:donnees-restaurees', () => { ouvertes.clear(); remplir(); afficher(); });
  remplir();
  afficher();

  return { ouvrir, afficherPoids, ouvrirSaisie, confirmerEcart, enKg, ecrireDate };
})();
