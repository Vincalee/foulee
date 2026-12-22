// Les objectifs : vérifier, nommer, choisir le principal, terminer.
// Ces fonctions ne lisent et n'enregistrent rien : elles renvoient une nouvelle liste. L'affichage est dans objectifs-ecran.js.
//
// Une course :  { id, genre: 'course', nom, distanceKm, date, dateConfirmee, tempsViseSec, tempsIdealSec, principal, termine }
// Une allure :  { id, genre: 'allure', allureSec (par km), fc, date (facultative), principal, termine }
// termine : absent, ou { le, issue ('courue', 'non-courue' ou 'atteint'), tempsSec, sortieId }
const Objectifs = (() => {
  const DISTANCES = { 5: '5 km', 10: '10 km', 21.0975: 'semi', 42.195: 'marathon' };
  const ECART_DISTANCE = 0.01; // 1 % : 21,1 km est un semi
  const ISSUES = ['courue', 'non-courue', 'atteint'];

  const absent = (v) => v === null || v === undefined;
  const entierEntre = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const memeDistance = (a, b) => Math.abs(a - b) <= Math.max(a, b) * ECART_DISTANCE;

  function dateValide(texte) {
    if (typeof texte !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false;
    const d = new Date(texte + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texte;
  }

  // --- Vérifier ---

  function termineValide(t) {
    return typeof t === 'object' && !Array.isArray(t)
      && dateValide(t.le) && ISSUES.includes(t.issue)
      && (absent(t.tempsSec) || entierEntre(t.tempsSec, 1, 1000000))
      && (absent(t.sortieId) || (typeof t.sortieId === 'string' && t.sortieId !== ''));
  }

  function estValide(o) {
    if (typeof o !== 'object' || o === null || typeof o.id !== 'string' || !o.id) return false;
    if (typeof o.principal !== 'boolean' || (!absent(o.termine) && (!termineValide(o.termine) || o.principal))) return false;
    if (o.genre === 'allure') {
      return entierEntre(o.allureSec, 120, 1200) && entierEntre(o.fc, 80, 220) && (absent(o.date) || dateValide(o.date));
    }
    const temps = (v) => absent(v) || entierEntre(v, 60, 1000000);
    return o.genre === 'course'
      && typeof o.nom === 'string' && o.nom.trim() !== '' && o.nom.length <= 200
      && Number.isFinite(o.distanceKm) && o.distanceKm > 0 && o.distanceKm <= 1000
      && dateValide(o.date) && typeof o.dateConfirmee === 'boolean'
      && temps(o.tempsViseSec) && temps(o.tempsIdealSec);
  }

  const enCours = (liste, genre) => liste.filter((o) => !o.termine && (!genre || o.genre === genre));
  const principal = (liste, genre) => enCours(liste, genre).find((o) => o.principal) || null;

  function listeValide(liste) {
    return Array.isArray(liste) && liste.every(estValide)
      && new Set(liste.map((o) => o.id)).size === liste.length
      && ['course', 'allure'].every((genre) => liste.filter((o) => o.genre === genre && o.principal).length <= 1);
  }

  // --- Nommer ---

  function nommerDistance(km) {
    const connue = Object.keys(DISTANCES).find((d) => memeDistance(Number(d), km));
    return connue ? DISTANCES[connue] : Plan.formaterKm(km);
  }

  function nommer(o) {
    return o.genre === 'course' ? o.nom : Activites.formaterAllure(1, o.allureSec) + ' à ' + o.fc + ' bpm';
  }

  // --- Changer la liste ---

  // Le premier objectif d'un genre devient le principal. Ensuite, c'est un choix.
  function enregistrer(liste, objectif) {
    const autres = liste.filter((o) => o.id !== objectif.id);
    const seul = !objectif.termine && !principal(autres, objectif.genre);
    const complet = { ...objectif, principal: seul || Boolean(objectif.principal) };
    return liste.some((o) => o.id === objectif.id) ? liste.map((o) => (o.id === objectif.id ? complet : o)) : [...liste, complet];
  }

  function trouver(liste, id) {
    const objectif = liste.find((o) => o.id === id);
    if (!objectif) throw new Error('Cet objectif n\'existe plus.');
    return objectif;
  }

  function choisirPrincipal(liste, id) {
    const { genre } = trouver(liste, id);
    return liste.map((o) => (o.genre === genre ? { ...o, principal: o.id === id } : o));
  }

  function terminer(liste, id, termine) {
    trouver(liste, id);
    return liste.map((o) => (o.id === id ? { ...o, principal: false, termine } : o));
  }

  const reprendre = (liste, id) => enregistrer(liste, { ...trouver(liste, id), termine: null });
  const supprimer = (liste, id) => liste.filter((o) => o.id !== id);

  // --- Lien avec le temps et le plan ---

  // Les courses dont la date est passée et qui n'ont pas de réponse.
  const aConfirmer = (liste, date) => enCours(liste, 'course').filter((o) => o.date < date);

  // La course du plan, si elle peut devenir un premier objectif.
  function coursePossible(liste, plan, date) {
    const course = plan && plan.course;
    if (!course || course.date < date || enCours(liste, 'course').length) return null;
    return liste.some((o) => o.genre === 'course' && o.date === course.date) ? null : course;
  }

  function planDifferent(liste, plan) {
    const objectif = principal(liste, 'course');
    const course = plan && plan.course;
    if (!objectif || !course) return false;
    return objectif.date !== course.date || (!absent(course.distanceKm) && !memeDistance(objectif.distanceKm, course.distanceKm));
  }

  return {
    DISTANCES, memeDistance, estValide, listeValide, enCours, principal, nommerDistance, nommer,
    enregistrer, choisirPrincipal, terminer, reprendre, supprimer, aConfirmer, coursePossible, planDifferent
  };
})();
