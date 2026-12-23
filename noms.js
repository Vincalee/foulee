// Les noms courts des aliments, pour l'affichage seulement : « Banane crue » au lieu de « Banane, chair sans peau, crue ».
// Le nom officiel reste dans les données, dans la fiche de l'aliment et dans la recherche.
const Noms = (() => {
  const LONGUEUR = 34; // au-delà, on n'ajoute plus de précision. La cuisson et la première précision, elles, restent toujours.
  const PREMIERE = 28; //   sauf si cette première est très longue

  // Des aliments courants, dont le nom officiel se raccourcit mal tout seul.
  const EXCEPTIONS = {
    // « pasteurisé ou cru » : on ne sait pas, donc on n'écrit pas « cru ».
    'Camembert, sans précision sur le type de lait (pasteurisé ou cru)': 'Camembert',
    'Crottin de chèvre, sans précision sur le type de lait - pasteurisé ou cru -': 'Crottin de chèvre',
    'Banane, chair sans peau, crue': 'Banane',
    'Banane, chair sans peau, sèche': 'Banane séchée',
    'Orange, chair sans peau, sans pépins, crue': 'Orange',
    'Kiwi, chair sans peau, avec pépins, cru': 'Kiwi',
    'Clémentine ou mandarine, chair sans peau, sans pépins, crue': 'Clémentine',
    'Avocat, chair sans peau, sans noyau, cru': 'Avocat',
    'Thon, au naturel, appertisé, égoutté': 'Thon au naturel',
    'Olive verte, en saumure, égouttée': 'Olives vertes',
    'Olive noire, en saumure, égouttée': 'Olives noires',
    'Olive noire, à l\'huile (à la grecque)': 'Olives noires à l\'huile',
    'Oeuf, blanc (blanc d\'oeuf), cuit': 'Blanc d\'œuf cuit',
    'Oeuf, blanc (blanc d\'oeuf), cru': 'Blanc d\'œuf cru',
    'Oeuf, jaune (jaune d\'oeuf), cuit': 'Jaune d\'œuf cuit',
    'Oeuf, jaune (jaune d\'oeuf), cru': 'Jaune d\'œuf cru',
    'Pâtes sèches, standard, crues': 'Pâtes crues',
    'Pâtes sèches, standard, cuites, sans sel ajouté': 'Pâtes cuites',
    'Beurre à 80% MG minimum, doux': 'Beurre doux',
    'Beurre à 80% MG, demi-sel': 'Beurre demi-sel',
    'Beurre de cacahuète ou pâte d\'arachide': 'Beurre de cacahuète',
    'Emmental ou emmenthal, râpé': 'Emmental râpé',
    'Pain blanc (par ex. : baguette, boule…)': 'Pain blanc',
    'Eau minérale (aliment moyen)': 'Eau minérale'
  };

  // Ces précisions n'aident pas à reconnaître un aliment dans une journée.
  const INUTILES = [
    /^(chair|viande|cerneau|graine)?( ?(sans|et|avec) (la )?(peau|noyau|pépins?))*$/, /^aliment/, /^préemballé/, /^sans précision/, /^sans sel ajouté/,
    /^(très |non )?(faiblement|moyennement) minéralisé/, /^embouteil/, /^(non )?enrichi/, /^prête?s? à boire/, /^(non )?instantané/, /^standard$/,
    /^rayon /, /^UHT$/, /^nature$/, /^(non )?égoutté/, /^surgelé/, /^élevage$/, /^tablette$/, /^prélevé/, /^en saumure$/, /^vente à emporter$/,
    /^semi-conserve$/, /^artisanal/, /^riche en sels/, /^plate$/, /^pasteurisé$/, /^tout type/, /^de restauration/, /^supérieur$/, /^fraîche?s?$/, /^frais$/
  ];

  // La cuisson garde ses mots, sans doublon : « rôtie/cuite au four » devient « cuite au four ».
  const CUISSONS = [
    [/(?:rôti|bouilli|braisé|sauté)e?s?\/(cuite?s?)/, '$1'],
    [/(grillé|sauté)(e?s?)\/poêlée?s?/, 'grillé$2'],
    [/^(?:viande|chair)(?: sans peau)? ((?:cuit|rôti|bouilli)e?s? )/, '$1']
  ];
  const estCuisson = (partie) => Aliments.trouverCuisson(partie) !== '';

  // Celles-ci se lisent bien juste après le nom. Les autres prennent une virgule.
  const SANS_VIRGULE = /^(crue?s?|cuite?s?|rôti|grillé|poêlé|bouilli|braisé|en boîte|à |au |aux |sans |avec |\d|non |sucré|salé|fumé|doux|douce|demi|entier|entière|écrémé|râpé|allégé|aromatisé|séché|sèche?s?|secs?$|noire?s?|verte?s?|blanche?s?|moulu|gazeuse|pur )/i;

  const sansMatiereGrasse = (texte) => texte.replace(/(\d)\s?% (MG|de matière grasse)( minimum)?/, '$1 %');

  function simplifier(partie) {
    if (/^appertisé/.test(partie)) return 'en boîte';
    if (estCuisson(partie)) {
      return CUISSONS.reduce((texte, regle) => texte.replace(...regle), sansMatiereGrasse(partie));
    }
    return sansMatiereGrasse(partie).replace(/^environ /, '').replace(/ environ$/, '');
  }

  function raccourcir(nom) {
    if (Object.hasOwn(EXCEPTIONS, nom)) return EXCEPTIONS[nom];
    const parties = nom.replace(/\s*\([^)]*\)/g, '').split(/,\s*(?!\d)/).map((p) => p.trim()).filter(Boolean);
    if (!parties.length) return nom;
    // « Huile ou graisse de coco » : « Huile de coco ». « Yaourt ou lait fermenté » : « Yaourt ».
    let court = sansMatiereGrasse(parties[0]).replace(/^Biscuit ou cracker/, 'Biscuit').replace(/^Fromage frais type petit suisse/, 'Petit suisse').replace(/^(\S+) ou \S+ (d[eu]s? |d')/, '$1 $2').replace(/ ou .*$/, '');
    const ajouter = (partie) => { court += (SANS_VIRGULE.test(partie) ? ' ' : ', ') + partie; };
    const suite = parties.slice(1).filter((p) => estCuisson(p) || !INUTILES.some((modele) => modele.test(p)));
    let reste = suite.filter(estCuisson).reduce((n, p) => n + simplifier(p).length + 2, 0);
    const premiere = suite.find((p) => !estCuisson(p));
    let complet = true; // une précision trop longue est retirée, et celles qui la suivent aussi
    suite.forEach((p) => {
      const partie = simplifier(p);
      if (estCuisson(p)) {
        ajouter(partie);
        reste -= partie.length + 2;
      } else {
        complet = complet && (court.length + reste + partie.length + 2 <= LONGUEUR || (p === premiere && partie.length <= PREMIERE));
        if (complet) ajouter(partie);
      }
    });
    // La cuisson était peut-être dans une partie retirée, comme une parenthèse.
    const cuisson = Aliments.trouverCuisson(nom);
    if (cuisson && !estCuisson(court)) court += ', ' + cuisson.toLowerCase();
    return court.replace(/Oeuf/g, 'Œuf').replace(/oeuf/g, 'œuf').replace(/Boeuf/g, 'Bœuf').replace(/boeuf/g, 'bœuf');
  }

  const connus = new Map();

  // Les aliments créés par Vincent gardent le nom qu'il a choisi.
  function ecrire({ source, nom }) {
    if (source !== 'ciqual') return nom;
    if (!connus.has(nom)) connus.set(nom, raccourcir(nom));
    return connus.get(nom);
  }

  return { EXCEPTIONS, ecrire };
})();
