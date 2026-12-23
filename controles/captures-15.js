// Refait les captures de l'étape 15 dans maquettes/etape-15/. Toutes les données sont inventées.
process.argv[2]='10';const path=require('path'),fs=require('fs'),D=require('./inventees.js');
const DOSSIER=path.join(__dirname,'../maquettes/etape-15');fs.mkdirSync(DOSSIER,{recursive:true});
require('./commun.js')(async({ouvrir,fermer,exemple,t})=>{
const {AUJ,avant,complet,serie,repas,jour}=D;
const {p:temoin}=await ouvrir({});await temoin.close();
const faire=async(nom,o,gestes,x={})=>{const {p,s,c}=await ouvrir({heure:'2026-12-22T14:05:00+01:00',...o});await p.setViewportSize({width:x.w||414,height:x.h||896});
 if(x.px)await p.addStyleTag({content:'html{font-size:'+x.px+'px!important}'});
 await gestes(p,s);await p.waitForTimeout(700);await p.screenshot({path:path.join(DOSSIER,nom+'.png'),fullPage:!x.ecran,scale:'css'});t(nom,!s.erreurs.length,s.erreurs);await c.close()};
const page=n=>p=>p.click('[data-page='+n+']'),d=complet();
const anciennes=[2,3,4].map(n=>({date:avant(n),ressenti:3,douleur:{endroit:'mollet',intensite:2,marche:false}}));
const matin=douleur=>({date:AUJ,ressenti:4,douleur});
await faire('01-aujourdhui',{donnees:d,props:exemple},async()=>{});
await faire('02-questions-du-matin',{donnees:complet({points:[]}),heure:'2026-12-22T07:30:00+01:00'},async()=>{});
await faire('03-coach-detail',{donnees:complet({jours:serie({sommeilSec:18000})})},p=>p.click('#coach-ouvrir'),{ecran:true});
await faire('04-alerte-sante',{donnees:complet({points:[matin({endroit:'mollet',intensite:4,marche:false}),...anciennes]})},async()=>{});
await faire('05-tuile-nuit',{donnees:d},p=>p.click('.tuile-nuit'),{ecran:true});
await faire('06-sans-donnees',{donnees:complet({jours:[jour(AUJ,{sommeilSec:null,sommeilScore:null,vfc:null,fcRepos:null,batterieReveil:null})],plan:null})},async()=>{});
await faire('07-courir',{donnees:d},page('courir'));
await faire('08-courir-tout',{donnees:d},async p=>{await page('courir')(p);await p.locator('#page-courir .segments label',{hasText:'Tout'}).click()});
await faire('09-courir-plan',{donnees:d},async p=>{await page('courir')(p);await p.locator('#page-courir .segments label',{hasText:'Plan'}).click()});
await faire('10-manger',{donnees:d},page('manger'));
await faire('11-repas-ouvert',{donnees:d},async p=>{await page('manger')(p);await p.click('#partie-dejeuner')});
await faire('12-besoin-detail',{donnees:d},async p=>{await page('manger')(p);await p.click('.jauge')},{ecran:true});
await faire('13-message-ouvert',{donnees:d,props:exemple},p=>p.click('.bouton-lire'),{ecran:true});
await faire('14-manger-5000',{donnees:complet({repas:[repas(AUJ,'dejeuner',null,{texte:'Repas inventé',calories:5000})]})},page('manger'));
await faire('15-petit-ecran-texte-agrandi',{donnees:d,props:exemple},async()=>{},{w:375,h:667,px:24});
await faire('16-manger-texte-agrandi',{donnees:d},page('manger'),{w:375,h:667,px:24});
});
