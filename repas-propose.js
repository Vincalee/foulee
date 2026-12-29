// Le contenu d'un repas préparé par l'assistant, dans le panneau. On y arrive depuis Aujourd'hui ou Manger.
// La vérification du fichier reçu : voir boite.js. Les réponses et les échanges : voir assistant.js.
const RepasPropose = (() => {
  const { creer } = Outils;
  const { MOMENTS, ecrireKcal } = Aliments;
  const enTexte = (n) => String(n).replace('.', ',');
  const arrondir = (v) => (v === null ? null : Math.round(v * 100) / 100);

  // « ton dîner », « ma collation »
  const nommer = (moment, mon) => (moment === 'collation' ? (mon ? 'ma ' : 'ta ') : (mon ? 'mon ' : 'ton ')) + MOMENTS[moment].toLowerCase();

  const prevenir = () => document.dispatchEvent(new Event('foulee:assistant'));

  // --- La table des aliments ---

  let table = null;      // Map : 'ciqual:12325' → aliment
  let chargement = null;
  let echec = false;

  function chargerTable() {
    if (table || chargement) return;
    echec = false;
    chargement = Promise.all([Aliments.charger(), Portions.charger().catch(() => null)])
      .then(([contenu]) => { table = new Map(contenu.aliments.map((a) => [a.cle, a])); }, () => { echec = true; })
      .then(() => { chargement = null; prevenir(); });
  }

  const aBesoinDeLaTable = (p) => p.repas.aliments.some((a) => a.code);

  // --- Ce que Vincent change sur la carte, avant d'accepter ---

  // { contenu, textes: [poids ou calories écrits], retires: Set, ouvert, choixDouble, version }
  const saisies = new Map();

  function lireSaisie(p) {
    const contenu = JSON.stringify(p.repas);
    let saisie = saisies.get(p.id);
    if (!saisie || saisie.contenu !== contenu) {
      saisie = { contenu, textes: p.repas.aliments.map((a) => enTexte(a.calories || a.grammes)), retires: new Set(), ouvert: null, choixDouble: false, version: 0 };
      saisies.set(p.id, saisie);
    }
    return saisie;
  }

  // --- Préparer les lignes du repas ---

  const nomSimple = (nom) => nom.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  const memeAliment = (a, b) => nomSimple(a.nom) === nomSimple(b.nom) && JSON.stringify(a.pour100.map(arrondir)) === JSON.stringify(b.pour100.map(arrondir));

  // L'unité de Foulée si elle existe, pour que le compte se corrige comme les autres. Sinon, celle du message.
  function trouverUnite(aliment, cle, unitesPerso) {
    if (!aliment.unite) return null;
    const nom = nomSimple(aliment.unite);
    const connue = Portions.trouver(cle, unitesPerso).find((u) => nomSimple(u.nom) === nom || nomSimple(u.pluriel) === nom);
    return connue
      ? { id: connue.id, nom: connue.nom, pluriel: connue.pluriel, nombre: aliment.nombre }
      : { id: 'assistant-' + nom, nom: aliment.unite, pluriel: Portions.mettreAuPluriel(aliment.unite), nombre: aliment.nombre };
  }

  function lireQuantite(aliment, texte) {
    const nombre = Aliments.lireNombre(texte);
    if (aliment.calories) return Number.isInteger(nombre) && nombre > 0 && nombre <= Aliments.KCAL_MAXIMUM ? nombre : null;
    return Aliments.grammesValides(nombre) ? nombre : null;
  }

  function estDejaNotee(ligne, notees) {
    return notees.some((l) => {
      if (l.source !== ligne.source) return false;
      if (l.source === 'calories') return l.kcal === ligne.kcal && nomSimple(l.nom) === nomSimple(ligne.nom);
      return l.grammes === ligne.grammes && (l.source === 'ciqual' ? l.ref === ligne.ref : memeAliment(l, ligne));
    });
  }

  // Une entrée par aliment du message : { aliment, nom, inconnu, retire, quantite, changee, ligne, double }.
  // « ligne » est prête pour le repas, ou null si l'aliment est inconnu, retiré ou mal rempli.
  function preparer(p, donnees) {
    const saisie = lireSaisie(p);
    const { date, moment } = p.repas;
    const notees = Repas.dansPartie(donnees.repas, date, moment).flatMap((r) => r.aliments || []);
    return p.repas.aliments.map((aliment, i) => {
      const connu = aliment.code ? table && table.get('ciqual:' + aliment.code) : null;
      const inconnu = Boolean(aliment.code) && !connu;
      const nom = connu ? connu.nom : inconnu ? 'Aliment inconnu, code ' + aliment.code : aliment.nom;
      const retire = saisie.retires.has(i);
      const quantite = lireQuantite(aliment, saisie.textes[i]);
      const changee = quantite !== (aliment.calories || aliment.grammes);
      let ligne = null;
      if (!inconnu && quantite) {
        const id = Repas.nouvelId();
        if (aliment.calories) ligne = { id, source: 'calories', nom, kcal: quantite };
        else {
          const perso = connu ? null : donnees.alimentsPerso.find((a) => memeAliment(a, aliment));
          const source = connu ? 'ciqual' : 'perso';
          const ref = connu ? connu.ref : perso ? perso.id : 'nouveau';
          // Un poids changé ici ne correspond plus au compte du message : il reste en grammes.
          const unite = changee ? null : trouverUnite(aliment, source + ':' + ref, donnees.unitesPerso);
          ligne = { id, source, ref, nom: perso ? perso.nom : nom, grammes: quantite, ...(unite ? { unite } : {}), pour100: connu ? connu.pour100 : aliment.pour100 };
        }
      }
      return { aliment, nom, inconnu, retire, quantite, changee, ligne: retire ? null : ligne, double: Boolean(ligne) && !retire && estDejaNotee(ligne, notees) };
    });
  }

  // Ce qui a changé par rapport au message, pour l'assistant.
  function decrireModifications(entrees, sansDoubles) {
    return entrees.map((e) => {
      if (e.inconnu) return e.nom + ' : pas ajouté';
      if (e.retire) return e.nom + ' : retiré';
      if (sansDoubles && e.double) return e.nom + ' : déjà noté, pas ajouté une deuxième fois';
      if (!e.changee) return null;
      return e.nom + ' : ' + (e.aliment.calories ? ecrireKcal(e.aliment.calories) + ' → ' + ecrireKcal(e.quantite)
        : Aliments.ecrirePoids(e.aliment.grammes) + ' → ' + Aliments.ecrirePoids(e.quantite));
    }).filter(Boolean);
  }

  // Donne une référence aux aliments d'emballage nouveaux. Renvoie ceux à ajouter à « Mes aliments ».
  function rangerPerso(entrees) {
    const nouveaux = [];
    entrees.filter((e) => e.ligne && e.ligne.ref === 'nouveau').forEach((e) => {
      let connu = nouveaux.find((a) => memeAliment(a, e.aliment));
      if (!connu) {
        connu = { id: Stockage.nouvelIdentifiant(), nom: e.aliment.nom, pour100: e.aliment.pour100, garder: false };
        nouveaux.push(connu);
      }
      if (e.aliment.garder) connu.garder = true;
      e.ligne.ref = connu.id;
    });
    return nouveaux.filter((a) => a.garder).map(({ garder, ...a }) => a);
  }

  // --- Accepter ---

  // Tout est relu au moment du geste : le jour, le repas et les réponses ont pu changer depuis l'affichage.
  function accepter(p, { repondre, oublier }, mode) {
    const donnees = Stockage.lire();
    if (Boite.trouverRaison(p.repas, Outils.dateDuJour())) return;
    const saisie = lireSaisie(p);
    let entrees = preparer(p, donnees);
    const fausse = entrees.findIndex((e) => !e.inconnu && !e.retire && !e.quantite);
    if (fausse >= 0) {
      ouvrir(saisie, fausse);
      prevenir();
      throw new Error(entrees[fausse].aliment.calories ? 'Les calories doivent être un nombre entre 1 et 10 000.' : 'Le poids doit être entre 0 et 5 000 g. Exemple : 150.');
    }
    if (!entrees.some((e) => e.ligne)) throw new Error('Il ne reste aucun aliment. Remets-en un, ou touche Refuser.');
    if (!mode && entrees.some((e) => e.double)) {
      saisie.choixDouble = true;
      saisie.version++;
      return;
    }
    const sansDoubles = mode === 'sans-doubles';
    const modifications = decrireModifications(entrees, sansDoubles);
    if (sansDoubles) entrees = entrees.filter((e) => !e.double);
    const lignes = entrees.map((e) => e.ligne).filter(Boolean);
    if (!lignes.length) return;
    const nouveaux = rangerPerso(entrees);

    const { date, moment } = p.repas;
    let annuler = null;
    const fait = repondre(p, modifications.length ? 'modifiee' : 'ajoutee', { modifications }, () => {
      annuler = Stockage.changerRepas((liste) => Repas.ajouterLignes(liste, date, moment, lignes), nouveaux);
    });
    if (!fait) return;
    ouvrir(saisie, null); // si Vincent annule, la carte revient comme au départ, avec ses changements
    Outils.demanderConservation();
    const jour = date === Outils.dateDuJour() ? '' : ' du ' + Outils.formaterJour(date);
    const signaler = () => document.dispatchEvent(new Event('foulee:repas'));
    AlimentEcran.proposerAnnulation('Ajouté à ' + nommer(moment) + jour + '.', () => {
      annuler();
      oublier(p.id);
      signaler();
      prevenir();
    }, true);
    signaler();
  }

  // --- La carte ---

  function ouvrir(saisie, i) {
    saisie.ouvert = i;
    saisie.choixDouble = false;
    saisie.version++;
  }

  function creerBouton(classe, nom, action) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    bouton.addEventListener('click', action);
    return bouton;
  }

  function creerCarte(p, actions, place) {
    const carte = creer('section', 'carte-assistant repas-propose');
    carte.dataset.id = p.id;
    const saisie = lireSaisie(p);
    const { date, moment } = p.repas;
    const erreur = creer('p', 'message erreur');
    erreur.setAttribute('role', 'alert');
    const agir = (action) => () => {
      erreur.textContent = '';
      try {
        action();
        prevenir();
      } catch (e) {
        // La carte a pu être redessinée entre-temps : le message va sur celle qui est affichée.
        const visible = [...document.querySelectorAll('#' + place + ' .repas-propose')].find((c) => c.dataset.id === p.id);
        (visible ? visible.querySelector('.message.erreur') : erreur).textContent = e.message;
      }
    };
    const finir = (nom, reponse, raison) => creerBouton('bouton-secondaire', nom, agir(() => actions.repondre(p, reponse, raison ? { raison } : {})));
    const boutons = creer('div', 'boutons');

    // Le total reste en haut et les boutons en bas : la liste défile entre les deux.
    const tete = creer('div', 'carte-tete');
    tete.append(creer('p', 'repas-quand', MOMENTS[moment] + ' · ' + Outils.formaterDate(date, true)));
    const pied = creer('div', 'carte-pied');
    pied.append(erreur, boutons);
    carte.append(tete, creer('p', 'aide', 'Ton assistant'));
    if (p.message) carte.append(creer('p', 'message-assistant', p.message));

    const attendre = aBesoinDeLaTable(p) && !table;
    const inconnus = !attendre && p.repas.aliments.every((a) => a.code && !table.has('ciqual:' + a.code));
    const raison = Boite.trouverRaison(p.repas, Outils.dateDuJour()) || (inconnus ? 'ses aliments ne sont pas dans ta table.' : '');
    if (raison) {
      boutons.append(finir('D\'accord', 'plus-valable', raison));
      carte.append(creer('p', 'attention', 'Plus valable : ' + raison), pied);
      return { carte, actualiser: () => {} };
    }
    if (attendre) {
      carte.append(creer('p', echec ? 'attention' : 'aide', echec
        ? 'La table des aliments n\'a pas pu être lue. Ouvre Foulée une fois avec internet.' : 'Chargement de la table des aliments…'));
      boutons.append(finir('Refuser', 'refusee'));
      if (echec) boutons.append(creerBouton('bouton-secondaire', 'Réessayer', () => { chargerTable(); prevenir(); }));
      carte.append(pied);
      return { carte, actualiser: () => {} };
    }

    const liste = creer('ul', 'lignes');
    const infos = [];
    const calories = [];
    p.repas.aliments.forEach((aliment, i) => {
      const element = creer('li');
      const retire = saisie.retires.has(i);
      const bouton = creerBouton(retire ? 'retire' : '', '', () => {
        if (retire) saisie.retires.delete(i);
        ouvrir(saisie, retire || saisie.ouvert === i ? null : i);
        prevenir();
        const memes = document.querySelectorAll('#' + place + ' .repas-propose');
        const carteActuelle = [...memes].find((c) => c.dataset.id === p.id);
        if (carteActuelle) carteActuelle.querySelectorAll('.lignes > li > button')[i].focus({ preventScroll: true });
      });
      const textes = creer('span');
      const nom = creer('span', 'aliment-nom');
      infos[i] = creer('span', 'aliment-infos');
      calories[i] = creer('span', 'ligne-kcal');
      textes.append(nom, infos[i]);
      bouton.append(textes, calories[i]);
      element.append(bouton);
      const inconnu = Boolean(aliment.code) && !table.has('ciqual:' + aliment.code);
      nom.textContent = inconnu ? 'Aliment inconnu, code ' + aliment.code : aliment.code ? Noms.ecrire(table.get('ciqual:' + aliment.code)) : aliment.nom;
      bouton.disabled = inconnu;
      if (!inconnu && !retire) bouton.setAttribute('aria-expanded', String(saisie.ouvert === i));
      if (saisie.ouvert === i && !retire && !inconnu) element.append(creerReglage(i, aliment));
      liste.append(element);
    });

    // Le poids d'un aliment, et « Retirer ».
    function creerReglage(i, aliment) {
      const zone = creer('form', 'reglage');
      zone.noValidate = true;
      const champ = creer('input');
      champ.type = 'text';
      champ.inputMode = aliment.calories ? 'numeric' : 'decimal';
      champ.maxLength = 7;
      champ.autocomplete = 'off';
      champ.id = place + '-quantite';
      champ.value = saisie.textes[i];
      champ.addEventListener('input', () => {
        saisie.textes[i] = champ.value;
        erreur.textContent = '';
        actualiser(Stockage.lire());
      });
      const etiquette = creer('label', '', aliment.calories ? 'Calories (kcal)' : 'Poids, en grammes');
      etiquette.htmlFor = champ.id;
      const fermer = creer('button', 'bouton-rapide', 'OK');
      zone.addEventListener('submit', (event) => {
        event.preventDefault();
        champ.blur();
        ouvrir(saisie, null);
        prevenir();
      });
      const retirer = creerBouton('bouton-rapide danger', 'Retirer', () => {
        saisie.retires.add(i);
        saisie.textes[i] = enTexte(aliment.calories || aliment.grammes);
        ouvrir(saisie, null);
        prevenir();
      });
      zone.append(etiquette, champ, fermer, retirer);
      return zone;
    }

    const total = creer('p', 'grand-chiffre');
    tete.append(total);
    const macros = creer('p', 'aide');
    const nonCompte = creer('p', 'attention');
    const doubles = creer('p', 'attention carte-doubles');
    pied.prepend(doubles);

    // Met à jour les textes sans toucher au reste : le clavier et le champ ouvert ne bougent pas.
    function actualiser(donnees) {
      const entrees = preparer(p, donnees);
      entrees.forEach((e, i) => {
        const { ligne, aliment } = e;
        infos[i].classList.toggle('attention', e.double || e.inconnu);
        infos[i].textContent = e.inconnu ? 'Ne sera pas ajouté'
          : e.retire ? 'Retiré. Touche pour le remettre.'
            : !ligne ? 'Quantité à corriger'
              : [aliment.calories ? 'Calories seulement' : Portions.ecrireLigne(ligne), e.double ? 'Déjà noté dans ' + nommer(moment) : ''].filter(Boolean).join(' · ');
        calories[i].textContent = ligne ? ecrireKcal(Aliments.calculer(ligne)[0]) : '–';
      });
      const somme = Aliments.totaliser([{ date, moment, texte: '', aliments: entrees.map((e) => e.ligne).filter(Boolean) }]);
      total.textContent = 'Total : ' + (somme.vide ? 'aucun aliment' : Aliments.ecrireTotal(somme.kcal, 'kcal'));
      macros.textContent = somme.vide ? '' : ['proteines', 'glucides', 'lipides'].map((n) => Aliments.NOMS[n] + ' ' + Aliments.ecrireTotal(somme[n], n).replace('inconnu', n === 'proteines' ? 'inconnues' : 'inconnus')).join(' · ');
      const nombre = entrees.filter((e) => e.inconnu).length;
      nonCompte.textContent = !nombre ? '' : nombre === 1 ? 'Un aliment n\'est pas dans ta table. Il n\'est pas compté.' : nombre + ' aliments ne sont pas dans ta table. Ils ne sont pas comptés.';
      const noms = entrees.filter((e) => e.double).map((e) => Noms.ecrire(e.ligne));
      doubles.textContent = saisie.choixDouble && noms.length ? 'Déjà noté dans ' + nommer(moment) + ' : ' + noms.join(' ; ') + '.' : '';
      [nonCompte, doubles, macros].forEach((zone) => { zone.hidden = !zone.textContent; });
      return entrees;
    }

    const entrees = actualiser(Stockage.lire());
    const ajouter = (nom, mode) => creerBouton('bouton-principal', nom, agir(() => accepter(p, actions, mode)));
    if (saisie.choixDouble && entrees.some((e) => e.double)) {
      boutons.className = 'pile';
      if (entrees.some((e) => e.ligne && !e.double)) boutons.append(ajouter('Ajouter seulement le reste', 'sans-doubles'));
      boutons.append(ajouter('Tout ajouter quand même', 'tout'), finir('Refuser', 'refusee'));
    } else boutons.append(finir('Refuser', 'refusee'), ajouter('Ajouter à ' + nommer(moment, true)));

    carte.append(macros, nonCompte, creer('p', 'aide', 'Touche un aliment pour changer son poids ou le retirer.'), liste, pied);
    return { carte, actualiser };
  }

  // --- Affichage ---

  const affichees = new Map(); // place → [{ cle, carte, actualiser }]

  // Une carte qui n'a pas changé n'est pas refaite : une saisie en cours n'est jamais interrompue.
  // Une carte en erreur n'empêche pas les autres.
  function afficher(place, propositions, donnees, actions) {
    if (propositions.some(aBesoinDeLaTable) && !echec) chargerTable();
    const etatTable = table ? 'prete' : echec ? 'echec' : 'attente';
    const avant = affichees.get(place) || [];
    const apres = propositions.map((p) => {
      try {
        const cle = JSON.stringify([p, lireSaisie(p).version, aBesoinDeLaTable(p) ? etatTable : '', Outils.dateDuJour()]);
        const ancienne = avant.find((c) => c.cle === cle);
        if (ancienne) ancienne.actualiser(donnees);
        return ancienne || { cle, ...creerCarte(p, actions, place) };
      } catch (erreur) {
        return { cle: '', carte: creer('p', 'aide attention', 'Un repas de ton assistant n\'a pas pu être affiché.'), actualiser: () => {} };
      }
    });
    affichees.set(place, apres);
    const zone = document.getElementById(place);
    if (zone.children.length === apres.length && apres.every((c, i) => zone.children[i] === c.carte)) return;
    zone.replaceChildren(...apres.map((c) => c.carte));
  }

  // Au retour dans l'appli, une table illisible mérite un nouvel essai.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') echec = false;
  });
  Outils.cacherOngletsPendantSaisie(document.getElementById('repas-message'));

  return { afficher };
})();
