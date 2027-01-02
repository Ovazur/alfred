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
      const p=new URLSearchParams({latitude:geo.latitude,longitude:geo.longitude,timezone:'Europe/Paris',current:'temperature_2m,weather_code,is_day',forecast_days:2,daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max'});
      const {daily:m,current}=await lire('https://api.open-meteo.com/v1/forecast?'+p),jours={};
      m.time.forEach((d,i)=>{
        const froid=m.temperature_2m_min[i],chaud=m.temperature_2m_max[i],pluie=m.precipitation_probability_max?.[i];
        if(![froid,chaud].every(Number.isFinite))return;
        jours[d]={pluie,min:Math.round(froid),max:Math.round(chaud),txt:geo.name+' · '+Math.round(froid)+' à '+Math.round(chaud)+' °C'+(Number.isFinite(pluie)?' · Pluie '+pluie+' %':'')};
      });
      if(!jours[date()])throw Error();
      const actuel=current&&jours[current.time?.slice(0,10)||date()];
      if(actuel&&[current.temperature_2m,current.weather_code,current.is_day].every(Number.isFinite))
        Object.assign(actuel,{temperature:current.temperature_2m,code:current.weather_code,jour:current.is_day});
      if(meteoOk(q)&&ville()===v&&!ctrl.signal.aborted)ls(meteoKey(q),{t:Date.now(),ville:v,jours});
    }catch{if(!ctrl.signal.aborted||meteoOk(q))echec=k}
    finally{clearTimeout(delai);requete=null;setTimeout(()=>{if(essai===k)essai=''},echec?15*60e3:1e3);paint()}
  }
  function meteo(d){
    const q=lect(),v=ville(),m=prevision(q,d);
    if(!v)return '<div class="bj-meteo">'+vers('set','Météo de ma ville','Renseignez votre ville dans les réglages du foyer.')+'</div>';
    const txt=m?m.txt:requete?'Prévisions en cours…':'Prévisions indisponibles';
    return meteoOk(q)?`<div class="bj-meteo">${esc(txt)}<small><a target="_blank" rel="noopener noreferrer" href="https://open-meteo.com/">Open-Meteo</a>${!m&&!requete?clic('actualiser','Réessayer','bj-lien'):''}${clic('couper','Désactiver','bj-lien')}</small></div>`:
      `<details class="bj-optmeteo bj-meteo" ${$('body').querySelector('.bj-optmeteo[open]')?'open':''}><summary>Ajouter la météo</summary><p>Alfred enverra uniquement la commune « ${esc(v)} » à Open-Meteo, sans GPS. Les prévisions restent sur cet appareil pendant trois heures.</p>${clic('meteo','Activer la météo')}</details>`;
  }
  const taches=d=>all('taches').filter(t=>!t.fait&&t.date&&t.date<=d&&pourMoi(t))
    .sort((a,b)=>(a.date+(a.heure||'24')).localeCompare(b.date+(b.heure||'24')));
  const rdv=d=>jour(d).filter(pourMoi);
  const finConnue=e=>okH(e.fin)&&e.fin>e.heure;
  const finPrevue=e=>finConnue(e)?minutes(e.fin):minutes(e.heure)+30;
  const restant=(e,d)=>d!==date()||!okH(e.heure)||minutes(e.heure)>=maintenant()||finConnue(e)&&minutes(e.fin)>maintenant();
  const conflit=(d,debut,fin)=>rdv(d).find(e=>okH(e.heure)&&minutes(e.heure)<fin&&finPrevue(e)>debut);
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
  let demain=false,brouillon=null,prochainCalcul='',lecture=0;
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
  function meteoJour(){
    const q=lect(),m=prevision(q,date());
    return {active:adulte()&&meteoOk(q),prevision:m&&adulte()?{...m}:null,ville:ville(),enCours:!!requete};
  }
  function accueil(){
    const b=$('bilanJour');b.hidden=!adulte()||(c.minuteurs>0&&!c.repriseCuisine?.());
    if(b.hidden)return;
    const key=[lect(),date(),maintenant(),ville(),meteoOk(lect())].join('/');
    if(prochainCalcul!==key){prochainCalcul=key;ciel()}
  }
  const icones={
    retour:'M15 5l-7 7 7 7',suite:'M3 12h18m-7-7 7 7-7 7',ok:'M4 12l6 6L20 6',
    moins:'M4 12h16',plus:'M4 12h16M12 4v16',annuler:'M10 5l-6 6 6 6M4 11h10q6 0 6 6v2',
    gens:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6',
    temps:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',alerte:'M12 7v6m0 4h.01'
  };
  const ico=k=>'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icones[k]+'"/></svg>';
  const visage='<img class="bj-alfred" src="icone-180.png" alt="">';
  const profil=()=>'<button class="bj-rond bj-profil" data-va="set" aria-label="Profils et réglages">'+esc(QUI[lect()].slice(0,1).toUpperCase())+'</button>';
  const tete=(label,action='annuler')=>`<div class="bj-tete"><button class="bj-rond" data-journee="${action}" aria-label="Retour">${ico('retour')}</button><span>${esc(label)}</span>${profil()}</div>`;
  const bouton=(k,t,i='suite',disabled=false)=>`<button class="bj-principal" data-journee="${k}" ${disabled?'disabled':''}>${esc(t)}${ico(i)}</button>`;
  const groupe=L=>['','En solo','À deux','À trois'][L.length]||nombre(L.length,'convive');
  const horaire=h=>hh(h).replace(/^0(?=\d)/,'');
  const cap=t=>t.slice(0,1).toUpperCase()+t.slice(1);
  function fil(suivant=false){if(adulte()){brouillon=null;demain=!!suivant;show('bilan')}}
  function ouvrir(){if(adulte()){brouillon=null;demain=maintenant()>minutes(cible(date()))+30&&!discret()&&!org.bilan().demandes;show('bilan')}}
  $('bilanJour').onclick=()=>window.ouvrirMoment?window.ouvrirMoment():fil();

  function ligne(e){
    return `<button class="bj-etape" ${e.action?'data-journee="'+e.action+'"':'data-va="'+e.p+'"'}>
      <time>${okH(e.heure)?horaire(e.heure):'Libre'}</time><i></i><span>${esc(e.titre)}${e.lieu?`<small>${esc(e.lieu)}</small>`:''}</span>
    </button>`;
  }
  function bilan(){
    if(!adulte())return '';
    const d=date(+demain),a=analyse(d),retour=!discret()&&memoire.retour(),o=a.o;
    const {m,r,conv,fait,manque,events,todo,urgent}=a;
    const repas=Object.entries(hor(lect())).filter(([s,h])=>s!=='soir'&&okH(h)&&meal(d,s,lect())&&restant({heure:h},d))
      .map(([s,h])=>({heure:h,titre:c.SLOT[s],lieu:meal(d,s,lect()).plat,p:'menu'}));
    const agenda=[
      ...events.map(e=>({heure:e.heure,titre:e.titre,p:'agenda',lieu:[okH(e.fin)?'Jusqu’à '+horaire(e.fin):'',e.lieu].filter(Boolean).join(' · ')})),
      ...repas,...todo.filter(t=>t.date===d&&okH(t.heure)).map(t=>({heure:t.heure,titre:t.texte,lieu:'À faire',p:'taches'}))
    ];
    if(m||!fait)agenda.push({heure:a.h,titre:'Dîner'+(conv.length>=2?' '+groupe(conv).toLowerCase():''),lieu:m?.plat||'Trouver une idée',action:r?'fiche':m?'':'repas',p:'menu'});
    agenda.sort((a,b)=>(a.heure||'24').localeCompare(b.heure||'24'));
    const alertes=a.alerte.filter(l=>l.expire).length;
    const prix=reserves.bilan(),calme=nVoeux(lect()).calmeLe===d;
    const recu=[...all('taches'),...jour(d).map(e=>({...e,texte:e.titre,agenda:true}))].find(t=>t.date===d&&!t.fait&&t.relais?.de===lect()&&t.relais.etat==='accepte'&&ADU.includes(t.relais.a));
    const demande=org.accueil?.();
    const info=!demain&&demande&&['conflit','refuse','attente'].includes(demande.etat)?
      `<button class="bj-info" data-journee="relais" data-etat="${demande.etat}"><b>${esc(demande.titre)}</b><span>${esc(demande.texte)}</span><strong>${esc(demande.bouton)}</strong></button>`:
      o.demandes&&!demain?`<button class="bj-info" data-journee="relais"><b>${esc(demande?.etat==='recu'?demande.titre:nombre(o.demandes,'demande')+' de relais')}</b><span>Voir la demande</span></button>`:
      recu?`<button class="bj-info bj-ok" data-va="${recu.agenda?'agenda':'taches'}"><b>${ico('ok')}${esc(QUI[recu.relais.a])} a confirmé</b><span>${esc(recu.texte)}${okH(recu.heure)?' à '+horaire(recu.heure):''}</span></button>`:
      a.choc||a.tard?`<button class="bj-info" data-journee="prevu"><b>${esc(a.avert)}</b><span>Ajuster le dîner</span></button>`:
      o.echeances?`<button class="bj-info" data-va="dossiers"><b>Démarches à vérifier</b><span>${esc(a.messages[0])}</span></button>`:'';
    return `<div class="bj bj-page bj-fil">
      <div class="bj-premier">
        <div class="bj-tete"><button class="bj-rond" data-journee="fermer" aria-label="Retour à Alfred">${visage}</button>
          <button data-journee="date" aria-label="${esc(dater(d))}. Voir ${demain?'aujourd’hui':'demain'}">${esc(cap(dater(d)))}</button>${profil()}</div>
        <h2>${demain?'Demain':'Ma journée'}</h2>
        ${info}
        <div class="bj-frise">${agenda.slice(0,info?3:4).map(ligne).join('')}</div>
        <div class="bj-pied">${bouton('prevu','Un imprévu')}
          <div class="bj-raccourcis">${clic('leger','Journée légère','bj-lien')}${clic('date',demain?'Aujourd’hui':'Demain','bj-lien')}${clic('details','Détails','bj-lien')}</div>
        </div>
      </div>
      <section class="bj-suite">
        ${agenda.length>(info?3:4)?'<div class="bj-frise">'+agenda.slice(info?3:4).map(ligne).join('')+'</div>':''}
        <div class="bj-une"><h3>Votre point du jour</h3>
        <p>${esc(a.messages.slice(0,4).join(' ')||'Rien de pressant dans votre agenda.')}</p>
        ${meteo(d)}
        ${cfg.muet?'':`<div class="bj-oral">${clic('lire',lecture?'Arrêter la lecture':'Écouter le point','bj-lien')}${c.externe?'<small>Lecture via ElevenLabs avec vos crédits</small>':''}</div>`}</div>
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
        ${vers('agenda','Agenda',events.length?'':'Aucun autre rendez-vous prévu.')}
        ${vers('taches',todo.length?nombre(todo.length,'tâche')+' à faire':'Mes tâches',todo.slice(0,2).map(t=>(t.date<date()?'En retard · ':'')+t.texte).join(' • '))}
        ${!o.retards&&!o.echeances?vers('dossiers','Mes démarches','Suivre mes dossiers'):''}</div>
        <h3>Dans la cuisine</h3><div class="bj-cadre">
        ${vers('stock',urgent?urgent.nom+' · '+nomJour(urgent.peremption).toLowerCase():'Mes réserves',alertes?nombre(alertes,'date dépassée','dates dépassées')+' à vérifier':urgent?'À utiliser en priorité':'Quantités et dates')}
        ${vers('courses','Courses',prix.projete?'Estimation du mois · '+euro(prix.projete):'Préparer la liste depuis le menu')}
        ${vers('memoire','Ce qu’Alfred retient','Avis et préférences sur cet appareil')}</div>
        ${vers('set','Notifications du matin',LI()?.actif()&&nVoeux(lect()).matin?'Activées':'Réglages des téléphones')}
      </section>
    </div>`;
  }
  // Les propositions restent en mémoire vive jusqu’au bouton de validation.
  // Pour la semaine, filtrer d’abord selon les engagements du soir et les lots à utiliser.
  function selection(d,liste){
    if(!liste.length)return liste;
    const fin=minutes(cible(d)),rd=rdv(d),t=taches(d).filter(t=>t.date===d);
    const occ=[...rd,...t].filter(e=>okH(e.heure)&&minutes(e.heure)<fin&&finPrevue(e)>fin-120).map(finPrevue);
    const retour=Math.max(d===date()?maintenant():0,0,...occ);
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
  // Le bouton « Un imprévu » modifie seulement un brouillon. Une variation conserve les convives.
  const instantane=k=>signature([...S[k]].sort(([a],[b])=>a.localeCompare(b)));
  function recalcul(b){
    b.choix=options(b).filter(o=>o.r.id!==b.original?.rid);b.index=0;
  }
  function proposer(leger=false,{h='',absents=[],d=date(+demain),retard=false}={}){
    if(!adulte())return;
    const original=meal(d,'soir'),fait=reserves.prepare(d,'soir'),conv=personnes(original).filter(q=>!absents.includes(q));
    const heureMenu=cible(d),limite=parseInt(rep(lect()).tempsSoir)||30;
    const initial=c.byId[original?.rid],avant=Math.max(30,initial?duree(initial):limite);
    const occ=rdv(d).filter(e=>okH(e.heure)&&minutes(e.heure)<minutes(heureMenu)&&finPrevue(e)>minutes(heureMenu)-avant).at(-1);
    const retour=h||(occ?heure(finPrevue(occ)):'');
    const dispo=retour?minutes(heureMenu)-minutes(retour):0;
    const max=leger?15:h?20:occ&&dispo>0?Math.min(limite,Math.max(10,dispo)):occ?15:Math.min(60,Math.max(15,limite));
    const b=brouillon={d,q:lect(),leger,original,empreinte:signature(original),conv,max,retour,heureMenu,
      occ:!h&&occ,conserver:false,decaler:!!original,libre:libre(d),changer:!fait,fait,calme:leger,achats:true,
      actions:{},taches:taches(d).filter(t=>t.date===d&&org.proposition(t)),choix:[],index:0,
      profils:instantane('profils'),courses:instantane('courses'),stock:instantane('stock'),retard:retard&&!fait};
    if(b.retard){
      const debut=Math.ceil(Math.max(retour?minutes(retour):minutes(heureMenu)-20,d===date()?maintenant():0,0)/5)*5;
      b.retour=heure(Math.min(1435,debut));b.etape='retour';changerRetour(b,b.retour);
    }else{
      recalcul(b);if(!b.choix.length&&original){b.conserver=true;b.changer=!!h}else if(!b.choix.length)b.changer=false;
      if(!conv.length)b.changer=false;
    }
    show('adapter');
  }
  function imprevu(){demain=false;proposer(false,{retard:true})}
  function leger(){demain=false;proposer(true)}
  function idee(){demain=false;proposer()}
  function calcul(b){
    const choix=b.choix[b.index],r=b.conserver?c.byId[b.original?.rid]:choix?.r;
    const depart=Math.max(okH(b.retour)?minutes(b.retour):0,b.d===date()?maintenant():0);
    const fin=Math.max(minutes(b.heureMenu),depart+(r?duree(r):0));
    const change=b.changer&&!b.fait&&!!b.conv.length&&!!(r||b.conserver&&b.original);
    const remplace=change&&b.original&&!b.conserver&&r?.id!==b.original.rid;
    const h=fin>=1440?'':heure(fin),choc=r&&conflit(b.d,fin-duree(r),fin);
    return {r,choix,fin,h,choc,change,remplace};
  }
  function changerRetour(b,h){
    b.retour=h;
    // Le curseur filtre un classement local, sans réévaluer toutes les préférences à chaque pixel.
    const key=b.conv.join('/')+'|'+c.revision+'|'+c.CAT.length;
    if(b.cleOptions!==key){
      b.rapides=options({...b,max:60}).filter(o=>o.r.id!==b.original?.rid);
      b.cleOptions=key;
    }
    const dispo=minutes(b.heureMenu)-Math.max(minutes(h),b.d===date()?maintenant():0);
    b.max=dispo<10?15:Math.min(dispo,60);b.index=0;b.choix=b.rapides.filter(o=>duree(o.r)<=b.max);
    // S’il n’y a aucun plat à temps, le récapitulatif indique toujours le véritable horaire.
    if(!b.choix.length&&b.max<20){b.max=20;b.choix=b.rapides.filter(o=>duree(o.r)<=b.max)}
    b.conserver=false;
  }
  function jourRetour(b){
    const r=c.byId[b.original?.rid],dispo=minutes(b.heureMenu)-Math.max(minutes(b.retour),b.d===date()?maintenant():0);
    const {h}=calcul(b),ancien=calcul({...b,conserver:true});
    const dureeAvant=r?'Le plat prévu prend '+duree(r)+' min. ':'';
    const conseil=!h?'Trop tard pour ce soir. Avancez le retour.':!b.choix.length?'Ajustez vos préférences pour trouver un autre plat.':
      h===b.heureMenu?'Je peux garder le dîner à '+horaire(h)+'.':'Je peux proposer un dîner à '+horaire(h)+'.';
    const titre=dispo>0?dispo+' min pour cuisiner':'Dîner à décaler';
    b.gardeAffiche=ancien.h;
    const garder=b.original&&r&&ancien.h&&ancien.h!==b.heureMenu&&ancien.change&&(!interdit(r,'')&&!b.conv.some(q=>r.sans?.includes(q)));
    return `<div class="bj-conseil">${visage}<div><b>${titre}</b><p>${dureeAvant+conseil}</p></div></div>
      ${bouton('voir',b.choix.length?'Voir le dîner proposé':'Ajuster les options','suite',!h&&!!b.choix.length)}
      ${garder?clic('garder','Garder le plat et dîner à '+horaire(ancien.h),'bj-second'):clic('annuler',b.original&&ancien.h===b.heureMenu?'Garder le dîner à '+horaire(b.heureMenu):'Annuler','bj-second')}`;
  }
  function retourMaison(b){
    const v=minutes(b.retour);
    if(b.min==null||v<b.min||v>b.min+100||(v-b.min)%5!==0)b.min=Math.max(0,Math.min(1339,v-60));
    const base=b.min;
    return `<div class="bj bj-page bj-adapter bj-retard">
      ${tete('Un imprévu')}
      <h2>Je rentre<br><em>plus tard.</em></h2>
      <div class="bj-reglage">
        <label class="bj-tag" for="bj-curseur">Retour à la maison${demain?' demain':''}</label>
        <div class="bj-heure">
          <button class="bj-rond" data-journee="moins" aria-label="Retirer cinq minutes">${ico('moins')}</button>
          <label><output id="bj-heure" for="bj-curseur">${horaire(b.retour)}</output><input type="time" aria-label="Choisir une heure de retour" data-bj="direct" value="${b.retour}"></label>
          <button class="bj-rond" data-journee="plus" aria-label="Ajouter cinq minutes">${ico('plus')}</button>
        </div>
        <div class="bj-plage">
          <input type="range" id="bj-curseur" min="${base}" max="${base+100}" step="5" value="${v}" style="--progress:${v-base}%" aria-valuetext="${horaire(b.retour)}">
          <div>${[0,50,100].map(n=>'<span>'+horaire(heure(base+n))+'</span>').join('')}</div>
        </div>
      </div>
      <div class="bj-delai" aria-live="polite">${jourRetour(b)}</div>
    </div>`;
  }
  const coche=(k,t,ok)=>`<label class="bj-check"><input type="checkbox" data-bj="${k}" ${ok?'checked':''}><span>${esc(t)}</span></label>`;
  const ligneImpact=(txt,ok=true)=>`<div class="bj-impact ${ok?'':'bj-vigilance'}">${ico(ok?'ok':'alerte')}<span>${esc(txt)}</span></div>`;
  function titrePlat(t){
    const parts=t.split(/, | au (?=.{8,})/);
    const coupe=parts[0].length>=7&&parts.length>1;
    return `<h2>${esc(coupe?parts.shift():t)}</h2>${coupe?'<p>'+esc(cap(parts.join(', ').replaceAll(' & ',' et ')))+'</p>':''}`;
  }
  function adapter(){
    const b=brouillon;
    if(!adulte()||b?.q!==lect())return '';
    if(b.etape==='retour')return retourMaison(b);
    if(b.etape==='valide')return confirmation(b);
    const {r,choix,fin,h,choc,change,remplace}=calcul(b),{d,original,conv,leger}=b;
    const plat=change?r?.titre||original.plat:'',debut=fin-(r?duree(r):0);
    const actions=Object.values(b.actions).filter(Boolean).length;
    const valide=(!b.changer||change&&h)&&(change||b.calme||actions);
    const report=remplace&&b.decaler&&b.libre;
    const o=change&&r?portionsPour(r,conv):null,nb=o?reserves.manquants(o,d):0;
    const illustre=change&&r?.ph;
    const remarques=[];
    if(change&&r){
      if(!b.conserver&&choix.connu)remarques.push('Vous l’avez marqué comme adapté aux jours difficiles.');
      else if(!b.conserver&&choix.avis>0)remarques.push('Déjà apprécié à table.');
      if(!b.conserver&&choix.priorite)remarques.push('À utiliser bientôt · '+choix.priorite.nom+'.');
      remarques.push(euro(coutPart(o))+' environ pour '+nomGroupe(conv)+'.');
    }
    b.affiche=h;
    return `<div class="bj bj-page bj-adapter bj-proposition ${illustre?'bj-illustre':''} ${leger?'bj-leger':''}">
      <div class="bj-hero">
        ${illustre?photo(r):''}
        <div class="bj-tete">
          <button class="bj-rond" data-journee="retour" aria-label="Retour">${ico('retour')}</button>
          <b>${leger?'Journée légère':demain?'Demain soir':''}</b>
          <button class="bj-personnes" data-journee="editer" aria-label="Ajuster les convives et les horaires">${ico('gens')}${groupe(conv)}</button>
        </div>
      </div>
      <div class="bj-fiche">
        ${change?`<div class="bj-horaire">
          <span class="bj-tag">${h?horaire(heure(debut))+ico('suite')+horaire(h):'Trop tard pour ce soir'}</span>
          ${r?'<span>'+ico('temps')+duree(r)+' min</span>':''}
        </div>`:''}
        <div class="bj-nom">${titrePlat(plat||(b.fait?'Dîner déjà préparé':!conv.length?'Qui dîne à la maison ?':!b.choix.length?'Aucune idée pour cette durée':'Dîner inchangé'))}</div>
        <div class="bj-impacts">
          ${o?ligneImpact(nb?nombre(nb,'ingrédient')+' à vérifier.':'Tout est déjà en réserve.',!nb):''}
          ${change&&h?ligneImpact('Le dîner '+(h===b.heureMenu?'reste à ':'passe à ')+horaire(h)+'.'):''}
          ${remplace?ligneImpact(report?'« '+original.plat+' » passe '+(report===date(1)?'à demain.':'au '+dater(report)+'.'):'« '+original.plat+' » sera remplacé sans report.',!!report):''}
          ${change&&(!b.conserver||signature(personnes(original))!==signature(conv))?ligneImpact(b.achats?'Courses recalculées après validation.':'Liste de courses inchangée.'):''}
          ${change&&choc?ligneImpact('Créneau à vérifier avec « '+choc.titre+' ».',false):''}
          ${leger&&change&&r&&!memoire.convient(r)?ligneImpact('Choix rapide, sans indication de tolérance.',false):''}
          ${b.calme?ligneImpact('Rappels facultatifs en pause '+nomJour(d).toLowerCase()+'.'):''}
          ${actions?ligneImpact(nombre(actions,'tâche concernée','tâches concernées')+'. Les relais exigent un accord.'):''}
          ${b.changer&&!change?ligneImpact(!conv.length?'Choisissez au moins une personne.':'Essayez une durée plus longue.',false):''}
        </div>
        ${bouton('valider',leger?'Alléger ma journée':'Valider le changement','ok',!valide)}
        <div class="bj-choix">
          ${!b.conserver&&b.choix.length>1&&change?clic('autre','Une autre idée','bj-second'):''}
          ${clic('editer','Ajuster','bj-second')}
        </div>
        ${illustre?`<small class="bj-credit">Photo indicative${r.ph.startsWith('d-')?` · <a href="credits-photos.html#${esc(r.ph)}" target="_blank" rel="noopener noreferrer">Crédits photo</a>`:''}</small>`:''}
        <section class="bj-edition" ${b.edition||!valide?'':'hidden'}>
          <h3>Ajuster la journée</h3>
          ${remarques.length?'<p>'+esc(remarques.join(' '))+'</p>':''}
      <div class="bj-cadre">
      ${!b.fait&&!b.choix.length&&!b.changer?'<p>Aucune idée pour cette durée. Cochez le dîner pour ajuster le temps disponible.</p>':''}${b.fait?'<p>Dîner déjà préparé. Les quantités restent inchangées.</p>':coche('changer','Adapter le dîner',b.changer)}
      ${b.changer?`<div class="bj-champs"><label>Retour prévu<input type="time" data-bj="retour" value="${esc(b.retour)}"></label>
       <label>Temps total<select data-bj="max">${[...new Set([10,15,20,25,30,35,45,60,b.max])].sort((a,b)=>a-b).map(n=>`<option value="${n}" ${b.max===n?'selected':''}>${n} min</option>`).join('')}</select></label></div>
       ${b.occ?`<small>Retour estimé 30 min après le début de « ${esc(b.occ.titre)} ». Corrigez l’heure si besoin.</small>`:''}
       <strong>À table</strong><div class="bj-gens">${ids.map(q=>`<button data-personne="${esc(q)}" aria-pressed="${conv.includes(q)}">${esc(QUI[q])}</button>`).join('')}</div>
       ${original?coche('conserver','Garder le plat prévu · '+original.plat,b.conserver):''}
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
          <div class="bj-recap">${clic('apercu','Revoir la proposition','solid')}${clic('annuler','Annuler','bj-lien')}</div>
        </section>
      </div>
    </div>`;
  }

  // Ne retenir que les lignes réellement modifiées. Un changement concurrent bloque le
  // retour arrière au lieu d'écraser l'autre téléphone, une recette cuisinée ou des achats.
  function peutAnnuler(b){
    return b.d>=date()&&b.q===lect()&&adulte()&&b.modifs.length&&
      b.modifs.every(({k,id,apres})=>signature(S[k].get(id))===apres&&
        (k!=='menu'||!S.preparations.has(id+'_famille')))&&
      b.profils===instantane('profils')&&(!b.modifs.some(m=>m.k==='courses')||b.stock===instantane('stock'));
  }
  function annulerChangement(b){
    if(!peutAnnuler(b))return toast('La journée a changé depuis. Vos nouvelles données sont conservées.');
    brouillon=null;
    c.ensemble(()=>{for(const {k,id,avant} of b.modifs)write(k,id,avant??null)});
    show('bilan');
  }
  function confirmation(b){
    const {d,report,menu,conv,heureDebut}=b,l=LI();
    const encore=menu&&signature(meal(d,'soir'))===signature(menu);
    const partenaire=QUI[ADU.find(q=>q!==lect())],lie=l?.lie();
    const partageOk=lie&&l.etat==='ok'&&!l.attente&&l.vu>b.dernierEnvoi;
    const partage=!lie?'Enregistré sur cet appareil':partageOk?'Menu partagé avec '+partenaire:l.etat==='hors'||l.etat==='refuse'?'Enregistré ici, synchronisation en attente':'Synchronisation en cours…';
    const cuisine=encore&&c.byId[menu.rid]&&!b.conserver&&!reserves.prepare(d,'soir');
    const message=!encore?'Le menu a changé depuis.':('Dîner à '+horaire(menu.heure)+(conv.length===3?' pour vous trois.':' pour '+nomGroupe(conv)+'.'));
    const libre=report&&meal(report,'soir');
    return `<div class="bj bj-page bj-adapter bj-confirmation">
      ${tete('Ma soirée')}
      <div class="bj-succes">${ico('ok')}</div>
      <h2>C’est prévu.</h2><p>${esc(message)}</p>
      <div class="bj-resume">
        <div><span class="bj-tag">${demain?'Demain soir':'Ce soir'}</span><b>${esc(meal(d,'soir')?.plat||'Dîner retiré')}</b></div>
        ${libre?`<div><span class="bj-tag">${esc(nomJour(report))} soir</span>${esc(libre.plat)}</div>`:encore&&heureDebut?`<div><span class="bj-tag">Début de la préparation</span>${horaire(heureDebut)}</div>`:''}
      </div>
      <div class="bj-partage" aria-live="polite">${ligneImpact(partage,!lie||partageOk)}</div>
      ${b.relais?'<p>Relais en attente de réponse.</p>':''}
      <div class="bj-pied">
        ${bouton(cuisine?'cuisine':'annuler',cuisine?'Passer en cuisine':'Voir la fin de soirée')}
        ${peutAnnuler(b)?clic('defaire',ico('annuler')+'Annuler le changement','bj-second'):'<p>Votre planning a changé depuis la validation.</p>'}
      </div>
    </div>`;
  }
  function valider(){
    const b=brouillon;
    if(!b||b.q!==lect()||!adulte()||c.panel!=='adapter'||b.etape==='valide')return;
    const {d,original}=b,{r,change,remplace,h,fin}=calcul(b);
    const report=remplace&&b.decaler&&b.libre;
    const taches=b.taches.map((t,i)=>[t,b.actions[i]]).filter(([,v])=>v);
    if(b.changer&&(!change||!h)||!change&&!taches.length&&!b.calme)return;
    const perime=d<date()||instantane('profils')!==b.profils||change&&(
      signature(meal(d,'soir'))!==b.empreinte||reserves.prepare(d,'soir')||b.affiche!==h||
      b.stock!==instantane('stock')||b.achats&&b.courses!==instantane('courses')||
      r&&(interdit(r,'')||!b.conserver&&duree(r)>b.max||b.conv.some(q=>r.sans?.includes(q)))||
      report&&(meal(report,'soir')||S.preparations.has(report+'_soir_famille')))||
      taches.some(([t,a])=>signature(t)!==signature({id:t.id,...S.taches.get(t.id)})||!org.proposition(t)||
        a==='demain'&&(t.repete||t.urgent||t.priorite));
    if(perime){brouillon=null;show('bilan');return toast('La journée a changé. Vérifiez la nouvelle proposition.')}
    b.dernierEnvoi=LI()?.vu||0;
    const modifs=[];
    const memoriser=(k,id,op)=>{
      const avant=S[k].get(id);op();const apres=signature(S[k].get(id));
      if(signature(avant)!==apres)modifs.push({k,id,avant,apres});
    };
    const modifier=(k,id,v)=>memoriser(k,id,()=>write(k,id,v));
    c.ensemble(()=>{
      if(change){
        const menu=b.conserver?{...original}:{plat:r.titre,rid:r.id};
        b.menu={...menu,date:d,moment:'soir',heure:h,convives:b.conv};
        b.report=report;b.heureDebut=r?heure(fin-duree(r)):'';
        modifier('menu',d+'_soir',b.menu);
        if(report)modifier('menu',report+'_soir',{...original,date:report,moment:'soir'});
        if(b.achats&&(!b.conserver||signature(personnes(original))!==signature(b.conv)))reserves.calcCourses(7,modifier);
      }
      for(const [t,a] of taches){
        if(a==='demain')modifier('taches',t.id,{...S.taches.get(t.id),date:suivant(d)});
        if(a==='relais')memoriser('taches',t.id,()=>org.demander(t.id));
      }
      if(b.calme)memoriser('reglages','notif',()=>pause(d));
      b.modifs=modifs;b.relais=taches.some(([,a])=>a==='relais');
      if(change)b.etape='valide';
    });
    if(change)show('adapter');
    else{brouillon=null;show('bilan');toast('Journée ajustée.',()=>annulerChangement(b))}
  }
  addEventListener('alfred-lien',()=>{if(c.panel==='adapter'&&brouillon?.etape==='valide')paint()});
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
      proposer(leger,{h,absents,retard:!leger&&!h&&!absents.length});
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
    else if(k==='direct'&&okH(t.value))changerRetour(b,t.value);
    else if(k==='retour'){b.retour=t.value;b.occ=null}
    else if(k&&t.type==='checkbox')b[k]=t.checked;
    else return;
    paint(true);
  });
  // Le curseur reste dans le DOM pendant le glissement, y compris sur écran tactile.
  $('body').addEventListener('input',e=>{
    const t=e.target,b=brouillon;
    if(t.id!=='bj-curseur'||!adulte()||b?.q!==lect()||c.panel!=='adapter'||b.etape!=='retour')return;
    changerRetour(b,heure(+t.value));t.style.setProperty('--progress',(+t.value-b.min)+'%');
    t.setAttribute('aria-valuetext',horaire(b.retour));$('bj-heure').textContent=horaire(b.retour);
    $('body').querySelector('[data-bj=direct]').value=b.retour;
    $('body').querySelector('.bj-delai').innerHTML=jourRetour(b);
  });
  $('body').addEventListener('click',e=>{
    const t=e.target.closest('button'),a=t?.dataset.journee,p=t?.dataset.personne,b=brouillon;
    if(!adulte()||(!a&&!p))return;
    const haut=()=>{$('body').scrollTop=0;paint(true)};
    if(p&&b&&b.q===lect()&&ids.includes(p)){b.conv=ids.filter(q=>p===q?!b.conv.includes(q):b.conv.includes(q));recalcul(b);paint(true);return}
    switch(a){
      case 'fermer':c.hide();break;
      case 'relais':{const o=org.accueil?.();if(o?.etat===(t.dataset.etat||'recu'))o.action();else show('taches');break}
      case 'details':$('body').querySelector('.bj-suite')?.scrollIntoView({block:'start'});break;
      case 'lire':lire();break;
      case 'date':stop();demain=!demain;haut();break;
      case 'prevu':proposer(false,{retard:true});break;
      case 'leger':case 'repas':proposer(a==='leger');break;
      case 'plus':case 'moins':changerRetour(b,heure(Math.min(1439,Math.max(0,minutes(b.retour)+(a==='plus'?5:-5)))));paint(true);break;
      case 'voir':b.etape='choix';b.edition=false;b.conserver=false;haut();break;
      case 'garder':b.conserver=true;b.achats=false;b.affiche=b.gardeAffiche;valider();break;
      case 'editer':b.edition=true;paint(true);$('body').querySelector('.bj-edition')?.scrollIntoView({block:'start'});break;
      case 'apercu':b.edition=false;haut();break;
      case 'retour':
        if(b?.retard){
          // Revenir au sélecteur ne doit pas valider ensuite des tâches laissées hors du récapitulatif.
          b.etape='retour';b.changer=!b.fait;b.actions={};b.achats=true;
          b.conv=personnes(b.original);changerRetour(b,okH(b.retour)?b.retour:b.heureMenu);haut();
        }
        else{brouillon=null;show('bilan')}
        break;
      case 'autre':if(b?.choix.length){b.index=(b.index+1)%b.choix.length;haut()}break;
      case 'valider':valider();break;
      case 'defaire':if(b?.etape==='valide')annulerChangement(b);break;
      case 'cuisine':
        if(b?.q===lect()&&b.etape==='valide'&&b.menu?.rid&&signature(b.menu)===signature(meal(b.d,'soir'))&&!reserves.prepare(b.d,'soir')){
          if(c.cuisinerJour)c.cuisinerJour(b.menu.rid,b.d);else c.ouvrirFiche(b.menu.rid,'adapter',b.d);
        }else toast('Le dîner a changé. Vérifiez votre menu.');
        break;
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
  return {accueil,bilan,adapter,voix,ouvrir,rappel,tick,stop,selection,fil,imprevu,leger,idee,meteoJour,diagnostic:()=>adulte()?analyse(date()):null};
};
