// Toutes les icônes de Foulée, au trait, dans une grille de 24 x 24.
// Dans index.html, <span data-icone="plus"></span> reçoit l'icône du même nom.
const Icones = (() => {
  const DESSINS = {
    // Navigation et gestes
    aujourdhui: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    courir: '<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2 1.5M9.500 3.500h5"/>',
    manger: '<path d="M7 3.5v6a2 2 0 0 0 4 0v-6M9 11.500V20.500M17 20.500v-17c-2.500 1-3.500 4-3.500 7.500H17"/>',
    progres: '<path d="M4 17l5.500-5.500 3.500 3.500L20 8M15 8h5v5"/>',
    reglages: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.18-2.8l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.18l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.91 10H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    suivant: '<path d="M9 5l7 7-7 7"/>',
    precedent: '<path d="M15 5l-7 7 7 7"/>',
    bas: '<path d="M5 9l7 7 7-7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
    points: '<path d="M5.500 12v.1M12 12v.1M18.500 12v.1"/>',
    actualiser: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4v5h-5"/>',

    // États
    coche: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    moins: '<path d="M6 12h12"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    alerte: '<path d="M12 4 3 19.500h18z"/><path d="M12 10v4.500M12 17v.1"/>',
    question: '<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.200-1.500 2.300M12 18v.1"/>',
    bulle: '<path d="M4 5.500h16v10.500H11l-4 3.500V16H4z"/>',
    drapeau: '<path d="M6 21V4M6 5h12l-2.500 4L18 13H6"/>',

    // Corps
    lune: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    coeur: '<path d="M12 20s-7.5-4.600-7.500-10A4.300 4.300 0 0 1 12 7.400 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',
    eclair: '<path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z"/>',
    corps: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>',
    'visage-1': '<circle cx="12" cy="12" r="9"/><path d="M8 9.500l2 1M16 9.500l-2 1M8.300 16.800c1.800-2.600 5.600-2.600 7.400 0"/>',
    'visage-2': '<circle cx="12" cy="12" r="9"/><path d="M9 9.800v.1M15 9.800v.1M8.800 16c1.700-1.400 4.700-1.400 6.400 0"/>',
    'visage-3': '<circle cx="12" cy="12" r="9"/><path d="M9 9.800v.1M15 9.800v.1M8.800 15.300h6.400"/>',
    'visage-4': '<circle cx="12" cy="12" r="9"/><path d="M9 9.800v.1M15 9.800v.1M8.800 14.500c1.700 1.500 4.700 1.500 6.400 0"/>',
    'visage-5': '<circle cx="12" cy="12" r="9"/><path d="M9 9.500v.1M15 9.500v.1M7.800 13.500h8.400c-.4 4.800-8 4.800-8.400 0z"/>',

    // Sports
    chaussure: '<path d="M4 17c3 1.500 13 1.500 16 .5.600-2.500-1-3.700-3.500-4.500S12 10 11 7L5.500 8.500C4.500 11 4 14 4 17z"/><path d="M9.500 10.500l2-1M11 13l1.800-1.200"/>',
    route: '<path d="M7 20 10 4M17 20 14 4M12 6v2M12 11v2M12 16v2"/>',
    haltere: '<path d="M4 9.500v5M7 7v10M17 7v10M20 9.500v5M7 12h10"/>',
    marche: '<path d="M8.500 4c1.700 0 2.500 1.700 2.500 4 0 1.500-.5 2.500-.5 4H7c0-1.500-1-2.700-1-4.500C6 5.500 7 4 8.500 4zM7 14.500h3.500c0 3-3.500 3-3.500 0zM15.500 8c-1.700 0-2.500 1.700-2.500 4 0 1.500.5 2.500.5 4H17c0-1.500 1-2.700 1-4.500C18 9.500 17 8 15.500 8zM13.500 18.500H17c0 3-3.500 3-3.500 0z"/>',
    montagne: '<path d="M3 19 9.500 7l4 7 2-3.500L21 19z"/>',
    velo: '<circle cx="6.500" cy="16" r="3.500"/><circle cx="17.500" cy="16" r="3.500"/><path d="M6.500 16 10 9h5l2.500 7M10 9l3 7H6.500M9 7h2M15 9l-.7-2.500h2.200"/>',
    vagues: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
    activite: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',

    // Repas
    'petit-dejeuner': '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.500h1.500a2.500 2.500 0 0 1 0 5H16M8 3.500v2.500M12.500 3.500v2.500"/>',
    dejeuner: '<path d="M3.500 11.500h17a8.500 8.500 0 0 1-17 0zM8 8c0-2 2-2 2-4M13.500 8c0-2 2-2 2-4"/>',
    diner: '<path d="M4 18h16M6.500 18a5.500 5.500 0 0 1 11 0M12 12.500V11M12 8.500A2 2 0 1 0 12 8.400"/>',
    collation: '<path d="M12 8c-2-1.500-7-1.200-7 4.500 0 4 3 7.500 5 7.500 1 0 1.300-.5 2-.5s1 .5 2 .5c2 0 5-3.500 5-7.500C19 6.800 14 6.500 12 8zM12 8c0-2 1-3.800 3-4.200"/>'
  };

  const GENRES = { footing: 'chaussure', qualite: 'eclair', longue: 'route', test: 'courir', course: 'drapeau', renfo: 'haltere', gainage: 'haltere', velo: 'velo' };

  // « nom » : lu par VoiceOver. Sans nom, l'icône est décorative et VoiceOver l'ignore.
  function creer(icone, nom) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icone icone-' + icone);
    if (nom) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', nom);
    } else svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = DESSINS[icone]; // seulement les dessins de ce fichier
    return svg;
  }

  // L'icône d'une activité Garmin, d'après son type.
  function pourActivite(type) {
    if (Activites.estCourse(type)) return 'chaussure';
    if (/hiking|rucking|snow_?shoe|mountaineering|climbing/.test(type)) return 'montagne';
    if (/walking/.test(type)) return 'marche';
    if (Activites.estVelo(type)) return 'velo';
    if (/swimming|rowing|paddl|surf|kayak/.test(type)) return 'vagues';
    if (/strength|fitness|cardio|hiit|pilates|yoga|mobility/.test(type)) return 'haltere';
    return 'activite';
  }

  document.querySelectorAll('[data-icone]').forEach((place) => place.prepend(creer(place.dataset.icone)));

  return { DESSINS, GENRES, creer, pourActivite };
})();
