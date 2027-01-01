/* Le point du jour est calculé dans le navigateur, sans conversation distante.
   Seule la météo facultative interroge Open-Meteo avec le nom de la commune. */
window.installerJournee=function(c){
  'use strict';
  const {$,S,QUI,ADU,lect,all,cfg,estEnf,esc,ls,slug,slugL,iso,plus,okH,hor,jour,pourMoi,meal,
    dater,interdit,deplait,plait,saison,rep,coutPart,euro,write,paint,show,toast,roleDe,nVoeux,
    portionsPour,reserves,org,memoire,LI}=c;
  const ids=Object.keys(QUI),adulte=()=>cfg.nom===QUI[lect()]&&!estEnf()&&ADU.includes(lect());
  const discret=()=>rep(lect()).proactif==='Seulement quand je demande'||nVoeux(lect()).calmeLe===date();
  const date=(n=0)=>iso(plus(n)),suivant=d=>{const t=new Date(d+'T12:00');t.setDate(t.getDate()+1);return iso(t)};
  const minutes=h=>+h.slice(0,2)*60 + +h.slice(3),pad=n=>String(n).padStart(2,'0');
  const heure=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  const hh=h=>h.replace(':',' h ').replace(' h 00',' h');
  const maintenant=()=>new Date().getHours()*60+new Date().getMinutes();
  const cible=(d,q=lect())=>[meal(d,'soir')?.heure,hor(q).soir,'19:30'].find(okH);
  const personnes=m=>Array.isArray(m?.convives)?ids.filter(q=>m.convives.includes(q)):ids;
  const nomGroupe=L=>L.map(q=>QUI[q]).join(', ');
  const duree=c.tempsTotal;
  const nombre=(n,t,s=t+'s')=>n+' '+(n>1?s:t);
  const clic=(a,t,cl='soft')=>`<button class="${cl}" data-journee="${a}">${t}</button>`;
  const vers=(p,t,s='')=>`<button class="bj-ligne" data-va="${p}"><span>${esc(t)}${s?`<small>${esc(s)}</small>`:''}</span><b aria-hidden="true">›</b></button>`;
  const nomJour=d=>d===date()?'Aujourd’hui':d===date(1)?'Demain':dater(d);
  const photo=r=>r?.ph?`<img src="photos/${esc(r.ph)}" alt="">`:'';
  const meteoKey=q=>'ciel.'+q,ville=()=>String(window.ALFRED.foyer()?.ville||'').trim();
  const meteoOk=q=>!!ville()&&ls('meteoVille.'+q)===ville();
  let requete,essai='',echec='';
  const prevision=(q,d)=>{
    if(!meteoOk(q))return null;
    const cache=ls(meteoKey(q));
    return cache?.ville===ville()&&Date.now()-cache.t<108e5?cache.jours?.[d]:null;
  };
  async function ciel(force=false){
    const q=lect(),v=ville(),k=q+v;
    if(!adulte()||!meteoOk(q)||requete||(!force&&(prevision(q,date())||essai===k)))return;
    essai=k;echec='';const ctrl=requete=new AbortController(),delai=setTimeout(()=>ctrl.abort(),10000);
    async function lire(url){
      const r=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!r.ok)throw Error();return r.json();
    }
    try{
      const geo=(await lire('https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&countryCode=FR&name='+encodeURIComponent(v))).results?.[0];
      if(!geo||!Number.isFinite(geo.latitude)||!Number.isFinite(geo.longitude))throw Error();
      const p=new URLSearchParams({latitude:geo.latitude,longitude:geo.longitude,timezone:'auto',forecast_days:2,daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max'});
      const {daily:m}=await lire('https://api.open-meteo.com/v1/forecast?'+p),jours={};
      m.time.forEach((d,i)=>{
        const froid=m.temperature_2m_min[i],chaud=m.temperature_2m_max[i],pluie=m.precipitation_probability_max?.[i];
        if(![froid,chaud].every(Number.isFinite))return;
        jours[d]={pluie,txt:geo.name+' · '+Math.round(froid)+' à '+Math.round(chaud)+' °C'+(Number.isFinite(pluie)?' · Pluie '+pluie+' %':'')};
      });
      if(!jours[date()])throw Error();
      if(meteoOk(q)&&ville()===v&&!ctrl.signal.aborted)ls(meteoKey(q),{t:Date.now(),ville:v,jours});
    }catch{if(!ctrl.signal.aborted||meteoOk(q))echec=k}
    finally{clearTimeout(delai);requete=null;setTimeout(()=>{if(essai===k)essai=''},echec?15*60e3:1e3);paint()}
  }
  function meteo(d){
    const q=lect(),v=ville(),m=prevision(q,d);
    if(!v)return vers('set','Météo de ma ville','Renseignez votre ville dans les réglages du foyer.');
    const txt=m?m.txt:requete?'Prévisions en cours…':'Prévisions indisponibles';
    return meteoOk(q)?`<div class="bj-meteo">${esc(txt)}<small><a target="_blank" rel="noopener noreferrer" href="https://open-meteo.com/">Open-Meteo</a>${!m&&!requete?clic('actualiser','Réessayer','bj-lien'):''}${clic('couper','Désactiver','bj-lien')}</small></div>`:
      `<details><summary>Ajouter la météo</summary><p>Alfred enverra uniquement la commune « ${esc(v)} » à Open-Meteo, sans GPS. Les prévisions restent sur cet appareil pendant trois heures.</p>${clic('meteo','Activer la météo')}</details>`;
  }
  const taches=d=>all('taches').filter(t=>!t.fait&&t.date&&t.date<=d&&pourMoi(t))
    .sort((a,b)=>(a.date+(a.heure||'24')).localeCompare(b.date+(b.heure||'24')));
  const rdv=d=>jour(d).filter(pourMoi);
  const restant=(e,d)=>d!==date()||!okH(e.heure)||minutes(e.heure)>=maintenant();
  const conflit=(d,debut,fin)=>rdv(d).find(e=>okH(e.heure)&&minutes(e.heure)<fin&&minutes(e.heure)+30>debut);
  function analyse(d){
    const m=meal(d,'soir'),r=c.byId[m?.rid],h=cible(d),fin=minutes(h),conv=personnes(m),t=r?duree(r):0;
    const fait=reserves.prepare(d,'soir'),debut=fin-t,events=rdv(d).filter(e=>restant(e,d)),todo=taches(d);
    const manque=r&&!fait?reserves.manquants(portionsPour(r,conv),d):0;
    const choc=r&&!fait&&conflit(d,debut,fin),tard=r&&!fait&&d===date()&&maintenant()>debut;
    const avert=fait?'Déjà préparé':!conv.includes(lect())?'Vous ne dînez pas à la maison':choc?'Créneau serré avec « '+choc.titre+' »':tard?'Le créneau de préparation est passé':r?'Commencer à '+hh(heure(Math.max(0,debut))):'';
    const prochaine=events.find(e=>okH(e.heure))||events[0];
    const alerte=reserves.alertes(2),urgent=alerte.find(a=>!a.expire&&a.peremption>=d);
    const met=prevision(lect(),d),o=org.bilan(),messages=[];
    if(o.retards||o.echeances)messages.push(nombre(o.echeances,'démarche')+' à vérifier.');
    if(prochaine)messages.push(prochaine.titre+(okH(prochaine.heure)?' à '+hh(prochaine.heure):'')+'.');
    if(met?.pluie>=60&&events.length)messages.push('Pluie possible, pensez au parapluie.');
    if(todo.length)messages.push(nombre(todo.length,'tâche')+' à faire.');
    if(!fait&&conv.includes(lect())){
      if(choc)messages.push('Le rendez-vous empiète sur la préparation du dîner. Je peux proposer un plat plus rapide.');
      else if(tard)messages.push('Dîner décalé ? Je peux ajuster le menu.');
      else if(r)messages.push('Pour le dîner, commencez à '+hh(heure(Math.max(0,debut)))+'.');
      else messages.push(urgent?'Je peux prévoir un dîner avec un produit à utiliser bientôt.':'Le dîner reste à choisir.');
    }
    if(!messages.length&&urgent)messages.push(urgent.nom+' à vérifier en priorité.');
    return {m,r,h,t,conv,fait,manque,avert,choc,tard,events,todo,alerte,urgent,o,messages};
  }
  let demain=false,brouillon=null,prochainCalcul='',texteAccueil='',lecture=0;
  function stop(){
    if(!lecture)return;
    lecture=0;c.taire();
  }
  async function lire(){
    if(lecture){stop();paint(true);return}
    const d=date(+demain),a=analyse(d),met=prevision(lect(),d);
    const texte=[demain?'Pour demain.':maintenant()<1080?'Bonjour '+QUI[lect()]+'.':'Bonsoir '+QUI[lect()]+'.',met?.txt,...a.messages].filter(Boolean).join(' ');
    const token=lecture=Date.now();paint(true);
    try{await c.lireJour(texte)}
    finally{if(lecture===token){lecture=0;if(c.panel==='bilan')paint(true)}}
  }
  function accueil(){
    const b=$('bilanJour');b.hidden=!adulte()||c.minuteurs>0;
    if(b.hidden)return;
    const reponse=memoire.retour(),o=org.bilan(),met=prevision(lect(),date());
    const key=[lect(),date(),maintenant(),c.revision,c.CAT.length,met?.txt,reponse?.id,o.retards,o.echeances,discret()].join('/');
    if(prochainCalcul===key)return;
    prochainCalcul=key;ciel();
    const d=date(),a=analyse(d),tard=maintenant()>minutes(a.h)+30;
    const titre=discret()?'Voir mon programme':a.o.demandes?'Relais à valider':reponse?'Le dîner vous a plu ?':a.o.echeances?'Démarche à vérifier':tard?'Préparer demain':a.choc||a.tard?'Ajuster le dîner':a.events.find(e=>okH(e.heure))?.heure;
    let msg=titre&&okH(titre)?'Rendez-vous à '+hh(titre):titre||(a.todo.length?nombre(a.todo.length,'tâche')+' à faire':a.urgent?'À utiliser bientôt':a.avert||'Organiser la journée');
    if(!discret()&&maintenant()<720&&!a.o.demandes&&!a.o.echeances){
      const recap=[a.events.length&&nombre(a.events.length,'rendez-vous','rendez-vous'),a.todo.length&&nombre(a.todo.length,'tâche'),met?.pluie>=60&&'Pluie prévue'].filter(Boolean);
      if(recap.length)msg=recap.join(' · ');
    }
    texteAccueil=msg;
    b.innerHTML=`<span>${maintenant()<720&&!discret()?'Mon point du matin':'Ma journée'}<small>${esc(msg)}</small></span><b aria-hidden="true">›</b>`;
  }
  function ouvrir(){
    if(!adulte())return;
    demain=texteAccueil==='Préparer demain';
    show('bilan');
  }
  $('bilanJour').onclick=ouvrir;
  function bilan(){
    if(!adulte())return '';
    const d=date(+demain),a=analyse(d),retour=!discret()&&memoire.retour(),o=a.o;
    const {m,r,conv,fait,manque,events,todo,urgent}=a;
    const repas=Object.entries(hor(lect())).filter(([s,h])=>s!=='soir'&&okH(h)&&meal(d,s,lect())&&restant({heure:h},d))
      .map(([s,h])=>({heure:h,titre:meal(d,s,lect()).plat,lieu:c.SLOT[s],p:'menu'}));
    const agenda=[...events,...repas].sort((a,b)=>(a.heure||'24').localeCompare(b.heure||'24'));
    const alertes=a.alerte.filter(l=>l.expire).length;
    const prix=reserves.bilan(),calme=nVoeux(lect()).calmeLe===d;
    return `<div class="bj">
      <div class="bj-haut"><span>${esc(dater(d))}</span>${clic('date',demain?'Aujourd’hui':'Demain','bj-lien')}</div>
      <div class="bj-une"><h2>${demain?'Demain':maintenant()<720?'Ce matin':maintenant()<1080?'Cet après-midi':'Ce soir'}, ${esc(QUI[lect()])}</h2>
      <p>${esc(a.messages.slice(0,4).join(' ')||'Rien de pressant dans votre agenda.')}</p>
      ${meteo(d)}
      ${cfg.muet?'':`<div class="bj-oral">${clic('lire',lecture?'Arrêter la lecture':'Écouter le point','bj-lien')}${c.externe?'<small>Lecture via ElevenLabs avec vos crédits</small>':''}</div>`}</div>
      <div class="bj-duo">${clic('leger','Journée légère','solid')}${clic('prevu','Un imprévu')}</div>
      ${calme?clic('reprendre','Réactiver mes rappels facultatifs','bj-lien'):''}
      ${retour&&!demain?`<div class="bj-cadre">${clic('avis','Mon avis sur le dîner','bj-lien')} ${clic('ignorer','Passer','bj-lien')}</div>`:''}
      ${o.demandes?vers('taches',nombre(o.demandes,'demande')+' de relais','À accepter ou refuser'):''}
      ${o.retards||o.echeances?vers('dossiers','Démarches à vérifier',o.retards?nombre(o.retards,'échéance')+' en retard':o.prochaine?'Prochaine échéance le '+dater(o.prochaine):'Un rappel est en cours'):''}
      <h3>Dîner à ${hh(a.h)}</h3>
      <div class="bj-cadre">
      ${m?`<button class="bj-recette" ${r?'data-journee="fiche"':'data-va="menu"'}>${photo(r)}<span>${esc(m.plat)}<small>${esc(nomGroupe(conv))}${r?' · '+a.t+' min':''}</small></span></button>`:'<p>Le dîner est encore libre.</p>'}
      ${a.avert?`<p class="bj-accent">${esc(a.avert)}</p>`:''}
      ${manque?vers('courses',nombre(manque,'ingrédient')+' à vérifier','D’après les quantités en réserve'):''}
      ${!fait?clic('repas',m?'Ajuster le dîner':'Trouver un dîner','bj-lien'):vers('menu','Voir la semaine')}
      </div>
      <h3>Au programme</h3><div class="bj-cadre">
      ${agenda.slice(0,5).map(e=>vers(e.p||'agenda',(okH(e.heure)?hh(e.heure)+'  ·  ':'')+e.titre,e.lieu)).join('')}
      ${vers('agenda','Agenda',agenda.length?'':'Aucun autre rendez-vous prévu.')}
      ${vers('taches',todo.length?nombre(todo.length,'tâche')+' à faire':'Mes tâches',todo.slice(0,2).map(t=>(t.date<date()?'En retard · ':'')+t.texte).join(' • '))}
      ${!o.retards&&!o.echeances?vers('dossiers','Mes démarches','Suivre mes dossiers'):''}</div>
      <h3>Dans la cuisine</h3><div class="bj-cadre">
      ${vers('stock',urgent?urgent.nom+' · '+nomJour(urgent.peremption).toLowerCase():'Mes réserves',alertes?nombre(alertes,'date dépassée','dates dépassées')+' à vérifier':urgent?'À utiliser en priorité':'Quantités et dates')}
      ${vers('courses','Courses',prix.projete?'Estimation du mois · '+euro(prix.projete):'Préparer la liste depuis le menu')}
      ${vers('memoire','Ce qu’Alfred retient','Avis et préférences sur cet appareil')}</div>
      ${vers('set','Notifications du matin',LI()?.actif()&&nVoeux(lect()).matin?'Activées':'Réglages des téléphones')}
    </div>`;
  }

  // Les propositions restent en mémoire vive jusqu’au bouton de validation.
  // Pour la semaine, filtrer d’abord selon les engagements du soir et les lots à utiliser.
  function selection(d,liste){
    if(!liste.length)return liste;
    const fin=minutes(cible(d)),rd=rdv(d),t=taches(d).filter(t=>t.date===d);
    const occ=[...rd,...t].filter(e=>okH(e.heure)).map(e=>minutes(e.heure)).filter(x=>x<fin&&x>=fin-120);
    const retour=Math.max(d===date()?maintenant():0,0,...occ.map(x=>x+30));
    const budget=+S.reglages.get('budget')?.montant||0,stock=reserves.alertes(3).filter(l=>l.i&&l.valeur>0&&l.peremption>=d);
    const dispo=fin-retour;
    let L=liste;
    if(dispo<90){
      const rapide=L.filter(r=>duree(r)<=Math.max(15,dispo));
      if(rapide.length)L=rapide;
    }
    const compatible=L.filter(r=>!deplait(r,'')&&memoire.score(r,'')>=0);
    if(compatible.length)L=compatible;
    if(stock.length){
      const priorite=L.filter(r=>stock.some(l=>r.it[l.i]));
      if(priorite.length)L=priorite;
    }
    if(budget&&L.length>8)L=L.map(r=>[r,coutPart(portionsPour(r,ids))]).sort((a,b)=>a[1]-b[1]).slice(0,Math.ceil(L.length*.65)).map(([r])=>r);
    return L;
  }
  function options(b){
    const {d,conv,max,leger}=b,urgent=reserves.alertes(3).filter(l=>l.i&&l.peremption>=d&&l.valeur>0);
    const recents=new Set(all('menu').filter(m=>m.date>=date(-5)&&m.date<=date(7)&&m.date!==d).map(m=>m.rid));
    const candidats=[];
    if(!conv.length)return [];
    for(const r of c.CAT){
      if(r.k!=='plat'||!saison(r,d)||duree(r)>max||interdit(r,'')||conv.some(q=>r.sans?.includes(q)))continue;
      const o=portionsPour(r,conv),nb=reserves.manquants(o,d),prix=coutPart(o);
      const priorite=urgent.find(l=>o[l.i]>0),connu=leger&&conv.includes(lect())&&memoire.convient(r);
      const avis=memoire.score(r,conv),refus=conv.some(p=>deplait(r,p));
      const poids=(connu?35:0)+(priorite?5:0)+(nb===0?10:0)-nb*2+avis*3+(S.favoris.has(r.id)?2:0)
        -prix*.35-(refus?25:0)+(recents.has(r.id)?-7:0)-duree(r)*(leger ? .35 : .12)
        +conv.reduce((n,q)=>n+Math.min(plait(r,q),2),0);
      candidats.push({r,nb,prix,poids,priorite,connu,avis});
    }
    return candidats.sort((a,b)=>b.poids-a.poids||a.r.id.localeCompare(b.r.id));
  }
  function libre(d){
    for(let i=0;i<7;i++){
      d=suivant(d);if(!meal(d,'soir')&&!S.preparations.has(d+'_soir_famille'))return d;
    }
    return '';
  }
  const signature=x=>JSON.stringify(x||null);
  function recalcul(b){
    b.choix=options(b);b.index=0;
    if(b.original&&b.choix.length>1&&b.choix[0].r.id===b.original.rid&&!b.choix[0].connu)b.index=1;
  }
  function proposer(leger=false,{h='',absents=[],d=date(+demain)}={}){
    if(!adulte())return;
    const original=meal(d,'soir'),fait=reserves.prepare(d,'soir'),conv=personnes(original).filter(q=>!absents.includes(q));
    const heureMenu=cible(d),limite=parseInt(rep(lect()).tempsSoir)||30;
    const initial=c.byId[original?.rid],avant=Math.max(30,initial?duree(initial):limite);
    const occ=rdv(d).filter(e=>okH(e.heure)&&minutes(e.heure)<minutes(heureMenu)&&minutes(e.heure)+30>minutes(heureMenu)-avant).at(-1);
    const retour=h||(occ?heure(minutes(occ.heure)+30):'');
    const dispo=retour?minutes(heureMenu)-minutes(retour):0;
    const max=leger?15:h?20:occ&&dispo>0?Math.min(limite,Math.max(10,dispo)):occ?15:Math.min(60,Math.max(15,limite));
    const b=brouillon={d,q:lect(),leger,original,empreinte:signature(original),conv,max,retour,heureMenu,
      occ:!h&&occ,conserver:false,decaler:!!original,libre:libre(d),changer:!fait,fait,calme:leger,achats:true,
      actions:{},taches:taches(d).filter(t=>t.date===d&&org.proposition(t)),choix:[],index:0};
    recalcul(b);if(!b.choix.length&&original){b.conserver=true;b.changer=!!h}else if(!b.choix.length)b.changer=false;
    if(h&&b.choix.length&&b.choix[0].r.id===original?.rid)b.conserver=true;
    if(!conv.length)b.changer=false;
    show('adapter');
  }
  function calcul(b){
    const choix=b.choix[b.index],r=b.conserver?c.byId[b.original?.rid]:choix?.r;
    const depart=Math.max(okH(b.retour)?minutes(b.retour):0,b.d===date()?maintenant():0);
    const fin=Math.max(minutes(b.heureMenu),depart+(r?duree(r):0));
    const change=b.changer&&!b.fait&&!!b.conv.length&&!!(r||b.conserver&&b.original);
    const remplace=change&&b.original&&!b.conserver&&r?.id!==b.original.rid;
    const h=fin>=1440?'':heure(fin),choc=r&&conflit(b.d,fin-duree(r),fin);
    return {r,choix,fin,h,choc,change,remplace};
  }
  const coche=(k,t,ok)=>`<label class="bj-check"><input type="checkbox" data-bj="${k}" ${ok?'checked':''}><span>${esc(t)}</span></label>`;
  function adapter(){
    const b=brouillon;
    if(!adulte()||b?.q!==lect())return '';
    const {r,choix,fin,h,choc,change,remplace}=calcul(b),{d,original,conv,leger}=b;
    const plat=change?r?.titre||original.plat:'',debut=fin-(r?duree(r):0);
    const raisons=[];
    if(change&&r){
      if(!b.conserver&&choix.connu)raisons.push('Vous l’avez marqué comme adapté aux jours difficiles.');
      else if(!b.conserver&&choix.avis>0)raisons.push('Déjà apprécié à table.');
      if(!b.conserver&&choix.priorite)raisons.push('À utiliser bientôt · '+choix.priorite.nom+'.');
      if(leger&&!memoire.convient(r))raisons.push('Suggestion selon le temps disponible, sans indication de tolérance.');
      const o=portionsPour(r,conv),nb=reserves.manquants(o,d);
      raisons.push((nb?nombre(nb,'ingrédient')+' à vérifier':'Quantités disponibles en réserve')+' · '+euro(coutPart(o))+' environ.');
      if(choc)raisons.push('Créneau à vérifier avec « '+choc.titre+' ».');
    }
    const actions=Object.values(b.actions).filter(Boolean).length;
    const valide=(!b.changer||change&&h)&&(change||b.calme||actions);
    return `<div class="bj">
      <div class="bj-haut"><span>${esc(nomJour(d))}</span>${clic('annuler','Annuler','bj-lien')}</div>
      <h2>${leger?'Journée légère':'Nouvelle organisation'}</h2>
      <p>${leger?'Des plats rapides, avec priorité à ceux que vous avez indiqués comme adaptés.':'Ajustez le retour à la maison et les personnes présentes.'} Rien ne change avant votre accord.</p>
      <div class="bj-cadre">
      ${!b.fait&&!b.choix.length&&!b.changer?'<p>Aucune idée pour cette durée. Cochez le dîner pour ajuster le temps disponible.</p>':''}${b.fait?'<p>Dîner déjà préparé. Les quantités restent inchangées.</p>':coche('changer','Adapter le dîner',b.changer)}
      ${b.changer?`<div class="bj-champs"><label>Retour prévu<input type="time" data-bj="retour" value="${esc(b.retour)}"></label>
       <label>Temps total<select data-bj="max">${[...new Set([10,15,20,25,30,35,45,60,b.max])].sort((a,b)=>a-b).map(n=>`<option value="${n}" ${b.max===n?'selected':''}>${n} min</option>`).join('')}</select></label></div>
       ${b.occ?`<small>Retour estimé 30 min après le début de « ${esc(b.occ.titre)} ». Corrigez l’heure si besoin.</small>`:''}
       <strong>À table</strong><div class="bj-gens">${ids.map(q=>`<button data-personne="${esc(q)}" aria-pressed="${conv.includes(q)}">${esc(QUI[q])}</button>`).join('')}</div>
       ${original?coche('conserver','Garder le plat prévu · '+original.plat,b.conserver):''}
       ${change?`<div class="bj-recette">${photo(r)}<span>${esc(plat)}<small>${r?duree(r)+' min en tout · ':''}${h?'Dîner à '+hh(h):'Trop tard pour ce soir'}</small></span></div>
       ${r&&h?`<p class="bj-accent">Commencer à ${hh(heure(debut))}</p>`:''}
       <p>${esc(raisons.join(' '))}</p>${!b.conserver&&b.choix.length>1?clic('autre','Autre idée','bj-lien'):''}`:
       `<p>${!conv.length?'Choisissez au moins une personne.':'Aucune recette compatible. Augmentez la durée ou désactivez l’ajustement du dîner.'}</p>`}
       ${remplace?(b.libre?coche('decaler','Reporter « '+original.plat+' » au '+dater(b.libre),b.decaler):'<p>Aucun soir libre dans les sept jours suivants. Le plat initial sera retiré du menu.</p>'):''}
       ${change?coche('achats','Recalculer les courses sur 7 jours, en gardant les ajouts manuels',b.achats):''}`:''}
      </div>
      ${b.taches.length?`<h3>Tâches du jour</h3><div class="bj-cadre">${b.taches.map((t,i)=>{
        const g=org.proposition(t),act=b.actions[i],report=!t.repete&&!t.urgent&&!t.priorite;
        return `<label class="bj-tache">${esc(t.texte)}${okH(t.heure)?' · '+hh(t.heure):''}
          <select data-decision="${i}"><option value="">Ne rien changer</option>
          ${report?`<option value="demain" ${act==='demain'?'selected':''}>Reporter au ${esc(dater(suivant(d)))}</option>`:''}
          ${g?`<option value="relais" ${act==='relais'?'selected':''}>Demander à ${esc(g.nom)}</option>`:''}</select>
          ${g?`<small>${esc(g.nom)} · ${esc(g.raison)}</small>`:''}</label>`;
      }).join('')}<p>Reportez uniquement ce qui peut attendre. Un relais doit être accepté dans Alfred. ${LI()?.lie()?'':'Sans liaison, la demande reste sur cet appareil.'}</p></div>`:''}
      ${leger?`<div class="bj-cadre">${coche('calme','Suspendre mes rappels facultatifs pour cette journée',b.calme)}<small>Vos rendez-vous, tâches et minuteurs restent actifs.</small></div>`:''}
      <div class="bj-recap"><strong>${change?esc(plat)+' · '+nombre(conv.length,'personne')+(h?' à '+hh(h):''): 'Dîner inchangé'}</strong>
      ${remplace?`<small>${b.decaler&&b.libre?'Plat initial reporté au '+esc(dater(b.libre)): 'Le plat prévu sera remplacé sans report.'}</small>`:''}
      ${actions?`<small>${nombre(actions,'tâche concernée','tâches concernées')}</small>`:''}
      <button class="solid" data-journee="valider" ${valide?'':'disabled'}>Appliquer les changements</button>
      ${clic('annuler','Annuler','bj-lien')}</div></div>`;
  }
  function valider(){
    const b=brouillon;
    if(!b||b.q!==lect()||!adulte()||c.panel!=='adapter')return;
    const {d,original}=b,{r,change,remplace,h}=calcul(b);
    const report=remplace&&b.decaler&&b.libre;
    const taches=b.taches.map((t,i)=>[t,b.actions[i]]).filter(([,v])=>v);
    if(b.changer&&(!change||!h))return;
    const perime=d<date()||change&&(signature(meal(d,'soir'))!==b.empreinte||reserves.prepare(d,'soir')
      ||r&&!b.conserver&&(interdit(r,'')||duree(r)>b.max||b.conv.some(q=>r.sans?.includes(q)))
      ||report&&(meal(report,'soir')||S.preparations.has(report+'_soir_famille')))
      ||taches.some(([t])=>signature(t)!==signature({id:t.id,...S.taches.get(t.id)})||!org.proposition(t));
    if(perime){brouillon=null;show('bilan');return toast('La journée a changé. Vérifiez la nouvelle proposition.')}
    brouillon=null;
    c.ensemble(()=>{
      if(change){
        const menu=b.conserver?{...original}:{plat:r.titre,rid:r.id};
        write('menu',d+'_soir',{...menu,date:d,moment:'soir',heure:h,convives:b.conv});
        if(report)write('menu',report+'_soir',{date:report,moment:'soir',plat:original.plat,...(original.rid?{rid:original.rid}:{})});
        if(b.achats)reserves.calcCourses(7);
      }
      for(const [t,a] of taches){
        if(a==='demain')write('taches',t.id,{...S.taches.get(t.id),date:suivant(d)});
        if(a==='relais')org.demander(t.id);
      }
      if(b.calme)pause(d);
    });
    show('bilan');toast(taches.some(([,a])=>a==='relais')?'Journée ajustée. Relais en attente de réponse.':'Journée ajustée.');
  }
  function pause(d){
    const n=S.reglages.get('notif')||{};
    write('reglages','notif',{...n,[roleDe(lect())]:{...nVoeux(lect()),calmeLe:d}});
  }
  function rappel(q,d,n){
    if(!n.matin||n.calmeLe===d||!ADU.includes(q))return null;
    const p=rep(q),we=[0,6].includes(new Date(d+'T12:00').getDay());
    const h=[n.heureMatin,we?p.leverWe:p.lever,'07:30'].find(okH);
    const moi=e=>!e.qui||!ADU.includes(c.profilId(e.qui))||c.profilId(e.qui)===q;
    const rd=jour(d).filter(moi),ta=all('taches').filter(t=>moi(t)&&!t.fait&&t.date===d);
    const l=[rd.length&&rd.length+' rendez-vous',ta.length&&nombre(ta.length,'tâche'),!meal(d,'soir')&&'Dîner à choisir'].filter(Boolean);
    return {id:'bj|'+d,a:new Date(d+'T'+h).getTime(),t:'Votre journée avec Alfred',b:l.join(' · ')||'Votre aperçu du jour est prêt.'};
  }
  function voix(t){
    if(!adulte())return false;
    const s=slugL(t).replaceAll('-',' ').trim();
    const leger=/\b(je suis (?:tres |vraiment |completement )?(?:epuisee?|crevee?|fatiguee?|a plat|ko)|journee legere|allege(?:r|z)? ma journee)\b/.test(s);
    const modif=/\b(imprevu|deja mange|ajuste le diner|ne dine pas)\b/.test(s)||
      /\b(rentre|rentrer|rentrera|rentrerons|rentrons|arrive|arrivera|retour)\b/.test(s)&&/\b(plus tard|en retard|soir|maison|finalement|\d{1,2})\b/.test(s);
    if(!leger&&!modif&&!/\b(mon briefing|mon programme|point sur ma journee|ma journee (?:de demain|de ce jour))\b|^(?:alfred )?(?:ma journee|briefing|que dois je faire aujourd hui|qu est ce qui est prevu aujourd hui)$/.test(s))return false;
    demain=/\bdemain\b/.test(s);
    if(leger||modif){
      const hm=s.match(/\b([01]?\d|2[0-3])\s*(?:h|heures?)\s*([0-5]\d)?\b/)||t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
      const h=hm?pad(+hm[1])+':'+(hm[2]||'00'):'';
      const absents=ids.filter(q=>{const nom=slugL(QUI[q]).replaceAll('-',' ');return nom&&(s.includes(nom+' a deja mange')||s.includes(nom+' ne dine pas')||s.includes('sans '+nom))});
      proposer(leger,{h,absents});
    }else show('bilan');
    return true;
  }
  $('body').addEventListener('change',e=>{
    if(!adulte())return;
    const t=e.target,k=t.dataset.bj,b=brouillon;
    if(t.id==='heureMatin'&&(!t.value||okH(t.value))){
      const n=S.reglages.get('notif')||{};
      write('reglages','notif',{...n,[roleDe(lect())]:{...nVoeux(lect()),heureMatin:t.value}});return;
    }
    if(!b||b.q!==lect()||c.panel!=='adapter')return;
    if(t.dataset.decision!==undefined)b.actions[t.dataset.decision]=t.value;
    else if(k==='max'){b.max=+t.value;b.conserver=false;recalcul(b)}
    else if(k==='retour'){b.retour=t.value;b.occ=null}
    else if(k&&t.type==='checkbox')b[k]=t.checked;
    else return;
    paint(true);
  });
  $('body').addEventListener('click',e=>{
    const t=e.target.closest('button'),a=t?.dataset.journee,p=t?.dataset.personne,b=brouillon;
    if(!adulte()||(!a&&!p))return;
    if(p&&b&&b.q===lect()&&ids.includes(p)){b.conv=ids.filter(q=>p===q?!b.conv.includes(q):b.conv.includes(q));recalcul(b);paint(true);return}
    switch(a){
      case 'lire':lire();break;
      case 'date':stop();demain=!demain;$('body').scrollTop=0;paint(true);break;
      case 'prevu':case 'leger':case 'repas':proposer(a==='leger');break;
      case 'autre':if(b?.choix.length){b.index=(b.index+1)%b.choix.length;paint(true)}break;
      case 'valider':valider();break;
      case 'annuler':brouillon=null;show('bilan');break;
      case 'reprendre':pause('');break;
      case 'avis':{const r=memoire.retour();if(r)memoire.ouvrir(r.id);break}
      case 'ignorer':memoire.ignorer();break;
      case 'fiche':{const d=date(+demain),m=meal(d,'soir');if(m?.rid)c.ouvrirFiche(m.rid,'bilan',d);break}
      case 'meteo':ls('meteoVille.'+lect(),ville());ciel(true);paint();break;
      case 'couper':requete?.abort();ls('meteoVille.'+lect(),null);ls(meteoKey(lect()),null);paint();break;
      case 'actualiser':ciel(true);paint();break;
    }
  });
  function tick(){
    if(!adulte())return;
    if(c.panel==='bilan')paint();else accueil();
  }
  return {accueil,bilan,adapter,voix,ouvrir,rappel,tick,stop,selection};
};
