// Changer les aliments d'une liste de repas. Ces fonctions renvoient une nouvelle liste, sans rien enregistrer.
// Les aliments d'une partie de la journée sont réunis dans un seul repas. Les photos et les notes ont chacune le leur.
const Repas = (() => {
  const HEURES_HABITUELLES = { 'petit-dejeuner': '08:00', dejeuner: '12:30', diner: '19:30', collation: '16:00' };

  const nouvelId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const maintenant = () => new Date().toISOString();

  function momentSelonHeure(heure) {
    const h = Number(heure.slice(0, 2));
    if (h >= 5 && h < 11) return 'petit-dejeuner';
    if (h >= 11 && h < 15) return 'dejeuner';
    if (h >= 18 && h < 23) return 'diner';
    return 'collation';
  }

  // L'heure du téléphone si elle va avec le repas, sinon une heure habituelle.
  function heurePour(date, moment) {
    const heure = Outils.heureActuelle();
    return date === Outils.dateDuJour() && momentSelonHeure(heure) === moment ? heure : HEURES_HABITUELLES[moment];
  }

  const dansPartie = (liste, date, moment) => liste.filter((r) => r.date === date && r.moment === moment);

  function ajouterLignes(liste, date, moment, lignes) {
    if (!lignes.length) return liste;
    const cible = dansPartie(liste, date, moment).find((r) => r.aliments);
    if (cible) return liste.map((r) => (r === cible ? { ...r, aliments: [...r.aliments, ...lignes], modifieLe: maintenant() } : r));
    return [...liste, {
      id: Stockage.nouvelIdentifiant(), date, moment, heure: heurePour(date, moment), texte: '', aliments: lignes, creeLe: maintenant(), modifieLe: maintenant()
    }];
  }

  // Avec « nouvelle » à null, la ligne est supprimée. Un repas qui n'a plus rien disparaît.
  function changerLigne(liste, repasId, ligneId, nouvelle) {
    return liste.map((r) => {
      if (r.id !== repasId) return r;
      const aliments = nouvelle ? r.aliments.map((l) => (l.id === ligneId ? nouvelle : l)) : r.aliments.filter((l) => l.id !== ligneId);
      return { ...r, aliments, modifieLe: maintenant() };
    }).filter((r) => r.id !== repasId || r.aliments.length || r.texte || r.photoId || r.calories);
  }

  function deplacerLigne(liste, repasId, ligneId, nouvelle, moment) {
    const repas = liste.find((r) => r.id === repasId);
    if (!repas || repas.moment === moment) return changerLigne(liste, repasId, ligneId, nouvelle);
    return ajouterLignes(changerLigne(liste, repasId, ligneId, null), repas.date, moment, [nouvelle]);
  }

  // Une copie des lignes, pour un autre jour ou un favori. Un ancien repas compté à la main devient une ligne « calories ».
  function copierLignes(repas) {
    return repas.flatMap((r) => [
      ...(r.calories ? [{ source: 'calories', nom: r.texte.trim().slice(0, 100) || 'Repas en photo', kcal: r.calories }] : []),
      ...(r.aliments || [])
    ]).map((l) => ({ ...l, id: nouvelId() }));
  }

  return { nouvelId, momentSelonHeure, heurePour, dansPartie, ajouterLignes, changerLigne, deplacerLigne, copierLignes };
})();
