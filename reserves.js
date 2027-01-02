/* Garde-manger. Chaque achat reste un lot indépendant, même si les noms coïncident. */
window.installerReserves = function(ctx) {
  const {S, QUI, SLOT, slug, slugL, iso, plus, uid, all, write, toast, esc, euro, fmt,
    meal, portion, portionsRepas, lect, estEnf, interdit, saison, dater} = ctx;
  const jour = () => iso(plus(0));
  const ensemble=ctx.ensemble||(action=>action());
  const arrondi = n => Math.round(n * 1000) / 1000;
  const dateValide = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) && iso(new Date(d+'T12:00'))===d;
  const pluriel = (n, mot) => n+' '+mot+(n>1?'s':'');
  const nom = v => String(v??'').trim().slice(0,90);
  const cle = (d,sl,q) => [d,sl,sl==='soir'?'famille':q].join('_');
  const normalise = v => slugL(v).split('-').map(t=>t.replace(/s$/,'')).join('-');
  let dernier, index;
  function ingredient(v) {
    if (ctx.ING !== dernier) {
      dernier = ctx.ING;
      index = new Map(Object.entries(dernier).map(([i,g])=>[normalise(g.nom),i]));
      for(const [k,v] of Object.entries({
        chick:['blanc de poulet','filet de poulet','escalope de poulet'],
        turkey:['filet de dinde','blanc de dinde','escalope de dinde'],
        bo:['steak haché de bœuf','bœuf haché'], egg:['œuf de poule'],
        rice:['riz blanc','riz basmati','riz long'], oat:['flocons d’avoine'],
        milk:['lait demi-écrémé','lait entier','lait UHT'],
        pot:['pomme de terre'], pasta:['pâtes spaghetti'], cheese:['emmental râpé'],
        yog:['yaourt nature non sucré'], comp:['compote pomme banane sans sucre ajouté']
      })) if(dernier[k])v.forEach(x=>index.set(normalise(x),k));
    }
    return index.get(normalise(v));
  }

  /* Pas de conversion d'une quantité ambiguë (p. ex. « un sachet ») en stock certain. */
  function quantite(i,texte) {
    const g=ctx.ING[i];
    if(!g)return null;
    const s=String(texte??'').toLowerCase().trim().replace(/^besoin de .+, prendre /,'').replace(/,/g,'.').replace(/[×*]/g,'x')
      .replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
    const m=s.match(/^(?:(\d{1,4})\s*x\s*)?(\d+(?:\.\d+)?)\s*([a-z]+)?(?:\s+egouttes?)?$/);
    if(!m)return null;
    const u=(m[3]||'').replace(/s$/,'');
    const facteur=({g:{g:1,gr:1,gramme:1,kg:1000,kilo:1000,kilogramme:1000},
      ml:{ml:1,cl:10,dl:100,l:1000,litre:1000,millilitre:1},
      'pièce':{'':1,piece:1,unite:1,pc:1,[normalise(g.nom)]:1},
      gourde:{'':1,gourde:1,unite:1}})[g.u]?.[u];
    const v=arrondi((Number(m[1]??1))*Number(m[2])*facteur);
    return v>0&&v<=1e7?v:null;
  }
  function lot(l) {
    const i=ingredient(l.nom);
    const invalide=l.peremption&&!dateValide(l.peremption);
    return {...l,i,peremption:invalide?'':l.peremption,valeur:invalide?null:quantite(i,l.qte),expire:dateValide(l.peremption)&&l.peremption<jour()};
  }
  // Les appels de classement des recettes partagent le même état des lots.
  let stock,cache=[],quand,catalogue;
  const quantites=new Map();
  function lots(){
    const d=jour();
    if(stock===S.stock&&catalogue===ctx.ING&&quand===d&&cache.length===stock.size&&
      cache.every(l=>stock.get(l.id)===l.source))return cache;
    stock=S.stock;catalogue=ctx.ING;quand=d;quantites.clear();
    cache=all('stock').map(l=>({...lot(l),source:stock.get(l.id)}))
      .sort((a,b)=>(a.peremption||'9').localeCompare(b.peremption||'9')||a.id.localeCompare(b.id));
    return cache;
  }
  const alertes=(j=3)=>lots().filter(l=>dateValide(l.peremption)&&l.peremption<=iso(plus(j))).map(({source,...l})=>l);
  const utilisable=(l,d)=>l.valeur>0&&(!l.peremption||(dateValide(l.peremption)&&l.peremption>=d));
  function disponibilites(d){
    const L=lots();
    if(quantites.has(d))return quantites.get(d);
    const disponible={};
    for(const l of L)if(utilisable(l,d))disponible[l.i]=arrondi((disponible[l.i]||0)+l.valeur);
    quantites.set(d,disponible);
    return disponible;
  }
  const dispo=(i,d=jour())=>disponibilites(d)[i]||0;
  function manquants(o,d=jour()){
    const disponible=disponibilites(d);
    return Object.entries(o||{}).filter(([i,v])=>v>(disponible[i]||0)+1e-6).length;
  }
  function prepare(d,sl,q='famille',rid) {
    if(q==='famille' && sl!=='soir'){
      const personnes=Object.keys(QUI).filter(p=>{const m=meal(d,sl,p);return m?.rid&&(!rid||m.rid===rid)});
      return personnes.length>0&&personnes.every(p=>prepare(d,sl,p,rid));
    }
    const p=S.preparations.get(cle(d,sl,q));
    const r=rid||meal(d,sl,q)?.rid;
    return !!p&&p.rid===r;
  }
  const total=(o,v)=>{for(const [i,n] of Object.entries(v||{}))o[i]=arrondi((o[i]||0)+n);return o};
  function prevus(j,rid) {
    const L=[];
    for(let n=0;n<j;n++){
      const d=iso(plus(n));
      for(const sl of Object.keys(SLOT)){
        for(const q of sl==='soir'?['famille']:Object.keys(QUI)){
          const m=meal(d,sl,q),r=ctx.byId[m?.rid];
          if(!r||(rid&&r.id!==rid)||prepare(d,sl,q,r.id))continue;
          const convives=q==='famille'?Object.keys(QUI).filter(k=>!Array.isArray(m.convives)||m.convives.includes(k)):[q];
          const o={};
          for(const k of convives)total(o,portionsRepas(r,d,sl,k));
          // La part de sauce déjà préparée a donné lieu à son propre retrait.
          if(sl==='soir'&&ctx.base)Object.assign(o,ctx.base.ajuster(r,d,o));
          if(Object.keys(o).length)L.push({date:d,moment:sl,qui:q,rid:r.id,convives,o});
        }
      }
    }
    return L;
  }

  /* Simulation chronologique. Les lots les plus proches de leur date passent en premier. */
  function simuler(repas,maintenant=false) {
    const L=lots().map(l=>({...l})),manque={},retraits=Object.create(null),inconnus=new Set();
    for(const {date,o} of repas){
      for(const [i,q] of Object.entries(o)){
        let besoin=q;
        for(const l of L) {
          if(l.i!==i||besoin<=0)continue;
          if(l.valeur===null&&!l.expire)inconnus.add(i);
          if(!utilisable(l,maintenant?jour():date))continue;
          const v=Math.min(l.valeur,besoin);
          l.valeur=arrondi(l.valeur-v);
          besoin=arrondi(besoin-v);
          retraits[l.id]=arrondi((retraits[l.id]||0)+v);
        }
        if(besoin>0)manque[i]=arrondi((manque[i]||0)+besoin);
      }
    }
    return {manque,retraits,inconnus};
  }
  const formatStock=(i,v)=>String(arrondi(v)).replace('.',',')+' '+ctx.ING[i].u+
    (v>=2&&['pièce','gourde'].includes(ctx.ING[i].u)?'s':'');
  function article(i,q,incertain=false) {
    const g=ctx.ING[i],n=Math.ceil(q/g.sz-1e-9);
    const achat=g.v?Math.ceil(q):g.u==='pièce'?Math.round(n*g.sz):arrondi(n*g.sz);
    const prix=g.v?achat*g.px/g.sz:n*g.px;
    const paquet=g.sz>1&&!g.v?', prendre '+n+' × '+g.l:'';
    return {nom:g.nom,rayon:g.g,prix:Math.round(prix*100)/100,achat:formatStock(i,achat),
      qte:(incertain?'Stock à vérifier · ':'')+'Manque '+fmt(i,g.sz===1||g.v?Math.ceil(q):q)+paquet,fait:false};
  }
  function calcCourses(j=7,cr=write) {
    j=Math.min(14,Math.max(1,Math.floor(+j||7)));
    if(!Object.keys(ctx.ING).length)return {articles:0,total:0,erreur:'Catalogue en cours de chargement'};
    const R=prevus(j),{manque,retraits,inconnus}=simuler(ctx.base?ctx.base.pourCourses(R):R),keep=new Set();
    const manuels=new Set(all('courses').filter(c=>!c.auto).map(c=>ingredient(c.nom)));
    let prix=0,n=0;
    for(const [i,q] of Object.entries(manque)){
      const a=article(i,q,inconnus.has(i)),k=slug(a.nom),ancien=S.courses.get(k);
      if(manuels.has(i)||(ancien&&!ancien.auto))continue;
      keep.add(k);
      const v={...a,auto:true,jours:j,fait:!!ancien?.fait&&ancien.qte===a.qte};
      if(!v.fait){prix+=a.prix;n++}
      if(JSON.stringify(v)!==JSON.stringify(ancien))cr('courses',k,v);
    }
    for(const [k,v] of [...S.courses])if(v.auto&&!keep.has(k))cr('courses',k,null);
    return {articles:n,total:Math.round(prix*100)/100,
      deja_en_reserve:[...new Set(Object.keys(retraits).map(k=>S.stock.get(k)?.nom))],
      quantites_a_verifier:[...inconnus].map(i=>ctx.ING[i].nom)};
  }
  function actualiser(cr=write){
    const a=all('courses').find(c=>c.auto);
    if(a)calcCourses(a.jours||7,cr);
  }
  function acheter(o,d=(ctx.panel==='fiche'&&ctx.dateFiche)||jour()) {
    const {manque,inconnus}=simuler([{date:d,o}]);
    let n=0;
    for(const [i,v] of Object.entries(manque)){
      const a=article(i,v,inconnus.has(i)),k=slug(a.nom);
      if(S.courses.has(k)||all('courses').some(c=>ingredient(c.nom)===i))continue;
      write('courses',k,a);n++;
    }
    return n;
  }
  function stocker(e,cr=write,ajout=false) {
    if(!nom(e.nom))return;
    const i=ingredient(e.nom),label=i?ctx.ING[i].nom:nom(e.nom),id=slug(label);
    const d=dateValide(e.peremption)?e.peremption:'',qte=nom(e.qte);
    const old=S.stock.get(id);
    // Un achat s’ajoute toujours. Un inventaire met à jour le lot principal.
    const distinct=old&&(ajout||normalise(old.nom)!==normalise(label)||(d&&old.peremption&&d!==old.peremption));
    const v={nom:label,qte:qte||(!distinct&&old?.qte)||'',peremption:d||(!distinct&&old?.peremption)||''};
    cr('stock',distinct?id+'-'+uid():id,v);
  }
  function ticket(e,cr,achat) {
    stocker(e,cr,achat);
    if(achat){
      const i=ingredient(e.nom);
      for(const k of new Set([slug(e.nom),...(i?[slug(ctx.ING[i].nom)]:[])])){
        const c=S.courses.get(k);
        if(c&&!c.auto)cr('courses',k,null);
      }
    }
  }
  function ranger() {
    const L=all('courses').filter(c=>c.fait);
    if(!L.length)return toast('Cochez les produits achetés.');
    for(const a of L){
      stocker({nom:a.nom,qte:a.achat||(!a.auto?a.qte:'')},write,true);
      write('courses',a.id,null);
    }
    actualiser();
    toast(pluriel(L.length,'produit')+' en réserve.');
  }
  function bilan() {
    const d=plus(0),j=iso(d),lun=iso(plus(-((d.getDay()+6)%7))),debut=iso(plus(-27));
    const dep=(S.reglages.get('depenses')?.L||[]).filter(x=>dateValide(x?.d)&&x.d<=j&&Number.isFinite(+x.m)&&+x.m>0);
    const depuis=s=>dep.filter(x=>x.d>=s).reduce((a,x)=>a+Number(x.m),0);
    const mois=depuis(j.slice(0,7)),semaine=depuis(lun),jours=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    // Si l’historique est trop court, projection indicative à partir du menu des sept prochains jours.
    const ancien=dep.some(x=>x.d>=debut&&x.d<=iso(plus(-7)));
    const R=prevus(7),menu=R.reduce((a,{o})=>a+Object.entries(o).reduce((v,[i,q])=>v+q*ctx.ING[i].px/ctx.ING[i].sz,0),0);
    const nb=Math.min(28,Math.max(1,...dep.filter(x=>x.d>=debut).map(x=>1+Math.round((new Date(j+'T12:00')-new Date(x.d+'T12:00'))/864e5))));
    const rythme=ancien?depuis(debut)/nb:menu/7;
    const projete=rythme?mois+rythme*(jours-d.getDate()):null;
    return {mois,semaine,projete,base:ancien?'Selon les '+nb+' derniers jours':'Selon les repas prévus sur 7 jours',dep};
  }
  /* Les formulaires vivent hors de la feuille qui se redessine lors de la synchronisation. */
  function ouvrir(titre,contenu,action,valider) {
    if(estEnf())return;
    const d=document.createElement('dialog');
    d.id='reserveDialogue';d.setAttribute('aria-labelledby','reserveTitre');
    d.innerHTML=`<form><header><h2 id="reserveTitre">${esc(titre)}</h2><button class="rond" type="button" aria-label="Fermer">×</button></header>
      <section>${contenu}</section><footer><p role="alert" hidden></p><button class="solid" type="submit">${esc(action)}</button></footer></form>`;
    document.body.append(d);
    const f=d.querySelector('form'),err=d.querySelector('[role=alert]');
    d.querySelector('.rond').onclick=()=>d.close();
    d.onkeydown=e=>e.stopPropagation();
    d.onclose=()=>d.remove();
    f.onsubmit=e=>{
      e.preventDefault();
      if(estEnf())return d.close();
      const erreur=valider(f);
      if(erreur){err.hidden=false;err.textContent=erreur;return}
      d.close();
    };
    d.showModal();
    return f;
  }
  function edition(id='') {
    const ancien=S.stock.get(id);
    const f=ouvrir(ancien?'Modifier le produit':'Ajouter un produit',
      `<label>Produit<input required name="produit" maxlength="70" list="catalogueStock" placeholder="Ex. Riz" value="${esc(ancien?.nom)}"></label>
       <datalist id="catalogueStock">${Object.values(ctx.ING).map(g=>`<option value="${esc(g.nom)}"></option>`).join('')}</datalist>
       <label>Quantité avec unité<input name="qte" maxlength="48" placeholder="Ex. 250 g, 1,5 L ou 6 pièces" value="${esc(ancien?.qte)}"></label>
       <p id="aideStock" aria-live="polite"></p>
       <label>Date limite, si indiquée<input name="date" type="date" value="${esc(ancien?.peremption)}"></label>`,
      'Enregistrer',f=>{
        if(ancien&&S.stock.get(id)!==ancien&&JSON.stringify(S.stock.get(id))!==JSON.stringify(ancien))return 'Ce lot a été modifié. Fermez et rouvrez sa fiche.';
        const e={nom:nom(f.produit.value),qte:nom(f.qte.value),peremption:f.date.value};
        if(!e.nom)return 'Précisez le produit.';
        if(e.peremption&&!dateValide(e.peremption))return 'Vérifiez la date.';
        if(id)write('stock',id,e);else stocker(e,write,true);
        actualiser();toast('Réserves mises à jour.');
      });
    if(!f)return;
    const aide=()=>{
      const i=ingredient(f.produit.value),n=quantite(i,f.qte.value);
      f.querySelector('#aideStock').textContent=!i?'Pour ajuster les courses, choisissez un produit du catalogue.':n?
        fmt(i,n)+' de '+ctx.ING[i].nom.toLowerCase()+' seront pris en compte.':
        'Unité attendue en '+ctx.ING[i].u+'. Sans quantité reconnue, le produit reste à vérifier.';
    };
    f.oninput=aide;aide();
  }
  function ajouterDepense(i=-1){
    const old=S.reglages.get('depenses'),liste=old?.L||[],v=liste[i];
    if(i>=0&&!v)return;
    const save=(L,retire=false)=>{
      const dep={...old,L:L.slice(-200)};
      write('reglages','depenses',dep);
      toast(retire?'Montant supprimé.':'Dépense enregistrée.',()=>{
        if(JSON.stringify(S.reglages.get('depenses'))===JSON.stringify(dep))write('reglages','depenses',old||null);
      });
    };
    const f=ouvrir(v?'Corriger le ticket':'Montant des courses',
      `<label>Montant payé en euros<input name="montant" required inputmode="decimal" placeholder="24,90" value="${esc(v?String(v.m).replace('.',','):'')}"></label>
      <label>Date du ticket<input name="date" type="date" required max="${jour()}" value="${esc(v?.d||jour())}"></label>
      <p>${v?'Le stock ne changera pas.':'Les dépenses saisies restent sur cet appareil.'}</p>
      ${v?'<button class="reserveSuppr" type="button">Supprimer ce montant</button>':''}`,'Enregistrer',f=>{
        const montant=f.montant.value.trim().replace(',','.'),m=Number(montant),d=f.date.value;
        if(!/^\d{1,5}(\.\d{1,2})?$/.test(montant)||m<.01||!dateValide(d)||d>jour())return 'Vérifiez le montant et la date.';
        if(JSON.stringify(old)!==JSON.stringify(S.reglages.get('depenses')))return 'Les dépenses ont changé. Rouvrez ce formulaire.';
        const L=liste.slice(),item={d,m:Math.round(m*100)/100};
        if(v)L[i]={...v,...item};else L.push(item);
        save(L);
      });
    if(v&&f)f.querySelector('.reserveSuppr').onclick=()=>{
      if(!estEnf()&&JSON.stringify(old)===JSON.stringify(S.reglages.get('depenses')))save(liste.filter((_,k)=>k!==i),true);
      f.closest('dialog').close();
    };
  }
  function historique(dep){
    if(!dep.length||estEnf())return '';
    const liste=S.reglages.get('depenses').L;
    const L=dep.slice().reverse().sort((a,b)=>b.d.localeCompare(a.d));
    const ligne=e=>`<button data-res="depense" data-id="${liste.indexOf(e)}"><span>${esc(new Date(e.d+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'}))}</span><b>${euro(e.m)}</b></button>`;
    return `<details class="reserveHistorique"><summary>Voir ou corriger les montants</summary>${L.map(ligne).join('')}</details>`;
  }
  function budget(){
    const b=bilan(),bud=Number(S.reglages.get('budget')?.montant)||0;
    const grille=Object.entries({'Cette semaine':euro(b.semaine),'Ce mois-ci':euro(b.mois)}).map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('');
    return `<section class="reserveCarte">
      <div class="reserveChiffres">${grille}</div>
      ${bud?`<p>${euro(Math.abs(bud-b.semaine))} ${b.semaine>bud?'au-delà du budget':'disponibles cette semaine'}</p>`:''}
      ${b.projete!==null?`<p>Fin du mois estimée à <strong>${euro(b.projete)}</strong><small>${b.base}. Estimation partielle selon vos saisies.</small></p>`:''}
      <small>Dépenses enregistrées sur ce téléphone.</small>
      ${estEnf()?'':'<div class="reserveOutils"><button data-res="ticket">Lire un ticket</button><button data-res="montant">Saisir le montant</button></div>'}
      ${historique(b.dep)}
    </section>`;
  }
  function suggestions(){
    const L=lots().filter(l=>utilisable(l,jour())),bientot=iso(plus(3));
    if(!L.length)return '';
    const convives=Object.keys(QUI);
    const X=ctx.CAT.filter(r=>r.k==='plat'&&saison(r)&&!interdit(r,'')&&!convives.some(q=>r.sans?.includes(q))).map(r=>{
      const o=portion(r,'famille'),A=L.filter(l=>o[l.i]),n=new Set(A.map(l=>l.i)).size;
      const urgent=A.find(l=>l.peremption&&l.peremption<=bientot);
      const avis=n&&ctx.memoire?ctx.memoire.score(r,convives):0;
      return {r,n,urgent,avis,refus:n&&!!ctx.deplait?.(r,''),nb:n?manquants(o):0};
    }).filter(e=>e.n).sort((a,b)=>Number(a.refus)-Number(b.refus)||
      Number(!!b.urgent)-Number(!!a.urgent)||a.nb-b.nb||b.avis-a.avis||b.n-a.n||a.r.tot-b.r.tot).slice(0,2);
    return X.length?`<h3>Avec vos réserves</h3><div class="groupe">${X.map(({r,urgent,nb})=>
      `<button data-res="recette" data-id="${esc(r.id)}"><img width="58" height="58" class="reserveImage" src="photos/${esc(r.ph)}" alt=""><span>${esc(r.titre)}<small>${urgent?'À utiliser · '+esc(urgent.nom)+' · ':''}${nb?pluriel(nb,'ingrédient')+' à compléter':'Quantités du menu disponibles'}</small></span></button>`).join('')}</div>`:'';
  }
  function vue(){
    const L=lots(),bientot=iso(plus(3));
    const bloc=(titre,X)=>!X.length?'':`<h3>${titre}</h3><ul>${X.map(l=>
      `<li><button class="t" data-res="modifier" data-id="${esc(l.id)}">${esc(l.nom)}
       <small>${esc(l.qte||'Quantité à préciser')}${l.peremption?' · '+esc(dater(l.peremption)):''}${l.valeur===null&&l.qte?' · À vérifier':''}</small></button>
       <button class="x" data-res="retirer" data-id="${esc(l.id)}" aria-label="Retirer ${esc(l.nom)}">Retirer</button></li>`).join('')}</ul>`;
    return `<div class="reserveOutils"><button class="solid" data-res="ajouter">Ajouter un produit</button><button class="soft" data-res="ticket">Lire un ticket</button></div>
      <p class="reserveInfo">${L.length?'Touchez un produit pour corriger sa quantité ou sa date.':'Précisez les quantités disponibles. Alfred les déduira de vos courses.'}</p>`+
      bloc('Date passée · hors calcul',L.filter(l=>l.expire))+
      bloc('À utiliser bientôt',L.filter(l=>!l.expire&&l.peremption&&l.peremption<=bientot))+
      suggestions()+bloc('Autres produits',L.filter(l=>!l.peremption||l.peremption>bientot))+
      (L.length?'<div class="acts"><button class="soft" data-ask="Que puis-je cuisiner avec ce que nous avons en réserve ?">Que cuisiner avec ça ?</button></div>':'');
  }

  /* Toujours prévisualiser le repas et les retraits. Confirmer deux fois ne déduit rien de plus. */
  function choix(r){
    const R=prevus(8,r.id);
    if(R.length){
      const f=ctx.partIndividuelle;
      const priorite=h=>h.date!==ctx.dateFiche?0:f?.id===r.id?h.qui===f.q&&h.moment===f.sl?2:1:h.moment==='soir'?2:1;
      return ctx.dateFiche?R.sort((a,b)=>priorite(b)-priorite(a)):R;
    }
    const d=jour(),q=r.k==='plat'?'famille':r.k.endsWith('enfant')?Object.keys(QUI)[2]:lect();
    if(all('preparations').some(p=>p.rid===r.id&&(p.date===d||iso(new Date(p.t))===d)))return [];
    return [{date:d,moment:'libre',qui:q,rid:r.id,convives:q==='famille'?Object.keys(QUI):[q],o:portion(r,q)}];
  }
  const marque=e=>e.moment==='libre'?[e.date,'libre',e.rid].join('_'):cle(e.date,e.moment,e.qui);
  function plan(R) {
    const {retraits,manque}=simuler(R,true),modifs=[],affiche={};
    for(const [id,q] of Object.entries(retraits)){
      const old=S.stock.get(id),l=lot(old),reste=arrondi(l.valeur-q);
      modifs.push({id,old,v:reste>0?{...old,qte:formatStock(l.i,reste)}:null});
      affiche[l.i]=arrondi((affiche[l.i]||0)+q);
    }
    return {modifs,affiche,manque};
  }
  function confirmer(r) {
    if(!r||estEnf())return;
    const R=choix(r);
    if(!R.length)return toast('Préparation déjà confirmée.');
    const libre=R[0].moment==='libre';
    const f=ouvrir('Repas préparé',`<strong>${esc(r.titre)}</strong>
      ${libre?'<p>Hors menu · '+esc(R[0].convives.map(k=>QUI[k]).join(', '))+'</p>':
        '<p>Choisissez les portions que vous avez préparées.</p>'+R.map((e,j)=>
          `<label class="reservePart"><input type="checkbox" name="part" value="${j}" ${j===0?'checked':''}><span>${esc(dater(e.date))} · ${SLOT[e.moment]}<small>${esc(e.convives.map(k=>QUI[k]).join(', '))}</small></span></label>`).join('')}
      <div id="reserveApercu" aria-live="polite"></div>`,'Confirmer la préparation',f=>{
        const L=selection();
        if(!L.length)return 'Sélectionnez un repas.';
        const actuels=choix(r);
        if(L.some(a=>!actuels.some(b=>JSON.stringify(a)===JSON.stringify(b)))||JSON.stringify(plan(L))!==signature)
          return 'Le menu ou les réserves ont changé. Fermez puis rouvrez pour vérifier.';
        const {modifs}=plan(L),t=Date.now(),lot=uid();
        const repas=L.map(({o,...e})=>({...e,t,lot}));
        const avant=L.map(e=>S.preparations.get(marque(e))||null);
        ensemble(()=>{
          for(const m of modifs)write('stock',m.id,m.v);
          for(const e of repas)write('preparations',marque(e),e);
          actualiser();
        });
        toast('Repas confirmé.',()=>{
          if(modifs.some(m=>JSON.stringify(S.stock.get(m.id)||null)!==JSON.stringify(m.v))||
             repas.some(e=>S.preparations.get(marque(e))?.lot!==lot))return;
          ensemble(()=>{
            for(const m of modifs)write('stock',m.id,m.old);
            repas.forEach((e,i)=>write('preparations',marque(e),avant[i]));
            actualiser();
          });
        });
        window.dispatchEvent(new CustomEvent('alfred-prepare',{detail:{rid:r.id,repas}}));
      });
    if(!f)return;
    let signature='';
    const selection=()=>libre?R:[...f.querySelectorAll('input:checked')].map(e=>R[+e.value]);
    const apercu=()=>{
      const L=selection(),detail=plan(L);
      signature=JSON.stringify(detail);
      const ligne=(i,q)=>`<li><span>${esc(ctx.ING[i].nom)}</span><b>− ${esc(fmt(i,q))}</b></li>`;
      const retraits=Object.entries(detail.affiche),manque=Object.keys(detail.manque);
      f.querySelector('button[type=submit]').disabled=!L.length;
      f.querySelector('#reserveApercu').innerHTML=!L.length?'':
        (retraits.length?`<h3>À déduire des réserves</h3><ul>${retraits.map(([i,q])=>ligne(i,q)).join('')}</ul>`:'<p>Aucun retrait. Les quantités disponibles ne sont pas renseignées pour ce plat.</p>')+
        (manque.length&&retraits.length?`<p>Quantité inconnue ou insuffisante pour ces produits · ${esc(manque.map(i=>ctx.ING[i].nom).join(', '))}.</p>`:'')+
        '<p>Le calcul des courses ignorera les portions confirmées.</p>';
    };
    f.onchange=apercu;apercu();
  }

  function clic(b) {
    const action=b.dataset.res,id=b.dataset.id;
    if(!action)return false;
    if(estEnf()){toast('Demande à un adulte.');return true}
    if(action==='ajouter')edition();
    if(action==='modifier')edition(id);
    if(action==='retirer'){
      const old=S.stock.get(id);
      if(old){write('stock',id,null);actualiser();toast('Produit retiré.',()=>{write('stock',id,old);actualiser()})}
    }
    if(action==='ticket')document.getElementById('photoBtn').click();
    if(action==='montant')ajouterDepense();
    if(action==='depense')ajouterDepense(Number(id));
    if(action==='prepare')confirmer(ctx.byId[id]);
    return true;
  }
  const groupe=f=>(...args)=>ensemble(()=>f(...args));
  return {dispo,alertes,manquants,prepare,calcCourses:groupe(calcCourses),acheter:groupe(acheter),bilan,confirmer,vue,budget,
    ranger:groupe(ranger),clic,stocker,ticket,actualiser,quantite,ingredient,edition,plan,
    lotsIngredient:i=>lots().filter(l=>l.i===i).map(({source,...l})=>l)};
};
