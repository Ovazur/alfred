/* Journal distinct de la base du foyer et de la sauvegarde commune.
   Le secret et les données déchiffrées n'existent que le temps de l'ouverture. */
window.coffreRythme=function(){
  'use strict';
  const enc=new TextEncoder(), bytes=n=>crypto.getRandomValues(new Uint8Array(n));
  const b64=raw=>{
    let s='';const b=new Uint8Array(raw);
    for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));
    return btoa(s);
  };
  const decode=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  let db, file=Promise.resolve();
  function connect(){
    return db||(db=new Promise((ok,no)=>{
      const req=indexedDB.open('alfred-prive',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('documents');
      req.onerror=req.onblocked=()=>no(Error('Base privée inaccessible'));
      req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();db=null};ok(req.result)};
    }).catch(e=>{db=null;throw e}));
  }
  async function trans(q,update){
    const base=await connect();
    return new Promise((ok,no)=>{
      const tx=base.transaction('documents',update?'readwrite':'readonly'),store=tx.objectStore('documents');
      const req=store.get(q);
      req.onsuccess=()=>{if(update)try{const next=update(req.result);next?store.put(next,q):store.delete(q)}catch(e){tx.abort();no(e)}};
      tx.oncomplete=()=>ok(req.result);
      tx.onabort=tx.onerror=()=>no(Error('Enregistrement impossible'));
    });
  }
  async function derive(pass,salt){
    const key=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,hash:'SHA-256',iterations:600000},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function lire(q){await file;return trans(q)}
  async function ouvrir(q,pass,doc){
    const salt=doc?decode(doc.salt):bytes(16),key=await derive(pass,salt);
    let data={days:{},prefs:{}};
    if(doc){
      if(doc.v!==1)throw Error('Version inconnue');
      const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(doc.iv),additionalData:enc.encode(q)},key,decode(doc.box));
      data=JSON.parse(new TextDecoder().decode(raw));
    }
    const session={q,key,salt:b64(salt),iv:doc?.iv};
    return {data,session};
  }
  function sauve(session,data){
    // Capturer la valeur validée avant que l'écran ou le profil ne change.
    const msg=data&&enc.encode(JSON.stringify(data));
    const action=file.then(async()=>{
      const iv=bytes(12),{q,key,salt}=session;
      const next=msg?{v:1,salt,iv:b64(iv),box:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(q)},key,msg))}:null;
      await trans(q,old=>{
        if(old?.iv!==session.iv)throw Error('conflit');
        return next;
      });
      session.iv=next?.iv;
    });
    file=action.catch(()=>{});
    return action;
  }
  return {lire,ouvrir,sauve};
};
/* Les jours civils sont comparés en UTC pour ne pas déplacer les dates lors du
   changement d'heure. Les dates affichées sont celles du calendrier de l'appareil. */
window.datesRythme=(()=>{
  const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
  const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
  const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&shift(d,0)===d;
  const starts=(days,now)=>Object.keys(days).filter(d=>days[d]?.start===true&&valid(d)&&d<=now).sort();
  const forecast=(dates,prefs,today)=>{
    const history=dates.slice(-7),last=history.at(-1),lengths=history.slice(1).map((d,i)=>diff(d,history[i]));
    const out={last,lengths,day:last?diff(today,last)+1:null};
    const stop=reason=>({...out,reason});
    if(prefs.pause)return stop('Prévisions en pause. Le journal reste disponible.');
    if(lengths.length<2)return stop('Trois débuts de règles sont nécessaires pour une première estimation.');
    const low=Math.min(...lengths),high=Math.max(...lengths);
    // Filtres de prudence pour le produit, pas des seuils diagnostiques.
    if(low<21||high>35||high-low>7)return stop('Les dates varient trop ou il manque des cycles. Vérifiez le calendrier.');
    const start=shift(last,low-(low===high?1:0)),end=shift(last,high+(low===high?1:0));
    if(end<today)return stop('La période estimée est passée. Ajoutez vos règles quand elles commencent.');
    // Fenêtre approximative élargie à la variabilité des durées observées.
    return {...out,start,end,...(prefs.fertile?{first:shift(start,-19),final:shift(end,-14)}:{})};
  };
  return {valid,diff,shift,starts,forecast};
})();
