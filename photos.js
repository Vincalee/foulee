// Les photos des repas, rangées sur le téléphone dans IndexedDB,
// qui a beaucoup plus de place que localStorage.
const Photos = (() => {
  const TAILLE_MAX = 1000; // en pixels, sur le grand côté
  const QUALITE = 0.8;
  const MESSAGE_ECHEC = 'La photo n\'a pas pu être enregistrée. Le stockage du téléphone est peut-être plein ou bloqué.';

  // La photo du formulaire ouvert : à ne jamais effacer pendant un nettoyage.
  let photoGardee = null;

  // --- Base de données ---

  let connexion = null;

  function ouvrir() {
    if (!connexion) {
      connexion = new Promise((reussir, echouer) => {
        const demande = indexedDB.open('foulee-photos', 1);
        demande.onupgradeneeded = () => demande.result.createObjectStore('photos');
        demande.onerror = () => echouer(demande.error);
        demande.onsuccess = () => {
          const base = demande.result;
          // Si le téléphone coupe la connexion, on la rouvrira la prochaine fois.
          base.onclose = () => { connexion = null; };
          base.onversionchange = () => { base.close(); connexion = null; };
          reussir(base);
        };
      });
      connexion.catch(() => { connexion = null; });
    }
    return connexion;
  }

  // Lance une opération et attend qu'elle soit vraiment terminée.
  async function operer(mode, action) {
    const base = await ouvrir();
    return new Promise((reussir, echouer) => {
      const transaction = base.transaction('photos', mode);
      const demande = action(transaction.objectStore('photos'));
      transaction.oncomplete = () => reussir(demande ? demande.result : undefined);
      transaction.onabort = () => echouer(transaction.error || new Error('Opération interrompue'));
    });
  }

  // Enregistre plusieurs photos : toutes, ou aucune.
  // On garde les octets bruts, plus fiables que les fichiers sur iPhone.
  async function enregistrerTout(photos) {
    try {
      await operer('readwrite', (reserve) => {
        photos.forEach(({ id, octets }) => reserve.put({ type: 'image/jpeg', octets }, id));
      });
    } catch (erreur) {
      throw new Error(MESSAGE_ECHEC);
    }
  }

  async function lire(id) {
    const photo = await operer('readonly', (reserve) => reserve.get(id));
    return photo ? new Blob([photo.octets], { type: photo.type }) : null;
  }

  // --- Préparation ---

  function chargerImage(fichier) {
    return new Promise((reussir, echouer) => {
      const adresse = URL.createObjectURL(fichier);
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(adresse); reussir(image); };
      image.onerror = () => {
        URL.revokeObjectURL(adresse);
        echouer(new Error('Cette image ne peut pas être lue. Essaie avec une autre photo.'));
      };
      image.src = adresse;
    });
  }

  // Redessine la photo en petit. Le navigateur la remet dans le bon sens,
  // et le nouveau fichier ne contient ni position, ni date, ni modèle d'appareil.
  async function reduire(fichier) {
    const image = await chargerImage(fichier);
    const echelle = Math.min(1, TAILLE_MAX / Math.max(image.naturalWidth, image.naturalHeight));
    const toile = document.createElement('canvas');
    toile.width = Math.max(1, Math.round(image.naturalWidth * echelle));
    toile.height = Math.max(1, Math.round(image.naturalHeight * echelle));
    const dessin = toile.getContext('2d');
    if (!dessin) throw new Error('La photo n\'a pas pu être préparée.');
    dessin.fillStyle = '#fff';
    dessin.fillRect(0, 0, toile.width, toile.height);
    dessin.imageSmoothingQuality = 'high';
    dessin.drawImage(image, 0, 0, toile.width, toile.height);
    const resultat = await new Promise((fini) => toile.toBlob(fini, 'image/jpeg', QUALITE));
    toile.width = 0; // libère la mémoire tout de suite
    if (!resultat) throw new Error('La photo n\'a pas pu être préparée.');
    return resultat;
  }

  // Réduit et enregistre une photo choisie. Renvoie son identifiant.
  async function ajouter(fichier) {
    const petite = await reduire(fichier);
    const id = Stockage.nouvelIdentifiant();
    await enregistrerTout([{ id, octets: await petite.arrayBuffer() }]);
    return id;
  }

  // --- Affichage ---

  // Affiche la photo dans une image déjà placée dans la page.
  async function afficher(image, id) {
    image.dataset.photo = id;
    let photo = null;
    try {
      photo = await lire(id);
    } catch (erreur) { /* traité comme une photo absente */ }
    if (image.dataset.photo !== id) return; // une autre photo a été demandée entre-temps
    if (!photo) {
      image.removeAttribute('src');
      image.alt = 'Photo introuvable';
      return;
    }
    const adresse = URL.createObjectURL(photo);
    image.onload = image.onerror = () => URL.revokeObjectURL(adresse);
    image.src = adresse;
  }

  // --- Ménage ---

  // Peut échouer si les données sont illisibles : dans ce cas, on n'efface rien.
  function photosUtiles() {
    const utiles = Stockage.photosUtilisees();
    const brouillon = Brouillons.lire('manger');
    if (brouillon && brouillon.photoId) utiles.add(brouillon.photoId);
    if (photoGardee) utiles.add(photoGardee);
    return utiles;
  }

  // Efface les photos que plus aucun repas, favori ni brouillon n'utilise.
  // Un échec n'est pas grave : le ménage sera refait à la prochaine ouverture.
  async function nettoyer(candidates) {
    try {
      const ids = candidates || await operer('readonly', (reserve) => reserve.getAllKeys());
      const utiles = photosUtiles();
      const inutiles = ids.filter((id) => id && !utiles.has(id));
      if (!inutiles.length) return;
      await operer('readwrite', (reserve) => { inutiles.forEach((id) => reserve.delete(id)); });
    } catch (erreur) {
      console.error('Ménage des photos remis à plus tard :', erreur);
    }
  }

  const garder = (id) => { photoGardee = id; };

  return { ajouter, lire, enregistrerTout, afficher, nettoyer, garder };
})();
