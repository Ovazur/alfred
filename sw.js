/* Notifications d'Alfred : le texte arrive chiffré et n'est lu que sur ce téléphone */
const cle=()=>new Promise((ok,ko)=>{const r=indexedDB.open('alfred-lien',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ko(r.error);r.onsuccess=()=>{const q=r.result.transaction('k').objectStore('k').get('aes');q.onsuccess=()=>{ok(q.result);r.result.close()};q.onerror=()=>ko(q.error)}});
const lis=async s=>{const u=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12),additionalData:new TextEncoder().encode('notif')},await cle(),u.slice(12))))};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const refRelais=s=>typeof s==='string'&&/^[a-z0-9]{6,45}$/i.test(s)?s:'';
self.addEventListener('push',e=>e.waitUntil((async()=>{
  let m={t:'Alfred',b:'Ouvrez Alfred, il a quelque chose pour vous.'};
  try{m=await lis(e.data.text())}catch{}
  await self.registration.showNotification(m.t,{body:m.b,icon:'icone-180.png?v=3',lang:'fr',data:{relais:refRelais(m.relais)}});
})()));
self.addEventListener('notificationclick',e=>{
  const relais=refRelais(e.notification.data?.relais);
  e.notification.close();
  e.waitUntil((async()=>{
    const base=self.registration.scope;
    const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=pages.find(x=>x.url.split(/[?#]/)[0]===base||x.url.split(/[?#]/)[0]===base+'index.html');
    if(client){
      await client.focus();
      if(relais)client.postMessage({type:'alfred-relais',relais});
      return;
    }
    await self.clients.openWindow(base+(relais?'#relais='+relais:''));
  })());
});
