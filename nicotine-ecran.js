// La page Nicotine, sa ligne dans Aujourd'hui, et ses panneaux. Les calculs sont dans nicotine.js.
// Rien ne juge, rien ne bloque « + » : ni rouge, ni limite, ni objectif.
const NicotineEcran = (() => {
  const el = (id) => document.getElementById(id);
  const { creer, dateDuJour, heureActuelle } = Outils;
  const { ecrireHeure, ecrireProduit, ecrireMg, ecrirePastilles, enTexte } = Nicotine;
  const DOUBLE_APPUI_MS = 1000;
  const FIN_DE_NUIT = '04:00'; // avant, « Plutôt hier » est proposé
  const { forme, barre, choisirPas, ecouter } = Graphiques;

  const maintenant = () => ({ date: dateDuJour(), heure: heureActuelle() });
  const lire = () => Stockage.lire().nicotine;
  const prevenir = () => document.dispatchEvent(new Event('foulee:nicotine'));

  function creerBouton(classe, nom, action, id) {
    const bouton = creer('button', classe, nom);
    bouton.type = 'button';
    if (id) bouton.id = id;
    bouton.addEventListener('click', action);
    return bouton;
  }

  function changer(action) {
    Stockage.changerNicotine(action);
    Outils.demanderConservation();
    prevenir();
  }

  // --- « + » ---

  let dernierAppui = -Infinity;

  // La date et l'heure sont lues ici, au moment de l'appui : l'écran a pu rester ouvert depuis hier.
  function noter() {
    if (performance.now() - dernierAppui < DOUBLE_APPUI_MS) return;
    dernierAppui = performance.now();
    try {
      const n = lire();
      const produit = n && Nicotine.dernierProduit(n);
      if (produit) enregistrer(produit, dateDuJour(), heureActuelle());
    } catch (erreur) {
      AlimentEcran.proposerAnnulation(erreur.message, null, true);
    }
  }

  const memeJour = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // « heure » vaut null pour une pastille notée la veille : on ne sait pas la ranger dans les heures de ce jour-là.
  function enregistrer(produit, date, heure) {
    const avant = Nicotine.trouverJour(lire(), date);
    let apres = null;
    changer((n) => {
      const nouveau = Nicotine.ajouter(n, date, produit, heure);
      apres = Nicotine.trouverJour(nouveau, date);
      return nouveau;
    });
    // Si rien d'autre n'a changé, le jour redevient exactement comme avant.
    const defaire = () => changer((n) => (memeJour(Nicotine.trouverJour(n, date), apres)
      ? Nicotine.remplacerJour(n, date, avant)
      : Nicotine.retirer(n, date, { produit: produit.id, mg: produit.mg }, heure)));
    const autres = [];
    if (Nicotine.produitsActuels(lire()).length > 1) autres.push(['Changer', () => ouvrirChoix(produit, date, heure, defaire)]);
    if (heure && heure < FIN_DE_NUIT) autres.push(['Plutôt hier', () => { defaire(); enregistrer(produit, Outils.decalerDate(date, -1), null); }]);
    AlimentEcran.proposerAnnulation('Notée' + (heure ? '' : ' hier') + ' : ' + ecrireProduit(produit), () => { defaire(); dernierAppui = -Infinity; }, true, autres);
  }

  function ouvrirChoix(produit, date, heure, defaire) {
    const boutons = creer('div', 'pile');
    boutons.append(...Nicotine.produitsActuels(lire()).map((p) => {
      const bouton = creerBouton('bouton-secondaire', ecrireProduit(p), () => {
        Panneau.fermer();
        try {
          if (p.id !== produit.id) defaire();
          else return;
          enregistrer(p, date, heure);
        } catch (erreur) {
          AlimentEcran.proposerAnnulation(erreur.message, null, true);
        }
      });
      bouton.setAttribute('aria-pressed', String(p.id === produit.id));
      return bouton;
    }));
    Panneau.ouvrir('nicotine-choix', 'Quelle pastille ?', [boutons]);
  }

  // --- La ligne d'Aujourd'hui ---

  const decrireDerniere = (jour) => {
    const heures = Nicotine.listerHeures(jour);
    return !jour ? 'rien de noté aujourd\'hui' : !Nicotine.compter(jour) ? 'aucune aujourd\'hui' : heures.length ? 'dernière à ' + ecrireHeure(heures[heures.length - 1]) : 'aujourd\'hui';
  };

  function afficherLigne({ nicotine }, date) {
    const ligne = el('ligne-nicotine');
    ligne.hidden = !Nicotine.produitsActuels(nicotine).length;
    if (ligne.hidden) return;
    const jour = Nicotine.trouverJour(nicotine, date);
    el('ligne-nicotine-nombre').textContent = 'Pastilles : ' + (jour ? Nicotine.compter(jour) : '—');
    el('ligne-nicotine-heure').textContent = decrireDerniere(jour);
  }

  // --- La page ---

  let semaineChoisie = null;
  let tableauOuvert = false;

  function creerCarte(titre, id, contenu) {
    const carte = creer('section', 'carte');
    const h2 = creer('h2', '', titre);
    h2.id = id;
    carte.setAttribute('aria-labelledby', id);
    carte.append(h2, ...contenu.filter(Boolean));
    return carte;
  }

  function partager(partage) {
    changer((n) => ({ ...n, partage }));
    document.dispatchEvent(new Event('foulee:partage'));
  }

  function creerAccord() {
    const repondre = (partage) => () => executer(() => {
      partager(partage);
      el('nicotine-titre').focus({ preventScroll: true });
    });
    const boutons = creer('div', 'boutons');
    boutons.append(creerBouton('bouton-secondaire', 'Non', repondre(false), 'nicotine-non'), creerBouton('bouton-secondaire', 'Oui', repondre(true), 'nicotine-oui'));
    return creerCarte('Partager avec mon assistant ?', 'nicotine-accord', [
      creer('p', '', 'Il verrait ta date d\'arrêt, tes réglages, tes produits, et tes 90 derniers jours. Sans ton accord, rien de cette page ne part.'),
      creer('p', 'aide', 'Tu peux changer d\'avis ici, quand tu veux.'), boutons
    ]);
  }

  function creerPastilles(n) {
    const date = dateDuJour();
    const jour = Nicotine.trouverJour(n, date);
    if (!Nicotine.produitsActuels(n).length) {
      return creerCarte('Pastilles aujourd\'hui', 'nicotine-pastilles', [
        creer('p', '', 'Ajoute d\'abord ta pastille : son nom, et sa dose lue sur la boîte.'),
        creerBouton('bouton-secondaire bouton-carte', 'Ajouter un produit', () => ouvrirProduits(), 'nicotine-premier-produit')
      ]);
    }
    const nombre = Nicotine.compter(jour);
    const heures = Nicotine.listerHeures(jour).map(ecrireHeure);
    const bouton = creerBouton('nicotine-jour', undefined, () => ouvrirJour(dateDuJour()), 'nicotine-ouvrir-jour');
    bouton.append(creer('span', 'nicotine-nombre', jour ? String(nombre) : '—'),
      creer('span', 'nicotine-total', !jour ? 'rien de noté' : !nombre ? 'aucune pastille' : ecrireMg(Nicotine.peser(jour)) + ' au total'),
      ...(heures.length ? [creer('span', 'nicotine-heures', heures.join(' · '))] : []));
    bouton.setAttribute('aria-label', (!jour ? 'Rien de noté' : !nombre ? 'Aucune pastille' : ecrirePastilles(nombre) + ', ' + ecrireMg(Nicotine.peser(jour)) + ' au total' + (heures.length ? ', à ' + heures.join(', ') : '')) + '. Voir le jour');
    const plus = creerBouton('rond-plus rond-plus-grand', undefined, noter, 'nicotine-plus');
    plus.setAttribute('aria-label', 'Noter une pastille');
    plus.append(Icones.creer('plus'));
    const zone = creer('div', 'nicotine-aujourdhui');
    zone.append(bouton, plus);
    return creerCarte('Pastilles aujourd\'hui', 'nicotine-pastilles', [zone]);
  }

  const PAS = [1, 2, 5, 10, 20, 50, 100, 200];
  const nommerSemaine = (debut) => 'Semaine du ' + Outils.formaterJour(debut);
  const compterNotes = (nombre) => (nombre === 0 ? 'aucun jour noté' : nombre === 1 ? '1 jour noté' : nombre + ' jours notés');

  // Une barre pleine par semaine finie, un contour pour les autres, et le départ en pointillé gris.
  function dessinerSemaines({ semaines, depart, enMg }, largeur, resume) {
    const { HAUTEUR, MARGES } = Graphiques;
    const mesurer = (m) => (enMg ? m.mg : m.pastilles);
    const svg = forme('svg', { class: 'graphique', viewBox: '0 0 ' + largeur + ' ' + HAUTEUR, width: largeur, height: HAUTEUR, role: 'img', 'aria-label': resume });
    const droite = largeur - 6;
    const bas = HAUTEUR - MARGES.bas;
    const plusHaut = Math.max(2, mesurer(depart), ...semaines.map((s) => mesurer(s) || 0));
    const pas = choisirPas(PAS, plusHaut, 4);
    const max = Math.ceil(plusHaut / pas) * pas;
    const enY = (v) => bas - (v / max) * (bas - MARGES.haut);
    for (let v = 0; v <= max; v += pas) {
      svg.append(forme('line', { class: 'repere', x1: MARGES.gauche, x2: droite, y1: enY(v), y2: enY(v) }),
        forme('text', { class: 'graduation', x: MARGES.gauche - 6, y: enY(v) + 4, 'text-anchor': 'end' }, String(v)));
    }
    const place = (droite - MARGES.gauche) / semaines.length;
    const epaisseur = Math.min(26, place * 0.6);
    const places = semaines.map((semaine, i) => ({ semaine, x: MARGES.gauche + place * (i + 0.5) }));
    places.forEach(({ semaine: s, x }, i) => {
      if (s.debut === semaineChoisie) svg.append(forme('rect', { class: 'bande-choisie', x: x - place / 2, y: MARGES.haut, width: place, height: bas - MARGES.haut }));
      const valeur = mesurer(s);
      if (valeur > 0) svg.append(forme('path', { class: s.pleine ? 'couru' : 'barre-pointillee barre-sport', d: barre(x - epaisseur / 2, enY(valeur), epaisseur, bas) }));
      else if (valeur === 0 && s.pleine) svg.append(forme('text', { class: 'graduation graduation-forte', x, y: bas - 6, 'text-anchor': 'middle' }, '0'));
      if (i % 2 === 1) {
        const jour = new Date(s.debut + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
        const dernier = i === semaines.length - 1;
        svg.append(forme('text', { class: s.actuelle ? 'graduation graduation-forte' : 'graduation', x: dernier ? droite : x, y: HAUTEUR - 6, 'text-anchor': dernier ? 'end' : 'middle' }, jour));
      }
    });
    svg.append(forme('line', { class: 'cible', x1: MARGES.gauche, x2: droite, y1: enY(mesurer(depart)), y2: enY(mesurer(depart)) }));
    ecouter(svg, largeur, places, (p, x) => Math.abs(p.x - x), ({ semaine }) => { semaineChoisie = semaineChoisie === semaine.debut ? null : semaine.debut; afficher(); });
    return svg;
  }

  function creerMoyenne(n) {
    const suivi = Nicotine.suivre(n, dateDuJour());
    const { depart, derniere, enMg, semaines } = suivi;
    if (!depart) return creerCarte('Moyenne par jour', 'nicotine-moyenne', [creer('p', '', 'Note une semaine normale, sans rien changer.')]);
    const ecrire = (m) => (enMg ? ecrireMg(Math.round(m.mg * 10) / 10) + ' · ' + ecrirePastilles(m.pastilles) : enTexte(m.pastilles));
    const contenu = derniere
      ? [creer('p', 'grand-chiffre', ecrire(derniere)), creer('p', 'aide', nommerSemaine(derniere.debut).toLowerCase())]
      : [creer('p', '', 'Pas encore de moyenne : il faut une semaine finie, avec au moins 4 jours notés.')];
    contenu.push(creer('p', 'nicotine-depart', 'au départ : ' + ecrire(depart)));
    const decrireSemaine = (s) => (s.pleine ? ecrire(s) + ' par jour, ' : s.actuelle ? 'en cours, ' : 'pas de moyenne, ') + compterNotes(s.notes);
    const resume = 'Moyenne par jour, en ' + (enMg ? 'milligrammes' : 'pastilles') + ', sur 8 semaines. Au départ : ' + ecrire(depart) + '.' + (derniere ? ' ' + nommerSemaine(derniere.debut) + ' : ' + ecrire(derniere) + '.' : '');
    contenu.push(dessinerSemaines(suivi, Math.max(240, Math.min(560, el('page-nicotine').clientWidth) - 32), resume));
    const legende = creer('p', 'legende nicotine-legende');
    legende.append(creer('span', 'cle-depart'), 'au départ');
    if (enMg) legende.append(creer('span', '', '· barres en mg'));
    contenu.push(legende);
    const choisie = semaines.find((s) => s.debut === semaineChoisie);
    if (choisie) {
      const detail = creer('div', 'detail-graphique');
      detail.setAttribute('role', 'status');
      detail.append(creer('p', 'fort', nommerSemaine(choisie.debut)), creer('p', '', decrireSemaine(choisie)));
      contenu.push(detail);
    }
    const details = creer('details', 'tableau-graphique');
    details.open = tableauOuvert;
    details.addEventListener('toggle', () => { tableauOuvert = details.open; });
    const sommaire = creer('summary', '', 'Voir les chiffres');
    sommaire.id = 'nicotine-chiffres';
    const tableau = creer('table');
    tableau.append(...[...semaines].reverse().map((s) => {
      const ligne = creer('tr');
      ligne.append(creer('td', '', Outils.formaterJour(s.debut)), creer('td', '', decrireSemaine(s)));
      return ligne;
    }));
    details.append(sommaire, tableau);
    contenu.push(details);
    return creerCarte('Moyenne par jour', 'nicotine-moyenne', contenu);
  }

  const enJours = (v) => v.toLocaleString('fr-FR') + (v > 1 ? ' jours' : ' jour');

  function creerSansCigarette(n) {
    if (!n.arret) {
      return creerCarte('Sans cigarette', 'nicotine-sans', [creer('p', '', 'Note quand tu as arrêté de fumer, pour voir le temps passé.'),
        creerBouton('bouton-secondaire bouton-carte', 'Noter ma date d\'arrêt', () => ouvrirArret(), 'nicotine-noter-arret')]);
    }
    const bilan = Nicotine.calculerBilan(n, maintenant());
    const total = Math.floor(bilan.jours);
    const sans = Math.max(0, total - bilan.joursFumes);
    const bouton = creerBouton('nicotine-bilan', undefined, () => ouvrirCalcul(), 'nicotine-ouvrir-calcul');
    bouton.append(creer('span', 'nicotine-duree', bilan.joursFumes ? enJours(sans) + ' sans cigarette sur ' + total.toLocaleString('fr-FR') : Nicotine.ecrireDuree(Nicotine.mesurerDuree(n.arret, maintenant()))));
    if (bilan.argent !== null) bouton.append(creer('span', '', Nicotine.enDizaines(bilan.argent) + ' € non dépensés'));
    if (bilan.evitees !== null) bouton.append(creer('span', '', Nicotine.enDizaines(bilan.evitees) + ' cigarettes évitées'));
    return creerCarte('Sans cigarette', 'nicotine-sans', [bouton,
      bilan.argent === null ? creerBouton('bouton-texte', 'Compléter le calcul', () => ouvrirArret(), 'nicotine-completer') : null]);
  }

  function creerReglages(n) {
    const pile = creer('div', 'pile');
    pile.append(creerBouton('bouton-secondaire', 'Mes produits', () => ouvrirProduits(), 'nicotine-produits'),
      creerBouton('bouton-secondaire', 'Mon arrêt du tabac', () => ouvrirArret(), 'nicotine-arret'));
    const partage = creer('label', 'case nicotine-partage');
    const case1 = creer('input');
    case1.type = 'checkbox';
    case1.id = 'nicotine-partage';
    case1.checked = n.partage === true;
    case1.addEventListener('change', () => executer(() => partager(case1.checked)));
    partage.append(case1, 'Partager avec mon assistant');
    return creerCarte('Réglages', 'nicotine-reglages', [pile, n.partage === null ? null : partage,
      n.partage === null ? null : creer('p', 'aide', n.partage ? 'Cette page part avec les prochains envois.' : 'Rien de cette page ne part. Si tu l\'avais partagée avant, GitHub garde les anciens envois dans ton dépôt privé.')]);
  }

  // Un échec d'enregistrement se lit en haut de la page.
  function executer(action) {
    try {
      action();
    } catch (erreur) {
      el('nicotine-erreur').textContent = erreur.message;
      window.scrollTo(0, 0);
    }
  }

  function afficher() {
    if (el('page-nicotine').hidden) return;
    const focus = document.activeElement && document.activeElement.id;
    el('nicotine-erreur').textContent = '';
    let n;
    try {
      n = lire() || Nicotine.creerVide();
    } catch (erreur) {
      el('nicotine-contenu').replaceChildren();
      el('nicotine-erreur').textContent = erreur.message;
      return;
    }
    el('nicotine-contenu').replaceChildren(...[
      n.partage === null ? creerAccord() : null, creerPastilles(n), creerMoyenne(n), creerSansCigarette(n),
      creerBouton('bouton-secondaire bouton-carte', 'Besoin d\'aide ou envie de fumer', () => ouvrirAide(), 'nicotine-aide'),
      creerReglages(n)
    ].filter(Boolean));
    if (focus && el(focus) && el('nicotine-contenu').contains(el(focus))) el(focus).focus({ preventScroll: true });
  }

  // --- Les panneaux ---

  // Redessine le panneau ouvert, et rend le focus au même bouton.
  function actualiser(nom, titre, elements) {
    const focus = document.activeElement && document.activeElement.id;
    Panneau.actualiser(nom, titre, elements);
    if (focus && el(focus)) el(focus).focus({ preventScroll: true });
  }

  function montrer(nom, titre, elements) {
    if (Panneau.montre(nom)) actualiser(nom, titre, elements);
    else Panneau.ouvrir(nom, titre, elements);
  }

  function creerErreur() {
    const erreur = creer('p', 'attention nicotine-message');
    erreur.setAttribute('role', 'alert');
    return erreur;
  }

  // Un champ avec son étiquette.
  function creerChamp(nom, type, id, options = {}) {
    const zone = creer('div', 'champ');
    const etiquette = creer('label', '', nom);
    etiquette.htmlFor = id;
    if (options.facultatif) etiquette.append(' ', creer('span', 'facultatif', 'facultatif'));
    const champ = creer('input');
    champ.type = type;
    champ.id = id;
    champ.value = options.valeur === null || options.valeur === undefined ? '' : String(options.valeur).replace('.', type === 'text' && options.nombre ? ',' : '.');
    if (options.nombre) champ.inputMode = options.nombre;
    if (options.max) champ.max = options.max;
    if (options.exemple) champ.placeholder = options.exemple;
    if (type === 'text') champ.maxLength = options.longueur || 6;
    zone.append(etiquette, champ);
    return { zone, champ };
  }

  function creerFormulaire(elements, nom, enregistrer) {
    const formulaire = creer('form', 'formulaire');
    formulaire.noValidate = true;
    formulaire.autocomplete = 'off';
    const erreur = creerErreur();
    const bouton = creer('button', 'bouton-principal', nom);
    formulaire.append(...elements, erreur, bouton);
    formulaire.addEventListener('submit', (event) => {
      event.preventDefault();
      erreur.textContent = '';
      try {
        enregistrer();
      } catch (e) {
        erreur.textContent = e.message;
      }
    });
    return formulaire;
  }

  // Le jour : chaque produit avec − et +.
  function ouvrirJour(date) {
    const n = lire();
    const jour = Nicotine.trouverJour(n, date);
    const aujourdhui = dateDuJour();
    const erreur = creerErreur();
    const agir = (action) => () => {
      try {
        changer(action);
        ouvrirJour(date);
      } catch (e) {
        erreur.textContent = e.message;
      }
    };
    const aller = (ecart) => () => ouvrirJour(Outils.decalerDate(date, ecart));

    const { zone, champ } = creerChamp('Jour', 'date', 'nicotine-date', { valeur: date, max: aujourdhui });
    champ.addEventListener('change', () => ouvrirJour(champ.value && champ.value <= dateDuJour() ? champ.value : date));
    const avant = creerBouton('bouton-icone', undefined, aller(-1), 'nicotine-veille');
    avant.append(Icones.creer('precedent', 'Jour précédent'));
    const apres = creerBouton('bouton-icone', undefined, aller(1), 'nicotine-lendemain');
    apres.append(Icones.creer('suivant', 'Jour suivant'));
    apres.disabled = date >= aujourdhui;
    const choix = creer('div', 'nicotine-choix-jour');
    choix.append(avant, zone, apres);

    // Les produits d'aujourd'hui, et les doses déjà notées ce jour-là.
    const cles = Nicotine.produitsActuels(n).map((p) => ({ produit: p.id, mg: p.mg }));
    (jour ? jour.lignes : []).forEach((l) => { if (!cles.some((c) => c.produit === l.produit && c.mg === l.mg)) cles.push({ produit: l.produit, mg: l.mg }); });
    const liste = creer('ul', 'nicotine-lignes');
    liste.append(...cles.map((cle, i) => {
      const ligne = jour && jour.lignes.find((l) => l.produit === cle.produit && l.mg === cle.mg);
      const nombre = ligne ? ligne.nombre : 0;
      const nom = ecrireProduit({ nom: Nicotine.nommerProduit(n, cle.produit), mg: cle.mg });
      const element = creer('li');
      const textes = creer('div', 'nicotine-ligne-textes');
      textes.append(creer('span', 'aliment-nom', nom));
      if (ligne && (ligne.heures || []).length) textes.append(creer('span', 'aliment-infos', ligne.heures.map(ecrireHeure).join(' · ')));
      const moins = creerBouton('nicotine-pas', undefined, agir((x) => Nicotine.retirer(x, date, cle)), 'nicotine-moins-' + i);
      moins.append(Icones.creer('moins', 'Enlever une pastille : ' + nom));
      moins.disabled = !nombre;
      const plus = creerBouton('nicotine-pas', undefined, agir((x) => Nicotine.ajouter(x, date, { id: cle.produit, mg: cle.mg }, null)), 'nicotine-plus-' + i);
      plus.append(Icones.creer('plus', 'Ajouter une pastille : ' + nom));
      const compte = creer('span', 'nicotine-compte', String(nombre));
      compte.setAttribute('aria-label', ecrirePastilles(nombre));
      element.append(textes, moins, compte, plus);
      return element;
    }));

    const total = Nicotine.compter(jour);
    const etat = creer('p', 'fort', !jour ? 'Ce jour n\'est pas noté.' : !total ? 'Aucune pastille, c\'est noté.' : ecrirePastilles(total) + ' · ' + ecrireMg(Nicotine.peser(jour)));
    etat.setAttribute('role', 'status');
    montrer('nicotine-jour', date === aujourdhui ? 'Aujourd\'hui' : Outils.formaterDate(date, true), [choix, etat, liste,
      total ? null : creerBouton('bouton-secondaire bouton-carte', jour ? 'Effacer « Aucune pastille »' : 'Aucune pastille',
        agir((x) => Nicotine.remplacerJour(x, date, jour ? null : { date, lignes: [] })), 'nicotine-aucune'),
      creer('p', 'aide nicotine-note', 'Ajoutée ici, une pastille est comptée sans heure.'), erreur]);
  }

  // Les produits. « choisi » : celui à modifier.
  function ouvrirProduits(choisi) {
    const n = lire() || Nicotine.creerVide();
    const nom = creerChamp('Nom', 'text', 'nicotine-nom', { valeur: choisi && choisi.nom, longueur: 60 });
    const mg = creerChamp('Dose d\'une pastille (mg)', 'text', 'nicotine-mg', { valeur: choisi && choisi.mg, nombre: 'decimal' });
    const formulaire = creerFormulaire([nom.zone, mg.zone], choisi ? 'Enregistrer' : 'Ajouter', () => {
      const texte = nom.champ.value.trim().replace(/\s+/g, ' ');
      const dose = Aliments.lireNombre(mg.champ.value);
      if (!Nicotine.nomValide(texte)) throw new Error('Écris le nom de ta pastille.');
      if (!Nicotine.mgValide(dose)) throw new Error('La dose va de 0,5 à 6 mg. Elle est écrite sur la boîte.');
      changer((x) => {
        const pareil = (p) => Nicotine.nomSimple(p.nom) === Nicotine.nomSimple(texte) && p.mg === dose && !(choisi && p.id === choisi.id);
        const jumeau = x.produits.find(pareil);
        if (jumeau && !jumeau.ancien) throw new Error('Ce produit est déjà dans ta liste.');
        if (choisi) return { ...x, produits: x.produits.map((p) => (p.id === choisi.id ? { id: p.id, nom: texte, mg: dose } : p)) };
        if (jumeau) return { ...x, produits: x.produits.map((p) => (p === jumeau ? { id: p.id, nom: texte, mg: dose } : p)) };
        return { ...x, produits: [...x.produits, { id: Stockage.nouvelIdentifiant(), nom: texte, mg: dose }] };
      });
      document.activeElement.blur();
      ouvrirProduits();
    });
    const liste = creer('ul', 'nicotine-lignes');
    liste.append(...Nicotine.produitsActuels(n).map((p) => {
      const element = creer('li');
      const texte = creer('span', 'nicotine-ligne-textes', ecrireProduit(p));
      const modifier = creerBouton('bouton-texte', 'Modifier', () => ouvrirProduits(p));
      modifier.setAttribute('aria-label', 'Modifier ' + ecrireProduit(p));
      const retirer = creerBouton('bouton-texte', 'Retirer', () => {
        try {
          // Déjà utilisé : il garde son nom dans les jours passés.
          changer((x) => ({ ...x, produits: x.jours.some((j) => j.lignes.some((l) => l.produit === p.id))
            ? x.produits.map((y) => (y.id === p.id ? { ...y, ancien: true } : y)) : x.produits.filter((y) => y.id !== p.id) }));
          ouvrirProduits();
        } catch (erreur) {
          formulaire.querySelector('.nicotine-message').textContent = erreur.message;
        }
      });
      retirer.setAttribute('aria-label', 'Retirer ' + ecrireProduit(p));
      element.append(texte, modifier, retirer);
      return element;
    }));
    montrer('nicotine-produits', 'Mes produits', [liste.children.length ? liste : null, creer('h3', '', choisi ? 'Modifier' : 'Ajouter un produit'), formulaire,
      creer('p', 'aide nicotine-note', 'Les jours déjà notés gardent leur dose.')]);
  }

  // L'arrêt, la consommation d'avant et le prix du paquet.
  function ouvrirArret() {
    const n = lire() || Nicotine.creerVide();
    const date = creerChamp('Date d\'arrêt', 'date', 'nicotine-arret-date', { valeur: n.arret && n.arret.date, max: dateDuJour() });
    const heure = creerChamp('Heure', 'time', 'nicotine-arret-heure', { valeur: n.arret && n.arret.heure, facultatif: true });
    const parJour = creerChamp('Cigarettes par jour, avant', 'text', 'nicotine-par-jour', { valeur: n.parJour, nombre: 'numeric', facultatif: true });
    const parPaquet = creerChamp('Cigarettes par paquet', 'text', 'nicotine-par-paquet', { valeur: n.parPaquet, nombre: 'numeric', facultatif: true });
    const enregistrerArret = () => {
      const arret = date.champ.value ? { date: date.champ.value, heure: heure.champ.value || null } : null;
      if (!arret && n.arret) throw new Error('Choisis une date.');
      if (!arret && heure.champ.value) throw new Error('Choisis aussi la date.');
      if (arret && Nicotine.enMs(arret) > Nicotine.enMs(maintenant())) throw new Error('La date d\'arrêt ne peut pas être dans le futur.');
      const [jour, paquet] = [Outils.lireEntier(parJour.champ), Outils.lireEntier(parPaquet.champ)];
      if (jour !== null && !Nicotine.parJourValide(jour)) throw new Error('Les cigarettes par jour vont de 1 à 200.');
      if (paquet !== null && !Nicotine.parPaquetValide(paquet)) throw new Error('Un paquet contient de 1 à 100 cigarettes.');
      changer((x) => ({ ...x, arret, parJour: jour, parPaquet: paquet }));
      document.activeElement.blur();
      ouvrirArret();
      dire.textContent = 'Enregistré.';
    };
    const formulaire = creerFormulaire([date.zone, heure.zone, parJour.zone, parPaquet.zone], 'Enregistrer', enregistrerArret);

    const euros = creerChamp('Prix d\'un paquet (€)', 'text', 'nicotine-euros', { nombre: 'decimal' });
    const depuis = creerChamp('À partir du', 'date', 'nicotine-depuis', { valeur: n.prix.length || !n.arret ? dateDuJour() : n.arret.date });
    const formulairePrix = creerFormulaire([euros.zone, depuis.zone], 'Ajouter ce prix', () => {
      const prix = { depuis: depuis.champ.value, euros: Aliments.lireNombre(euros.champ.value) };
      if (!Nicotine.eurosValide(prix.euros)) throw new Error('Écris le prix en euros. Exemple : 10,50.');
      if (!prix.depuis) throw new Error('Choisis la date de ce prix.');
      changer((x) => Nicotine.appliquerCarte(x, { reglages: { prix: [prix] } }));
      document.activeElement.blur();
      ouvrirArret();
    });
    const liste = creer('ul', 'nicotine-lignes');
    liste.append(...n.prix.map((p) => {
      const element = creer('li');
      const retirer = creerBouton('bouton-texte', 'Retirer', () => {
        try {
          changer((x) => ({ ...x, prix: x.prix.filter((y) => y.depuis !== p.depuis) }));
          ouvrirArret();
        } catch (erreur) {
          formulairePrix.querySelector('.nicotine-message').textContent = erreur.message;
        }
      });
      retirer.setAttribute('aria-label', 'Retirer le prix du ' + Nicotine.ecrireDate(p.depuis));
      element.append(creer('span', 'nicotine-ligne-textes', Nicotine.ecrireEuros(p.euros) + ', à partir du ' + Nicotine.ecrireDate(p.depuis)), retirer);
      return element;
    }));
    const annonce = creer('p', 'message');
    annonce.setAttribute('role', 'status');
    dire = annonce;
    montrer('nicotine-arret', 'Mon arrêt du tabac', [formulaire, annonce, creer('h3', '', 'Prix du paquet'), liste.children.length ? liste : null, formulairePrix,
      creer('p', 'aide nicotine-note', 'Un nouveau prix compte à partir de sa date. Les jours d\'avant ne changent pas.')]);
  }
  let dire = null;

  function ouvrirCalcul() {
    const n = lire();
    const bilan = Nicotine.calculerBilan(n, maintenant());
    const jours = (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + (v >= 2 ? ' jours' : ' jour');
    const contenu = [creer('p', 'fort', 'Arrêt le ' + Nicotine.ecrireArret(n.arret) + ', il y a ' + jours(bilan.jours) + '.')];
    if (bilan.argent !== null) {
      const liste = creer('ul', 'explication');
      liste.append(...Nicotine.repartirPrix(n.arret, n.prix, maintenant()).filter((p) => p.jours > 0)
        .map((p) => creer('li', '', jours(p.jours) + ' × ' + n.parJour + ' par jour ÷ ' + n.parPaquet + ' par paquet × ' + Nicotine.ecrireEuros(p.euros))));
      contenu.push(creer('h3', '', Nicotine.enDizaines(bilan.argent) + ' € non dépensés'), liste, creer('p', '', 'Le coût des pastilles n\'est pas déduit.'));
    }
    if (bilan.evitees !== null) {
      contenu.push(creer('h3', '', Nicotine.enDizaines(bilan.evitees) + ' cigarettes évitées'),
        creer('p', '', jours(bilan.jours) + ' × ' + n.parJour + ' par jour' + (bilan.fumees ? ', moins ' + bilan.fumees + (bilan.fumees > 1 ? ' fumées' : ' fumée') : '') + '.'));
    }
    contenu.push(creer('p', 'aide nicotine-note', 'Ce sont des estimations, arrondies à la dizaine. Les pastilles ne changent rien à ce compte.'),
      creerBouton('bouton-secondaire bouton-carte', 'Changer ma date d\'arrêt', () => ouvrirArret()));
    Panneau.ouvrir('nicotine-calcul', 'Le calcul', contenu);
  }

  function creerLien(texte, numero) {
    const lien = creer('a', 'nicotine-appel', texte);
    lien.href = 'tel:' + numero;
    return lien;
  }

  function ouvrirAide() {
    const urgence = creer('div', 'nicotine-appels');
    urgence.append(creerLien('Appeler le 15', '15'), creerLien('Appeler le 112', '112'));
    Panneau.ouvrir('nicotine-aide', 'Besoin d\'aide ou envie de fumer', [
      creer('h3', '', 'Envie forte'),
      creer('p', '', 'Une pastille maintenant vaut mieux qu\'une cigarette. Si c\'est plus dur ces jours-ci, tu peux remonter un peu : ce n\'est pas un échec.'),
      creer('h3', '', 'En parler'),
      creer('p', '', 'Parle de ta diminution à un pharmacien ou à un médecin. Tabac info service : 39 89.'),
      creerLien('Appeler le 39 89', '3989'),
      creer('h3', '', 'Nausées, palpitations ou maux de tête'),
      creer('p', '', 'N\'en reprends pas, et demande conseil à un pharmacien.'),
      creer('h3', '', 'Malaise, gêne à respirer, convulsions, ou pastille avalée par un enfant'),
      creer('p', '', 'Appelle le 15 ou le 112.'), urgence,
      creer('p', 'fort nicotine-note', 'La notice de ta boîte fait foi.'),
      creerBouton('bouton-secondaire bouton-carte', 'J\'ai fumé', () => ouvrirFume())
    ]);
  }

  function ouvrirFume() {
    const n = lire() || Nicotine.creerVide();
    const date = creerChamp('Date', 'date', 'nicotine-fume-date', { valeur: dateDuJour(), max: dateDuJour() });
    const nombre = creerChamp('Nombre de cigarettes', 'text', 'nicotine-fume-nombre', { nombre: 'numeric' });
    const formulaire = creerFormulaire([date.zone, nombre.zone], 'Noter', () => {
      const [jour, compte] = [date.champ.value, Outils.lireEntier(nombre.champ)];
      if (!jour || jour > dateDuJour()) throw new Error('Choisis une date, aujourd\'hui ou avant.');
      if (n.arret && jour < n.arret.date) throw new Error('Cette date est avant ta date d\'arrêt.');
      if (!Nicotine.nombreValide(compte)) throw new Error('Écris un nombre entier. Exemple : 1.');
      changer((x) => {
        const deja = x.fumees.find((f) => f.date === jour);
        const somme = compte + (deja ? deja.nombre : 0);
        if (!Nicotine.nombreValide(somme)) throw new Error('Le total de ce jour dépasse 200.');
        return { ...x, fumees: [...x.fumees.filter((f) => f !== deja), { date: jour, nombre: somme }].sort((a, b) => (a.date < b.date ? -1 : 1)) };
      });
      document.activeElement.blur();
      ouvrirFume();
    });
    const liste = creer('ul', 'nicotine-lignes');
    liste.append(...[...n.fumees].reverse().map((f) => {
      const element = creer('li');
      const texte = Nicotine.ecrireDate(f.date) + ' : ' + f.nombre;
      const retirer = creerBouton('bouton-texte', 'Retirer', () => {
        try {
          changer((x) => ({ ...x, fumees: x.fumees.filter((y) => y.date !== f.date) }));
          ouvrirFume();
        } catch (erreur) {
          formulaire.querySelector('.nicotine-message').textContent = erreur.message;
        }
      });
      retirer.setAttribute('aria-label', 'Retirer : ' + texte);
      element.append(creer('span', 'nicotine-ligne-textes', texte), retirer);
      return element;
    }));
    montrer('nicotine-fume', 'J\'ai fumé', [formulaire, liste.children.length ? creer('h3', '', 'Déjà noté') : null, liste.children.length ? liste : null,
      creer('p', 'aide nicotine-note', 'Ta date d\'arrêt ne change pas toute seule.'),
      creerBouton('bouton-secondaire bouton-carte', 'Changer ma date d\'arrêt', () => ouvrirArret())]);
  }

  // --- Ouvrir ---

  const aller = () => { semaineChoisie = null; afficherPage('nicotine'); };
  ['ligne-nicotine-ouvrir', 'progres-nicotine', 'reglages-nicotine'].forEach((id) => el(id).addEventListener('click', aller));
  el('ligne-nicotine-plus').addEventListener('click', noter);
  ['foulee:page', 'foulee:nicotine', 'foulee:donnees-restaurees'].forEach((nom) => document.addEventListener(nom, afficher));
  // La durée avance, et minuit a pu passer.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') afficher(); });
  let largeur = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === largeur) return;
    largeur = window.innerWidth;
    afficher();
  });

  return { afficherLigne };
})();
