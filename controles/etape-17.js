// Étape 17 : le repère du jour et l'option « Léger déficit ». Données inventées.
const fs=require('fs'),D=require('./inventees.js');
require('./commun.js')(async({b,t,G,R,ouvrir,donnees,etat,lire,fermer,exemple})=>{
const {AUJ,avant,vide,complet,serie,sortie,activite}=D,dans=n=>avant(-n),DEM=dans(1);
const plat=s=>s.replace(/[\u00a0\u202f]/g,' '),texte=async(p,z)=>plat(await p.locator(z).innerText());
const seance=(id,genre,date=AUJ,x={})=>({id,date,genre,titre:'Séance '+genre,detail:'',dureeMin:40,distanceKm:null,fcMax:null,facultative:false,legere:'',...x});
const lundi=d=>avant((new Date(d+'T00:00:00Z').getUTCDay()+6)%7,d);
const unPlan=(...s)=>({...D.plan,course:null,semaines:[...new Set(s.map(x=>lundi(x.date)))].sort().map(debut=>({debut,phase:'Essai',allegee:false,seances:s.filter(x=>lundi(x.date)===debut)}))});
const depuis=(debut='2026-12-01')=>({periodes:[{debut}]});
const PROFIL={sexe:'homme',dateNaissance:'1990-06-15',tailleCm:178,activite:'assis'};
const base=(s,x={})=>({...vide,version:11,plan:s.length?unPlan(...s):null,profil:PROFIL,pesees:[{date:'2026-10-01',kg:70}],points:[{date:AUJ,ressenti:4,douleur:false}],deficit:depuis(),...x});
const du=(p,d,date=AUJ,auj=AUJ)=>p.evaluate(([d,date,auj])=>{const c=Besoin.preparer(d,auj),r=Repere.preparer(d,c,auj).du(date),b=c.jour(date).besoin;return r&&{...r,bas:b.bas,haut:b.haut}},[d,date,auj]);
const a50=v=>Math.round(v/50)*50,place=r=>[['bas',r.bas],['milieu',a50((r.bas+r.haut)/2)],['haut',a50(r.bas+(r.haut-r.bas)*.75)]].find(([,v])=>v===r.kcal)?.[0];
const repasDe=(date,kcal)=>['petit-dejeuner','dejeuner','diner'].map((moment,i)=>({id:date+moment,date,moment,heure:'12:00',texte:'',calories:Math.round(kcal/3)}));
const segment=async(p,d,x={})=>{const q=await ouvrir({donnees:d,...x});await q.p.click('[data-page=manger]');await q.p.locator('#jour-total').waitFor();return q};
if(G===1){ // le tableau
 const {p,s}=await ouvrir();const v=async(n,d,attendu,jour,date,auj)=>{const r=await du(p,d,date,auj);t(n,place(r)===attendu&&(!jour||r.jour===jour)&&r.kcal>=r.bas&&r.kcal<=r.haut&&r.kcal%50===0,r)};
 for(const [g,l,nom] of [['gainage','bas','gainage'],['renfo','bas','renforcement'],['velo','bas','vélo'],['footing','milieu','footing'],['longue','haut','sortie longue'],['qualite','haut','séance de qualité'],['test','haut','test'],['course','haut','course']]){
  await v(g+' prévu',base([seance('a',g)]),l,nom);await v(g+' fait',base([seance('a',g)],{changements:[{id:'a',etat:'faite'}]}),l,nom);await v(g+' sauté',base([seance('a',g)],{changements:[{id:'a',etat:'passee'}]}),'bas','jour de repos');
  await v(g+', sans option',base([seance('a',g)],{deficit:{periodes:[]}}),'milieu',nom);
  await v('veille de '+g,base([seance('a',g,DEM)]),['gainage','renfo','velo','footing'].includes(g)?'bas':'milieu');}
 await v('repos',base([]),'bas','jour de repos');await v('repos sans option',base([],{deficit:{periodes:[]}}),'milieu','jour de repos');
 await v('deux séances : la plus haute',base([seance('a','gainage'),seance('b','qualite')]),'haut','séance de qualité');await v('gainage et footing',base([seance('a','gainage'),seance('b','footing')]),'milieu','footing');
 await v('longue, veille de footing',base([seance('a','longue'),seance('b','footing',DEM)]),'haut');await v('gainage, veille de sortie longue',base([seance('a','gainage'),seance('b','longue',DEM)]),'milieu','veille de grosse séance');
 await v('veille d\'une course sautée',base([seance('b','qualite',DEM)],{changements:[{id:'b',etat:'passee'}]}),'bas');
 await v('déplacée à aujourd\'hui',base([seance('b','longue',dans(2))],{changements:[{id:'b',date:AUJ}]}),'haut');await v('déplacée plus loin',base([seance('b','longue')],{changements:[{id:'b',date:dans(3)}]}),'bas');await v('déplacée à demain',base([seance('b','longue')],{changements:[{id:'b',date:DEM}]}),'milieu','veille de grosse séance');
 await v('hors plan',base([],{sorties:[sortie(AUJ,6,40,{texte:''})]}),'milieu','course à pied');await v('hors plan, longue',base([],{sorties:[sortie(AUJ,15,95,{texte:''})]}),'haut');await v('marche',base([],{activites:[activite(AUJ,'walking',{distanceKm:4})]}),'bas','jour de repos');
 await v('changement d\'année, veille',base([seance('a','longue','2027-01-01')],{points:[]}),'milieu','veille de grosse séance','2026-12-31');await v('changement d\'année, jour',base([seance('a','longue','2027-01-01')],{points:[]}),'haut','sortie longue','2027-01-01','2027-01-01');
 // périodes : chaque jour garde sa règle
 const x=base([],{deficit:{periodes:[{debut:'2026-12-10',fin:'2026-12-12'},{debut:dans(5)}]}});for(const [d,l] of [['2026-12-09','milieu'],['2026-12-10','bas'],['2026-12-12','bas'],['2026-12-13','milieu'],[AUJ,'milieu'],[dans(4),'milieu'],[dans(5),'bas']])await v('période '+d,x,l,null,d);
 t('sans profil',await du(p,base([],{profil:null}))===null);await v('poids bas : pas de déficit',base([],{pesees:[{date:'2026-10-01',kg:63}]}),'milieu');
 t('besoin inchangé',await p.evaluate(([a,c])=>JSON.stringify(Besoin.preparer(a,'2026-12-22').jour('2026-12-22'))===JSON.stringify(Besoin.preparer(c,'2026-12-22').jour('2026-12-22')),[base([]),base([],{deficit:{periodes:[]}})]));
 t('sans erreur',!s.erreurs.length,s.erreurs);
}
if(G===2){ // les pauses
 const {p,s}=await ouvrir();const doul={endroit:'mollet',intensite:2,marche:false};
 const v=async(n,d,mot,date,auj)=>{const r=await du(p,d,date,auj);t(n,mot?r.pause&&r.pause.includes(mot)&&place(r)==='milieu':r.pause===null&&place(r)==='bas',r)};
 const matin=n=>base([],{points:[{date:avant(n),ressenti:4,douleur:doul}]}),recit=n=>base([],{sorties:[sortie(avant(n),6,40,{texte:'',douleur:{endroit:'genou',intensite:1}})]});
 for(const f of [matin,recit]){await v('douleur il y a 6 jours',f(6),'noté une douleur');await v('il y a 7 jours : levée',f(7),null);await v('avant la douleur : rien',f(3),null,avant(4));await v('dans 3 jours : encore',f(3),'douleur',dans(3));await v('dans 4 jours : levée',f(3),null,dans(4));}
 await v('douleur du jour',matin(0),'douleur');await v('alerte santé',base([],{points:[1,3,5].map(n=>({date:avant(n),douleur:doul}))}),'douleur');
 const rouge=base([seance('a','renfo')],{jours:serie({sommeilSec:18000,batterieReveil:20})});await v('carte rouge',rouge,'coach est au rouge');await v('rouge : demain non',rouge,null,DEM);await v('jaune : pas de pause',base([seance('a','renfo')],{jours:serie({sommeilSec:18000})}),null);
 const mange=(k,n,debut=1)=>base([],{repas:Array.from({length:n},(_,i)=>repasDe(avant(i+debut),k)).flat()});
 await v('3 jours sous la zone',mange(1500,3),'un peu peu');await v('2 jours : pas assez',mange(1500,2),null);await v('3 jours dans la zone',mange(2400,3),null);await v('3 jours, trop anciens',mange(1500,3,5),null);await v('se lève seule',mange(1500,3),null,dans(4));
 const inc=mange(1500,3);inc.repas=inc.repas.filter(r=>r.moment!=='diner'||r.date!==avant(1));await v('jour incomplet : ne compte pas',inc,null);
 const sans=matin(1);sans.deficit={periodes:[]};const r=await du(p,sans);t('sans option : pas de pause',r.pause===null&&place(r)==='milieu');
 const longue=base([seance('a','longue')],{points:[{date:avant(2),douleur:doul}]});t('sortie longue en pause : milieu',place(await du(p,longue))==='milieu');
 // à l'écran
 const q=await segment(p,matin(2));t('phrase à l\'écran',(await texte(q.p,'.pause-deficit'))==='Déficit en pause : tu as noté une douleur. Ton corps a besoin d\'énergie pour réparer.');await q.p.click('.jauge');t('et dans le panneau',(await texte(q.p,'#panneau')).includes('Déficit en pause'));
 const m=await segment(p,mange(1500,3));t('phrase repas',(await texte(m.p,'.pause-deficit')).endsWith('Tu manges un peu peu ces jours-ci. Vise le milieu.'));
 t('sans erreur',![s,q.s,m.s].some(x=>x.erreurs.length));
}
if(G===3){ // la jauge
 const s1=[seance('a','gainage',DEM),seance('b','qualite',dans(2)),seance('c','longue',dans(5))];
 const {p,s}=await segment(null,base(s1));const r=await du(p,await donnees(p));
 t('ligne',(await texte(p,'.jauge-besoin'))==='Repère : environ '+plat(r.kcal.toLocaleString('fr-FR'))+' · jour de repos',await texte(p,'.jauge-besoin'));
 await p.click('.jauge');let x=await texte(p,'#panneau');t('panneau',x.includes('Jour de repos : le bas de ta zone.')&&x.includes('Ta zone complète : ')&&x.includes('Les 7 prochains jours')&&x.indexOf('Repère')<x.indexOf('zone complète')&&x.indexOf('zone complète')<x.indexOf('prochains')&&x.indexOf('prochains')<x.indexOf('Le calcul'),x);
 const lignes=(await p.locator('.prochains-jours > div').allInnerTexts()).map(plat);t('7 lignes',lignes.length===7&&/Mer\. 23\s+Gainage, veille de séance longue ou dure/.test(lignes[0])&&/Séance de qualité/.test(lignes[1])&&/Repos/.test(lignes[2])&&/Sortie longue/.test(lignes[4]),lignes);
 for(let i=0;i<7;i++){const y=await du(p,await donnees(p),dans(i+1));t('repère J+'+(i+1),lignes[i].includes(plat(y.kcal.toLocaleString('fr-FR'))),[lignes[i],y])}
 await fermer(p);await p.click('#jour-precedent');await p.click('.jauge');t('un jour passé : pas de liste',await p.locator('.prochains-jours').count()===0);await fermer(p);await p.click('#jour-suivant');
 // le plan change, l'écran suit
 await p.evaluate(()=>{Stockage.adapterPlan({seanceId:'a',action:'deplacer',date:'2026-12-22'});document.dispatchEvent(new Event('foulee:plan'))});t('suit le plan',(await texte(p,'.jauge-besoin')).includes('gainage'));
 await p.evaluate(()=>{Stockage.adapterPlan({seanceId:'b',action:'deplacer',date:'2026-12-23'});document.dispatchEvent(new Event('foulee:plan'))});t('devient veille',(await texte(p,'.jauge-besoin')).includes('veille de grosse séance'));
 await p.clock.setFixedTime(new Date('2026-12-23T00:01:00+01:00'));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));t('minuit',(await texte(p,'.jauge-besoin')).includes('séance de qualité'),await texte(p,'.jauge-besoin'));
 // quantités
 await Promise.all([0,1500,r.kcal,r.haut+200,5000].map(async kcal=>{const q=await segment(null,base([],{repas:kcal?[{id:'r',date:AUJ,moment:'dejeuner',heure:'12:00',texte:'',calories:kcal}]:[]}));
  const g=await q.p.evaluate(()=>{const z=document.querySelector('.arc-zone'),c=document.querySelector('.arc-repere'),pl=document.querySelector('.arc-plein'),l=z.getTotalLength(),P=[cx=>c.getAttribute(cx)][0],x=+P('cx'),y=+P('cy');let d=1e9;for(let i=0;i<=100;i++){const o=z.getPointAtLength(l*i/100);d=Math.min(d,Math.hypot(o.x-x,o.y-y))}
   return {d,rond:getComputedStyle(c).fill,rayonZone:Math.hypot(z.getPointAtLength(0).x-165,z.getPointAtLength(0).y-150),rayon:pl?Math.hypot(pl.getPointAtLength(0).x-165,pl.getPointAtLength(0).y-150):128,orange:pl?getComputedStyle(pl).stroke:'rgb(232, 100, 27)',dernier:c===document.querySelector('.arc').querySelectorAll('path,circle')[c?[...document.querySelectorAll('.arc path,.arc circle')].indexOf(c):0]}});
  t('zone dehors et rond blanc, '+kcal,g.d<2&&g.rond==='rgb(255, 255, 255)'&&g.rayonZone-2.5>=g.rayon+10&&g.orange==='rgb(232, 100, 27)',g);
  const nom=plat(await q.p.getAttribute('.jauge','aria-label'));t('VoiceOver '+kcal,nom===(kcal?plat(kcal.toLocaleString('fr-FR'))+' kcal':'Rien de compté')+'. Repère : environ '+plat(r.kcal.toLocaleString('fr-FR'))+', jour de repos',nom);
  await q.p.click('.jauge');const z=await texte(q.p,'#page-manger')+await texte(q.p,'#panneau');t('aucun jugement '+kcal,!/restant|reste |dépass|trop|bravo|réussi|objectif|poids cible|IMC|indice|%.{0,3}atteint/i.test(z),z);t('sans erreur '+kcal,!q.s.erreurs.length);await q.c.close()}));
 const n=await segment(null,base([],{profil:null}));t('sans profil : le chiffre seul',await n.p.locator('.arc,.jauge').count()===0&&!(await texte(n.p,'#jour-total')).includes('Repère'));
 const b2=await segment(null,complet());t('barres : zone au-dessus',await b2.p.evaluate(()=>[...document.querySelectorAll('.barre-groupe')].every(g=>{const z=g.querySelector('.barre-zone'),m=g.querySelector('.barre-macro').getBoundingClientRect();return !z||z.getBoundingClientRect().bottom<=m.top}))&&await b2.p.locator('.barre-zone').count()===2);
 t('sans erreur',!s.erreurs.length,s.erreurs);
}
if(G===4){ // l'option dans les Réglages
 const regler=async d=>{const q=await ouvrir({donnees:d});await q.p.click('#bouton-reglages');return q};
 const arret=(x={})=>base([],{deficit:{periodes:[]},...x});
 const {p,s}=await regler(arret());t('désactivé par défaut',await texte(p,'#deficit-etat')==='Désactivé.'&&await p.inputValue('#deficit-debut')===AUJ&&await p.locator('.deficit-aide li').count()===3&&(await texte(p,'.deficit-aide')).includes("Demande l'avis d'un médecin ou d'un diététicien du sport, surtout en cas de blessure"));
 const active=()=>p.locator('#deficit-formulaire button').click();
 await p.fill('#deficit-debut',avant(1));await active();t('hier refusé',(await texte(p,'#deficit-message')).includes('à venir')&&(await donnees(p)).deficit.periodes.length===0);
 await p.fill('#deficit-debut',dans(4));await active();t('à venir',await texte(p,'#deficit-etat')==='Prévu à partir du 26 décembre.'&&place(await du(p,await donnees(p)))==='milieu'&&place(await du(p,await donnees(p),dans(4)))==='bas',await texte(p,'#deficit-etat'));
 await p.click('#deficit-arreter');t('annulé sans trace',(await donnees(p)).deficit.periodes.length===0&&await p.evaluate(()=>document.activeElement.id)==='deficit-debut');
 await p.fill('#deficit-debut',AUJ);await active();t('activé',await texte(p,'#deficit-etat')==='Activé depuis le 22 décembre.'&&place(await du(p,await donnees(p)))==='bas'&&await p.evaluate(()=>document.activeElement.id)==='deficit-arreter');
 await p.clock.setFixedTime(new Date('2026-12-25T10:00:00+01:00'));await p.click('#deficit-arreter');let d=await donnees(p);t('les jours passés gardent leur règle',JSON.stringify(d.deficit)==='{"periodes":[{"debut":"2026-12-22","fin":"2026-12-24"}]}'&&place(await du(p,d,'2026-12-23','2026-12-25'))==='bas'&&place(await du(p,d,'2026-12-25','2026-12-25'))==='milieu',d.deficit);
 await p.fill('#deficit-debut','2026-12-25');await active();t('réactivé',(await donnees(p)).deficit.periodes.length===2);
 // garde-fous. 178 cm : la limite est à 63,4 kg
 for(const [n,x] of Object.entries({'sans profil':{profil:null},'profil incomplet':{profil:{...PROFIL,activite:undefined}},'sans poids':{pesees:[]},'17 ans':{profil:{...PROFIL,dateNaissance:'2008-12-23'}},'poids bas':{pesees:[{date:AUJ,kg:63.3}]}})){const q=await regler(arret(x));await q.p.locator('#deficit-formulaire button').click();const m=await texte(q.p,'#deficit-message');
  t('refusé : '+n,m==='Cette option n\'est pas adaptée à ton profil. Parles-en à un médecin.'&&(await donnees(q.p)).deficit.periodes.length===0,m);t('jamais d\'indice affiché : '+n,!/IMC|indice|corpulence/i.test(await q.p.locator('body').innerText()));await q.c.close()}
 for(const [n,x] of Object.entries({'18 ans ce jour':{profil:{...PROFIL,dateNaissance:'2008-12-22'}},'juste au-dessus':{pesees:[{date:AUJ,kg:63.4}]}})){const q=await regler(arret(x));await q.p.locator('#deficit-formulaire button').click();t('accepté : '+n,(await donnees(q.p)).deficit.periodes.length===1);await q.c.close()}
 // une pesée passe sous la limite
 const q=await regler(base([],{pesees:[{date:avant(20),kg:64}]}));await q.p.locator('#profil-poids').getByRole('button',{name:'Noter mon poids'}).click();await q.p.fill('#profil-poids-text','63');await q.p.locator('#profil-poids').getByRole('button',{name:'Enregistrer'}).click();
 d=await donnees(q.p);t('arrêtée par la pesée',d.deficit.arreteLe===AUJ&&d.deficit.periodes[0].fin===avant(1)&&(await texte(q.p,'#deficit-etat')).startsWith('Arrêté le 22 décembre. Cette option'),d.deficit);
 await q.p.click('#bouton-retour');await q.p.click('[data-page=manger]');t('dit dans Manger',(await texte(q.p,'#jour-besoin')).includes('Léger déficit arrêté. Cette option n\'est pas adaptée'));
 const u=await ouvrir({donnees:base([])});await u.p.evaluate(()=>Stockage.changerProfil({pesees:l=>[...l,{date:'2026-09-01',kg:60}]}));t('une vieille pesée ne l\'arrête pas',!(await donnees(u.p)).deficit.arreteLe);
 t('sans erreur',![s,q.s,u.s].some(x=>x.erreurs.length));
}
if(G===5){ // carte de l'assistant, envoi, données
 const F=(...l)=>({application:'foulee-propositions',version:1,propositions:l.map((profil,i)=>({id:'p'+i,creeLe:'2026-12-22T20:00:00+01:00',titre:'Carte '+i,profil}))});
 const carte=async(d,...l)=>ouvrir({donnees:d,props:F(...l)}),arret=(x={})=>base([],{deficit:{periodes:[]},...x}),z='#panneau';
 const {p,s}=await carte(arret(),{deficit:{actif:true,debut:'2027-01-15'}});await lire(p);let x=await texte(p,z);t('carte claire',x.includes('Léger déficit les jours sans course : à partir du 15 janvier 2027 (remplace : désactivé)')&&x.includes('Demande l\'avis d\'un médecin'),x);t('rien avant accord',(await donnees(p)).deficit.periodes.length===0);
 await p.locator(z).getByRole('button',{name:'Accepter'}).click();t('acceptée',(await donnees(p)).deficit.periodes[0].debut==='2027-01-15'&&(await etat(p)).reponses[0].reponse==='acceptee');
 await p.clock.runFor(601000);await p.waitForTimeout(300);const r=s.envois.filter(e=>e[0]==='/boite/recent').pop()[1];t('recent.json',r.profil.deficit.actif===true&&r.profil.deficit.debut==='2027-01-15'&&r.besoins.length===90&&r.besoins.every(j=>j.repere>=j.bas&&j.repere<=j.haut&&j.raison),r.besoins[89]);
 const q=await carte(base([]),{deficit:{actif:false}});await lire(q.p);t('arrêt en clair',(await texte(q.p,z)).includes('désactivé (remplace : à partir du 1 décembre 2026)'),await texte(q.p,z));await q.p.locator(z).getByRole('button',{name:'Accepter'}).click();t('arrêté',(await donnees(q.p)).deficit.periodes[0].fin===avant(1));
 const u=await carte(arret({pesees:[{date:AUJ,kg:60}]}),{deficit:{actif:true,debut:DEM}});await lire(u.p);x=await texte(u.p,z);t('garde-fou par carte',x.includes('Cette option n\'est pas adaptée à ton profil. Parles-en à un médecin.')&&!x.includes('Accepter')&&!x.includes('Plus valable'),x);
 const w=await carte(arret(),{poids:{date:AUJ,kg:60},deficit:{actif:true,debut:DEM}});await lire(w.p);t('poids bas dans la même carte',!(await texte(w.p,z)).includes('Accepter'));
 const y=await carte(arret({profil:null,pesees:[]}),{...PROFIL,poids:{date:AUJ,kg:70},deficit:{actif:true,debut:AUJ}});await lire(y.p);await y.p.locator(z).getByRole('button',{name:'Accepter'}).click();t('profil et option ensemble',(await donnees(y.p)).deficit.periodes.length===1&&(await donnees(y.p)).profil.tailleCm===178);
 const k=await carte(arret(),{deficit:{actif:true,debut:avant(2)}});await lire(k.p);t('date passée',(await texte(k.p,z)).includes('Plus valable : la date de début du déficit est passée.'));
 const n=(pr)=>p.evaluate(f=>Boite.verifierPropositions(f).propositions.length,F(pr));for(const m of [{deficit:{}},{deficit:true},{deficit:{actif:'oui',debut:DEM}},{deficit:{actif:true}},{deficit:{actif:true,debut:'2027-02-30'}},{deficit:null},{deficit:{actif:false,debut:DEM}}])t('mal formée '+JSON.stringify(m),await n(m)===0);
 t('exemples',await p.evaluate(f=>{const r=Boite.verifierPropositions(f);return !r.avertissement&&r.propositions.some(x=>x.profil&&x.profil.deficit)},exemple));const e=JSON.parse(fs.readFileSync(R+'/exemples/recent-exemple.json'));t('exemple recent',e.profil.deficit.actif===false&&e.besoins.every(j=>j.repere>=j.bas&&j.raison));
 // données
 t('anciennes versions',await p.evaluate(v=>[v,{version:1,sorties:[]},{...v,version:10}].every(d=>{const r=Stockage.verifierDonnees(d);return r.version===11&&JSON.stringify(r.deficit)==='{"periodes":[]}'}),vide));
 t('abîmées refusées',await p.evaluate(v=>[{},{periodes:[{debut:'x'}]},{periodes:[{debut:'2026-12-01'},{debut:'2026-12-10'}]},{periodes:[{debut:'2026-12-05',fin:'2026-12-01'}]},null].every(deficit=>{try{Stockage.verifierDonnees({...v,version:11,deficit});return false}catch(e){return true}}),vide));
 t('sauvegarde relue',await p.evaluate(async()=>{const {fichier}=await Sauvegarde.creer();return JSON.stringify(Sauvegarde.verifier(await fichier.text()).donnees)===JSON.stringify(Stockage.lire())}));
 t('restaurée avec un poids bas : arrêtée',await p.evaluate(d=>{Stockage.remplacer(d);return Stockage.lire().deficit.arreteLe==='2026-12-22'},base([],{pesees:[{date:AUJ,kg:60}]})));
 t('sans erreur',![s,q.s,u.s,w.s,y.s,k.s].some(x=>x.erreurs.length));
}
if(G===6){ // tailles d'écran, vitesse
 const l=[seance('a','gainage'),seance('b','qualite',DEM,{titre:'Séance de qualité'}),seance('d','gainage',DEM),seance('c','longue',dans(5))];
 await Promise.all([[414,17],[375,17],[414,28],[375,28]].map(async([w,px])=>{const {p,s}=await segment(null,{...complet(),version:11,plan:unPlan(...l),deficit:depuis(),sorties:[]});await p.setViewportSize({width:w,height:w===414?896:667});if(px!==17)await p.addStyleTag({content:'html{font-size:'+px+'px!important}'});
  const large=()=>p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('#jour-total *,#panneau *,#deficit-formulaire *,#deficit-arreter')].filter(e=>e.checkVisibility()&&!e.closest('svg')&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className+e.scrollWidth+'/'+e.clientWidth)]);
  let r=await large();t('Manger '+w+' '+px,r[0]<=0&&r.length===1,r);await p.click('.jauge');r=await large();t('panneau '+w+' '+px,r[0]<=0&&r.length===1,r);await fermer(p);await p.click('#bouton-reglages');r=await large();t('Réglages '+w+' '+px,r[0]<=0&&r.length===1,r);
  t('44 px '+w+' '+px,await p.locator('#deficit-arreter').evaluate(e=>e.getBoundingClientRect().height>=44));t('sans erreur '+w+px,!s.erreurs.length,s.erreurs)}));
 const {p}=await ouvrir();const gros=base([],{repas:Array.from({length:730},(_,i)=>repasDe(avant(i),2000)).flat(),sorties:Array.from({length:700},(_,i)=>sortie(avant(i),6,40,{texte:''})),jours:Array.from({length:700},(_,i)=>D.jour(avant(i)))});
 const ms=await p.evaluate(d=>{const a=performance.now();Boite.preparerRecent(d,'2026-12-22',[],[]);return performance.now()-a},gros);t('deux ans de données : rapide',ms<1500,ms);
}
});
