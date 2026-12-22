// Fabrique et relit les fichiers de sauvegarde : sorties, activités, forme, plan, objectifs, repas, favoris et photos.
const Sauvegarde = (() => {
  const DEBUT_PHOTO = 'data:image/jpeg;base64,';
  const ABIMEE = 'Cette sauvegarde est abîmée ou incomplète.';

  function enTexte(photo) {
    return new Promise((reussir, echouer) => {
      const lecteur = new FileReader();
      lecteur.onload = () => reussir(lecteur.result);
      lecteur.onerror = () => echouer(lecteur.error);
      lecteur.readAsDataURL(photo);
    });
  }

  function enOctets(texte) {
    if (typeof texte !== 'string' || !texte.startsWith(DEBUT_PHOTO)) throw new Error(ABIMEE);
    let brut;
    try {
      brut = atob(texte.slice(DEBUT_PHOTO.length));
    } catch (erreur) {
      throw new Error(ABIMEE);
    }
    const octets = new Uint8Array(brut.length);
    for (let i = 0; i < brut.length; i++) octets[i] = brut.charCodeAt(i);
    // Tous les fichiers JPEG commencent ainsi.
    if (octets[0] !== 0xFF || octets[1] !== 0xD8) throw new Error(ABIMEE);
    return octets.buffer;
  }

  // Renvoie le fichier, et le nombre de photos qui n'ont pas pu y être mises.
  async function creer() {
    const donnees = Stockage.lire();
    const ids = new Set([...donnees.repas, ...donnees.favoris].map((p) => p.photoId).filter(Boolean));
    const photos = [];
    const absentes = new Set();
    for (const id of ids) {
      const photo = await Photos.lire(id);
      if (photo) photos.push(JSON.stringify(id) + ':' + JSON.stringify(await enTexte(photo)));
      else absentes.add(id);
    }
    [...donnees.repas, ...donnees.favoris].forEach((p) => {
      if (absentes.has(p.photoId)) p.photoId = null;
    });

    // Le fichier est assemblé par morceaux, pour ménager la mémoire du téléphone.
    const debut = JSON.stringify({ application: 'foulee', exporteLe: new Date().toISOString(), ...donnees });
    const morceaux = [debut.slice(0, -1), ',"photos":{'];
    photos.forEach((photo, i) => morceaux.push(i ? ',' : '', photo));
    morceaux.push('}}');
    const fichier = new File(morceaux, 'foulee-sauvegarde-' + Outils.dateDuJour() + '.json', { type: 'application/json' });
    return { fichier, absentes: absentes.size };
  }

  // Vérifie entièrement une sauvegarde, sans rien modifier.
  function verifier(texte) {
    let contenu = null;
    try {
      contenu = JSON.parse(texte);
    } catch (erreur) { /* traité juste en dessous */ }
    if (!contenu || typeof contenu !== 'object' || contenu.application !== 'foulee') {
      throw new Error('Ce fichier n\'est pas une sauvegarde de Foulée.');
    }
    if (Number.isInteger(contenu.version) && contenu.version > Stockage.VERSION) {
      throw new Error('Cette sauvegarde vient d\'une version plus récente de l\'appli.');
    }
    const { application, exporteLe, photos: photosTexte, ...reste } = contenu;
    const donnees = Stockage.verifierDonnees(reste);

    const photos = new Map(Object.entries(photosTexte || {}).map(([id, photo]) => [id, enOctets(photo)]));
    const complete = [...donnees.repas, ...donnees.favoris].every((p) => !p.photoId || photos.has(p.photoId));
    if (!complete) throw new Error(ABIMEE);
    return { donnees, photos };
  }

  // Remplace tout, ou ne change rien.
  async function restaurer({ donnees, photos }) {
    // Les photos reçoivent un nouveau nom : elles n'écrasent jamais les actuelles.
    const nouveaux = new Map();
    const aEnregistrer = [];
    const renommer = (plat) => {
      if (!plat.photoId) return plat;
      if (!nouveaux.has(plat.photoId)) {
        const id = Stockage.nouvelIdentifiant();
        nouveaux.set(plat.photoId, id);
        aEnregistrer.push({ id, octets: photos.get(plat.photoId) });
      }
      return { ...plat, photoId: nouveaux.get(plat.photoId) };
    };
    const donneesFinales = { ...donnees, repas: donnees.repas.map(renommer), favoris: donnees.favoris.map(renommer) };

    if (aEnregistrer.length) await Photos.enregistrerTout(aEnregistrer);
    try {
      Stockage.remplacer(donneesFinales);
    } catch (erreur) {
      await Photos.nettoyer(aEnregistrer.map((p) => p.id));
      throw erreur;
    }
    await Photos.nettoyer(); // efface les anciennes photos, devenues inutiles
  }

  return { creer, verifier, restaurer };
})();
