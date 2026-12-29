// Étape 16 : « C'est fait » dans Aujourd'hui, le vélo dans le plan, les activités Garmin reconnues. Données inventées.
const D=require('./inventees.js');
require('./commun.js')(async({b,t,G,R,T,ouvrir,donnees,fermer,plan:PLAN})=>{
const {AUJ,avant,complet,serie,sortie}=D,HIER=avant(1);
const plat=s=>s.replace(/[\u00a0\u202f]/g,' '),texte=async(p,z)=>plat(await p.locator(z).innerText());
const seance=(id,genre,x={})=>({id,date:AUJ,genre,titre:'Séance '+genre,detail:'Le détail.',dureeMin:30,distanceKm:null,fcMax:null,facultative:false,legere:'',...x});
const unPlan=(...s)=>({...D.plan,course:null,semaines:[{debut:'2026-12-21',phase:'Essai',allegee:false,seances:s}]});
const act=(id,type,min,x={})=>({id,type,date:AUJ,heure:'17:00',distanceKm:null,dureeSec:min*60,fcMoyenne:null,calories:null,...x});
const matin=x=>[{date:AUJ,ressenti:4,douleur:false,...x}];
const gain=seance('g','gainage',{titre:'Gainage',dureeMin:15}),velo=seance('v','velo',{titre:'Vélo tranquille',dureeMin:40,fcMax:130}),foot=seance('f','footing',{titre:'Footing',dureeMin:40});
const J=(s,x={})=>complet({plan:unPlan(...s),sorties:[],activites:[],...x});
const fait=(p,id)=>p.locator('#seance-fait-'+id),ch=async p=>(await donnees(p)).changements;
const attendre=p=>p.waitForTimeout(700); // le temps qu'un double appui ne compte plus
const rond=p=>p.locator('.jour-present .rond').getAttribute('class');
const besoin=(p,date=AUJ,auj=AUJ)=>p.evaluate(([d,a])=>{const j=Besoin.preparer(Stockage.lire(),a).jour(d);return {total:j.besoin.total,n:j.sport.length,noms:j.sport.map(e=>e.texte)}},[date,auj]);
const importer=(p,l)=>p.evaluate(l=>{const r=Stockage.importer(l);document.dispatchEvent(new Event('foulee:garmin'));return r},l);
const proche=(a,b)=>Math.abs(a-b)<.6;

if(G===1){ // le geste, l'annulation, le retour
 const {p,s,c}=await ouvrir({donnees:J([gain,velo])});
 t('deux lignes',await p.locator('.coach-seance-ligne').count()===2&&(await texte(p,'#coach-seances')).includes('40 min · FC max 130'),await texte(p,'#coach-seances'));
 t('ni grande icône ni flèche',!await p.locator('#coach-entete').isVisible());t('pastilles dessous',await p.locator('.raison').count()===4);
 t('nom VoiceOver',await fait(p,'g').getAttribute('aria-label')==='Marquer Gainage comme fait'&&await fait(p,'g').innerText()==='C\'est fait');
 t('rond prévu',(await rond(p)).includes('prevue'));const couleur=await p.getAttribute('#carte-coach','class');
 await fait(p,'g').dblclick();t('un seul geste, double appui sans effet',JSON.stringify(await ch(p))==='[{"id":"g","etat":"faite"}]',await ch(p));
 t('Faite et coche',(await texte(p,'.coach-seance-ligne:first-child')).includes('Faite')&&await fait(p,'g').locator('.icone-coche').count()===1&&!(await texte(p,'.coach-seance-ligne:first-child')).includes('15 min'));
 t('annoncé',await p.locator('#coach-annonce').textContent()==='Gainage : faite.');t('double appui : pas de panneau',!await p.locator('#panneau').isVisible());
 t('journée commencée, sans coche',(await rond(p)).includes('commencee')&&await p.locator('.jour-present .rond .icone-velo').count()===1&&(await p.locator('.jour-present').getAttribute('aria-label')).includes('commencé'));
 t('même couleur',await p.getAttribute('#carte-coach','class')===couleur);t('« je ne le sens pas » reste',await p.getByRole('button',{name:'Je ne le sens pas'}).count()===1);
 await attendre(p);await p.locator('#seance-annuler-g').click();t('annulé',(await ch(p)).length===0&&await fait(p,'g').innerText()==='C\'est fait');
 await c.setOffline(true);await fait(p,'g').click();t('focus gardé',await p.evaluate(()=>document.activeElement.id)==='seance-fait-g');await fait(p,'v').click();t('hors ligne, tout est fait',(await ch(p)).filter(x=>x.etat==='faite').length===2&&(await rond(p)).includes('faite')&&await p.locator('.jour-present .rond .icone-coche').count()===1);
 t('un seul « Annuler »',await p.locator('.coach-annuler').count()===1);t('plus de « je ne le sens pas »',await p.getByRole('button',{name:'Je ne le sens pas'}).count()===0);
 await p.locator('#seance-annuler-v').focus();await p.clock.runFor(8500);t('focus repris par la coche',await p.evaluate(()=>document.activeElement.id)==='seance-fait-v');t('« Annuler » disparaît',await p.locator('.coach-annuler').count()===0);
 await fait(p,'g').click();t('la coche propose',(await texte(p,'#panneau')).includes('Remettre à faire'));await p.locator('#panneau').getByRole('button',{name:'Remettre à faire'}).click();
 t('remise à faire',(await ch(p)).length===1&&!await p.locator('#panneau').isVisible()&&(await rond(p)).includes('commencee'));
 await p.click('#seance-ouvrir-g');t('la ligne ouvre le détail',(await texte(p,'#panneau')).includes('Pourquoi'));await fermer(p);t('focus rendu',await p.evaluate(()=>document.activeElement.id)==='seance-ouvrir-g');
 await p.locator('.coach-seance-textes p').first().click();t('le reste aussi',await p.locator('#panneau').isVisible());await fermer(p);
 // sauvegarde
 t('sauvegarde relue',await p.evaluate(async()=>{const {fichier}=await Sauvegarde.creer();return JSON.stringify(Sauvegarde.verifier(await fichier.text()).donnees)===JSON.stringify(Stockage.lire())}));
 // minuit : l'écran montre encore la veille
 await c.setOffline(false);await p.clock.setFixedTime(new Date('2026-12-23T00:02:00+01:00'));await fait(p,'g').click();t('après minuit : la bonne séance',(await ch(p)).find(x=>x.id==='g').etat==='faite');
 t('sans erreur',!s.erreurs.length,s.erreurs);
}
if(G===2){ // les couleurs, avant et après les réponses, avec et sans alerte
 const anciennes=[2,3,4].map(n=>({date:avant(n),ressenti:3,douleur:{endroit:'mollet',intensite:2,marche:false}}));
 const cas={vert:[{},['g','v','f'],''],orange:[{jours:serie({sommeilSec:18000})},['g','v','f'],'Version légère'],'rouge fatigue':[{jours:serie({sommeilSec:18000,batterieReveil:20})},[],''],
  'rouge douleur':[{points:matin({douleur:{endroit:'genou',intensite:5,marche:false}})},['g'],''],'avant réponses':[{points:[]},['g','v','f'],'']};
 await Promise.all(Object.entries(cas).flatMap(([nom,[x,ids,mention]])=>[false,true].map(async alerte=>{const n=nom+(alerte?', alerte':'');
  const d=J([gain,velo,foot],x);if(alerte)d.points=[...d.points,...anciennes];const {p,s,c}=await ouvrir({donnees:d});
  const vus=(await p.locator('.coach-fait').evaluateAll(l=>l.map(e=>e.id.slice(12)))).sort().join();t('boutons : '+n,vus===[...ids].sort().join(),vus);
  t('mention : '+n,mention?(await texte(p,'#coach-mention')).trim()===mention&&await p.locator('#coach-mention .icone-moins').count()===1:!await p.locator('#coach-mention').isVisible());
  t('grand titre : '+n,await p.locator('#coach-entete').isVisible()===nom.startsWith('rouge'));t('alerte : '+n,await p.locator('#coach-sante').isVisible()===alerte);
  t('44 px : '+n,await p.locator('.coach-fait').evaluateAll(l=>l.every(e=>e.getBoundingClientRect().height>=44)));
  if(ids.length){const avantC=await p.getAttribute('#carte-coach','class');await fait(p,'g').click();t('fait : '+n,(await ch(p)).length===1&&await p.getAttribute('#carte-coach','class')===avantC);
   if(nom==='avant réponses'){t('questions toujours là',await p.locator('#point-ressenti').isVisible());await p.locator('.visages label').nth(3).click();await p.locator('#point-douleur label',{hasText:'Non'}).click();t('faite après les réponses : '+n,(await texte(p,'#coach-seances')).includes('Faite')&&await p.locator('#coach-decision #coach-seances').count()===1)}}
  if(nom==='rouge fatigue'){await p.evaluate(()=>{Stockage.adapterPlan({seanceId:'g',action:'faire'});document.dispatchEvent(new Event('foulee:plan'))});t('mise de côté mais faite : visible, '+n,await p.locator('.coach-coche').count()===1);}
  t('sans erreur : '+n,!s.erreurs.length,s.erreurs);await c.close()})));
 // les choix
 const {p}=await ouvrir({donnees:J([gain,velo])});
 await p.getByRole('button',{name:'Je ne le sens pas'}).click();await p.locator('#panneau').getByRole('button',{name:'Repos'}).click();t('choix repos : pas de bouton',await p.locator('.coach-fait').count()===0);
 await p.getByRole('button',{name:'Revenir à l\'avis du coach'}).click();await p.getByRole('button',{name:'Je ne le sens pas'}).click();await p.locator('#panneau').getByRole('button',{name:'Version légère'}).click();
 t('choix léger',(await texte(p,'#coach-mention')).includes('Ton choix : version légère')&&await p.locator('.coach-fait').count()===2&&(await texte(p,'#coach-seances')).includes('26 min au lieu de 40'),await texte(p,'#coach-seances'));
 await fait(p,'v').click();t('le choix tient après « C\'est fait »',(await texte(p,'#coach-mention')).includes('Ton choix'));
}
if(G===3){ // courses : raconter d'abord
 const {p,s}=await ouvrir({donnees:J([foot,gain])});
 await fait(p,'f').click();t('raconte ta sortie',await p.locator('#courir-formulaire').isVisible()&&await texte(p,'#formulaire-titre')==='Raconte ta sortie'&&(await texte(p,'#formulaire-seance')).includes('« Footing »')&&await p.inputValue('#champ-date')===AUJ);t('rien avant d\'enregistrer',(await ch(p)).length===0);
 await p.click('#bouton-annuler');t('annuler revient',await p.locator('#page-aujourdhui').isVisible()&&(await ch(p)).length===0&&(await donnees(p)).sorties.length===0);
 await fait(p,'f').click();await p.fill('#champ-texte','Récit inventé');await p.reload();await p.waitForTimeout(300);await p.locator('#courir-brouillon').getByRole('button',{name:'Reprendre'}).click();t('brouillon : séance retrouvée',(await texte(p,'#formulaire-seance')).includes('Footing')&&await p.inputValue('#champ-texte')==='Récit inventé');
 await p.locator('#courir-formulaire button[type=submit]').click();let d=await donnees(p);
 t('racontée et reliée',d.sorties.length===1&&d.changements[0].sortieId===d.sorties[0].id&&d.sorties[0].douleur===null&&await p.locator('#page-aujourdhui').isVisible(),d.changements);t('annulable',await p.locator('#seance-annuler-f').count()===1);
 // Garmin arrive ensuite
 const course={id:'999',type:'route',date:AUJ,heure:'10:00',distanceKm:7,dureeSec:2520,fcMoyenne:140};
 await importer(p,[course]);d=await donnees(p);t('Garmin complète, sans doublon',d.sorties.length===1&&d.sorties[0].distanceKm===7&&d.sorties[0].texte==='Récit inventé',d.sorties);const apres=await besoin(p);t('comptée une fois',apres.n===2,apres);
 await importer(p,[course]);t('pas deux fois',(await donnees(p)).sorties.length===1);
 // Garmin avant l'appui
 const q=await ouvrir({donnees:J([foot,gain])});await importer(q.p,[course]);t('« C\'était ta séance ? » à la place du bouton',await fait(q.p,'f').count()===0&&(await texte(q.p,'#coach-propositions')).includes('C\'était ta séance ?'));
 await q.p.locator('#coach-propositions').getByRole('button',{name:'Oui'}).click();t('même besoin avant et après',proche((await besoin(q.p)).total,apres.total),[await besoin(q.p),apres]);
 // Garmin arrive pendant la saisie
 const r=await ouvrir({donnees:J([foot])});await fait(r.p,'f').click();await r.p.fill('#champ-texte','Pendant');await importer(r.p,[course]);await r.p.locator('#courir-formulaire button[type=submit]').click();d=await donnees(r.p);t('arrivée pendant la saisie',d.sorties.length===1&&d.sorties[0].texte==='Pendant'&&d.sorties[0].distanceKm===7&&d.changements[0].sortieId===d.sorties[0].id,d);
 // avec une durée : on demande
 const u=await ouvrir({donnees:J([foot])});await fait(u.p,'f').click();await u.p.fill('#champ-minutes','40');await u.p.locator('#courir-formulaire button[type=submit]').click();
 const {attente}=await importer(u.p,[course]);t('avec des chiffres : on demande',attente.length===1&&(await donnees(u.p)).sorties.length===1);
 // deux courses Garmin : on ne devine pas
 const w=await ouvrir({donnees:J([foot])});await fait(w.p,'f').click();await w.p.locator('#courir-formulaire button[type=submit]').click();const y=await importer(w.p,[course,{...course,id:'998',distanceKm:3,dureeSec:1200}]);t('deux courses : on demande',y.attente.length===1,y);
 // douleur racontée : le coach en tient compte
 const v=await ouvrir({donnees:J([foot,gain])});await fait(v.p,'f').click();await v.p.locator('#courir-formulaire label',{hasText:'Oui'}).first().click();await v.p.selectOption('#champ-endroit','genou');await v.p.locator('#champ-intensite').fill('6');await v.p.locator('#courir-formulaire button[type=submit]').click();
 t('douleur racontée : rouge',(await v.p.getAttribute('#carte-coach','class')).includes('rouge')&&(await texte(v.p,'#coach-seances')).includes('Faite'));
 t('sans erreur',![s,q.s,r.s,u.s,v.s,w.s].some(x=>x.erreurs.length),[s,q.s,r.s,u.s,v.s,w.s].map(x=>x.erreurs));
}
if(G===4){ // la veille
 const h=(x,g='gainage')=>seance(x,g,{date:HIER,titre:g==='gainage'?'Gainage '+x:'Footing '+x});
 const {p,s}=await ouvrir({donnees:J([h('a'),h('b'),velo])});
 t('une seule ligne',await p.locator('.coach-hier').count()===1&&(await texte(p,'#coach-hier')).includes('Hier : Gainage a. Fait ?'),await texte(p,'#coach-hier'));
 await p.click('#hier-non');t('Non : sautée',(await ch(p))[0].etat==='passee'&&(await texte(p,'#coach-hier')).includes('Sautée.'));await attendre(p);await p.click('#hier-annuler');t('annulable',(await ch(p)).length===0);
 await p.click('#hier-oui');t('Oui : faite',(await ch(p))[0].etat==='faite');await p.clock.runFor(8500);t('puis la suivante',(await texte(p,'#coach-hier')).includes('Gainage b'));
 await p.clock.setFixedTime(new Date('2026-12-23T07:00:00+01:00'));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));t('plus de question sur avant-hier, mais sur hier',(await texte(p,'#coach-hier')).includes('Vélo tranquille')&&!(await texte(p,'#coach-hier')).includes('Gainage'));
 const q=await ouvrir({donnees:J([h('c','footing')])});await q.p.click('#hier-oui');t('course d\'hier : raconter, à sa date',await q.p.locator('#courir-formulaire').isVisible()&&await q.p.inputValue('#champ-date')===HIER);
 const r=await ouvrir({donnees:J([h('c','footing')],{sorties:[sortie(HIER,6,40)]})});await r.p.click('#hier-oui');t('course d\'hier dans Garmin : reliée',(await ch(r.p))[0].sortieId==='s'+HIER);
 const u=await ouvrir({donnees:J([h('a')],{changements:[{id:'a',etat:'passee'}]})});t('déjà répondu : rien',await u.p.locator('#coach-hier').innerText()==='');
 t('sans erreur',![s,q.s,r.s,u.s].some(x=>x.erreurs.length));
}
if(G===5){ // vélo et activités Garmin
 const {p,s}=await ouvrir({donnees:J([velo])});
 // le coach : mêmes décisions que pour un renforcement
 const pareil=await p.evaluate(([v,jours])=>{const f=(g,o)=>{const d=Coach.decider({date:'2026-12-22',seances:[{...v,...o,genre:g}],jours:jours[o.j||0],points:[{date:'2026-12-22',ressenti:4,douleur:o.d||false}],sorties:[],activites:[]});return JSON.stringify(d)};
  const dl=[false,{endroit:'genou',intensite:2,marche:false},{endroit:'genou',intensite:8,marche:true}];return jours.every((_,j)=>dl.every(d=>['','25 min.'].every(legere=>f('velo',{j,d,legere})===f('renfo',{j,d,legere}))))},[velo,[serie(),serie({sommeilSec:18000}),serie({sommeilSec:18000,batterieReveil:20})]]);t('coach : comme le renforcement',pareil);
 t('pas couru, pas à espacer',await p.evaluate(v=>!Plan.GENRES_COURUS.includes('velo')&&Plan.trouverEnchainements([{...v},{...v,id:'w'}]).length===0&&Plan.GENRES.velo==='Vélo',velo));
 t('km de la semaine sans le vélo',await p.evaluate(()=>{const d=Stockage.lire();const g=Progres.listerSemaines?Progres.listerSemaines(d,'2026-12-22',145).find(x=>x.actuelle):null;return !g||g.prevu===0}));
 t('ancien plan toujours valable, vélo accepté, genre inconnu refusé',await p.evaluate(([a,b])=>{const essai=(x)=>{try{Plan.verifierFichier(JSON.stringify(x));return true}catch(e){return false}};const c=structuredClone(b);c.semaines[0].seances[0].genre='natation';return essai(a)&&essai(b)&&!essai(c)},[PLAN,{...unPlan(velo),application:'foulee-plan',version:1}]));
 const types=await p.evaluate(()=>['cycling','indoor_cycling','virtual_ride','e_bike_fitness','bike_commute','mountain_biking','gravel_cycling','cyclocross','bmx','track_cycling_v2','motorcycling_v2','walking','strength_training'].filter(Activites.estVelo).length);t('types de vélo',types===10,types);
 const prevu=await besoin(p);t('besoin prévu',proche(prevu.total-(await p.evaluate(()=>Besoin.preparer(Stockage.lire(),'2026-12-22').jour('2026-12-23').besoin.total)),5*70*40/60),prevu);
 // avant l'appui
 const home=act('i1','indoor_cycling',41,{calories:300});await importer(p,[home]);const x=await texte(p,'#coach-propositions');t('question',x.includes('Vélo d\'intérieur, 41 min : c\'était ta séance ?'),x);t('rien coché tout seul',(await ch(p)).length===0&&(await rond(p)).includes('prevue'));
 const sansReponse=await besoin(p);t('comptée une fois sans réponse',sansReponse.n===1);
 await p.locator('#coach-propositions').getByRole('button',{name:'Oui'}).click();t('Oui : reliée',JSON.stringify(await ch(p))==='[{"id":"v","etat":"faite","activiteId":"i1"}]',await ch(p));t('même besoin après Oui',(await besoin(p)).total===sansReponse.total);
 const envoi=await p.evaluate(()=>Boite.preparerRecent(Stockage.lire(),'2026-12-22',[],[]));t('boîte : séance et activité',envoi.changementsDuPlan[0].activiteId==='i1'&&envoi.activites[0].id==='i1'&&envoi.changementsDuPlan[0].etat==='faite');
 // après l'appui
 const q=await ouvrir({donnees:J([velo])});await fait(q.p,'v').click();await importer(q.p,[home]);t('après l\'appui : même besoin, pas de question',(await besoin(q.p)).total===sansReponse.total&&await q.p.locator('.question-seance').count()===0,[await besoin(q.p),sansReponse]);
 await attendre(q.p);await q.p.locator('#seance-annuler-v').click();await fait(q.p,'v').click();t('appui avec la question : reliée',(await ch(q.p))[0].activiteId==='i1');
 // Non
 const r=await ouvrir({donnees:J([velo],{activites:[home]})});await r.p.locator('#coach-propositions').getByRole('button',{name:'Non'}).click();t('Non : plus de question, bouton gardé',await r.p.locator('.question-seance').count()===0&&await fait(r.p,'v').isVisible()&&(await besoin(r.p)).n===2);
 // choix de la plus proche
 const lier=(se,ac)=>p.evaluate(([se,ac])=>[...Plan.associerActivites(Plan.listerSeances(se,[]),ac)].map(([a,b])=>a+b.id).sort().join(),[unPlan(...se),ac]);
 const renfo=seance('r','renfo',{dureeMin:40});
 t('durée la plus proche',await lier([gain,renfo],[act('1','strength_training',38)])==='r1'&&await lier([gain,renfo],[act('1','pilates',12)])==='g1');t('une activité par séance',await lier([gain,renfo],[act('1','strength_training',38),act('2','indoor_cardio',14)])==='g2,r1');
 t('pas de mélange',await lier([gain,renfo,velo,foot],[act('1','walking',40),act('2','yoga',40),act('3','indoor_cycling',5)])==='v3');t('salle de sport et cardio',await lier([renfo],[act('1','fitness_equipment',30)])==='r1'&&await lier([renfo],[act('1','cardio_training',30)])==='r1');
 t('autre jour : non',await lier([velo],[act('1','cycling',40,{date:HIER})])==='');
 // sans calories Garmin
 const u=await ouvrir({donnees:J([velo],{activites:[act('z','cycling',40)]})});t('vélo sans calories : même valeur',proche((await besoin(u.p)).total,prevu.total),await besoin(u.p));
 t('sans erreur',![s,q.s,r.s,u.s].some(x=>x.erreurs.length),[s.erreurs,q.s.erreurs]);
}
if(G===6){ // sautée, remise, déplacée, nouveau plan, données
 const {p,s}=await ouvrir({donnees:J([gain,velo])});const plans=async()=>{await p.click('[data-page=courir]');await p.locator('#page-courir .segments label',{hasText:'Plan'}).click()};
 await plans();t('icône vélo',await p.locator('#plan-jours .icone-velo, #plan-jours .icone-haltere').count()>=1);await p.locator('#plan-jours button',{hasText:'Gainage'}).click();await p.getByRole('button',{name:'Sauter cette séance'}).click();
 t('sautée',(await ch(p))[0].etat==='passee'&&(await texte(p,'#seance-chiffres')).includes('Sautée'));t('remettre en premier',(await p.locator('#seance-boutons button').first().innerText())==='Remettre cette séance');
 await p.click('#bouton-retour-plan');t('dans le plan',(await texte(p,'#plan-jours')).includes('Sautée')&&!/Passée/.test(await texte(p,'#plan-jours')));
 await p.locator('#plan-jours button',{hasText:'Gainage'}).click();await p.getByRole('button',{name:'Remettre cette séance'}).click();t('remise',(await ch(p)).length===0);
 // déplacée à aujourd'hui puis faite
 const q=await ouvrir({donnees:J([{...velo,date:'2026-12-24'}],{changements:[{id:'v',date:AUJ}]})});await fait(q.p,'v').click();t('déplacée puis faite',JSON.stringify((await ch(q.p))[0])===JSON.stringify({id:'v',date:AUJ,etat:'faite'}),await ch(q.p));await attendre(q.p);
 await q.p.locator('#seance-annuler-v').click();t('annuler garde le jour',(await ch(q.p))[0].date===AUJ&&!(await ch(q.p))[0].etat);await importer(q.p,[act('k','cycling',40)]);await fait(q.p,'v').click();
 // nouveau plan
 await q.p.evaluate(n=>{Stockage.remplacerPlan(Plan.verifierFichier(JSON.stringify(n)));document.dispatchEvent(new Event('foulee:plan'))},PLAN);let d=await donnees(q.p);t('nouveau plan : faite et lien gardés',d.changements.some(c=>c.etat==='faite'&&c.activiteId==='k')&&(await texte(q.p,'#coach-seances')).includes('Faite'),d.changements);
 t('reprise de la version 9',d.version===12);t('changement mal formé refusé',await p.evaluate(()=>!Plan.changementValide({id:'a',activiteId:3})&&Plan.changementValide({id:'a',etat:'faite',activiteId:'3'})&&Plan.changementValide({id:'a',etat:'passee'})));
 t('assistant : « sautée »',await p.evaluate(pl=>Boite.essayer({changements:[{seanceId:'g',action:'passer'}]},{...Stockage.lire(),plan:pl,changements:[]},'2026-12-22').lignes[0].endsWith('→ sautée'),unPlan(gain)));
 t('sans erreur',!s.erreurs.length&&!q.s.erreurs.length,[s.erreurs,q.s.erreurs]);
}
if(G===7){ // tailles : 0 à 3 séances, titres longs, texte agrandi
 const long='Renforcement complet des jambes, du dos et des abdominaux avec anticonstitutionnellement',l=[gain,{...velo,titre:long},{...foot,titre:'Footing progressif sur terrain vallonné'}];
 await Promise.all([[414,17],[375,17],[414,28],[375,28]].map(async([w,px])=>{for(const n of [0,1,2,3])for(const etat of ['à faire','question','faite']){const k=`${n} séances, ${w} px, texte ${px}, ${etat}`;
  const {p,s,c}=await ouvrir({donnees:J([...l.slice(0,n),{...gain,id:'h',date:HIER}],etat==='question'?{activites:[act('1','strength_training',15),act('2','indoor_cycling',41)],points:[]}:{jours:serie({sommeilSec:18000})})});
  await p.setViewportSize({width:w,height:w===414?896:667});if(px!==17)await p.addStyleTag({content:'html{font-size:'+px+'px!important}'});if(etat==='faite'&&n)await fait(p,'g').click();
  const r=await p.evaluate(()=>{const v=[...document.querySelectorAll('#page-aujourdhui *')].filter(e=>e.checkVisibility()&&!e.closest('.cache'));
   return {large:document.documentElement.scrollWidth-innerWidth,petits:v.filter(e=>e.matches('#carte-coach button,#coach-hier button')).filter(e=>{const r=e.getBoundingClientRect();return r.height<43.5||r.width<43.5}).map(e=>e.id+e.textContent+Math.round(e.getBoundingClientRect().height)),
    coupes:v.filter(e=>e.matches('#carte-coach button,#carte-coach p,.coach-hier p')&&(e.scrollWidth>e.clientWidth+1)).map(e=>e.textContent),muets:v.filter(e=>e.matches('button')&&!(e.getAttribute('aria-label')||e.innerText.trim())).length,textes:v.filter(e=>e.closest('#carte-coach,#coach-hier')&&[...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())&&parseFloat(getComputedStyle(e).fontSize)<13).length}});
  t(k,r.large<=0&&!r.petits.length&&!r.coupes.length&&!r.muets&&!r.textes&&!s.erreurs.length,[r,s.erreurs]);await c.close()}}));
}
});
