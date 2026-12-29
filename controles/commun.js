// Outils communs aux contrôles : un serveur local, un faux relais et un navigateur en 414 x 896.
// Tout est inventé. Rien ne sort de l'ordinateur. Voir LISEZMOI.md.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),T=process.env.CAPTURES||fs.mkdtempSync(path.join(require('os').tmpdir(),'foulee-'));
const srv=http.createServer((q,r)=>{let p=path.join(R,decodeURI(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';
 try{const b=fs.readFileSync(p);r.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(p)]||'application/octet-stream');r.end(b)}catch(e){r.statusCode=404;r.end()}});
const G=Number(process.argv[2]),PORT=8130+30*['13','14','15','16','17','18','19'].findIndex(e=>require.main.filename.includes('etape-'+e))+G;let ok=0,ko=0;const t=(n,c,x)=>{c?ok++:(ko++,console.log('ECHEC',n,x===undefined?'':JSON.stringify(x)))};

module.exports=async(essais)=>{
let b;
try{
await new Promise(r=>srv.listen(PORT,r));
b=await chromium.launch();
const exemple=JSON.parse(fs.readFileSync(R+'/exemples/propositions-exemple.json'));
const plan=JSON.parse(fs.readFileSync(R+'/exemples/plan-exemple.json'));
async function ouvrir(o={}){
 const c=await b.newContext({viewport:{width:414,height:896},deviceScaleFactor:1,locale:'fr-FR',timezoneId:'Europe/Paris',serviceWorkers:o.sw?'allow':'block'});
 const p=await c.newPage();p.setDefaultTimeout(5000);const s={props:o.props,plan:null,envois:[],lectures:0,panne:false,erreurs:[],questions:[],refuser:false};
 p.on('pageerror',e=>s.erreurs.push(e.message));p.on('dialog',d=>{s.questions.push(d.message());return s.refuser?d.dismiss():d.accept()});
 await p.clock.install({time:new Date(o.heure||'2026-12-22T20:05:00+01:00')});
 await c.route('https://relais.test/**',async r=>{const u=new URL(r.request().url()).pathname,h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:h});
  if(s.panne)return r.abort();
  const j=x=>r.fulfill({status:200,headers:h,contentType:'application/json',body:JSON.stringify(x)});
  if(u==='/boite/propositions'){s.lectures++;return j({contenu:s.props===undefined?null:s.props})}
  if(u==='/boite/plan')return j({contenu:s.plan});
  if(u.startsWith('/boite/')){s.envois.push([u,JSON.parse(Buffer.from(r.request().postData(),'base64').toString())]);return j({ok:true})}
  return j({activites:[],jours:[],courses:[],ok:true,version:3})});
 await p.addInitScript(([d,etat])=>{if(localStorage.getItem('init'))return;localStorage.setItem('init','1');
  localStorage.setItem('foulee-garmin',JSON.stringify({adresse:'https://relais.test',motDePasse:'x'.repeat(24),relaisRecent:true,jusquau:'2026-12-22',derniereMaj:Date.now(),dernierEssai:Date.now(),attente:[]}));
  localStorage.setItem('foulee-assistant',JSON.stringify({actif:true,dernierPassage:Date.now(),...etat}));
  if(d)localStorage.setItem('foulee-donnees',JSON.stringify(d))},[o.donnees,o.etat||{}]);
 await p.goto('http://localhost:'+PORT+'/');await p.waitForTimeout(500);
 return {p,s,c};}
const donnees=p=>p.evaluate(()=>Stockage.lire());
const etat=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('foulee-assistant')));
// --- Les messages de l'assistant, repliés depuis l'étape 15 ---
const fermer=async p=>{if(await p.locator('#panneau').isVisible())await p.click('#panneau-fermer')};
// Combien de messages attendent dans cette zone.
const compter=async(p,zone='#assistant-cartes')=>{await fermer(p);if(!await p.locator(zone+' .message-replie').count())return 0;
 const n=p.locator(zone+' .message-nombre');return await n.count()?Number((await n.innerText()).match(/sur (\d+)/)[1]):1};
// Ouvre le message voulu : un titre, l'identifiant d'un repas, ou le premier.
const lire=async(p,voulu,zone='#assistant-cartes')=>{const total=await compter(p,zone);
 for(let i=0;i<total;i++){await p.locator(zone+' .bouton-lire').click();
  if(!voulu||await p.innerText('#panneau-titre')===voulu||await p.locator(`#repas-message [data-id="${voulu}"]`).count())return true;
  await fermer(p);if(total>1)await p.locator(zone+' .message-nombre').click()}
 return false};
// « Chercher un message », dans les Réglages. Renvoie la réponse et revient à l'écran d'avant.
const chercher=async(p,attente=250)=>{await fermer(p);await p.click('#bouton-reglages');await p.locator('.boite-recherche button').waitFor();await p.evaluate(()=>document.querySelector('.boite-recherche button').click());
 await p.waitForTimeout(attente);
 const x=await p.locator('.boite-recherche p').innerText();await p.click('#bouton-retour');return x};
await essais({fermer,compter,lire,chercher,b,t,G,R,T,PORT,ouvrir,donnees,etat,exemple,plan});
}catch(e){ko++;console.log('ECHEC interrompu',e.message)}
console.log('groupe',G,ok+' réussis, '+ko+' échecs');if(b)await b.close();srv.close();process.exitCode=ko?1:0;
};
