// Le mois en calendrier, dans Courir : un rond par jour couru, ou une icône par type d'activité dans « Tout ».
const Calendrier = (() => {
  const { creer } = Outils;
  const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const ROND = { base: 17, plus: 17, minimum: 24 }; // en pixels, avec la taille de texte normale

  const decalerMois = (mois, n) => {
    const [a, m] = mois.split('-').map(Number);
    const total = a * 12 + m - 1 + n;
    return Math.floor(total / 12) + '-' + String((total % 12) + 1).padStart(2, '0');
  };

  function listerMois(premier, dernier) {
    const liste = [];
    for (let m = dernier; m >= premier; m = decalerMois(m, -1)) liste.push(m);
    return liste;
  }

  const somme = (liste, nom) => liste.reduce((total, s) => total + (s[nom] || 0), 0);

  // L'allure moyenne tient compte des distances : temps total divisé par kilomètres, sur les courses qui ont les deux.
  function calculerAllure(sorties) {
    const completes = sorties.filter((s) => s.distanceKm && s.dureeSec);
    return Activites.formaterAllure(somme(completes, 'distanceKm'), somme(completes, 'dureeSec'));
  }

  function creerTotaux(sorties, tout) {
    const pluriel = sorties.length > 1 ? 's' : '';
    const totaux = tout
      ? [[String(sorties.length), 'activité' + pluriel], [somme(sorties, 'dureeSec') ? Activites.formaterHeures(somme(sorties, 'dureeSec')) : '–', 'en tout']]
      : [[somme(sorties, 'distanceKm').toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), 'km'],
        [String(sorties.length), 'course' + pluriel], [(calculerAllure(sorties) || '–').replace(' /km', ''), '/km']];
    const zone = creer('div', 'totaux');
    zone.append(...totaux.map(([valeur, unite]) => {
      const bloc = creer('p');
      bloc.append(creer('b', '', valeur), ' ', creer('span', '', unite));
      return bloc;
    }));
    return zone;
  }

  function decrire(s, tout) {
    return [tout ? Activites.nom(s.type) : '', s.distanceKm ? Activites.formaterDistance(s.distanceKm) : s.dureeSec ? Activites.formaterHeures(s.dureeSec) : '', s.douleur ? 'douleur' : ''].filter(Boolean).join(', ');
  }

  function creerJour(date, sorties, { tout, maximum, ouvrir }) {
    const numero = String(Number(date.slice(8)));
    const present = date === Outils.dateDuJour();
    const cellule = creer('li', present ? 'cal-present' : '');
    if (!sorties.length) {
      cellule.append(creer('span', 'cal-numero', numero));
      if (present) cellule.append(creer('span', 'cache', ', aujourd\'hui'));
      return cellule;
    }
    const bouton = creer('button', sorties.some((s) => s.douleur) ? 'cal-jour cal-douleur' : 'cal-jour');
    bouton.type = 'button';
    bouton.setAttribute('aria-label', Outils.formaterJour(date, true) + ' : ' + sorties.map((s) => decrire(s, tout) || 'sortie').join(' ; '));
    const rond = creer('span', 'cal-rond');
    if (tout) {
      const course = sorties.find((s) => Activites.estCourse(s.type));
      rond.classList.toggle('cal-autre', !course);
      rond.append(Icones.creer(Icones.pourActivite((course || sorties[0]).type)));
      bouton.append(creer('span', 'cal-numero', numero));
    } else {
      const taille = Math.max(ROND.minimum, ROND.base + ROND.plus * (maximum ? somme(sorties, 'distanceKm') / maximum : 0));
      rond.style.setProperty('--taille', taille.toFixed(1));
      rond.textContent = numero;
    }
    bouton.append(rond);
    if (sorties.length > 1) bouton.append(creer('span', 'cal-nombre', String(sorties.length)));
    bouton.addEventListener('click', () => ouvrir(date, sorties));
    cellule.append(bouton);
    return cellule;
  }

  function creerFleche(nom, icone, active, action) {
    const bouton = creer('button', 'bouton-icone');
    bouton.type = 'button';
    bouton.setAttribute('aria-label', nom);
    bouton.disabled = !active;
    bouton.append(Icones.creer(icone));
    bouton.addEventListener('click', action);
    return bouton;
  }

  // mois : « 2026-12 ». sorties : celles du mois. premier, dernier : les mois où l'on peut aller.
  function creerMois({ mois, premier, dernier, sorties, tout, changer, ouvrir }) {
    const carte = creer('section', 'carte calendrier' + (tout ? ' calendrier-tout' : ''));
    const debut = mois + '-01';
    const aller = (n) => {
      const nouveau = decalerMois(mois, n);
      if (nouveau >= premier && nouveau <= dernier) changer(nouveau);
    };

    // Le nom du mois est aussi une liste : on va loin en deux gestes.
    const choix = creer('select', 'mois-choix');
    choix.setAttribute('aria-label', 'Mois affiché');
    choix.append(...listerMois(premier, dernier).map((m) => new Option(Outils.formaterMois(m + '-01', true), m)));
    choix.value = mois;
    choix.addEventListener('change', () => changer(choix.value));
    const entete = creer('div', 'jour');
    entete.append(creerFleche('Mois précédent', 'precedent', mois > premier, () => aller(-1)), choix, creerFleche('Mois suivant', 'suivant', mois < dernier, () => aller(1)));

    const lettres = creer('div', 'cal cal-lettres');
    lettres.setAttribute('aria-hidden', 'true');
    lettres.append(...JOURS.map((j) => creer('span', '', j)));

    const parJour = new Map();
    sorties.forEach((s) => parJour.set(s.date, [...(parJour.get(s.date) || []), s]));
    const maximum = Math.max(0, ...[...parJour.values()].map((liste) => somme(liste, 'distanceKm')));
    const grille = creer('ol', 'cal');
    const fin = Outils.decalerDate(decalerMois(mois, 1) + '-01', -1);
    for (let date = debut; date <= fin; date = Outils.decalerDate(date, 1)) {
      grille.append(creerJour(date, parJour.get(date) || [], { tout, maximum, ouvrir }));
    }
    grille.firstChild.style.gridColumnStart = Outils.ecartJours(Outils.lundiDe(debut), debut) + 1;

    let depart = null;
    carte.addEventListener('touchstart', (event) => { depart = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
    carte.addEventListener('touchend', (event) => {
      if (!depart) return;
      const x = event.changedTouches[0].clientX - depart.clientX;
      const y = event.changedTouches[0].clientY - depart.clientY;
      depart = null;
      if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y)) aller(x > 0 ? -1 : 1);
    });

    carte.append(entete, creerTotaux(sorties, tout), lettres, grille);
    return carte;
  }

  return { creerMois };
})();
