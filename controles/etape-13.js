// Étape 13 : les repas proposés par l'assistant.
const fs=require('fs');
require('./commun.js')(async({b,t,G,R,T,PORT,ouvrir,donnees,etat,exemple,plan})=>{
exemple.propositions=exemple.propositions.filter(p=>!p.profil); // le profil est vérifié à l'étape 14
const F=(props)=>({application:'foulee-propositions',version:1,propositions:props});
const R1=(al,x={})=>({id:'r1',creeLe:'2026-12-22T20:00:00+01:00',titre:'Ton dîner',repas:{date:'2026-12-22',moment:'diner',aliments:al},...x});
const riz={code:12325,grammes:80},resto={nom:'Restaurant inventé',calories:700};
const pate={nom:'Tarte inventée',grammes:100,garder:true,pour100:{kcal:176,proteines:11.8,glucides:11.9,lipides:9,fibres:null}};
const carte='#aujourdhui-repas .repas-propose',ajout=carte+' >> text=/^Ajouter à|^Ajouter/';
const btn=(p,n,z='#aujourdhui-repas')=>p.locator(z).getByRole('button',{name:n});

if(G===1){ // exemple complet
 const {p,s}=await ouvrir({props:exemple});
 t('lue à l\'ouverture',s.lectures===1,s.lectures);
 t('carte',await p.locator(carte).count()===1);
 const tx=await p.locator(carte).innerText();
 t('6 lignes',await p.locator(carte+' .lignes>li').count()===6);
 t('messages plan',await p.locator('#assistant-cartes .carte-assistant').count()===2);
 t('unité',tx.includes('1 cuillère à soupe · 13,5 g')&&tx.includes('2 œufs · 100 g')&&tx.includes('3 biscuits · 24 g'));
 await p.screenshot({path:T+'/auj.png',fullPage:true});
 await p.click('[data-page=manger]');
 t('carte dans Manger',await p.locator('#manger-repas .repas-propose').count()===1);
 t('largeur',await p.evaluate(()=>document.documentElement.scrollWidth)===414);
 await p.locator('#manger-repas .lignes>li>button').nth(0).click();
 await p.screenshot({path:T+'/manger.png',fullPage:true});
 await btn(p,'Ajouter à mon dîner','#manger-repas').click();
 let d=await donnees(p);t('un repas',d.repas.length===1&&d.repas[0].aliments.length===6,d.repas);
 t('garder',d.alimentsPerso.length===1&&d.alimentsPerso[0].nom==='Tarte inventée');
 t('ref',d.repas[0].aliments[3].ref===d.alimentsPerso[0].id);
 t('unite connue',d.repas[0].aliments[2].unite.id==='oeuf');
 t('jour rafraîchi',(await p.locator('#jour-parties').innerText()).includes('Tarte inventée'));
 t('annulation visible',await p.locator('#annulation').isVisible());
 await p.screenshot({path:T+'/ajoute.png'});
 await p.click('#annulation-bouton');d=await donnees(p);
 t('annulé',d.repas.length===0&&d.alimentsPerso.length===0);t('carte revenue',await p.locator('#manger-repas .repas-propose').count()===1);
 t('réponse oubliée',(await etat(p)).reponses.length===0);
 await btn(p,'Ajouter à mon dîner','#manger-repas').click();await p.clock.runFor(8000);
 t('annulation partie',!await p.locator('#annulation').isVisible());
 t('ajoutee',(await etat(p)).reponses[0].reponse==='ajoutee');
 // correction comme les autres
 await p.locator('#jour-parties .lignes button',{hasText:'2 œufs'}).click();
 t('corriger en unités',await p.inputValue('#poids-nombre')==='2');await p.click('#poids-annuler');
 // envoi à 10 minutes
 t('pas encore envoyé',s.envois.length===0,s.envois.length);
 await p.clock.runFor(601000);await p.waitForTimeout(300);
 const rec=s.envois.find(e=>e[0]==='/boite/recent');t('envoyé',!!rec);
 t('recent réponse',rec[1].propositions.find(x=>x.id==='2026-12-22-b').reponse==='ajoutee');
 t('mesAliments',JSON.stringify(rec[1].mesAliments)===JSON.stringify([{nom:'Tarte inventée',pour100:{kcal:210,proteines:6.5,glucides:24,lipides:9.8,fibres:null}}]),rec[1].mesAliments);
 t('ni secret ni adresse',!/xxxx|relais\.test/.test(JSON.stringify(s.envois)));
 t('sauvegarde relue',await p.evaluate(async()=>{const {fichier}=await Sauvegarde.creer();return Sauvegarde.verifier(await fichier.text()).donnees.repas.length})===1);
 await p.reload();await p.waitForTimeout(400);t('pas réaffichée',await p.locator(carte).count()===0);
 t('sans erreur',!s.erreurs.length,s.erreurs);
}
if(G===2){ // plan, message
 const {p,s}=await ouvrir({props:exemple,donnees:{version:8,sorties:[],repas:[],favoris:[],garminIgnorees:[],activites:[],jours:[],plan:null,changements:[],points:[],objectifs:[],alimentsPerso:[],unitesPerso:[]}});
 await p.evaluate(pl=>{Stockage.remplacerPlan(Plan.verifierFichier(JSON.stringify(pl)));document.dispatchEvent(new Event('foulee:plan'))},plan);
 const z='#assistant-cartes';t('changement en clair',(await p.locator(z).innerText()).includes('dimanche → samedi'),await p.locator(z).innerText());
 await btn(p,'Accepter',z).click();t('plan changé',(await donnees(p)).changements.length===1);
 await btn(p,'J\'ai lu',z).click();t('plan vidé',await p.locator(z+' .carte-assistant').count()===0);
 t('repas toujours là',await p.locator(carte).count()===1);
 const r=(await etat(p)).reponses.map(x=>x.reponse).join();t('réponses plan',r==='acceptee,lue',r);
 s.plan=plan;s.plan.nom='Autre';await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(200);
 t('nouveau plan',(await p.locator('#page-aujourdhui .boite-recherche').innerText()).includes('Un nouveau message'),await p.locator('#page-aujourdhui .boite-recherche').innerText());
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===3){ // modification, retrait, refus, double
 const props=F([R1([riz,resto,pate])]);const {p,s}=await ouvrir({props});
 const l=i=>p.locator(carte+' .lignes>li').nth(i);
 await l(0).locator('button').first().click();await p.fill('#aujourdhui-repas-quantite','60');
 t('ligne vive',(await l(0).innerText()).includes('60 g'));
 // un échange pendant la saisie ne casse rien
 await p.evaluate(()=>document.dispatchEvent(new Event('foulee:assistant')));
 t('focus gardé',await p.evaluate(()=>document.activeElement.id)==='aujourdhui-repas-quantite');
 await p.fill('#aujourdhui-repas-quantite','abc');await btn(p,'Ajouter à mon dîner').click();
 t('poids faux',(await p.locator(carte+' .message.erreur').innerText()).includes('5 000')&&(await donnees(p)).repas.length===0);
 await p.fill('#aujourdhui-repas-quantite','60');
 await l(1).locator('button').first().click();await btn(p,'Retirer').click();
 t('barré',await p.locator(carte+' .retire').count()===1);
 await p.screenshot({path:T+'/modif.png',fullPage:true});
 await btn(p,'Ajouter à mon dîner').click();
 let d=await donnees(p);t('modifié',d.repas[0].aliments.map(a=>a.grammes).join()==='60,100',d.repas[0]);
 const r=(await etat(p)).reponses[0];t('modifiee',r.reponse==='modifiee'&&r.modifications.length===2);
 // double : deuxième proposition, même tarte et même riz à 60
 s.props=F([R1([{...riz,grammes:60},resto,pate],{id:'r2'})]);await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(300);
 t('nouveau',(await p.locator('#page-aujourdhui .boite-recherche').innerText()).includes('Un nouveau message'));
 t('déjà noté',(await p.locator(carte).innerText()).split('Déjà noté dans ton dîner').length===3);
 await btn(p,'Ajouter à mon dîner').click();t('pas ajouté sans choix',(await donnees(p)).repas[0].aliments.length===2);
 await p.screenshot({path:T+'/double.png',fullPage:true});
 await btn(p,'Ajouter seulement le reste').click();d=await donnees(p);t('reste',d.repas.length===1&&d.repas[0].aliments.length===3);t('perso sans double',d.alimentsPerso.length===1);
 await p.click('#annulation-bouton');t('annule complète',(await donnees(p)).repas[0].aliments.length===2&&(await donnees(p)).alimentsPerso.length===1);
 await btn(p,'Ajouter à mon dîner').click();await btn(p,'Tout ajouter quand même').click();t('tout',(await donnees(p)).repas[0].aliments.length===5&&(await donnees(p)).alimentsPerso.length===1);
 s.props=F([R1([riz],{id:'r3'})]);await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(300);
 await btn(p,'Refuser').click();t('refus',(await etat(p)).reponses.at(-1).reponse==='refusee'&&(await donnees(p)).repas[0].aliments.length===5);
 // tout retirer
 s.props=F([R1([riz],{id:'r4'})]);await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(300);
 await l(0).locator('button').first().click();await btn(p,'Retirer').click();await btn(p,'Ajouter à mon dîner').click();
 t('vide refusé',(await p.locator(carte).innerText()).includes('Il ne reste aucun aliment'));
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===4){ // mal formées, une par une, avec une bonne
 const m=(al,rep={},x={})=>({...R1(al),repas:{date:'2026-12-22',moment:'diner',aliments:al,...rep},...x});
 const mauvaises={
  'grammes 0':m([{...riz,grammes:0}]),'négatif':m([{...riz,grammes:-5}]),'5001':m([{...riz,grammes:5001}]),'texte':m([{...riz,grammes:'80'}]),
  'code texte':m([{code:'12325',grammes:80}]),'code -1':m([{code:-1,grammes:80}]),'sans grammes':m([{code:12325}]),'kcal 901':m([{...pate,pour100:{kcal:901}}]),
  'somme':m([{...pate,pour100:{kcal:300,proteines:60,glucides:60}}]),'prot 101':m([{...pate,pour100:{kcal:300,proteines:101}}]),'kcal absent':m([{...pate,pour100:{proteines:1}}]),
  'cal 10001':m([{nom:'x',calories:10001}]),'cal 0':m([{nom:'x',calories:0}]),'nom vide':m([{nom:' ',calories:10}]),'nom long':m([{nom:'x'.repeat(201),calories:10}]),'sans valeurs':m([{nom:'x',grammes:10}]),
  'nombre 501':m([{...riz,unite:'bol',nombre:501}]),'unité seule':m([{...riz,unite:'bol'}]),'garder':m([{...pate,garder:'oui'}]),
  'vide':m([]),'41':m(Array(41).fill(riz)),'date fausse':m([riz],{date:'2026-02-30'}),'moment':m([riz],{moment:'brunch'}),'moment proto':m([riz],{moment:'toString'}),
  'null':null,'aliment null':m([null]),'les deux':m([riz],{},{changements:[{seanceId:'a',action:'passer'}]}),'genre inconnu':{id:'z',creeLe:'2026-12-22T20:00:00Z',titre:'z',seance:{a:1}},'repas null':{...R1([riz]),repas:null}};
 const {p,s}=await ouvrir({props:F([])});
 for(const [n,x] of Object.entries(mauvaises)){
  const r=await p.evaluate(c=>Boite.verifierPropositions(c),F([x&&{...x,id:'mauvaise'},R1([riz],{id:'bonne'})]));
  t('mal formée '+n,r.propositions.length===1&&r.propositions[0].id==='bonne'&&r.avertissement!=='',r);}
 t('40 acceptés',(await p.evaluate(c=>Boite.verifierPropositions(c),F([m(Array(40).fill(riz))]))).propositions.length===1);
 // affichage : futur, vieux, 30 jours, inconnu, HTML
 const g=(id,date,al)=>({...R1(al,{id}),repas:{date,moment:'collation',aliments:al}});
 const html='<img src=x onerror="window.pirate=1">';
 s.props=F([g('futur','2026-12-23',[riz]),g('vieux','2026-11-21',[riz]),g('limite','2026-11-22',[riz]),g('inconnu','2026-12-22',[{code:999999,grammes:50}]),g('mixte','2026-12-22',[{code:999999,grammes:50},{...riz,nom:'Faux nom',pour100:{kcal:1}}]),
  {...g('html','2026-12-22',[{nom:html,calories:10}]),titre:html,message:html},{...R1([]),id:'mauvais'},{id:'msg',creeLe:'2026-12-22T20:00:00Z',titre:'Message'}]);
 await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(500);
 const c=await p.locator(carte).allInnerTexts();t('6 cartes',c.length===6,c.length);
 const de=id=>p.locator(carte+`[data-id=${id}]`);
 t('futur',(await de('futur').innerText()).includes('dans le futur')&&await de('futur').getByRole('button').count()===1);
 t('vieux',(await de('vieux').innerText()).includes('plus de 30 jours'));
 t('30 jours ok',await de('limite').getByRole('button',{name:'Ajouter à ma collation'}).count()===1);
 t('inconnu',(await de('inconnu').innerText()).includes('Plus valable'));
 const mx=await de('mixte').innerText();t('mixte',mx.includes('Un aliment n\'est pas dans ta table')&&!mx.includes('Faux nom'),mx);
 t('html inerte',(await de('html').innerText()).includes('<img')&&await p.evaluate(()=>window.pirate===undefined&&!document.querySelector('.repas-propose img')));
 t('message reste',(await p.locator('#assistant-cartes').innerText()).includes('illisible')&&await p.locator('#assistant-cartes .carte-assistant').count()===1);
 await de('mixte').getByRole('button',{name:/^Ajouter/}).click();
 const d=await donnees(p);t('table du téléphone',d.repas[0].aliments.length===1&&d.repas[0].aliments[0].pour100[0]!==1&&!('unite' in d.repas[0].aliments[0]));
 t('inconnu signalé',(await etat(p)).reponses[0].modifications[0].includes('999999'));
 await de('limite').getByRole('button',{name:/^Ajouter/}).click();t('autre jour',(await p.innerText('#annulation-texte')).includes('du 22 novembre')&&(await donnees(p)).repas.some(r=>r.date==='2026-11-22'));
 await p.screenshot({path:T+'/cas.png',fullPage:true});
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===5){ // cadence, hors ligne, panne, minuit, stockage plein, arrêt
 const {p,s,c}=await ouvrir({props:F([R1([riz],{id:'m1'})]),heure:'2026-12-22T23:50:00+01:00'});
 const retour=()=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 t('1 lecture',s.lectures===1);await retour();await p.waitForTimeout(100);t('moins d\'une minute',s.lectures===1);
 await p.reload();await p.waitForTimeout(300);t('réouverture <1min',s.lectures===1,s.lectures);
 await p.clock.runFor(61000);await retour();await p.waitForTimeout(200);t('après une minute',s.lectures===2,s.lectures);
 await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(200);t('bouton sans attendre',s.lectures===3);
 t('rien de nouveau',(await p.locator('#page-aujourdhui .boite-recherche').innerText()).includes('Rien de nouveau'));
 t('aucun envoi avant 10 min',s.envois.length===0);
 s.panne=true;await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(200);
 t('panne dite',(await p.locator('#page-aujourdhui .boite-recherche').innerText()).includes('connexion internet'));t('carte gardée',await p.locator(carte).count()===1);
 await c.setOffline(true);await p.clock.setFixedTime(new Date('2026-12-23T00:05:00+01:00'));await retour();
 t('minuit : jour du repas',(await p.locator(carte).innerText()).includes('22 décembre'));
 await p.evaluate(()=>{window.vrai=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='foulee-donnees')throw new Error('plein');return vrai.call(this,k,v)}});
 await btn(p,/^Ajouter à/).click();t('plein : rien noté',(await p.locator(carte).innerText()).includes('échoué')&&(await etat(p)).reponses.length===0);
 await p.evaluate(()=>{Storage.prototype.setItem=window.vrai});
 await btn(p,/^Ajouter à/).dblclick().catch(()=>{});const d=await donnees(p);
 t('hors ligne, une fois, bon jour',d.repas.length===1&&d.repas[0].date==='2026-12-22'&&d.repas[0].heure==='19:30'&&d.repas[0].aliments.length===1,d.repas);
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===6){ // table absente
 const {p,s,c}=await ouvrir({props:F([])});await c.route('**/aliments.json',r=>r.abort());
 s.props=F([R1([riz]),R1([resto],{id:'x2'})]);await btn(p,'Chercher un message','#page-aujourdhui').click();await p.waitForTimeout(400);
 t('table absente',(await p.locator(carte).first().innerText()).includes('n\'a pas pu être lue'));t('sans code, ajoutable',await btn(p,/^Ajouter à/).count()===1);
 await c.unroute('**/aliments.json');await btn(p,'Réessayer').click();await p.waitForTimeout(400);t('réessai',await btn(p,/^Ajouter à/).count()===2);
}
if(G===7){ // envoi pendant une lecture ; arrêt ; saisie ailleurs
 const {p,s}=await ouvrir({props:F([R1([riz])]),etat:{dernierPassage:0}});
 await p.clock.runFor(4000);await p.waitForTimeout(300);t('premier envoi',s.envois.some(e=>e[0]==='/boite/recent'));t('une seule lecture',s.lectures===1,s.lectures);
 const n=s.envois.length;await p.click('#bouton-reglages');
 await p.evaluate(()=>{document.querySelector('.boite-recherche button').click();document.getElementById('assistant-envoyer').disabled=false;document.getElementById('assistant-envoyer').click()});await p.waitForTimeout(500);
 t('envoi après lecture',s.envois.length>n,s.envois.length-n);
 await p.click('#bouton-retour');await p.click('[data-page=manger]');await p.locator('#jour-parties').getByRole('button',{name:'Photo ou note'}).first().click();await p.fill('#repas-texte','note inventée');
 await p.evaluate(()=>document.querySelector('[data-page=aujourdhui]').click());await btn(p,/^Ajouter à/).click();await p.click('#annulation-bouton');
 await p.evaluate(()=>document.querySelector('[data-page=manger]').click());t('formulaire intact',await p.inputValue('#repas-texte')==='note inventée'&&await p.locator('#manger-formulaire').isVisible());
 await p.evaluate(()=>{document.querySelector('#bouton-reglages').click();document.getElementById('assistant-arreter').click();document.querySelector('[data-page=aujourdhui]').click()});
 t('arrêt',await p.locator(carte).count()===0&&!await p.locator('#page-aujourdhui .boite-recherche').isVisible());
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===8){ // ½
 const {p}=await ouvrir({props:F([])});await p.click('[data-page=manger]');
 const mand=async()=>{await p.locator('#jour-parties').getByRole('button',{name:'Ajouter un aliment'}).first().click();await p.fill('#recherche','mandarine');await p.locator('#resultats button').first().click()};
 await mand();const v=()=>p.inputValue('#poids-nombre');
 t('1 affiché',await v()==='1');await p.click('#poids-demi');t('½',await v()==='0,5'&&(await p.innerText('#poids-egal')).startsWith('½'),await v());
 await p.click('#poids-demi');await p.click('#poids-demi');t('puis 1½',await v()==='1,5',await v());
 await p.click('#poids-annuler');await p.fill('#recherche','mandarine');await p.locator('#resultats button').first().click();
 await p.click('#poids-plus');await p.click('#poids-demi');t('2½',await v()==='2,5');
 await p.click('#poids-moins');await p.click('#poids-moins');await p.click('#poids-annuler');
 await p.fill('#recherche','mandarine');await p.locator('#resultats button').first().click();await p.click('#poids-plus');await p.click('#poids-moins');await p.click('#poids-demi');t('1 touché → 1½',await v()==='1,5');
}
if(G===9){ // service worker, sans serveur
 const {p,c}=await ouvrir({props:F([]),sw:true});await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:15000}).catch(()=>{});
 const k=await p.evaluate(async()=>{const c=await caches.open('foulee-v13');return (await c.keys()).length});t('cache',k===42,k);
 await c.setOffline(true);await p.reload();t('hors connexion',await p.evaluate(()=>typeof RepasPropose==='object'));
}
});
