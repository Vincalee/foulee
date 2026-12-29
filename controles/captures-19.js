// Refait les captures de l'étape 19 dans maquettes/etape-19/. Toutes les données sont inventées.
process.argv[2]='13';const path=require('path'),fs=require('fs'),D=require('./inventees.js');
const DOSSIER=path.join(__dirname,'../maquettes/etape-19');fs.mkdirSync(DOSSIER,{recursive:true});
require('./commun.js')(async({ouvrir,fermer,exemple,t})=>{
const {AUJ,avant,complet,serie,repas,jour}=D;
const faire=async(nom,o,gestes,x={})=>{const {p,s,c}=await ouvrir({heure:'2026-12-22T14:05:00+01:00',...o});await p.setViewportSize({width:x.w||414,height:x.h||896});
 if(x.px)await p.addStyleTag({content:'html{font-size:'+x.px+'px!important}'});
 await gestes(p,s);await p.waitForTimeout(700);await p.screenshot({path:path.join(DOSSIER,nom+'.png'),fullPage:!x.ecran,scale:'css'});t(nom,!s.erreurs.length,s.erreurs);await c.close()};
const A={id:'a',nom:'Produit A',mg:1},B={id:'b',nom:'Produit B',mg:2};
const li=(nombre,p=A,heures=[])=>({produit:p.id,mg:p.mg,nombre,heures}),j=(date,...lignes)=>({date,lignes});
const suite=f=>Array.from({length:60},(_,i)=>j(avant(i+1),...[].concat(f(i)))).reverse();
const n=x=>({arret:{date:'2026-03-01',heure:'09:00'},parJour:7,parPaquet:20,prix:[{depuis:'2026-03-01',euros:8}],produits:[A,B],jours:[...suite(i=>li(5+Math.floor(i/14)+(i*7)%3)),j(AUJ,li(4,A,['08:10','10:30','12:45','13:50']))],fumees:[],partage:false,...x});
const d=(x,y={})=>({donnees:complet({version:12,deficit:{periodes:[]},nicotine:n(x),...y})});
const page=async p=>{await p.click('#ligne-nicotine-ouvrir')};
await faire('01-aujourdhui',d(),async()=>{},{ecran:true});
await faire('02-notee',d(),async p=>{await p.click('#ligne-nicotine-plus')},{ecran:true});
await faire('03-page',d(),page);
await faire('04-deux-doses-et-une-cigarette',d({jours:[...suite(i=>i<25?[li(3),li(1+i%2,B)]:li(7+i%3,B)),j(AUJ,li(2,A,['08:10','13:50']),li(1,B,['10:30']))],fumees:[{date:avant(40),nombre:1}]}),page);
await faire('05-le-jour',d(),async p=>{await page(p);await p.click('#nicotine-ouvrir-jour')},{ecran:true});
await faire('06-aide',d(),async p=>{await page(p);await p.click('#nicotine-aide')},{ecran:true});
await faire('07-premiere-ouverture',{donnees:complet()},async p=>{await p.click('[data-page=progres]');await p.click('#progres-nicotine')});
await faire('08-carte-de-l-assistant',{...d(),props:{application:'foulee-propositions',version:1,propositions:[{id:'p',creeLe:'2026-12-22T12:00:00+01:00',titre:'Tes pastilles du jour',message:'Message inventé.',nicotine:{journee:{date:AUJ,lignes:[{nom:'Produit A',mg:1,nombre:5},{nom:'Produit B',mg:2,nombre:2}]}}}]}},async p=>{await p.click('.bouton-lire')},{ecran:true});
await faire('09-petit-ecran-texte-agrandi',d(),page,{w:375,h:667,px:28});
});
