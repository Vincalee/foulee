// Le panneau qui monte du bas : le détail derrière un appui. Un seul à la fois.
// Il se ferme avec la croix, en touchant à côté, ou en le tirant vers le bas.
const Panneau = (() => {
  const el = (id) => document.getElementById(id);
  const fenetre = el('panneau');
  const contenu = el('panneau-contenu');
  let cle = null;
  let retour = null; // l'élément touché pour ouvrir, repris par VoiceOver à la fermeture

  // Les formulaires du panneau existent déjà dans la page : ils retournent dans la réserve, sans perdre leur saisie.
  function ranger() {
    contenu.querySelectorAll('[data-reserve]').forEach((e) => el('reserve').append(e));
  }

  function remplir(titre, elements) {
    el('panneau-titre').textContent = titre;
    const nouveaux = elements.filter(Boolean);
    [...contenu.querySelectorAll('[data-reserve]')].filter((e) => !nouveaux.some((n) => n.contains(e))).forEach((e) => el('reserve').append(e));
    contenu.replaceChildren(...nouveaux);
  }

  // « nom » : ce que montre le panneau, pour savoir s'il faut le redessiner.
  function ouvrir(nom, titre, elements) {
    if (!cle) retour = document.activeElement;
    cle = nom;
    remplir(titre, elements);
    if (!fenetre.open) {
      fenetre.showModal();
      document.body.classList.add('panneau-ouvert');
    }
    contenu.scrollTop = 0;
    el('panneau-titre').focus({ preventScroll: true });
  }

  // Redessine sans déplacer le panneau, seulement s'il montre encore la même chose.
  function actualiser(nom, titre, elements) {
    if (cle === nom) remplir(titre, elements);
  }

  function fermer() {
    if (!cle) return;
    if (fenetre.open) fenetre.close();
    ranger();
    contenu.replaceChildren();
    cle = null;
    fenetre.style.transform = '';
    document.body.classList.remove('panneau-ouvert', 'saisie-en-cours');
    // La carte a pu être redessinée entre-temps : le même bouton porte le même identifiant.
    const cible = retour && !retour.isConnected && retour.id ? el(retour.id) : retour;
    if (cible && cible.isConnected) cible.focus({ preventScroll: true });
    retour = null;
    document.dispatchEvent(new Event('foulee:panneau-ferme'));
  }

  // Le clavier de l'iPhone passe devant la page : le panneau remonte juste au-dessus, et le champ reste visible.
  const vue = window.visualViewport;
  function suivreClavier() {
    const cache = Math.round(window.innerHeight - vue.height - vue.offsetTop);
    const clavier = fenetre.open && vue.scale === 1 && window.innerHeight - vue.height > 120 ? Math.max(0, cache) : 0;
    fenetre.style.setProperty('--clavier', clavier + 'px');
    fenetre.style.setProperty('--haut-visible', clavier ? Math.round(vue.height) + 'px' : '100dvh');
    if (clavier && contenu.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' });
  }
  if (vue) ['resize', 'scroll'].forEach((nom) => vue.addEventListener(nom, suivreClavier));

  // La touche Échap, ou le geste de retour.
  fenetre.addEventListener('close', () => { if (!fenetre.open) fermer(); });
  el('panneau-fermer').addEventListener('click', fermer);
  fenetre.addEventListener('click', (event) => { if (event.target === fenetre) fermer(); });

  // Tirer l'en-tête vers le bas.
  let depart = null;
  const entete = el('panneau-entete');
  entete.addEventListener('touchstart', (event) => { depart = event.touches[0].clientY; }, { passive: true });
  entete.addEventListener('touchmove', (event) => {
    if (depart === null) return;
    event.preventDefault();
    fenetre.style.transform = 'translateY(' + Math.max(0, event.touches[0].clientY - depart) + 'px)';
  }, { passive: false });
  entete.addEventListener('touchend', (event) => {
    const distance = event.changedTouches[0].clientY - depart;
    depart = null;
    fenetre.style.transform = '';
    if (distance > 90) fermer();
  });
  entete.addEventListener('touchcancel', () => { depart = null; fenetre.style.transform = ''; });

  document.addEventListener('foulee:page', fermer);
  document.addEventListener('foulee:donnees-restaurees', fermer);

  return { ouvrir, actualiser, fermer, montre: (nom) => cle === nom };
})();
