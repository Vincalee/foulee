// La boîte aux lettres de l'assistant : préparer ce qui part, vérifier ce qui arrive.
// Ces fonctions ne lisent et n'enregistrent rien, et n'envoient rien. Voir assistant.js.
const Boite = (() => {
  const JOURS_RECENTS = 90;
  const TAILLE_MAXIMUM = 900000; // en octets, comme dans le relais
  const TAILLE_PRUDENTE = 880000; // garde un peu de place pour l'heure d'envoi
  const JOURS_ALIMENTS = 30; // si l'envoi est trop gros, les aliments plus anciens laissent la place aux totaux
  const ACTIONS_PERMISES = ['deplacer', 'passer', 'remettre'];
  const PROPOSITIONS_MAXIMUM = 50;
  const CHANGEMENTS_MAXIMUM = 50;

  const estObjet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const estTexte = (v, maximum) => typeof v === 'string' && v.trim() !== '' && v.length <= maximum;

  // --- Ce qui part ---

  // Seules les informations nommées ici sont copiées. Une nouvelle donnée ne part donc jamais par accident.
  function garder(objet, noms) {
    return Object.fromEntries(noms.filter((nom) => objet[nom] !== null && objet[nom] !== undefined).map((nom) => [nom, objet[nom]]));
  }

  const parDate = (a, b) => (a.date + (a.heure || '') < b.date + (b.heure || '') ? -1 : 1);

  function decrireMatin(point) {
    const { decision } = point;
    const matin = garder(point, ['date', 'ressenti', 'douleur']);
    if (decision) {
      let couleur = null;
      let titre = null;
      let seances = [];
      try {
        [couleur, , titre, seances] = JSON.parse(decision.cle);
      } catch (erreur) { /* décision d'une autre version : on garde seulement les raisons */ }
      matin.decision = {
        couleur, titre, seances: (Array.isArray(seances) ? seances : []).map((s) => s && s[1]).filter(Boolean),
        raisons: Object.values(decision.faits), changement: decision.changement || null
      };
      const choix = Coach.choixActif(point);
      if (choix) matin.choix = choix;
    }
    return matin;
  }

  // Les totaux d'un repas. « auMoins » : les valeurs où il manque un aliment.
  function decrireTotaux(repas) {
    const total = Aliments.totaliser([repas]);
    if (total.vide) return {};
    const noms = { kcal: 'calories', proteines: 'proteines', glucides: 'glucides', lipides: 'lipides' };
    const totaux = {};
    const auMoins = [];
    Object.entries(noms).forEach(([n, nom]) => {
      if (total[n].connus) totaux[nom] = Aliments.arrondir(total[n].valeur);
      if (total[n].inconnus.length) auMoins.push(nom);
    });
    return { totaux: { ...totaux, ...(auMoins.length ? { auMoins } : {}) } };
  }

  function decrireAliment(ligne) {
    const [calories, proteines, glucides, lipides] = Aliments.calculer(ligne).map(Aliments.arrondir);
    const nombre = ligne.unite ? ligne.unite.nombre : null;
    const unite = ligne.unite ? ligne.unite.nom : null;
    return garder({ nom: ligne.nom, nombre, unite, grammes: ligne.grammes, calories, proteines, glucides, lipides },
      ['nom', 'nombre', 'unite', 'grammes', 'calories', 'proteines', 'glucides', 'lipides']);
  }

  const decrireRepas = (repas, avecAliments) => ({
    ...garder(repas, ['date', 'heure', 'moment', 'texte', 'calories']),
    ...(avecAliments && repas.aliments ? { aliments: repas.aliments.map(decrireAliment) } : {}),
    ...decrireTotaux(repas)
  });

  // Tout, sauf l'heure de l'envoi : elle est ajoutée au dernier moment, pour savoir si le reste a changé.
  function preparerRecent(donnees, aujourdhui, propositions, avertissements) {
    const debut = Outils.decalerDate(aujourdhui, 1 - JOURS_RECENTS);
    const recents = (liste) => liste.filter((e) => e.date >= debut).sort(parDate);
    const recent = {
      application: 'foulee-recent',
      version: 1,
      appli: Outils.VERSION,
      periode: { debut, fin: aujourdhui },
      sorties: recents(donnees.sorties).map((s) => ({
        ...garder(s, ['id', 'date', 'heure', 'type', 'distanceKm', 'dureeSec', 'fcMoyenne', 'effort', 'texte']),
        // « null » : racontée sans douleur. Absent : pas racontée.
        ...(s.test ? { test: garder(s.test, ['distanceKm', 'dureeSec']) } : {}),
        ...(s.douleur === undefined ? {} : { douleur: s.douleur && garder(s.douleur, ['endroit', 'cote', 'intensite']) })
      })),
      activites: recents(donnees.activites).map((a) => garder(a, ['date', 'heure', 'type', 'distanceKm', 'dureeSec', 'fcMoyenne', 'calories'])),
      jours: recents(donnees.jours).map((j) => garder(j, ['date', 'pas', 'sommeilSec', 'sommeilScore', 'vfc', 'vfcBas', 'vfcHaut', 'fcRepos', 'batterieReveil'])),
      matins: recents(donnees.points).map(decrireMatin),
      repas: recents(donnees.repas).map((r) => decrireRepas(r, true)),
      plan: donnees.plan,
      changementsDuPlan: donnees.changements,
      objectifs: donnees.objectifs.map((o) => ({
        ...garder(o, ['id', 'genre', 'nom', 'distanceKm', 'date', 'dateConfirmee', 'tempsViseSec', 'tempsIdealSec', 'allureSec', 'fc', 'principal']),
        ...(o.termine ? { termine: garder(o.termine, ['le', 'issue', 'tempsSec', 'sortieId']) } : {})
      })),
      propositions,
      avertissements
    };
    if (new TextEncoder().encode(JSON.stringify(recent)).length <= TAILLE_PRUDENTE) return recent;
    const debutAliments = Outils.decalerDate(aujourdhui, 1 - JOURS_ALIMENTS);
    return { ...recent, alimentsDepuis: debutAliments, repas: recents(donnees.repas).map((r) => decrireRepas(r, r.date >= debutAliments)) };
  }

  // Les sorties plus anciennes, en lignes de chiffres. Sans récit.
  function preparerHistorique(donnees, aujourdhui) {
    const debut = Outils.decalerDate(aujourdhui, 1 - JOURS_RECENTS);
    const colonnes = ['date', 'type', 'distanceKm', 'dureeSec', 'fcMoyenne'];
    const enLignes = (liste) => liste.filter((e) => e.date < debut).sort(parDate)
      .map((e) => colonnes.map((nom) => (e[nom] === undefined ? null : e[nom])));
    return {
      application: 'foulee-historique', version: 1, avant: debut, colonnes,
      courses: enLignes(donnees.sorties), activites: enLignes(donnees.activites)
    };
  }

  // GitHub veut du base64. C'est le téléphone qui fait ce travail, pas le relais.
  function encoder(contenu) {
    const octets = new TextEncoder().encode(JSON.stringify(contenu));
    if (octets.length > TAILLE_MAXIMUM) throw new Error('Il y a trop de données à envoyer.');
    let texte = '';
    for (let i = 0; i < octets.length; i += 8192) texte += String.fromCharCode(...octets.subarray(i, i + 8192));
    return btoa(texte);
  }

  // Une empreinte courte, pour savoir si un contenu a changé sans le garder.
  async function calculerEmpreinte(contenu) {
    const octets = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(contenu))));
    return Array.from(octets, (o) => o.toString(16).padStart(2, '0')).join('');
  }

  // --- Ce qui arrive ---

  function lireProposition(p) {
    if (!estObjet(p) || !estTexte(p.id, 100) || !estTexte(p.titre, 200)
      || typeof p.creeLe !== 'string' || Number.isNaN(Date.parse(p.creeLe))
      || (p.message !== undefined && (typeof p.message !== 'string' || p.message.length > 5000))) return null;
    const changements = p.changements === undefined ? [] : p.changements;
    if (!Array.isArray(changements) || changements.length > CHANGEMENTS_MAXIMUM) return null;
    const corrects = changements.every((c) => estObjet(c) && estTexte(c.seanceId, 200) && ACTIONS_PERMISES.includes(c.action)
      && (c.action === 'deplacer' ? /^\d{4}-\d{2}-\d{2}$/.test(c.date) : c.date === undefined));
    if (!corrects) return null;
    return {
      id: p.id, creeLe: p.creeLe, titre: p.titre.trim(), message: (p.message || '').trim(),
      changements: changements.map((c) => garder(c, ['seanceId', 'action', 'date']))
    };
  }

  // Renvoie { propositions, avertissement }. Une proposition mal formée est ignorée, les autres restent.
  function verifierPropositions(contenu) {
    if (contenu === null) return { propositions: [], avertissement: '' };
    if (!estObjet(contenu) || contenu.application !== 'foulee-propositions' || contenu.version !== 1
      || !Array.isArray(contenu.propositions) || contenu.propositions.length > PROPOSITIONS_MAXIMUM) {
      return { propositions: [], avertissement: 'Les propositions de ton assistant sont illisibles. Elles ont été ignorées.' };
    }
    const lues = contenu.propositions.map(lireProposition);
    const ids = new Set();
    const propositions = lues.filter((p) => p && !ids.has(p.id) && ids.add(p.id));
    const ignorees = lues.length - propositions.length;
    return {
      propositions: propositions.sort((a, b) => Date.parse(a.creeLe) - Date.parse(b.creeLe)),
      avertissement: !ignorees ? '' : ignorees === 1 ? 'Une proposition de ton assistant est illisible. Elle a été ignorée.'
        : ignorees + ' propositions de ton assistant sont illisibles. Elles ont été ignorées.'
    };
  }

  // Essaie une proposition sur le plan actuel, sans rien enregistrer.
  // Renvoie { lignes, alertes, raison } : « raison » est vide si elle est encore valable.
  function essayer(proposition, plan, changements, aujourdhui) {
    const jour = (date) => Outils.formaterJour(date, true).split(' ')[0];
    const lignes = [];
    let actuels = changements;
    for (const adaptation of proposition.changements) {
      const s = Plan.listerSeances(plan, actuels).find((x) => x.id === adaptation.seanceId);
      const refuser = (raison) => ({ lignes: [], alertes: [], raison });
      if (!s) return refuser('une séance n\'existe plus dans ton plan.');
      const nom = '« ' + s.titre + ' »';
      if (s.etat === 'faite') return refuser(nom + ' est déjà faite.');
      if (s.date < aujourdhui) return refuser('le jour de ' + nom + ' est passé.');
      if (s.etat === 'passee' && adaptation.action !== 'remettre') return refuser('tu as décidé de passer ' + nom + '.');
      if (s.etat !== 'passee' && adaptation.action === 'remettre') return refuser(nom + ' est déjà à faire.');
      if (adaptation.action === 'deplacer') {
        if (adaptation.date < aujourdhui) return refuser('le nouveau jour de ' + nom + ' est passé.');
        if (adaptation.date === s.date) return refuser(nom + ' est déjà ce jour-là.');
      }
      try {
        actuels = Plan.adapter(plan, actuels, adaptation);
      } catch (erreur) {
        return refuser('le nouveau jour de ' + nom + ' n\'est pas dans la même semaine.');
      }
      const semaine = s.semaine === Outils.lundiDe(aujourdhui) ? '' : ' (semaine du ' + Outils.formaterJour(s.semaine) + ')';
      const infos = Plan.resumer({ ...s, fcMax: null, facultative: false });
      lignes.push(s.titre + (infos ? ', ' + infos : '') + semaine + ' : ' + (adaptation.action === 'deplacer'
        ? jour(s.date) + ' → ' + jour(adaptation.date)
        : adaptation.action === 'passer' ? jour(s.date) + ' → pas faite' : 'de nouveau à faire ' + jour(s.date)));
    }
    const touchees = new Set(proposition.changements.map((c) => c.seanceId));
    const alertes = Plan.trouverEnchainements(Plan.listerSeances(plan, actuels))
      .filter((paire) => paire.some((s) => touchees.has(s.id)))
      .map(([a, b]) => 'Après ce changement, « ' + a.titre + ' » et « ' + b.titre + ' » se suivent.');
    return { lignes, alertes, raison: '' };
  }

  return { JOURS_RECENTS, preparerRecent, preparerHistorique, encoder, calculerEmpreinte, verifierPropositions, essayer };
})();
