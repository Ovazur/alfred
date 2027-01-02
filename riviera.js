/* Le décor s’adapte à l’heure et aux données que le foyer a choisi de renseigner.
   L’accueil ne crée ni tâche ni inscription et ne fait aucun appel d’IA. */
window.installerRiviera=function(c){
  'use strict';
  const {$,journee,org,cfg,lect,esc,estEnf,rep,QUI,plus,iso,okH,hor,ls,show}=c;
  const corps=document.body, moment=$('moment'),paysage=$('land'),orb=$('orb'),menu=$('raccourcis');
  const date=(n=0)=>iso(plus(n)),hm=h=>okH(h)?h.replace(/^0/,'').replace(':',' h ').replace(' h 00',' h'):'';
  const minutes=h=>+h.slice(0,2)*60 + +h.slice(3);
  const aHeure=m=>Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');
  const petit=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
  const cote=()=>cfg.nom===QUI[lect()]&&!estEnf();
  const icone=(d,v=24)=>'<svg viewBox="0 0 '+v+' '+v+'" aria-hidden="true"><path d="'+d+'"/></svg>';
  const chemins={
    dossiers:'M6 3h8l5 5v13H5V3h1M14 3v5h5m-10 5h6m-6 4h4',
    rythme:'M20 9a8.6 8.6 0 1 0 .1 5M21 5v5h-5',
    leger:'M12 20S2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-10 12-10 12Z',
    retard:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9Zm-9-6v6l4 2',
    photo:'M3 8h4l2-3h6l2 3h4v12H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    frigo:'M5 5q0-2 2-2h10q2 0 2 2v14q0 2-2 2H7q-2 0-2-2ZM5 10h14m-11-4v1m0 6v3',
    ticket:'M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-3-1-2 1-2-1-3 1-2-1-2 1ZM9 8h6m-6 4h6m-6 4h2',
    ecrire:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
    demain:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-10 3 3 3-3 3',
    memoire:'M4 5q4-3 8 0 4-3 8 0v15q-4-3-8 0-4-3-8 0ZM12 5v15',
    son:'M3 9h4l5-4v14l-5-4H3ZM16 9l5 6m-5 0 5-6',
    regler:'M12 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8Zm-8 9q0-6 8-6t8 6',
    soleil:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
    nuit:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
    gris:'M7 18h10a4 4 0 1 0 0-8 6 6 0 0 0-11.6-.4A4.3 4.3 0 0 0 7 18Z',
    pluie:'M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 .4 4 4 0 0 1 1 8M9 15l-1 4m5-4-1 5m5-4-1 4'
  };
  function ciel(h){
    const meteo=journee.meteoJour(),m=meteo.prevision;
    const averse=m?.code>=51,gris=averse||m?.code>=2;
    paysage.toggleAttribute('data-gris',gris);paysage.toggleAttribute('data-averse',averse);
    if(averse&&!$('pluie').childElementCount){
      for(let i=0;i<34;i++){
        const s=document.createElement('span');
        s.style.cssText='left:'+(i*43.7%114).toFixed(2)+'%;animation-delay:-'+(i*.39).toFixed(2)+'s;animation-duration:'+(1.1+(i%7)*.13)+'s';
        $('pluie').append(s);
      }
    }
    const b=$('met');b.hidden=!cote();
    const symbole=averse?'pluie':gris?'gris':(m?.jour===0||(!m&&(h>=20||h<6)))?'nuit':'soleil';
    const valeur=Number.isFinite(m?.temperature)?Math.round(m.temperature)+'°':Number.isFinite(m?.max)?'Max. '+m.max+'°':meteo.enCours?'…':'';
    const label=m?.txt||'Voir la météo dans ma journée';
    const key=symbole+valeur+label;
    if(b.dataset.meteo!==key){
      b.dataset.meteo=key;b.setAttribute('aria-label',label);b.title=label;
      b.innerHTML=icone(chemins[symbole])+esc(valeur);
    }
  }
  let commande,retour='',pause='',dernier='',recalcul=0;
  const fil=()=>journee.fil(false),suivant=()=>journee.fil(true);
  const discret=()=>rep(lect()).proactif==='Seulement quand je demande'||c.nVoeux(lect()).calmeLe===date();
  const propose=(kicker,titre,texte,bouton,action=fil,meta={})=>({kicker,titre,texte,bouton,action,...meta});
  const accueil=window.installerAccueil(c,fil);
  function decision(a,m,r){
    if(discret())return propose('À votre rythme','Ma journée','Les suggestions sont en pause. Le programme reste accessible.','Voir ma journée');
    if(r)return r;
    if(a?.o?.echeances)return propose('À vérifier','Mes démarches','Une échéance approche. Retrouvez les détails sur ce téléphone.','Voir les démarches',()=>show('dossiers'));
    const present=a?.conv.includes(lect()),heure=minutes(a.h),soiree=present&&!a.fait&&m<heure+30;
    if(soiree&&(a.choc||a.tard))return propose('Dîner à '+hm(a.h),'On ajuste le dîner ?',a.choc?'Un rendez-vous tombe pendant la préparation. Je peux proposer plus rapide.':'Le temps prévu est dépassé. On peut décaler le dîner ou changer le plat.','Ajuster le dîner',journee.imprevu);
    const evt=c.suite(16).find(e=>e.v&&iso(new Date(e.t))===date());
    if(evt&&evt.t-Date.now()<=90*60e3)return propose('À '+hm(evt.h),evt.l,evt.s||'Dans '+Math.max(1,Math.round((evt.t-Date.now())/60000))+' minutes.','Voir ma journée',fil,{horaire:evt.h});
    if(soiree&&a.r&&m>=Math.min(17*60,heure-a.t-30)){
      const manque=a.manque?' · '+a.manque+' ingrédient'+(a.manque>1?'s':'')+' à vérifier':'';
      return propose('Dîner à '+hm(a.h),a.r.titre,a.t+' min · Commencer à '+aHeure(Math.max(0,heure-a.t))+manque+'.','Voir la recette',()=>c.ouvrirFiche(a.r.id,'bilan',date()),{horaire:a.h,rid:a.r.id})
    }
    const frais=a.urgent;
    if(frais&&soiree&&!a.r)return propose('À utiliser bientôt',frais.nom,'Ce produit est dans vos réserves. Je peux en tenir compte pour ce soir.','Voir mes réserves',()=>show('stock'));
    if(evt)return propose('Aujourd’hui à '+hm(evt.h),evt.l,evt.s||'Retrouvez les horaires et les autres moments de la journée.','Voir ma journée',fil,{horaire:evt.h});
    if(a.todo.length){
      const t=a.todo[0],n=a.todo.length;
      return propose('À faire aujourd’hui',t.texte,n>1?(n-1)+' autre'+(n>2?'s':'')+' tâche'+(n>2?'s':'')+' à suivre.':'C’est la dernière tâche prévue pour aujourd’hui.','Voir mes tâches',()=>show('taches'))
    }
    const prochain=c.suite(12).find(e=>e.p==='menu'&&e.plat&&iso(new Date(e.t))===date());
    if(prochain)return propose(prochain.l+' à '+hm(prochain.h),prochain.plat,prochain.rid&&c.plats[prochain.rid]?c.tempsTotal(c.plats[prochain.rid])+' min en tout. Retrouvez les portions et les étapes.':'Retrouvez le menu de la journée.',prochain.rid?'Voir la recette':'Voir le menu',()=>prochain.rid&&c.plats[prochain.rid]?c.ouvrirFiche(prochain.rid,'menu',prochain.sl==='soir'?date():null):c.voirMenu(),{horaire:prochain.h,rid:prochain.rid});
    if(soiree&&!a.m)return propose('Ce soir à '+hm(a.h),'Que mange-t-on ce soir ?','Je peux proposer un plat rapide selon les goûts du foyer et les réserves.','Voir une idée',journee.idee);
    if(a.events.length)return propose('Aujourd’hui',a.events[0].titre,okH(a.events[0].fin)?'Jusqu’à '+hm(a.events[0].fin)+'.':okH(a.events[0].heure)?'À '+hm(a.events[0].heure)+'.':'L’horaire de ce rendez-vous reste à préciser.','Voir mon agenda',()=>show('agenda'));
    const avis=c.memoire.retour();
    if(avis)return propose('À table','Le dîner vous a plu ?',avis.titre,'Donner mon avis',()=>c.memoire.ouvrir(avis.id));
    return propose('À votre rythme','Un moment pour vous','Aucun rendez-vous à venir aujourd’hui. On peut déjà préparer demain.','Voir demain',suivant)
  }
  function actualiser(){
    const t=new Date(),h=t.getHours(),m=h*60+t.getMinutes(),j=date(),q=lect(),a=cote()?journee.diagnostic():null;
    const key=j+q,rel=a&&!discret()?org.accueil():null;
    const tard=(h>=20&&m>=Math.max(1230,minutes(a?.h||'19:30')+30)||h<4);
    const attente=a&&h>=20&&(a.events.some(e=>okH(e.heure))||a.todo.some(e=>okH(e.heure)&&minutes(e.heure)>=m));
    const reprise=a&&c.reprise;
    const calme=!!a&&!reprise&&tard&&!c.minuteries.length&&retour!==key&&!attente&&!rel;
    const repos=calme&&pause===key;
    corps.classList.toggle('calm',calme);corps.classList.toggle('lune',calme);
    corps.classList.toggle('immobile',cfg.mouvement===false);
    $('soirCalme').hidden=!calme||repos;$('retourAccueil').hidden=!repos;
    moment.hidden=!a||calme||$('bilanJour').hidden;
    petit('motJour',calme?(h<4?'Bonne nuit,':'Douce soirée,'):(h<4||h>=18?'Bonsoir,':'Bonjour,'));
    const prenom=cfg.nom?(estEnf()?rep(q).surnom||cfg.nom:cfg.nom):'';
    petit('prenomJour',prenom?prenom+'.':'');
    $('prenomJour').style.fontSize=prenom.length>9?Math.max(.5,9/Math.max(9,prenom.length))+'em':'';
    ciel(h);
    if(calme){
      const N=c.nVoeux(q),d=h<4?0:1,pr=rep(q),we=[0,6].includes(plus(d).getDay()),demain=d?'Demain':'Ce matin';
      const debut=[N.heureMatin,we?pr.leverWe:pr.lever,hor(q).matin,'07:30'].find(okH);
      const nb=a.todo.length;
      petit('finJour',repos?'':nb?'Le programme de ce soir est terminé.':h<4?'Un peu de calme avant le matin.':'Plus rien de prévu ce soir.');
      petit('heureDemain',demain+' à '+hm(debut));
      petit('texteDemain',N.matin&&N.calmeLe!==date(d)?'Votre prochain point avec Alfred.':'Votre matinée avec Alfred.');
      petit('repos',d?'À demain':'Bonne nuit');petit('voirDemain',d?'Voir la journée de demain':'Voir la journée');
    }
    if(!moment.hidden){
      const o=accueil.afficher(a,rel,decision(a,m,rel),discret(),m,reprise,actualiser);commande=o.action;
      moment.dataset.etat=o.etat||'';
      petit('quand',o.kicker);petit('quoi',o.titre);petit('detailsMoment',String(o.texte||'').replace(/(\d+) h(?: (\d\d))?\b/g,(_,h,n)=>h+' h'+(n?' '+n:'')));
      petit('bilanJour',o.bouton);$('quoi').classList.toggle('lent',o.titre.length>25);
      if(dernier!==o.titre&&o.etat==='accepte')c.mine('joie',2100);
      dernier=o.titre;
    }else accueil.masquer();
    const meta=document.querySelector('meta[name="theme-color"]');
    const teinte=c.panneau==='menu'&&corps.classList.contains('avecRepas')?(corps.classList.contains('repasNuit')?'#050506':'#ffffff'):
      ['planning','recettes','fiche'].includes(c.panneau)?'#ffffff':c.panneau?'#fcfaf6':corps.matches('.accueil.urgence')?'#050506':corps.matches('.accueil.avecPlat')?'#040911':calme?'#05102b':h<6||h>=19?'#091b32':'#0d2a4d';
    if(meta&&meta.content!==teinte)meta.content=teinte;
    mesurer();
  }
  // Cadrage commun au portrait de secours et au visage animé.
  const buste=document.querySelector('.portrait img');
  let but={x:0,y:0,w:0},pose=null;
  function mesurer(){
    if(recalcul)return;
    recalcul=requestAnimationFrame(()=>{
      recalcul=0;
      if(!orb.clientWidth||corps.matches('.qz,.scene,.cuisine,.montre,.revue'))return;
      const w=orb.clientWidth,h=orb.clientHeight,large=w<innerWidth*.85,carton=document.querySelector('.carton');
      const concentre=corps.matches('.idees,.ecrit,.occupe,.saisie,.enfant'),titre=$('bonjourJour');
      const fusion=accueil.actif();
      const haut=Math.max(0,concentre?$('state').getBoundingClientRect().bottom+3:titre.getBoundingClientRect().bottom-21);
      const limite=large?h:h-(!carton.offsetHeight?moment.offsetHeight:carton.offsetHeight)+1;
      const largeur=Math.max(0,Math.min(w*(concentre?.82:.646),(limite-haut)/1.24));
      const x=w*(concentre?.5:.577),y=limite-1.25*largeur;
      but=fusion?accueil.cadrer(w,h):{x,y,w:largeur};
      for(const [nom,value] of Object.entries(but))orb.style.setProperty('--'+nom,value.toFixed(2)+'px');
    });
  }
  const obs=new ResizeObserver(mesurer);
  [orb,moment,$('creneaux'),$('bienvenueJour'),$('bonjourJour'),$('state'),document.querySelector('.carton')].forEach(e=>obs.observe(e));
  new MutationObserver(()=>{accueil.sync();mesurer();audio()}).observe(corps,{attributes:true,attributeFilter:['class']});
  function portrait({t,dt,W,HH,g,visage,still}){
    if(corps.matches('.accueil:is(.urgence,.avecPlat,.panorama)')||menu.open||$('validerRelais').open)return;
    if(!W||!HH||!window.VISAGE?.pret||!buste.naturalWidth||!but.w||cfg.mouvement===false||still){
      if(orb.classList.contains('anime'))orb.classList.remove('anime');return;
    }
    const p=pose??={...but},k=1-Math.exp(-dt*11);
    for(const n of ['x','y','w'])p[n]+=(but[n]-p[n])*k;
    const s=p.w/980,y=p.y+Math.sin(t*1.72)*.75;
    g.clearRect(0,0,W,HH);g.imageSmoothingQuality='high';
    visage(t,dt);
    g.drawImage(buste,p.x-725*s,y+755*s,1449*s,1470*s);
    g.drawImage(window.VISAGE.canvas,p.x-490*s,y,p.w,p.w);
    if(!orb.classList.contains('anime'))orb.classList.add('anime');
    if($('obj').childElementCount)$('obj').style.transform='translate('+W*.21+'px,'+HH*.67+'px) scale(.8)';
  }
  function fermer(){c.finir();actualiser()}
  function action(){if(!cote()||moment.hidden||c.panneau)return;c.wake();commande?.()}
  $('tirer').onclick=fil;
  $('finEchange').onclick=fermer;
  $('reveil').onclick=$('retourAccueil').onclick=()=>{retour=date()+lect();pause='';actualiser()};
  $('repos').onclick=()=>{pause=date()+lect();actualiser();audio();$('retourAccueil').focus()};
  $('voirDemain').onclick=()=>journee.fil(new Date().getHours()>=4);
  $('met').addEventListener('click',()=>{
    journee.fil();
    const m=document.querySelector('.bj-meteo');if(!m)return;
    m.closest('details')?.setAttribute('open','');m.scrollIntoView({block:'center'});
  });
  let debut;
  moment.addEventListener('touchstart',e=>{debut=e.touches.length===1?e.touches[0]:null},{passive:true});
  moment.addEventListener('touchend',e=>{const p=e.changedTouches[0],txt=$('texteMoment');
    if(debut&&p&&txt.scrollHeight<=txt.clientHeight+1&&debut.clientY-p.clientY>Math.max(52,Math.abs(p.clientX-debut.clientX)))fil();debut=null},{passive:true});
  const raccourcis={
    dossiers:()=>show('dossiers'),rythme:()=>show('rythme'),
    leger:journee.leger,retard:journee.imprevu,demain:suivant,memoire:()=>show('memoire'),regler:()=>show('set'),
    photo:()=>c.photo('photo'),ticket:()=>c.photo('ticket'),frigo:()=>c.photo('frigo'),ecrire:()=>c.kb(true),
    son(){cfg.muet=!cfg.muet;ls('cfg',cfg);if(cfg.muet)c.hush();audio();c.toast(cfg.muet?'Mode silencieux activé.':'Son réactivé.')}
  };
  for(const b of menu.querySelectorAll('.rv-actions button'))b.insertAdjacentHTML('afterbegin',icone(chemins[b.dataset.rv]));
  function ouvrirMenu(profil=false){
    if(!cote())return;
    menu.querySelector('[data-rv=son]').lastChild.textContent=cfg.muet?'Réactiver le son':'Mode silencieux';
    menu.classList.toggle('perso',profil);
    $('titreActions').textContent=profil?'Mon espace':'Avec Alfred';
    menu.showModal()
  }
  $('davantage').onclick=()=>ouvrirMenu();
  $('profilAccueil').onclick=()=>ouvrirMenu(true);
  menu.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b){menu.close();if(cote())raccourcis[b.dataset.rv]?.();return}
    if(e.target===menu&&e.clientY<menu.getBoundingClientRect().top)menu.close();
  });
  function voix(t){
    if(!cote()||!$('cook').hidden||corps.matches('.revue,.qz,.scene'))return false;
    const s=c.slugL(t).replaceAll('-',' ').replace(/^alfred /,'').trim();
    const geste=/^(?:j ai besoin de souffler|je veux souffler|je n en peux plus|on fait simple ce soir|je suis epuisee? ce soir)$/.test(s)?journee.leger:
      /^(?:je suis en retard|je vais rentrer tard|j ai un imprevu)$/.test(s)?journee.imprevu:
      /^(?:mes reserves|mon frigo|que reste t il dans le frigo)$/.test(s)?()=>show('stock'):
      /^(?:montre moi )?(?:la liste de courses|mes courses)$/.test(s)?()=>show('courses'):null;
    if(!geste)return false;
    fermer();geste();return true
  }
  // Création locale après un geste. Pas de flux externe ni d’enregistrement du micro.
  let mer=null,entree=false;
  function signal(n){
    if(cfg.muet||cfg.effets===false||document.hidden||pause)return;
    if(n==='fait')c.note([587,880],.024,.14);
    else if(n==='bonjour')c.note(new Date().getHours()<17?[392,587,784]:[440,659,554],.018,.33);
  }
  function audio(){
    const ctx=c.audio;
    if(!ctx||ctx.state==='closed')return;
    const ok=cfg.mer===true&&!cfg.muet&&!pause&&!document.hidden&&!corps.matches('.scene,.occupe,.cuisine,.qz,.ecrit,.idees,.revue');
    if(!ok&&!mer)return;
    if(!mer){
      const size=Math.round(ctx.sampleRate*5),b=ctx.createBuffer(1,size,ctx.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<size;i++)d[i]=(Math.random()*2-1);
      const src=ctx.createBufferSource(),filtre=ctx.createBiquadFilter(),gain=ctx.createGain(),vague=ctx.createOscillator(),houle=ctx.createGain(),niveau=ctx.createGain();
      src.buffer=b;src.loop=true;filtre.type='lowpass';filtre.frequency.value=880;
      vague.frequency.value=.13;houle.gain.value=.29;gain.gain.value=.56;niveau.gain.value=0;
      vague.connect(houle).connect(gain.gain);src.connect(filtre).connect(gain).connect(niveau).connect(ctx.destination);
      vague.start();src.start();mer={niveau,vague,src};
    }
    const v=mer.niveau.gain;v.cancelScheduledValues(ctx.currentTime);v.setTargetAtTime(ok?.085:0,ctx.currentTime,.22);
  }
  document.addEventListener('pointerdown',()=>{
    if(entree)return;entree=true;c.wake();
    if(!corps.matches('.scene,.qz,.calm')&&cfg.signature===true)signal('bonjour');audio()
  },true);
  document.addEventListener('visibilitychange',()=>{
    audio();if(!document.hidden){accueil.revenir();actualiser();mesurer()}
  });
  function options(){
    const cle=(k,t,def)=>'<label class="ck"><input type="checkbox" data-ambiance="'+k+'" '+((cfg[k]??def)?'checked':'')+'>'+t+'</label>';
    return cle('mouvement','Animer la baie et le portrait',true)+cle('effets','Sons de confirmation',true)+cle('signature','Signature sonore au premier geste',false)+cle('mer','Ambiance de bord de mer',false)
      +'<p class="amb-note">Le mode silencieux coupe la voix et les sons. L’ambiance s’efface pendant la conversation.</p>'
      +cle('compagnon','Lien vers le compagnon iOS',false)+'<p class="amb-note">Uniquement si vous avez installé le compagnon natif séparé. Il peut ouvrir un minuteur indépendant.</p>'
  }
  function regler(t){
    const k=t.dataset.ambiance;if(!['mer','signature','effets','mouvement','compagnon'].includes(k))return;
    cfg[k]=t.checked;ls('cfg',cfg);c.wake();actualiser();audio();if(t.checked&&k==='signature')signal('bonjour')
  }
  return {actualiser,action,portrait,fermer,voix,options,regler,audio,signal}
};
