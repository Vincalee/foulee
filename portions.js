// Compter en unités : « 2 œufs », « ½ banane », « 1 cuillère à soupe ». Ces fonctions n'enregistrent et n'affichent rien.
//
// portions.json donne le poids moyen des unités courantes. Vincent peut corriger un poids ou créer une unité :
//   { id: 'oeuf', nom, pluriel, grammes }                 corrige l'unité « oeuf » du fichier, pour tous les œufs
//   { id: '…', cle: 'ciqual:9104', nom, pluriel, grammes } crée une unité pour un seul aliment
// Dans un repas, une ligne garde une copie : unite: { id, nom, pluriel, nombre }. Le calcul se fait toujours avec les grammes.
//   unite absente : ligne d'avant les unités. unite à null : Vincent a choisi les grammes.
const Portions = (() => {
  const NOMBRE_MAXIMUM = 500;
  const FRACTIONS = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

  // --- Vérification ---

  const texteValide = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= 100;
  const nombreValide = (v) => Number.isFinite(v) && v > 0 && v <= NOMBRE_MAXIMUM;
  const estObjet = (v) => typeof v === 'object' && v !== null;

  // L'unité d'une ligne de repas.
  const uniteDeLigneValide = (u) => u === undefined || u === null
    || (estObjet(u) && texteValide(u.id) && texteValide(u.nom) && texteValide(u.pluriel) && nombreValide(u.nombre));

  // Une unité réglée par Vincent.
  const persoValide = (u) => estObjet(u) && texteValide(u.id) && texteValide(u.nom) && texteValide(u.pluriel)
    && Aliments.grammesValides(u.grammes) && (u.cle === undefined || texteValide(u.cle));

  // --- Écriture ---

  // « ½ », « 2 », « 1 ½ », « 1,3 »
  function ecrireNombre(nombre) {
    const entier = Math.floor(nombre);
    const fraction = FRACTIONS[nombre - entier];
    if (fraction) return (entier ? entier + ' ' : '') + fraction;
    return nombre.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  }

  // En français, le pluriel commence à deux.
  const ecrireQuantite = (unite) => ecrireNombre(unite.nombre) + ' ' + (unite.nombre >= 2 ? unite.pluriel : unite.nom);

  // « 2 œufs · 100 g » ou « 100 g »
  const ecrireLigne = (ligne) => (ligne.unite ? ecrireQuantite(ligne.unite) + ' · ' : '') + Aliments.ecrirePoids(ligne.grammes);

  // « tranche fine » donne « tranches fines », « pot de yaourt » donne « pots de yaourt ».
  function mettreAuPluriel(nom) {
    const mots = nom.trim().split(/\s+/);
    const fin = mots.findIndex((m, i) => i && (/^(de|du|des|à|au|aux|en|avec|sans|pour|et)$/i.test(m) || /^d['’]/i.test(m) || m.startsWith('(')));
    return mots.map((m, i) => {
      if ((fin > 0 && i >= fin) || /[sxz]$/i.test(m) || !/\p{L}$/u.test(m)) return m;
      return m + (/(eau|eu)$/i.test(m) ? 'x' : 's');
    }).join(' ');
  }

  // Le bouton « plus » compte en entiers. Le bouton « moins » descend jusqu'à une demie.
  const ajouterUn = (n) => (n < 1 ? 1 : Math.min(NOMBRE_MAXIMUM, n + 1));
  const enleverUn = (n) => (n > 1 ? Math.max(0.5, n - 1) : 0.5);
  // Tant que le « 1 » affiché au départ n'a pas été touché, « ½ » veut dire une moitié.
  const changerDemi = (n, touche) => (n === 1 && !touche ? 0.5 : n % 1 === 0.5 ? (n === 0.5 ? 1 : n - 0.5) : Math.floor(n) + 0.5);

  const calculerGrammes = (unite, nombre) => Math.round(unite.grammes * nombre * 100) / 100;

  // --- Unités d'un aliment ---

  let parCode = new Map();

  function preparer(fichier) {
    parCode = new Map();
    fichier.familles.forEach((famille) => {
      const unites = famille.unites.map(([id, taille, nom, pluriel, grammes, source]) => ({
        id, taille, nom, pluriel, grammes, source, partie: famille.partie, defaut: id === famille.defaut
      }));
      famille.codes.forEach((code) => parCode.set('ciqual:' + code, unites));
    });
  }

  // Les unités possibles, avec les réglages de Vincent. « ligne » : l'aliment à corriger, dont l'unité a pu disparaître depuis.
  function trouver(cle, perso, ligne) {
    const creees = perso.filter((u) => u.cle === cle).map((u) => ({ ...u, taille: u.nom, source: 'creee', partie: '', defaut: true }));
    const connues = (parCode.get(cle) || []).map((u) => {
      const corrigee = perso.find((p) => p.id === u.id && p.cle === undefined);
      return corrigee ? { ...u, grammes: corrigee.grammes, moyenne: u.grammes, source: 'corrigee' } : u;
    });
    const unites = [...creees, ...connues];
    if (ligne && ligne.unite && !unites.some((u) => u.id === ligne.unite.id)) {
      const { id, nom, pluriel, nombre } = ligne.unite;
      unites.push({ id, nom, pluriel, taille: nom, grammes: ligne.grammes / nombre, source: 'ancienne', partie: '', defaut: false });
    }
    return unites;
  }

  const choisirDefaut = (unites) => unites.find((u) => u.defaut) || unites[0] || null;

  // Pâtes, riz, semoule… : le poids change beaucoup à la cuisson.
  function rappelerPesee(aliment) {
    const debut = aliment.nom.toLowerCase();
    if (!/^(pâtes|riz|semoule|boulgour|quinoa|lentille|blé|nouilles)/.test(debut) || /soufflé|au lait|farcies/.test(debut)) return '';
    const cuisson = Aliments.trouverCuisson(aliment.nom);
    if (cuisson === 'Cuit') return 'Cette ligne vaut pour un aliment pesé après cuisson. Pesé avant ? Choisis la ligne « Cru » ou « sèche ».';
    if (cuisson === 'Cru' || /sèche/.test(debut)) return 'Cette ligne vaut pour un aliment pesé avant cuisson. Pesé après ? Choisis la ligne « Cuit ».';
    return '';
  }

  // Lu avec la table des aliments. Sans ce fichier, on compte en grammes.
  let lecture = null;
  function charger() {
    if (!lecture) {
      lecture = fetch('portions.json').then((reponse) => {
        if (!reponse.ok) throw new Error();
        return reponse.json();
      }).then((fichier) => { preparer(fichier); return fichier; });
      lecture.catch(() => { lecture = null; });
    }
    return lecture;
  }

  return {
    NOMBRE_MAXIMUM, uniteDeLigneValide, persoValide, nombreValide, ecrireNombre, ecrireQuantite, ecrireLigne, mettreAuPluriel,
    ajouterUn, enleverUn, changerDemi, calculerGrammes, trouver, choisirDefaut, rappelerPesee, charger
  };
})();
