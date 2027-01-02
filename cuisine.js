/* Cuisine guidée. Les mêmes minuteurs locaux alimentent la vue et l’accueil.
   Le délai utilise l’heure réelle pour survivre aux interruptions de l’application. */
window.installerCuisine=function(c){
  'use strict';
  const {$,esc,p2}=c,vue=$('cook');
  const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const retour=svg('<path d="m15 5-7 7 7 7"/>'),suite=svg('<path d="M3 12h18m-7-7 7 7-7 7"/>');
  const ok=svg('<path d="m4 12 6 6 10-12"/>'),plus=svg('<path d="M4 12h16M12 4v16"/>');
  const pause=svg('<path d="M8 5v14M16 5v14" stroke-width="3"/>'),play=svg('<path d="m6 4 13 8-13 8Z"/>');
  const sons=svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>');
  const menu=svg('<path stroke-width="3.5" d="M5 12h.01M12 12h.01M19 12h.01"/>');
  const personnes=svg('<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M15 5a3.5 3.5 0 0 1 0 6.5M18 14a7 7 0 0 1 4 6"/>');
  const horloge=svg('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>');
  const noms={'pizza-wrap':['Pizzas express','Poulet et mozzarella','Pizzas au four'],'gnocchis-poulet':['Gnocchis dorés','Poulet et sauce tomate','Gnocchis à la poêle']};
  function entete(r,v){
    const auteur={'d-pizza-wrap.webp':'Jon Sullivan','d-gnocchis-poulet.webp':'Chi King'}[r.ph];
    const t=noms[r.id]||[r.titre],a=v.noms.length;
    const invitation=['','Une part','À deux','À trois'][a]||a+' parts';
    const quantite=v.manque?v.manque+' ingrédient'+(v.manque>1?'s':'')+' à vérifier':'Tout est en réserve';
    return `<div class="ckVisuel"><img class="big" src="photos/${esc(r.ph)}" alt="">
       <span>${personnes}${esc(invitation)}</span></div>
      <div class="ckFiche">
        <div class="ckInfo"><span>${esc(r.cu||({matin:'Petit-déjeuner',gouter:'Goûter'}[r.k.split('-')[0]])||'À table')}</span><b>${horloge}${v.total} min</b></div>
        <h2>${esc(t[0])}</h2>${t[1]?`<p class="ckSub">${esc(t[1])}</p>`:''}
        <div class="ckDetails">
          <div>${personnes}<span>${esc(v.noms.join(', '))}</span></div>
          <div>${horloge}${r.min} min de préparation · env. ${esc(v.cout)}</div>
          ${v.enfant?'':`<div>${v.manque?svg('<path d="M2 9h20l-3 11H5ZM6 9l4-6m8 6-4-6"/>'):ok}${quantite}</div>`}
        </div>
        <button class="solid ckAction" data-cook="${esc(r.id)}">Cuisiner${suite}</button>
        <button id="fav" aria-pressed="${v.favori}">${v.favori?'Retirer des favoris':'Ajouter aux favoris'}</button>
        <p class="legende-photo">Photo indicative · ${r.ph.startsWith('d-')?`<a href="credits-photos.html#${esc(r.ph)}" target="_blank" rel="noopener noreferrer">${auteur||"Crédits photo"}</a>`:'Les ingrédients peuvent varier.'}</p>
        <button class="soft" id="fBuy">Ajouter aux courses</button>
        <p class="ckSaison">De saison · ${esc(v.saison)}${r.port||r.emp?' · À emporter':''}</p>
      </div>`;
  }

  vue.innerHTML=`<header>
    <button id="ckX" class="ckRond" aria-label="Quitter la cuisine">${retour}</button>
    <strong id="ckLabel">En cuisine</strong>
    <button id="ckPlus" class="ckRond" aria-label="Options de cuisine" aria-expanded="false" aria-controls="ckOptions">${menu}</button>
    <div id="ckOptions" hidden><button id="ckMicro">${sons} Parler à Alfred</button><button id="ckRelis">Relire l’étape</button><button id="ckStop">Arrêter le minuteur</button><button id="ckFerme">Quitter la cuisine</button></div>
    </header>
    <div id="ckCorps"><p id="ckE"></p><h2 id="ck"></h2>
      <div id="prog" aria-hidden="true"></div>
      <div id="step" tabindex="0"></div>
      <div id="ckCompteur" hidden>
        <div id="ckQuand"></div>
        <div id="ckCercle">
          <svg viewBox="0 0 288 288" aria-hidden="true">
            <circle class="ckPiste" cx="144" cy="144" r="139" stroke-width="5"/>
            <circle id="ckArc" cx="144" cy="144" r="139" pathLength="100" transform="rotate(-90 144 144)" stroke-width="5"/>
            <circle id="ckPoint" cx="144" cy="5" r="5" fill="currentColor" stroke="none"/>
            ${Array.from({length:60},(_,i)=>`<path stroke-width="${i%5?1:1.75}" stroke="${i%5?'#718299':'#cad8ec'}" d="M144 20v${i%5?4:10}" transform="rotate(${6*i} 144 144)"/>`).join('')}
          </svg>
          <div id="ckTemps" role="timer"></div><small id="ckUnite"></small>
        </div>
        <div class="ckActions">
          <button id="ckPause"></button>
          <button id="ckAjout"><span>${plus}</span>Ajouter 1 min</button>
        </div>
      </div>
    </div>
    <footer><button id="ckT"></button>
      <a id="ckMobile" hidden>Ouvrir un minuteur séparé dans l’app compagnon</a>
      <div class="ckNav"><button id="ckP">Précédent</button><button id="ckVoix" aria-label="Parler à Alfred">${sons}</button><button id="ckS">Relire</button></div>
      <button id="ckN"></button>
    </footer>`;
  let recette='',etapeChrono=null,ancienFocus=null;
  const actif=()=>c.timers.find(t=>t.recette===recette&&t.etape===c.st);
  const max=()=>c.cur.etapes.length;
  const lance=()=>{
    if(!c.st)return;
    const m=c.cur.etapes[c.st-1].minutes;
    if(!(m>0))return;
    if(!actif())c.addTimer(c.cur.titre,m,{recette,etape:c.st});
    etapeChrono=c.st;etape();
  };
  function options(on){
    $('ckOptions').hidden=!on;$('ckPlus').setAttribute('aria-expanded',String(on));
    $('ckStop').hidden=!actif();
  }
  function ouvre(id,reprise=false){
    if(vue.hidden)ancienFocus=document.activeElement;
    recette=id;vue.hidden=false;etapeChrono=reprise&&actif()?c.st:null;document.body.classList.add('cuisine');
    for(const id of ['app','sheet','bar'])$(id).inert=true;
    $('ckX').focus({preventScroll:true});
  }
  function quitte(){
    vue.hidden=true;etapeChrono=null;document.body.classList.remove('cuisine');
    for(const id of ['app','sheet','bar'])$(id).inert=false;
    c.hush();c.setMode('idle');
    if(ancienFocus?.isConnected)ancienFocus.focus({preventScroll:true});
  }
  // Ne pas prolonger le maintien de l’écran allumé au-delà de la cuisine.
  let ecran=null;
  async function veilleCuisine(){
    if(document.hidden||vue.hidden){
      ecran?.release().catch(()=>{});ecran=null;return
    }
    if(!navigator.wakeLock||ecran&&!ecran.released)return;
    try{
      const actif=await navigator.wakeLock.request('screen');
      if(document.hidden||vue.hidden||ecran&&!ecran.released)await actif.release();
      else ecran=actif;
    }catch{}
  }
  document.addEventListener('visibilitychange',veilleCuisine);
  // Certaines commandes historiques rouvrent ou quittent la cuisine par l’attribut hidden.
  new MutationObserver(()=>{
    for(const id of ['app','sheet','bar'])$(id).inert=!vue.hidden;
    document.body.classList.toggle('cuisine',!vue.hidden);
    veilleCuisine();
    if(vue.hidden)c.actualiser?.();
  }).observe(vue,{attributeFilter:['hidden']});
  const stop=()=>{
    const t=actif();if(!t)return;
    c.change(c.timers.filter(v=>v!==t));etapeChrono=null;etape();
  };
  function retourVue(){
    if(!$('ckOptions').hidden)return options(false);
    if(etapeChrono!=null){etapeChrono=null;etape();return}
    quitte()
  }
  function terminer(){
    if(actif()){
      if(!confirm('Le minuteur tourne encore. L’arrêter et terminer la recette ?'))return false;
      stop();
    }
    return true
  }
  function rouvrir(t){
    if(!t.recette)return false;
    if(!c.existe(t.recette))return !confirm('Recette indisponible. Arrêter ce minuteur ?');
    c.cook(t.recette);
    if(t.etape<1||t.etape>max()){quitte();return false}
    etapeChrono=t.etape;c.go(t.etape);return true
  }
  function etape(){
    const n=max(),i=c.st,m=i?c.cur.etapes[i-1].minutes:0;
    if(etapeChrono!==i)etapeChrono=null;
    const cadran=etapeChrono!==null,nom=noms[c.cur.reserveId];
    options(false);
    vue.classList.toggle('ckChrono',cadran);
    $('ckCompteur').hidden=!cadran;
    $('ckX').setAttribute('aria-label',cadran?'Retour à l’étape':'Quitter la cuisine');
    $('ckE').textContent=i?'Étape  '+i+'  /  '+n:'Ingrédients';
    $('ck').textContent=cadran&&i===n&&nom?nom[2]:nom?.[0]||c.cur.titre;
    $('ck').classList.toggle('ckLong',$('ck').textContent.length>23);
    $('prog').innerHTML=Array.from({length:n+1},(_,k)=>`<i class="${k<=i?'on':''}"></i>`).join('');
    const ph=c.image(c.cur.reserveId);
    if(i)$('step').textContent=c.cur.etapes[i-1].texte;
    else $('step').innerHTML=(ph?`<img src="photos/${esc(ph)}" alt="">`:'')+'<ul>'+c.cur.ingredients.map(t=>`<li>${esc(t)}</li>`).join('')+'</ul>';
    $('step').scrollTop=0;$('ckCorps').scrollTop=0;
    $('ckT').hidden=!(m>0)&&!actif();$('ckT').textContent=actif()?'Voir le minuteur':'Minuteur · '+m+' min';
    const mobile=$('ckMobile'),secondes=Math.round(m*60);
    mobile.hidden=!(c.cfg.compagnon===true&&!cadran&&!actif()&&secondes>=1&&secondes<=86400);
    if(mobile.hidden)mobile.removeAttribute('href');
    else mobile.href='alfredfoyer://minuteur?secondes='+secondes;
    $('ckP').disabled=!i;
    $('ckN').innerHTML=i===n?(cadran?'À table':'Terminer')+ok:(i?'Suivant':'Commencer')+suite;
    if(cadran)actualise(Date.now());
  }
  const compact=s=>s>=3600?Math.floor(s/3600)+':'+p2(Math.floor(s/60)%60)+':'+p2(s%60):p2(Math.floor(s/60))+':'+p2(s%60);
  const heure=ts=>{const d=new Date(ts);return d.getHours()+' h '+p2(d.getMinutes())};
  const reste=(t,n=Date.now())=>Math.max(0,t?.pause??(t?.end-n||0));
  const actualise=n=>{
    const t=actif(),ms=reste(t,n),s=Math.ceil(ms/1000),pauseEnCours=t?.pause!=null;
    const temp=c.cur.etapes[c.st-1]?.texte?.match(/\d{2,3}\s*°\s*C/i)?.[0];
    const pref=c.st===max()?'À table à ':'Fin à ';
    $('ckQuand').textContent=(temp?temp+'   ·   ':'')+(!t?'Minuteur terminé':pauseEnCours?'En pause':pref+heure(t.end));
    const fraction=t?Math.min(1,ms/t.total):0;
    $('ckArc').setAttribute('stroke-dasharray',100*fraction+' 100');
    $('ckPoint').setAttribute('transform','rotate('+(360*fraction)+' 144 144)');
    const temps=$('ckTemps'),long=s>=3600;
    temps.classList.toggle('ckLong',long);
    if(temps.textContent!==compact(s))temps.textContent=compact(s);
    $('ckUnite').textContent=long?'H / MIN / SEC':'MIN / SEC';
    const b=$('ckPause');b.disabled=!t;
    if(b.dataset.paused!==String(pauseEnCours)){
      b.dataset.paused=String(pauseEnCours);
      b.innerHTML='<span>'+(pauseEnCours?play:pause)+'</span>'+(pauseEnCours?'Reprendre':'Pause')
    }
    $('ckStop').hidden=!t
  };
  function suspendre(){
    const t=actif();if(!t||!reste(t))return;
    if(t.pause==null)t.pause=reste(t);
    else{t.end=Date.now()+t.pause;delete t.pause}
    c.change()
  }
  function ajouter(){
    const t=actif();
    if(!t){c.addTimer(c.cur.titre,1,{recette,etape:c.st});return}
    if(t.pause!=null)t.pause+=60000;else t.end+=60000;
    t.total+=60000;c.change()
  }
  function tick(n,done){
    if(vue.hidden)return;
    if(etapeChrono!=null)actualise(n);
    else if(done.some(t=>t.recette===recette&&t.etape===c.st))etape();
    const texte={listen:'Je vous écoute',speak:'Alfred vous parle',think:'Un instant…'}[c.mode]||'En cuisine';
    if($('ckLabel').textContent!==texte)$('ckLabel').textContent=texte
  }
  function voix(t){
    const w=c.slugL(t).replace(/^alfred-/,'').replace(/-s-il-(te|vous)-plait$/,'');
    if(!actif()&&/^(lance[r]?|demarre[r]?|mets?)-(le-)?minuteur$|^minuteur$/.test(w)&&c.cur.etapes[c.st-1]?.minutes>0){lance();c.setMode('idle');return true}
    if(!actif())return false;
    if(/^(pause|mets?-(le-)?minuteur-en-pause|suspends?-le-minuteur)$/.test(w)){
      if(actif().pause==null)suspendre()
    }else if(/^(reprends?|relance|continue)-?(le-)?minuteur$|^reprends?$/.test(w)){
      if(actif().pause!=null)suspendre()
    }else if(/^(ajoute[r]?|rajoute[r]?|plus)-(une|1)-minute(-au-minuteur)?$/.test(w))ajouter();
    else if(/^(combien-de-temps(-il)?(-reste(-t-il)?)?|il-reste-combien(-de-temps)?)(-au-minuteur)?$/.test(w)){
      const s=Math.ceil(reste(actif())/1000);
      if(!c.cfg.muet)c.speak('Il reste '+Math.floor(s/60)+' minutes et '+s%60+' secondes.',true);
    }else return false;
    if(etapeChrono==null){etapeChrono=c.st;etape()}
    if(c.mode!=='speak')c.setMode('idle');
    return true
  }

  $('ckPlus').onclick=()=>options($('ckOptions').hidden);
  $('ckX').onclick=retourVue;$('ckFerme').onclick=quitte;
  $('ckN').onclick=()=>c.go(1);$('ckP').onclick=()=>c.go(-1);
  $('ckS').onclick=$('ckRelis').onclick=()=>{options(false);if(c.cfg.muet)return c.toast('Le son est coupé dans les réglages.');c.hush();c.speak(c.stepTxt(),true)};
  $('ckMicro').onclick=$('ckVoix').onclick=()=>{options(false);c.micro()};
  $('ckT').onclick=lance;$('ckPause').onclick=suspendre;$('ckAjout').onclick=ajouter;
  $('ckStop').onclick=()=>{if(confirm('Arrêter ce minuteur ?'))stop()};
  // Ne pas faire partir un minuteur ou terminer le plat par inadvertance.
  let debut;
  const corps=$('ckCorps');
  function glisse(sens){
    if(!$('ckOptions').hidden)return options(false);
    if(etapeChrono!=null){if(sens<0)retourVue();return}
    if(c.st+sens>=0&&c.st+sens<=max())c.go(sens)
  }
  corps.addEventListener('touchstart',e=>{
    debut=e.touches.length===1&&!e.target.closest('button,a')?e.touches[0]:null
  },{passive:true});
  corps.addEventListener('touchend',e=>{
    if(!debut||e.touches.length)return;
    const t=e.changedTouches[0],x=t.clientX-debut.clientX,y=t.clientY-debut.clientY;
    debut=null;if(Math.abs(x)>54&&Math.abs(x)>2*Math.abs(y))glisse(x<0?1:-1)
  },{passive:true});
  vue.addEventListener('keydown',e=>{
    if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();e.stopPropagation();glisse(e.key==='ArrowRight'?1:-1)
    }
  });
  vue.addEventListener('click',e=>{if(!e.target.closest('header'))options(false)});
  return {entete,ouvre,etape,quitte,terminer,retour:retourVue,rouvrir,tick,voix}
};
