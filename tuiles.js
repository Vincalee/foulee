// Les quatre tuiles d'Aujourd'hui : nuit, énergie, variabilité et pas. Toucher une tuile montre 14 jours et l'explication.
const Tuiles = (() => {
  const { creer, dateDuJour } = Outils;
  const existe = (v) => v !== null && v !== undefined;
  const JOURS = 14;
  const JOURS_PAS = 7;
  const VIDE = '—';

  const enHeures = (sec) => Activites.formaterHeures(sec);
  const enNombre = (v) => v.toLocaleString('fr-FR');

  function forme(nom, attributs, texte) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', nom);
    Object.entries(attributs).forEach(([cle, valeur]) => element.setAttribute(cle, valeur));
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  // Dit seulement où se trouve la valeur, sans la juger.
  function situer({ vfc, vfcBas, vfcHaut }) {
    if (![vfc, vfcBas, vfcHaut].every(existe)) return '';
    return vfc < vfcBas ? 'sous ta zone' : vfc > vfcHaut ? 'au-dessus' : 'normal';
  }

  // --- Les petits dessins ---

  function dessinerAnneau(score) {
    const rayon = 27.5;
    const tour = 2 * Math.PI * rayon;
    const svg = forme('svg', { class: 'anneau', viewBox: '0 0 62 62', 'aria-hidden': 'true' });
    svg.append(forme('circle', { class: 'anneau-fond', cx: 31, cy: 31, r: rayon }));
    if (score > 0) {
      svg.append(forme('circle', { class: 'anneau-plein', cx: 31, cy: 31, r: rayon, 'stroke-dasharray': (tour * Math.min(score, 100)) / 100 + ' ' + tour, transform: 'rotate(-90 31 31)' }));
    }
    svg.append(forme('text', { x: 31, y: 37 }, existe(score) ? String(score) : VIDE));
    return svg;
  }

  function dessinerZone({ vfc, vfcBas, vfcHaut }) {
    const zone = creer('span', 'plage');
    if (![vfc, vfcBas, vfcHaut].every(existe) || vfcHaut <= vfcBas) return zone;
    const largeur = vfcHaut - vfcBas;
    const debut = vfcBas - 0.55 * largeur;
    const enPart = (v) => Math.min(97, Math.max(3, ((v - debut) / (2.1 * largeur)) * 100));
    const habituelle = creer('span', 'plage-zone');
    habituelle.style.left = enPart(vfcBas) + '%';
    habituelle.style.width = enPart(vfcHaut) - enPart(vfcBas) + '%';
    const point = creer('span', 'plage-point');
    point.style.left = enPart(vfc) + '%';
    zone.append(habituelle, point);
    return zone;
  }

  function dessinerPas(jours) {
    const zone = creer('span', 'mini-barres');
    const max = Math.max(1, ...jours.map((j) => j.pas || 0));
    zone.append(...jours.map((j, i) => {
      const barre = creer('span', i === jours.length - 1 ? 'mini-barre mini-barre-jour' : 'mini-barre');
      barre.style.height = Math.max(4, ((j.pas || 0) / max) * 100) + '%';
      return barre;
    }));
    return zone;
  }

  function dessinerPile(valeur, basse) {
    const zone = creer('span', 'pile-energie');
    const plein = creer('span', basse ? 'pile-pleine pile-basse' : 'pile-pleine');
    plein.style.width = Math.min(100, valeur || 0) + '%';
    zone.append(plein);
    return zone;
  }

  function creerValeur(texte, unite) {
    const valeur = creer('span', 'tuile-valeur', texte);
    if (unite) valeur.append(creer('small', '', ' ' + unite));
    return valeur;
  }

  // --- Les tuiles ---

  const energieBasse = (v) => existe(v) && v < Coach.SEUILS.batterie;

  const TUILES = {
    nuit: {
      nom: 'Nuit', icone: 'lune',
      absente: (j) => !existe(j.sommeilSec) && !existe(j.sommeilScore),
      dire: (j) => [existe(j.sommeilSec) ? enHeures(j.sommeilSec) : '', existe(j.sommeilScore) ? 'score ' + j.sommeilScore + ' sur 100' : ''].filter(Boolean).join(', '),
      dessiner(j) {
        const ligne = creer('span', 'tuile-ligne');
        ligne.append(dessinerAnneau(j.sommeilScore), creerValeur(existe(j.sommeilSec) ? enHeures(j.sommeilSec) : VIDE));
        return [ligne];
      },
      valeur: (j) => (existe(j.sommeilSec) ? j.sommeilSec / 3600 : null),
      colonnes: [['Durée', (j) => (existe(j.sommeilSec) ? enHeures(j.sommeilSec) : VIDE)], ['Score', (j) => (existe(j.sommeilScore) ? j.sommeilScore : VIDE)]],
      expliquer: () => ['L\'anneau montre le score de sommeil de Garmin, sur 100. Le graphique montre les heures dormies.',
        'Le coach en tient compte sous ' + Coach.SEUILS.sommeilSec / 3600 + ' h, ou sous un score de ' + Coach.SEUILS.sommeilScore + '.']
    },
    energie: {
      nom: 'Énergie', icone: 'eclair',
      absente: (j) => !existe(j.batterieReveil),
      dire: (j) => 'Body Battery au réveil : ' + j.batterieReveil + ' sur 100' + (energieBasse(j.batterieReveil) ? ', bas' : ''),
      dessiner: (j) => [dessinerPile(j.batterieReveil, energieBasse(j.batterieReveil)), creerValeur(String(j.batterieReveil), energieBasse(j.batterieReveil) ? '/100 · bas' : '/100')],
      valeur: (j) => (existe(j.batterieReveil) ? j.batterieReveil : null),
      colonnes: [['Au réveil', (j) => (existe(j.batterieReveil) ? j.batterieReveil : VIDE)]],
      expliquer: () => ['C\'est ton Body Battery au réveil : l\'énergie estimée par ta montre, de 0 à 100.', 'Le coach en tient compte sous ' + Coach.SEUILS.batterie + '.']
    },
    variabilite: {
      nom: 'Variabilité', icone: 'coeur',
      absente: (j) => !existe(j.vfc) && !existe(j.fcRepos),
      dire: (j) => [existe(j.vfc) ? j.vfc + ' millisecondes' : 'pas de donnée', situer(j)].filter(Boolean).join(', ') + (existe(j.fcRepos) ? ', cœur au repos ' + j.fcRepos + ' battements par minute' : ''),
      dessiner: (j) => [dessinerZone(j), creerValeur(existe(j.vfc) ? String(j.vfc) : VIDE, existe(j.vfc) ? ['ms', situer(j)].filter(Boolean).join(' · ') : '')],
      valeur: (j) => (existe(j.vfc) ? j.vfc : null),
      bande: (j) => (existe(j.vfcBas) && existe(j.vfcHaut) ? [j.vfcBas, j.vfcHaut] : null),
      colonnes: [['Variabilité', (j) => (existe(j.vfc) ? j.vfc + ' ms' : VIDE)], ['Ta zone', (j) => (existe(j.vfcBas) && existe(j.vfcHaut) ? j.vfcBas + ' à ' + j.vfcHaut : VIDE)], ['Cœur au repos', (j) => (existe(j.fcRepos) ? j.fcRepos + ' bpm' : VIDE)]],
      expliquer: (j) => ['Cœur au repos : ' + (existe(j.fcRepos) ? j.fcRepos + ' bpm.' : 'pas de donnée.'),
        'La variabilité mesure les petits écarts entre deux battements, la nuit. La bande claire est ta zone habituelle' + (existe(j.vfcBas) && existe(j.vfcHaut) ? ' : ' + j.vfcBas + ' à ' + j.vfcHaut + ' ms' : '') + '.',
        'Le coach en tient compte sous cette zone, ou si ton cœur au repos est à ' + Coach.SEUILS.fcReposEcart + ' bpm ou plus au-dessus d\'habitude.']
    },
    pas: {
      nom: 'Pas', icone: 'chaussure',
      absente: (j) => !existe(j.pas),
      dire: (j) => enNombre(j.pas) + ' aujourd\'hui',
      dessiner: (j, jours) => [dessinerPas(jours.slice(-JOURS_PAS)), creerValeur(enNombre(j.pas))],
      valeur: (j) => (existe(j.pas) ? j.pas : null),
      colonnes: [['Pas', (j) => (existe(j.pas) ? enNombre(j.pas) : VIDE)]],
      expliquer: (j) => [j.pasLusLe ? 'Lu chez Garmin à ' + new Date(j.pasLusLe).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '.' : '',
        'Un écart ? Synchronise ta montre dans Garmin Connect, puis tire l\'écran vers le bas.'].filter(Boolean)
    }
  };

  function creerTuile(cle, jours) {
    const tuile = TUILES[cle];
    const jour = jours[jours.length - 1];
    const absente = tuile.absente(jour);
    const bouton = creer('button', 'tuile tuile-' + cle + (absente ? ' tuile-absente' : ''));
    bouton.type = 'button';
    bouton.setAttribute('aria-label', tuile.nom + ' : ' + (absente ? 'pas de donnée' : tuile.dire(jour)));
    const titre = creer('span', 'tuile-titre');
    titre.append(Icones.creer(tuile.icone), tuile.nom);
    bouton.append(titre, ...(absente ? [creerValeur(VIDE)] : tuile.dessiner(jour, jours)));
    bouton.addEventListener('click', () => Panneau.ouvrir('tuile-' + cle, tuile.nom, creerDetail(tuile, jours)));
    return bouton;
  }

  // --- 14 jours ---

  function dessinerJours(tuile, jours) {
    const largeur = 350;
    const bas = 128;
    const haut = 22;
    const valeurs = jours.map(tuile.valeur);
    const connues = valeurs.filter(existe);
    const bandes = tuile.bande ? jours.map(tuile.bande) : [];
    const max = Math.max(1, ...connues, ...bandes.filter(Boolean).map((b) => b[1]));
    const enY = (v) => bas - (v / max) * (bas - haut);
    const pas = largeur / jours.length;
    const ecrire = (v) => (tuile === TUILES.nuit ? enHeures(v * 3600) : enNombre(v));
    const resume = connues.length
      ? tuile.nom + ', ' + connues.length + ' jours connus sur ' + jours.length + ', de ' + ecrire(Math.min(...connues)) + ' à ' + ecrire(Math.max(...connues)) + '.'
      : 'Aucune donnée sur ' + jours.length + ' jours.';
    const svg = forme('svg', { class: 'graphique-jours graphique-' + tuile.icone, viewBox: '0 0 ' + largeur + ' 154', role: 'img', 'aria-label': resume });
    svg.append(forme('line', { class: 'repere', x1: 0, x2: largeur, y1: bas, y2: bas }));
    jours.forEach((jour, i) => {
      const x = pas * i;
      const v = valeurs[i];
      if (bandes[i]) svg.append(forme('rect', { class: 'bande', x, y: enY(bandes[i][1]), width: pas, height: enY(bandes[i][0]) - enY(bandes[i][1]) }));
      if (!existe(v)) svg.append(forme('text', { x: x + pas / 2, y: bas - 6, 'text-anchor': 'middle' }, '–'));
      else if (tuile.bande) svg.append(forme('circle', { class: 'valeur', cx: x + pas / 2, cy: enY(v), r: 5 }));
      else svg.append(forme('rect', { class: 'valeur', x: x + 3, y: enY(v), width: pas - 6, height: Math.max(1, bas - enY(v)), rx: 3 }));
    });
    const derniere = valeurs[valeurs.length - 1];
    if (existe(derniere)) svg.append(forme('text', { class: 'valeur-jour', x: largeur, y: Math.max(14, enY(derniere) - 9), 'text-anchor': 'end' }, ecrire(derniere)));
    [[0, 'start'], [7, 'middle'], [jours.length - 1, 'end']].forEach(([i, ancre]) => {
      svg.append(forme('text', { x: ancre === 'start' ? 0 : ancre === 'end' ? largeur : pas * (i + 0.5), y: 149, 'text-anchor': ancre }, Outils.formaterCourt(jours[i].date)));
    });
    return svg;
  }

  function creerDetail(tuile, jours) {
    const details = creer('details', 'tableau-graphique');
    const tableau = creer('table');
    const enLigne = (balise, cellules) => {
      const ligne = creer('tr');
      ligne.append(...cellules.map((c) => creer(balise, '', String(c))));
      return ligne;
    };
    tableau.append(enLigne('th', ['Jour', ...tuile.colonnes.map(([nom]) => nom)]),
      ...[...jours].reverse().map((j) => enLigne('td', [Outils.formaterCourt(j.date), ...tuile.colonnes.map(([, lire]) => lire(j))])));
    details.append(creer('summary', '', 'Voir les chiffres'), tableau);
    return [dessinerJours(tuile, jours), ...tuile.expliquer(jours[jours.length - 1]).map((t) => creer('p', '', t)), details];
  }

  function afficher(zone, donnees) {
    const date = dateDuJour();
    const parDate = new Map(donnees.jours.map((j) => [j.date, j]));
    const jours = Array.from({ length: JOURS }, (_, i) => {
      const jour = Outils.decalerDate(date, i + 1 - JOURS);
      return parDate.get(jour) || { date: jour };
    });
    zone.replaceChildren(...Object.keys(TUILES).map((cle) => creerTuile(cle, jours)));
    Object.entries(TUILES).forEach(([cle, tuile]) => {
      if (Panneau.montre('tuile-' + cle)) Panneau.actualiser('tuile-' + cle, tuile.nom, creerDetail(tuile, jours));
    });
  }

  return { afficher };
})();
