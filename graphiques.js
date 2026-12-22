// Dessine les deux graphiques de Progrès, en SVG. Les calculs sont dans progres.js.
// Le dessin est fait à la largeur exacte de l'écran : les textes gardent toujours la même taille.
const Graphiques = (() => {
  const HAUTEUR = 220;
  const MARGES = { haut: 18, droite: 44, bas: 26, gauche: 40 };
  const ECART_MOIS = 56;    // place d'un nom de mois, en pixels
  const PAS_ALLURE = [5, 10, 15, 20, 30, 60, 120, 300];
  const PAS_KM = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000];
  const PAS_MOIS = [1, 2, 3, 4, 6, 12];

  function forme(nom, attributs, texte) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', nom);
    Object.entries(attributs).forEach(([cle, valeur]) => element.setAttribute(cle, valeur));
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  const ecrireAllure = (sec) => Activites.formaterAllure(1, sec).replace(' /km', '');
  const enJours = (date) => Outils.ecartJours('1970-01-01', date);

  // Le premier pas qui donne au plus « maximum » intervalles.
  const choisirPas = (liste, etendue, maximum) => liste.find((pas) => etendue / pas <= maximum) || liste[liste.length - 1];

  function preparer(largeur, resume) {
    return forme('svg', { class: 'graphique', viewBox: '0 0 ' + largeur + ' ' + HAUTEUR, width: largeur, height: HAUTEUR, role: 'img', 'aria-label': resume });
  }

  function ligneDeRepere(svg, y, largeur, texte) {
    svg.append(
      forme('line', { class: 'repere', x1: MARGES.gauche, x2: largeur - MARGES.droite, y1: y, y2: y }),
      forme('text', { class: 'graduation', x: MARGES.gauche - 6, y: y + 4, 'text-anchor': 'end' }, texte)
    );
  }

  // Toucher n'importe où choisit l'élément le plus proche.
  function ecouter(svg, largeur, elements, distance, auChoix) {
    svg.addEventListener('click', (event) => {
      const cadre = svg.getBoundingClientRect();
      const x = (event.clientX - cadre.left) * (largeur / cadre.width);
      const y = (event.clientY - cadre.top) * (HAUTEUR / cadre.height);
      const proche = elements.reduce((a, b) => (distance(b, x, y) < distance(a, x, y) ? b : a), elements[0]);
      if (proche) auChoix(proche);
    });
  }

  // --- Allure ---

  function ecrireMois(svg, debut, fin, enX, largeur) {
    const [a1, m1] = debut.split('-').map(Number);
    const [a2, m2] = fin.split('-').map(Number);
    const premier = a1 * 12 + m1 - 1;
    const dernier = a2 * 12 + m2 - 1;
    const pas = PAS_MOIS.find((p) => ((dernier - premier) / p) * ECART_MOIS <= largeur - MARGES.gauche - MARGES.droite)
      || 12 * Math.ceil(((dernier - premier) / 12 * ECART_MOIS) / (largeur - MARGES.gauche - MARGES.droite));
    for (let i = premier; i <= dernier; i++) {
      if (i % pas) continue;
      const annee = Math.floor(i / 12);
      const date = annee + '-' + String((i % 12) + 1).padStart(2, '0') + '-01';
      const x = enX(date);
      if (date < debut || x < MARGES.gauche || x > largeur - 20) continue;
      // Janvier porte l'année : elle n'est écrite qu'une fois.
      const nom = i % 12 ? new Date(annee, i % 12, 1).toLocaleDateString('fr-FR', { month: 'short' }) : String(annee);
      svg.append(forme('text', { class: 'graduation', x, y: HAUTEUR - 6, 'text-anchor': 'middle' }, nom));
    }
  }

  // points : ceux de Progres.listerAllures, dans la période. cible : { allure, nom } ou null.
  function dessinerAllures({ points, debut, fin, cible, largeur, choisi, auChoix, resume }) {
    const svg = preparer(largeur, resume);
    const droite = largeur - MARGES.droite;
    const bas = HAUTEUR - MARGES.bas;
    const valeurs = [...points.flatMap((p) => [p.allure, p.tendance]), cible && cible.allure].filter(Boolean);
    let min = Math.min(...valeurs);
    let max = Math.max(...valeurs);
    const marge = Math.max(10, (max - min) * 0.08);
    min -= marge;
    max += marge;
    const etendueJours = Math.max(1, Outils.ecartJours(debut, fin));
    const enX = (date) => MARGES.gauche + 6 + ((enJours(date) - enJours(debut)) / etendueJours) * (droite - MARGES.gauche - 6);
    const enY = (allure) => MARGES.haut + ((allure - min) / (max - min)) * (bas - MARGES.haut); // le plus rapide en haut

    const pas = choisirPas(PAS_ALLURE, max - min, 5);
    for (let v = Math.ceil(min / pas) * pas; v <= max; v += pas) ligneDeRepere(svg, enY(v), largeur, ecrireAllure(v));
    ecrireMois(svg, debut, fin, enX, largeur);

    const places = points.map((p) => ({ point: p, x: enX(p.date), y: enY(p.allure) }));
    const selection = places.find((p) => p.point.id === choisi);
    if (selection) svg.append(forme('line', { class: 'viseur', x1: selection.x, x2: selection.x, y1: MARGES.haut, y2: bas }));
    places.forEach(({ x, y }) => svg.append(forme('circle', { class: 'point-course', cx: x, cy: y, r: 4 })));

    if (cible) svg.append(forme('line', { class: 'cible', x1: MARGES.gauche, x2: droite, y1: enY(cible.allure), y2: enY(cible.allure) }));
    const tendance = places.filter((p) => p.point.tendance);
    if (tendance.length > 1) {
      svg.append(forme('path', { class: 'tendance', d: tendance.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + enY(p.point.tendance).toFixed(1)).join('') }));
    }
    if (selection) svg.append(forme('circle', { class: 'point-choisi', cx: selection.x, cy: selection.y, r: 6 }));

    // Les textes en dernier, avec un contour de la couleur de la carte : ils restent lisibles sur les points.
    if (cible) {
      const y = enY(cible.allure);
      svg.append(forme('text', { class: 'etiquette-graphique', x: MARGES.gauche + 4, y: y - 6 < MARGES.haut ? y + 16 : y - 6 }, cible.nom));
    }
    if (tendance.length) {
      const fin1 = tendance[tendance.length - 1];
      const y = enY(fin1.point.tendance);
      svg.append(
        forme('circle', { class: 'fin-tendance', cx: fin1.x, cy: y, r: 4.5 }),
        forme('text', { class: 'etiquette-graphique valeur-finale', x: fin1.x + 9, y: y + 4 }, ecrireAllure(fin1.point.tendance))
      );
    }
    ecouter(svg, largeur, places, (p, x, y) => Math.hypot(p.x - x, p.y - y), (p) => auChoix(p.point.id));
    return svg;
  }

  // --- Kilomètres par semaine ---

  // Le haut est arrondi, le bas est posé sur la ligne du zéro.
  function barre(x, y, largeur, bas) {
    const r = Math.min(4, (bas - y), largeur / 2);
    return 'M' + x + ' ' + bas + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y
      + 'H' + (x + largeur - r) + 'Q' + (x + largeur) + ' ' + y + ' ' + (x + largeur) + ' ' + (y + r) + 'V' + bas + 'Z';
  }

  function dessinerSemaines({ semaines, largeur, choisi, auChoix, resume }) {
    const svg = preparer(largeur, resume);
    const droite = largeur - 6;
    const bas = HAUTEUR - MARGES.bas;
    const plusHaut = Math.max(5, ...semaines.flatMap((s) => [s.couru, s.prevu || 0]));
    const pas = choisirPas(PAS_KM, plusHaut, 4);
    const max = Math.ceil(plusHaut / pas) * pas;
    const enY = (km) => bas - (km / max) * (bas - MARGES.haut);
    for (let v = 0; v <= max; v += pas) {
      svg.append(
        forme('line', { class: 'repere', x1: MARGES.gauche, x2: droite, y1: enY(v), y2: enY(v) }),
        forme('text', { class: 'graduation', x: MARGES.gauche - 6, y: enY(v) + 4, 'text-anchor': 'end' }, String(v))
      );
    }
    const place = (droite - MARGES.gauche) / semaines.length;
    const pleine = Math.min(24, place * 0.55);
    const contour = Math.min(28, place * 0.82);
    const places = semaines.map((semaine, i) => ({ semaine, x: MARGES.gauche + place * (i + 0.5) }));
    places.forEach(({ semaine: s, x }, i) => {
      if (s.debut === choisi) svg.append(forme('rect', { class: 'bande-choisie', x: x - place / 2, y: MARGES.haut, width: place, height: bas - MARGES.haut }));
      if (s.prevu) svg.append(forme('path', { class: 'prevu', d: barre(x - contour / 2, enY(s.prevu), contour, bas) }));
      if (s.couru) svg.append(forme('path', { class: 'couru', d: barre(x - pleine / 2, enY(s.couru), pleine, bas) }));
      // Une date sur quatre, dont la semaine en cours.
      if (i % 4 === 0) {
        const texte = Outils.formaterJour(s.debut).replace(/^(\d+) (\S+)$/, (_, j) => j + ' ' + new Date(s.debut + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'short' }));
        const ancre = i === 0 ? 'start' : i === semaines.length - 1 ? 'end' : 'middle';
        svg.append(forme('text', {
          class: s.actuelle ? 'graduation graduation-forte' : 'graduation',
          x: ancre === 'start' ? x - place / 2 : ancre === 'end' ? x + place / 2 : x, y: HAUTEUR - 6, 'text-anchor': ancre
        }, texte));
      }
    });
    ecouter(svg, largeur, places, (p, x) => Math.abs(p.x - x), (p) => auChoix(p.semaine.debut));
    return svg;
  }

  // Le reste sert à graphiques-repas.js.
  return { dessinerAllures, dessinerSemaines, HAUTEUR, MARGES, forme, choisirPas, barre, ecouter, ecrireMois, enJours };
})();
