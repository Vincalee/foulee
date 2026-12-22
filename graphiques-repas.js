// Dessine les graphiques de « Mes tendances », en SVG : une barre par jour, et la courbe du poids. Mêmes règles que graphiques.js.
const GraphiquesRepas = (() => {
  const { HAUTEUR, MARGES, forme, choisirPas, barre, ecouter, ecrireMois, enJours } = Graphiques;
  const PAS_VALEURS = [10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000];
  const PAS_KG = [1, 2, 5, 10, 20, 50];
  const ETENDUE_KG = 6; // au moins : une petite variation doit rester petite à l'écran

  function preparer(largeur, hauteur, resume) {
    return forme('svg', { class: 'graphique', viewBox: '0 0 ' + largeur + ' ' + hauteur, width: largeur, height: hauteur, role: 'img', 'aria-label': resume });
  }

  // « lun. » sur 7 jours, « 22 » ou « 1 janv. » sur 30.
  function nommerJour(date, long) {
    const d = new Date(date + 'T12:00:00');
    return d.toLocaleDateString('fr-FR', long ? { weekday: 'short' } : { day: 'numeric', month: 'short' });
  }

  // jours : [{ date, valeur, sport, plein, bande: { bas, haut } ou null }]
  //   plein : barre pleine. Sinon : contour pointillé (jour incomplet ou prévu).
  function dessinerJours({ jours, largeur, hauteur = HAUTEUR, choisi, auChoix, resume }) {
    const svg = preparer(largeur, hauteur, resume);
    const gauche = MARGES.gauche + 6;
    const droite = largeur - 2;
    const haut = 10;
    const bas = hauteur - MARGES.bas;
    const plusHaut = Math.max(10, ...jours.flatMap((j) => [j.valeur || 0, j.bande ? j.bande.haut : 0]));
    const pas = choisirPas(PAS_VALEURS, plusHaut, hauteur < HAUTEUR ? 2 : 4);
    const max = Math.ceil(plusHaut / pas) * pas;
    const enY = (v) => bas - (v / max) * (bas - haut);
    const place = (droite - gauche) / jours.length;
    const epaisseur = Math.min(26, place * 0.62);
    const places = jours.map((jour, i) => ({ jour, x: gauche + place * (i + 0.5) }));

    places.forEach(({ jour, x }) => {
      if (jour.date === choisi) svg.append(forme('rect', { class: 'bande-choisie', x: x - place / 2, y: haut, width: place, height: bas - haut }));
    });
    for (let v = 0; v <= max; v += pas) {
      svg.append(
        forme('line', { class: 'repere', x1: gauche, x2: droite, y1: enY(v), y2: enY(v) }),
        forme('text', { class: 'graduation', x: gauche - 6, y: enY(v) + 4, 'text-anchor': 'end' }, v.toLocaleString('fr-FR'))
      );
    }
    places.forEach(({ jour, x }) => {
      if (jour.bande) svg.append(forme('rect', { class: 'bande-besoin', x: x - place / 2, y: enY(jour.bande.haut), width: place, height: enY(jour.bande.bas) - enY(jour.bande.haut) }));
    });
    const long = jours.length <= 7;
    const saut = long ? 1 : 7;
    places.forEach(({ jour, x }, i) => {
      if (jour.valeur > 0) {
        svg.append(forme('path', {
          class: (jour.plein ? 'barre' : 'barre-pointillee') + (jour.sport ? ' barre-sport' : ''),
          d: barre(x - epaisseur / 2, enY(jour.valeur), epaisseur, bas)
        }));
      }
      if ((jours.length - 1 - i) % saut) return;
      const dernier = i === jours.length - 1 && !long;
      svg.append(forme('text', { class: 'graduation', x: dernier ? droite : x, y: hauteur - 6, 'text-anchor': dernier ? 'end' : 'middle' }, nommerJour(jour.date, long)));
    });
    ecouter(svg, largeur, places, (p, x) => Math.abs(p.x - x), (p) => auChoix(p.jour.date));
    return svg;
  }

  // pesees : celles de Tendances.suivrePoids, dans la période.
  function dessinerPoids({ pesees, debut, fin, largeur, choisi, auChoix, resume }) {
    const svg = preparer(largeur, HAUTEUR, resume);
    const droite = largeur - MARGES.droite;
    const bas = HAUTEUR - MARGES.bas;
    const valeurs = pesees.flatMap((p) => [p.kg, p.tendance]).filter(Boolean);
    const milieu = (Math.min(...valeurs) + Math.max(...valeurs)) / 2;
    const etendue = Math.max(ETENDUE_KG, (Math.max(...valeurs) - Math.min(...valeurs)) * 1.15);
    const min = milieu - etendue / 2;
    const max = milieu + etendue / 2;
    const jours = Math.max(1, Outils.ecartJours(debut, fin));
    const enX = (date) => MARGES.gauche + 6 + ((enJours(date) - enJours(debut)) / jours) * (droite - MARGES.gauche - 6);
    const enY = (kg) => bas - ((kg - min) / (max - min)) * (bas - MARGES.haut);

    const pas = choisirPas(PAS_KG, etendue, 6);
    for (let v = Math.ceil(min / pas) * pas; v <= max; v += pas) {
      svg.append(
        forme('line', { class: 'repere', x1: MARGES.gauche, x2: droite, y1: enY(v), y2: enY(v) }),
        forme('text', { class: 'graduation', x: MARGES.gauche - 6, y: enY(v) + 4, 'text-anchor': 'end' }, String(v))
      );
    }
    ecrireMois(svg, debut, fin, enX, largeur);
    const places = pesees.map((p) => ({ pesee: p, x: enX(p.date), y: enY(p.kg) }));
    const selection = places.find((p) => p.pesee.date === choisi);
    if (selection) svg.append(forme('line', { class: 'viseur', x1: selection.x, x2: selection.x, y1: MARGES.haut, y2: bas }));
    places.forEach(({ x, y }) => svg.append(forme('circle', { class: 'point-course', cx: x, cy: y, r: 4 })));
    const tendance = places.filter((p) => p.pesee.tendance);
    if (tendance.length > 1) {
      svg.append(forme('path', { class: 'tendance', d: tendance.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + enY(p.pesee.tendance).toFixed(1)).join('') }));
    }
    if (selection) svg.append(forme('circle', { class: 'point-choisi', cx: selection.x, cy: selection.y, r: 6 }));
    if (tendance.length) {
      const derniere = tendance[tendance.length - 1];
      const y = enY(derniere.pesee.tendance);
      svg.append(
        forme('circle', { class: 'fin-tendance', cx: derniere.x, cy: y, r: 4.5 }),
        forme('text', { class: 'etiquette-graphique', x: derniere.x + 9, y: y + 4 }, derniere.pesee.tendance.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
      );
    }
    ecouter(svg, largeur, places, (p, x, y) => Math.hypot(p.x - x, p.y - y), (p) => auChoix(p.pesee.date));
    return svg;
  }

  return { dessinerJours, dessinerPoids };
})();
