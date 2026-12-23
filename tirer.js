// Tirer l'écran vers le bas : Garmin et les messages de l'assistant sont mis à jour.
(() => {
  const SEUIL = 50;
  const DUREE_REPONSE_MS = 1800;
  const indicateur = document.getElementById('tirer');
  const texte = document.getElementById('tirer-texte');
  let depart = null;    // où le doigt s'est posé, ou null si le geste n'est pas pour nous
  let tire = 0;
  let enCours = false;

  // Seulement en haut d'un écran, jamais pendant une saisie ni avec un panneau ouvert.
  const listeVisible = () => ['page-aujourdhui', 'courir-liste', 'manger-liste', 'page-progres'].some((id) => document.getElementById(id).offsetParent !== null);
  const possible = () => !enCours && Garmin.estConnecte() && window.scrollY <= 0 && listeVisible() && !document.querySelector('dialog[open]') && !document.body.classList.contains('saisie-en-cours');

  function placer(distance) {
    tire = distance;
    indicateur.hidden = !distance && !enCours;
    indicateur.style.height = distance + 'px';
    indicateur.classList.toggle('pret', distance >= SEUIL);
    if (!enCours) texte.textContent = distance >= SEUIL ? 'Relâche pour actualiser' : 'Tire pour actualiser';
  }

  async function lancer() {
    enCours = true;
    indicateur.classList.add('en-cours');
    placer(44);
    texte.textContent = 'Mise à jour…';
    try {
      await Garmin.actualiser();
      const messages = await Assistant.chercher(true);
      texte.textContent = Garmin.probleme() || (messages === 'Rien de nouveau.' ? '' : messages) || 'À jour.';
      indicateur.classList.remove('en-cours');
      await new Promise((suite) => { setTimeout(suite, DUREE_REPONSE_MS); });
    } finally {
      enCours = false;
      indicateur.classList.remove('en-cours');
      placer(0);
    }
  }

  document.addEventListener('touchstart', (event) => {
    depart = event.touches.length === 1 && possible() ? { x: event.touches[0].clientX, y: event.touches[0].clientY, sur: false } : null;
  }, { passive: true });
  document.addEventListener('touchmove', (event) => {
    if (!depart) return;
    const x = event.touches[0].clientX - depart.x;
    const y = event.touches[0].clientY - depart.y;
    // Un geste vers le côté ou vers le haut n'est pas pour nous.
    if (!depart.sur && (y < 8 || Math.abs(x) > y)) {
      if (y < -8 || Math.abs(x) > 8) depart = null;
      return;
    }
    depart.sur = true;
    event.preventDefault();
    placer(Math.min(110, Math.max(0, y - 8) * 0.6));
  }, { passive: false });
  const finir = (event) => {
    if (!depart) return;
    depart = null;
    if (event.type === 'touchend' && tire >= SEUIL) lancer();
    else placer(0);
  };
  document.addEventListener('touchend', finir);
  document.addEventListener('touchcancel', finir);
})();
