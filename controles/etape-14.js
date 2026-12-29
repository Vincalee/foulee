// Étape 14 : besoin en calories, profil, pesées et tendances. Profil, repas et séances inventés.
const fs=require('fs');
require('./commun.js')(async({fermer,compter,lire,chercher,b,t,G,R,T,PORT,ouvrir,donnees,etat,exemple,plan})=>{
const AUJ='2026-12-22'; // un mardi : footing de 40 min dans le plan d'exemple
const PROFIL={sexe:'homme',dateNaissance:'1990-06-15',tailleCm:180,activite:'mixte'};
const vide={version:9,sorties:[],repas:[],favoris:[],garminIgnorees:[],activites:[],jours:[],plan:null,changements:[],points:[],objectifs:[],alimentsPerso:[],unitesPerso:[],profil:null,pesees:[],joursComplets:[]};
const D=x=>({...vide,...x});
const P=x=>D({profil:PROFIL,pesees:[{date:'2026-12-01',kg:72}],...x});
const avant=(n,d=AUJ)=>new Date(Date.parse(d+'T00:00:00Z')-n*864e5).toISOString().slice(0,10);
const repas=(date,moment,calories,i='')=>({id:date+moment+i,date,moment,heure:'12:00',texte:'Repas inventé',calories});
const journee=(date,kcal)=>[repas(date,'petit-dejeuner',Math.round(kcal*.25)),repas(date,'dejeuner',Math.round(kcal*.4)),repas(date,'diner',Math.round(kcal*.35))];
const sortie=(id,date,km,min,x={})=>({id,date,heure:'10:00',type:'route',texte:'',distanceKm:km,dureeSec:min*60,...x});
const act=(id,date,type,x)=>({id,type,date,heure:'17:00',distanceKm:null,dureeSec:null,fcMoyenne:null,calories:null,...x});
const seance=(id,date,genre,x={})=>({id,date,genre,titre:'Séance '+id,detail:'',dureeMin:null,distanceKm:null,fcMax:null,facultative:false,legere:'',...x});
// Un plan d'une ou deux semaines, avec les séances données.
const unPlan=(...s)=>({...plan,course:null,semaines:['2026-12-21','2026-12-28'].map((debut,i)=>({debut,phase:'Essai',allegee:false,seances:s.filter(x=>(x.date>='2026-12-28')===(i===1))}))});
const proche=(a,b,e=0.6)=>Math.abs(a-b)<=e;
const jour=(p,d,date=AUJ,auj=AUJ)=>p.evaluate(([d,date,auj])=>{const j=Besoin.preparer(d,auj).jour(date);return JSON.parse(JSON.stringify(j))},[d,date,auj]);
const sport=async(p,d,date,auj)=>{const j=await jour(p,d,date,auj);return j.besoin.total-j.besoin.base};
const texte=(p,z)=>p.locator(z).innerText();
const plat=s=>s.replace(/[\u00a0\u202f]/g,' ');
const tendances=async p=>{await p.click('[data-page=manger]');await p.locator('#manger-journee').waitFor();await p.locator('#page-manger .segments label',{hasText:'Mes tendances'}).click()};

if(G===1){ // calculs du besoin
 const {p,s}=await ouvrir();
 let j=await jour(p,P());
 t('repos',j.besoin.repos===1670&&proche(j.besoin.base,2588.5)&&j.besoin.bas===2350&&j.besoin.haut===2850,j.besoin);
 t('repères repos',j.glucides.bas===215&&j.glucides.haut===360&&j.proteines.bas===100&&j.proteines.haut===130,[j.glucides,j.proteines]);
 t('femme',(await jour(p,P({profil:{...PROFIL,sexe:'femme'}}))).besoin.repos===1504);
 for(const [a,m] of [['assis',1.4],['physique',1.7]])t('activité '+a,proche((await jour(p,P({profil:{...PROFIL,activite:a}}))).besoin.base,1670*m));
 // anniversaire
 for(const [d,age] of [['2026-06-14',35],['2026-06-15',36],['2026-06-16',36]])t('âge '+d,proche((await jour(p,P(),d)).besoin.repos,1850-5*age),d);
 t('né un 29 février',await p.evaluate(()=>[Besoin.calculerAge('1992-02-29','2026-02-28'),Besoin.calculerAge('1992-02-29','2026-03-01')].join())==='33,34');
 // pesées
 const pes=[{date:'2026-12-10',kg:70},{date:'2026-12-20',kg:74}];
 for(const [d,kg] of [['2026-12-01',70],['2026-12-10',70],['2026-12-19',70],['2026-12-20',74],[AUJ,74]])t('poids du '+d,(await jour(p,P({pesees:pes}),d)).kg===kg);
 t('ordre des pesées sans effet',(await jour(p,P({pesees:[...pes].reverse()}),'2026-12-15')).kg===70);
 t('ancienne pesée ajoutée',(await jour(p,P({pesees:[...pes,{date:'2026-12-05',kg:68}]}),'2026-12-01')).kg===68&&(await jour(p,P({pesees:[...pes,{date:'2026-12-05',kg:68}]}),'2026-12-12')).kg===70);
 // profil absent ou incomplet
 t('sans profil',(await jour(p,D({pesees:pes}))).besoin===null);
 t('sans poids',(await jour(p,D({profil:PROFIL}))).besoin===null);
 for(const n of Object.keys(PROFIL)){const x={...PROFIL};delete x[n];t('sans '+n,(await jour(p,P({profil:x}))).besoin===null)}
 // séances prévues
 const f=seance('f',AUJ,'footing',{dureeMin:40,legere:'25 min, avec de la marche si besoin.'});
 j=await jour(p,P({plan:unPlan(f)}));
 t('footing',proche(j.besoin.total,2588.5+0.9*72*40*60/390)&&j.besoin.bas===2700&&j.besoin.haut===3300,j.besoin);
 t('footing : repère bas',j.glucides.bas===215);t('jour de sport',j.jourDeSport&&!j.sport[0].faite&&j.sport[0].texte==='ton footing de 40 min',j.sport);
 t('allure récente',proche(await sport(p,P({plan:unPlan(f),sorties:[1,2,3].map(i=>sortie('o'+i,avant(i+1),10,50))})),0.9*72*8));
 t('deux courses ne suffisent pas',proche(await sport(p,P({plan:unPlan(f),sorties:[1,2].map(i=>sortie('o'+i,avant(i+1),10,50))})),398.8));
 const l=seance('l','2026-12-27','longue',{distanceKm:16,dureeMin:100});
 j=await jour(p,P({plan:unPlan(l)}),'2026-12-27');t('sortie longue',proche(j.besoin.total,2588.5+1036.8)&&j.besoin.bas===3250&&j.besoin.haut===4000&&j.glucides.bas===360&&j.glucides.haut===505,j);
 j=await jour(p,P({plan:unPlan(l)}),'2026-12-26');t('veille de longue',j.lendemain&&j.glucides.bas===360&&!j.jourDeSport&&j.besoin.bas===2350,j);
 j=await jour(p,P({plan:unPlan({...l,distanceKm:12})}),'2026-12-26');t('veille, 12 km pile',!j.lendemain&&j.glucides.bas===215);
 for(const g of ['test','course'])t('veille de '+g,(await jour(p,P({plan:unPlan(seance('x','2026-12-27',g,{distanceKm:5}))}),'2026-12-26')).lendemain!==null);
 j=await jour(p,P({plan:unPlan(seance('q','2026-12-24','qualite',{dureeMin:50}))}),'2026-12-24');t('qualité',j.glucides.bas===360);
 t('veille de qualité',!(await jour(p,P({plan:unPlan(seance('q','2026-12-24','qualite',{dureeMin:50}))}),'2026-12-23')).lendemain);
 t('renforcement 20 min',proche(await sport(p,P({plan:unPlan(seance('r',AUJ,'renfo',{dureeMin:20}))})),72));
 t('séance sans durée',await p.evaluate(d=>{const j=Besoin.preparer(d,'2026-12-22').jour('2026-12-22');return j.besoin.sport[0].kcal===null&&j.besoin.total===j.besoin.base},P({plan:unPlan(seance('r',AUJ,'renfo'))})));
 t('séance passée',await sport(p,P({plan:unPlan(f),changements:[{id:'f',etat:'passee'}]}))===0);
 t('jour passé, séance non faite',await sport(p,P({plan:unPlan({...f,date:'2026-12-21'})}),'2026-12-21')===0);
 t('déplacée',await sport(p,P({plan:unPlan(f),changements:[{id:'f',date:'2026-12-23'}]}))===0&&proche(await sport(p,P({plan:unPlan(f),changements:[{id:'f',date:'2026-12-23'}]}),'2026-12-23'),398.8));
 t('sans plan',(await jour(p,P(),'2026-12-25')).sport.length===0);
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===2){ // séances faites, Garmin, coach
 const {p,s}=await ouvrir();
 const f=seance('f',AUJ,'footing',{dureeMin:40,legere:'25 min, avec de la marche si besoin.'});
 const FO=x=>P({plan:unPlan(f),...x});
 let j=await jour(p,FO({sorties:[sortie('g',AUJ,7,42)]}));
 t('faite sans double',j.sport.length===1&&j.sport[0].faite&&proche(j.besoin.total-j.besoin.base,453.6)&&j.sport[0].texte==='ton footing de 7 km',j.sport);
 t('sortie reliée',(await jour(p,FO({sorties:[sortie('g',AUJ,7,42)],changements:[{id:'f',etat:'faite',sortieId:'g'}]}))).sport.length===1);
 j=await jour(p,FO({sorties:[sortie('g',AUJ,7,42)],changements:[{id:'f',refus:['g']}]}));t('« pas cette course »',j.sport.length===2,j.sport);
 t('faite sans donnée',proche(await sport(p,FO({changements:[{id:'f',etat:'faite'}]})),398.8));
 t('faite hier sans donnée',proche(await sport(p,P({plan:unPlan({...f,date:'2026-12-21'}),changements:[{id:'f',etat:'faite'}]}),'2026-12-21'),398.8));
 j=await jour(p,FO({sorties:[sortie('g',AUJ,7,42),sortie('h',AUJ,3,20)]}));t('deux courses',j.sport.length===2&&proche(j.besoin.total-j.besoin.base,648),j.sport);
 // séance de demain faite aujourd'hui
 const av=P({plan:unPlan({...f,date:'2026-12-23'}),sorties:[sortie('g',AUJ,7,42)],changements:[{id:'f',etat:'faite',sortieId:'g'}]});
 t('faite en avance',proche(await sport(p,av),453.6)&&await sport(p,av,'2026-12-23')===0);
 // autres activités
 t('marche',proche(await sport(p,P({activites:[act('m',AUJ,'walking',{distanceKm:4,dureeSec:2880,calories:999})]})),144));
 t('marche : pas un jour de sport',!(await jour(p,P({activites:[act('m',AUJ,'walking',{distanceKm:4,dureeSec:2880})]}))).jourDeSport);
 t('randonnée',proche(await sport(p,P({activites:[act('m',AUJ,'hiking',{distanceKm:10,dureeSec:9000})]})),360));
 t('vélo : repos retiré',proche(await sport(p,P({activites:[act('v',AUJ,'cycling',{distanceKm:20,dureeSec:3600,calories:500})]})),500-1670/24));
 t('vélo sans calories',await p.evaluate(d=>Besoin.preparer(d,'2026-12-22').jour('2026-12-22').besoin.sport[0].kcal===null,P({activites:[act('v',AUJ,'cycling',{dureeSec:3600})]})));
 t('jamais négatif',await sport(p,P({activites:[act('v',AUJ,'yoga',{dureeSec:36000,calories:10})]}))===0);
 const re=seance('r',AUJ,'renfo',{dureeMin:20});
 j=await jour(p,P({plan:unPlan(re),activites:[act('x',AUJ,'strength_training',{dureeSec:1800,calories:150})]}));
 t('renfo sans double',j.sport.length===1&&proche(j.besoin.total-j.besoin.base,150-1670/48),j.sport);
 t('renfo Garmin sans calories',proche(await sport(p,P({activites:[act('x',AUJ,'strength_training',{dureeSec:1800})]})),108));
 t('course et vélo',(await jour(p,FO({sorties:[sortie('g',AUJ,7,42)],activites:[act('v',AUJ,'cycling',{dureeSec:3600,calories:500})]}))).sport.length===2);
 // le coach
 const matin=(x)=>[{date:AUJ,...x}];
 const grave={endroit:'mollet',intensite:8,marche:true};
 t('coach rouge : non comptée',await sport(p,FO({points:matin({douleur:grave})}))===0);
 j=await jour(p,FO({points:matin({douleur:{endroit:'mollet',intensite:2,marche:false}})}));
 t('coach orange : version légère',proche(j.besoin.total-j.besoin.base,0.9*72*25*60/390)&&j.sport[0].legere&&/25 min, en version légère/.test(j.sport[0].texte),j.sport);
 const choix=(quoi)=>p.evaluate(([d,quoi,AUJ])=>{const se=Plan.listerSeances(d.plan,[]).filter(s=>s.date===AUJ);const cle=Coach.ecrireCle(Coach.decider({...d,date:AUJ,seances:se}));d.points=[{...(d.points[0]||{date:AUJ}),choix:{quoi,cle}}];const j=Besoin.preparer(d,AUJ).jour(AUJ);return j.besoin.total-j.besoin.base},[FO({points:quoi==='prevue'?matin({douleur:grave}):[]}),quoi,AUJ]);
 t('choix repos',await choix('repos')===0);t('choix léger',proche(await choix('legere'),249.2));t('choix prévue malgré le rouge',proche(await choix('prevue'),398.8));
 t('faite malgré le rouge',proche(await sport(p,FO({points:matin({douleur:grave}),sorties:[sortie('g',AUJ,7,42)]})),453.6));
 t('le coach ne touche pas demain',proche(await sport(p,P({plan:unPlan({...f,date:'2026-12-23'}),points:matin({douleur:grave})}),'2026-12-23'),398.8));
 const lu=await p.evaluate(()=>['25 min, avec de la marche si besoin.','45 min.','4 x 2 min.','1 h 10 tranquille','1 h','5 km','10 min puis 5 min','2 tours.','','30 minutes','6,5 km facile'].map(x=>{const l=Besoin.lireLegere(x);return l?(l.min||l.km+'km'):'-'}).join());
 t('texte des versions légères',lu==='25,45,-,70,60,5km,-,-,-,30,6.5km',lu);
 // minuit et changement d'heure
 t('changement d\'heure',(await p.evaluate(d=>{const c=Besoin.preparer(d,'2026-12-22');return Tendances.listerJours(d,c,'2026-10-27',5).map(j=>j.date).join()},P()))==='2026-10-23,2026-10-24,2026-10-25,2026-10-26,2026-10-27');
 t('printemps',(await p.evaluate(d=>{const c=Besoin.preparer(d,'2026-12-22');return Tendances.listerJours(d,c,'2026-03-30',3).map(j=>j.date).join()},P()))==='2026-03-28,2026-03-29,2026-03-30');
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===3){ // tendances : calculs
 const {p,s}=await ouvrir();
 const calc=(d,n,f)=>p.evaluate(([d,n,f])=>{const c=Besoin.preparer(d,'2026-12-22');const j=Tendances.listerJours(d,c,'2026-12-22',n);return f==='m'?Tendances.calculerMoyennes(j):f==='p'?Tendances.mangePeu(j):j.map(x=>x.complet)},[d,n,f]);
 const pleins=(n,kcal,debut=1)=>Array.from({length:n},(_,i)=>journee(avant(i+debut),kcal)).flat();
 for(const [n,ok] of [[0,false],[2,false],[3,true],[7,true]])t(n+' jours complets',Boolean(await calc(P({repas:pleins(n,2400,0)}),7,'m'))===ok);
 t('30 jours',(await calc(P({repas:pleins(30,2400,0)}),30,'m')).nombre===30);
 let m=await calc(P({repas:[...pleins(4,2400),repas(AUJ,'dejeuner',9000)]}),7,'m');t('aujourd\'hui incomplet hors moyenne',m.nombre===4&&proche(m.kcal,2400,2),m);
 m=await calc(P({repas:[...pleins(4,2400),repas(AUJ,'dejeuner',900)],joursComplets:[AUJ]}),7,'m');t('marqué complet : compté',m.nombre===5&&proche(m.kcal,2100,2),m);
 t('marqué mais vide',(await calc(P({joursComplets:[AUJ]}),1)).join()==='false');
 t('collation seule',(await calc(P({repas:[repas(AUJ,'collation',500)]}),1)).join()==='false');
 m=await calc(P({repas:pleins(4,2400),sorties:[sortie('a',avant(1),8,48)]}),7,'m');t('sport et repos',m.sport.nombre===1&&m.repos.nombre===3,m);
 const al=(date,pr)=>({id:'a'+date,date,moment:'collation',heure:'16:00',texte:'',aliments:[{id:'l',source:'perso',ref:'p',nom:'Barre inventée',grammes:100,pour100:[400,pr,50,10,null]}]});
 m=await calc(P({repas:[...pleins(5,2400),al(avant(1),20),al(avant(2),40)]}),7,'m');t('protéines : 2 jours connus ne suffisent pas',m.nutriments.proteines===null,m.nutriments);
 m=await calc(P({repas:[...pleins(5,2400),al(avant(1),20),al(avant(2),40),al(avant(3),30)]}),7,'m');t('protéines : jours connus seulement',m.nutriments.proteines.nombre===3&&m.nutriments.proteines.valeur===30&&m.nutriments.proteines.auMoins,m.nutriments);
 // la phrase
 t('phrase : 5 jours bas',await calc(P({repas:pleins(5,1900)}),7,'p')===true);
 t('phrase : 4 jours bas',await calc(P({repas:pleins(4,1900)}),7,'p')===false);
 t('phrase : dans le besoin',await calc(P({repas:pleins(6,2400)}),7,'p')===false);
 t('phrase : au-dessus',await calc(P({repas:pleins(6,4000)}),7,'p')===false);
 t('phrase : sans profil',await calc(D({repas:pleins(6,1500)}),7,'p')===false);
 // poids
 const sp=x=>p.evaluate(x=>Tendances.suivrePoids(x).map(p=>p.tendance===null?null:Math.round(p.tendance*100)/100).join(),x);
 t('tendance dès 3 pesées',await sp([{date:'2026-12-01',kg:70},{date:'2026-12-03',kg:71}])===','&&await sp([{date:'2026-12-01',kg:70},{date:'2026-12-03',kg:71},{date:'2026-12-05',kg:72}])===',,71');
 t('7 jours exactement',await sp([{date:'2026-12-01',kg:70},{date:'2026-12-02',kg:71},{date:'2026-12-08',kg:73}])===',,72');
 const ec=(x,y)=>p.evaluate(([x,y])=>{const e=Tendances.trouverEcart(x,y);return e&&e.kg},[x,y]);
 t('écart 5 kg pile',await ec([{date:'2026-12-01',kg:70}],{date:AUJ,kg:75})===null);t('écart 5,1',await ec([{date:'2026-12-01',kg:70}],{date:AUJ,kg:75.1})===70);
 t('plus de 30 jours',await ec([{date:'2026-11-01',kg:70}],{date:AUJ,kg:90})===null);
 // données
 const v=x=>p.evaluate(x=>{try{localStorage.setItem('foulee-donnees',JSON.stringify(x));const d=Stockage.lire();return d.version}catch(e){return 'refus'}},x);
 for(const [n,x] of Object.entries({'poids 29,9':{pesees:[{date:AUJ,kg:29.9}]},'poids 301':{pesees:[{date:AUJ,kg:301}]},'poids texte':{pesees:[{date:AUJ,kg:'70'}]},'date fausse':{pesees:[{date:'2026-02-30',kg:70}]},'même jour deux fois':{pesees:[{date:AUJ,kg:70},{date:AUJ,kg:71}]},'taille 99':{profil:{tailleCm:99}},'sexe inconnu':{profil:{sexe:'constructor'}},'profil tableau':{profil:[]},'jour double':{joursComplets:[AUJ,AUJ]}}))t('refusé : '+n,await v(D(x))==='refus');
 const v8={...vide,version:8};delete v8.profil;delete v8.pesees;delete v8.joursComplets;t('version 8 reprise',await v(v8)===11);
 t('version 1 reprise',await v({version:1,sorties:[]})===11);
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===4){ // Réglages : profil et pesées
 const {p,s}=await ouvrir({donnees:D({}) });
 await p.click('[data-page=manger]');t('invitation',(await texte(p,'#jour-besoin')).includes('remplis ton profil'));
 await p.locator('#jour-besoin button').click();t('réglages ouverts',await p.locator('#profil-formulaire').isVisible());
 await p.fill('#profil-taille','90');await p.getByRole('button',{name:'Enregistrer mon profil'}).click();t('taille absurde',(await texte(p,'#profil-message')).includes('100 à 250'));
 await p.fill('#profil-taille','180');await p.fill('#profil-naissance','2030-01-01');await p.getByRole('button',{name:'Enregistrer mon profil'}).click();t('naissance future',(await texte(p,'#profil-message')).includes('naissance'));
 t('rien enregistré',(await donnees(p)).profil===null);
 await p.fill('#profil-naissance','1990-06-15');t('âge affiché',(await texte(p,'#profil-age'))==='36 ans');
 await p.selectOption('#profil-sexe','homme');await p.selectOption('#profil-activite','mixte');await p.getByRole('button',{name:'Enregistrer mon profil'}).click();
 t('profil enregistré',JSON.stringify(Object.entries((await donnees(p)).profil).sort())===JSON.stringify(Object.entries(PROFIL).sort()),(await donnees(p)).profil);
 const z='#profil-poids',noter=async(kg,date)=>{await p.locator(z).getByRole('button',{name:'Noter mon poids'}).click();await p.fill(z+'-text',kg);if(date)await p.fill(z+'-date',date);await p.locator(z).getByRole('button',{name:'Enregistrer'}).click()};
 await p.locator(z).getByRole('button',{name:'Noter mon poids'}).click();t('date du jour',await p.inputValue(z+'-date')===AUJ);
 for(const x of ['','abc','29','301','70,55','-70','7e1']){await p.fill(z+'-text',x);await p.locator(z).getByRole('button',{name:'Enregistrer'}).click();t('poids refusé '+x,(await donnees(p)).pesees.length===0)}
 await p.fill(z+'-text','70');await p.fill(z+'-date','2026-12-23');await p.locator(z).getByRole('button',{name:'Enregistrer'}).click();t('futur refusé',(await texte(p,z)).includes('futur'));
 await p.locator(z).getByRole('button',{name:'Annuler'}).click();
 await noter('72,5');t('virgule',(await donnees(p)).pesees[0].kg===72.5);t('dernière pesée',(await texte(p,'#profil-dernier-poids')).includes('72,5 kg'));
 s.refuser=true;await noter('73.1');t('même jour : question',s.questions.length===1&&/Remplacer/.test(s.questions[0]),s.questions);t('refus : inchangé',(await donnees(p)).pesees[0].kg===72.5);
 s.refuser=false;await p.locator(z).getByRole('button',{name:'Enregistrer'}).click();t('point, remplacée',(await donnees(p)).pesees.length===1&&(await donnees(p)).pesees[0].kg===73.1);
 s.questions.length=0;await noter('60','2026-12-10');t('écart : question',s.questions.length===1&&/quand même/.test(s.questions[0]),s.questions);
 t('ancienne, triée',(await donnees(p)).pesees.map(x=>x.date).join()==='2026-12-10,2026-12-22');
 await p.locator(z+' summary').click();await p.locator(z+' .lignes button').nth(1).click();t('modifier',await p.inputValue(z+'-text')==='60');
 await p.fill(z+'-text','72');await p.fill(z+'-date','2026-12-11');await p.locator(z).getByRole('button',{name:'Enregistrer'}).click();t('modifiée et déplacée',JSON.stringify((await donnees(p)).pesees[0])==='{"date":"2026-12-11","kg":72}',(await donnees(p)).pesees);
 await p.locator(z+' summary').click();await p.locator(z+' .lignes button').nth(1).click();await p.getByRole('button',{name:'Supprimer cette pesée'}).click();t('supprimée',(await donnees(p)).pesees.length===1);
 await p.screenshot({path:T+'/profil.png',fullPage:true});
 t('largeur',await p.evaluate(()=>document.documentElement.scrollWidth)===414);
 t('sauvegarde',await p.evaluate(async()=>{const {fichier}=await Sauvegarde.creer();const d=Sauvegarde.verifier(await fichier.text()).donnees;return d.profil.tailleCm===180&&d.pesees.length===1}));
 t('erreurs',!s.erreurs.length,s.erreurs);
}
const longues={...plan,semaines:plan.semaines.map((w,i)=>i?w:{...w,seances:w.seances.map(x=>x.genre==='longue'?{...x,date:'2026-12-23',distanceKm:16,dureeMin:100}:x).filter(x=>x.genre!=='gainage')})};
const riche=()=>P({plan:longues,pesees:[[80,73.4],[60,72.8],[41,73.1],[30,72.2],[20,72.6],[13,72],[6,72.4],[3,71.8],[1,72.1]].map(([n,kg])=>({date:avant(n),kg})),
 repas:[...Array.from({length:29},(_,i)=>i%6===4?[repas(avant(i+1),'dejeuner',800)]:journee(avant(i+1),2350+((i*137)%700))).flat(),{id:'al',date:avant(1),moment:'collation',heure:'16:00',texte:'',aliments:[{id:'li',source:'perso',ref:'pe',nom:'Barre inventée',grammes:40,pour100:[400,10,60,12,null]}]},repas(AUJ,'petit-dejeuner',500)],
 sorties:[2,4,7,10,12,15,18,21,25].map(n=>sortie('c'+n,avant(n),8,50))});
if(G===5){ // Ma journée
 const d=riche();d.pesees=[{date:'2026-12-01',kg:72}];d.sorties=[];const {p,s}=await ouvrir({donnees:d});
 await p.click('[data-page=manger]');let x=plat(await texte(p,'#page-manger'));
 t('ligne',x.includes('Repère : environ 3 000 · footing'),x);
 t('demain',x.includes('Demain, sortie longue : pense aux glucides.'),x);
 await p.click('.jauge');x=plat(await texte(p,'#panneau'));t('avec quel sport',x.includes("Aujourd'hui, avec ton footing de 40 min.")&&x.includes('2 700 à 3 300 kcal'),x);t('calcul',/1 670 kcal, × 1,55/.test(x)&&x.includes('Estimation')&&x.includes('360 à 505 g')&&x.includes('100 à 130 g'),x);
 await p.screenshot({path:T+'/journee.png',fullPage:true});
 await fermer(p);t('bouton complet',await p.locator('#jour-complet').getByRole('button',{name:'Journée complète'}).isVisible());
 await p.locator('#jour-complet button').click();t('marquée',(await donnees(p)).joursComplets.join()===AUJ);
 t('dite marquée',await p.locator('#jour-complet button').getAttribute('aria-pressed')==='true'&&(await texte(p,'#manger-message')).includes('compte dans tes moyennes'));
 await p.click('.jauge');await p.evaluate(()=>document.dispatchEvent(new Event('foulee:garmin')));t('détail resté ouvert',await p.locator('#panneau').isVisible()&&(await texte(p,'#panneau')).includes('Estimation'));await fermer(p);
 await p.locator('#jour-complet button').click();t('démarquée',(await donnees(p)).joursComplets.length===0);
 await p.click('#jour-precedent');await p.click('.jauge');t('hier',(await texte(p,'#panneau')).includes('Lundi 21')&&!(await texte(p,'#jour-besoin')).includes('Demain'));
 await fermer(p);await p.locator('#jour-complet button').click();t('trois repas',(await texte(p,'#panneau')).includes('sont notés'));await fermer(p);
 // minuit
 await p.click('#jour-suivant');await p.clock.setFixedTime(new Date('2026-12-23T00:01:00+01:00'));await p.click('[data-page=aujourdhui]');await p.click('[data-page=manger]');await p.click('.jauge');x=plat(await texte(p,'#panneau'));t('après minuit',x.includes('ta sortie longue de 100 min')||x.includes('sortie longue de'),x);
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===6){ // Mes tendances
 const {p,s}=await ouvrir({donnees:riche()});await tendances(p);
 let x=plat(await texte(p,'#manger-tendances'));t('moyenne',/kcal par jour/.test(x)&&x.includes('Jours de sport')&&x.includes('Jours de repos'),x.slice(0,300));
 t('7 barres',await p.locator('#tendances-calories path').count()===7);t('7 bandes',await p.locator('#tendances-calories .bande-besoin').count()===7);
 t('7 prochains jours : dans la jauge',await p.locator('#tendances-prevu').count()===0&&!x.includes('prochains jours'));
 t('aucun mot interdit',!/restant|dépass|score|bravo|objectif/i.test(x));
 t('VoiceOver',await p.locator('#manger-tendances svg[role=img][aria-label]').count()===5);
 await p.screenshot({path:T+'/tend7.png',fullPage:true});
 const b1=await p.locator('#tendances-calories svg').boundingBox();await p.mouse.move(0,0);
 await p.locator('#tendances-calories svg').click({position:{x:b1.width-70,y:100}});x=plat(await texte(p,'#tendances-calories'));t('détail du jour',x.includes('Déjeuner :')&&x.includes('Besoin estimé :'),x);
 await p.screenshot({path:T+'/detail.png',fullPage:true});
 await p.getByRole('button',{name:'Voir cette journée'}).click();t('va au jour',await p.locator('#manger-journee').isVisible()&&!(await texte(p,'#jour-titre')).includes('Aujourd'));
 await p.locator('#page-manger .segments label',{hasText:'Mes tendances'}).click();await p.locator('#page-manger label',{hasText:'30 jours'}).click();
 t('30 barres',await p.locator('#tendances-calories path').count()===30);
 await p.locator('#tendances-calories summary').click();await p.locator('#tendances-calories table').waitFor();t('tableau',await p.locator('#tendances-calories tr').count()===31);await p.locator('#tendances-calories summary').click();
 for(const n of ['1 an','Tout','3 mois']){await p.locator('#tendances-periode-poids label',{hasText:n}).click();t('poids '+n,await p.locator('#tendances-poids .point-course').count()===9)}
 t('phrase eau',(await texte(p,'#tendances-poids')).includes("viennent surtout de l'eau"));
 const g=await p.evaluate(()=>[...document.querySelectorAll('#tendances-poids .graduation')].map(e=>Number(e.textContent)).filter(Boolean));t('échelle 6 kg',Math.max(...g)-Math.min(...g)>=4,g);
 await p.screenshot({path:T+'/tend30.png',fullPage:true});
 t('largeur',await p.evaluate(()=>document.documentElement.scrollWidth)===414);
 await p.locator('#tendances-saisie').getByRole('button',{name:'Noter mon poids'}).click();await p.fill('#tendances-saisie-text','72');await p.evaluate(()=>document.dispatchEvent(new Event('foulee:garmin')));t('saisie gardée',await p.inputValue('#tendances-saisie-text')==='72');
 await p.locator('#tendances-saisie').getByRole('button',{name:'Enregistrer'}).click();t('point ajouté',await p.locator('#tendances-poids .point-course').count()===10);
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===7){ // tendances sans rien, et proposition de profil
 let {p,s}=await ouvrir({donnees:D({repas:[...journee(avant(1),2000),...journee(avant(2),2000)]})});await tendances(p);
 let x=await texte(p,'#manger-tendances');t('2 jours : pas de moyenne',x.includes('2 jours complets')&&x.includes('au moins 3')&&!x.includes('par jour\n'),x);t('sans profil',x.includes('Aucune pesée')&&await p.locator('.bande-besoin').count()===0);await p.locator('#page-manger .segments label',{hasText:'Ma journée'}).click();t('invite à remplir le profil',(await texte(p,'#jour-besoin')).includes('remplis ton profil'));
 await p.screenshot({path:T+'/vide.png',fullPage:true});t('erreurs',!s.erreurs.length,s.erreurs);
 const F=props=>({application:'foulee-propositions',version:1,propositions:props}),pp=(profil,x={})=>({id:'p1',creeLe:'2026-12-22T20:00:00+01:00',titre:'Ton profil',profil,...x});
 ({p,s}=await ouvrir({donnees:P({pesees:[{date:AUJ,kg:72}]}),props:F([pp({tailleCm:181,sexe:'homme',activite:'physique',dateNaissance:'1991-06-15',poids:{date:AUJ,kg:71.5}})])}));
 const z='#panneau';await lire(p,'Ton profil');x=plat(await texte(p,z));t('valeurs et remplacements',x.includes('Taille : 181 cm (remplace : 180 cm)')&&x.includes('homme (inchangé)')&&x.includes('15 juin 1991')&&x.includes('71,5 kg (remplace : 72 kg)'),x);
 t('rien avant accord',(await donnees(p)).profil.tailleCm===180);await p.screenshot({path:T+'/carte.png'});
 await p.locator(z).getByRole('button',{name:'Accepter'}).click();let d=await donnees(p);t('acceptée',d.profil.tailleCm===181&&d.profil.activite==='physique'&&d.pesees.length===1&&d.pesees[0].kg===71.5,d.profil);t('réponse',(await etat(p)).reponses[0].reponse==='acceptee');
 await p.clock.runFor(601000);await p.waitForTimeout(300);const r=s.envois.filter(e=>e[0]==='/boite/recent').pop();
 t('recent.json',r&&r[1].profil.tailleCm===181&&r[1].pesees[0].kg===71.5&&Array.isArray(r[1].joursComplets)&&r[1].besoins.length===90&&r[1].besoins[89].bas>2000&&r[1].besoins[89].seance===null,r&&Object.keys(r[1]));
 ({p,s}=await ouvrir({donnees:P(),props:F([pp({tailleCm:190})])}));await lire(p,'Ton profil');await p.locator(z).getByRole('button',{name:'Refuser'}).click();t('refusée',(await donnees(p)).profil.tailleCm===180&&(await etat(p)).reponses[0].reponse==='refusee');
 const valides=props=>p.evaluate(f=>Boite.verifierPropositions(f).propositions.length,F([pp({tailleCm:180},{id:'bon'}),...props]));
 for(const [n,m] of Object.entries({vide:pp({}),'taille 99':pp({tailleCm:99}),'taille texte':pp({tailleCm:'180'}),'poids 20':pp({poids:{date:AUJ,kg:20}}),'poids sans date':pp({poids:{kg:70}}),'poids null':pp({poids:null}),'clé inconnue':pp({tailleCm:180,imc:20}),'sexe':pp({sexe:'x'}),'__proto__':pp({activite:'toString'}),'date':pp({dateNaissance:'1990-02-30'}),'tableau':pp([]),'avec changements':pp({tailleCm:180},{changements:[{seanceId:'a',action:'passer'}]})}))t('ignorée : '+n,await valides([m])===1);
 t('synonymes',await p.evaluate(f=>JSON.stringify(Boite.verifierPropositions(f).propositions[0].profil),F([pp({sexe:'H',activite:'Debout ou mixte'})]))==='{"sexe":"homme","activite":"mixte"}');
 t('pesée future',await p.evaluate(()=>Boite.essayer({changements:[],profil:{poids:{date:'2026-12-23',kg:70}}},Stockage.lire(),'2026-12-22').raison!==''));
 t('erreurs',!s.erreurs.length,s.erreurs);
}
if(G===8){ // la phrase à l'écran, les exemples, sans connexion
 let {p,s}=await ouvrir({donnees:P({repas:[1,2,3,4,5].map(n=>journee(avant(n),1900)).flat()})});await tendances(p);
 t('phrase neutre',(await texte(p,'#tendances-calories')).includes('Tu manges peut-être un peu moins que ton besoin. Ça compte pour récupérer.'));
 t('exemple de proposition',await p.evaluate(f=>{const r=Boite.verifierPropositions(f);return !r.avertissement&&r.propositions.some(x=>x.profil)},exemple));
 const e=JSON.parse(fs.readFileSync(R+'/exemples/recent-exemple.json'));t('exemple recent',e.profil&&e.pesees&&e.joursComplets&&e.besoins&&e.besoins[0].bas<e.besoins[0].haut);
 t('erreurs',!s.erreurs.length,s.erreurs);
 ({p,s}=await ouvrir({donnees:P(),sw:true}));await p.evaluate(()=>navigator.serviceWorker.ready);
 const manque=await p.evaluate(async()=>{const c=await caches.open('foulee-v16');const n=[...document.querySelectorAll('script[src]')].map(x=>x.src);const r=[];for(const u of n)if(!await c.match(u))r.push(u);return r});t('tous les scripts en copie',manque.length===0,manque);
}
});
