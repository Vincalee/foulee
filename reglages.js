// Réglages : sauvegarder et restaurer les données.
(() => {
  const boutonSauvegarder = document.getElementById('bouton-sauvegarder');
  const boutonRestaurer = document.getElementById('bouton-restaurer');
  const champFichier = document.getElementById('fichier-sauvegarde');
  const zoneMessage = document.getElementById('reglages-message');
  const TEXTE_BOUTON = boutonSauvegarder.textContent;

  let pret = null; // une sauvegarde préparée, en attente d'un second appui

  function afficherMessage(texte, estErreur) {
    zoneMessage.classList.toggle('erreur', Boolean(estErreur));
    zoneMessage.textContent = texte;
  }

  function occuper(occupe) {
    boutonSauvegarder.disabled = occupe;
    boutonRestaurer.disabled = occupe;
  }

  function compter(donnees) {
    const n = donnees.sorties.length;
    return (n === 0 ? 'aucune sortie' : n === 1 ? '1 sortie' : n + ' sorties')
      + ', ' + (donnees.activites.length ? donnees.activites.length + ' autre' + (donnees.activites.length > 1 ? 's activités' : ' activité') : 'aucune autre activité')
      + ' et ' + (donnees.repas.length || 'aucun') + ' repas' + (donnees.plan ? ', avec un plan' : ', sans plan');
  }

  function telecharger(fichier) {
    const adresse = URL.createObjectURL(fichier);
    const lien = document.createElement('a');
    lien.href = adresse;
    lien.download = fichier.name;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(adresse), 60000);
  }

  function oublierPreparation() {
    pret = null;
    boutonSauvegarder.textContent = TEXTE_BOUTON;
  }

  boutonSauvegarder.addEventListener('click', async () => {
    const secondAppui = Boolean(pret);
    occuper(true);
    try {
      if (!pret) {
        afficherMessage('Préparation de la sauvegarde…');
        pret = await Sauvegarde.creer();
      }
      const { fichier, absentes } = pret;
      const note = absentes ? ' Attention : ' + absentes + (absentes > 1 ? ' photos introuvables n\'y sont pas.' : ' photo introuvable n\'y est pas.') : '';

      if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
        try {
          await navigator.share({ files: [fichier] });
          oublierPreparation();
          afficherMessage('Sauvegarde transmise. Vérifie qu\'elle est bien dans Fichiers.' + note);
          return;
        } catch (erreur) {
          if (erreur.name === 'AbortError') {
            oublierPreparation();
            afficherMessage('Sauvegarde annulée.');
            return;
          }
          // Avec beaucoup de photos, la préparation est longue et l'iPhone redemande un appui.
          if (erreur.name === 'NotAllowedError' && !secondAppui) {
            boutonSauvegarder.textContent = 'Enregistrer la sauvegarde';
            afficherMessage('Ta sauvegarde est prête. Touche « Enregistrer la sauvegarde ».');
            return;
          }
        }
      }
      telecharger(fichier);
      oublierPreparation();
      afficherMessage('Fichier de sauvegarde téléchargé.' + note);
    } catch (erreur) {
      oublierPreparation();
      afficherMessage('La sauvegarde n\'a pas pu être créée. ' + erreur.message, true);
    } finally {
      occuper(false);
    }
  });

  // Une sauvegarde préparée puis laissée de côté ne serait plus à jour.
  document.getElementById('bouton-reglages').addEventListener('click', () => {
    oublierPreparation();
    afficherMessage('');
  });

  boutonRestaurer.addEventListener('click', () => {
    oublierPreparation();
    champFichier.click();
  });

  champFichier.addEventListener('change', async () => {
    const fichier = champFichier.files[0];
    if (!fichier) return;
    occuper(true);
    afficherMessage('Vérification de la sauvegarde…');
    try {
      const contenu = Sauvegarde.verifier(await fichier.text());

      let actuelles;
      try {
        actuelles = '(' + compter(Stockage.lire()) + ')';
      } catch (erreur) {
        actuelles = '(illisibles)';
      }
      const question = 'Cette sauvegarde contient ' + compter(contenu.donnees)
        + '. Elle remplacera les données actuelles de ce téléphone ' + actuelles + '. Continuer ?';
      if (!confirm(question)) {
        afficherMessage('Restauration annulée. Rien n\'a changé.');
        return;
      }

      afficherMessage('Restauration en cours…');
      await Sauvegarde.restaurer(contenu);
      document.dispatchEvent(new Event('foulee:donnees-restaurees'));
      afficherMessage('Sauvegarde restaurée : ' + compter(contenu.donnees) + '.');
    } catch (erreur) {
      afficherMessage(erreur.message + ' Tes données actuelles n\'ont pas changé.', true);
    } finally {
      champFichier.value = '';
      occuper(false);
    }
  });
})();
