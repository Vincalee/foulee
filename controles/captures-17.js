// Refait les captures de l'étape 17 dans maquettes/etape-17/. Toutes les données sont inventées.
process.argv[2]='12';const path=require('path'),fs=require('fs'),D=require('./inventees.js');
const DOSSIER=path.join(__dirname,'../maquettes/etape-17');fs.mkdirSync(DOSSIER,{recursive:true});
require('./commun.js')(async({ouvrir,fermer,exemple,t})=>{
const {AUJ,avant,complet,serie,repas,jour}=D;
const faire=async(nom,o,gestes,x={})=>{const {p,s,c}=await ouvrir({heure:'2026-12-22T14:05:00+01:00',...o});await p.setViewportSize({width:x.w||414,height:x.h||896});
 if(x.px)await p.addStyleTag({content:'html{font-size:'+x.px+'px!important}'});
 await gestes(p,s);await p.waitForTimeout(700);await p.screenshot({path:path.join(DOSSIER,nom+'.png'),fullPage:!x.ecran,scale:'css'});t(nom,!s.erreurs.length,s.erreurs);await c.close()};
const segment=async p=>{await p.click('[data-page=manger]')},jauge=async p=>{await segment(p);await p.click('.jauge')};
const s=(id,genre,titre,n,x={})=>({id,date:avant(-n),genre,titre,detail:'Séance inventée.',dureeMin:40,distanceKm:null,fcMax:null,facultative:false,legere:'',...x});
const semaines=l=>[{debut:'2026-12-21',phase:'Essai',allegee:false,seances:l.filter(x=>x.date<'2026-12-28')},{debut:'2026-12-28',phase:'Essai',allegee:false,seances:l.filter(x=>x.date>='2026-12-28')}];
const L=[s('b','gainage','Gainage',1,{dureeMin:15}),s('c','footing','Footing',2),s('d','longue','Sortie longue',5,{dureeMin:90}),s('e','velo','Vélo',7)];
const J=(x={},l=L)=>({donnees:complet({version:11,plan:{...D.plan,semaines:semaines(l)},sorties:[],activites:[],deficit:{periodes:[{debut:'2026-12-20'}]},...x})});
const mange=k=>({repas:[{id:'r',date:AUJ,moment:'dejeuner',heure:'12:00',texte:'Repas inventé',calories:k}]});
await faire('01-jour-de-repos',J(),segment);
await faire('02-sans-option',J({deficit:{periodes:[]}}),segment);
await faire('03-au-dessus-de-la-zone',J(mange(2900)),segment);
await faire('04-sortie-longue',J({},[s('a','longue','Sortie longue',0,{dureeMin:90}),...L]),segment);
await faire('05-pause-douleur',J({points:[{date:avant(2),ressenti:3,douleur:{endroit:'mollet',intensite:2,marche:false}}]}),segment);
await faire('06-panneau',J(),jauge,{ecran:true});
const regler=async p=>{await p.click('#bouton-reglages');await p.locator('#titre-deficit').scrollIntoViewIfNeeded();await p.evaluate(()=>{document.getElementById('titre-deficit').scrollIntoView();scrollBy(0,-80)})};
await faire('07-reglages',J({deficit:{periodes:[]}}),regler,{ecran:true});
await faire('08-reglages-active',J(),regler,{ecran:true});
await faire('09-garde-fou',J({deficit:{periodes:[]},pesees:[{date:AUJ,kg:60}]}),async p=>{await regler(p);await p.locator('#deficit-formulaire button').click()},{ecran:true});
await faire('10-carte-assistant',{...J({deficit:{periodes:[]}}),props:{...exemple,propositions:exemple.propositions.filter(x=>x.profil&&x.profil.deficit)}},p=>p.click('.bouton-lire'),{ecran:true});
await faire('11-petit-ecran-texte-agrandi',J(),segment,{w:375,h:667,px:24});
});
