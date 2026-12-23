// Petites fonctions utilisées par plusieurs écrans.
const Outils = (() => {
  const VERSION = 'étape 15'; // écrite dans les envois à l'assistant

  const deuxChiffres = (n) => String(n).padStart(2, '0');

  function enDate(d) {
    return d.getFullYear() + '-' + deuxChiffres(d.getMonth() + 1) + '-' + deuxChiffres(d.getDate());
  }

  const dateDuJour = () => enDate(new Date());

  function heureActuelle() {
    const d = new Date();
    return deuxChiffres(d.getHours()) + ':' + deuxChiffres(d.getMinutes());
  }

  // Décale une date « 2026-12-22 » de quelques jours.
  function decalerDate(date, jours) {
    const [annee, mois, jour] = date.split('-').map(Number);
    return enDate(new Date(annee, mois - 1, jour + jours));
  }

  // Les calculs entre deux dates se font en temps universel : le changement d'heure ne les fausse pas.
  const enJours = (date) => Date.parse(date + 'T00:00:00Z') / 86400000;
  const ecartJours = (debut, fin) => enJours(fin) - enJours(debut);

  // Le lundi de la semaine. Le jour 0 du calendrier informatique, le 1er janvier 1970, était un jeudi.
  const lundiDe = (date) => decalerDate(date, -((enJours(date) + 3) % 7));

  // Préparés une seule fois : c'est bien plus rapide avec des milliers de sorties.
  const preparerDate = (options) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', ...options });
  const DATES = {
    minuscule: preparerDate({ weekday: 'short' }),
    courte: preparerDate({ weekday: 'short', month: 'long' }),
    longue: preparerDate({ weekday: 'long', month: 'long' }),
    courteAnnee: preparerDate({ weekday: 'short', month: 'long', year: 'numeric' }),
    longueAnnee: preparerDate({ weekday: 'long', month: 'long', year: 'numeric' })
  };
  const enLocal = (date) => {
    const [annee, mois, jour] = date.split('-').map(Number);
    return new Date(annee, mois - 1, jour);
  };

  // « mar. 22 ». Le mois est écrit ailleurs, en titre.
  const formaterCourt = (date) => DATES.minuscule.format(enLocal(date));

  // L'année seulement si ce n'est pas l'année en cours.
  function formaterDate(date, longue) {
    const annee = date.slice(0, 4) === dateDuJour().slice(0, 4) ? '' : 'Annee';
    const texte = DATES[(longue ? 'longue' : 'courte') + annee].format(enLocal(date));
    return texte.charAt(0).toUpperCase() + texte.slice(1);
  }

  // « 22 décembre », ou « mardi 22 décembre ».
  function formaterJour(date, avecNom) {
    const [annee, mois, jour] = date.split('-').map(Number);
    return new Date(annee, mois - 1, jour).toLocaleDateString('fr-FR', { weekday: avecNom ? 'long' : undefined, day: 'numeric', month: 'long' });
  }

  // « Décembre 2026 » pour une date de ce mois-là.
  // « sansAnnee » : « Décembre » suffit pour l'année en cours.
  function formaterMois(date, sansAnnee) {
    const [annee, mois] = date.split('-').map(Number);
    const texte = new Date(annee, mois - 1, 1).toLocaleDateString('fr-FR', { month: 'long', ...(sansAnnee && date.slice(0, 4) === dateDuJour().slice(0, 4) ? {} : { year: 'numeric' }) });
    return texte.charAt(0).toUpperCase() + texte.slice(1);
  }

  const ENDROITS = { pied: 'Pied', cheville: 'Cheville', tibia: 'Tibia', mollet: 'Mollet', genou: 'Genou', cuisse: 'Cuisse', hanche: 'Hanche', dos: 'Dos', autre: 'Autre' };

  // textContent affiche toujours du texte simple, jamais du HTML.
  function creer(balise, classe, texte) {
    const element = document.createElement(balise);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
  }

  // Renvoie null si le champ est vide, NaN s'il est mal rempli.
  function lireEntier(champ) {
    const texte = champ.value.trim();
    if (!texte) return null;
    return /^\d+$/.test(texte) ? Number(texte) : NaN;
  }

  // « 8,5 » ou « 8.5 ».
  function lireDistance(champ) {
    const texte = champ.value.trim();
    if (!texte) return null;
    return /^\d{1,3}([.,]\d{0,3})?$/.test(texte) ? Number(texte.replace(',', '.')) : NaN;
  }

  // Trois champs, en secondes.
  function lireDuree(heures, minutes, secondes) {
    const parties = [heures, minutes, secondes].map(lireEntier);
    if (parties.every((p) => p === null)) return null;
    const [h, m, s] = parties.map((p) => (p === null ? 0 : p));
    if (s > 59) return NaN;
    return h * 3600 + m * 60 + s;
  }

  function ecrireDuree(total, heures, minutes, secondes) {
    heures.value = total ? Math.floor(total / 3600) : '';
    minutes.value = total ? Math.floor((total % 3600) / 60) : '';
    secondes.value = total ? total % 60 : '';
  }

  // Clavier de l'iPhone : la barre d'onglets se cache pendant la saisie de texte.
  let minuterie;
  function cacherOngletsPendantSaisie(formulaire) {
    formulaire.addEventListener('focusin', (event) => {
      if (!event.target.matches('input[type="text"], textarea')) return;
      clearTimeout(minuterie);
      document.body.classList.add('saisie-en-cours');
    });
    formulaire.addEventListener('focusout', () => {
      clearTimeout(minuterie);
      // Petit délai pour que la barre ne revienne pas sous le doigt.
      minuterie = setTimeout(() => document.body.classList.remove('saisie-en-cours'), 300);
    });
  }

  // Demande au téléphone de ne pas effacer les données de lui-même.
  let conservationDemandee = false;
  function demanderConservation() {
    if (conservationDemandee || !navigator.storage || !navigator.storage.persist) return;
    conservationDemandee = true;
    navigator.storage.persist().catch(() => {});
  }

  return {
    VERSION, ENDROITS, dateDuJour, heureActuelle, decalerDate, ecartJours, lundiDe, formaterDate, formaterCourt, formaterJour, formaterMois, creer, lireEntier, lireDistance, lireDuree, ecrireDuree,
    cacherOngletsPendantSaisie, demanderConservation
  };
})();
