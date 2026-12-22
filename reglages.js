// Réglages : sauvegarder et restaurer les données.
(() => {
  const boutonSauvegarder = document.getElementById('bouton-sauvegarder');
  const boutonRestaurer = document.getElementById('bouton-restaurer');
  const champFichier = document.getElementById('fichier-sauvegarde');
  const zoneMessage = document.getElementById('reglages-message');

  function afficherMessage(texte, estErreur) {
    zoneMessage.classList.toggle('erreur', Boolean(estErreur));
    zoneMessage.textContent = texte;
  }

  const compter = (n) => (n === 0 ? 'aucune sortie' : n === 1 ? '1 sortie' : n + ' sorties');

  function telecharger(fichier) {
    const adresse = URL.createObjectURL(fichier);
    const lien = document.createElement('a');
    lien.href = adresse;
    lien.download = fichier.name;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(adresse), 60000);
    afficherMessage('Fichier de sauvegarde téléchargé.');
  }

  boutonSauvegarder.addEventListener('click', async () => {
    afficherMessage('');
    let fichier;
    try {
      const d = new Date();
      const jour = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      fichier = new File([Stockage.exporter()], 'foulee-sauvegarde-' + jour + '.json', { type: 'application/json' });
    } catch (erreur) {
      afficherMessage(erreur.message, true);
      return;
    }

    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier] });
        afficherMessage('Sauvegarde transmise. Vérifie qu\'elle est bien dans Fichiers.');
        return;
      } catch (erreur) {
        if (erreur.name === 'AbortError') {
          afficherMessage('Sauvegarde annulée.');
          return;
        }
      }
    }
    telecharger(fichier);
  });

  boutonRestaurer.addEventListener('click', () => champFichier.click());

  champFichier.addEventListener('change', async () => {
    const fichier = champFichier.files[0];
    if (!fichier) return;
    afficherMessage('');
    try {
      const donnees = Stockage.lireSauvegarde(await fichier.text());

      let actuelles;
      try {
        actuelles = 'Elle remplacera les données actuelles de ce téléphone (' + compter(Stockage.listerSorties().length) + ').';
      } catch (erreur) {
        actuelles = 'Elle remplacera les données actuelles de ce téléphone, qui sont illisibles.';
      }
      const question = 'Cette sauvegarde contient ' + compter(donnees.sorties.length) + '. ' + actuelles + ' Continuer ?';
      if (!confirm(question)) {
        afficherMessage('Restauration annulée. Rien n\'a changé.');
        return;
      }

      Stockage.remplacer(donnees);
      document.dispatchEvent(new Event('foulee:donnees-restaurees'));
      afficherMessage('Sauvegarde restaurée : ' + compter(donnees.sorties.length) + '.');
    } catch (erreur) {
      afficherMessage(erreur.message + ' Tes données actuelles n\'ont pas changé.', true);
    } finally {
      champFichier.value = '';
    }
  });
})();
