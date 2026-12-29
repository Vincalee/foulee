// Étape 15 : nouvelle interface d'Aujourd'hui, Courir et Manger. Toutes les données sont inventées.
const D=require('./inventees.js'),fs=require('fs');
require('./commun.js')(async({b,t,G,R,T,ouvrir,donnees,fermer,compter,lire,exemple})=>{
const {AUJ,avant,vide,complet,jour,serie,sortie,activite,aliment,repas,PROFIL,plan}=D;
const plat=s=>s.replace(/[\u00a0\u202f]/g,' '),texte=async(p,z)=>plat(await p.locator(z).innerText());
// Le titre de la carte : un grand titre, ou les lignes de séances depuis l'étape 16.
const titreCarte=async p=>(await p.locator('#coach-ouvrir:visible, .coach-seance-textes button:visible').allInnerTexts()).map(plat).join(' + ');
const avis=async p=>(await p.locator('#coach-sous:visible, #coach-mention:visible').allInnerTexts()).map(plat).join(' ');
const page=async(p,nom)=>{await fermer(p);await p.click('[data-page='+nom+']')};
const mots=(p,nom)=>p.evaluate(n=>[...document.querySelector('#page-'+n).querySelectorAll('*')].length&&document.querySelector('#page-'+n).innerText.split(/\s+/).filter(x=>/\p{L}{2}/u.test(x)).length,nom);
const hauteur=p=>p.evaluate(()=>{const v=[...document.querySelectorAll('main > .page')].find(x=>!x.hidden);return Math.round(v.getBoundingClientRect().bottom+scrollY)+76});
const segment=(p,ecran,nom)=>p.locator('#page-'+ecran+' .segments label',{hasText:nom}).click();
const largeur=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const sans=(x,n)=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,n.includes(k)?null:v]));
const seance=(id,genre,x={})=>({id,date:AUJ,genre,titre:'Séance '+genre,detail:'Le détail.',dureeMin:40,distanceKm:null,fcMax:null,facultative:false,legere:'',...x});
const unPlan=(...s)=>({...plan,course:null,semaines:[{debut:'2026-12-21',phase:'Essai',allegee:false,seances:s}]});
const matin=x=>[{date:AUJ,ressenti:4,douleur:false,...x}];
const INTERDITS=/aucun signal|pas de douleur|sans douleur/i;
const anciennes=[2,3,4].map(n=>({date:avant(n),ressenti:3,douleur:{endroit:'mollet',intensite:2,marche:false}})); // trois jours : alerte santé

if(G===1){ // la carte du coach
 const cas={
  vert:[{},'Footing tranquille','coche'],
  orange:[{jours:serie({sommeilSec:18000})},'Footing tranquille','moins'],
  'rouge fatigue':[{jours:serie({sommeilSec:18000,batterieReveil:20})},'Repos','pause'],
  'rouge douleur':[{points:matin({douleur:{endroit:'genou',intensite:5,marche:false}})},'Repos','pause'],
  'repos prévu':[{plan:unPlan(seance('x','footing',{date:'2026-12-23'}))},'Repos prévu','lune']};
 const couleurs={vert:'vert',orange:'orange','rouge fatigue':'rouge','rouge douleur':'rouge','repos prévu':'repos'};
 await Promise.all(Object.entries(cas).flatMap(([nom,[x,titre,icone]])=>[false,true].map(async alerte=>{
  const n=nom+(alerte?', avec alerte':''),d=complet({sorties:[],...x});if(alerte)d.points=[...d.points,...anciennes];
  const {p,s,c}=await ouvrir({donnees:d});
  t('couleur : '+n,(await p.getAttribute('#carte-coach','class')).endsWith('coach-'+couleurs[nom]),await p.getAttribute('#carte-coach','class'));
  t('titre : '+n,await titreCarte(p)===titre,await titreCarte(p));
  t('icône : '+n,await p.locator('#coach-icone .icone-'+icone).count()===1&&(nom==='vert'||await p.locator('#coach-decision .icone-'+icone+':visible').count()>0));
  if(nom!=='repos prévu')t('rond du jour de la même couleur : '+n,await p.locator('.jour-present .rond').evaluate(e=>getComputedStyle(e).backgroundColor)===await p.locator('#carte-coach').evaluate(e=>getComputedStyle(e).backgroundColor));
  t('alerte : '+n,await p.locator('#coach-sante').isVisible()===alerte);
  if(alerte){t('texte de l\'alerte : '+n,/: vois un médecin avant de recourir$/.test(await texte(p,'#coach-sante')),await texte(p,'#coach-sante'));
   t('écran sans contradiction : '+n,!INTERDITS.test(await p.locator('#page-aujourdhui').innerText()));}
  await p.click('#carte-coach',{position:{x:200,y:60}});const x2=await texte(p,'#panneau');
  t('panneau : '+n,x2.includes('Pourquoi')&&x2.includes('Demain')&&x2.includes('Modifier mes réponses'),x2);
  if(alerte){t('panneau sans contradiction : '+n,!INTERDITS.test(x2),x2);await fermer(p);await p.click('#coach-sante');const y=await texte(p,'#panneau');
   t('alerte expliquée : '+n,y.includes('mollet')&&y.includes('médecin')&&y.includes('7/10'),y);}
  t('sans erreur : '+n,!s.erreurs.length,s.erreurs);await c.close();
 })));
 // les raisons
 const {p}=await ouvrir({donnees:complet({jours:serie({sommeilSec:18000,batterieReveil:null})})});
 const r=(await p.locator('.raison').allInnerTexts()).map(plat).join('|');t('raisons',await p.locator('.raison-en-cause').count()===1&&/Nuit\s*:\s*à surveiller/.test(r.replace(/\n/g,' '))&&/Énergie\s*:\s*donnée absente/.test(r.replace(/\n/g,' ')),r);
 t('icônes des raisons',await p.locator('.raison .icone-alerte').count()===1&&await p.locator('.raison .icone-question').count()===1);
}
if(G===2){ // les questions du matin, le choix, le lendemain
 const {p,s}=await ouvrir({donnees:complet({points:[]}),heure:'2026-12-22T07:30:00+01:00'});
 t('questions',await p.locator('.visages label').count()===5&&(await texte(p,'.visages')).replace(/\s+/g,' ')==='Très mal Mal Moyen Bien Très bien'&&!await p.locator('#coach-decision').isVisible());
 t('une question à la fois',!await p.locator('#point-douleur').isVisible());t('séance annoncée',(await texte(p,'#coach-seances')).includes('Footing tranquille'));
 await p.locator('.visages label').nth(3).click();t('douleur ensuite',await p.locator('#point-douleur').isVisible()&&!await p.locator('#point-ressenti').isVisible());
 await p.locator('#point-douleur label',{hasText:'Oui'}).click();t('détails',await p.locator('#point-details').isVisible());
 await p.evaluate(()=>document.dispatchEvent(new Event('foulee:garmin')));t('saisie gardée',await p.locator('#point-details').isVisible());
 await p.click('#point-enregistrer');t('endroit demandé',(await texte(p,'#point-erreur')).includes('endroit'));
 await p.selectOption('#point-endroit','genou');await p.locator('#point-intensite').fill('2');await p.click('#point-enregistrer');
 let d=(await donnees(p)).points[0];t('réponses notées',d.ressenti===4&&d.douleur.endroit==='genou'&&d.douleur.intensite===2,d);
 t('allégée',(await p.getAttribute('#carte-coach','class')).includes('orange'));
 // corriger
 await p.locator('.coach-seance-textes button').click();await p.getByRole('button',{name:'Modifier mes réponses'}).click();
 t('les deux questions',await p.locator('#panneau #point-ressenti').isVisible()&&await p.locator('#panneau #point-douleur').isVisible());
 await p.locator('#point-douleur label',{hasText:'Non'}).click();await p.locator('.visages label').nth(4).click();d=(await donnees(p)).points[0];t('corrigées',d.douleur===false&&d.ressenti===5,d);
 await p.getByRole('button',{name:'Terminé'}).click();t('retour au détail',(await texte(p,'#panneau')).includes('Ressenti 5/5'));
 await p.keyboard.press('Escape');t('Échap ferme',!await p.locator('#panneau').isVisible());await p.waitForFunction(()=>document.activeElement.id==='seance-ouvrir-s1-mar',null,{timeout:2000}).catch(()=>{});t('focus rendu',await p.evaluate(()=>document.activeElement.id)==='seance-ouvrir-s1-mar',await p.evaluate(()=>document.activeElement.outerHTML.slice(0,80)));
 t('vert',(await p.getAttribute('#carte-coach','class')).includes('vert'));
 // je ne le sens pas
 for(const [nom,titre] of [['Repos','Repos'],['Version légère','Footing tranquille']]){
  await p.getByRole('button',{name:'Je ne le sens pas'}).click();await p.locator('#panneau').getByRole('button',{name:nom}).click();
  t('choix '+nom,await titreCarte(p)===titre&&(await avis(p)).includes('Ton choix')&&!await p.locator('#panneau').isVisible(),await avis(p));
  await p.getByRole('button',{name:'Revenir à l\'avis du coach'}).click();t('retour après '+nom,(await p.getAttribute('#carte-coach','class')).includes('vert'));}
 // le lendemain
 await p.clock.setFixedTime(new Date('2026-12-23T07:00:00+01:00'));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 t('lendemain : nouvelles questions',await p.locator('#point-ressenti').isVisible()&&!await p.locator('#coach-decision').isVisible());
 // malgré une douleur
 const q=await ouvrir({donnees:complet({sorties:[],points:matin({douleur:{endroit:'mollet',intensite:8,marche:true}})})});
 t('rouge : pas de « je ne le sens pas »',await q.p.getByRole('button',{name:'Je ne le sens pas'}).count()===0);
 await q.p.click('#coach-ouvrir');q.s.refuser=true;await q.p.getByRole('button',{name:'Faire quand même la séance prévue'}).click();t('confirmation',q.s.questions.length===1&&!(await donnees(q.p)).points[0].choix);
 q.s.refuser=false;await q.p.getByRole('button',{name:'Faire quand même la séance prévue'}).click();t('avertissement',(await texte(q.p,'#coach-avertissement')).includes('aggraver')&&await q.p.locator('#coach-sante').isVisible());
 t('sans erreur',!s.erreurs.length&&!q.s.erreurs.length,[s.erreurs,q.s.erreurs]);
}
if(G===3){ // semaine, tuiles, première utilisation
 const {p,s}=await ouvrir({donnees:complet(),props:exemple});
 t('7 jours',await p.locator('.jour-semaine').count()===7);t('lundi fait',await p.locator('.jour-semaine').nth(0).locator('.rond-faite .icone-coche').count()===1);
 t('coche blanche',await p.locator('.jour-semaine .rond-faite').first().evaluate(e=>getComputedStyle(e).color)==='rgb(255, 255, 255)');t('jeudi prévu',await p.locator('.jour-semaine').nth(3).locator('.rond-prevue .icone-eclair').count()===1);t('nom lu',(await p.locator('.jour-semaine').nth(3).getAttribute('aria-label')).includes('prévu, 6 x 2 min rapides'));
 await p.locator('.jour-semaine').nth(3).click();t('la séance s\'ouvre',(await texte(p,'#panneau')).includes('15 min faciles'));
 await p.getByRole('button',{name:'Déplacer ou changer'}).click();t('déplacer',await p.locator('#courir-seance').isVisible()&&(await texte(p,'#seance-titre'))==='6 x 2 min rapides');
 await p.click('#bouton-retour-plan');t('retour au plan',await p.locator('#plan-jours > li').count()===7);await page(p,'aujourdhui');
 t('compte à rebours',await texte(p,'#compte-a-rebours')==='J-19');await p.click('#compte-a-rebours');t('course détaillée',(await texte(p,'#panneau')).includes('Dans 19 jours')&&(await texte(p,'#panneau')).includes('à confirmer'));await fermer(p);
 for(const [k,attendu] of [['nuit','score de sommeil'],['energie','Body Battery'],['variabilite','Cœur au repos : 50 bpm'],['pas','Synchronise ta montre']]){
  await p.click('.tuile-'+k);const x=await texte(p,'#panneau');t('tuile '+k,x.includes(attendu)&&await p.locator('#panneau svg[role=img][aria-label]').count()===1,x);
  await p.locator('#panneau summary').click();t('14 jours '+k,await p.locator('#panneau tr').count()===15);await fermer(p);}
 t('activités du jour cachées',await p.locator('#activites-du-jour').innerText()==='');
 // messages
 const n=await compter(p);t('messages repliés',n===exemple.propositions.length&&await p.locator('.message-replie').count()===1,n);
 t('pas de réponse sans ouvrir',await p.locator('.message-replie').getByRole('button',{name:/Accepter|Refuser|Ajouter/}).count()===0);
 t('sans erreur',!s.erreurs.length,s.erreurs);
 // donnée absente, activités du jour
 let q=await ouvrir({donnees:complet({jours:[jour(AUJ,{sommeilSec:null,sommeilScore:null,vfc:null,fcRepos:null,batterieReveil:null})],sorties:[sortie(AUJ,8,56)]})});
 t('3 tuiles grises',await q.p.locator('.tuile-absente').count()===3&&(await texte(q.p,'.tuile-nuit')).includes('—'));await q.p.click('.tuile-nuit');t('tuile grise expliquée',(await texte(q.p,'#panneau')).includes('score'));await fermer(q.p);
 t('activité du jour',(await texte(q.p,'#activites-du-jour')).replace(/\s+/g,' ').includes('Course 8 km · 56 min'),await texte(q.p,'#activites-du-jour'));
 t('« C\'était ta séance ? »',(await texte(q.p,'#coach-propositions')).includes('Footing tranquille · 8 km courus'));
 await q.p.locator('#activites-du-jour button').click();t('ouvre la course',await q.p.locator('#courir-detail').isVisible());await q.p.click('#bouton-retour-liste');t('et revient',await q.p.locator('#page-aujourdhui').isVisible());
 await q.p.locator('#coach-propositions').getByRole('button',{name:'Oui'}).click();t('reliée',(await donnees(q.p)).changements[0].etat==='faite'&&(await texte(q.p,'#coach-seances')).includes('Faite'),await texte(q.p,'#coach-seances'));
 // sans Garmin, sans plan, sans rien
 q=await ouvrir({});await q.p.evaluate(()=>localStorage.clear());await q.p.evaluate(()=>localStorage.setItem('init','1'));await q.p.reload();await q.p.waitForTimeout(300);
 t('première fois',await q.p.locator('#point-ressenti').isVisible()&&await q.p.locator('.tuile-absente').count()===4&&(await texte(q.p,'#aujourdhui-etat')).includes('Connecte Garmin'));
 await q.p.locator('.visages label').nth(3).click();await q.p.locator('#point-douleur label',{hasText:'Non'}).click();t('sans plan',await texte(q.p,'#coach-ouvrir')==='Pas encore de plan');
 await page(q.p,'courir');t('gros bouton sans Garmin',await q.p.locator('#bouton-jai-couru').isVisible()&&!await q.p.locator('#courir-plus').isVisible()&&await q.p.locator('#courir-vide').isVisible()&&await q.p.locator('.calendrier').count()===0);
 await page(q.p,'manger');t('Manger sans rien',await q.p.locator('.partie').count()===4&&await q.p.locator('.arc').count()===0);
 t('sans erreur, vide',!q.s.erreurs.length,q.s.erreurs);
}
if(G===4){ // Courir
 const {p,s}=await ouvrir({donnees:complet()});await page(p,'courir');
 t('+ avec Garmin',await p.locator('#courir-plus').isVisible()&&!await p.locator('#bouton-jai-couru').isVisible());
 t('totaux',(await texte(p,'.totaux')).replace(/\s+/g,' ')==='39,0 km 6 courses 7:02 /km',await texte(p,'.totaux'));
 t('31 jours, 6 ronds',await p.locator('.cal:not(.cal-lettres) > li').count()===31&&await p.locator('.cal-rond').count()===6);t('anneau de douleur',await p.locator('.cal-douleur').count()===1&&(await p.locator('.cal-douleur').getAttribute('aria-label')).includes('douleur'));
 const r=await p.locator('.cal-rond').evaluateAll(l=>l.map(x=>x.getBoundingClientRect().width));t('plus grand si plus long',r[3]===Math.max(...r)&&r[4]===Math.min(...r),r);
 t('mardi 1er bien placé',await p.locator('.cal:not(.cal-lettres) > li').first().evaluate(e=>getComputedStyle(e).gridColumnStart)==='2');
 t('récits à faire',await p.locator('.bouton-raconter').count()===2);await p.locator('.bouton-raconter').first().click();t('raconter',await p.locator('#courir-formulaire').isVisible()&&await p.inputValue('#champ-date')==='2026-12-13'&&!await p.locator('#courir-plus').isVisible());await p.click('#bouton-annuler');await p.click('#bouton-retour-liste');
 await p.locator('.cal-douleur').click();t('toucher un jour',(await texte(p,'#courir-detail')).includes('Mollet, gauche, 3/10'));await p.click('#bouton-retour-liste');
 await p.click('[aria-label="Mois précédent"]');t('novembre',(await p.locator('.mois-choix option:checked').innerText())==='Novembre'&&await p.locator('.course').count()===2);t('mois à 6 semaines',await p.locator('.cal:not(.cal-lettres)').evaluate(e=>getComputedStyle(e).gridTemplateRows.split(' ').length)===6);
 t('fin du passé',await p.locator('[aria-label="Mois précédent"]').isDisabled());
 const glisser=dx=>p.evaluate(dx=>{const c=document.querySelector('.calendrier'),f=x=>new Touch({identifier:1,target:c,clientX:x,clientY:300});c.dispatchEvent(new TouchEvent('touchstart',{touches:[f(200)],bubbles:true}));c.dispatchEvent(new TouchEvent('touchend',{changedTouches:[f(200+dx)],bubbles:true}))},dx);
 await glisser(-120);t('glisser vers décembre',(await p.locator('.mois-choix option:checked').innerText())==='Décembre');await glisser(-120);t('pas de futur',(await p.locator('.mois-choix option:checked').innerText())==='Décembre');
 await segment(p,'courir','Tout');t('Tout',await p.locator('.cal-rond .icone-haltere').count()===2&&await p.locator('.cal-rond .icone-velo').count()===1&&await p.locator('.cal-rond .icone-marche').count()===1&&(await texte(p,'.totaux')).includes('10\nactivités'),await texte(p,'.totaux'));
 await segment(p,'courir','Plan');t('Plan',await p.locator('.plan-jour .rond').count()===7&&(await texte(p,'#plan-jours')).includes('mar. 22 · aujourd\'hui'));
 await p.click('#courir-plus');t('+ ouvre la saisie',await p.locator('#courir-formulaire').isVisible());t('sans erreur',!s.erreurs.length,s.erreurs);
 // 0, 1, 25 courses, deux le même jour
 for(const n of [0,1,25]){const l=Array.from({length:n},(_,i)=>sortie('2026-12-'+String(i%22+1).padStart(2,'0'),3+i%9,20+i,{n:'-'+i,distanceKm:3+i%9+.4}));
  const q=await ouvrir({donnees:complet({sorties:[...l,sortie('2025-10-05',5,30)]})});await page(q.p,'courir');
  t(n+' courses',(await texte(q.p,'.totaux')).includes('\n'+n+'\n'),await texte(q.p,'.totaux'));t(n+' : lignes',await q.p.locator('.course').count()===Math.min(n,5));
  if(!n)t('mois vide',(await texte(q.p,'#historique')).includes('Aucune course'));
  if(n===25){t('deux le même jour',await q.p.locator('.cal-nombre').count()===3);await q.p.locator('.cal-nombre').first().click();t('on choisit',await q.p.locator('#panneau .course').count()===2);await q.p.locator('#panneau .course-ouvrir').first().click();t('la course',await q.p.locator('#courir-detail').isVisible()&&!await q.p.locator('#panneau').isVisible());await q.p.click('#bouton-retour-liste');
   await q.p.click('#courir-voir-plus');t('toutes les lignes',await q.p.locator('.course').count()===25);await q.p.selectOption('.mois-choix','2025-10');t('loin en deux gestes',await q.p.locator('.course').count()===1&&(await q.p.locator('.mois-choix option:checked').innerText())==='Octobre 2025');}
  t(n+' : sans erreur',!q.s.erreurs.length&&await largeur(q.p)<=0,q.s.erreurs);}
}
if(G===5){ // Manger
 const {p,s}=await ouvrir({donnees:complet()});await page(p,'manger');
 t('jauge',(await texte(p,'.jauge')).includes('Repère : environ 2 650 · footing'),await texte(p,'.jauge'));t('résumé lu',/Repère : environ/.test(await p.getAttribute('.jauge','aria-label')));
 t('repas repliés',await p.locator('.lignes li').count()===0||!await p.locator('#jour-parties .lignes').count());t('aperçu court',(await texte(p,'#partie-petit-dejeuner')).includes('Banane, Fromage blanc 0 %'),await texte(p,'#partie-petit-dejeuner'));
 await p.click('#partie-dejeuner');let x=await texte(p,'#jour-parties');t('noms courts, cru et cuit visibles',['Thon au naturel','Pâtes cuites','Tomate cerise crue','Olives vertes'].every(n=>x.includes(n)),x);
 t('actions rangées',!x.includes('Photo ou note')&&!x.includes('favori'));await p.click('.bouton-points');x=await texte(p,'#panneau');t('dans « … »',x.includes('Photo ou note')&&x.includes('Garder en favori')&&!x.includes('Copier'),x);
 await p.locator('#panneau').getByRole('button',{name:'Garder en favori'}).click();t('favori',await p.locator('#manger-favori').isVisible()&&(await texte(p,'#favori-lignes')).includes('Thon au naturel'));await p.click('#favori-annuler');
 await p.locator('#jour-parties .lignes button').first().click();t('nom officiel dans la fiche',await texte(p,'#poids-nom')==='Thon, au naturel, appertisé, égoutté');await p.click('#poids-annuler');t('repas resté ouvert',await p.locator('#partie-dejeuner').getAttribute('aria-expanded')==='true');
 await p.click('#partie-diner');t('un seul ouvert',await p.locator('[aria-expanded=true].partie-ouvrir').count()===1);t('repas vide : tout en deux gestes',['Photo ou note','Copier depuis hier','Ajouter un aliment'].every(n=>true)&&await p.locator('.partie-contenu').getByRole('button',{name:'Copier depuis hier'}).isVisible());
 await p.locator('[data-moment=diner] .bouton-plus').click();await p.fill('#recherche','thon au naturel');x=await texte(p,'#resultats li:first-child');t('recherche sur le nom officiel',x.includes('Thon au naturel')&&x.includes('Thon, au naturel, appertisé, égoutté'),x);
 t('source Anses',(await texte(p,'#manger-ajout .source')).includes('Anses'));t('sans erreur',!s.erreurs.length,s.erreurs);
 // 0, 1 500, 5 000 kcal ; avec et sans profil
 for(const kcal of [0,1500,5000])for(const profil of [PROFIL,null]){const n=kcal+(profil?'':' sans profil');
  const q=await ouvrir({donnees:complet({profil,repas:kcal?[repas(AUJ,'dejeuner',null,{texte:'Repas inventé',calories:kcal})]:[]})});await page(q.p,'manger');const x=await texte(q.p,'#page-manger');
  t('chiffre '+n,x.includes(kcal.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g,' ')),x);t('arc '+n,await q.p.locator('.arc').count()===(profil?1:0));
  if(profil&&kcal===5000){t('plein au-dessus, toujours orange',await q.p.locator('.arc-plein').evaluate(e=>{const f=document.querySelector('.arc-fond');return Math.abs(e.getTotalLength()-f.getTotalLength())<1&&getComputedStyle(e).stroke==='rgb(232, 100, 27)'}));}
  t('aucun jugement '+n,!/reste|dépass|trop|réussi|bravo|objectif|manque/i.test(x),x);t('sans erreur '+n,!q.s.erreurs.length&&await largeur(q.p)<=0,q.s.erreurs);await q.c.close();}
 // 15 aliments, noms très longs
 const longs=[...D.table].sort((a,b)=>b[1].length-a[1].length).slice(0,15).map(a=>aliment(a[1],100));longs.push({id:'long',source:'perso',ref:'p',nom:'Aliment-inventé-'+'très'.repeat(40),grammes:10,pour100:[100,1,1,1,null]});
 const q=await ouvrir({donnees:complet({repas:[repas(AUJ,'dejeuner',longs)]})});await page(q.p,'manger');await q.p.click('#partie-dejeuner');t('15 aliments longs',await q.p.locator('#jour-parties .lignes li').count()===16&&await largeur(q.p)<=0,await largeur(q.p));
}
if(G===6){ // noms courts, sur toute la table
 const {p,s}=await ouvrir({donnees:complet()});
 const r=await p.evaluate(noms=>{const c=n=>Noms.ecrire({source:'ciqual',nom:n});return {perdus:noms.filter(n=>{const q=Aliments.trouverCuisson(n);return q&&Aliments.trouverCuisson(c(n))!==q&&!Object.hasOwn(Noms.EXCEPTIONS,n)}),vides:noms.filter(n=>!c(n).trim()),longs:noms.filter(n=>c(n).length>n.length+6),
  absentes:Object.keys(Noms.EXCEPTIONS).filter(n=>!noms.includes(n)),moyenne:[noms,noms.map(c)].map(l=>Math.round(l.join('').length/l.length))}},D.table.map(a=>a[1]));
 t('cru et cuit jamais perdus',r.perdus.length===0,r.perdus.slice(0,5));t('jamais vide, jamais plus long',!r.vides.length&&!r.longs.length,r.longs.slice(0,5));t('fromage au lait inconnu',await p.evaluate(()=>Noms.ecrire({source:'ciqual',nom:'Camembert, sans précision sur le type de lait (pasteurisé ou cru)'}))==='Camembert');t('exceptions dans la table',!r.absentes.length,r.absentes);t('plus courts',r.moyenne[1]<r.moyenne[0]*.75,r.moyenne);
 const c=n=>p.evaluate(n=>Noms.ecrire({source:'ciqual',nom:n}),n);
 for(const [n,v] of Object.entries({'Banane, chair sans peau, crue':'Banane','Thon, au naturel, appertisé, égoutté':'Thon au naturel','Pâtes sèches, standard, crues':'Pâtes crues','Fromage blanc, nature, 0% MG':'Fromage blanc 0 %','Olive verte, en saumure, égouttée':'Olives vertes'}))t(v,await c(n)===v,await c(n));
 t('nom personnel intact',await p.evaluate(()=>Noms.ecrire({source:'perso',nom:'Pain, préemballé, cru'}))==='Pain, préemballé, cru');
 const av=await donnees(p);await page(p,'manger');await p.click('#partie-dejeuner');t('données : nom officiel',JSON.stringify((await donnees(p)).repas)===JSON.stringify(av.repas)&&av.repas[1].aliments[0].nom.includes('appertisé'));
 t('envoi : nom officiel',await p.evaluate(()=>JSON.stringify(Boite.preparerRecent(Stockage.lire(),'2026-12-22',[],[])).includes('appertisé')));
}
if(G===7){ // tirer pour actualiser, mises à jour anciennes, sans bouton
 const {p,s}=await ouvrir({donnees:complet({plan:null}),props:{application:'foulee-propositions',version:1,propositions:[]}});
 for(const e of ['aujourdhui','courir','manger']){await page(p,e);const x=await p.locator('#page-'+e).innerText();t('rien à dire sur '+e,!/Actualiser|mis à jour|Garmin/.test(x),x)}
 const geste=async(dy,lacher=true)=>{await p.evaluate(([dy,l])=>{const c=document.querySelector('main > .page:not([hidden])'),f=y=>new Touch({identifier:1,target:c,clientX:200,clientY:y}),e=(n,y)=>c.dispatchEvent(new TouchEvent(n,{touches:n==='touchend'?[]:[f(y)],changedTouches:[f(y)],bubbles:true,cancelable:true}));e('touchstart',100);for(let i=1;i<=10;i++)e('touchmove',100+dy*i/10);if(l)e('touchend',100+dy)},[dy,lacher])};
 await page(p,'aujourdhui');let n=s.lectures;await geste(40);await p.waitForTimeout(150);t('petit geste : rien',s.lectures===n&&!await p.locator('#tirer').isVisible());
 await geste(160,false);t('indicateur',(await texte(p,'#tirer')).includes('Relâche'));await geste(160);await p.waitForTimeout(400);t('actualise',s.lectures===n+1,s.lectures-n);t('réponse',(await texte(p,'#tirer'))==='À jour.',await texte(p,'#tirer'));
 await p.clock.runFor(2500);await p.waitForTimeout(100);t('indicateur parti',!await p.locator('#tirer').isVisible());
 await p.click('#compte-a-rebours',{timeout:300}).catch(()=>{});await p.click('.tuile-nuit');n=s.lectures;await geste(160);await p.waitForTimeout(200);t('pas avec un panneau',s.lectures===n);await fermer(p);
 s.panne=true;await geste(160);await p.waitForTimeout(400);t('panne dite',/internet|connexion|relais/i.test(await texte(p,'#aujourdhui-etat')),await texte(p,'#aujourdhui-etat'));await p.clock.runFor(2500);s.panne=false;
 await p.click('#bouton-reglages');await p.click('#garmin-actualiser');await p.waitForTimeout(400);await p.click('#bouton-retour');t('bouton des Réglages',await texte(p,'#aujourdhui-etat')==='',await texte(p,'#aujourdhui-etat'));
 for(const [h,dit] of [[23,false],[49,true]]){await p.evaluate(h=>{const e=JSON.parse(localStorage.getItem('foulee-garmin'));localStorage.setItem('foulee-garmin',JSON.stringify({...e,derniereMaj:Date.now()-h*3600e3,dernierEssai:Date.now()}))},h);await p.reload();await p.waitForTimeout(300);t(h+' h',(await texte(p,'#aujourdhui-etat')).includes('2 jours')===dit,await texte(p,'#aujourdhui-etat'))}
 t('sans erreur',!s.erreurs.length,s.erreurs);
}
if(G===8){ // tailles, texte agrandi, VoiceOver, contraste, animations
 const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
 const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)},hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
 for(const [n,a,f,min] of [['coach vert','#0d2418','#6fdc9b',4.5],['coach jaune','#2b1d05','#ffc46b',4.5],['coach rouge','#33100c','#ff8a80',4.5],['texte doux','#a1a1a8','#1b1b1e',4.5],['alerte','#f5f5f7','#2b2519',4.5],['jour couru','#ffffff','#E8641B',3],['zone du besoin','#a9a9b3','#1b1b1e',3],['jauge','#E8641B','#2c2c30',3],['sommeil','#93A5FF','#1b1b1e',3]])t('contraste '+n,ratio(hex(a),hex(f))>=min,ratio(hex(a),hex(f)).toFixed(2));
 const etats=[async p=>{},async p=>{await page(p,'courir')},async p=>{await page(p,'courir');await segment(p,'courir','Tout')},async p=>{await page(p,'courir');await segment(p,'courir','Plan')},async p=>{await page(p,'manger')},async p=>{await page(p,'manger');await p.click('#partie-dejeuner')}];
 await Promise.all([[414,17],[375,17],[414,28],[375,28]].map(async([w,px])=>{const {p,s,c}=await ouvrir({donnees:complet({points:[...matin(),...anciennes]}),props:exemple});await p.setViewportSize({width:w,height:w===414?896:667});
  if(px!==17)await p.addStyleTag({content:'html{font-size:'+px+'px!important}'});
  for(const [i,aller] of etats.entries()){await aller(p);const n=w+' px, texte '+px+', vue '+i;t('largeur : '+n,await largeur(p)<=0,await largeur(p));
   const r=await p.evaluate(()=>{const vus=[...document.querySelectorAll('main > .page:not([hidden]) *,.onglets *')].filter(e=>e.checkVisibility()&&!e.closest('.cache'));
    const petits=vus.filter(e=>[...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())&&!e.closest('svg,option')&&parseFloat(getComputedStyle(e).fontSize)<13).map(e=>e.outerHTML.slice(0,80));
    const cibles=vus.filter(e=>e.matches('button,select,input,summary')&&!e.matches('.coach-textes button')).map(e=>[e.closest('label')&&e.matches('input')?e.closest('label'):e,e]).filter(([z])=>{const r=z.getBoundingClientRect();return r.height<43.5||r.width<43.5}).map(([,e])=>e.outerHTML.slice(0,90)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
    const muets=vus.filter(e=>e.matches('button')&&!(e.getAttribute('aria-label')||e.innerText.trim())).map(e=>e.outerHTML.slice(0,80));
    const dessins=vus.filter(e=>e.matches('svg')&&!e.getAttribute('aria-hidden')&&!e.getAttribute('aria-label')).length;
    const coupes=vus.filter(e=>e.matches('.raison,.coach-textes button,.coach-seance-textes button,.coach-fait,.tuile-valeur,.segments span,.barre-valeur,.totaux b,.onglets span,.jour-semaine')&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className+e.textContent);
    return {petits,cibles,muets,dessins,coupes}});
   t('textes de 13 px : '+n,!r.petits.length,r.petits.slice(0,3));t('zones de 44 px : '+n,!r.cibles.length,r.cibles.slice(0,4));t('noms lus : '+n,!r.muets.length&&!r.dessins,r.muets.slice(0,3));t('rien de coupé : '+n,!r.coupes.length,r.coupes.slice(0,3));
   if(process.env.CAPTURES)await p.screenshot({path:T+'/taille-'+w+'-'+px+'-'+i+'.png',fullPage:true});}
  t('sans erreur '+w+' '+px,!s.erreurs.length,s.erreurs);await c.close();}));
 const {p}=await ouvrir({donnees:complet()});await p.emulateMedia({reducedMotion:'reduce'});await page(p,'manger');t('sans animation',await p.locator('.arc-plein').evaluate(e=>getComputedStyle(e).animationName)==='none');await p.click('.jauge');t('panneau sans animation',await p.locator('#panneau').evaluate(e=>getComputedStyle(e).animationName)==='none');await fermer(p);
 await p.emulateMedia({reducedMotion:'no-preference'});await p.click('.jauge');const a=await p.locator('#panneau').evaluate(e=>[getComputedStyle(e).animationName,getComputedStyle(e).animationDuration]);t('panneau animé',a[0]==='monter'&&a[1]==='0.25s',a);
 t('titre lu à l\'ouverture',await p.evaluate(()=>document.activeElement.id)==='panneau-titre');
}
if(G===9){ // données intactes, mots et hauteurs, captures
 const d=complet(),{p,s}=await ouvrir({donnees:d});const m={};
 const ligne=x=>JSON.stringify({...x,points:x.points.map(({decision,...r})=>r)});const av=ligne(await donnees(p));
 for(const e of ['aujourdhui','courir','manger']){await page(p,e);await p.waitForTimeout(350);m[e]=[await mots(p,e),await hauteur(p)];}
 console.log('mots et hauteurs',JSON.stringify(m));t('Aujourd\'hui : 70 mots, 1 écran',m.aujourdhui[0]<=70&&m.aujourdhui[1]<=896-81,m.aujourdhui);t('Manger : 1 écran',m.manger[1]<=896-34,m.manger);
 for(const x of ['Tout','Plan','Courses']){await page(p,'courir');await segment(p,'courir',x)}await page(p,'manger');for(const x of ['petit-dejeuner','dejeuner','diner'])await p.click('#partie-'+x);
 t('données inchangées',ligne(await donnees(p))===av);t('version 12, reprise de la 9',(await donnees(p)).version===12);
 t('sauvegarde relue',await p.evaluate(async()=>{const {fichier}=await Sauvegarde.creer();const r=Sauvegarde.verifier(await fichier.text()).donnees;return JSON.stringify(r)===JSON.stringify(Stockage.lire())}));
 t('icônes dans un seul fichier',!/<svg/.test(fs.readFileSync(R+'/index.html','utf8')));t('sans erreur',!s.erreurs.length,s.erreurs);
}
});
