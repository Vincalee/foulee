// Nicotine : les pastilles notées, la moyenne par jour, et le temps sans cigarette. Ces fonctions n'enregistrent et n'affichent rien.
//
// { arret: { date, heure } ou null, parJour, parPaquet, prix: [{ depuis, euros }], produits: [{ id, nom, mg, ancien }],
//   jours: [{ date, lignes: [{ produit, mg, nombre, heures }] }], fumees: [{ date, nombre }], partage }
// Un jour absent n'est pas noté. Un jour sans ligne : « Aucune pastille », noté exprès.
// « nombre » fait foi, « heures » est facultatif. La dernière ligne d'un jour est celle du dernier produit utilisé.
// « ancien » : un produit retiré, gardé pour nommer les jours passés. « partage » : null tant que la question n'a pas de réponse.
const Nicotine = (() => {
  const JOUR_MS = 86400000;
  const JOURS_DEPART = 7;      // la moyenne de départ : les premiers jours notés
  const JOURS_SEMAINE = 4;     // moins de jours notés : pas de moyenne pour la semaine
  const SEMAINES = 8;
  const MAXIMUM = 200;         // par ligne, pour refuser une faute de frappe

  // --- Vérification ---

  const estObjet = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const absent = (v) => v === null || v === undefined;
  const entre = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  const entierEntre = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const dateValide = (v) => Besoin.dateValide(v);
  const heureValide = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  const mgValide = (v) => entre(v, 0.5, 6);
  const eurosValide = (v) => entre(v, 0.01, 1000);
  const parJourValide = (v) => entierEntre(v, 1, MAXIMUM);
  const parPaquetValide = (v) => entierEntre(v, 1, 100);
  const nomValide = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= 60;
  const nombreValide = (v) => entierEntre(v, 1, MAXIMUM);
  const arretValide = (a) => estObjet(a) && dateValide(a.date) && (absent(a.heure) || heureValide(a.heure));
  const prixValide = (p) => estObjet(p) && dateValide(p.depuis) && eurosValide(p.euros);
  const produitValide = (p) => estObjet(p) && typeof p.id === 'string' && p.id !== '' && nomValide(p.nom) && mgValide(p.mg)
    && (absent(p.ancien) || typeof p.ancien === 'boolean');
  const ligneValide = (l) => estObjet(l) && typeof l.produit === 'string' && l.produit !== '' && mgValide(l.mg) && nombreValide(l.nombre)
    && (absent(l.heures) || (Array.isArray(l.heures) && l.heures.length <= l.nombre && l.heures.every(heureValide)));
  const jourValide = (j) => estObjet(j) && dateValide(j.date) && Array.isArray(j.lignes) && j.lignes.every(ligneValide);
  const fumeeValide = (f) => estObjet(f) && dateValide(f.date) && nombreValide(f.nombre);

  // [test, clé unique]
  const LISTES = { prix: [prixValide, 'depuis'], produits: [produitValide, 'id'], jours: [jourValide, 'date'], fumees: [fumeeValide, 'date'] };
  const SEULES = { arret: arretValide, parJour: parJourValide, parPaquet: parPaquetValide, partage: (v) => typeof v === 'boolean' };

  const creerVide = () => ({ arret: null, parJour: null, parPaquet: null, prix: [], produits: [], jours: [], fumees: [], partage: null });

  function estValide(n) {
    return n === null || (estObjet(n)
      && Object.entries(SEULES).every(([nom, test]) => n[nom] === null || test(n[nom]))
      && Object.entries(LISTES).every(([nom, [test, cle]]) => Array.isArray(n[nom]) && n[nom].every(test) && new Set(n[nom].map((e) => e[cle])).size === n[nom].length));
  }

  // Une valeur abîmée est laissée de côté, les autres sont gardées : cette page ne bloque jamais le reste de l'appli.
  function reparer(n) {
    if (n === undefined || !estObjet(n)) return null;
    if (estValide(n)) return n;
    const sain = creerVide();
    Object.entries(SEULES).forEach(([nom, test]) => { if (test(n[nom])) sain[nom] = n[nom]; });
    Object.entries(LISTES).forEach(([nom, [test, cle]]) => {
      const vus = new Set();
      const liste = (Array.isArray(n[nom]) ? n[nom] : []).map((e) => {
        if (nom !== 'jours' || !estObjet(e) || !Array.isArray(e.lignes) || e.lignes.every(ligneValide)) return e;
        const lignes = e.lignes.map((l) => (estObjet(l) && !ligneValide(l) ? { ...l, heures: [] } : l)).filter(ligneValide);
        return lignes.length ? { ...e, lignes } : null; // sans ligne lisible, le jour n'est pas « Aucune pastille »
      });
      sain[nom] = liste.filter((e) => test(e) && !vus.has(e[cle]) && vus.add(e[cle]));
    });
    return sain;
  }

  // --- Noter ---

  const trouverJour = (n, date) => (n && n.jours.find((j) => j.date === date)) || null;
  const compter = (jour) => (jour ? jour.lignes.reduce((s, l) => s + l.nombre, 0) : 0);
  const peser = (jour) => (jour ? jour.lignes.reduce((s, l) => s + l.nombre * l.mg, 0) : 0);
  const listerHeures = (jour) => (jour ? jour.lignes.flatMap((l) => l.heures || []).sort() : []);
  const produitsActuels = (n) => (n ? n.produits.filter((p) => !p.ancien) : []);
  const memeLigne = (l, { produit, mg }) => l.produit === produit && l.mg === mg;

  // « jour » vaut null pour effacer le jour.
  function remplacerJour(n, date, jour) {
    const jours = n.jours.filter((j) => j.date !== date);
    return { ...n, jours: jour ? [...jours, jour].sort((a, b) => (a.date < b.date ? -1 : 1)) : jours };
  }

  function ajouter(n, date, { id, mg }, heure) {
    const jour = trouverJour(n, date) || { date, lignes: [] };
    const cle = { produit: id, mg };
    const ligne = jour.lignes.find((l) => memeLigne(l, cle)) || { ...cle, nombre: 0, heures: [] };
    const heures = [...(ligne.heures || []), ...(heure ? [heure] : [])].sort();
    return remplacerJour(n, date, { date, lignes: [...jour.lignes.filter((l) => l !== ligne), { ...ligne, nombre: ligne.nombre + 1, heures }] });
  }

  // Retire une pastille. « heure » : celle à oublier. Sinon la dernière heure part seulement s'il y en a trop.
  // Un jour qui n'a plus rien redevient « pas noté », sauf avec « garderVide ».
  function retirer(n, date, cle, heure, garderVide) {
    const jour = trouverJour(n, date);
    const ligne = jour && jour.lignes.find((l) => memeLigne(l, cle));
    if (!ligne) return n;
    const heures = [...(ligne.heures || [])];
    if (heure && heures.includes(heure)) heures.splice(heures.lastIndexOf(heure), 1);
    const nombre = ligne.nombre - 1;
    const lignes = jour.lignes.map((l) => (l === ligne ? { ...l, nombre, heures: heures.slice(0, nombre) } : l)).filter((l) => l.nombre > 0);
    return remplacerJour(n, date, lignes.length || garderVide ? { date, lignes } : null);
  }

  // Le produit que « + » ajoute.
  function dernierProduit(n) {
    const actuels = produitsActuels(n);
    const jour = [...n.jours].filter((j) => j.lignes.length).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const utilises = jour ? [...jour.lignes].reverse().map((l) => actuels.find((p) => p.id === l.produit)) : [];
    return utilises.find(Boolean) || actuels[0] || null;
  }

  // --- La moyenne par jour ---

  // Aujourd'hui n'est pas fini : il ne compte pas encore.
  const joursFinis = (n, aujourdhui) => n.jours.filter((j) => j.date < aujourdhui).sort((a, b) => (a.date < b.date ? -1 : 1));

  function calculerMoyenne(jours) {
    const moyenne = (mesure) => (jours.length ? jours.reduce((s, j) => s + mesure(j), 0) / jours.length : null);
    return { notes: jours.length, pastilles: moyenne(compter), mg: moyenne(peser) };
  }

  // { depart, semaines, derniere, enMg }. « depart » est null avant 7 jours notés. « derniere » : la dernière semaine finie qui a une moyenne.
  function suivre(n, aujourdhui) {
    const finis = joursFinis(n, aujourdhui);
    const premiers = finis.slice(0, JOURS_DEPART);
    const depart = premiers.length === JOURS_DEPART ? calculerMoyenne(premiers) : null;
    const lundi = Outils.lundiDe(aujourdhui);
    const debutAffiche = Outils.decalerDate(lundi, -7 * (SEMAINES - 1));
    const semaines = Array.from({ length: SEMAINES }, (_, i) => {
      const debut = Outils.decalerDate(debutAffiche, 7 * i);
      const fin = Outils.decalerDate(debut, 7);
      const moyenne = calculerMoyenne(finis.filter((j) => j.date >= debut && j.date < fin));
      return { debut, actuelle: debut === lundi, pleine: debut !== lundi && moyenne.notes >= JOURS_SEMAINE, ...moyenne };
    });
    const doses = new Set([...premiers, ...finis.filter((j) => j.date >= debutAffiche)].flatMap((j) => j.lignes.map((l) => l.mg)));
    return { depart, semaines, derniere: [...semaines].reverse().find((s) => s.pleine) || null, enMg: doses.size > 1 };
  }

  // --- Sans cigarette ---

  // Les heures de la montre, sans fuseau : le changement d'heure ne fausse rien.
  const enMs = ({ date, heure }) => Date.parse(date + 'T' + (heure || '00:00') + ':00Z');

  // Si le jour n'existe pas dans le mois, c'est le dernier du mois.
  function ajouterMois(date, mois) {
    const [a, m, j] = date.split('-').map(Number);
    const dernier = new Date(Date.UTC(a, m + mois, 0)).getUTCDate();
    return new Date(Date.UTC(a, m - 1 + mois, Math.min(j, dernier))).toISOString().slice(0, 10);
  }

  // « maintenant » : { date, heure }. Renvoie { ans, mois, jours, heures } depuis l'arrêt.
  function mesurerDuree(arret, maintenant) {
    const fin = enMs(maintenant);
    const [a1, m1] = arret.date.split('-').map(Number);
    const [a2, m2] = maintenant.date.split('-').map(Number);
    let mois = (a2 - a1) * 12 + m2 - m1;
    const apres = (nombre) => enMs({ date: ajouterMois(arret.date, nombre), heure: arret.heure });
    if (mois > 0 && apres(mois) > fin) mois--;
    mois = Math.max(0, mois);
    const suite = Math.max(0, fin - apres(mois));
    return { ans: Math.floor(mois / 12), mois: mois % 12, jours: Math.floor(suite / JOUR_MS), heures: Math.floor((suite % JOUR_MS) / 3600000) };
  }

  function ecrireDuree({ ans, mois, jours, heures }) {
    const parties = [ans && ans + (ans > 1 ? ' ans' : ' an'), mois && mois + ' mois', jours && jours + (jours > 1 ? ' jours' : ' jour')].filter(Boolean);
    return parties.join(', ') || (heures ? heures + (heures > 1 ? ' heures' : ' heure') : 'Moins d\'une heure');
  }

  const compterJours = (arret, maintenant) => Math.max(0, (enMs(maintenant) - enMs(arret)) / JOUR_MS);

  // Chaque prix, et le nombre de jours où il a compté. Le premier prix connu vaut depuis l'arrêt, les suivants à partir de leur date.
  function repartirPrix(arret, prix, maintenant) {
    const fin = enMs(maintenant);
    const tries = [...prix].sort((a, b) => (a.depuis < b.depuis ? -1 : 1));
    return tries.map((p, i) => {
      const debut = i ? Math.max(enMs(arret), enMs({ date: p.depuis })) : enMs(arret);
      const limite = tries[i + 1] ? Math.min(fin, enMs({ date: tries[i + 1].depuis })) : fin;
      return { ...p, jours: Math.max(0, limite - debut) / JOUR_MS };
    });
  }

  // { jours, argent, evitees, fumees, joursFumes }. Une valeur est null s'il manque un réglage.
  function calculerBilan(n, maintenant) {
    if (!n || !n.arret) return null;
    const jours = compterJours(n.arret, maintenant);
    const fumees = n.fumees.filter((f) => f.date >= n.arret.date && f.date <= maintenant.date);
    const nombre = fumees.reduce((s, f) => s + f.nombre, 0);
    return {
      jours, fumees: nombre, joursFumes: fumees.length,
      evitees: n.parJour ? Math.max(0, jours * n.parJour - nombre) : null,
      argent: n.parJour && n.parPaquet && n.prix.length
        ? repartirPrix(n.arret, n.prix, maintenant).reduce((s, p) => s + p.jours * (n.parJour / n.parPaquet) * p.euros, 0) : null
    };
  }

  const enDizaines = (v) => '≈ ' + (Math.round(v / 10) * 10).toLocaleString('fr-FR');

  // --- Écrire ---

  const enTexte = (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const ecrireMg = (mg) => mg.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' mg';
  const ecrireProduit = ({ nom, mg }) => nom + ', ' + ecrireMg(mg);
  const ecrirePastilles = (v) => enTexte(v) + (v >= 2 ? ' pastilles' : ' pastille');
  // « 15 h 10 », « 8 h »
  const ecrireHeure = (heure) => Number(heure.slice(0, 2)) + '\u00a0h' + (heure.endsWith(':00') ? '' : '\u00a0' + heure.slice(3));
  const ecrireEuros = (v) => v.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
  const nommerProduit = (n, id) => { const p = n.produits.find((x) => x.id === id); return p ? p.nom : 'Pastille'; };

  // --- Les cartes de l'assistant ---

  const nomSimple = (nom) => nom.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  const seulement = (objet, noms) => Object.keys(objet).every((nom) => noms.includes(nom));

  function lireLigne(l) {
    if (!estObjet(l) || !nomValide(l.nom) || !mgValide(l.mg)) return null;
    return { nom: l.nom.trim().replace(/\s+/g, ' '), mg: l.mg };
  }

  // Renvoie { journee } ou { reglages }, ou null si la carte est mal formée.
  function lireCarte(c) {
    if (!estObjet(c) || Object.keys(c).length !== 1) return null;
    if (estObjet(c.journee)) {
      const { date, lignes } = c.journee;
      if (!seulement(c.journee, ['date', 'lignes']) || !dateValide(date) || !Array.isArray(lignes) || lignes.length > 20) return null;
      const lues = [];
      for (const l of lignes) {
        const lue = lireLigne(l);
        if (!lue || !nombreValide(l.nombre)) return null;
        const meme = lues.find((x) => nomSimple(x.nom) === nomSimple(lue.nom) && x.mg === lue.mg);
        if (meme) meme.nombre += l.nombre;
        else lues.push({ ...lue, nombre: l.nombre });
      }
      return lues.every((l) => nombreValide(l.nombre)) ? { journee: { date, lignes: lues } } : null;
    }
    const r = c.reglages;
    if (!estObjet(r) || !Object.keys(r).length || !seulement(r, ['arret', 'parJour', 'parPaquet', 'prix', 'produits'])) return null;
    const lu = {};
    if (r.arret !== undefined) {
      if (!arretValide(r.arret)) return null;
      lu.arret = { date: r.arret.date, heure: r.arret.heure || null };
    }
    if (r.parJour !== undefined) { if (!parJourValide(r.parJour)) return null; lu.parJour = r.parJour; }
    if (r.parPaquet !== undefined) { if (!parPaquetValide(r.parPaquet)) return null; lu.parPaquet = r.parPaquet; }
    if (r.prix !== undefined) {
      const prix = [].concat(r.prix);
      if (!prix.length || prix.length > 50 || !prix.every(prixValide) || new Set(prix.map((p) => p.depuis)).size !== prix.length) return null;
      lu.prix = prix.map(({ depuis, euros }) => ({ depuis, euros }));
    }
    if (r.produits !== undefined) {
      const produits = Array.isArray(r.produits) ? r.produits.map(lireLigne) : [];
      if (!produits.length || produits.length > 20 || !produits.every(Boolean)) return null;
      lu.produits = produits;
    }
    return { reglages: lu };
  }

  // Pourquoi une carte n'est plus valable. Vide si elle l'est encore.
  function trouverRaison({ journee, reglages }, maintenant) {
    if (journee) {
      if (journee.date > maintenant.date) return 'cette journée est dans le futur.';
      return journee.date < Outils.decalerDate(maintenant.date, -90) ? 'cette journée a plus de 90 jours.' : '';
    }
    return reglages.arret && enMs(reglages.arret) > enMs(maintenant) ? 'la date d\'arrêt est dans le futur.' : '';
  }

  // Le même nom et la même dose. Un produit retiré revient s'il est de nouveau proposé.
  const trouverProduit = (n, { nom, mg }) => n.produits.find((p) => nomSimple(p.nom) === nomSimple(nom) && p.mg === mg);

  function rangerProduits(n, liste, nouvelId) {
    const produits = [...n.produits];
    liste.forEach((l) => {
      const i = produits.findIndex((p) => p === trouverProduit({ produits }, l));
      if (i < 0) produits.push({ id: nouvelId(), nom: l.nom, mg: l.mg });
      else if (produits[i].ancien) produits[i] = { id: produits[i].id, nom: produits[i].nom, mg: produits[i].mg };
    });
    return { ...n, produits };
  }

  // La journée proposée remplace le total. Les heures déjà notées sont gardées : d'abord sur le même produit, puis là où il y a de la place.
  function appliquerJournee(n, { date, lignes }, nouvelId) {
    const avec = rangerProduits(n, lignes, nouvelId);
    const jour = trouverJour(avec, date);
    const libres = jour ? jour.lignes.map((l) => ({ cle: l, heures: [...(l.heures || [])].sort() })) : [];
    const nouvelles = lignes.map((l) => {
      const ligne = { produit: trouverProduit(avec, l).id, mg: l.mg, nombre: l.nombre, heures: [] };
      const ancienne = libres.find((x) => memeLigne(x.cle, ligne));
      if (ancienne) ligne.heures = ancienne.heures.splice(0, l.nombre);
      return ligne;
    });
    libres.flatMap((l) => l.heures).sort().forEach((heure) => {
      const place = nouvelles.find((l) => l.heures.length < l.nombre);
      if (place) place.heures = [...place.heures, heure].sort();
    });
    return remplacerJour(avec, date, { date, lignes: nouvelles });
  }

  function appliquerReglages(n, { prix, produits, ...reste }, nouvelId) {
    const avec = produits ? rangerProduits(n, produits, nouvelId) : n;
    const nouveaux = prix || [];
    return { ...avec, ...reste, prix: [...avec.prix.filter((p) => !nouveaux.some((x) => x.depuis === p.depuis)), ...nouveaux].sort((a, b) => (a.depuis < b.depuis ? -1 : 1)) };
  }

  const appliquerCarte = (n, carte, nouvelId) => (carte.journee ? appliquerJournee(n || creerVide(), carte.journee, nouvelId) : appliquerReglages(n || creerVide(), carte.reglages, nouvelId));

  const ecrireDate = (date) => Outils.formaterJour(date) + ' ' + date.slice(0, 4);
  const ecrireArret = (a) => ecrireDate(a.date) + (a.heure ? ' à ' + ecrireHeure(a.heure) : '');

  // Chaque valeur proposée, et ce qu'elle remplace.
  function comparer(n, { journee, reglages }) {
    const actuel = n || creerVide();
    if (journee) {
      return journee.lignes.map((l) => ecrireProduit(l) + ' : ' + l.nombre + (trouverProduit(actuel, l) ? '' : ' (nouveau produit)'));
    }
    const suite = (ancien, nouveau) => (absent(ancien) ? '' : ancien === nouveau ? ' (inchangé)' : ' (remplace : ' + ancien + ')');
    const lignes = [];
    const dire = (nom, ancien, nouveau) => lignes.push(nom + ' : ' + nouveau + suite(ancien, nouveau));
    if (reglages.arret) dire('Arrêt du tabac', actuel.arret && ecrireArret(actuel.arret), ecrireArret(reglages.arret));
    if (reglages.parJour) dire('Cigarettes par jour, avant', actuel.parJour, reglages.parJour);
    if (reglages.parPaquet) dire('Cigarettes par paquet', actuel.parPaquet, reglages.parPaquet);
    (reglages.prix || []).forEach((p) => {
      const ancien = actuel.prix.find((x) => x.depuis === p.depuis);
      dire('Prix du paquet à partir du ' + ecrireDate(p.depuis), ancien && ecrireEuros(ancien.euros), ecrireEuros(p.euros));
    });
    (reglages.produits || []).forEach((p) => {
      const connu = trouverProduit(actuel, p);
      lignes.push('Produit : ' + ecrireProduit(p) + (connu && !connu.ancien ? ' (déjà là)' : ''));
    });
    return lignes;
  }

  // Ce qui part chez l'assistant, seulement avec l'accord.
  function decrire(n, debut) {
    if (!n || n.partage !== true) return null;
    return {
      arret: n.arret && { date: n.arret.date, ...(n.arret.heure ? { heure: n.arret.heure } : {}) },
      parJour: n.parJour, parPaquet: n.parPaquet, prix: n.prix.map(({ depuis, euros }) => ({ depuis, euros })),
      produits: produitsActuels(n).map(({ nom, mg }) => ({ nom, mg })),
      jours: n.jours.filter((j) => j.date >= debut).map((j) => ({
        date: j.date, lignes: j.lignes.map((l) => ({ nom: nommerProduit(n, l.produit), mg: l.mg, nombre: l.nombre, heures: l.heures || [] }))
      })),
      cigarettes: n.fumees.filter((f) => f.date >= debut).map(({ date, nombre }) => ({ date, nombre }))
    };
  }

  return {
    creerVide, estValide, reparer, mgValide, eurosValide, parJourValide, parPaquetValide, nomValide, nombreValide, heureValide,
    trouverJour, compter, peser, listerHeures, produitsActuels, remplacerJour, ajouter, retirer, dernierProduit,
    suivre, enMs, mesurerDuree, ecrireDuree, repartirPrix, calculerBilan, enDizaines,
    enTexte, ecrireMg, ecrireProduit, ecrirePastilles, ecrireHeure, ecrireEuros, ecrireDate, ecrireArret, nommerProduit, nomSimple,
    lireCarte, trouverRaison, appliquerCarte, comparer, decrire
  };
})();
