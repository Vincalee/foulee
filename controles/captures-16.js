// Refait les captures de l'étape 16 dans maquettes/etape-16/. Toutes les données sont inventées.
process.argv[2]='11';const path=require('path'),fs=require('fs'),D=require('./inventees.js');
const DOSSIER=path.join(__dirname,'../maquettes/etape-16');fs.mkdirSync(DOSSIER,{recursive:true});
require('./commun.js')(async({ouvrir,fermer,exemple,t})=>{
const {AUJ,avant,complet,serie,repas,jour}=D;
const faire=async(nom,o,gestes,x={})=>{const {p,s,c}=await ouvrir({heure:'2026-12-22T14:05:00+01:00',...o});await p.setViewportSize({width:x.w||414,height:x.h||896});
 if(x.px)await p.addStyleTag({content:'html{font-size:'+x.px+'px!important}'});
 await gestes(p,s);await p.waitForTimeout(700);await p.screenshot({path:path.join(DOSSIER,nom+'.png'),fullPage:!x.ecran,scale:'css'});t(nom,!s.erreurs.length,s.erreurs);await c.close()};
const {activite}=D,plan=(...s)=>({...D.plan,semaines:D.plan.semaines.map((w,i)=>i?w:{...w,seances:[...s,...w.seances.filter(x=>x.date>AUJ)]})});
const s=(id,genre,titre,dureeMin,x={})=>({id,date:AUJ,genre,titre,detail:'Séance inventée.',dureeMin,distanceKm:null,fcMax:null,facultative:false,legere:'',...x});
const g=s('g','gainage','Gainage',15),v=s('v','velo','Vélo tranquille',40,{fcMax:130}),f=s('f','footing','Footing tranquille',40,{fcMax:145,legere:'25 min, avec de la marche si besoin.'});
const J=(l,x={})=>({donnees:complet({plan:plan(...l),activites:[],sorties:[],...x})}),rien=async()=>{},fait=id=>p=>p.click('#seance-fait-'+id);
const home={id:'i',type:'indoor_cycling',date:AUJ,heure:'12:00',dureeSec:2460,calories:300};
await faire('01-deux-seances',J([g,v]),rien);
await faire('02-une-faite',J([g,v]),fait('g'));
await faire('03-tout-est-fait',J([g,v]),async p=>{await fait('g')(p);await fait('v')(p);await p.clock.runFor(8500)});
await faire('04-version-legere',J([f,g],{jours:serie({sommeilSec:18000})}),rien);
await faire('05-rouge-gainage-possible',J([f,g],{points:[{date:AUJ,ressenti:4,douleur:{endroit:'genou',intensite:4,marche:false}}]}),rien);
await faire('06-avant-les-reponses',J([g,v],{points:[]}),rien);
await faire('07-garmin-propose',J([g,v],{activites:[home]}),rien);
await faire('08-oubli-de-la-veille',J([v,{...g,date:avant(1)}]),rien);
await faire('09-course-a-raconter',J([f]),fait('f'));
await faire('10-remettre-a-faire',J([g]),async p=>{await fait('g')(p);await p.waitForTimeout(700);await fait('g')(p)},{ecran:true});
await faire('11-seance-sautee',J([g,v]),async p=>{await p.click('[data-page=courir]');await p.locator('#page-courir .segments label',{hasText:'Plan'}).click();await p.locator('#plan-jours button',{hasText:'Gainage'}).first().click();await p.getByRole('button',{name:'Sauter cette séance'}).click()});
await faire('12-petit-ecran-texte-agrandi',J([f,v,g]),fait('g'),{w:375,h:667,px:24});
});
