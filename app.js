// Navigation entre les onglets et les pages Réglages, Mes objectifs et Nicotine, qui ont une flèche de retour.
const pages = document.querySelectorAll('main > .page');
const onglets = document.querySelectorAll('.onglets button');
const boutonReglages = document.getElementById('bouton-reglages');
const boutonRetour = document.getElementById('bouton-retour');

const SOUS_PAGES = ['reglages', 'objectifs', 'nicotine'];
let pageActuelle = 'aujourdhui';
let origines = []; // les pages où revenir, de la plus ancienne à la plus récente

function afficherPage(nom, enRevenant) {
  const sousPage = SOUS_PAGES.includes(nom);
  if (!sousPage) origines = [];
  else if (!enRevenant && nom !== pageActuelle) origines.push(pageActuelle);
  pageActuelle = nom;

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

  // Le bouton Réglages suit l'écran affiché, à côté de son titre.
  boutonReglages.hidden = sousPage;
  if (!sousPage) document.querySelector('#page-' + nom + ' .tete-actions').append(boutonReglages);
  boutonRetour.hidden = !sousPage;
  window.scrollTo(0, 0);
  document.dispatchEvent(new Event('foulee:page'));
}

onglets.forEach((onglet) => {
  onglet.addEventListener('click', () => afficherPage(onglet.dataset.page));
});
boutonReglages.addEventListener('click', () => afficherPage('reglages'));
boutonRetour.addEventListener('click', () => afficherPage(origines.pop() || 'aujourdhui', true));

// Si une saisie a été interrompue, on revient sur son écran, qui propose de la reprendre.
const ecranInterrompu = Brouillons.dernierEcran();
if (ecranInterrompu) afficherPage(ecranInterrompu);

// Permet à l'appli de s'ouvrir même sans connexion.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js').catch((erreur) => {
    console.error('Service worker non installé :', erreur);
  });
}
