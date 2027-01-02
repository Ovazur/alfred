/* Mon rythme est une vue privée. Aucun accès aux fonctions vocales ou aux
   collections partagées depuis le calendrier, le journal et les tendances. */
window.installerRythme=function(c){
  'use strict';
  const {esc,iso,lect,QUI,ADU,cfg}=c,{shift,diff,valid,forecast}=window.datesRythme;
  const store=window.coffreRythme(),today=()=>iso(new Date()),fmt=(d,options)=>new Date(d+'T12:00').toLocaleDateString('fr-FR',options);
  const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
  const pretty=d=>cap(fmt(d,{weekday:'long',day:'numeric',month:'long'}));
  const short=d=>fmt(d,{day:'numeric',month:'short'});
  const span=(a,b)=>a===b?short(a):'Du '+(a.slice(0,7)===b.slice(0,7)?+a.slice(8):short(a))+' au '+fmt(b,{month:'long',day:'numeric'});
  const between=(d,a,b)=>!!a&&a<=d&&d<=b;
  const eligible=()=>ADU.includes(lect())&&cfg.nom===QUI[lect()]&&!c.estEnf();
  const dialog=document.createElement('dialog');
  dialog.id='monRythme';dialog.setAttribute('aria-label','Mon rythme, espace privé');
  dialog.style.cssText='position:fixed;inset:0;margin:0 auto;width:100%;height:100%;height:100dvh;max-height:none;max-width:100%;padding:0;border:none;overflow:hidden;background:white;color:#1d1d1f;';
  document.body.appendChild(dialog);
  const host=document.createElement('div');dialog.appendChild(host);
  const root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s);
  root.innerHTML=['rythme','rythme-echos','rythme-diner','rythme-sante'].map(s=>'<link rel="stylesheet" href="'+s+'.css?v=rythme1">').join('')+
    '<div id="window"><header class="topbar"></header><div id="screen"><main class="mock" tabindex="-1"></main></div><nav class="nav" aria-label="Mon rythme"></nav><div role="status" id="message" hidden></div></div><div id="mask" hidden></div>';
  const main=$('main'),screen=$('#screen'),nav=$('nav'),head=$('header');
  const paths={
    lock:'M8 10V7a4 4 0 0 1 8 0v3M7 10h10q2 0 2 2v7q0 2-2 2H7q-2 0-2-2v-7q0-2 2-2Z',back:'m15 5-7 7 7 7',go:'m9 5 7 7-7 7',add:'M12 5v14M5 12h14',next:'M4 12h16m-7-7 7 7-7 7',prev:'M4 12h16M11 5l-7 7 7 7',yes:'M4 13l5 5L20 6',cal:'M4 9h16M8 3v4m8-4v4M7 5h10q3 0 3 3v10q0 3-3 3H7q-3 0-3-3V8q0-3 3-3M8 13h1m3 0h1m3 0h.1M8 17h1m3 0h1',
    plus:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12h8m-4-4v8',hide:'m4 4 16 16M5 8C3 10 2 12 2 12S6 19 12 19q2 0 4-1M8 6q2-1 4-1c6 0 10 7 10 7s-1 2-3 4M10 10a3 3 0 0 0 4 4',down:'m5 9 7 7 7-7',bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 2 4 0',close:'M6 6l12 12M6 18 18 6',
    cycle:'M20 9a8.6 8.6 0 1 0 .1 5M21 5v5h-5',pen:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',wave:'M2 12h4l3-7 4 14 4-11 2 4h3',dish:'M2 19h20M4 16a8 8 0 0 1 16 0ZM12 8V5m-2 0h4'
  };
  const icon=(name,size=18,sw=1.8)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[name]||paths.go)+'"/></svg>';
  const btn=(a,t,cl='primary',attrs='')=>'<button type="button" class="'+cl+'" data-a="'+a+'" '+attrs+'>'+t+'</button>';
  const link=(p,t,cl='aux',d)=>btn('go',t,cl,'data-to="'+p+'"'+(d?' data-date="'+d+'"':''));
  const aux=(p,t,d)=>link(p,t+icon('go',14,2),'aux',d);
  const row=(p,t,sub,d)=>link(p,'<div><b>'+t+'</b><span>'+sub+'</span></div>'+icon('go'),'rowbtn',d);
  const stack=txt=>'<div class="stack">'+txt+'</div>';
  const article=(up,t,body)=>'<div class="body"><div class="eyebrow">'+up+'</div><h1>'+t+'</h1>'+body+'</div>';
  const warning='<p class="note">Les dates sont incertaines. Ce suivi ne peut pas servir de contraception.</p>';
  const flows=['léger','moyen','abondant'];
  const labels={energy:['Énergie','Faible','Habituelle','Élevée'],appetite:['Appétit','Faible','Habituel','Élevé'],digestion:['Digestion','Sensible','Habituelle','Inhabituelle'],sleep:['Sommeil','Faible','Habituel','Élevé'],mood:['Humeur','Difficile','Stable','Bonne']};
  let page='',date='',user='',session=null,doc=null,data=null,epoch=0,trail=[],busy=false,dirty=false,hideTimer,idleTimer,msgTimer,hiddenAt=0,month='',wheelDate='',pendingFile=false;
  const active=()=>!!session&&dialog.open&&user===lect()&&eligible();
  const day=d=>data?.days[d]||{},entry=d=>data.days[d]??={},starts=()=>window.datesRythme.starts(data.days,today());
  const prediction=()=>forecast(starts(),data.prefs,today());
  const toast=t=>{if(!dialog.open)return;const m=$('#message');m.textContent=t;m.hidden=false;clearTimeout(msgTimer);msgTimer=setTimeout(()=>{m.hidden=true;m.textContent=''},4000)};
  const save=async()=>{
    if(!active())throw Error('locked');
    const id=epoch;
    try{await store.sauve(session,data)}catch(e){
      if(epoch===id){close();c.toast(e.message==='conflit'?'Journal modifié ailleurs. Rouvrez-le avant de réessayer.':'Impossible d’enregistrer le journal. Vérifiez le stockage.')}
      throw e;
    }
    if(id!==epoch)throw Error('locked');
  };
  const r={c,root,$,esc,icon,link,btn,toast,go,refresh,today,shift,pretty,day,entry,starts,save,active,session:()=>epoch,
    get data(){return data},get page(){return page},get date(){return date}};
  const echo=window.installerRythmeEchos?.(r),dinner=window.installerRythmeDiner?.(r),health=window.installerRythmeSante?.(r);
  const module=p=>/^(echos|compare|observations|echo-)/.test(p)?echo:/^(diner|relais|panier|souvenir)/.test(p)?dinner:/^sante/.test(p)?health:null;
  function resetClock(){
    clearTimeout(idleTimer);
    if(dialog.open)idleTimer=setTimeout(()=>close(),5*60e3);
  }
  async function open(){
    if(!eligible()||dialog.open)return;
    const id=++epoch;
    c.silencePrive();user=lect();date=today();page='unlock';
    head.innerHTML=btn('exit','Fermer','aux');main.innerHTML='<div class="body"><p>Ouverture…</p></div>';nav.hidden=true;
    dialog.showModal();resetClock();
    try{
      if(!window.crypto?.subtle||!window.indexedDB)throw Error();
      const saved=await store.lire(user);
      if(id!==epoch)return;
      doc=saved;render();
    }catch{if(id===epoch){close();c.toast('Le stockage privé de cet appareil est indisponible.')}}
  }
  function close(){
    if(!dialog.open)return;
    epoch++;clearTimeout(hideTimer);clearTimeout(idleTimer);clearTimeout(msgTimer);
    screen.onscroll=null;module(page)?.leave?.();
    for(const m of [dinner,echo,health])m?.reset?.();
    user=date=page=month=wheelDate='';trail=[];session=data=doc=null;busy=dirty=pendingFile=false;hiddenAt=0;
    for(const e of [head,main,nav,$('#message')])e.replaceChildren();
    $('#mask').hidden=$('#message').hidden=true;
    dialog.close();c.finPrive();
  }
  function unlock(){
    const create=!doc;
    return '<div class="body unlock"><img class="mini" src="halo.svg" alt=""><h1>'+ (create?'Mon rythme.':'Mon espace privé.')+'</h1>'+
      '<p>'+esc(QUI[user])+(create?', choisissez un mot de passe personnel pour ce journal.':', saisissez votre mot de passe.')+'</p>'+
      '<form id="auth" autocomplete="off"><label>Mot de passe<input id="secret" type="password" maxlength="160" autocomplete="'+(create?'new-password':'current-password')+'" required minlength="8" placeholder="'+(create?'8 caractères minimum':'Mot de passe')+'"></label>'+
      (create?'<label>Confirmation<input id="repeat" type="password" autocomplete="new-password" maxlength="160" required></label>':'')+
      '<p class="issue" role="alert"></p><button class="primary" type="submit">'+(create?'Créer mon journal':'Déverrouiller')+'</button></form>'+
      '<p class="note">Le journal chiffré reste sur ce navigateur, hors du partage familial. '+(create?'Utilisez un mot de passe unique. Il ne peut pas être récupéré. Effacer les données du site efface aussi le journal.':'Il se verrouille quand vous quittez cet espace.')+'</p>'+
      link('sortie','Retour à Alfred')+'</div>';
  }
  async function authentication(){
    if(busy||page!=='unlock')return;
    const id=epoch,p=$('#secret').value,issue=$('.issue'),start=!doc;
    if(p.trim().length<8||start&&p!==$('#repeat').value){issue.textContent='Vérifiez les deux champs et les 8 caractères minimum.';return}
    busy=true;issue.textContent='Un instant…';
    try{
      const current=await store.ouvrir(user,p,doc);
      if(id!==epoch)return;
      if(start)await store.sauve(current.session,current.data);
      if(id!==epoch)return;
      session=current.session;data=current.data;doc=null;
      go('home');
    }catch{
      if(id===epoch){
        issue.textContent=start?'Création impossible. Fermez puis rouvrez le journal.':'Impossible de déverrouiller. Vérifiez le mot de passe.';
        $('#secret').value='';$('#secret').focus();
      }
    }finally{if(id===epoch)busy=false}
  }
  function go(p,d,back=false){
    if(!dialog.open)return;
    if(p==='sortie'){close();return}
    if(!active()){if(page!=='unlock')close();return}
    if(['cuisine','leger'].includes(p)){close();if(p==='leger')c.ralentir();else c.show('recettes');return}
    if(dirty&&!confirm('Quitter sans enregistrer vos modifications ?'))return;
    dirty=false;
    if(p==='express'){dinner?.quick?.(d||today());p='diner'}
    module(page)?.leave?.();
    if(p==='home'){trail=[];d=today();wheelDate=d}
    else if(!back&&page!==p)trail=[...trail.slice(-12),[page,date]];
    date=valid(d)?d:date;
    if(['journal','regles','souvenir'].includes(p)&&date>today())date=today();
    if(['panier','diner','relais'].includes(p)&&date<today())date=today();
    if(p==='cal')month=date.slice(0,7)+'-01';
    page=p;render(true);
  }
  function refresh(){render(false)}
  function render(motion=true){
    if(!dialog.open||page!=='unlock'&&!active())return;
    const dark=['echos','compare'].includes(page),cover=['diner','echos'].includes(page),mod=module(page);
    const top=page==='home'||page==='unlock';
    $('#window').className=dark?'dark':'';
    head.innerHTML=btn('back',(top?'':icon('back',20))+(page==='diner'?'Alfred':'Mon rythme'),'brand','aria-label="'+(top?'Retour à Alfred':'Retour')+'"')+
      (active()?btn('private',icon('lock',16)+' Privé','lock','aria-label="Préférences privées"'):'')+btn('exit',icon('close',30),'end','aria-label="Fermer et verrouiller"');
    nav.hidden=!active();
    nav.innerHTML=active()?[['home','cycle','Cycle'],['journal','pen','Journal'],['echos','wave','Échos'],['diner','dish','Dîner'],['semaine','cal','Semaine']].map(([p,k,t])=>{
      const sel=page===p||p==='home'&&['regles','cal','fertile'].includes(page)||p==='echos'&&echo&&mod===echo||p==='diner'&&dinner&&mod===dinner;
      return btn('go',icon(k,22)+t,'','data-to="'+p+'" data-date="'+today()+'" '+(sel?'aria-current="page"':''));
    }).join(''):'';
    main.className='mock'+(cover?' cover':'')+(dark?' dark':'')+(motion?' motion':'');
    const y=screen.scrollTop;
    const views={home,cal:calendar,journal,regles:period,prive:preferences,unlock,fertile,ralentir:slow,semaine:week};
    if(motion){$('#message').hidden=true;screen.onscroll=null}
    main.innerHTML=views[page]?views[page]():mod?.view(page)||article('Alfred','Vue indisponible.',stack(link('home','Retour')));
    screen.scrollTop=motion?0:y;
    if(motion)main.focus({preventScroll:true});
    mod?.mount?.();
    if(page==='home')attachDial();
  }
  function home(){
    const t=today(),p=prediction(),y=shift(t,-1),meal=day(y).dinner;
    const alert=meal?.eaten&&!meal.feedback&&!meal.skipped&&!data.prefs.quiet;
    const relay=dinner?.status?.(t),notice=alert?row('souvenir','Et le dîner d’hier ?','Donner mon avis ou passer',y):'';
    const inDays=p.start&&diff(p.start,t);
    const begin=!p.last;
    return '<div class="zone"><div class="eyebrow welcome" id="wheelWhen">'+pretty(t)+'</div><h1 class="cycle">Mon cycle.</h1>'+
      '<div class="wheel"><img src="halo.svg" draggable="false" alt=""><svg viewBox="0 0 360 360" aria-hidden="true" id="ticks"></svg><div class="focusDay"></div><div class="hit" role="slider" aria-label="Jour du mois" tabindex="0" aria-valuemin="1"></div>'+
      btn('wheel-open','<span class="dayLbl"></span><span class="display day"></span>','center','aria-label="Ouvrir cette journée"')+'</div><div class="summary"></div>'+
      stack(link('regles',icon('add',21)+'Noter mes règles','primary',t)+aux('journal','Faire le point',t))+'</div>'+
      strip()+'<div class="extras">'+notice+custom(t)+(relay?row('relais','Mon relais',esc(relay),t):'')+
      (begin?row('regles','Ajouter une date passée','Vos débuts de règles, si vous les connaissez'):!p.start?'<p class="note">'+p.reason+'</p>':'')+
      (p.start&&!data.prefs.quiet&&inDays<=7?row('semaine','Prévoir ma semaine','Garder un dîner express en réserve. '+span(p.start,p.end)):'')+
      '<h2 style="margin:22px 0 14px">À mon rythme.</h2>'+row('ralentir','Aujourd’hui, je ralentis','Simplifier le dîner ou alléger la journée')+
      row('fertile','Suivi de l’ovulation',!data.prefs.fertile?'Facultatif · Choisir mes options':p.first?span(p.first,p.final)+' · estimation':'Tests LH et température')+
      row('sante','Apple Santé','Importer des données choisies')+aux('prive','Confidentialité et données')+'</div>';
  }
  function strip(){
    const t=today(),p=prediction(),first=shift(t,-((new Date(t+'T12:00').getDay()+6)%7));
    const days=Array.from({length:7},(_,i)=>shift(first,i));
    const buttons=days.map(d=>{
      const o=day(d);
      const color=o.start||o.flow==='présent'||flows.includes(o.flow)?'blood':between(d,p.start,p.end)?'forecast':between(d,p.first,p.final)?'possible':'';
      return btn('open-day','<span class="'+color+(d===t?' today':'')+'">'+Number(d.slice(8))+'</span>','cell','data-d="'+d+'" aria-label="'+pretty(d)+'"');
    });
    return '<div class="spill"><h2>Cette semaine.</h2><div class="cal">'+days.map(d=>'<i>'+fmt(d,{weekday:'short'})+'</i>').join('')+buttons.join('')+'</div></div>';
  }
  function custom(d){
    if(data.prefs.quiet)return '';
    const o=day(d);
    if(o.digestion===1||o.digestion===3)return row('diner-alternatives','Repartir de mes repas','Consulter mes retours de digestion, sans exclure d’aliments.',d);
    if(o.energy===1||o.sleep===1||o.pain>0)return row('express','Gagner du temps ce soir','Voir une idée rapide pour le dîner.',d);
    return '';
  }
  function attachDial(){
    const t=today(),y=t.slice(0,7)+'-',z=new Date(+t.slice(0,4),+t.slice(5,7),0).getDate(),p=prediction(),all=starts();
    const wheel=$('.wheel'),hit=$('.hit'),isoDay=n=>y+String(n).padStart(2,'0');
    hit.setAttribute('aria-valuemax',z);
    function paint(n){
      wheelDate=isoDay(n);
      const ref=all.filter(d=>d<=wheelDate).at(-1),cycle=ref?diff(wheelDate,ref)+1:0;
      hit.setAttribute('aria-valuenow',n);hit.setAttribute('aria-valuetext',pretty(wheelDate));
      $('#wheelWhen').textContent=pretty(wheelDate);
      $('.dayLbl').classList.toggle('long',!cycle||wheelDate>t);
      $('.day').classList.toggle('triple',cycle>99);
      $('.dayLbl').textContent=cycle&&wheelDate<=t?'Jour':wheelDate===t?'Aujourd’hui':fmt(wheelDate,{month:'long'});
      $('.day').textContent=cycle&&wheelDate<=t?(cycle>999?'…':cycle):n;
      $('.focusDay').style.setProperty('--angle',360*(n-1)/z+'deg');
      $('#ticks').innerHTML=Array.from({length:z},(_,i)=>{
        const d=isoDay(i+1),a=2*Math.PI*i/z,s=day(d);
        const color=d===wheelDate?'#0071e3':s.start||s.flow==='présent'||flows.includes(s.flow)?'#e22953':between(d,p.start,p.end)?'#ee91ae':between(d,p.first,p.final)?'#9684da':'#bcbcc2';
        return '<circle fill="'+color+'" r="'+(color==='#bcbcc2'?2.4:3.3)+'" cx="'+(180+167*Math.sin(a))+'" cy="'+(180-167*Math.cos(a))+'"/>';
      }).join('');
      const alt=wheelDate!==t,rec=day(wheelDate);
      let label='Début estimé des prochaines règles',title=p.start?span(p.start,p.end):p.last?'Estimation en attente':'Ajouter le premier jour';
      if(alt){label=pretty(wheelDate);title=rec.start?'Début des règles':rec.flow==='présent'||flows.includes(rec.flow)?'Règles notées':between(wheelDate,p.start,p.end)?'Début possible des règles':between(wheelDate,p.first,p.final)?'Fertilité possible':rec.note||Object.keys(rec).length?'Revoir cette journée':wheelDate>t?'Prévoir le dîner':'Noter ma journée'}
      else if(rec.start){label='Début des règles enregistré';title=pretty(t)}
      else if(!p.start)label=p.last?p.reason:'Pour commencer, indiquez vos dernières règles.';
      $('.summary').innerHTML='<div class="eyebrow">'+label+'</div><h2>'+title+'</h2>'+aux('cal','Voir le calendrier',wheelDate);
    }
    const select=e=>{
      const b=wheel.getBoundingClientRect(),a=Math.atan2(e.clientX-b.left-b.width/2,b.top+b.height/2-e.clientY);
      paint((z+Math.round(a*z/(2*Math.PI)))%z+1);
    };
    hit.onpointerdown=e=>{if(e.button!==0)return;wheel.classList.add('drag');hit.setPointerCapture(e.pointerId);select(e)};
    hit.onpointermove=e=>{if(hit.hasPointerCapture(e.pointerId))select(e)};
    hit.onlostpointercapture=()=>wheel.classList.remove('drag');
    hit.onkeydown=e=>{
      const k=e.key;
      if(k==='Enter'||k===' '){e.preventDefault();go('cal',wheelDate);return}
      if(!['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Home','End'].includes(k))return;
      e.preventDefault();paint(k==='Home'?1:k==='End'?z:Math.max(1,Math.min(z,+wheelDate.slice(8)+(['ArrowRight','ArrowUp'].includes(k)?1:-1))));
    };
    paint(+t.slice(8));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      screen.onscroll=()=>{
        const phase=Math.min(1,screen.scrollTop/Math.max(1,wheel.clientHeight));
        wheel.style.setProperty('--shrink',1-.3*phase);
        main.style.setProperty('--phase',phase);
      };
      screen.onscroll();
    }
  }
  function calendar(){
    const p=prediction(),t=today(),m=month.slice(0,7),first=(new Date(month+'T12:00').getDay()+6)%7;
    const count=new Date(+month.slice(0,4),+month.slice(5,7),0).getDate();
    let cells=[...'LMMJVSD'].map(l=>'<i>'+l+'</i>').join('')+'<i></i>'.repeat(first);
    for(let i=1;i<=count;i++){
      const d=m+'-'+String(i).padStart(2,'0'),o=day(d);
      const color=o.start||o.flow==='présent'||flows.includes(o.flow)?'blood':between(d,p.start,p.end)?'forecast':between(d,p.first,p.final)?'possible':'';
      const desc={blood:'règles',forecast:'début des règles estimé',possible:'fertilité possible'}[color]||'';
      cells+=btn('pick','<span class="'+color+(d===t?' today':d===date?' selected':'')+(Object.keys(o).length?' mark':'')+'">'+i+'</span>','cell','style="--n:'+i+'" data-d="'+d+'" aria-label="'+pretty(d)+' '+desc+'"');
    }
    const legend=(cl,name,v)=>'<div class="legend"><i class="'+cl+'"></i>'+name+'<span>'+v+'</span></div>';
    return '<div class="body"><div class="row"><span class="eyebrow">'+(p.day?'Jour '+p.day+' du cycle':'Mon calendrier')+'</span>'+btn('now','Aujourd’hui','aux')+'</div><div class="calTop"><h2>'+cap(fmt(month,{month:'long',year:'numeric'}))+'</h2>'+
      btn('prev',icon('back'),'','aria-label="Mois précédent"')+btn('next',icon('go'),'','aria-label="Mois suivant"')+'</div><div class="cal">'+cells+'</div>'+
      legend('blood','Règles notées',p.last?'Début le '+short(p.last):'')+
      (p.first?legend('possible','Fertilité possible',span(p.first,p.final)):'')+
      (p.start?legend('forecast','Début estimé',span(p.start,p.end)):'<p class="note">'+p.reason+'</p>')+
      '<p class="note">Le cercle noir indique aujourd’hui. Touchez une date pour la consulter ou la corriger.</p>'+(p.start?warning:'')+
      stack(link('regles',icon('add')+'Noter mes règles','primary',date<=t?date:t)+aux('fertile','Suivi de l’ovulation'))+'</div>';
  }
  function fertile(){
    const p=prediction(),enabled=data.prefs.fertile;
    const known=Object.keys(data.days).filter(d=>d<=today()&&(!p.last||d>=p.last)).sort().reverse();
    const lh=known.find(d=>day(d).lh),temp=known.find(d=>day(d).temp);
    const item=(t,v,d)=>link('journal','<b>'+t+'</b><span>'+v+icon('go',16)+'</span>','item',d||today());
    return article('Suivi facultatif','Ma fenêtre<br>fertile.',
      (enabled?p.first?'<h2 style="margin-top:24px;color:#6040bc">'+span(p.first,p.final)+'</h2><p>Période fertile possible. L’ovulation ne peut pas être datée avec certitude.</p>':'<p>'+p.reason+'</p>':'<p>Afficher une période de fertilité possible et noter, si vous le souhaitez, les résultats des tests urinaires LH et la température basale.</p>')+
      option('fertile','Afficher la fertilité','Masquer cette vue conserve les saisies.')+
      (enabled?item('Test urinaire LH',lh?short(lh)+' · '+day(lh).lh:'Non renseigné',lh)+item('Au réveil',temp?short(temp)+' · '+String(day(temp).temp).replace('.',',')+' °C':'Non renseignée',temp)+
      '<p class="note">Un test LH positif peut précéder une ovulation sans la confirmer. Les observations sont consignées séparément et ne déplacent pas les dates.</p>':'')+
      warning+option('pause','Suspendre les prévisions','Si la contraception hormonale ou une autre situation rend les prévisions inadaptées.')+
      '<details><summary>Comment les dates sont-elles estimées ?</summary><p>Alfred prend les durées les plus courtes et longues des six derniers cycles renseignés. Si elles sont identiques, il ajoute un jour de marge de chaque côté.</p>'+
      '<p>La plage indicative s’étend de 19 jours avant le début le plus précoce des prochaines règles à 14 jours avant le plus tardif. Les dates réelles peuvent être en dehors de cette plage.</p>'+
      '<p>Alfred suspend cet affichage avec moins de deux cycles complets, plus de sept jours d’écart, une durée hors de 21 à 35 jours ou une estimation dépassée. Ce sont des limites du calcul, pas un diagnostic.</p></details>'+
      stack(aux('cal','Voir le calendrier')));
  }
  function pills(name,options,value){
    return '<div class="pill" data-field="'+name+'">'+options.map(([k,t])=>btn('choice',esc(t),'','data-key="'+name+'" data-value="'+k+'" aria-pressed="'+(value===k)+'"')).join('')+'</div>';
  }
  function period(){
    const t=today(),o=day(date),selected=o.start?'start':o.flow==='traces'?'traces':o.end?'end':o.flow==='présent'||flows.includes(o.flow)?'flow':starts().some(d=>d<date&&diff(date,d)<=6&&!day(d).end&&!Object.keys(data.days).some(n=>n>d&&n<date&&day(n).end))?'flow':'start';
    const field=(k,l)=>'<label>'+l+'<input id="'+k+'" type="date" min="1900-01-01" max="'+t+'" '+(k==='periodDate'?'required value="'+date+'"':'')+'></label>';
    return article('Mon calendrier','Mes règles.',
      '<div class="pill">'+btn('set-date','Aujourd’hui','','data-date="'+t+'"')+btn('set-date','Hier','','data-date="'+shift(t,-1)+'"')+'</div>'+
      field('periodDate','Date à renseigner')+
      pills('period',[['start','Premier jour'],['flow','En cours'],['end','Dernier jour'],['traces','Traces isolées']],selected)+
      '<div id="flowOptions" '+(selected==='traces'?'hidden':'')+'><div class="field">Flux du jour · facultatif</div>'+
      pills('flow',flows.map(k=>[k,cap(k)]),o.flow)+
      '<div id="range" '+(selected==='start'?'':'hidden')+'>'+field('endDate','Jusqu’au dernier jour inclus · facultatif')+'</div></div>'+
      '<p class="note">Les traces isolées ne démarrent pas un cycle. Le dernier jour désigne le dernier jour de saignement.</p>'+
      '<div class="issue" role="alert"></div>'+stack(btn('commit-period','Enregistrer')+((o.start||o.flow||o.end)?btn('remove-period','Retirer la saisie du '+short(date),'danger'):'')+aux('cal','Voir le calendrier',date)));
  }
  const picked=k=>$('[data-field="'+k+'"] [aria-pressed=true]')?.dataset.value;
  async function commitPeriod(remove){
    const from=$('#periodDate').value,kind=picked('period'),to=kind==='start'&&!remove&&$('#endDate').value||from;
    const invalid=m=>{$('.issue').textContent=m};
    if(!valid(from)||!valid(to)||from<'1900-01-01'||to>today()||from>to)return invalid('Choisissez une date passée ou le jour même et vérifiez l’ordre des dates.');
    if(diff(to,from)>90)return invalid('Veuillez vérifier la durée ou saisir une période plus courte.');
    const range=Array.from({length:diff(to,from)+1},(_,i)=>shift(from,i));
    if(range.slice(1).some(d=>day(d).start))return invalid('Un autre début de cycle existe dans la période. Vérifiez les dates.');
    if(remove&&!confirm('Retirer les informations de règles de cette journée uniquement ?'))return;
    if(!remove&&kind==='start'&&starts().some(d=>d!==from&&Math.abs(diff(d,from))<14)&&!confirm('Un autre début de règles est proche. Confirmer ce nouveau premier jour ?'))return;
    for(const d of range){
      const o=entry(d);
      delete o.start;delete o.end;
      if(remove){delete o.flow;if(!Object.keys(o).length)delete data.days[d];continue}
      if(kind==='start'&&d===from)o.start=true;
      if(kind==='end'||kind==='start'&&d===to&&!!$('#endDate').value)o.end=true;
      if(kind==='traces')o.flow='traces';
      else if(d===from&&picked('flow'))o.flow=picked('flow');
      else if(d===from||!flows.includes(o.flow))o.flow='présent';
    }
    await save();dirty=false;go('cal',from);toast(remove?'Saisie retirée.':'Calendrier mis à jour.');
  }
  function journal(){
    const t=today(),o=day(date),prev=day(shift(date,-1)),now=date===t;
    const flow=o.start?'Premier jour':o.end?'Dernier jour':o.flow==='traces'?'Traces':o.flow&&o.flow!=='aucun'?'Règles notées':'Ajouter ou corriger';
    const choices=Object.entries(labels).map(([k,[name,...opts]])=>'<div class="field">'+name+'</div>'+pills(k,opts.map((t,i)=>[i+1,t]),o[k])).join('');
    return article('<div class="stepper">'+btn('yesterday',icon('back'),'','aria-label="Jour précédent"')+pretty(date)+btn('tomorrow',icon('go'),'','aria-label="Jour suivant" '+(now?'disabled':''))+'</div>',
      now?'De quoi ai-je<br>besoin ce soir ?':'Ma journée.',
      (now?'<div style="margin-top:22px">'+row('express','J’ai dix minutes','Trouver une idée pour le dîner',t)+row('diner-historique','Un plat que je connais','Revoir mes dîners et mes notes',t)+row('relais','Un coup de main','Préparer une demande de relais',t)+'</div>':'')+
      '<h2 style="margin-top:25px">Mon journal privé</h2><p class="note">Tout est facultatif. Touchez une réponse à nouveau pour l’enlever.</p>'+
      row('regles','Règles et saignements',flow,date)+
      (now&&Object.keys(labels).some(k=>prev[k])?btn('repeat','Reprendre le ressenti d’hier','aux'):'')+
      choices+'<div class="field">Douleur · de 0 à 10</div>'+pills('pain',Array.from({length:11},(_,i)=>[i,i]),o.pain)+
      (data.prefs.fertile||o.temp||o.lh?'<div class="field">Test urinaire LH</div>'+pills('lh',[['positif','Positif'],['négatif','Négatif']],o.lh)+'<label>Température basale au réveil (°C)<input id="temp" inputmode="decimal" autocomplete="off" placeholder="Facultatif" maxlength="6" value="'+esc(o.temp??'')+'"></label>':'')+
      '<label>Note personnelle<textarea id="personal" maxlength="1800" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Douleur, transit ou autre observation…">'+esc(o.note||'')+'</textarea></label>'+
      '<div class="issue" role="alert"></div>'+stack(btn('commit-journal','Enregistrer pour moi')+btn('skip','Terminer sans rien noter','aux')+aux('souvenir','Mon dîner et mon avis',date)+aux('echos','Voir les échos')));
  }
  async function commitJournal(){
    const temp=$('#temp')?.value.trim().replace(',','.');
    if(temp&&(!/^\d{2}(\.\d{1,2})?$/.test(temp)||+temp<30||+temp>45)){$('.issue').textContent='Vérifiez la température en degrés Celsius.';return}
    const o=entry(date);
    for(const k of [...Object.keys(labels),'pain']){
      const value=picked(k);if(value===undefined)delete o[k];else o[k]=+value;
    }
    const note=$('#personal').value.trim();if(note)o.note=note;else delete o.note;
    if($('#temp')){
      if(temp)o.temp=+temp;else delete o.temp;
      if(picked('lh'))o.lh=picked('lh');else delete o.lh;
    }
    if(!Object.keys(o).length)delete data.days[date];
    await save();dirty=false;
    go(date===today()?'home':'cal',date);
    if(page==='home'&&custom(date))$('.spill')?.scrollIntoView({block:'start'});
    toast('Journal enregistré sur cet appareil.');
  }
  function option(k,t,desc){
    return '<label class="option"><span>'+t+'<small>'+desc+'</small></span><input type="checkbox" role="switch" data-pref="'+k+'" '+(data.prefs[k]?'checked':'')+'></label>';
  }
  function preferences(){
    return article('Mes préférences','Je choisis<br>ce qui se voit.',
      '<p>Journal chiffré sur cet appareil. Ni lecture à voix haute, ni synchronisation des observations avec le foyer.</p>'+
      option('quiet','Mode tranquille','Sans suggestion de bilan ni rappel de repas au retour dans cet espace.')+
      option('pause','Suspendre les prévisions','Continuer à noter ses observations sans dates estimées.')+
      option('fertile','Suivi de la fertilité','Afficher la période possible, les tests LH et la température.')+
      '<div class="field">Mes données</div>'+row('sante','Apple Santé','Choisir ce que j’importe')+
      row('observations','Mon bilan','Préparer une copie pour une consultation')+
      row('fertile','Comprendre les estimations','Méthode et limites')+
      '<h3 style="margin-top:24px">Sortie discrète</h3><p class="note">La croix ferme le journal. Ce bouton le verrouille et revient aux recettes. Une demande de relais validée apparaît dans le foyer, sans motif privé.</p>'+
      stack(btn('kitchen','Revenir aux recettes')+btn('exit','Verrouiller','aux')+btn('erase','Supprimer mon journal','danger'))+
      '<p class="note">Le journal ne figure pas dans la sauvegarde familiale. Effacer le stockage du navigateur efface également ce journal.</p>');
  }
  function week(){
    const t=today(),p=prediction();
    const lines=Array.from({length:7},(_,i)=>{
      const d=shift(t,i),m=c.meal(d,'soir'),dish=c.byId[m?.rid]?.titre||m?.plat||'Dîner à choisir';
      const tasks=c.all('taches').filter(x=>x.date===d&&!x.fait&&c.pourMoi(x)).length;
      const events=c.jour(d).filter(c.pourMoi).length;
      const tag=between(d,p.start,p.end)?'Début des règles possible':between(d,p.first,p.final)?'Fertilité possible':'';
      const note=[events?events+' rendez-vous':'',tasks?tasks+(tasks===1?' tâche':' tâches'):'',tag,dinner?.status?.(d)].filter(Boolean);
      return link('panier','<em>'+fmt(d,{weekday:'short'})+'<b>'+Number(d.slice(8))+'</b></em><div><strong>'+esc(dish)+'</strong><small>'+esc(note.join(' · ')||'Choisir les deux options')+'</small></div>'+icon('go'),'weekday',d);
    }).join('');
    return article('Sept jours à partir d’aujourd’hui','Ma semaine.',
      '<p>Touchez un soir pour voir le panier et préparer deux options. Les dates estimées restent ici.</p>'+lines+
      (p.first?warning:'')+stack(aux('ralentir','Aujourd’hui, je ralentis')));
  }
  function slow(){
    return article('À mon rythme','Aujourd’hui,<br>je ralentis.',
      '<p>Choisissez ce qui vous soulagerait. Vos réponses à ce journal restent privées.</p>'+
      row('express','Un dîner plus simple','Revoir la version express',today())+row('relais','Demander un relais','Relire le message avant de l’envoyer',today())+
      btn('light','<div><b>Réorganiser la journée</b><span>Retourner dans Alfred pour choisir les tâches à reporter et le menu.</span></div>'+icon('go'),'rowbtn')+
      '<p class="note">Seules les modifications que vous validerez dans Alfred seront visibles dans le foyer.</p>'+option('quiet','Pas de sollicitation','Mettre en pause les suggestions de ce journal jusqu’à réactivation.'));
  }
  async function dispatch(el,e){
    const a=el.dataset.a;
    if(a==='exit'){close();return}
    if(a==='back'){
      if(!active()||page==='home'){close();return}
      const last=trail.at(-1);
      if(!last){go('home');return}
      const prev=page;go(last[0],last[1],true);if(page!==prev)trail.pop();return;
    }
    if(a==='go'){go(el.dataset.to,el.dataset.date);return}
    if(!active())return;
    if(a==='private'){go(page==='prive'?'home':'prive');return}
    if(module(page)){
      if(a==='sante-pick')pendingFile=true;
      return module(page).click?.(a,el,e);
    }
    switch(a){
      case 'open-day':go(el.dataset.d>today()?'panier':'journal',el.dataset.d);break;
      case 'wheel-open':go('cal',wheelDate);break;
      case 'prev':case 'next':{
        const d=new Date(month+'T12:00');d.setMonth(d.getMonth()+(a==='prev'?-1:1));
        if(d.getFullYear()<1900||d.getFullYear()>2100)return;
        month=iso(d);render();break;
      }
      case 'now':date=today();month=date.slice(0,7)+'-01';render();break;
      case 'pick':date=el.dataset.d;go(date>today()?'panier':'journal',date);break;
      case 'set-date':go('regles',el.dataset.date);break;
      case 'choice':{
        const k=el.dataset.key,on=el.getAttribute('aria-pressed')==='true';
        el.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===el&&(k==='period'||!on))));
        if(k==='period'){$('#flowOptions').hidden=el.dataset.value==='traces';$('#range').hidden=el.dataset.value!=='start'}
        dirty=true;break;
      }
      case 'repeat':{
        const old=day(shift(date,-1));
        for(const k of Object.keys(labels))if(old[k]){
          $('[data-field="'+k+'"]').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.value===old[k])));
        }
        dirty=true;toast('Relisez les cinq indicateurs avant de valider.');break;
      }
      case 'skip':dirty=false;go('home');break;
      case 'tomorrow':case 'yesterday':go('journal',shift(date,a==='tomorrow'?1:-1));break;
      case 'commit-period':case 'remove-period':await commitPeriod(a==='remove-period');break;
      case 'commit-journal':await commitJournal();break;
      case 'light':go('leger');break;
      case 'kitchen':close();c.show('recettes');break;
      case 'erase':
        if(confirm('Supprimer définitivement toutes les dates, les notes et les préférences de ce journal sur cet appareil ? Cette action est irréversible.')){
          const token=epoch;await store.sauve(session,null);
          if(epoch===token){close();c.toast('Journal privé supprimé sur cet appareil.')}
        }break;
    }
  }
  // Aucun texte du journal ne remonte vers l'interface et les commandes vocales.
  async function run(action){
    if(busy)return;
    const id=epoch;
    busy=true;
    try{await action()}catch{if(id===epoch)toast('Action interrompue. Vérifiez vos données et réessayez.')}
    finally{if(id===epoch)busy=false}
  }
  root.addEventListener('click',e=>{
    e.stopPropagation();
    const el=e.target.closest('[data-a]');if(!el)return;
    if(el.dataset.a==='exit'){close();return}
    run(()=>dispatch(el,e));
  });
  root.addEventListener('submit',e=>{e.preventDefault();e.stopPropagation();if(e.target.id==='auth')authentication()});
  root.addEventListener('input',e=>{e.stopPropagation();if(page==='journal'||page==='regles'&&e.target.id!=='periodDate')dirty=true});
  root.addEventListener('change',e=>{
    e.stopPropagation();
    const el=e.target;
    if(!active())return;
    if(el.id==='periodDate'&&valid(el.value)&&el.value<=today()&&el.value>='1900-01-01'){go('regles',el.value);return}
    if(el.dataset.pref){data.prefs[el.dataset.pref]=el.checked;run(async()=>{await save();refresh()});return}
    if(el.type==='file'){
      pendingFile=false;
      if(page==='sante')return void health?.change?.(el,e)?.catch(()=>toast('Lecture interrompue.'));
    }
    run(()=>module(page)?.change?.(el,e));
  });
  root.addEventListener('cancel',()=>{pendingFile=false});
  for(const name of ['pointerdown','keydown','input','scroll'])root.addEventListener(name,resetClock,true);
  root.addEventListener('keydown',e=>{e.stopPropagation()});
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  addEventListener('pagehide',close);
  document.addEventListener('visibilitychange',()=>{
    if(!dialog.open)return;
    if(document.hidden){
      if(page==='sante'&&pendingFile){
        hiddenAt=Date.now();$('#mask').hidden=false;hideTimer=setTimeout(close,180000);
      }else close();
    }else if(hiddenAt){
      clearTimeout(hideTimer);
      if(Date.now()-hiddenAt>180000)close();
      $('#mask').hidden=true;hiddenAt=0;
    }
  });
  return {open,close,opened:()=>dialog.open};
};
