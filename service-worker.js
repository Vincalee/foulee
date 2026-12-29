// Garde une copie de l'appli sur le téléphone.
// Avec connexion : on prend toujours la dernière version. Sans connexion : on prend la copie.
const PREFIXE = 'foulee-';
const CACHE = PREFIXE + 'v18';
const FICHIERS = [
  './',
  'index.html',
  'style.css',
  'outils.js',
  'activites.js',
  'icones.js',
  'plan.js',
  'coach.js',
  'objectifs.js',
  'progres.js',
  'portions.js',
  'portions.json',
  'aliments.js',
  'noms.js',
  'aliments.json',
  'repas.js',
  'besoin.js',
  'repere.js',
  'tendances.js',
  'nicotine.js',
  'storage.js',
  'photos.js',
  'brouillons.js',
  'app.js',
  'panneau.js',
  'garmin.js',
  'plan-ecran.js',
  'semaine.js',
  'coach-ecran.js',
  'objectifs-ecran.js',
  'graphiques.js',
  'progres-ecran.js',
  'boite.js',
  'repas-propose.js',
  'assistant.js',
  'tuiles.js',
  'nicotine-ecran.js',
  'aujourdhui.js',
  'calendrier.js',
  'courir.js',
  'aliment-ecran.js',
  'graphiques-repas.js',
  'profil-ecran.js',
  'jauge.js',
  'tendances-ecran.js',
  'manger.js',
  'sauvegarde.js',
  'reglages.js',
  'tirer.js',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(
        noms.filter((nom) => nom.startsWith(PREFIXE) && nom !== CACHE).map((nom) => caches.delete(nom))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const requete = event.request;
  if (requete.method !== 'GET' || new URL(requete.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(requete, { cache: 'no-cache' })
      .then((reponse) => {
        if (reponse.ok) {
          const copie = reponse.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(requete, copie)));
        }
        return reponse;
      })
      .catch(async () => {
        const copie = await caches.match(requete, { ignoreSearch: true });
        if (copie) return copie;
        if (requete.mode === 'navigate') return caches.match('index.html');
        return Response.error();
      })
  );
});
