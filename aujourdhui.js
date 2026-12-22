// Onglet Aujourd'hui : la nuit, la forme, les pas et les activités du jour, seulement en chiffres.
// Le coach, en haut de l'écran, est dans coach-ecran.js.
(() => {
  const el = (id) => document.getElementById(id);
  const { creer } = Outils;
  const existe = (v) => v !== null && v !== undefined;

  function creerLigne(nom, valeur, precision) {
    const bloc = creer('div');
    const reponse = creer('dd', existe(valeur) ? '' : 'sans-donnee', existe(valeur) ? valeur : 'Pas de donnée');
    if (existe(valeur) && precision) reponse.append(creer('span', 'precision', precision));
    bloc.append(creer('dt', '', nom), reponse);
    return bloc;
  }

  // Dit seulement où se trouve la valeur, sans la juger.
  function comparerHabitude({ vfc, vfcBas, vfcHaut }) {
    if (!existe(vfc) || !existe(vfcBas) || !existe(vfcHaut)) return '';
    const place = vfc < vfcBas ? 'sous ton habitude' : vfc > vfcHaut ? 'au-dessus de ton habitude' : 'dans ton habitude';
    return place + ' (' + vfcBas + '\u00a0à\u00a0' + vfcHaut + ')';
  }

  function heureDe(instant) {
    return new Date(instant).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  function afficherCartes(jour) {
    el('ma-nuit').replaceChildren(
      creerLigne('Durée', existe(jour.sommeilSec) ? Activites.formaterHeures(jour.sommeilSec) : null),
      creerLigne('Score', existe(jour.sommeilScore) ? jour.sommeilScore + '/100' : null)
    );
    el('ma-forme').replaceChildren(
      creerLigne('Variabilité cardiaque', existe(jour.vfc) ? jour.vfc + ' ms' : null, comparerHabitude(jour)),
      creerLigne('Cœur au repos', existe(jour.fcRepos) ? jour.fcRepos + ' bpm' : null),
      creerLigne('Body Battery au réveil', existe(jour.batterieReveil) ? jour.batterieReveil + '/100' : null)
    );
    el('mes-pas').replaceChildren(
      creerLigne('Aujourd\'hui', existe(jour.pas) ? jour.pas.toLocaleString('fr-FR') : null, jour.pasLusLe ? 'Lu chez Garmin à ' + heureDe(jour.pasLusLe) : '')
    );
    el('pas-aide').hidden = !existe(jour.pas);
  }

  function afficherActivites(liste) {
    el('activites-vide').hidden = liste.length > 0;
    el('activites-du-jour').replaceChildren(...liste.map((a) => {
      const ligne = creer('li');
      const infos = [
        a.distanceKm ? Activites.formaterDistance(a.distanceKm) : null,
        a.dureeSec ? Activites.formaterDuree(a.dureeSec) : null,
        a.fcMoyenne ? a.fcMoyenne + ' bpm' : null
      ].filter(Boolean).join(' · ');
      ligne.append(creer('span', 'activite-nom', Activites.nom(a.type) + (a.heure ? ' à ' + a.heure : '')), creer('span', 'sortie-infos', infos));
      return ligne;
    }));
  }

  function afficherEtat() {
    const { texte, estErreur } = Garmin.resume();
    let message = texte;
    if (!Garmin.estConnecte()) message = 'Connecte Garmin dans les Réglages pour remplir cet écran.';
    else if (Garmin.relaisAncien() && !estErreur) message = 'Ton relais doit être mis à jour. Voir les Réglages.';
    el('aujourdhui-etat').textContent = message;
    el('aujourdhui-etat').classList.toggle('erreur', estErreur);
    el('aujourdhui-actualiser').hidden = !Garmin.estConnecte();
    el('aujourdhui-actualiser').disabled = Garmin.enMiseAJour();
  }

  function afficher() {
    const date = Outils.dateDuJour();
    el('aujourdhui-date').textContent = Outils.formaterDate(date, true);
    afficherEtat();
    try {
      const donnees = Stockage.lire();
      afficherCartes(donnees.jours.find((j) => j.date === date) || { date });
      afficherActivites([...donnees.sorties, ...donnees.activites].filter((a) => a.date === date).sort(Activites.plusRecente).reverse());
      el('aujourdhui-objectifs').replaceChildren(...ObjectifsEcran.creerInvitations(donnees, date, false));
      Assistant.afficherCartes(donnees, date);
      CoachEcran.afficher(donnees, date);
      el('carte-coach').hidden = false;
      el('aujourdhui-erreur').textContent = '';
    } catch (erreur) {
      el('carte-coach').hidden = true;
      el('aujourdhui-erreur').textContent = erreur.message;
    }
  }

  el('aujourdhui-actualiser').addEventListener('click', () => Garmin.actualiser());
  document.querySelector('.onglets [data-page="aujourdhui"]').addEventListener('click', afficher);
  el('bouton-retour').addEventListener('click', afficher);
  ['foulee:garmin', 'foulee:donnees-restaurees', 'foulee:plan', 'foulee:coach', 'foulee:assistant', 'foulee:objectifs'].forEach((nom) => document.addEventListener(nom, () => {
    if (!el('page-aujourdhui').hidden) afficher();
  }));
  // L'appli peut rester ouverte en arrière-plan jusqu'au lendemain.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') afficher();
  });
  afficher();
})();
