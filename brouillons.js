// Garde la saisie en cours, au cas où l'iPhone ferme l'appli avant « Enregistrer ».
const Brouillons = (() => {
  const NOMS = ['courir', 'manger', 'aliment'];
  const ECRANS = { aliment: 'manger' }; // les autres brouillons portent le nom de leur écran
  const cle = (nom) => 'foulee-brouillon-' + nom;

  function lire(nom) {
    try {
      const brouillon = JSON.parse(localStorage.getItem(cle(nom)));
      return brouillon && typeof brouillon === 'object' && brouillon.champs ? brouillon : null;
    } catch (erreur) {
      return null;
    }
  }

  function ecrire(nom, contenu) {
    try {
      localStorage.setItem(cle(nom), JSON.stringify({ ...contenu, date: Date.now() }));
    } catch (erreur) {
      // La saisie reste à l'écran : seul le filet de sécurité manque.
      console.error('Brouillon non enregistré :', erreur);
    }
  }

  function effacer(nom) {
    try {
      localStorage.removeItem(cle(nom));
    } catch (erreur) { /* rien à effacer */ }
  }

  // L'écran où une saisie a été interrompue le plus récemment, ou null.
  function dernierEcran() {
    const presents = NOMS.filter(lire).sort((a, b) => (lire(b).date || 0) - (lire(a).date || 0));
    return presents.length ? ECRANS[presents[0]] || presents[0] : null;
  }

  // Propose de reprendre ou d'effacer la saisie interrompue.
  function proposer(nom, zone, reprendre, apresEffacement) {
    zone.replaceChildren();
    zone.hidden = !lire(nom);
    if (zone.hidden) return;

    const boutonEffacer = Outils.creer('button', 'bouton-secondaire', 'Effacer');
    const boutonReprendre = Outils.creer('button', 'bouton-secondaire', 'Reprendre');
    boutonEffacer.type = boutonReprendre.type = 'button';
    const boutons = Outils.creer('div', 'boutons');
    boutons.append(boutonEffacer, boutonReprendre);
    zone.append(Outils.creer('p', '', 'Une saisie n\'a pas été enregistrée.'), boutons);

    boutonReprendre.addEventListener('click', () => reprendre(lire(nom)));
    boutonEffacer.addEventListener('click', () => {
      const brouillon = lire(nom);
      effacer(nom);
      zone.hidden = true;
      if (apresEffacement) apresEffacement(brouillon);
    });
  }

  // À demander avant d'ouvrir un autre formulaire, qui prendrait la place du brouillon.
  function peutCommencer(nom) {
    return !lire(nom) || confirm('Une saisie n\'a pas été enregistrée. L\'effacer et continuer ?');
  }

  return { lire, ecrire, effacer, dernierEcran, proposer, peutCommencer };
})();
