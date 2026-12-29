// La jauge des calories du jour, et les trois petites barres. Elles montrent où on en est par rapport à la zone du besoin.
// Toujours orange, même au-dessus : l'écran informe, il ne juge pas.
const Jauge = (() => {
  const { creer } = Outils;
  const MARGE = 1.25;               // l'arc et les barres vont jusqu'à 1,25 fois le haut de la zone
  const PART_LIPIDES = 0.375 / 9;   // longueur de la barre des lipides, en g par kcal du haut du besoin. Ce n'est pas un repère.
  const CENTRE = [165, 150];
  const RAYON = 128;
  const RAYON_ZONE = 146;           // la zone, à l'extérieur : l'orange ne la cache jamais

  function forme(nom, attributs, texte) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', nom);
    Object.entries(attributs).forEach(([cle, valeur]) => element.setAttribute(cle, valeur));
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  // Un morceau du demi-cercle, de 0 (à gauche) à 1 (à droite).
  function placer(part, rayon) {
    const angle = Math.PI * (1 - part);
    return [(CENTRE[0] + rayon * Math.cos(angle)).toFixed(1), (CENTRE[1] - rayon * Math.sin(angle)).toFixed(1)];
  }
  const tracer = (debut, fin, rayon = RAYON) => 'M' + placer(debut, rayon) + 'A' + rayon + ',' + rayon + ' 0 0 1 ' + placer(fin, rayon);

  const enPart = (valeur, maximum) => Math.min(1, Math.max(0, valeur / maximum));

  // besoin : { bas, haut }. repere : en kcal, dans la zone. sous : le mot sous le chiffre.
  function dessinerArc(kcal, sous, besoin, repere, animer) {
    const maximum = besoin.haut * MARGE;
    const svg = forme('svg', { class: 'arc' + (animer ? ' arc-anime' : ''), viewBox: '0 -8 330 184', 'aria-hidden': 'true' });
    const [cx, cy] = placer(enPart(repere, maximum), RAYON_ZONE);
    svg.append(forme('path', { class: 'arc-fond', d: tracer(0, 1) }),
      forme('path', { class: 'arc-zone', d: tracer(enPart(besoin.bas, maximum), enPart(besoin.haut, maximum), RAYON_ZONE) }),
      forme('circle', { class: 'arc-repere', cx, cy, r: 7 }));
    const part = enPart(kcal, maximum);
    if (part > 0) svg.append(forme('path', { class: 'arc-plein', d: tracer(0, Math.max(part, 0.002)), pathLength: 1 }));
    svg.append(forme('text', { class: 'arc-chiffre', x: CENTRE[0], y: 128 }, Math.round(kcal).toLocaleString('fr-FR')), forme('text', { class: 'arc-unite', x: CENTRE[0], y: 152 }, sous));
    return svg;
  }

  // zones : { proteines, glucides } en { bas, haut }, ou null sans profil : les chiffres seuls.
  function creerBarres(total, zones, besoin) {
    const ligne = creer('dl', 'barres');
    ligne.append(...['proteines', 'glucides', 'lipides'].map((n) => {
      const nom = Aliments.NOMS[n];
      const bloc = creer('div');
      bloc.append(creer('dt', '', nom.charAt(0).toUpperCase() + nom.slice(1)));
      const zone = zones && zones[n];
      if (besoin) {
        const maximum = zone ? zone.haut * MARGE : besoin.haut * PART_LIPIDES;
        const groupe = creer('dd', 'barre-groupe');
        groupe.setAttribute('aria-hidden', 'true');
        const barre = creer('span', 'barre-macro');
        if (zone) {
          const marque = creer('span', 'barre-zone');
          marque.style.left = enPart(zone.bas, maximum) * 100 + '%';
          marque.style.width = (enPart(zone.haut, maximum) - enPart(zone.bas, maximum)) * 100 + '%';
          groupe.append(marque);
        }
        const plein = creer('span', 'barre-pleine');
        plein.style.width = enPart(total[n].valeur, maximum) * 100 + '%';
        barre.append(plein);
        groupe.append(barre);
        bloc.append(groupe);
      }
      const valeur = creer('dd', 'barre-valeur', Aliments.ecrireTotal(total[n], n).replace('au moins ', '≥ '));
      if (total[n].inconnus.length && total[n].connus) valeur.setAttribute('aria-label', Aliments.ecrireTotal(total[n], n));
      bloc.append(valeur);
      return bloc;
    }));
    return ligne;
  }

  return { dessinerArc, creerBarres };
})();
