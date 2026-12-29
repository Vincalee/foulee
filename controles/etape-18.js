// Étape 18 : veille de grosse séance, cartes de repas longues, dernière quantité, vélo. Données inventées.
const D=require('./inventees.js');
require('./commun.js')(async({t,G,ouvrir,donnees,lire,fermer,etat})=>{
const {AUJ,avant,vide,aliment,table}=D,dans=n=>avant(-n),z='#panneau',carte='#repas-message .repas-propose';
const plat=s=>s.replace(/[\u00a0\u202f]/g,' '),texte=async(p,q)=>plat(await p.locator(q).innerText());
const F=(...l)=>({application:'foulee-propositions',version:1,propositions:l.map((x,i)=>({id:'p'+i,creeLe:'2026-12-22T19:00:00+01:00',titre:'Message '+i,...x}))});
const longs=[...table].sort((a,b)=>b[1].length-a[1].length);
const repas=n=>({repas:{date:AUJ,moment:'diner',aliments:Array.from({length:n},(_,i)=>i%5===4?{nom:'Aliment inventé au nom très long, avec une sauce maison '+i,grammes:50+i,pour100:{kcal:200,proteines:5,glucides:20,lipides:10,fibres:null}}:{code:longs[i][0],grammes:50+i})},message:'Repas inventé.'});
// Rien n'est caché : le bouton est vraiment ce qu'on touche à cet endroit.
const touchable=(p,q)=>p.locator(q).evaluateAll(l=>l.length>0&&l.every(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.top>=0&&r.bottom<=innerHeight+.5&&r.height>=43.5&&(e===x||e.contains(x))}));
const visible=(p,q)=>p.locator(q).evaluate(e=>{const r=e.getBoundingClientRect(),x=document.elementFromPoint(r.left+5,r.top+r.height/2);return r.top>=0&&r.bottom<=innerHeight&&e.contains(x)});
if(G===1){ // la veille et le vélo
 const {p,s}=await ouvrir();const PROFIL={sexe:'homme',dateNaissance:'1990-06-15',tailleCm:178,activite:'assis'};
 const se=(id,genre,date)=>({id,date,genre,titre:'Séance',detail:'',dureeMin:40,distanceKm:null,fcMax:null,facultative:false,legere:''});
 const lundi=d=>avant((new Date(d+'T00:00:00Z').getUTCDay()+6)%7,d);
 const d=(l,x={})=>({...vide,version:11,profil:PROFIL,pesees:[{date:'2026-10-01',kg:70}],deficit:{periodes:[{debut:'2026-12-01'}]},plan:l.length?{...D.plan,course:null,semaines:[...new Set(l.map(e=>lundi(e.date)))].sort().map(debut=>({debut,phase:'Essai',allegee:false,seances:l.filter(e=>lundi(e.date)===debut)}))}:null,...x});
 const semaine=(x,n=7,debut='2026-12-28')=>p.evaluate(([x,n,debut])=>{const c=Besoin.preparer(x,'2026-12-22'),r=Repere.preparer(x,c,'2026-12-22');return Array.from({length:n},(_,i)=>Outils.decalerDate(debut,i)).map(j=>{const b=c.jour(j).besoin,y=r.du(j);return (y.kcal===b.bas?'bas':y.kcal===Math.round((b.bas+b.haut)/100)*50?'milieu':'haut')+(y.veille?'*':'')}).join(' ')},[x,n,debut]);
 const J=n=>avant(-n,'2026-12-28'),v=async(n,x,attendu,...r)=>{const y=await semaine(x,...r);t(n,y===attendu,y)};
 await v('trois footings : quatre jours en bas',d([se('a','footing',J(1)),se('b','footing',J(3)),se('c','footing',J(5))]),'bas milieu bas milieu bas milieu bas');
 const dure=[se('a','footing',J(0)),se('b','qualite',J(2)),se('c','longue',J(6)),se('e','renfo',J(5))];
 await v('qualité et longue : leurs veilles au milieu',d(dure),'milieu milieu* haut bas bas milieu* haut');
 await v('sautée',d(dure,{changements:[{id:'b',etat:'passee'}]}),'milieu bas bas bas bas milieu* haut');
 await v('déplacée',d(dure,{changements:[{id:'b',date:J(3)}]}),'milieu bas milieu* haut bas milieu* haut');
 for(const g of ['test','course'])await v('veille de '+g,d([se('a',g,J(1))]),'milieu* haut',2);
 await v('changement d\'année',d([se('a','longue','2027-01-01')]),'milieu* haut',2,'2026-12-31');
 await v('footing, veille de longue',d([se('a','footing',J(0)),se('b','longue',J(1))]),'milieu haut',2);
 await v('sans option',d(dure,{deficit:{periodes:[]}}),Array(7).fill('milieu').join(' '));
 const q=await ouvrir({donnees:d([se('a','longue',dans(1)),se('b','qualite',dans(4)),se('c','footing',dans(6))])});await q.p.click('[data-page=manger]');t('sous la jauge',(await texte(q.p,'.jauge-besoin')).endsWith('· veille de grosse séance'));
 await q.p.click('.jauge');const l=(await q.p.locator('.prochains-jours > div').allInnerTexts()).map(plat);t('dans la liste',/Ven\. 25\s+Repos, veille de séance longue ou dure/.test(l[2])&&!l[4].includes('veille')&&(await texte(q.p,z)).includes('Veille de grosse séance : le milieu de ta zone.'),l);
 // vélo : 5 kcal par kg et par heure, Garmin d'abord
 const sport=(x)=>p.evaluate(x=>{const b=Besoin.preparer(x,'2026-12-22').jour('2026-12-22').besoin;return b.total-b.base},x);const a={id:'i',type:'indoor_cycling',date:AUJ,heure:'10:00',dureeSec:2400};
 t('vélo prévu',Math.abs(await sport(d([se('v','velo',AUJ)]))-5*70*40/60)<.6);t('renfo inchangé',Math.abs(await sport(d([se('v','renfo',AUJ)]))-3*70*40/60)<.6);
 const garmin=await sport(d([se('v','velo',AUJ)],{activites:[{...a,calories:300}]}));t('Garmin d\'abord',garmin>200&&garmin<300,garmin);
 t('sans erreur',!s.erreurs.length&&!q.s.erreurs.length);
}
if(G===2){ // cartes de 1, 8 et 17 aliments
 await Promise.all([[414,17],[375,17],[414,28],[375,28]].map(async([w,px])=>{for(const n of [1,8,17]){const k=`${n} aliments, ${w} px, texte ${px}`;
  const {p,s,c}=await ouvrir({props:F(repas(n))});await p.setViewportSize({width:w,height:w===414?896:667});if(px!==17)await p.addStyleTag({content:'html{font-size:'+px+'px!important}'});
  await lire(p);await p.locator(carte+' .lignes').waitFor();await p.waitForTimeout(400);
  const ok=async()=>await touchable(p,carte+' .carte-pied button')&&await visible(p,carte+' .grand-chiffre')&&await p.locator('#panneau-fermer').evaluate(e=>e.getBoundingClientRect().top>=0);
  t('au départ : '+k,await ok());const max=await p.locator('#panneau-contenu').evaluate(e=>{e.scrollTop=(e.scrollHeight-e.clientHeight)/2;return e.scrollHeight-e.clientHeight});t('au milieu : '+k,await ok());
  await p.locator('#panneau-contenu').evaluate(e=>{e.scrollTop=1e6});t('en bas : '+k,await ok());if(n===17)t('défile : '+k,max>100,max);
  t('dernier aliment au-dessus des boutons : '+k,await touchable(p,carte+' .lignes > li:last-child > button')||await p.evaluate(()=>{const l=document.querySelector('.repas-propose .lignes > li:last-child').getBoundingClientRect(),b=document.querySelector('.carte-pied').getBoundingClientRect();return l.bottom<=b.top+1}));
  t('la place de la liste : '+k,await p.evaluate(()=>document.querySelector('.carte-pied').getBoundingClientRect().top-document.querySelector('.carte-tete').getBoundingClientRect().bottom)>(n===1?40:180));
  t('largeur : '+k,await p.evaluate(()=>[document.documentElement,document.getElementById('panneau-contenu')].every(e=>e.scrollWidth<=e.clientWidth)));
  // on touche un aliment du milieu : la liste ne saute pas
  const i=Math.floor(n/2),b=p.locator(carte+' .lignes > li > button').nth(i);await b.scrollIntoViewIfNeeded();const y=(await b.boundingBox()).y;await b.click();t('ne saute pas : '+k,Math.abs((await b.boundingBox()).y-y)<140&&await p.locator('.reglage').count()===1,[y,await b.boundingBox()]);
  t('sans erreur : '+k,!s.erreurs.length,s.erreurs);await c.close()}}));
}
if(G===3){ // clavier, doublons, erreur, cartes du plan
 const {p,s}=await ouvrir({props:F(repas(17))});await p.setViewportSize({width:375,height:667});await lire(p);await p.locator(carte+' .lignes').waitFor();
 // Un clavier de 300 px, comme l'iPhone l'annonce : la page garde sa taille, la partie visible rétrécit.
 const clavier=h=>p.evaluate(h=>{Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>innerHeight-h});visualViewport.dispatchEvent(new Event('resize'))},h);
 for(const i of [0,8,16]){await p.locator(carte+' .lignes > li > button').nth(i).click();await p.locator('#repas-message-quantite').focus();await clavier(300);
  const r=await p.evaluate(()=>{const c=document.getElementById('repas-message-quantite'),r=c.getBoundingClientRect(),x=document.elementFromPoint(r.left+9,r.top+9);return {haut:r.top,bas:r.bottom,vu:x===c,panneau:document.getElementById('panneau').getBoundingClientRect().top}});
  t('champ au-dessus du clavier '+i,r.vu&&r.haut>=0&&r.bas<=367&&r.panneau>=0,r);await p.fill('#repas-message-quantite','77');t('champ gardé '+i,await p.evaluate(()=>document.activeElement.id)==='repas-message-quantite');
  await p.locator('.reglage button',{hasText:'OK'}).click();await clavier(0);await p.waitForTimeout(100);await p.clock.runFor(400);t('boutons revenus '+i,await touchable(p,carte+' .carte-pied button'));}
 await p.locator(carte+' .lignes > li > button').nth(2).click();await p.fill('#repas-message-quantite','9000');await p.locator(carte+' .carte-pied .bouton-principal').click();await p.clock.runFor(400);t('erreur visible près des boutons',(await texte(p,carte+' .message.erreur')).includes('5 000')&&await visible(p,carte+' .message.erreur'));
 await p.fill('#repas-message-quantite','60');await p.locator('.reglage button',{hasText:'OK'}).click();await p.clock.runFor(400);await p.locator(carte+' .carte-pied .bouton-principal').click();let d=await donnees(p);t('17 aliments ajoutés',d.repas[0].aliments.length===17&&d.repas[0].aliments[2].grammes===60&&d.repas[0].aliments[8].grammes===77);
 // tout est déjà noté : trois boutons
 const q=await ouvrir({donnees:{...d},props:F(repas(17))});await q.p.setViewportSize({width:375,height:667});await q.p.addStyleTag({content:'html{font-size:28px!important}'});await lire(q.p);await q.p.locator(carte+' .lignes').waitFor();await q.p.locator(carte+' .carte-pied .bouton-principal').click();await q.p.locator(carte+' .carte-pied button').nth(2).waitFor();await q.p.waitForTimeout(100);
 t('doublons : trois boutons visibles',await q.p.locator(carte+' .carte-pied button').count()===3&&await touchable(q.p,carte+' .carte-pied button')&&await visible(q.p,carte+' .grand-chiffre')&&(await texte(q.p,'.carte-doubles')).startsWith('Déjà noté dans ton dîner'));
 // changement de plan, long
 const se=i=>({id:'l'+i,date:dans(i%6),genre:'gainage',titre:'Séance inventée au titre plutôt long numéro '+i,detail:'',dureeMin:20,distanceKm:null,fcMax:null,facultative:false,legere:''});
 const plan={...D.plan,course:null,semaines:[{debut:'2026-12-21',phase:'Essai',allegee:false,seances:Array.from({length:12},(_,i)=>se(i)).sort((a,b)=>a.date<b.date?-1:1)}]};
 const u=await ouvrir({donnees:{...vide,plan},props:F({message:'Un message inventé. '.repeat(20),changements:Array.from({length:12},(_,i)=>({seanceId:'l'+i,action:'passer'}))})});await u.p.setViewportSize({width:375,height:667});await lire(u.p);await u.p.waitForTimeout(400);
 t('plan : boutons visibles',await touchable(u.p,z+' .carte-pied button')&&await u.p.locator('#panneau-contenu').evaluate(e=>e.scrollHeight>e.clientHeight+50));await u.p.locator(z).getByRole('button',{name:'Accepter'}).click();t('plan : accepté',(await donnees(u.p)).changements.length===12);
 // tirer l'en-tête, toucher à côté : le panneau se ferme encore
 const w=await ouvrir({props:F(repas(8))});await lire(w.p);await w.p.waitForTimeout(400);await w.p.mouse.click(200,8);t('toucher à côté ferme',!await w.p.locator(z).isVisible());
 t('sans erreur',![s,q.s,u.s,w.s].some(x=>x.erreurs.length),[s,q.s,u.s,w.s].map(x=>x.erreurs));
}
if(G===4){ // la dernière quantité
 const oeuf=table.find(a=>a[0]===22010),riz=table.find(a=>a[1]==='Riz basmati, cuit, sans sel ajouté'),U={id:'oeuf',nom:'œuf',pluriel:'œufs'};
 const li=(a,grammes,x={})=>({id:'l'+Math.random(),source:'ciqual',ref:String(a[0]),nom:a[1],grammes,pour100:a.slice(3),...x}),r=(aliments,date=avant(1),n='')=>({id:'r'+date+n,date,moment:'diner',heure:'20:00',texte:'',photoId:null,calories:null,aliments});
 const pe={id:'pe',nom:'Barre inventée',pour100:[400,10,60,12,null]},barre=(grammes,x={})=>({id:'b'+grammes,source:'perso',ref:'pe',nom:pe.nom,grammes,pour100:pe.pour100,...x});
 const essai=async(nom,x,nomAliment,attendu,cherche)=>{const {p,s,c}=await ouvrir({donnees:{...vide,...x}});await p.click('[data-page=manger]');await p.locator('[data-moment=dejeuner] .bouton-plus').click();if(cherche)await p.fill('#recherche',cherche);
  await p.locator('#resultats button',{hasText:nomAliment}).first().click();const v=await p.evaluate(()=>({mode:document.querySelector('[name=poids-mode]:checked').value,nombre:document.getElementById('poids-nombre').value,grammes:document.getElementById('poids-grammes').value}));
  t(nom,Object.entries(attendu).every(([k,w])=>v[k]===w),v);await p.click('#poids-valider');const d=await donnees(p),l=d.repas.find(y=>y.moment==='dejeuner').aliments[0];t(nom+', ajouté',String(l.grammes).replace('.',',')===attendu.grammes&&(attendu.mode==='unites'?String(l.unite.nombre).replace('.',',')===attendu.nombre:!l.unite),l);t(nom+', sans erreur',!s.erreurs.length,s.erreurs);await c.close()};
 await Promise.all([
  essai('grammes venus d\'une carte',{repas:[r([li(oeuf,60)])]},'Œuf',{mode:'grammes',grammes:'60'}),
  essai('grammes choisis',{repas:[r([li(oeuf,75,{unite:null})])]},'Œuf',{mode:'grammes',grammes:'75'}),
  essai('deux unités',{repas:[r([li(oeuf,104,{unite:{...U,nombre:2}})])]},'Œuf',{mode:'unites',nombre:'2',grammes:'104'}),
  essai('demi-unités',{repas:[r([li(oeuf,75,{unite:{...U,nombre:1.5}})])]},'Œuf',{mode:'unites',nombre:'1,5',grammes:'75'}),
  essai('par la recherche',{repas:[r([li(oeuf,75,{unite:{...U,nombre:1.5}})])]},'Œuf',{mode:'unites',nombre:'1,5',grammes:'75'},oeuf[1].slice(0,20)),
  essai('la plus récente',{repas:[r([li(oeuf,60)],avant(3)),r([li(oeuf,100,{unite:{...U,nombre:2}})],avant(1))]},'Œuf',{mode:'unites',nombre:'2',grammes:'100'}),
  essai('riz en grammes',{repas:[r([li(riz,185)])]},'Riz',{mode:'grammes',grammes:'185'}),
  essai('unité de l\'assistant',{repas:[r([li(riz,90,{unite:{id:'assistant-petit bol',nom:'petit bol',pluriel:'petits bols',nombre:.5}})])]},'Riz',{mode:'unites',nombre:'0,5',grammes:'90'}),
  essai('aliment personnel',{alimentsPerso:[pe],repas:[r([barre(35)])]},'Barre',{mode:'grammes',grammes:'35'}),
  essai('aliment personnel en unités',{alimentsPerso:[pe],unitesPerso:[{id:'ub',cle:'perso:pe',nom:'barre',pluriel:'barres',grammes:40}],repas:[r([barre(20,{unite:{id:'ub',nom:'barre',pluriel:'barres',nombre:.5}})])]},'Barre',{mode:'unites',nombre:'0,5',grammes:'20'}),
  essai('premier usage, à la pièce',{},'Œuf',{mode:'unites',nombre:'1'  ,grammes:'50'},oeuf[1].slice(0,20)),
  essai('poids de l\'œuf corrigé depuis',{unitesPerso:[{...U,grammes:60}],repas:[r([li(oeuf,100,{unite:{...U,nombre:2}})])]},'Œuf',{mode:'unites',nombre:'2',grammes:'120'})]);
 // premier usage en grammes : champ vide
 const {p,s}=await ouvrir({donnees:{...vide,alimentsPerso:[pe]}});await p.click('[data-page=manger]');await p.locator('[data-moment=dejeuner] .bouton-plus').click();await p.fill('#recherche','barre inv');await p.locator('#resultats button').first().click();t('premier usage sans unité : vide',await p.inputValue('#poids-grammes')==='');
 await p.click('#poids-annuler');t('sans erreur',!s.erreurs.length);
 // de la carte à la main
 const q=await ouvrir({donnees:vide,props:F({repas:{date:AUJ,moment:'diner',aliments:[{code:22010,grammes:60}]}})});await lire(q.p);await q.p.locator(carte+' .carte-pied .bouton-principal').click();await q.p.click('[data-page=manger]');await q.p.locator('[data-moment=collation] .bouton-plus').click();
 t('la liste dit 60 g',(await texte(q.p,'#resultats')).includes('dernier : 60 g'));await q.p.locator('#resultats button').first().click();t('l\'écran suivant propose 60 g',await q.p.inputValue('#poids-grammes')==='60'&&await q.p.locator('#poids-unites').isHidden());
}
});
