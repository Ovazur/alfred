/* Relie les téléphones du foyer. Tout est chiffré ici, avant l'envoi : le serveur ne voit ni les noms, ni les textes.
   La clé ne quitte le téléphone que dans l'invitation donnée à l'autre téléphone. */
(()=>{
const A=window.ALFRED,{lire,ecrire}=A,te=new TextEncoder(),td=new TextDecoder();
const b64=b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const db64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const sha=s=>crypto.subtle.digest('SHA-256',te.encode(s));
let L=lire('lien',null),K=null,sale=lire('lien.sale',{}),tps=lire('lien.tps',{}),enCours=null,etat=L?'attente':'',vu=0,prog={};
const sauve=()=>{ecrire('lien',L);ecrire('lien.sale',sale);ecrire('lien.tps',tps)};
/* ce qui est partagé : jamais les notes, la mémoire d'Alfred, les clés, ni les réponses de santé */
const COLS=['menu','courses','stock','recettes','taches','agenda','favoris','reglages','preparations','profils'],REG=['budget','notif'],PRIVE=/^(sante|silence|precision.*)$/;
const partage=p=>{const[c,id]=p.split('/');return COLS.includes(c)&&(c!=='reglages'||REG.includes(id)||/^dispo-[a-z0-9]+$/.test(id))};
const trie=(r,garde)=>Object.fromEntries(Object.entries(r||{}).filter(([k])=>PRIVE.test(k)===garde));
const sortant=(c,v)=>{if(c!=='profils'||!v)return v;const{portrait,idees,...x}=v;return{...x,rep:trie(v.rep,false)}};
const entrant=(c,id,v)=>{if(c!=='profils'||!v)return v;const ici=A.brut(c)[id]||{};return{...v,...(ici.portrait?{portrait:ici.portrait}:{}),...(ici.idees?{idees:ici.idees}:{}),rep:{...v.rep,...trie(ici.rep,true)}}};
async function cles(){if(K?.s===L.s)return K;const aes=await crypto.subtle.importKey('raw',await sha('alfred-cle|'+L.s),'AES-GCM',false,['encrypt','decrypt']),mac=await crypto.subtle.importKey('raw',await sha('alfred-noms|'+L.s),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const jeton=[...new Uint8Array(await sha('alfred-jeton|'+L.s))].map(x=>x.toString(16).padStart(2,'0')).join('');return K={s:L.s,aes,mac,jeton}}
const cache=async t=>b64(await crypto.subtle.sign('HMAC',(await cles()).mac,te.encode(t)));
async function ferme(o,lie){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(lie)},(await cles()).aes,te.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return b64(r)}
async function ouvre(s,lie){const u=db64(s);return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12),additionalData:te.encode(lie)},(await cles()).aes,u.slice(12))))}
async function post(a,o){const r=await fetch(L.u+'/'+a,{method:'POST',cache:'no-store',headers:{'content-type':'application/json','x-foyer':(await cles()).jeton},body:JSON.stringify(o||{})}),j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.erreur||'HTTP '+r.status),{code:j.erreur||r.status});return j}
function marque(p){if(!L||!partage(p))return;const t=Math.max(Date.now(),(tps[p]||0)+1);sale[p]=tps[p]=t;sauve();bientot()}
let mt;const bientot=(ms=700)=>{clearTimeout(mt);mt=setTimeout(synchro,ms)};
function synchro(){if(!L)return Promise.resolve();return enCours??=tour().then(()=>{etat='ok';vu=Date.now()},e=>{etat=e.code==='foyer'?'refuse':'hors';if(e.code==='foyer'||e.code==='aucun_foyer')etat='refuse'}).finally(()=>{enCours=null;dispatchEvent(new Event('alfred-lien'));if(L&&etat==='ok'&&Object.keys(sale).length)bientot(300)})}
async function tour(){
  const P=Object.entries(sale).slice(0,200),E=[];
  for(const[p,t]of P){const[c,id]=p.split('/'),h=await cache(p);E.push({h,t,c:await ferme({p,v:sortant(c,A.brut(c)[id]??null)},h)})}
  const r=await post('synchro',{depuis:L.n||0,envois:E});
  for(const[p,t]of P)if(sale[p]===t)delete sale[p];
  const touche=new Set();
  for(const f of r.fiches){let o;try{o=await ouvre(f.c,f.h)}catch{continue}
    if(!partage(o.p)||!(f.t>(tps[o.p]||0)))continue;const[c,id]=o.p.split('/');tps[o.p]=f.t;delete sale[o.p];A.poserBrut(c,id,entrant(c,id,o.v));touche.add(c)}
  L.n=r.n;sauve();touche.forEach(c=>A.dire(c))}
function toutMarquer(t){for(const c of COLS)for(const id in A.brut(c)){const p=c+'/'+id;if(partage(p))sale[p]=tps[p]=t}sauve()}
const propre=u=>{const a=new URL(/^https?:/.test(u.trim())?u.trim():'https://'+u.trim());if(a.protocol!=='https:'&&!/^(localhost|127\.0\.0\.1)$/.test(a.hostname))throw Error('L’adresse doit commencer par https');return a.origin};
/* la clé de lecture des notifications, rangée là où le service de notification peut la lire */
const ranger=async v=>{const d=await new Promise((ok,ko)=>{const r=indexedDB.open('alfred-lien',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});await new Promise((ok,ko)=>{const t=d.transaction('k','readwrite');v?t.objectStore('k').put(v,'aes'):t.objectStore('k').delete('aes');t.oncomplete=ok;t.onerror=()=>ko(t.error)});d.close()};
const abo=async()=>(await navigator.serviceWorker?.getRegistration?.())?.pushManager?.getSubscription().catch(()=>null);
const Z=A.lien={
  get etat(){return L?etat:''},get vu(){return vu},get attente(){return Object.keys(sale).length},lie:()=>!!L,marque,synchro,
  /* la clé est gardée avant l'envoi : si la réponse se perd, un nouvel essai reprend le même foyer */
  async creer(u){const o=propre(u),g=lire('lien.garde',null),meme=g?.u===o,s=meme?g.s:b64(crypto.getRandomValues(new Uint8Array(32)));ecrire('lien.garde',{u:o,s});L={u:o,s,id:crypto.randomUUID(),n:0};K=null;try{await post('creer')}catch(e){L=null;throw e.code==='deja_cree'?Error('Ce serveur a déjà un foyer. Demandez une invitation à l’autre téléphone.'):Error('Serveur injoignable. Vérifiez l’adresse.')}
    sale={};tps={};toutMarquer(meme?1:Date.now());await synchro()},
  invitation:()=>'ALFRED1.'+b64(te.encode(JSON.stringify({u:L.u,s:L.s,f:lire('foyer',null),v:A.cles().voix||''}))),
  async rejoindre(t){const m=String(t).match(/ALFRED1\.([A-Za-z0-9_-]+)/);if(!m)throw Error('Cette invitation est incomplète. Copiez-la en entier.');let j;try{j=JSON.parse(td.decode(db64(m[1])))}catch{throw Error('Cette invitation est illisible.')}
    const av=L;L={u:propre(j.u),s:j.s,id:crypto.randomUUID(),n:0};K=null;try{await post('cle')}catch(e){L=av;K=null;throw Error(e.code==='foyer'||e.code==='aucun_foyer'?'Cette invitation n’est plus valable.':'Serveur injoignable. Vérifiez votre connexion.')}
    if(j.f)ecrire('foyer',j.f);if(j.v&&!A.cles().voix)ecrire('cles',{...A.cles(),voix:j.v});
    /* ce que le foyer a déjà passe devant ce que ce téléphone avait */
    sale={};tps={};toutMarquer(1);await synchro();return true},
  async delier(){const s=await abo();if(L)ecrire('lien.garde',{u:L.u,s:L.s});if(L)await post('oublier',{id:L.id}).catch(()=>{});await s?.unsubscribe().catch(()=>{});await ranger(null).catch(()=>{});L=K=null;sale={};tps={};etat='';for(const k of['lien','lien.sale','lien.tps'])localStorage.removeItem('alfred.'+k)},
  /* notifications */
  possible:()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window,
  actif:()=>!!L&&lire('lien.notif',false)&&window.Notification?.permission==='granted',
  async activer(qui){if(!Z.possible())throw Error('Ajoutez d’abord Alfred à l’écran d’accueil, puis ouvrez-le depuis son icône.');if(await Notification.requestPermission()!=='granted')throw Error('Notifications refusées. Autorisez-les dans Réglages iPhone, Notifications, Alfred.');
    await ranger((await cles()).aes);const r=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;const k=(await post('cle')).cle,s=await r.pushManager.getSubscription()||await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:db64(k)});
    await post('appareil',{id:L.id,qui,abonnement:s.toJSON()});ecrire('lien.notif',true);ecrire('lien.qui',qui)},
  async renouveler(qui){if(!Z.actif())return;const s=await abo();if(!s)return Z.activer(qui).catch(()=>{});if(lire('lien.qui','')!==qui||Date.now()-lire('lien.quand',0)>864e5){await post('appareil',{id:L.id,qui,abonnement:s.toJSON()}).then(()=>{ecrire('lien.qui',qui);ecrire('lien.quand',Date.now())},()=>{})}},
  async couper(){const s=await abo();await post('oublier',{id:L.id}).catch(()=>{});await s?.unsubscribe().catch(()=>{});ecrire('lien.notif',false)},
  async prevenir(qui,o,moi){return post('prevenir',{qui,c:await ferme(o,'notif'),sauf:moi?'':L.id})},
  async programme(qui,M){if(!L)return;const s=JSON.stringify(M);if(prog[qui]===s)return;const liste=[];for(const m of M.slice(0,60))liste.push({id:await cache('n|'+m.id),a:m.a,c:await ferme({t:m.t,b:m.b,relais:m.relais},'notif')});await post('programme',{qui,liste});prog[qui]=s}};
A.surPoser=marque;
addEventListener('online',()=>bientot(200));document.addEventListener('visibilitychange',()=>{if(!document.hidden)bientot(150)});
setInterval(()=>{if(L&&!document.hidden&&navigator.onLine!==false&&etat!=='refuse')synchro()},5000);
if(L)bientot(400);
})();
