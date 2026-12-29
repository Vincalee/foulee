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
  const ALIMENTS_MAXIMUM = 40;
  const JOURS_REPAS = 30; // un repas proposé peut dater de 30 jours au plus
  const CLES_CONNUES = ['id', 'creeLe', 'titre', 'message', 'changements', 'repas', 'profil', 'nicotine'];
  const JOURS_PESEES = 365;
  // D'autres façons d'écrire la même réponse, pour l'assistant.
  const SYNONYMES = { h: 'homme', f: 'femme', 'surtout assis': 'assis', debout: 'mixte', 'debout ou mixte': 'mixte' };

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

  // Le profil, le poids, les jours complets et le besoin estimé. Rien n'est envoyé pour ce qui n'est pas rempli.
  function decrireBesoins(donnees, debut, aujourdhui) {
    const calcul = Besoin.preparer(donnees, aujourdhui);
    const jours = Tendances.listerJours(donnees, calcul, aujourdhui, JOURS_RECENTS);
    const reperes = Repere.preparer(donnees, calcul, aujourdhui);
    const active = Repere.trouverActive(donnees.deficit);
    const ecrireBesoin = (j) => {
      const repere = reperes.du(j.date);
      return { date: j.date, bas: j.besoin.bas, haut: j.besoin.haut, repere: repere.kcal, raison: repere.pourquoi, seance: Besoin.decrireSport(j.sport) || null };
    };
    const debutPesees = Outils.decalerDate(aujourdhui, 1 - JOURS_PESEES);
    return {
      profil: donnees.profil ? {
        ...garder(donnees.profil, ['sexe', 'dateNaissance', 'tailleCm', 'activite']),
        deficit: active ? { actif: true, debut: active.debut } : { actif: false }
      } : null,
      pesees: donnees.pesees.filter((p, i, liste) => p.date >= debutPesees || i === liste.length - 1).map((p) => garder(p, ['date', 'kg'])),
      joursComplets: jours.filter((j) => j.complet).map((j) => j.date),
      besoins: jours.filter((j) => j.besoin).map(ecrireBesoin)
    };
  }

  // Tout, sauf l'heure de l'envoi : elle est ajoutée au dernier moment, pour savoir si le reste a changé.
  function preparerRecent(donnees, aujourdhui, propositions, avertissements) {
    const debut = Outils.decalerDate(aujourdhui, 1 - JOURS_RECENTS);
    const nicotine = Nicotine.decrire(donnees.nicotine, debut); // null sans l'accord donné dans la page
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
      activites: recents(donnees.activites).map((a) => garder(a, ['id', 'date', 'heure', 'type', 'distanceKm', 'dureeSec', 'fcMoyenne', 'calories'])),
      jours: recents(donnees.jours).map((j) => garder(j, ['date', 'pas', 'sommeilSec', 'sommeilScore', 'vfc', 'vfcBas', 'vfcHaut', 'fcRepos', 'batterieReveil'])),
      matins: recents(donnees.points).map(decrireMatin),
      repas: recents(donnees.repas).map((r) => decrireRepas(r, true)),
      plan: donnees.plan,
      changementsDuPlan: donnees.changements,
      objectifs: donnees.objectifs.map((o) => ({
        ...garder(o, ['id', 'genre', 'nom', 'distanceKm', 'date', 'dateConfirmee', 'tempsViseSec', 'tempsIdealSec', 'allureSec', 'fc', 'principal']),
        ...(o.termine ? { termine: garder(o.termine, ['le', 'issue', 'tempsSec', 'sortieId']) } : {})
      })),
      ...decrireBesoins(donnees, debut, aujourdhui),
      // Avec la même forme que dans une proposition de repas, pour les réutiliser. « null » : valeur inconnue.
      mesAliments: donnees.alimentsPerso.map((a) => ({ nom: a.nom, pour100: Object.fromEntries(Aliments.NUTRIMENTS.map((n, i) => [n, a.pour100[i]])) })),
      ...(nicotine ? { nicotine } : {}),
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

  const deuxDecimales = (v) => Math.round(v * 100) / 100;
  const nombreEntre = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;

  // Les valeurs pour 100 g d'un emballage, avec les mêmes limites que « Créer mon aliment ». null si elles sont absurdes.
  function lirePour100(p) {
    if (!estObjet(p) || !nombreEntre(p.kcal, 0, 900)) return null;
    const valeurs = Aliments.NUTRIMENTS.map((n) => (p[n] === undefined ? null : p[n]));
    if (!valeurs.slice(1).every((v) => v === null || nombreEntre(v, 0, 100))) return null;
    if (valeurs.slice(1).reduce((s, v) => s + (v || 0), 0) > 105) return null;
    return valeurs.map((v) => (v === null ? null : deuxDecimales(v)));
  }

  // Renvoie { code ou nom, grammes ou calories… }, ou null si l'aliment est mal formé.
  // Avec un code, le nom et les valeurs du message ne sont même pas gardés.
  function lireAliment(a) {
    if (!estObjet(a)) return null;
    const avecCode = a.code !== undefined;
    if (avecCode ? !(Number.isInteger(a.code) && a.code > 0) : !estTexte(a.nom, 200)) return null;
    const nom = avecCode ? null : a.nom.trim().replace(/\s+/g, ' ');
    if (!avecCode && a.calories !== undefined) {
      const calories = Number.isFinite(a.calories) ? Math.round(a.calories) : 0;
      return a.pour100 === undefined && nombreEntre(calories, 1, Aliments.KCAL_MAXIMUM) ? { nom, calories } : null;
    }
    const grammes = Number.isFinite(a.grammes) ? deuxDecimales(a.grammes) : 0;
    if (!Aliments.grammesValides(grammes)) return null;
    const lu = { grammes };
    if (a.unite !== undefined || a.nombre !== undefined) {
      if (!estTexte(a.unite, 60) || !Portions.nombreValide(a.nombre)) return null;
      Object.assign(lu, { unite: a.unite.trim(), nombre: a.nombre });
    }
    if (avecCode) return { code: a.code, ...lu };
    const pour100 = lirePour100(a.pour100);
    if (!pour100 || (a.garder !== undefined && typeof a.garder !== 'boolean')) return null;
    return { nom, ...lu, garder: a.garder === true, pour100 };
  }

  function lireRepas(r) {
    if (!estObjet(r) || !Besoin.dateValide(r.date) || !Object.hasOwn(Aliments.MOMENTS, r.moment)
      || !Array.isArray(r.aliments) || !r.aliments.length || r.aliments.length > ALIMENTS_MAXIMUM) return null;
    const aliments = r.aliments.map(lireAliment);
    return aliments.every(Boolean) ? { date: r.date, moment: r.moment, aliments } : null;
  }

  // Un profil proposé : au moins une information, et rien d'inconnu.
  function lireProfil(p) {
    if (!estObjet(p)) return null;
    const lu = {};
    for (const [nom, valeur] of Object.entries(p)) {
      if (nom === 'poids') {
        const kg = estObjet(valeur) && Number.isFinite(valeur.kg) ? Math.round(valeur.kg * 10) / 10 : null;
        if (!Besoin.peseeValide({ ...valeur, kg })) return null;
        lu.poids = { date: valeur.date, kg };
      } else if (nom === 'deficit') {
        if (!estObjet(valeur) || typeof valeur.actif !== 'boolean' || (valeur.actif ? !Besoin.dateValide(valeur.debut) : valeur.debut !== undefined)) return null;
        lu.deficit = garder(valeur, ['actif', 'debut']);
      } else {
        const simple = typeof valeur === 'string' ? valeur.trim().toLowerCase() : valeur;
        const v = Object.hasOwn(SYNONYMES, simple) ? SYNONYMES[simple] : simple;
        if (!Object.hasOwn(Besoin.TESTS, nom) || !Besoin.TESTS[nom](v)) return null;
        lu[nom] = v;
      }
    }
    return Object.keys(lu).length ? lu : null;
  }

  // Chaque valeur proposée, et ce qu'elle remplace.
  function comparerProfil(propose, { profil, pesees, deficit }) {
    const ecrire = {
      sexe: ['Sexe, pour la formule', (v) => Besoin.SEXES[v].toLowerCase()],
      dateNaissance: ['Date de naissance', (v) => Outils.formaterJour(v) + ' ' + v.slice(0, 4)],
      tailleCm: ['Taille', (v) => v + ' cm'],
      activite: ['Activité en dehors du sport', (v) => Besoin.ACTIVITES[v].toLowerCase()]
    };
    const suite = (ancien, nouveau) => (ancien === null ? '' : ancien === nouveau ? ' (inchangé)' : ' (remplace : ' + ancien + ')');
    const lignes = Object.keys(ecrire).filter((nom) => propose[nom] !== undefined).map((nom) => {
      const [titre, texte] = ecrire[nom];
      const ancien = profil && profil[nom] !== undefined && profil[nom] !== null ? texte(profil[nom]) : null;
      return titre + ' : ' + texte(propose[nom]) + suite(ancien, texte(propose[nom]));
    });
    if (propose.poids) {
      const enKg = (kg) => kg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' kg';
      const { date, kg } = propose.poids;
      const ancienne = pesees.find((p) => p.date === date);
      lignes.push('Poids du ' + Outils.formaterJour(date) + ' ' + date.slice(0, 4) + ' : ' + enKg(kg) + suite(ancienne ? enKg(ancienne.kg) : null, enKg(kg)));
    }
    if (propose.deficit) {
      const enTexte = (o) => (o && o.debut ? 'à partir du ' + Outils.formaterJour(o.debut) + ' ' + o.debut.slice(0, 4) : 'désactivé');
      lignes.push('Léger déficit les jours sans course : ' + enTexte(propose.deficit) + suite(enTexte(Repere.trouverActive(deficit)), enTexte(propose.deficit)));
    }
    return lignes;
  }

  // Un repas correct peut devenir trop vieux en attendant une réponse. Vide s'il est encore valable.
  function trouverRaison(repas, aujourdhui) {
    if (repas.date > aujourdhui) return 'ce repas est daté du ' + Outils.formaterJour(repas.date) + ', dans le futur.';
    if (repas.date < Outils.decalerDate(aujourdhui, -JOURS_REPAS)) return 'ce repas a plus de ' + JOURS_REPAS + ' jours.';
    return '';
  }

  // Une proposition d'un genre que cette version ne connaît pas : l'afficher comme un simple message serait trompeur.
  const genreInconnu = (p) => p.changements === undefined && p.repas === undefined && p.profil === undefined && p.nicotine === undefined
    && Object.keys(p).some((nom) => !CLES_CONNUES.includes(nom) && (['genre', 'type'].includes(nom) || (typeof p[nom] === 'object' && p[nom] !== null)));

  function lireProposition(p) {
    if (!estObjet(p) || !estTexte(p.id, 100) || !estTexte(p.titre, 200)
      || typeof p.creeLe !== 'string' || Number.isNaN(Date.parse(p.creeLe))
      || (p.message !== undefined && (typeof p.message !== 'string' || p.message.length > 5000))
      || genreInconnu(p)) return null;
    const changements = p.changements === undefined ? [] : p.changements;
    if (!Array.isArray(changements) || changements.length > CHANGEMENTS_MAXIMUM) return null;
    const corrects = changements.every((c) => estObjet(c) && estTexte(c.seanceId, 200) && ACTIONS_PERMISES.includes(c.action)
      && (c.action === 'deplacer' ? /^\d{4}-\d{2}-\d{2}$/.test(c.date) : c.date === undefined));
    if (!corrects) return null;
    const repas = p.repas === undefined ? null : lireRepas(p.repas);
    if (p.repas !== undefined && (!repas || changements.length)) return null; // l'un ou l'autre, pas les deux
    const profil = p.profil === undefined ? null : lireProfil(p.profil);
    if (p.profil !== undefined && (!profil || repas || changements.length)) return null;
    const nicotine = p.nicotine === undefined ? null : Nicotine.lireCarte(p.nicotine);
    if (p.nicotine !== undefined && (!nicotine || profil || repas || changements.length)) return null;
    return {
      id: p.id, creeLe: p.creeLe, titre: p.titre.trim(), message: (p.message || '').trim(),
      changements: changements.map((c) => garder(c, ['seanceId', 'action', 'date'])),
      ...(repas ? { repas } : {}),
      ...(profil ? { profil } : {}),
      ...(nicotine ? { nicotine } : {})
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

  // Les garde-fous valent pour le profil tel qu'il serait après l'accord.
  function essayerDeficit(donnees, { poids, deficit, profil }, aujourdhui) {
    if (deficit.debut < aujourdhui) return 'la date de début du déficit est passée.';
    const pesees = poids ? [...donnees.pesees.filter((p) => p.date !== poids.date), poids] : donnees.pesees;
    return Repere.estPossible({ profil: { ...donnees.profil, ...profil }, pesees }, aujourdhui) ? '' : Repere.INADAPTE;
  }

  // Essaie une proposition sur le plan actuel, sans rien enregistrer.
  // Renvoie { lignes, alertes, raison } : « raison » est vide si elle est encore valable.
  function essayer(proposition, donnees, aujourdhui) {
    const { plan, changements } = donnees;
    if (proposition.repas) return { lignes: [], alertes: [], raison: trouverRaison(proposition.repas, aujourdhui) };
    if (proposition.nicotine) return { lignes: [], alertes: [], raison: Nicotine.trouverRaison(proposition.nicotine, { date: aujourdhui, heure: Outils.heureActuelle() }) };
    if (proposition.profil) {
      const { poids, deficit, ...profil } = proposition.profil;
      const { dateNaissance } = profil;
      const raison = poids && poids.date > aujourdhui ? 'la pesée est datée du futur.'
        : dateNaissance && !Besoin.ageValide(dateNaissance, aujourdhui) ? 'la date de naissance n\'est pas possible.'
          : deficit && deficit.actif ? essayerDeficit(donnees, { poids, deficit, profil }, aujourdhui) : '';
      return { lignes: [], alertes: [], raison };
    }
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
      if (s.etat === 'passee' && adaptation.action !== 'remettre') return refuser('tu as décidé de sauter ' + nom + '.');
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
        : adaptation.action === 'passer' ? jour(s.date) + ' → sautée' : 'de nouveau à faire ' + jour(s.date)));
    }
    const touchees = new Set(proposition.changements.map((c) => c.seanceId));
    const alertes = Plan.trouverEnchainements(Plan.listerSeances(plan, actuels))
      .filter((paire) => paire.some((s) => touchees.has(s.id)))
      .map(([a, b]) => 'Après ce changement, « ' + a.titre + ' » et « ' + b.titre + ' » se suivent.');
    return { lignes, alertes, raison: '' };
  }

  return { JOURS_RECENTS, preparerRecent, preparerHistorique, encoder, calculerEmpreinte, verifierPropositions, trouverRaison, comparerProfil, essayer };
})();
