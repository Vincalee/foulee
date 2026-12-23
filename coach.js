// Les règles du coach du matin. Pas d'IA : les mêmes données donnent toujours la même décision.
// Ces fonctions ne lisent et n'enregistrent rien : on leur donne tout, elles répondent.
// Le coach allège ou laisse tel quel. Il n'ajoute jamais rien au plan.
const Coach = (() => {
  const SEUILS = {
    douleurRouge: 3,          // intensité à partir de laquelle on ne court pas
    signauxRouge: 2,          // nombre de signaux de fatigue pour le repos

    sommeilSec: 6 * 3600,     // en dessous : un signal
    sommeilScore: 60,         // en dessous : un signal
    fcReposEcart: 5,          // au-dessus de la médiane, à partir de cet écart : un signal
    fcReposJours: 14,         // jours regardés pour la médiane, sans compter aujourd'hui
    fcReposJoursConnus: 7,    // en dessous : pas assez de recul, on ne compare pas
    batterie: 40,             // en dessous : un signal
    ressenti: 2,              // jusqu'à cette valeur : un signal
    activiteLongueSec: 2 * 3600, // la veille, au-dessus : un signal
    effortVeille: 9,          // la veille, à partir de cette valeur : un signal

    prudenceJours: 14,        // après une douleur : pas de qualité ni de test
    prudenceCourses: 3,       // sauf après ce nombre de courses racontées sans douleur

    consulterJours: 7,        // période regardée pour conseiller de consulter
    consulterFois: 3,         // jours avec douleur sur cette période
    consulterIntensite: 7,    // ou une seule douleur de cette force

    footingFacileMin: 30,     // durée maximale du footing qui remplace une séance dure
    partLegere: 2 / 3         // part de la séance gardée, si le plan ne donne pas de version légère
  };

  const DURES = ['qualite', 'test'];
  const NOMS_ENDROITS = { pied: 'au pied', cheville: 'à la cheville', tibia: 'au tibia', mollet: 'au mollet', genou: 'au genou', cuisse: 'à la cuisse', hanche: 'à la hanche', dos: 'au dos' };

  const existe = (v) => v !== null && v !== undefined;
  const enListe = (mots) => (mots.length < 2 ? mots.join('') : mots.slice(0, -1).join(', ') + ' et ' + mots[mots.length - 1]);
  const majuscule = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);

  function mediane(valeurs) {
    const triees = [...valeurs].sort((a, b) => a - b);
    const milieu = Math.floor(triees.length / 2);
    return triees.length % 2 ? triees[milieu] : (triees[milieu - 1] + triees[milieu]) / 2;
  }

  // --- Douleur ---

  // Toutes les douleurs notées entre deux dates, dans le point du matin ou le récit d'une sortie.
  function listerDouleurs({ points, sorties }, debut, fin) {
    return [...points, ...sorties]
      .filter((e) => e.douleur && e.date >= debut && e.date <= fin)
      .map((e) => ({ date: e.date, ...e.douleur }));
  }

  // La plus forte du jour. Une intensité inconnue compte comme une petite douleur.
  function douleurDuJour(donnees) {
    const douleurs = listerDouleurs(donnees, donnees.date, donnees.date);
    if (!douleurs.length) return null;
    const pire = douleurs.reduce((a, b) => ((b.intensite || 1) > (a.intensite || 1) ? b : a));
    const marche = douleurs.some((d) => d.marche);
    return {
      grave: marche || (pire.intensite || 1) >= SEUILS.douleurRouge,
      texte: 'douleur' + (pire.intensite ? ' de ' + pire.intensite + '/10' : '')
        + (NOMS_ENDROITS[pire.endroit] ? ' ' + NOMS_ENDROITS[pire.endroit] : '') + (marche ? ', même en marchant' : '')
    };
  }

  // Après une douleur récente : combien de courses racontées sans douleur depuis, ou null si rien à surveiller.
  // Les courses d'aujourd'hui ne comptent pas : sinon une séance dure reviendrait juste après un footing.
  function coursesDepuisDouleur(donnees) {
    const { date, sorties } = donnees;
    const douleurs = listerDouleurs(donnees, Outils.decalerDate(date, -SEUILS.prudenceJours), date);
    if (!douleurs.length) return null;
    const derniere = douleurs.map((d) => d.date).sort().pop();
    // « null » veut dire « pas de douleur » dans un récit. Une course non racontée n'a pas cette information.
    const nombre = sorties.filter((s) => s.date > derniere && s.date < date && s.douleur === null).length;
    return nombre < SEUILS.prudenceCourses ? nombre : null;
  }

  function doitConsulter(donnees) {
    const douleurs = listerDouleurs(donnees, Outils.decalerDate(donnees.date, 1 - SEUILS.consulterJours), donnees.date);
    return new Set(douleurs.map((d) => d.date)).size >= SEUILS.consulterFois
      || douleurs.some((d) => d.intensite >= SEUILS.consulterIntensite);
  }

  // --- Fatigue ---

  // Renvoie les signaux trouvés, et ce qui manque pour bien juger.
  function chercherFatigue({ date, jours, points, sorties, activites }) {
    const jour = jours.find((j) => j.date === date) || {};
    const point = points.find((p) => p.date === date) || {};
    const veille = Outils.decalerDate(date, -1);
    const signaux = [];
    const absents = [];
    const manques = []; // les codes des données absentes, pour les pastilles
    const manquer = (code, texte) => { manques.push(code); absents.push(texte); };
    const signaler = (code, texte) => signaux.push({ code, texte });

    // La durée et le score parlent de la même nuit : un seul signal.
    const nuitCourte = existe(jour.sommeilSec) && jour.sommeilSec < SEUILS.sommeilSec;
    const nuitAgitee = existe(jour.sommeilScore) && jour.sommeilScore < SEUILS.sommeilScore;
    if (nuitCourte || nuitAgitee) {
      signaler('nuit', enListe([
        nuitCourte ? 'nuit de ' + Math.floor(jour.sommeilSec / 3600) + ' h ' + String(Math.floor((jour.sommeilSec % 3600) / 60)).padStart(2, '0') : null,
        nuitAgitee ? 'score de sommeil de ' + jour.sommeilScore : null
      ].filter(Boolean)));
    } else if (!existe(jour.sommeilSec) && !existe(jour.sommeilScore)) manquer('nuit', 'tes données de sommeil');

    if (!existe(jour.vfc) || !existe(jour.vfcBas)) manquer('vfc', 'ta variabilité cardiaque');
    else if (jour.vfc < jour.vfcBas) signaler('vfc', 'variabilité cardiaque sous ton habitude');

    const debut = Outils.decalerDate(date, -SEUILS.fcReposJours);
    const repos = jours.filter((j) => j.date >= debut && j.date < date && existe(j.fcRepos)).map((j) => j.fcRepos);
    if (!existe(jour.fcRepos) || repos.length < SEUILS.fcReposJoursConnus) manquer('fcRepos', 'ton cœur au repos habituel');
    else if (jour.fcRepos - mediane(repos) >= SEUILS.fcReposEcart) signaler('fcRepos', 'cœur au repos plus haut que d\'habitude (' + jour.fcRepos + ' bpm)');

    if (!existe(jour.batterieReveil)) manquer('batterie', 'ton Body Battery');
    else if (jour.batterieReveil < SEUILS.batterie) signaler('batterie', 'Body Battery de ' + jour.batterieReveil + ' au réveil');

    if (!existe(point.ressenti)) manquer('ressenti', 'ton ressenti');
    else if (point.ressenti <= SEUILS.ressenti) signaler('ressenti', 'ressenti de ' + point.ressenti + '/5');

    const hier = [...sorties, ...activites].filter((a) => a.date === veille);
    const longue = hier.some((a) => a.dureeSec > SEUILS.activiteLongueSec);
    const dure = hier.find((a) => a.effort >= SEUILS.effortVeille);
    if (longue || dure) signaler('veille', enListe([longue ? 'activité de plus de 2 h hier' : null, dure ? 'effort de ' + dure.effort + '/10 hier' : null].filter(Boolean)));

    return { signaux, absents, manques };
  }

  // --- Séances ---

  const telleQuelle = (s) => ({ id: s.id, titre: s.titre, infos: Plan.resumer(s), texte: s.detail });

  function footingFacile(s) {
    const minutes = Math.min(s.dureeMin || SEUILS.footingFacileMin, SEUILS.footingFacileMin);
    return {
      id: s.id,
      titre: 'Footing facile',
      infos: minutes + ' min au maximum' + (s.distanceKm ? ', sans dépasser ' + Plan.formaterKm(s.distanceKm) : ''),
      version: 'facile',
      texte: 'Tranquille du début à la fin, tu dois pouvoir parler. À la place de « ' + s.titre + ' ».'
    };
  }

  // Version légère. Avec « prudent », une sortie longue devient aussi un footing facile.
  function alleger(s, prudent) {
    if (DURES.includes(s.genre) || (prudent && s.genre === 'longue')) return footingFacile(s);
    let texte = s.legere;
    if (!texte && s.genre === 'course') texte = 'Sans chercher de temps. Marche ou arrête-toi dès que tu en as besoin.';
    if (!texte && s.dureeMin) texte = Math.max(1, Math.floor(s.dureeMin * SEUILS.partLegere)) + ' min au lieu de ' + s.dureeMin + ', tranquillement.';
    if (!texte) texte = 'Fais-en nettement moins que prévu, tranquillement.';
    return { id: s.id, titre: s.titre + ', version légère', version: 'legere', infos: s.fcMax ? 'FC max ' + s.fcMax : '', texte };
  }

  // --- Décision ---

  // donnees : { date, seances (celles du jour, sans les séances passées), jours, points, sorties, activites }
  // Réponse : { couleur, motif, titre, seances, signaux, explication, consulter }
  function decider(donnees) {
    const { seances } = donnees;
    const point = donnees.points.find((p) => p.date === donnees.date) || {};
    const douleur = douleurDuJour(donnees);
    const { signaux, absents, manques } = chercherFatigue(donnees);
    if (!douleur && point.douleur === undefined) {
      absents.push('ta réponse sur la douleur');
      manques.push('douleur');
    }
    const sansDouleur = coursesDepuisDouleur(donnees);
    const prudence = !douleur && sansDouleur !== null && seances.some((s) => DURES.includes(s.genre));

    const raisons = [...(douleur ? [{ code: 'douleur', texte: douleur.texte }] : []), ...signaux];
    let couleur = 'vert';
    let motif = 'aucun';
    let titre = seances.length > 1 ? 'Tes séances prévues' : 'Ta séance prévue';
    let proposees = seances.map(telleQuelle);

    if (douleur && douleur.grave) {
      couleur = 'rouge';
      motif = 'douleur';
      titre = 'Pas de course ni de renforcement des jambes';
      proposees = seances.filter((s) => s.genre === 'gainage')
        .map((s) => ({ ...alleger(s, true), texte: 'Seulement si ça ne réveille pas la douleur. ' + alleger(s, true).texte }));
    } else if (signaux.length >= SEUILS.signauxRouge) {
      couleur = 'rouge';
      motif = 'fatigue';
      titre = 'Repos, ou marche tranquille';
      proposees = [];
    } else if (douleur || signaux.length) {
      couleur = 'orange';
      motif = douleur ? 'douleur' : 'fatigue';
      titre = 'Version légère';
      proposees = seances.map((s) => alleger(s, Boolean(douleur)));
    } else if (prudence) {
      couleur = 'orange';
      motif = 'prudence';
      titre = 'Pas de séance dure aujourd\'hui';
      proposees = seances.map((s) => (DURES.includes(s.genre) ? footingFacile(s) : telleQuelle(s)));
    }
    if (prudence) {
      raisons.push({
        code: 'prudence',
        texte: 'douleur récente, avec ' + (sansDouleur || 'aucune') + ' course' + (sansDouleur > 1 ? 's' : '')
          + ' racontée' + (sansDouleur > 1 ? 's' : '') + ' sans douleur depuis (il en faut ' + SEUILS.prudenceCourses + ')'
      });
    }

    // Rien de prévu : jamais une séance en plus.
    if (!seances.length) {
      titre = 'Repos prévu';
      if (motif !== 'douleur' || couleur !== 'rouge') couleur = 'repos';
    }

    let explication = raisons.length ? majuscule(enListe(raisons.map((r) => r.texte)))
      : 'Aucun signal de fatigue' + (point.douleur === false ? ' et pas de douleur' : '');
    if (absents.length) explication += '. Avis donné sans ' + enListe(absents);
    return { couleur, motif, titre, seances: proposees, signaux: raisons, manques, explication: explication + '.', consulter: doitConsulter(donnees) };
  }

  // Ce qui a changé entre deux décisions du même jour. « avant » et « apres » : { seances, faits: { code: texte } }.
  function expliquerChangement(avant, apres) {
    const morceaux = [];
    const nouveaux = Object.entries(apres.faits).filter(([code, texte]) => avant.faits[code] !== texte).map(([, texte]) => texte);
    const partis = Object.entries(avant.faits).filter(([code]) => !(code in apres.faits)).map(([, texte]) => texte);
    if (nouveaux.length) morceaux.push(enListe(nouveaux));
    if (partis.length) morceaux.push('ne compte plus : ' + enListe(partis));
    if (avant.seances !== apres.seances) morceaux.push('ton plan du jour a changé');
    return morceaux.join(' ; ') || 'une donnée a été corrigée';
  }

  // Ce qui identifie une décision : un choix de Vincent ne vaut que pour celle-là.
  const ecrireCle = (decision) => JSON.stringify([decision.couleur, decision.motif, decision.titre, decision.seances.map((s) => [s.id, s.titre])]);

  // Un choix ne vaut que pour la décision qu'on avait sous les yeux. Le repos, lui, reste toujours possible.
  function choixActif({ choix, decision }) {
    return choix && (choix.quoi === 'repos' || choix.cle === decision.cle) ? choix.quoi : null;
  }

  return { SEUILS, decider, alleger, expliquerChangement, ecrireCle, choixActif, mediane, listerDouleurs, coursesDepuisDouleur };
})();
