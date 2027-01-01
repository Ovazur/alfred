/* Notifications d'Alfred : le texte arrive chiffré et n'est lu que sur ce téléphone */
const cle=()=>new Promise((ok,ko)=>{const r=indexedDB.open('alfred-lien',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ko(r.error);r.onsuccess=()=>{const q=r.result.transaction('k').objectStore('k').get('aes');q.onsuccess=()=>{ok(q.result);r.result.close()};q.onerror=()=>ko(q.error)}});
const lis=async s=>{const u=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12),additionalData:new TextEncoder().encode('notif')},await cle(),u.slice(12))))};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>e.waitUntil((async()=>{let m={t:'Alfred',b:'Ouvrez Alfred, il a quelque chose pour vous.'};try{m=await lis(e.data.text())}catch{}await self.registration.showNotification(m.t,{body:m.b,icon:'icone-180.png?v=3',lang:'fr'})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>L[0]?L[0].focus():self.clients.openWindow('./')))});
