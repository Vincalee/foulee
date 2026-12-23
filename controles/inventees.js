// Des données entièrement inventées, pour les contrôles et les captures de l'étape 15.
const path=require('path'),fs=require('fs');
const plan=JSON.parse(fs.readFileSync(path.join(__dirname,'..','exemples','plan-exemple.json')));
const AUJ='2026-12-22'; // un mardi : footing de 40 min dans le plan d'exemple
const vide={version:9,sorties:[],repas:[],favoris:[],garminIgnorees:[],activites:[],jours:[],plan:null,changements:[],points:[],objectifs:[],alimentsPerso:[],unitesPerso:[],profil:null,pesees:[],joursComplets:[]};
const avant=(n,d=AUJ)=>new Date(Date.parse(d+'T00:00:00Z')-n*864e5).toISOString().slice(0,10);
const sortie=(date,km,min,x={})=>({id:'s'+date+(x.n||''),garminId:'g'+date+(x.n||''),date,heure:'10:00',type:'route',texte:'Une sortie inventée.',distanceKm:km,dureeSec:Math.round(min*60),...x});
const activite=(date,type,x={})=>({id:'a'+date+type,type,date,heure:'17:00',distanceKm:null,dureeSec:1800,fcMoyenne:null,calories:null,...x});
const table=JSON.parse(fs.readFileSync(path.join(__dirname,'..','aliments.json'))).aliments;
let n=0;
const aliment=(nom,grammes)=>{const a=table.find(x=>x[1]===nom);if(!a)throw new Error('Aliment absent : '+nom);return {id:'l'+n++,source:'ciqual',ref:String(a[0]),nom,grammes,pour100:a.slice(3)}};
const repas=(date,moment,aliments,x={})=>({id:'r'+date+moment+(x.n||''),date,moment,heure:'12:00',texte:'',photoId:null,calories:null,aliments,...x});
const PROFIL={sexe:'homme',dateNaissance:'1990-06-15',tailleCm:178,activite:'assis'};
const jour=(date,x={})=>({date,pas:6100,sommeilSec:26400,sommeilScore:82,vfc:58,vfcBas:50,vfcHaut:66,batterieReveil:86,fcRepos:50,...x});
const serie=k=>[0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(i=>jour(avant(i),i?{pas:4300+(i*2711)%5400,sommeilSec:22000+(i*3701)%7000,sommeilScore:62+(i*7)%30,vfc:52+(i*5)%13,batterieReveil:55+(i*11)%40,fcRepos:49+i%3}:k));
const complet=(x={})=>({...vide,plan,profil:PROFIL,pesees:[{date:'2026-12-01',kg:70}],jours:serie(),
 points:[{date:AUJ,ressenti:4,douleur:false}],
 sorties:[sortie('2026-12-20',6.2,42),sortie('2026-12-17',5,36,{douleur:{endroit:'mollet',cote:'gauche',intensite:3}}),sortie('2026-12-13',9.1,65,{texte:''}),sortie('2026-12-10',5.5,39,{texte:''}),sortie('2026-12-06',8,56),sortie('2026-12-03',5.2,36.5),sortie('2026-11-29',7.3,52),sortie('2026-11-22',10.4,74)],
 activites:[activite('2026-12-21','strength_training'),activite('2026-12-19','walking',{distanceKm:4.2,dureeSec:3100}),activite('2026-12-12','cycling',{distanceKm:22,dureeSec:4200}),activite('2026-12-05','yoga')],
 repas:[repas(AUJ,'petit-dejeuner',[aliment('Banane, chair sans peau, crue',120),aliment('Fromage blanc, nature, 0% MG',250),aliment("Flocons d'avoine",80)]),
  repas(AUJ,'dejeuner',[aliment('Thon, au naturel, appertisé, égoutté',120),aliment('Pâtes sèches, standard, cuites, sans sel ajouté',280),aliment('Tomate cerise, crue',150),aliment('Olive verte, en saumure, égouttée',30)]),
  repas(avant(1),'diner',[aliment('Riz basmati, cuit, sans sel ajouté',200)])],...x});
module.exports={AUJ,plan,vide,avant,sortie,activite,aliment,repas,PROFIL,jour,serie,complet,table};
