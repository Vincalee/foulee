// Navigation entre les onglets et la page Réglages.
const pages = document.querySelectorAll('.page');
const onglets = document.querySelectorAll('.onglets button');
const boutonReglages = document.getElementById('bouton-reglages');
const boutonRetour = document.getElementById('bouton-retour');

let dernierOnglet = 'aujourdhui';

function afficherPage(nom) {
  const dansReglages = nom === 'reglages';
  if (!dansReglages) dernierOnglet = nom;

  pages.forEach((page) => {
    page.hidden = page.id !== 'page-' + nom;
  });

  onglets.forEach((onglet) => {
    if (onglet.dataset.page === nom) {
      onglet.setAttribute('aria-current', 'page');
    } else {
      onglet.removeAttribute('aria-current');
    }
  });

  boutonReglages.hidden = dansReglages;
  boutonRetour.hidden = !dansReglages;
  window.scrollTo(0, 0);
}

onglets.forEach((onglet) => {
  onglet.addEventListener('click', () => afficherPage(onglet.dataset.page));
});
boutonReglages.addEventListener('click', () => afficherPage('reglages'));
boutonRetour.addEventListener('click', () => afficherPage(dernierOnglet));

// Si une saisie a été interrompue, on revient sur son écran, qui propose de la reprendre.
const ecranInterrompu = Brouillons.dernierEcran();
if (ecranInterrompu) afficherPage(ecranInterrompu);

// Permet à l'appli de s'ouvrir même sans connexion.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js').catch((erreur) => {
    console.error('Service worker non installé :', erreur);
  });
}
