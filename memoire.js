/* Les retours et les souvenirs personnels sont séparés des collections du foyer.
   Seuls les souvenirs pour lesquels l'adulte a coché l'option entrent dans le dialogue. */
window.installerMemoire=ctx=>{
  'use strict';
  const {$,S,QUI,lect,estEnf,all,write,uid,esc,iso,hor,meal,show,paint,toast,oublierFil}=ctx;
  const personnes=Object.keys(QUI),enfant=personnes[2];
  const actif=()=>!estEnf()&&ctx.cfg.nom&&(ctx.cfg.nom===QUI[lect()]||ctx.profilId?.(ctx.cfg.nom)===lect())?lect():'';
  const jour=()=>iso(new Date());
  const cle=p=>'alfred.memoire.v1.'+JSON.stringify([...personnes,p]);
  const vide=()=>({avis:[],souvenirs:[],actif:false,rappel:false});
  let profil='',local=vide(),illisible=false,avis=null,edition=null,propositions=[],precedent='memoire',prepare=null,effacement='';
  let pistes=null;
  function recharger(){
    pistes=null;
    profil=actif();avis=edition=prepare=null;propositions=[];effacement='';local=vide();illisible=false;
    if(!profil)return;
    try{
      const data=JSON.parse(localStorage.getItem(cle(profil)));
      if(!data)return;
      if(!Array.isArray(data.avis)||!Array.isArray(data.souvenirs))throw Error();
      local={...vide(),...data,actif:data.actif===true,rappel:data.rappel===true,
        avis:data.avis.filter(a=>a&&typeof a.rid==='string'&&a.rep),
        souvenirs:data.souvenirs.filter(s=>s&&typeof s.id==='string'&&typeof s.texte==='string')};
    }catch{illisible=true}
  }
  function dossier(){
    if(profil!==actif())recharger();
    return local;
  }
  function garder(changements){
    if(!profil||actif()!==profil||illisible)return false;
    const prochain={...local,...changements};
    try{
      if(changements===null)localStorage.removeItem(cle(profil));
      else localStorage.setItem(cle(profil),JSON.stringify(prochain));
    }catch{toast('Enregistrement impossible sur cet appareil.');return false}
    local=changements===null?vide():prochain;
    effacement='';
    return true;
  }
  window.addEventListener('storage',e=>{
    if(profil&&(!e.key||e.key===cle(profil))){recharger();oublierFil();paint(true)}
  });
  const retourDe=(r,d=dossier())=>d.avis.find(a=>a.rid===(typeof r==='string'?r:r?.id));
  const autorise=()=>dossier().actif;
  const discret=()=>S.profils.get(profil)?.rep?.proactif==='Seulement quand je demande';
  const publicDe=r=>r.k==='plat'?personnes:r.k?.endsWith('enfant')?[enfant]:personnes.slice(0,2);
  const cibles=(r,q)=>Array.isArray(q)?q.filter(p=>personnes.includes(p)):personnes.includes(q)?[q]:
    r.k!=='plat'&&!r.k?.endsWith('enfant')?[lect()]:publicDe(r);
  const textures={lisse:'Lisse',fondant:'Fondant',morceaux:'En morceaux',croquant:'Croquant',mixte:'Mixte'};
  const gouts={oui:'À refaire',essai:'Goûté',non:'Pas cette fois'};
  function score(r,q){
    if(!r||!autorise())return 0;
    const a=retourDe(r);
    if(!a)return 0;
    // Un refus prime sur les avis positifs pour une suggestion commune.
    const notes=cibles(r,q).map(p=>{
      const v=a.rep[p]||{};
      return (v.gout==='oui'?4:v.gout==='non'?-4:0)+(v.texture?.startsWith?.('-')?-2:v.texture?.startsWith?.('+')?1:0);
    });
    if(!notes.length)return 0;
    const temps=a.min>Math.max(+r.min+10,20)?1:0;
    const base=Math.max(-6,Math.min(4,(notes.some(n=>n<0)?Math.min(...notes):Math.max(...notes))-temps));
    return base>0&&datesRetenues(a)&&cibles(r,q).includes(profil)&&compatible(a)?base+1:base;
  }
  const duree=r=>autorise()&&retourDe(r)?.min||r?.min;
  const convient=(r,q=lect())=>autorise()&&q===profil&&!!profil&&retourDe(r)?.convient===true;
  function retour(){
    const d=dossier();
    if(!d.actif||!d.rappel||discret()||d.passe===jour())return null;
    const maintenant=new Date(),date=jour(),m=meal(date,'soir',profil);
    if(Array.isArray(m?.convives)&&!m.convives.includes(profil))return null;
    const heure=[m?.heure,hor(profil).soir,'19:30'].find(h=>/^([01]\d|2[0-3]):[0-5]\d$/.test(h));
    if(+maintenant<+new Date(date+'T'+heure)+30*60000)return null;
    const r=ctx.byId[m?.rid||(!m&&prepare?.date===date?prepare.rid:'')];
    return r?.k==='plat'&&retourDe(r,d)?.date!==date?r:null;
  }
  window.addEventListener('alfred-prepare',e=>{
    const {rid,repas}=e.detail||{};
    if(autorise()&&Array.isArray(repas)&&repas.some(m=>m?.date===jour()&&m.moment==='soir'&&(!Array.isArray(m.convives)||m.convives.includes(profil)))){
      prepare={date:jour(),rid};paint();
    }
  });
  function ignorer(){if(retour()&&garder({passe:jour()}))paint()}
  function contexte(){
    return dossier().souvenirs.filter(s=>s.partage===true).slice(0,30).map(s=>s.texte);
  }
  function nombre(){const d=dossier();return profil?d.avis.length+d.souvenirs.length+S.memoire.size:0}
  const verrou=()=>'<p class="void">Choisissez votre profil adulte dans les réglages pour accéder à la mémoire.</p>';
  const erreur=()=>'<p class="void">La mémoire est inaccessible. Vérifiez le stockage de cet appareil. Aucune donnée n’a été remplacée.</p>';
  const quand=d=>/^\d{4}-\d\d-\d\d$/.test(d)?new Date(d+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):'';
  const btn=(act,texte,id='',style='soft')=>`<button type="button" class="${style}" data-memo="${act}" data-mref="${esc(id)}">${esc(texte)}</button>`;
  const coche=(id,titre,v)=>`<label class="mem-check"><input type="checkbox" data-mchamp="${id}" ${v?'checked':''}><span>${esc(titre)}</span></label>`;
  const apresDiner=v=>discret()?'<p>Votre profil demande de ne rien suggérer spontanément. Le retour après le dîner est donc en pause.</p>':coche('rappel','Me proposer un retour après le dîner',v);
  const icone='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></svg>';
  const localIci=()=>`<div class="mem-ici">${icone}${esc(QUI[profil])} · Sur cet appareil</div>`;
  function resume(a){
    return [...personnes.map(p=>{
      const v=a.rep[p]||{},txt=[gouts[v.gout],libelleTexture(v.texture)].filter(Boolean);
      return txt.length?QUI[p]+' · '+txt.join(', ').toLowerCase():'';
    }),a.min?a.min+' min de préparation':'',a.convient?'Me convient les jours difficiles':'',a.decouverte?QUI[enfant]+' · '+a.decouverte:''].filter(Boolean).map(t=>`<p>${esc(t)}</p>`).join('');
  }
  function fiche(r){
    const d=dossier();
    if(!profil||!r?.id||r.id==='habituel')return '';
    const a=retourDe(r,d);
    return `<section class="mem"><h3>Après le repas</h3><div class="mem-carte">${localIci()}
      ${a?resume(a):'<p>Ce qui a plu, la texture, le temps passé en cuisine… Un seul détail suffit.</p>'}
      ${btn('ouvrir',a?'Revoir mon retour':'Donner un avis',r.id)}</div></section>`;
  }
  function ouvrir(rid){
    const d=dossier(),r=ctx.byId[rid];
    if(!profil||!r?.id)return;
    const a=retourDe(r,d);
    avis={rid,convient:!!a?.convient,min:a?.min||'',decouverte:a?.decouverte||'',rappel:d.rappel,
      rep:Object.fromEntries(publicDe(r).map(q=>[q,{gout:'',texture:'',...a?.rep[q]}]))};
    effacement='';
    precedent=['fiche','memoire','menu','recettes','bilan'].includes(ctx.panel)?ctx.panel:null;
    show('avis');
  }
  function libelleTexture(k){
    if(!k||typeof k!=='string')return '';
    const t=textures[k.slice(1)];
    return t?t+(k[0]==='+'?' apprécié':' à adapter'):'';
  }
  function parPersonne(q){
    const v=avis.rep[q],choix=['+','-'].map(signe=>`<optgroup label="${signe==='+'?'Apprécié':'À adapter'}">${Object.keys(textures).map(k=>{
      const id=signe+k;
      return `<option value="${id}" ${id===v.texture?'selected':''}>${esc(libelleTexture(id))}</option>`;
    }).join('')}</optgroup>`).join('');
    return `<fieldset class="mem-carte"><legend>${esc(QUI[q])}</legend>
      <div class="mem-gouts">${Object.entries(gouts).map(([k,t])=>`<button type="button" data-memo="gout" data-mref="${esc(q)}" data-gout="${k}" aria-pressed="${k===v.gout}">${esc(t)}</button>`).join('')}</div>
      <select aria-label="Texture pour ${esc(QUI[q])}" data-mchamp="texture" data-mref="${esc(q)}"><option value="">Texture, si utile</option>${choix}</select>
      ${q===enfant?`<label>Une découverte, à son rythme<input data-mchamp="decouverte" maxlength="160" placeholder="Par exemple, a senti le basilic" value="${esc(avis.decouverte)}"></label><p>Regarder ou sentir suffit. Aucune obligation de goûter.</p>`:''}
      ${q===profil?coche('convient','Me convient les jours difficiles',avis.convient):''}</fieldset>`;
  }
  function vueAvis(){
    const d=dossier(),r=ctx.byId[avis?.rid];
    if(!profil)return verrou();
    if(illisible)return erreur();
    if(!avis||!r)return '<p class="void">Rouvrez une recette pour donner votre avis.</p>';
    const a=retourDe(r,d);
    const ordre=[profil,...personnes.filter(p=>p!==profil)].filter(q=>avis.rep[q]);
    return `<section class="mem">${localIci()}<h2>${esc(r.titre)}</h2>
      <p>${a?'Dernier avis du '+quand(a.date)+'. Vous pouvez le mettre à jour.':'Renseignez seulement ce que vous souhaitez.'}</p>
      ${ordre.map(parPersonne).join('')}
      <label class="mem-min">Préparation réelle <input type="number" inputmode="numeric" min="1" max="720" step="1" data-mchamp="min" placeholder="${esc(r.min||'')}" value="${esc(avis.min)}"> min</label>
      ${apresDiner(avis.rappel)}
      <p>J’autorise Alfred à garder ce retour sur cet appareil pour adapter mes suggestions. Je peux le modifier ou l’effacer dans Mémoire.</p>
      <div class="mem-pied">${btn('sauverAvis',d.actif?'Enregistrer mon retour':'Autoriser et enregistrer','','solid')}</div>
      ${a?supprimer('avis',a.rid):''}</section>`;
  }
  function sauverAvis(){
    const r=ctx.byId[avis?.rid];
    if(!avis||!r)return;
    if(avis.min!==''&&(!/^\d{1,3}$/.test(avis.min)||+avis.min<1||+avis.min>720))return toast('Indiquez de 1 à 720 minutes.');
    const decouverte=avis.decouverte.trim().slice(0,160);
    if(!avis.convient&&!avis.min&&!decouverte&&!Object.values(avis.rep).some(v=>v.gout||v.texture))return toast('Ajoutez un détail ou revenez en arrière.');
    const a={rid:r.id,titre:r.titre,date:jour(),rep:avis.rep,convient:!!avis.rep[profil]&&avis.convient,min:+avis.min||null,decouverte};
    const habitude=datesRetenues(retourDe(r));
    if(habitude)a.habitude=habitude;
    if(!garder({actif:true,rappel:avis.rappel,avis:[a,...local.avis.filter(i=>i.rid!==r.id)]}))return;
    pistes=null;
    avis=null;retourEcran();toast('Retour enregistré sur cet appareil');
  }
  function retourEcran(){
    if(precedent)show(precedent);
    else ctx.hide();
  }
  function supprimer(type,id=''){
    const code=type+'/'+id;
    const titre=type==='tout'?'Effacer mes souvenirs, habitudes et retours':type==='ancien'?'Supprimer l’ancien souvenir':type==='habitude'?'Oublier cette habitude':'Supprimer';
    return effacement===code?`<div class="mem-actions">${btn('effacer','Confirmer la suppression',code,'mem-danger')+btn('annuler','Annuler')}</div>`:btn('supprimer',titre,code,'mem-danger');
  }
  function effacer(code){
    if(effacement!==code)return;
    const type=code.split('/')[0],id=code.slice(type.length+1);
    if(type==='ancien'){if(S.memoire.has(id))write('memoire',id,null)}
    else if(type==='tout'){if(!garder(null))return;recharger()}
    else if(type==='habitude'){
      const avis=local.avis.map(a=>{if(a.rid!==id)return a;const {habitude,...reste}=a;return reste});
      if(!garder({avis}))return;
    }
    else if(type==='avis'){if(!garder({avis:local.avis.filter(a=>a.rid!==id)}))return;avis=null}
    else if(type==='perso'){if(!garder({souvenirs:local.souvenirs.filter(s=>s.id!==id)}))return}
    else return;
    pistes=null;edition=null;effacement='';oublierFil();
    if(ctx.panel==='avis')retourEcran();else paint(true);
    toast('Suppression effectuée');
  }
  // Les propositions restent en mémoire vive jusqu'à validation. Elles ne sont
  // jamais rejouées sur un autre profil, ni ajoutées au contexte du dialogue.
  function proposer(liste){
    dossier();
    if(!profil||!Array.isArray(liste))return 0;
    const nouvelles=liste.filter(t=>typeof t==='string'&&t.trim()).slice(0,Math.max(0,5-propositions.length))
      .map(t=>({id:uid(),texte:t.trim().slice(0,400)}));
    if(nouvelles.length){propositions.unshift(...nouvelles);show('memoire')}
    return nouvelles.length;
  }
  function proposerProfil(q,champ,valeur,accepter){
    dossier();
    if(!profil||![profil,enfant,'foyer'].includes(q)||propositions.length>=5)throw Error('Ouvrez les réglages du profil concerné.');
    const cible=q==='foyer'?'Maison':QUI[q];
    propositions.unshift({id:uid(),accepter,texte:cible+' · '+champ+' — '+[valeur].flat().join(', ')});
    show('memoire');
    return {ok:false,validation_requise:true,message:'Modification du profil en attente de confirmation à l’écran.'};
  }
  function commande(t){
    if(estEnf())return false;
    const m=/^(?:alfred[\s,]+)?(?:retiens(?: bien)?|souviens[- ]toi|garde en mémoire|mémorise)(?: que| qu['’])?[\s,:]*(.+)$/i.exec(t.trim());
    if(!m)return false;
    if(!proposer([m[1]])){show('memoire');toast('Vérifiez votre profil et vos propositions en attente.')}
    return true;
  }
  function editer(type,id=''){
    const s=type==='ancien'?S.memoire.get(id):type==='proposition'?propositions.find(o=>o.id===id):
      type==='perso'?local.souvenirs.find(o=>o.id===id):null;
    if(type!=='nouveau'&&!s)return;
    edition={type,id,texte:String(s?.texte||''),partage:type==='perso'&&s.partage===true};
    effacement='';paint(true);
    $('body').scrollTop=0;
    $('body').querySelector('[data-mchamp="texte"]')?.focus();
  }
  function sauver(){
    const t=edition?.texte.trim();
    if(!t)return toast('Écrivez ce que vous souhaitez retenir.');
    const {type,id,partage}=edition;
    if(type==='ancien'){
      const orig=S.memoire.get(id);
      if(!orig)return toast('Ce souvenir a déjà été supprimé.');
      write('memoire',id,{...orig,texte:t});
    }else{
      const s={id:type==='perso'?id:uid(),texte:t.slice(0,400),partage,date:jour()};
      const souvenirs=[s,...local.souvenirs.filter(o=>o.id!==s.id)];
      if(souvenirs.filter(o=>o.partage).length>30)return toast('Vous pouvez partager jusqu’à 30 souvenirs. Décochez un ancien partage.');
      if(!garder({souvenirs}))return;
      if(type==='proposition')propositions=propositions.filter(o=>o.id!==id);
    }
    edition=null;oublierFil();paint(true);toast('Souvenir enregistré');
  }
  function formulaire(){
    const ancien=edition.type==='ancien';
    return `<div class="mem-carte"><label>${ancien?'Corriger l’ancien souvenir':'Que voulez-vous retenir ?'}
      <textarea data-mchamp="texte" maxlength="${ancien?Math.max(400,edition.texte.length):400}" rows="4" placeholder="Par exemple, je préfère avoir mes vendredis libres.">${esc(edition.texte)}</textarea></label>
      ${ancien?'<p>Ce souvenir reste dans l’ancien carnet et ses sauvegardes.</p>':coche('partage','Envoyer ce souvenir à Claude lors de mes conversations avec Alfred',edition.partage)}
      <p>Pour les allergies et les régimes, utilisez les profils dans les réglages.</p>
      <div class="mem-actions">${btn('sauver','Enregistrer','','solid')+btn('fermer','Annuler')}</div></div>`;
  }
  function suggestion(p){
    return `<article class="mem-carte"><strong>${p.accepter?'Modifier le profil ?':'Retenir ce souvenir ?'}</strong>
      <div class="mem-texte">${esc(p.texte)}</div>
      ${p.accepter?'<p>Le profil sert aux conversations avec Claude. Il peut être partagé avec le foyer si la synchronisation est active.</p>':''}
      <div class="mem-actions">${(p.accepter?btn('accepter','Mettre à jour',p.id,'solid'):btn('proposition','Vérifier',p.id,'solid'))+btn('refuser','Ignorer',p.id)}</div></article>`;
  }
  function souvenir(s,ancien=false){
    return `<article class="mem-carte"><div class="mem-texte">${esc(s.texte)}</div>
      ${ancien?'':`<p>${esc(quand(s.date))} · ${s.partage===true?'Utilisé dans mes échanges avec Claude':'Sur cet appareil seulement'}</p>`}
      <div class="mem-actions">${btn(ancien?'ancien':'perso','Modifier',s.id)+supprimer(ancien?'ancien':'perso',s.id)}</div></article>`;
  }
  // Recherche ponctuelle, déclenchée à la demande. Les menus décrivent des prévisions.
  // Seules les dates confirmées sont conservées avec l'avis du profil courant.
  function datesRetenues(a){
    const dates=a?.habitude;
    return Array.isArray(dates)&&dates.length>=2&&dates.length<=56&&dates.every(ctx.okDate)?dates:null;
  }
  function compatible(a){
    const r=ctx.byId[a.rid];
    return r?.k==='plat'&&a.rep[profil]?.gout==='oui'&&!ctx.interdit(r,'')&&!ctx.deplait(r,'')&&
      !personnes.some(p=>r.sans?.includes(p)||a.rep[p]?.gout==='non'||a.rep[p]?.texture?.startsWith?.('-'));
  }
  function reperer(){
    if(!autorise())return null;
    const dates=new Map();
    for(let i=1;i<=56;i++){
      const d=iso(ctx.plus(-i)),m=meal(d,'soir');
      if(!m?.rid||Array.isArray(m.convives)&&!m.convives.includes(profil))continue;
      if(!dates.has(m.rid))dates.set(m.rid,[]);
      dates.get(m.rid).push(d);
    }
    return local.avis.filter(a=>!datesRetenues(a)&&dates.get(a.rid)?.length>=2&&compatible(a))
      .map(a=>({rid:a.rid,dates:dates.get(a.rid)})).sort((a,b)=>b.dates.length-a.dates.length);
  }
  function retenir(id){
    const vu=pistes?.find(p=>p.rid===id),actuel=reperer()?.find(p=>p.rid===id);
    if(!vu||!actuel||vu.dates.join()!==actuel.dates.join()){
      pistes=null;paint(true);return toast('Le menu ou vos avis ont changé. Relancez la recherche.');
    }
    if(!garder({avis:local.avis.map(a=>a.rid===id?{...a,habitude:vu.dates}:a)}))return;
    pistes=null;paint(true);toast('Habitude enregistrée sur cet appareil');
  }
  function habitudes(d){
    const retenues=d.avis.filter(datesRetenues);
    const carte=(a,dates,approuve)=>{
      const ok=d.actif&&compatible(a),r=ctx.byId[a.rid];
      const effet=approuve?'Ce plat est favorisé dans vos suggestions.':'Si vous le retenez, ce plat sera favorisé dans vos suggestions.';
      return `<article class="mem-carte mem-habitude">
        <small>${approuve?ok?'Habitude retenue':'Habitude en pause':'À confirmer'}</small>
        <strong>${esc(r?.titre||a.titre)}</strong>
        <p>Prévu ${dates.length} fois au dîner${approuve?'':' en huit semaines'}${a.rep[profil]?.gout==='oui'?' et noté « À refaire »':''}.</p>
        <details><summary>Voir les dates du menu</summary><p>${dates.map(d=>esc(quand(d)+' '+d.slice(0,4))).join(' · ')}</p></details>
        <p>${ok?effet+' Le menu reste inchangé.':'Vérifiez vos avis, vos préférences et l’activation des retours.'}</p>
        ${approuve?`<div class="mem-actions">${ok?btn('recetteHabitude','Voir la recette',a.rid):''}${supprimer('habitude',a.rid)}</div>`:btn('retenir','Retenir ce plat',a.rid,'solid')}
      </article>`;
    };
    const p=d.actif?pistes?.filter(h=>{const a=retourDe(h.rid,d);return a&&compatible(a)}):null;
    return `<h3>Les habitudes de la maison</h3>
      <div class="mem-carte"><p>Sur demande, Alfred compare vos avis « À refaire » aux dîners prévus plusieurs fois ces huit dernières semaines. Vous choisissez les plats à retenir sur cet appareil.</p>
      ${d.actif?(p?btn('ecarter','Fermer la recherche'):btn('reperer','Repérer une habitude')):'<p>Activez les retours sur les repas pour commencer.</p>'}
      ${p&&!p.length?'<p>Aucune nouvelle habitude à proposer pour le moment.</p>':''}</div>
      ${(p||[]).map(h=>carte(retourDe(h.rid,d),h.dates,false)).join('')}
      ${retenues.map(a=>carte(a,a.habitude,true)).join('')}`;
  }
  function listeAvis(d){
    return `<h3>Les retours sur les repas</h3>
      <div class="mem-carte">${coche('actif','Adapter mes suggestions à mes retours',d.actif)}
      ${d.actif?apresDiner(d.rappel):''}
      <p>${d.actif?'Les avis du foyer, les textures, le temps de préparation et les habitudes retenues influencent les propositions.':d.avis.length?'Les retours sont en pause et n’influencent pas les suggestions.':'Alfred peut apprendre ce qui plaît à chacun.'} Sur chaque fiche recette, vous pouvez donner votre avis ou le corriger.</p>
      ${btn('catalogue','Choisir une recette')}</div>${d.avis.map(a=>`<article class="mem-carte">
      <strong>${esc(ctx.byId[a.rid]?.titre||a.titre)}</strong><small>${esc(quand(a.date))}</small>${resume(a)}
      <div class="mem-actions">${(ctx.byId[a.rid]?btn('ouvrir','Modifier',a.rid):'')+supprimer('avis',a.rid)}</div></article>`).join('')}`;
  }
  function vue(){
    const d=dossier();
    if(!profil)return verrou();
    if(illisible)return erreur();
    const anciens=all('memoire');
    return `<section class="mem">${localIci()}
      ${edition?formulaire():''}
      ${propositions.filter(p=>p.id!==edition?.id).map(suggestion).join('')}
      ${edition?'':`<div class="mem-carte"><strong>Ce qu’Alfred retient</strong>
        <p>Rien n’est ajouté ici sans votre accord. Dites « Retiens que… » ou écrivez un souvenir.</p>
        ${btn('nouveau','Ajouter un souvenir','','solid')}</div>`}
      ${d.souvenirs.map(s=>souvenir(s)).join('')}
      ${habitudes(d)}
      ${listeAvis(d)}
      <h3>Confidentialité</h3><div class="mem-carte">
        <p>Les retours, les habitudes et les nouveaux souvenirs restent dans ce navigateur, hors des sauvegardes du foyer. Seuls les souvenirs que vous autorisez sont transmis à Claude. Vos retours influencent l’ordre des recettes proposées sans en communiquer le détail.</p>
        <p>Sur un appareil partagé, toute personne qui choisit votre profil peut y accéder. Le fil de discussion est oublié au changement de profil ou au rechargement.</p>
        ${btn('oublier','Effacer la conversation')}
        ${d.actif||d.rappel||d.souvenirs.length||d.avis.length?supprimer('tout'):''}
      </div>
      ${anciens.length?`<h3>Ancien carnet du foyer</h3><p>Ces souvenirs sont conservés dans les sauvegardes du foyer. Alfred ne les joint plus aux conversations.</p>${anciens.map(a=>souvenir(a,true)).join('')}`:''}
      </section>`;
  }
  const body=$('body');
  function saisie(e){
    const t=e.target,k=t.dataset.mchamp;
    if(!k||!profil||actif()!==profil)return;
    if(ctx.panel==='avis'&&avis){
      if(k==='texture'&&avis.rep[t.dataset.mref])avis.rep[t.dataset.mref].texture=t.value;
      if(k==='decouverte'||k==='min')avis[k]=t.value;
      if(k==='convient'||k==='rappel')avis[k]=t.checked;
    }else if(ctx.panel==='memoire'){
      if(k==='texte'&&edition)edition.texte=t.value;
      if(k==='partage'&&edition)edition.partage=t.checked;
      if((k==='actif'||k==='rappel')&&e.type==='change'){pistes=null;garder({[k]:t.checked});paint(true)}
    }
  }
  body.addEventListener('change',saisie);
  body.addEventListener('input',saisie);
  body.addEventListener('click',e=>{
    const b=e.target.closest('button[data-memo]');
    if(!b||!profil||actif()!==profil)return;
    const {memo:k,mref:id,gout}=b.dataset;
    if(k!=='effacer')effacement='';
    if(k==='ouvrir')return ouvrir(id);
    if(k==='gout'&&avis?.rep[id]){
      const choix=avis.rep[id];
      choix.gout=choix.gout===gout?'':gout;
      b.parentElement.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.gout===choix.gout)));
      return;
    }
    if(k==='sauverAvis')return sauverAvis();
    if(k==='reperer')pistes=reperer();
    if(k==='ecarter')pistes=null;
    if(k==='retenir')return retenir(id);
    if(k==='recetteHabitude'&&autorise()&&datesRetenues(retourDe(id))&&compatible(retourDe(id)))return ctx.ouvrirFiche(id,'memoire');
    if(k==='catalogue')return show('recettes');
    if(k==='effacer')return effacer(id);
    if(k==='supprimer')effacement=id;
    if(['nouveau','perso','proposition','ancien'].includes(k))return editer(k,id);
    if(k==='fermer')edition=null;
    if(k==='sauver')return sauver();
    if(k==='oublier'){oublierFil();toast('Conversation effacée')}
    if(k==='accepter'||k==='refuser'){
      const p=propositions.find(s=>s.id===id);
      if(k==='accepter'&&p?.accepter){
        try{p.accepter();oublierFil();toast('Profil mis à jour')}
        catch{toast('Profil modifié depuis. Vérifiez vos réglages.')}
      }
      propositions=propositions.filter(s=>s.id!==id);
    }
    paint(true);
  });
  return {score,convient,duree,retour,ignorer,contexte,proposer,proposerProfil,commande,nombre,fiche,ouvrir,vueAvis,vue,
    origine:()=>precedent||'menu',recharger};
};
