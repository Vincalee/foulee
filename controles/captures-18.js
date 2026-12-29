// Refait les captures de l'étape 18 dans maquettes/etape-18/. Toutes les données sont inventées.
process.argv[2]='13';const path=require('path'),fs=require('fs'),D=require('./inventees.js');
const DOSSIER=path.join(__dirname,'../maquettes/etape-18');fs.mkdirSync(DOSSIER,{recursive:true});
require('./commun.js')(async({ouvrir,fermer,exemple,t})=>{
const {AUJ,avant,complet,serie,repas,jour}=D;
const faire=async(nom,o,gestes,x={})=>{const {p,s,c}=await ouvrir({heure:'2026-12-22T14:05:00+01:00',...o});await p.setViewportSize({width:x.w||414,height:x.h||896});
 if(x.px)await p.addStyleTag({content:'html{font-size:'+x.px+'px!important}'});
 await gestes(p,s);await p.waitForTimeout(700);await p.screenshot({path:path.join(DOSSIER,nom+'.png'),fullPage:!x.ecran,scale:'css'});t(nom,!s.erreurs.length,s.erreurs);await c.close()};
const F=x=>({application:'foulee-propositions',version:1,propositions:[{id:'p',creeLe:'2026-12-22T12:00:00+01:00',titre:'Ton dîner',...x}]});
const repas17={message:'Repas inventé.',repas:{date:AUJ,moment:'diner',aliments:D.table.filter((_,i)=>i%190===3).slice(0,17).map((a,i)=>({code:a[0],grammes:40+i*5}))}};
const ouvrirCarte=async p=>{await p.click('.bouton-lire');await p.locator('.repas-propose .lignes').waitFor();await p.waitForTimeout(400)};
await faire('01-carte-17-aliments',{donnees:complet(),props:F(repas17)},ouvrirCarte,{ecran:true});
await faire('02-carte-au-milieu-de-la-liste',{donnees:complet(),props:F(repas17)},async p=>{await ouvrirCarte(p);await p.locator('#panneau-contenu').evaluate(e=>{e.scrollTop=500})},{ecran:true});
await faire('03-petit-ecran-texte-agrandi',{donnees:complet(),props:F(repas17)},ouvrirCarte,{ecran:true,w:375,h:667,px:28});
const s=(id,genre,n)=>({id,date:avant(-n),genre,titre:'Séance',detail:'',dureeMin:40,distanceKm:null,fcMax:null,facultative:false,legere:''});
const plan={...D.plan,course:null,semaines:[{debut:'2026-12-21',phase:'Essai',allegee:false,seances:[s('a','footing',1),s('b','longue',5)]},{debut:'2026-12-28',phase:'Essai',allegee:false,seances:[s('c','footing',7)]}]};
await faire('04-prochains-jours',{donnees:complet({version:11,plan,sorties:[],activites:[],deficit:{periodes:[{debut:'2026-12-20'}]}})},async p=>{await p.click('[data-page=manger]');await p.click('.jauge')},{ecran:true});
});
