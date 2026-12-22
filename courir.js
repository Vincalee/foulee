// Onglet Courir : la liste des sorties, le formulaire et le détail d'une sortie.
(() => {
  const el = (id) => document.getElementById(id);

  const ENDROITS = { pied: 'Pied', cheville: 'Cheville', tibia: 'Tibia', mollet: 'Mollet', genou: 'Genou', cuisse: 'Cuisse', hanche: 'Hanche', dos: 'Dos', autre: 'Autre' };
  const COTES = { gauche: 'Gauche', droite: 'Droite', deux: 'Les deux' };

  const vues = { liste: el('courir-liste'), formulaire: el('courir-formulaire'), detail: el('courir-detail') };
  const formulaire = vues.formulaire;
  const champs = {
    date: el('champ-date'),
    distance: el('champ-distance'),
    heures: el('champ-heures'),
    minutes: el('champ-minutes'),
    secondes: el('champ-secondes'),
    fc: el('champ-fc'),
    texte: el('champ-texte'),
    endroit: el('champ-endroit'),
    cote: el('champ-cote')
  };

  let sortieOuverte = null;   // la sortie affichée en détail
  let sortieModifiee = null;  // la sortie en cours de modification, ou null pour une nouvelle
  let etatInitial = '';       // pour savoir si le formulaire a été modifié

  // --- Mise en forme ---

  function dateDuJour() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function formaterDate(date, longue) {
    const [annee, mois, jour] = date.split('-').map(Number);
    const texte = new Date(annee, mois - 1, jour).toLocaleDateString('fr-FR', {
      weekday: longue ? 'long' : 'short', day: 'numeric', month: 'long', year: 'numeric'
    });
    return texte.charAt(0).toUpperCase() + texte.slice(1);
  }

  function formaterDistance(km) {
    return km.toLocaleString('fr-FR', { maximumFractionDigits: 3 }) + ' km';
  }

  function formaterDuree(total) {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const morceaux = [];
    if (h) morceaux.push(h + ' h');
    if (m || (h && s)) morceaux.push((h ? String(m).padStart(2, '0') : m) + ' min');
    if (s) morceaux.push((h || m ? String(s).padStart(2, '0') : s) + ' s');
    return morceaux.join(' ');
  }

  function formaterAllure(km, secondes) {
    if (!km || !secondes) return null;
    const parKm = Math.round(secondes / km);
    return Math.floor(parKm / 60) + ':' + String(parKm % 60).padStart(2, '0') + ' /km';
  }

  function motEffort(valeur) {
    if (valeur <= 3) return 'facile';
    if (valeur <= 6) return 'modéré';
    if (valeur <= 8) return 'dur';
    return 'très dur';
  }

  function resumeDouleur(douleur) {
    const morceaux = [];
    if (douleur.endroit) morceaux.push(ENDROITS[douleur.endroit]);
    if (douleur.cote) morceaux.push(COTES[douleur.cote].toLowerCase());
    if (douleur.intensite) morceaux.push(douleur.intensite + '/10');
    return morceaux.join(', ');
  }

  // textContent affiche toujours du texte simple, jamais du HTML.
  function creer(balise, classe, texte) {
    const element = document.createElement(balise);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  // --- Changement de vue ---

  function montrerVue(nom) {
    Object.keys(vues).forEach((cle) => { vues[cle].hidden = cle !== nom; });
    window.scrollTo(0, 0);
  }

  // --- Liste ---

  function afficherListe(message) {
    const liste = el('historique');
    const zoneMessage = el('courir-message');
    liste.replaceChildren();
    zoneMessage.classList.remove('erreur');
    zoneMessage.textContent = message || '';

    try {
      const sorties = Stockage.listerSorties();
      el('courir-vide').hidden = sorties.length > 0;
      sorties.forEach((sortie) => liste.append(creerLigne(sortie)));
    } catch (erreur) {
      el('courir-vide').hidden = true;
      zoneMessage.classList.add('erreur');
      zoneMessage.textContent = erreur.message;
    }
    montrerVue('liste');
  }

  function creerLigne(sortie) {
    const bouton = creer('button');
    bouton.type = 'button';
    bouton.append(creer('span', 'sortie-date', formaterDate(sortie.date)));

    const duree = sortie.dureeSec ? formaterDuree(sortie.dureeSec) : null;
    const titre = sortie.distanceKm ? formaterDistance(sortie.distanceKm) : duree || sortie.texte.trim() || 'Sortie sans détail';
    bouton.append(creer('span', 'sortie-titre', titre));

    const infos = [
      sortie.distanceKm ? duree : null,
      formaterAllure(sortie.distanceKm, sortie.dureeSec),
      sortie.effort ? 'Effort ' + sortie.effort + '/10' : null
    ].filter(Boolean);
    if (infos.length) bouton.append(creer('span', 'sortie-infos', infos.join(' · ')));

    if (sortie.douleur) {
      const resume = resumeDouleur(sortie.douleur);
      bouton.append(creer('span', 'sortie-douleur', '⚠︎ Douleur' + (resume ? ' : ' + resume : '')));
    }

    bouton.addEventListener('click', () => afficherDetail(sortie));
    const ligne = creer('li');
    ligne.append(bouton);
    return ligne;
  }

  // --- Détail ---

  function afficherDetail(sortie) {
    sortieOuverte = sortie;
    el('detail-titre').textContent = formaterDate(sortie.date, true);
    el('detail-erreur').textContent = '';

    const lignes = [
      ['Distance', sortie.distanceKm ? formaterDistance(sortie.distanceKm) : null],
      ['Durée', sortie.dureeSec ? formaterDuree(sortie.dureeSec) : null],
      ['Allure', formaterAllure(sortie.distanceKm, sortie.dureeSec)],
      ['Fréquence cardiaque', sortie.fcMoyenne ? sortie.fcMoyenne + ' bpm' : null],
      ['Effort', sortie.effort ? sortie.effort + '/10, ' + motEffort(sortie.effort) : null],
      ['Douleur', sortie.douleur ? resumeDouleur(sortie.douleur) || 'Oui' : 'Non']
    ];
    el('detail-chiffres').replaceChildren(...lignes.filter((ligne) => ligne[1]).map(([nom, valeur]) => {
      const bloc = creer('div');
      bloc.append(creer('dt', '', nom), creer('dd', '', valeur));
      return bloc;
    }));
    el('detail-texte').textContent = sortie.texte;
    montrerVue('detail');
    el('detail-titre').focus({ preventScroll: true });
  }

  // --- Curseurs : « non indiqué » tant qu'on n'y a pas touché ---

  function creerCurseur(idChamp, idValeur, decrire, auChangement) {
    const champ = el(idChamp);
    const affichage = el(idValeur);
    let valeur = null;

    function definir(nouvelle) {
      valeur = nouvelle;
      champ.value = nouvelle === null ? 5 : nouvelle;
      const description = nouvelle === null ? 'Non indiqué' : decrire(nouvelle);
      affichage.textContent = description;
      champ.setAttribute('aria-valuetext', description);
      champ.classList.toggle('non-indique', nouvelle === null);
      affichage.classList.toggle('non-indique-texte', nouvelle === null);
      if (auChangement) auChangement(nouvelle);
    }
    // « click » compte aussi : on peut vouloir garder la position du milieu.
    ['input', 'click'].forEach((type) => champ.addEventListener(type, () => definir(Number(champ.value))));
    return { definir, lire: () => valeur };
  }

  const curseurEffort = creerCurseur('champ-effort', 'effort-valeur',
    (v) => v + '/10, ' + motEffort(v),
    (v) => { el('effort-effacer').hidden = v === null; });
  const curseurIntensite = creerCurseur('champ-intensite', 'intensite-valeur', (v) => v + '/10');
  el('effort-effacer').addEventListener('click', () => curseurEffort.definir(null));

  // --- Formulaire ---

  Object.entries(ENDROITS).forEach(([valeur, nom]) => champs.endroit.add(new Option(nom, valeur)));
  Object.entries(COTES).forEach(([valeur, nom]) => champs.cote.add(new Option(nom, valeur)));

  const douleurChoisie = () => formulaire.elements.douleur.value === 'oui';

  function actualiserDouleur() {
    el('douleur-details').hidden = !douleurChoisie();
  }

  // Renvoie null si le champ est vide, NaN s'il est mal rempli.
  function lireEntier(champ) {
    const texte = champ.value.trim();
    if (!texte) return null;
    return /^\d+$/.test(texte) ? Number(texte) : NaN;
  }

  function lireDistance() {
    const texte = champs.distance.value.trim();
    if (!texte) return null;
    return /^\d{1,3}([.,]\d{0,3})?$/.test(texte) ? Number(texte.replace(',', '.')) : NaN;
  }

  function lireDuree() {
    const parties = [lireEntier(champs.heures), lireEntier(champs.minutes), lireEntier(champs.secondes)];
    if (parties.every((p) => p === null)) return null;
    const [h, m, s] = parties.map((p) => (p === null ? 0 : p));
    if (s > 59) return NaN;
    return h * 3600 + m * 60 + s;
  }

  function actualiserAllure() {
    el('allure-calculee').textContent = formaterAllure(lireDistance(), lireDuree()) || '–';
  }

  function etatFormulaire() {
    return JSON.stringify([
      Object.values(champs).map((champ) => champ.value),
      curseurEffort.lire(), douleurChoisie(), curseurIntensite.lire()
    ]);
  }

  function ouvrirFormulaire(sortie) {
    sortieModifiee = sortie;
    const s = sortie || {};
    const duree = s.dureeSec || 0;

    el('formulaire-titre').textContent = sortie ? 'Modifier la sortie' : 'Nouvelle sortie';
    el('formulaire-erreur').textContent = '';
    champs.date.value = s.date || dateDuJour();
    champs.distance.value = s.distanceKm ? String(s.distanceKm).replace('.', ',') : '';
    champs.heures.value = duree ? Math.floor(duree / 3600) : '';
    champs.minutes.value = duree ? Math.floor((duree % 3600) / 60) : '';
    champs.secondes.value = duree ? duree % 60 : '';
    champs.fc.value = s.fcMoyenne || '';
    champs.texte.value = s.texte || '';
    curseurEffort.definir(s.effort || null);

    const douleur = s.douleur || {};
    formulaire.elements.douleur.value = s.douleur ? 'oui' : 'non';
    champs.endroit.value = douleur.endroit || '';
    champs.cote.value = douleur.cote || '';
    curseurIntensite.definir(douleur.intensite || null);

    actualiserDouleur();
    actualiserAllure();
    etatInitial = etatFormulaire();
    montrerVue('formulaire');
    el('formulaire-titre').focus({ preventScroll: true });
  }

  function signalerErreur(message, champ) {
    el('formulaire-erreur').textContent = message;
    if (champ) {
      champ.focus();
      champ.scrollIntoView({ block: 'center' });
    }
  }

  function enregistrer() {
    el('formulaire-erreur').textContent = '';
    const date = champs.date.value;
    const distance = lireDistance();
    const duree = lireDuree();
    const fc = lireEntier(champs.fc);

    if (!date) return signalerErreur('Choisis une date.', champs.date);
    if (date > dateDuJour()) return signalerErreur('Cette date est dans le futur.', champs.date);
    if (distance !== null && !(distance > 0)) return signalerErreur('La distance n\'est pas valide. Exemple : 8,5.', champs.distance);
    if (duree !== null && !(duree > 0)) return signalerErreur('La durée n\'est pas valide. Les secondes vont de 0 à 59.', champs.minutes);
    if (fc !== null && !(fc >= 30 && fc <= 250)) return signalerErreur('La fréquence cardiaque doit être entre 30 et 250.', champs.fc);

    const sortie = {
      ...(sortieModifiee || {}),
      date,
      distanceKm: distance,
      dureeSec: duree,
      fcMoyenne: fc,
      texte: champs.texte.value.trim(),
      effort: curseurEffort.lire(),
      douleur: douleurChoisie()
        ? { endroit: champs.endroit.value || null, cote: champs.cote.value || null, intensite: curseurIntensite.lire() }
        : null
    };

    try {
      Stockage.enregistrerSortie(sortie);
    } catch (erreur) {
      // On reste sur le formulaire : rien de ce qui a été saisi n'est perdu.
      return signalerErreur(erreur.message + ' Ta saisie est toujours là.');
    }
    document.activeElement.blur();
    afficherListe(sortieModifiee ? 'Sortie modifiée.' : 'Sortie enregistrée.');
  }

  // --- Boutons ---

  el('bouton-jai-couru').addEventListener('click', () => ouvrirFormulaire(null));

  formulaire.addEventListener('submit', (event) => {
    event.preventDefault();
    enregistrer();
  });
  formulaire.addEventListener('input', actualiserAllure);
  formulaire.addEventListener('change', actualiserDouleur);

  el('bouton-annuler').addEventListener('click', () => {
    if (etatFormulaire() !== etatInitial && !confirm('Abandonner ce que tu as saisi ?')) return;
    if (sortieModifiee) afficherDetail(sortieModifiee);
    else afficherListe();
  });

  el('bouton-retour-liste').addEventListener('click', () => afficherListe());
  el('bouton-modifier').addEventListener('click', () => ouvrirFormulaire(sortieOuverte));
  el('bouton-supprimer').addEventListener('click', () => {
    if (!confirm('Supprimer cette sortie ? Elle sera effacée définitivement.')) return;
    try {
      Stockage.supprimerSortie(sortieOuverte.id);
    } catch (erreur) {
      el('detail-erreur').textContent = erreur.message;
      return;
    }
    afficherListe('Sortie supprimée.');
  });

  // Toucher l'onglet Courir depuis une sortie ramène à la liste.
  // Un formulaire commencé, lui, reste ouvert.
  document.querySelector('.onglets [data-page="courir"]').addEventListener('click', () => {
    if (vues.formulaire.hidden) afficherListe();
  });

  document.addEventListener('foulee:donnees-restaurees', () => {
    if (vues.formulaire.hidden) afficherListe();
  });

  // --- Clavier de l'iPhone : on cache les onglets pendant la saisie ---

  let minuterie;
  formulaire.addEventListener('focusin', (event) => {
    if (!event.target.matches('input[type="text"], textarea')) return;
    clearTimeout(minuterie);
    document.body.classList.add('saisie-en-cours');
  });
  formulaire.addEventListener('focusout', () => {
    clearTimeout(minuterie);
    // Petit délai pour que la barre ne revienne pas sous le doigt.
    minuterie = setTimeout(() => document.body.classList.remove('saisie-en-cours'), 300);
  });

  afficherListe();
})();
