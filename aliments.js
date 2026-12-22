// Les aliments : chercher dans la table, calculer, totaliser. Ces fonctions n'enregistrent et n'affichent rien.
//
// Une ligne d'un repas :
//   { id, source: 'ciqual' ou 'perso', ref, nom, grammes, pour100: [kcal, protéines, glucides, lipides, fibres] }
//   { id, source: 'calories', nom, kcal } pour un total écrit à la main.
//   « unite », en plus, si l'aliment est compté à la pièce : voir portions.js.
// Le nom et les valeurs sont une copie : une nouvelle table ne change pas les anciens repas.
// Une valeur inconnue est null, jamais zéro.
const Aliments = (() => {
  const NUTRIMENTS = ['kcal', 'proteines', 'glucides', 'lipides', 'fibres'];
  const NOMS = { kcal: 'calories', proteines: 'protéines', glucides: 'glucides', lipides: 'lipides', fibres: 'fibres' };
  const MOMENTS = { 'petit-dejeuner': 'Petit-déjeuner', dejeuner: 'Déjeuner', diner: 'Dîner', collation: 'Collation' };
  const GRAMMES_MAXIMUM = 5000;
  const KCAL_MAXIMUM = 10000;
  const LETTRES_MINIMUM = 2;
  const RESULTATS_MAXIMUM = 40;

  const existe = (v) => v !== null && v !== undefined;

  // --- Vérification ---

  const nombreEntre = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  const grammesValides = (v) => nombreEntre(v, 0, GRAMMES_MAXIMUM) && v > 0;
  const nomValide = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= 300;
  // La graisse pure fait 900 kcal pour 100 g.
  const pour100Valide = (p) => Array.isArray(p) && p.length === NUTRIMENTS.length
    && nombreEntre(p[0], 0, 950) && p.slice(1).every((v) => v === null || nombreEntre(v, 0, 101));

  function ligneValide(l) {
    if (typeof l !== 'object' || l === null || typeof l.id !== 'string' || !l.id || !nomValide(l.nom)) return false;
    if (l.source === 'calories') return nombreEntre(l.kcal, 0, KCAL_MAXIMUM);
    return ['ciqual', 'perso'].includes(l.source) && typeof l.ref === 'string' && l.ref !== ''
      && grammesValides(l.grammes) && pour100Valide(l.pour100) && Portions.uniteDeLigneValide(l.unite);
  }

  const lignesValides = (liste) => Array.isArray(liste) && liste.every(ligneValide) && new Set(liste.map((l) => l.id)).size === liste.length;
  const persoValide = (a) => typeof a === 'object' && a !== null && typeof a.id === 'string' && a.id !== '' && nomValide(a.nom) && pour100Valide(a.pour100);

  // « 150 » ou « 12,5 ». Renvoie null si le champ est vide, NaN s'il est mal rempli.
  function lireNombre(texte) {
    const t = texte.trim();
    if (!t) return null;
    return /^\d{1,5}([.,]\d{0,2})?$/.test(t) ? Number(t.replace(',', '.')) : NaN;
  }

  // --- Calculs ---

  // Toujours avec les valeurs exactes. Seul l'affichage arrondit.
  function calculer(ligne) {
    if (ligne.source === 'calories') return [ligne.kcal, null, null, null, null];
    return ligne.pour100.map((v) => (existe(v) ? v * ligne.grammes / 100 : null));
  }

  // Additionne des repas. Pour chaque valeur : { valeur, inconnus: [noms des aliments sans cette valeur] }.
  // « nonComptes » : les repas en photo ou en texte, sans rien pour compter les calories dans cette partie de la journée.
  function totaliser(repas) {
    const totaux = Object.fromEntries(NUTRIMENTS.map((n) => [n, { valeur: 0, inconnus: [], connus: 0 }]));
    const ajouter = (valeurs, nom) => NUTRIMENTS.forEach((n, i) => {
      if (existe(valeurs[i])) {
        totaux[n].valeur += valeurs[i];
        totaux[n].connus++;
      } else if (!totaux[n].inconnus.includes(nom)) totaux[n].inconnus.push(nom);
    });
    const partie = (r) => r.date + r.moment;
    const comptees = new Set();
    repas.forEach((r) => {
      const lignes = r.aliments || [];
      if (existe(r.calories)) ajouter([r.calories, null, null, null, null], r.texte.trim() || 'Repas en photo');
      lignes.forEach((l) => ajouter(calculer(l), l.nom));
      if (existe(r.calories) || lignes.length) comptees.add(partie(r));
    });
    totaux.nonComptes = repas.filter((r) => !comptees.has(partie(r))).length;
    totaux.vide = comptees.size === 0;
    return totaux;
  }

  const ecrireKcal = (v) => Math.round(v).toLocaleString('fr-FR') + ' kcal';
  const ecrireGrammes = (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: v < 9.95 ? 1 : 0 }) + ' g';
  const ecrirePoids = (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' g';

  // « 32 g », « au moins 32 g » ou « inconnu ».
  function ecrireTotal(total, nutriment) {
    if (!total.connus && total.inconnus.length) return 'inconnu';
    return (total.inconnus.length ? 'au moins ' : '') + (nutriment === 'kcal' ? ecrireKcal : ecrireGrammes)(total.valeur);
  }

  // Ce qui part à l'assistant : une décimale suffit.
  const arrondir = (v) => (existe(v) ? Math.round(v * 10) / 10 : null);

  // --- Noms ---

  // Sans accent, sans majuscule, sans ponctuation. « œuf » devient « oeuf ».
  const separer = (texte) => texte.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFC').split(/[^\p{L}\d]+/u).filter(Boolean);
  const sansAccent = (mot) => mot.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const auSingulier = (mot) => (mot.length > 3 ? mot.replace(/[sx]$/, '') : mot);

  // « Cru » ou « Cuit », d'après le nom. Vide si le nom ne le dit pas, ou dit les deux.
  function trouverCuisson(nom) {
    const mots = separer(nom).map(sansAccent);
    const cru = mots.some((m) => /^crue?s?$/.test(m));
    const cuit = mots.some((m) => /^(cuit|roti|grill|poel|bouilli|brais)(e|ee)?s?$/.test(m));
    return cru === cuit ? '' : cru ? 'Cru' : 'Cuit';
  }

  // Les boissons où 100 ml pèsent à peu près 100 g : eau, lait, café, thé, jus…
  function estBoisson(aliment) {
    const nom = separer(aliment.nom).map(sansAccent).join(' ');
    return (aliment.groupe === 'eaux et autres boissons' || /^lait /.test(nom)) && aliment.pour100[0] <= 100
      && !/eau de vie|poudre|moulu|feuille|sirop|concentre|gelifie|fermente|soluble|liqueur|caille|diluer|grain/.test(nom);
  }

  // --- Recherche ---

  // Ces mots ne disent pas qu'un aliment est compliqué : « Banane, chair sans peau, crue » reste une simple banane.
  const MOTS_NEUTRES = new Set(('a au aux avec cru crue crus crues cuit cuite cuits cuites chair d de des doux du en environ et four mg minimum robinet superieur l la le les '
    + 'moyen ajoute ajoutes aliment nature noyau ou par peau pepins pret boire roti rotie roties sans sel standard sucres uht viande').split(' '));
  const MOTS_COURANTS = new Set(['blanc', 'blanche', 'entier']);
  const EN_PLUS = { 'entrées et plats composés': 2, 'aliments infantiles': 4, 'produits sucrés': 0.4, 'glaces et sorbets': 1 };
  const A_CUIRE = ['produits céréaliers', 'viandes, oeufs, poissons'];
  const LEGUMES_A_CUIRE = /^(pomme de terre|patate|lentille|haricot|pois|feve|aubergine|courgette)/;
  const PAS_PRET = ['moulu', 'poudre', 'feuille', 'seche', 'sechee', 'sec', 'lyophilise']; // rarement mangé tel quel

  // Prépare un aliment une seule fois : la recherche est ensuite immédiate.
  function preparer(source, ref, nom, groupe, pour100) {
    const accentues = separer(nom);
    const mots = accentues.map(sansAccent);
    // Sans les parenthèses, ni les autres noms du même aliment (« Yaourt ou lait fermenté »).
    const simple = nom.replace(/\([^)]*\)/g, ' ').replace(/ ou [^,]*/g, ' ');
    const tete = separer(simple.split(',')[0]).map(sansAccent);
    const poids = new Map();
    separer(simple).map(sansAccent).forEach((m) => {
      if (!MOTS_NEUTRES.has(m) && !/^\d+$/.test(m)) poids.set(m, tete.includes(m) && MOTS_COURANTS.has(m) ? 0.3 : 0.6);
    });
    const cuisson = trouverCuisson(nom);
    let malus = EN_PLUS[groupe] || 0;
    if (cuisson === 'Cru' && (A_CUIRE.includes(groupe) || LEGUMES_A_CUIRE.test(mots.join(' ')))) malus += 0.7;
    if (PAS_PRET.some((m) => mots.includes(m))) malus += 1;
    if (mots.includes('preemballe') || mots.includes('preemballes') || mots.includes('preemballee') || mots.includes('preemballees')) malus += 0.3;
    return { cle: source + ':' + ref, source, ref, nom, groupe, pour100, cuisson, mots, accentues, poids, malus };
  }

  const preparerTable = (table) => table.aliments.map(([code, nom, groupe, ...pour100]) => preparer('ciqual', String(code), nom, table.groupes[groupe], pour100));
  const preparerPerso = (liste) => liste.map((a) => preparer('perso', a.id, a.nom, 'perso', a.pour100));

  // Plus la note est basse, plus l'aliment est proche de ce qui est cherché. null : il ne correspond pas.
  function noter(aliment, cherches) {
    let note = aliment.malus;
    const places = [];
    const trouves = new Set();
    for (const { mot, accentue } of cherches) {
      let meilleure = Infinity;
      let position = -1;
      for (let i = 0; i < aliment.mots.length; i++) {
        const m = aliment.mots[i];
        let n = Infinity;
        if (m === mot) n = 0;
        else if (auSingulier(m) === auSingulier(mot)) n = 0.8; // « pates » : les pâtes avant le pâté
        else if (m.startsWith(mot)) n = 1;
        else if (mot.length > 3 && m.startsWith(auSingulier(mot))) n = 1.5;
        // « pâtes » avec son accent ne veut pas dire « pâté ».
        if (n < Infinity && accentue !== mot && !aliment.accentues[i].startsWith(auSingulier(accentue))) n += 3;
        if (n < meilleure) { meilleure = n; position = i; }
      }
      if (position < 0) return null;
      note += meilleure;
      places.push(position);
      trouves.add(aliment.mots[position]);
    }
    const place = Math.min(...places);
    if (place) note += 2 + Math.min(place, 4) * 0.5;
    if (places[0] !== place) note += 1; // « huile olive » : l'huile avant les olives
    aliment.poids.forEach((poids, mot) => { if (!trouves.has(mot)) note += poids; });
    return note;
  }

  // « habitudes » : voir trouverHabitudes. Un aliment déjà mangé remonte un peu.
  function chercher(aliments, texte, habitudes) {
    const cherches = separer(texte).map((accentue) => ({ mot: sansAccent(accentue), accentue }));
    if (cherches.reduce((n, c) => n + c.mot.length, 0) < LETTRES_MINIMUM) return [];
    const resultats = [];
    aliments.forEach((aliment) => {
      let note = noter(aliment, cherches);
      if (note === null) return;
      const habitude = habitudes && habitudes.get(aliment.cle);
      if (habitude) note -= Math.min(2, 0.5 + habitude.nombre * 0.25);
      if (aliment.source === 'perso') note -= 1;
      resultats.push({ aliment, note });
    });
    return resultats.sort((a, b) => a.note - b.note || a.aliment.nom.length - b.aliment.nom.length || (a.aliment.nom < b.aliment.nom ? -1 : 1))
      .slice(0, RESULTATS_MAXIMUM).map((r) => r.aliment);
  }

  // Pour chaque aliment déjà mangé : combien de fois, la dernière fois, et le dernier poids.
  function trouverHabitudes(repas) {
    const habitudes = new Map();
    repas.forEach((r) => (r.aliments || []).forEach((ligne, i) => {
      if (ligne.source === 'calories') return;
      const cle = ligne.source + ':' + ligne.ref;
      const quand = r.date + (r.creeLe || r.heure) + String(i).padStart(3, '0');
      const h = habitudes.get(cle) || { nombre: 0, quand: '', ligne: null };
      h.nombre++;
      if (quand > h.quand) { h.quand = quand; h.ligne = ligne; }
      habitudes.set(cle, h);
    }));
    return habitudes;
  }

  // D'abord les plus récents, puis les plus utilisés parmi les autres.
  function proposerHabitudes(habitudes, recents, frequents) {
    const tous = [...habitudes.entries()].sort((a, b) => (a[1].quand < b[1].quand ? 1 : -1));
    const suite = tous.slice(recents).sort((a, b) => b[1].nombre - a[1].nombre);
    return [...tous.slice(0, recents), ...suite.slice(0, frequents)].map(([cle, h]) => ({ cle, ...h }));
  }

  // --- La table ---

  let table = null;

  // Lue seulement quand on ouvre Manger. Sans internet, le téléphone utilise sa copie.
  function charger() {
    if (!table) {
      table = fetch('aliments.json').then((reponse) => {
        if (!reponse.ok) throw new Error();
        return reponse.json();
      }).then((contenu) => ({ ...contenu, aliments: preparerTable(contenu) }));
      table.catch(() => { table = null; }); // un prochain essai reste possible
    }
    return table;
  }

  return {
    NUTRIMENTS, NOMS, MOMENTS, GRAMMES_MAXIMUM, KCAL_MAXIMUM, LETTRES_MINIMUM,
    lignesValides, persoValide, pour100Valide, grammesValides, lireNombre,
    calculer, totaliser, arrondir, ecrireKcal, ecrireGrammes, ecrirePoids, ecrireTotal,
    trouverCuisson, estBoisson, preparerTable, preparerPerso, chercher, trouverHabitudes, proposerHabitudes, charger
  };
})();
