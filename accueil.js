/* Une seule scène, trois moments. Les aperçus ne modifient jamais l’heure réelle. */
window.installerAccueil=function(c,fil){
  'use strict';
  const {$,lect,plus,iso,cfg}=c,body=document.body, moment=$('moment');
  const boutons=[...$('creneaux').querySelectorAll('button')],photo=$('platAccueil');
  const titres=['Ce matin','Après-midi','Ce soir'],periodes=['matin','apres','soir'];
  const photoLocale=s=>typeof s==='string'&&/^(?:photos\/)?[\w-]+\.webp$/.test(s)?'photos/'+s.split('/').pop():'';
  const texte=(e,v)=>{if(e.textContent!==v)e.textContent=v};
  const afficherHeure=$('apercuHeure'),dialogue=$('validerRelais');
  const horsAccueil='.scene,.qz,.cuisine,.idees,.ecrit,.occupe,.saisie,.montre,.revue,.enfant,.calm,.open';
  let choisir=-1,actuel=0,monJour='',rafraichir,vue='',disponible=false,empreinte='',compact=false;
  let visibleDepuis=0,dernierProfil='',vu=false;
  const actif=()=>disponible&&!moment.hidden&&!body.matches(horsAccueil);
  function sync(){
    const ok=actif();
    body.classList.toggle('accueil',ok);
    if(!ok&&dialogue.open)dialogue.close();
    if(ok&&!visibleDepuis)visibleDepuis=Date.now();
    if(!ok&&visibleDepuis){
      if(Date.now()-visibleDepuis>1800)vu=true;
      visibleDepuis=0;
    }
  }
  function revenir(){
    choisir=-1;
    if(vu||visibleDepuis&&Date.now()-visibleDepuis>1800)compact=true;
  }
  function masquer(){
    disponible=false;sync();
  }
  function cadre(){
    const limite=$('creneaux').getBoundingClientRect();
    return limite.height?limite.top:moment.getBoundingClientRect().top;
  }
  function cadrer(w,h){
    const bas=Math.min(h,cadre()+9);
    const haut=$('bonjourJour').getBoundingClientRect().bottom+3;
    const largeur=Math.max(0,Math.min(w*.665,(bas-haut)/1.21));
    return {x:w/2,y:bas-1.25*largeur,w:largeur};
  }
  function consulter(i){
    if(!actif()||i<0||i>2||boutons[i].hidden)return;
    choisir=i===actuel?-1:i;rafraichir?.();
  }
  boutons.forEach((b,i)=>b.onclick=()=>consulter(i));
  let depart=null;
  $('app').addEventListener('touchstart',ev=>{
    depart=actif()&&ev.touches.length===1&&!ev.target.closest('dialog,#timers,.top')?ev.touches[0]:null;
  },{passive:true});
  $('app').addEventListener('touchend',ev=>{
    if(!depart)return;
    const p=depart;depart=null;
    if(!ev.changedTouches.length||!actif()||$('creneaux').hidden||p.clientX<22||p.clientX>innerWidth-22)return;
    const dx=ev.changedTouches[0].clientX-p.clientX,dy=ev.changedTouches[0].clientY-p.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.8)consulter((choisir<0?actuel:choisir)+(dx<0?1:-1));
  },{passive:true});
  $('app').addEventListener('touchcancel',()=>{depart=null},{passive:true});
  // Les deux personnes doivent connaître l’objet du relais avant toute modification.
  function proposer(o){
    if(!actif()||dialogue.open)return;
    const dest=o.destinataire;
    texte($('aQuiRelais'),'Aujourd’hui · '+o.heure);
    texte($('titreRelais'),'Demander à '+dest+' ?');
    texte($('sujetRelais'),o.sujet);
    texte($('infoRelais'),'Le relais restera à confirmer par '+dest+'.');
    texte($('envoyerRelais'),'Envoyer la demande');
    $('envoyerRelais').onclick=()=>{
      if(!dialogue.open)return;
      dialogue.close();
      if(actif())o.action(); // L’organisation revalide le profil, les deux horaires et la liaison.
    };
    dialogue.showModal();
  }
  photo.onerror=()=>{photo.hidden=true;body.classList.remove('avecPlat')};
  const signature=rel=>JSON.stringify([rel?.sujet,rel?.destinataire,rel?.horaire,rel?.etat]);
  function afficher(a,rel,normal,discret,m,reprise,actualiser){
    const cle=iso(plus(0))+'/'+lect();
    if(monJour!==cle){
      monJour=cle;compact=false;vu=false;choisir=-1;
      if(dialogue.open)dialogue.close();
    }
    const profil=String(cfg.nom||'');
    if(dernierProfil!==profil) {dernierProfil=profil;texte($('profilAccueil').firstElementChild,profil[0].toUpperCase())}
    disponible=true;rafraichir=actualiser;
    const vueDuJour=window.momentsAccueil(c,a,rel,normal,discret,m);
    const maintenant=m<720?0:m<1080?1:2;
    if(actuel!==maintenant||discret||reprise||rel?.etat==='accepte'&&empreinte&&empreinte!==signature(rel))choisir=-1;
    actuel=maintenant;
    const index=choisir<0?actuel:choisir;
    const courant=choisir<0;
    let o=courant?(reprise||vueDuJour.courant):vueDuJour[periodes[index]];
    const confirme=courant&&!discret&&!reprise&&rel?.etat==='accepte'&&rel.date===iso(plus(0));
    // Une confirmation prend une ligne. Le créneau permet toujours de rouvrir le relais.
    const suite=confirme&&a.r&&a.conv.includes(lect())&&!a.fait&&vueDuJour.soir?.photo&&rel.horaire<a.h;
    if(suite)o=vueDuJour.soir;
    const conflit=!!o.conflit;
    const minuteConflit=conflit&&c.okH(o.horaire)?+o.horaire.slice(0,2)*60 + +o.horaire.slice(3):Infinity;
    const urgence=conflit&&(!courant||minuteConflit-m<=90||minuteConflit<[720,1080,1440][actuel]);
    const src=photoLocale(o.photo);
    const plat=!!src&&(!courant||compact||confirme||reprise||m>=17*60);
    const panorama=!courant&&!urgence&&!plat;
    const mode=urgence?'urgence':plat?'repas':panorama?'panorama':'bonjour';
    const focus=!!suite;
    if(plat&&photo.getAttribute('src')!==src){photo.hidden=false;photo.src=src}
    body.classList.toggle('avecPlat',!!plat&&!photo.hidden);
    body.classList.toggle('urgence',urgence);
    body.classList.toggle('panorama',panorama);
    body.classList.toggle('apercu',!courant);
    body.classList.toggle('compact',compact&&courant);
    const ambiance=courant?'direct':periodes[index];
    if(body.dataset.horizon!==ambiance)body.dataset.horizon=ambiance;
    const nom=cfg.nom||'';
    $('bonjourJour').classList.toggle('nomLong',nom.length>8);
    const description=focus?rel.titre+(rel.horaire?' · '+vueDuJour.courant.heure:''):urgence?'Deux engagements se croisent':plat?o.kicker.replace(/^En cuisine · /,'').replace(/ à \d+ h.*/,''):titres[index];
    texte(afficherHeure.firstElementChild,description);
    texte(afficherHeure.lastElementChild,focus?'C’est réglé.':urgence?o.heure:plat?(o.etat==='reprise'?'En cuisine.':o.heure||'À table.'):o.heure||'Aujourd’hui');
    $('creneaux').hidden=!!(discret||reprise);
    for(let i=0;i<3;i++){
      const b=boutons[i],k=vueDuJour[periodes[i]];
      const libelle=i===actuel?'Maintenant':k?.conflit&&k.heure?k.heure:titres[i];
      texte(b,libelle);
      b.setAttribute('aria-pressed',String(i===index));
      b.setAttribute('aria-label',libelle===k.heure?titres[i]+' à '+libelle:libelle);
      b.classList.toggle('aVoir',!!k.conflit&&i!==actuel);
    }
    for(const [i,s] of [...$('legendeAccueil').children].entries())texte(s,(o.conflit?.[i]||''));
    const identite=[index,mode,o.etat,o.titre].join('/');
    if(vue!==identite){
      vue=identite;moment.scrollTop=0;
      if(!body.classList.contains('immobile')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        if(mode==='repas'||mode==='urgence')$('artsAccueil').animate?.([{opacity:.42},{opacity:1}],{duration:420,easing:'ease-out'});
        $('texteMoment').animate?.([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
      }
    }
    const sig=signature(rel);
    if(sig!==empreinte&&dialogue.open)dialogue.close();
    empreinte=sig;
    sync();
    const afficherFil=o.bouton!=='Voir ma journée'&&!reprise;
    $('tirer').hidden=!afficherFil;
    const retour=()=>consulter(actuel);
    $('tirer').firstChild.textContent=focus?'Voir le relais ':!courant?'Revenir à maintenant ':'Voir ma journée ';
    $('tirer').setAttribute('aria-label',$('tirer').firstChild.textContent.trim());
    $('tirer').onclick=focus?rel.action:!courant?retour:fil;
    if(o.etat==='conflit')return {...o,kicker:urgence?'À organiser':o.heure+' · À organiser',
      bouton:'Proposer le relais',action:()=>proposer(o)};
    if(rel?.etat==='attente'&&o.etat==='attente'&&rel.date===iso(plus(0))&&c.okH(rel.horaire)){
      const delai=+rel.horaire.slice(0,2)*60 + +rel.horaire.slice(3)-m;
      if(delai>0&&delai<=90)return {...o,kicker:'Dans '+delai+' min · À confirmer',titre:'Toujours sans réponse',texte:o.texte+' · '+o.titre};
    }
    if(plat&&!focus)return {...o,kicker:o.etat==='reprise'?o.kicker:'À table'};
    return o;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&actif()&&visibleDepuis&&Date.now()-visibleDepuis>=1800)vu=true;
  });
  return {afficher,masquer,cadrer,actif,sync,revenir};
};
