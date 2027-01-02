/* Section Repas. Les vues relisent les mêmes menus que l'accueil et les courses.
   Les changements de plat, de quantité et d'heure restent des brouillons
   jusqu'à une action explicite. Ni noms ni journées de démonstration ici. */
window.installerRepas=function(c){
  'use strict';
  const {$,QUI,S,esc:E,meal,hor,lect,fmt,euro,tempsTotal:temps,portionsPour,coutPart,
    toast,reserves,base,journee,show,okH,ensemble,write}=c;
  const horloge=window.installerHorairesRepas(c),{minutes,heure}=horloge;
  const ids=Object.keys(QUI),enf=ids.find(q=>!c.ADU.includes(q));
  const auj=(j=0)=>c.iso(c.plus(j)),jour=d=>new Date(d+'T12:00');
  const maj=t=>t.slice(0,1).toUpperCase()+t.slice(1);
  const nomJour=d=>maj(jour(d).toLocaleDateString('fr-FR',{weekday:'long'}));
  const heureCode=m=>[Math.floor((m+1440)%1440/60),(m+1440)%60].map(n=>String(n).padStart(2,'0')).join(':');
  const nb=n=>['aucune','une','deux','trois'][n]||n;
  const pour=L=>L.length===1?'pour '+QUI[L[0]]:'pour '+nb(L.length);
  const conv=m=>ids.filter(q=>!Array.isArray(m?.convives)||m.convives.includes(q));
  const compatible=(r,L)=>r?.k==='plat'&&L.length&&L.every(q=>!r.sans?.includes(q)&&!c.interdit(r,q));
  const montant=(r,L)=>coutPart(portionsPour(r,L));
  const menus=d=>meal(d,'soir'),cible=d=>[menus(d)?.heure,hor(lect()).soir,'19:30'].find(okH);
  const version=d=>JSON.stringify(menus(d)||null);
  const actif=()=>!c.estEnf()&&!!c.cfg.nom&&c.profilId(c.cfg.nom)===lect()&&c.ADU.includes(lect());
  const courts={
    'tian-poulet':['Tian provençal','Poulet et légumes rôtis.'],
    'boulettes-dinde':['Boulettes de dinde','Semoule et sauce tomate.'],
    'gnocchis-poulet':['Gnocchis dorés','Poulet et sauce tomate.'],
    'boeuf-brocoli':['Bœuf sauté','Brocoli et riz.'],
    'burritos':['Burritos doux','Dinde, riz et haricots.']
  };
  function titre(r){
    if(courts[r.id])return courts[r.id][0];
    const t=r.titre.split(/, | & /)[0];
    return t.length>=8?t:r.titre;
  }
  function detail(r){
    if(courts[r.id])return courts[r.id][1];
    const t=r.titre.slice(titre(r).length).replace(/^[,& ]+/,'').replace(/ & /g,' et ');
    return t?maj(t)+'.':temps(r)+' min au total.';
  }
  const ic=(name,size=18)=>'<svg width="'+size+'" height="'+size+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+({
    back:'<path d="m15 5-7 7 7 7"/>',go:'<path d="m9 5 7 7-7 7"/>',plus:'<path d="M12 5v14M5 12h14"/>',
    mark:'<path fill="currentColor" stroke="none" d="M1 6Q1 3.5 3.8 5L10 9v6l-6.2 4Q1 20.5 1 18Q2 12 1 6ZM23 6q0-2.5-2.8-1L14 9v6l6.2 4Q23 20.5 23 18Q22 12 23 6Z"/><rect x="10.6" y="9" width="2.8" height="6" rx=".8" fill="currentColor" stroke="none"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.9"/><path d="M16 16l5.5 5.5"/>'
  })[name]+'</svg>';
  const photo=(r,cl='')=>r?.ph&&/^[a-zA-Z0-9._-]+\.webp$/.test(r.ph)?
    '<img class="photo '+cl+'" src="photos/'+r.ph+'" alt="'+E(r.titre)+'">':'';
  let v,pile,actions,last,swipe;
  function reset(){v={vue:'soir',d:auj(),jour:auj(),qui:lect()};pile=[];last=null}
  reset();
  function afficher(){
    if(c.panel!=='menu')return show('menu');
    $('body').scrollTop=0;c.paint(true);
  }
  function aller(vue,opts={},simple=false){
    if(!simple)pile.push(v);
    v={...v,vue,...opts};afficher()
  }
  function racine(vue='soir',d=auj(),opts={}){
    reset();v={...v,vue,d,...opts};afficher()
  }
  function retour(){if(!pile.length)return racine();v=pile.pop();afficher()}
  const allerA=(page,opts)=>()=>aller(page,opts);
  const rac=(page,d)=>()=>racine(page,d);
  function bouton(fn,t,cl='',at=''){
    const id=actions.push(fn)-1;
    return '<button type="button" class="'+cl+'" data-rp="'+id+'" '+at+'>'+t+'</button>'
  }
  const principal=(fn,t)=>bouton(fn,E(t),'primary');
  const lien=(fn,t)=>bouton(fn,E(t)+ic('go',14),'aux');
  const pileBtns=(s,cl='')=>'<div class="stack '+cl+'">'+s+'</div>';
  const entete=(k,t,br=false)=>'<div class="heading"><div class="kicker">'+E(k)+'</div><h1 class="'+(t.length>27?'long':t.length>19?'medium':'')+'">'+(br?E(t).replace('\n','<br>'):E(t))+'</h1></div>';
  function barre(t){
    const accueil=!t;
    return '<div class="bar">'+bouton(accueil?rac('soir'):retour,ic(accueil?'mark':'back',accueil?23:20)+E(t||'Repas'),'brand')+
      bouton(c.catalogue,ic('search',20)+'Recettes','search','aria-label="Explorer les recettes"')+'</div>';
  }
  function segments(k){
    return '<div class="segments" role="group" aria-label="Repas">'+[['soir','Ce soir'],['heure','Horaires'],['duo','Semaine']].map(([page,t])=>
      bouton(()=>racine(page,page==='heure'?v.d:auj(),page==='heure'?{idee:v.idee,h:v.h}:{}),t,k===page?'segon':'','aria-pressed="'+(k===page)+'"')).join('')+'</div>'
  }
  const cadre=(cl,s,t)=>'<div class="rp '+cl+'">'+barre(t)+s+'</div>';
  const interieur=(t,cl,k,titre,s)=>cadre('insidePage '+cl,entete(k,titre)+s,t);
  const liste=rows=>'<div class="list">'+rows.join('')+'</div>';
  function ligne(avant,t,s,fn,tag='',cl=''){
    const contenu='<i>'+(typeof avant==='object'?photo(avant,'thumb'):E(avant))+'</i><div><b>'+E(t)+'</b>'+(s?'<p>'+E(s)+'</p>':'')+'</div>'+
      (tag?'<small>'+E(tag)+'</small>':'')+(fn?ic('go',16):'');
    return fn?bouton(fn,contenu,'item '+cl):'<div class="item '+cl+'">'+contenu+'</div>'
  }
  const ss=t=>'<p class="calm">'+E(t)+'</p>';
  const btnPlanning=()=>lien(()=>show('planning'),'Modifier le planning');
  const choixLibre=d=>()=>c.choisir(d,'soir','famille');
  const voir=(r,d)=>()=>c.ouvrirFiche(r.id,'menu',d);
  function options(d,L,max=Infinity,sauf=''){
    const possibles=c.CAT.filter(r=>r.id!==sauf&&compatible(r,L)&&c.saison(r,d)&&temps(r)<=max);
    const ok=possibles.filter(r=>!L.some(q=>c.deplait(r,q))&&c.memoire.score(r,'')>=0);
    const filtres=journee.selection(d,ok.length?ok:possibles);
    const deja=new Set([...S.menu.values()].filter(m=>m.date>=auj(-4)&&m.date<=auj(6)).map(m=>m.rid));
    const rang=r=>4*c.memoire.score(r,'')+(S.favoris.has(r.id)?3:0)-(deja.has(r.id)?2:0)
      -reserves.manquants(portionsPour(r,L),d)*.8+L.filter(q=>c.plait(r,q)).length;
    return filtres.map(r=>({r,n:rang(r)})).sort((a,b)=>b.n-a.n||a.r.id.localeCompare(b.r.id)).map(e=>e.r)
  }
  function diner(d){
    const m=menus(d),L=conv(m),h=v.h||cible(d),fait=reserves.prepare(d,'soir');
    const manuel=m?.plat&&m.plat!=='Rien de prévu'&&!c.byId[m.rid];
    let r=c.byId[m?.rid];
    if(!r&&!manuel&&L.length){
      r=c.byId[v.idee];
      if(!compatible(r,L))r=options(d,L)[0];
      if(r)v.idee=r.id
    }
    return {d,L,h,fait,m,r,manuel,idee:r&&m?.rid!==r.id,autorise:compatible(r,L),ver:version(d)}
  }
  function tropTard(){toast('Le menu a changé. Vérifiez le dîner avant de continuer.');racine()}
  function enregistrer(x,r,h,L=x.L){
    if(!actif()||x.d<auj()||version(x.d)!==x.ver||reserves.prepare(x.d,'soir')){tropTard();return false}
    if(!compatible(r,L)||!okH(h)){toast('Vérifiez les convives, la recette et l’heure.');return false}
    const p=base.pour(x.d);
    if(p?.active&&(x.m?.rid!==r.id||L.join()!==x.L.join())){
      if(p.taux>0){toast('Une sauce a déjà été réservée. Vérifiez les deux dîners dans Semaine.');return false}
      if(!confirm('Cet ajustement sépare les deux dîners. Continuer sans la préparation commune ?')||!base.desactiver(p))return false;
    }
    ensemble(()=>{
      const actuel=menus(x.d);
      write('menu',x.d+'_soir',{...(actuel?.rid===r.id?actuel:{}),date:x.d,moment:'soir',rid:r.id,plat:r.titre,heure:h,convives:L});
      reserves.actualiser()
    });
    toast('Dîner enregistré pour '+heure(minutes(h))+'.');return true
  }
  function adopter(x,vers='soir'){
    return ()=>{if(enregistrer(x,x.r,x.h))racine(vers,x.d)}
  }
  function sansPlat(x,k){
    const {d,L,m,manuel,r}=x;
    const titre=!L.length?'Personne à table.':manuel?m.plat:r?'Plat à vérifier.':'Votre dîner.';
    const mot=!L.length?'Les convives sont absents pour ce dîner.':manuel?'Repas saisi à la main. Choisissez une recette pour calculer les portions et les horaires.':
      r?'Le plat ne correspond plus aux contraintes des convives. Vérifiez les profils avant de changer de recette.':'Aucune recette compatible trouvée pour ce dîner.';
    return cadre('without',segments(k)+entete(nomJour(d),titre)+pileBtns('<p>'+E(mot)+'</p>'+
      (L.length?principal(choixLibre(d),'Choisir un plat'):principal(()=>show('bilan'),'Ma journée'))+lien(allerA('jour'),'Voir les autres repas')+btnPlanning()));
  }
  function ceSoir(x){
    if(!x.autorise)return sansPlat(x,'soir');
    const {r,d,L,h,fait,idee}=x;
    const estJour=d===auj(),pers=pour(L),titreH=nomJour(d)+' · '+(fait?'Déjà préparé':idee?'Idée '+pers:'Dîner '+pers);
    const cle=base.pour(d),question=cle?.active&&cle.a.d===d&&d<=auj()&&cle.taux==null&&!cle.b.fait;
    const actions=principal(allerA('assiettes'),L.length===1?'Voir l’assiette':'Voir les '+nb(L.length)+' assiettes')+
      (fait?lien(allerA('semaine'),'Voir la semaine'):lien(allerA('choix'),'Changer de plat'));
    return cadre('tonight',segments('soir')+entete(titreH,titre(r)+'.')+
      bouton(allerA('plat'),photo(r,'big'),'hero','aria-label="Voir le détail du plat"')+
      pileBtns('<h2>'+E(detail(r))+'</h2><p>À table à '+heure(minutes(h))+' &nbsp;·&nbsp; Environ '+euro(montant(r,L))+' '+E(pers)+'</p>'+actions)+
      (question&&fait?pileBtns(lien(()=>duoAction(cle,'confirmer'),'Confirmer la sauce restante')):'')+
      (!estJour?pileBtns(lien(rac('soir'),'Retrouver ce soir')):''))
  }
  function resumePart(r,q){
    const part=c.portion(r,q),texte=i=>fmt(i,part[i])+' '+c.ING[i].nom.toLowerCase();
    if(r.id==='tian-poulet')return fmt('chick',part.chick)+' de poulet · '+(q===enf?'Légumes à part':fmt('cour',part.cour+part.tomf)+' de légumes');
    return Object.keys(part).slice(0,2).map(texte).join(' · ')
  }
  function assiettes(x){
    const {r,L,d,idee,fait}=x;
    return interieur('Dîner','plates',titre(r),L.length===1?'Une assiette.':'Un plat, '+nb(L.length)+' assiettes.',
      photo(r,'strip')+liste(L.map(q=>ligne(QUI[q][0],QUI[q],resumePart(r,q),allerA('part',{pers:q}))))+
      pileBtns((idee?principal(adopter(x,'heure'),'Inscrire ce dîner'):fait?principal(voir(r,d),'Revoir la recette'):
        principal(allerA('heure'),'Choisir l’heure du dîner'))+lien(allerA('jour'),'Voir les autres repas')+
        (!fait?lien(allerA('convives',{liste:[...L]}),'Ajuster les convives'):'')+lien(voir(r,d),'Voir la recette complète')))
  }
  function convives(x){
    return interieur('Assiettes','plates',nomJour(x.d),'Qui dîne à la maison ?',
      liste(ids.map(q=>ligne(QUI[q][0],QUI[q],v.liste.includes(q)?'À table':'Absent',()=>{
        v.liste=v.liste.includes(q)?v.liste.filter(i=>i!==q):ids.filter(i=>v.liste.includes(i)||q===i);afficher()
      },v.liste.includes(q)?'✓':'＋')))+pileBtns(!v.liste.length?ss('Sélectionnez au moins une personne.'):!compatible(x.r,v.liste)?ss('Le plat ne convient pas à tous les convives.') :
        ss('Environ '+euro(montant(x.r,v.liste))+' '+pour(v.liste))+principal(()=>{if(enregistrer(x,x.r,x.h,v.liste))racine('assiettes',x.d)},'Confirmer le dîner'))+pileBtns(lien(retour,'Annuler')))
  }
  function part(x){
    const q=v.pers,r=x.r,adapte=q===enf;
    if(!x.L.includes(q))return assiettes(x);
    const enfant=r.et.find(t=>t.startsWith('Pour '+QUI[enf]+' :'))?.split(' : ').slice(1).join(' : ');
    const amounts=liste(Object.entries(c.portion(r,q)).map(([i,n])=>ligne('',c.ING[i].nom,'',null,fmt(i,n))));
    const instructions=r.id==='tian-poulet'?['Mettre de côté la part de '+QUI[q]+'.','Présenter le poulet et les pommes de terre séparément.','Proposer un peu de tomate et de courgette mixées à côté, sans insister.']:null;
    const guide=instructions?liste(instructions.map((s,i)=>ligne(i+1,['Avant l’assaisonnement','Au moment de servir','Pour découvrir les légumes'][i],s))):
      pileBtns(ss(enfant?maj(enfant):'Servez les éléments séparément selon ses préférences.'));
    return interieur('Les assiettes','child','Pour '+QUI[q],adapte?'À côté, si besoin.':'Dans son assiette.',
      photo(r,'strip')+(adapte?guide:'')+(adapte?'<details><summary>Voir les quantités</summary>'+amounts+'</details>':amounts)+
      pileBtns(principal(allerA('deroule'),'Voir le déroulé')+lien(retour,'Revoir les assiettes')))
  }
  const champHeure=(id,label,h)=>'<label class="saisieHeure">'+E(label)+'<input type="time" id="rp-'+id+'" value="'+E(h)+'" required></label>';
  function horaires(x,frise=false){
    if(!x.autorise)return sansPlat(x,'heure');
    const {d,L,h,r,idee,fait}=x,p=base.pour(d),pret=p?.active&&p.b.d===d&&p.taux===100;
    const plan=horloge.plan(r,h,L,{basePrete:pret}),m=minutes(h);
    const changer=hm=>{if(okH(hm))aller('heure',{h:hm},true)};
    if(frise){
      const diff=idee||h!==cible(d);
      const note=pret?'La sauce est déjà prête. Gardez une marge pour le reste du plat.':plan.note;
      const charger=()=>c.cuisinerJour(r.id,d);
      return interieur('Horaires','timing',titre(r)+' · '+L.length+' personne'+(L.length>1?'s':''),'À table à '+heure(m)+'.',
        liste(plan.etapes.map(e=>ligne(heure(e.m),e.titre,e.texte,e.enfant?allerA('part',{pers:enf}):null,'','timed')))+
        pileBtns(ss(note)+(fait?principal(voir(r,d),'Revoir la recette'):
          (diff?principal(adopter(x,'deroule'),(idee?'Inscrire le dîner à ':'Confirmer ')+heure(m)):principal(charger,'En cuisine'))+
          lien(allerA('retard'),'Un imprévu ?'))+lien(allerA('heure'),'Changer l’heure')+lien(voir(r,d),'Voir la recette')))
    }
    swipe=dir=>{if(!fait)changer(heureCode(m+dir*30))};
    const options=[-30,0,30].map(n=>bouton(n?()=>changer(heureCode(m+n)):allerA('regler'),heure((m+n+1440)%1440),n?'':'active',n?'':'aria-label="Heure précise, '+heure(m)+'"')).join('');
    return cadre('dark horaire',segments('heure')+
      '<div class="ring"><div class="marks" aria-hidden="true">'+plan.svg+'</div><div class="inside"><p>'+(fait?'Déjà préparé':plan.debut<0?'En cuisine la veille à':'En cuisine à')+'</p>'+
      '<strong aria-live="polite">'+heure((plan.debut+1440)%1440)+'</strong><small>'+E(titre(r))+'</small></div></div>'+
      '<div class="key">'+plan.legende.map(t=>'<span>'+E(t)+'</span>').join('')+'</div>'+
      pileBtns('<h2>'+(fait?'Dîner de '+nomJour(d).toLowerCase():d===auj()?'À quelle heure dîne-t-on ?':nomJour(d)+', à quelle heure ?')+
      '</h2>'+(fait?'':'<div class="slots">'+options+'</div>')+principal(allerA('deroule'),'Voir le déroulé')+
      (fait?'':h!==cible(d)||idee?lien(adopter(x,'heure'),(idee?'Inscrire le dîner à ':'Confirmer ')+heure(m)):'')))
  }
  function regler(x){
    return interieur('Horaires','timeForm',titre(x.r),'À quelle heure ?',
      champHeure('diner','À table',x.h)+pileBtns(principal(()=>{
        const h=$('rp-diner').value;
        if(!okH(h))return toast('Choisissez une heure.');
        pile.pop();aller('heure',{h},true)
      },'Recalculer le départ')+lien(retour,'Annuler')))
  }
  function retard(x){
    const t=new Date(),maintenant=t.getHours()*60+t.getMinutes(),fin=minutes(x.h);
    const r=v.retour||heureCode(x.d===auj()&&maintenant>fin-temps(x.r)?maintenant:Math.max(0,fin-25));
    return interieur('Horaires','timeForm',nomJour(x.d),'Un imprévu ?',
      champHeure('retour','De retour à la maison',r)+champHeure('diner','À table',x.h)+pileBtns(
        ss('Comparez le plat prévu avec une recette plus rapide avant de décider.')+
        principal(()=>{const a=$('rp-retour').value,h=$('rp-diner').value;
          if(!okH(a)||!okH(h)||minutes(a)>=minutes(h))return toast('Prévoyez le retour avant le dîner, le même jour.');
          aller('reponse',{retour:a,h,autre:null})
        },'Trouver une solution')+lien(retour,'Annuler')))
  }
  function proposition(p,id){
    const r=c.byId[id];
    if(!compatible(r,conv(menus(p.date)))){toast('Choisissez un plat compatible avec les convives.');return true}
    if(reserves.prepare(p.date,'soir')){toast('Ce dîner a déjà été préparé.');return true}
    if(p.date!==v.d){reset();v.d=p.date}
    aller('proposition',{autre:id,ver:version(p.date),retour:null});
    return true
  }
  function choix(x){
    const {r,d,L}=x;
    const autres=options(d,L,Infinity,r.id);
    const plats=[r,...autres.slice(0,2)];
    return interieur('Dîner','select','Comparer '+pour(L),'Que garde-t-on ?',
      liste(plats.map((a,i)=>ligne(a,titre(a),temps(a)+' min · '+euro(montant(a,L))+(i===0?(x.idee?' · Idée':' · Au menu'):''),
        i?allerA('comparer',{autre:a.id,ver:x.ver,retour:null}):allerA('plat'),'','foodrow')))+
      pileBtns(principal(allerA('retard'),'Je manque de temps')+lien(choixLibre(d),'Toutes les recettes')+lien(allerA('semaine'),'Parcourir la semaine')))
  }
  function onde(){
    const a=Array.from({length:54},(_,i)=>{
      const h=(26+71*Math.sin(i*.108)**2)*(.3+.7*Math.sin(i*.41)**2);
      const couleurs=[[60,132,255],[91,225,255],[169,117,255],[251,103,168],[255,176,125]];
      const x=i/53*4,k=Math.min(3,Math.floor(x)),rgb=couleurs[k].map((e,j)=>Math.round(e+(couleurs[k+1][j]-e)*(x-k)));
      return '<i style="--amp:'+h.toFixed(1)+'px;--color:rgb('+rgb.join(',')+');--t:-'+(i%29*.065).toFixed(2)+'s"></i>'
    });
    return '<div class="speech" aria-hidden="true">'+a.join('')+'</div>'
  }
  function reponse(x){
    const {L,r,d,h,fait}=x;
    const a=minutes(v.retour),libre=minutes(h)-a;
    const ok=temps(r)<=libre;
    const sansPreparationPrealable=k=>!k.et.some(s=>/la veille|déjà cuit|déjà prêt|préalablement cuit/i.test(s));
    const candidats=fait||ok?[]:options(d,L,libre,r.id).filter(sansPreparationPrealable);
    const boeuf=c.byId['boeuf-brocoli'];
    const remplaceTian=r.id==='tian-poulet'&&compatible(boeuf,L)&&!L.some(q=>c.deplait(boeuf,q))&&
      c.memoire.score(boeuf,L)>=0&&temps(boeuf)<=libre&&c.saison(boeuf,d);
    const rapide=fait||ok?null:remplaceTian?boeuf:candidats[0];
    const texte=fait?'Ce dîner est déjà préparé.':ok?titre(r)+' tient dans ce créneau. Comptez '+temps(r)+' minutes.':
      rapide?titre(rapide)+' · '+temps(rapide)+' minutes.':'Aucun autre plat compatible dans ce délai. Décalez le dîner ou choisissez une autre heure.';
    return cadre('insidePage dark voice',entete(nomJour(d),'« Je rentre à '+heure(a)+'.\nOn mange à '+heure(minutes(h))+' ? »',true)+onde()+
      pileBtns('<h2>Vous avez '+libre+' minutes.</h2><p>'+E(texte)+'</p>'+
        (rapide?principal(allerA('comparer',{autre:rapide.id,ver:x.ver}),'Comparer les deux plats'):ok&&!fait?principal(allerA('deroule'),'Voir le déroulé'):principal(allerA('heure'),'Voir les horaires'))+
        lien(allerA('retard'),'Modifier les heures')+lien(rac('soir',d),'Conserver le dîner')),'Alfred')
  }
  function comparer(x){
    const {r,d,L,h}=x,a=c.byId[v.autre],debut=v.retour?minutes(v.retour):Math.max(0,minutes(h)-temps(r));
    const delta=temps(r)-temps(a),eu=Math.round(montant(a,L)*100)-Math.round(montant(r,L)*100);
    const bloc=k=>'<div>'+photo(k)+'<h3>'+E(titre(k))+'</h3><span>'+temps(k)+' min</span><b>'+heure(debut+temps(k))+'</b><p>'+euro(montant(k,L))+'</p></div>';
    const bilan=(delta?Math.abs(delta)+' min plus '+(delta>0?'tôt':'tard'):'Même durée')+' · '+(eu?euro(Math.abs(eu)/100)+' de '+(eu>0?'plus':'moins'):'même prix')+' '+pour(L)+'.';
    const fin=debut+temps(a),cibleMin=Math.max(minutes(h),fin);
    return interieur('Choix du plat','compare','Début à '+heure(debut)+' · '+maj(pour(L)),'Lequel ce soir ?',
      '<div class="comparison">'+bloc(r)+bloc(a)+'</div>'+pileBtns(ss(bilan)+
        (cibleMin>=1440?ss('Ce plat serait prêt après minuit. Modifiez le départ.'):
        (cibleMin!==minutes(cible(d))?ss('Nouvelle heure du dîner proposée à '+heure(cibleMin)+'.'):'')+principal(()=>{
          if(enregistrer(x,a,heureCode(cibleMin)))racine('choisi',d,{depart:debut})
        },'Choisir '+(a.id==='boeuf-brocoli'?'le bœuf sauté':'ce plat')))+
        lien(rac('soir',d),'Garder le dîner')+lien(voir(a,d),'Consulter la recette')+lien(choixLibre(d),'Autres recettes')))
  }
  function choisi(x){
    return interieur('Dîner','check',nomJour(x.d)+' · '+maj(pour(x.L)),'Prêt vers '+heure(v.depart+temps(x.r))+'.',
      photo(x.r,'strip')+pileBtns('<h2>'+E(titre(x.r))+'</h2><p>Début à '+heure(v.depart)+'.<br>Environ '+euro(montant(x.r,x.L))+' '+E(pour(x.L))+', desserts inclus.</p>'+
      principal(voir(x.r,x.d),'Voir la recette')+lien(rac('heure',x.d),'Revoir les horaires')+lien(allerA('semaine'),'Voir la semaine')))
  }
  function plat(x,autre=false){
    const {d,L}=x,r=autre?c.byId[v.autre]:x.r,p=base.pour(d),idee=autre||x.idee;
    const valeurs=[[r.min+' min','Préparation'],[temps(r)+' min','Au total'],[euro(montant(r,L)),maj(pour(L))]];
    const prix='<div class="stats">'+valeurs.map(([n,s])=>'<div><b>'+E(n)+'</b><p>'+E(s)+'</p></div>').join('')+'</div>';
    const associe=!idee&&p&&(p.a.r.id===r.id||p.b.r.id===r.id);
    let suite='';
    if(idee)suite=principal(adopter({...x,r}),'Inscrire ce dîner')+lien(voir(r,d),'Consulter la recette');
    else{
      if(associe)suite=principal(()=>duoAction(p,p.active&&p.a.d<=auj()?'confirmer':'base'),
        !p.active?'Préparer la base commune':p.a.d>auj()?'Voir les quantités':'Vérifier la sauce');
      suite+=(associe?lien:principal)(voir(r,d),'Voir la recette')+lien(allerA('assiettes'),'Voir les assiettes')+
        (!x.fait?lien(allerA('choix'),'Changer de plat'):'')
    }
    return interieur('Repas','recipe',nomJour(d)+' · '+(idee?'Idée ':'Dîner ')+pour(L),titre(r)+'.',
      photo(r,'strip')+prix+pileBtns('<p>'+E(detail(r))+'<br>À table à '+heure(minutes(x.h))+'.</p>'+suite))
  }
  function semaine(onglet=false){
    const p=base.paire();
    const jours=Array.from({length:7},(_,i)=>{
      const d=auj(i),m=menus(d),r=c.byId[m?.rid],L=conv(m),commun=p?.prevu&&[p.a.d,p.b.d].includes(d);
      return ligne(r||jour(d).getDate(),r?titre(r):m?.plat||'Choisir un dîner',
        nomJour(d)+(commun?' · Base commune':'')+(L.length!==ids.length?' · '+pour(L):''),
        allerA(r?'plat':'soir',{d,h:null,idee:null}),r?temps(r)+' min':'','weekrow')
    });
    const suite=p?principal(()=>duoAction(p,'base'),'Voir ce qui se prépare ensemble'):'';
    const boutons='<button class="'+(p?'aux':'primary')+'" id="remplirSemaine">Compléter la semaine</button>'+
      '<button class="aux" id="calc">Calculer les courses</button>';
    return cadre('insidePage week'+(onglet?' weekly':''),(onglet?segments('duo'):'')+
      entete('Du '+nomJour(auj()).toLowerCase()+' au '+nomJour(auj(6)).toLowerCase(),'Les sept dîners.')+liste(jours)+
      pileBtns(suite+lien(allerA('jour',{d:auj(),h:null,idee:null}),'Voir les autres repas')+boutons+btnPlanning()),onglet?'':'Semaine')
  }
  function journeeRepas(x){
    const d=x.d,we=jour(d).getDay()%6===0;
    const titre=we?'Déjeuner':'Déjeuners séparés';
    const quand=sl=>heure(minutes(hor(lect())[sl]));
    const ou=meal(d,'midi',enf)?.plat?'Le menu du midi pour chacun.':QUI[enf]+(jour(d).getDay()===3?' au centre de loisirs.':' à la cantine.');
    const heures=[['matin','Petit-déjeuner','Une idée pour chacun.'],['midi',titre,we?'Les assiettes du midi.':ou],
      ['gouter','Pause et goûter','Selon les envies de chacun.'],['soir','Dîner de famille',x.m?.plat||'À choisir ensemble.']];
    return interieur('Repas','dayview',nomJour(d)+' · '+ids.map(q=>QUI[q]).join(', '),'Qui mange où ?',
      liste(heures.map(([s,t,desc])=>ligne(s==='soir'?heure(minutes(cible(d))):quand(s),t,desc,
        s==='soir'?allerA('soir'):allerA('individuel',{sl:s}),'','timed')))+
      pileBtns(principal(allerA('individuel',{sl:'matin'}),'Voir les petits-déjeuners')+lien(allerA('semaine'),'Les sept dîners')+btnPlanning()))
  }
  function individuel(x){
    const {d}=x,s=v.sl,mi=s==='midi',mat=s==='matin',j=jour(d).getDay();
    const repas=ids.map(q=>{
      const m=meal(d,s,q),r=c.byId[m?.rid],libre=mi&&q===enf&&j%6!==0&&!m?.plat;
      return {q,m,r,libre}
    });
    const r=repas.find(a=>a.r)?.r;
    return interieur('Journée','breakfast',nomJour(d)+' · '+(mi?'Midi':mat?'Petit-déjeuner':'Pause et goûter'),
      mat?'Chacun son matin.':mi?'Le midi de chacun.':'Une petite pause.',photo(r,'strip')+
      liste(repas.map(({q,m,r,libre})=>ligne(QUI[q][0],QUI[q],heure(minutes(hor(q)[s]))+' · '+
        (libre?(j===3?'Centre de loisirs':'Cantine'):m?.plat||'Choisir une recette'),r?allerA('detailPart',{pers:q}):()=>c.choisir(d,s,q))))+
      pileBtns(principal(retour,'Retrouver la journée')+btnPlanning()))
  }
  function detailPart(x){
    const q=v.pers,s=v.sl,m=meal(x.d,s,q),r=c.byId[m?.rid];
    if(!r)return individuel(x);
    const o=c.portion(r,q);
    return interieur('Journée','breakfast',nomJour(x.d)+' · '+QUI[q],r.titre,photo(r,'strip')+
      liste(Object.entries(o).map(([i,n])=>ligne('',c.ING[i].nom,'',null,fmt(i,n))))+
      pileBtns(principal(()=>c.ouvrirFiche(r.id,'menu',x.d,{q,sl:s}),'Voir la recette')+lien(()=>c.choisir(x.d,s,q),'Changer ce repas')+lien(retour,'Retour')))
  }

  // La paire choisie reste identifiable si un deuxième téléphone modifie un menu.
  const signature=p=>[p.a.d,p.a.r.id,p.b.d,p.b.r.id].join('|');
  function duoAction(p,page,opts={}){
    aller(page,{cle:signature(p),premier:p.a.d,...opts})
  }
  function enCours(){
    const a=base.pour(v.premier),p=a&&signature(a)===v.cle?a:base.paire();
    return p&&signature(p)===v.cle?p:null
  }
  function duo(){
    const p=base.paire();if(!p)return semaine(true);
    const {a,b}=p,j=nomJour(a.d),k=nomJour(b.d);
    const carte=(s,cl)=>bouton(()=>s.prevu?aller('plat',{d:s.d,h:null,idee:null}):duoAction(p,'base'),
      photo(s.r)+'<span>'+nomJour(s.d)+'</span>','card '+cl,'aria-label="'+E(nomJour(s.d)+', '+s.r.titre)+'"');
    const desc=a.r.id==='boulettes-dinde'&&b.r.id==='gnocchis-poulet'?'Des boulettes, puis des gnocchis.':titre(a.r)+', puis '+titre(b.r).toLowerCase()+'.';
    const verif=p.active&&a.d<=auj();
    return cadre('semaine',segments('duo')+entete((p.prevu?'':'Idée · ')+j+' et '+k.toLowerCase(),'Une sauce.\nDeux dîners.',true)+
      '<div class="duo">'+carte(a,'un')+carte(b,'deux')+'</div>'+
      pileBtns('<p>'+E(desc)+'<br>Une base de tomates et de carottes.</p>'+
        principal(()=>duoAction(p,verif?'confirmer':'base'),verif?'Vérifier la sauce':p.active?'Voir la base commune':'Préparer les deux soirs')+
        lien(allerA('semaine'),'Voir la semaine')+(verif?lien(()=>duoAction(p,'base'),'Voir les quantités'):'')))
  }
  function commun(p){
    const {a,b,lignes,active,prevu}=p;
    const date=nomJour(a.d)+' et '+nomJour(b.d).toLowerCase();
    const duo='<div class="couple">'+photo(a.r)+photo(b.r)+'</div>';
    const quantites=liste(lignes.map(l=>ligne(p.egales?'×2':'＋',l.nom,p.egales?fmt(l.i,l.a)+' par dîner':
      fmt(l.i,l.a)+' puis '+fmt(l.i,l.b),null,fmt(l.i,l.total))));
    const prochain=()=>{if(base.planifier(p)){const q=base.pour(a.d);if(q&&signature(q)===v.cle)toast('Les deux dîners sont au menu.');afficher()}};
    const groupe=()=>{if(base.activer(p)){toast('Les recettes tiennent compte de la sauce commune.');afficher()}};
    const separe=()=>{if(base.desactiver(p)){toast('Les deux dîners restent au menu.');racine('duo')}};
    const action=!prevu?principal(prochain,'Inscrire les deux dîners'):!active?principal(groupe,'Préparer la sauce en une fois'):
      a.d<=auj()?principal(allerA('confirmer'),'Confirmer la sauce restante'):principal(voir(a.r,a.d),'Voir la recette adaptée');
    const texte=p.taux==null?'Préparer la sauce '+nomJour(a.d).toLowerCase()+'. Réserver '+(p.egales?'la moitié':'environ '+p.part+' %')+' avant d’assaisonner.':
      p.taux+' % de la part de '+nomJour(b.d).toLowerCase()+' disponible.';
    return interieur('Semaine','twin',date+' · '+(a.conv.length+b.conv.length)+' assiettes','Une seule préparation.',
      duo+quantites+pileBtns(ss(texte)+action+lien(allerA('stock'),'Vérifier mes réserves')+
      (!prevu?ss(nomJour(a.d)+' • '+a.r.titre+' — '+nomJour(b.d)+' • '+b.r.titre):'')+
      (active&&a.d===auj()?lien(voir(a.r,a.d),'Voir la recette adaptée'):'')+
      (active&&!p.taux?lien(separe,'Séparer les préparations'):'')+lien(allerA('semaine'),'Voir la semaine')))
  }
  function stocks(p){
    const manque=p.lignes.filter(l=>l.manque>0);
    const limites=l=>l.besoin?Math.min(100,l.dispo/l.besoin*100):100;
    const ligne=l=>'<div class="quantite"><b>'+E(l.nom)+'</b><span>'+E(fmt(l.i,l.dispo))+' sur '+E(fmt(l.i,l.besoin))+'</span></div>'+
      '<div class="progress"><span style="width:'+limites(l)+'%"></span></div>';
    return interieur('Base commune','stock','Pour la sauce des deux soirs','Que manque-t-il ?',
      '<div class="stockblock">'+p.lignes.map(ligne).join('')+'</div>'+
      pileBtns(ss(manque.length?'À compléter pour la sauce':'Dans vos réserves')+'<h2>'+(manque.length?manque.map(l=>E(fmt(l.i,l.manque)+' de '+l.nom.toLowerCase())).join('<br>et '):'Tout est prévu.')+'</h2>'+
      (p.prevu?principal(()=>{const o=base.courses(p);if(o&&!o.erreur)show('courses');else if(o?.erreur)toast(o.erreur)},'Calculer les courses du menu'):principal(retour,'Retour aux deux dîners'))+
      lien(allerA('ajouter'),'Corriger mes réserves')+lien(retour,'Revoir les quantités')))
  }
  function ajouter(p){
    const articles=p.lignes.map(l=>'<label class="saisieHeure">'+E(l.nom)+'<input type="text" inputmode="decimal" id="rp-'+l.i+'" placeholder="+ g"></label>').join('');
    return interieur('Réserves','timeForm','Quantités trouvées','Ajouter aux réserves.',articles+
      pileBtns(ss('Saisissez uniquement les grammes à ajouter au stock existant.')+
        principal(()=>{
          const values=p.lignes.map(l=>[l.i,$('rp-'+l.i).value.trim()]).filter(([,n])=>n);
          if(!values.length||values.some(([,n])=>!/^\d{1,5}([.,]\d{1,2})?$/.test(n)||!(parseFloat(n.replace(',','.'))>0)))return toast('Indiquez un poids positif en grammes.');
          if(base.ajouterLots(p,values))retour()
        },'Ajouter au stock')+lien(()=>show('stock'),'Modifier les lots existants')+lien(retour,'Annuler')))
  }
  function confirmer(p){
    const {a,b}=p;
    if(!p.active||a.d>auj())return commun(p);
    const valider=taux=>{if(base.confirmer(p,taux))aller('reste',{},true)};
    const action=!v.moins?principal(()=>valider(100),p.egales?'J’ai réservé la moitié':'Toute la part est prête')+
      lien(allerA('confirmer',{moins:true}),'Il en reste moins que prévu'):
      '<label class="saisieHeure">Part disponible en %<input type="number" step="1" min="0" max="100" inputmode="numeric" id="rp-part" value="50"></label>'+
      principal(()=>{const n=$('rp-part').value;if(/^\d{1,3}$/.test(n)&&+n<=100)valider(+n);else toast('Indiquez un nombre de 0 à 100.')},'Confirmer la quantité')+
      lien(()=>valider(0),'Il ne reste rien');
    return interieur('Base commune','check',nomJour(a.d)+' soir','La sauce est prête ?',
      photo(a.r,'strip')+pileBtns('<h2>'+(v.moins?'Quelle part reste-t-il ?':'Combien en reste-t-il ?')+'</h2>'+
      ss((v.moins?'100 % correspond à la part prévue pour ':p.egales?'La moitié de la sauce est prévue pour ':'Environ '+p.part+' % de la sauce sont prévus pour ')+nomJour(b.d).toLowerCase()+'.')+
      (p.taux!=null?ss('Déjà indiqué pour ce dîner • '+p.taux+' %'):'')+action+
      (p.taux!=null?lien(allerA('reste'),'Voir le résultat'):'')+lien(allerA('base'),'Quantités et réserves')))
  }
  function reste(p){
    if(p.taux===null)return confirmer(p);
    const plein=p.taux===100;
    return interieur('Base commune','check',nomJour(p.b.d),plein?'Une étape de moins.':'On fait le point.',
      photo(p.b.r,'strip')+pileBtns('<h2>'+E(titre(p.b.r))+'</h2>'+
        ss(plein?'La sauce est déjà prête. Les ingrédients réservés sont déduits des besoins.':
          'Pour compléter la sauce, prévoir '+p.lignes.map(l=>fmt(l.i,l.reste)+' de '+l.nom.toLowerCase()).join(' et ')+'.')+
        principal(voir(p.b.r,p.b.d),'Voir la recette adaptée')+lien(allerA('confirmer',{moins:false}),'Corriger ma réponse')+lien(allerA('stock'),'Vérifier les réserves')))
  }
  function vue(){
    actions=[];swipe=null;
    if(v.jour!==auj()||v.qui!==lect())reset();
    if(!c.CAT.length)return cadre('without',segments('soir')+entete('Repas','Votre menu.')+pileBtns(ss('Chargement des recettes…')+btnPlanning()));
    const pages={base:commun,confirmer,reste,stock:stocks,ajouter};
    if(pages[v.vue]){
      const p=enCours();
      return p?pages[v.vue](p):interieur('Semaine','check','Changement de menu','Vérifions la semaine.',pileBtns(
        ss('Les dîners ont changé. Les quantités précédentes ne sont plus utilisées.')+principal(rac('duo'),'Revoir la semaine')))
    }
    if(v.vue==='semaine')return semaine();
    if(v.vue==='duo')return duo();
    const x=diner(v.d);
    if(v.vue==='jour')return journeeRepas(x);
    if(v.vue==='individuel')return individuel(x);
    if(v.vue==='detailPart')return detailPart(x);
    if(v.vue==='proposition'||v.vue==='comparer'){
      if(x.ver!==v.ver||!compatible(c.byId[v.autre],x.L)||x.fait)return interieur('Repas','check','Menu modifié','Le dîner a changé.',pileBtns(principal(rac('soir',x.d),'Revoir le dîner')));
      return v.vue==='proposition'||!x.autorise?plat(x,true):comparer(x)
    }
    if(!x.autorise)return sansPlat(x,v.vue==='heure'?'heure':'soir');
    const page={soir:ceSoir,assiettes,part,convives,heure:horaires,regler,deroule:x=>horaires(x,true),retard,reponse,choix,choisi,plat}[v.vue];
    return (page||ceSoir)(x)
  }
  const body=$('body');
  function affiche(html){
    last=html;
    const sombre=!!body.querySelector('.rp.dark');
    document.body.classList.toggle('repasNuit',sombre);
    const teinte=document.querySelector('meta[name="theme-color"]');
    if(teinte)teinte.content=sombre?'#050506':'#ffffff';
    const zone=body.querySelector('.ring');
    if(!zone||!swipe)return;
    let touch;
    zone.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?ev.touches[0]:null},{passive:true});
    zone.addEventListener('touchend',ev=>{
      if(!touch)return;
      const dx=ev.changedTouches[0].clientX-touch.clientX,dy=ev.changedTouches[0].clientY-touch.clientY;
      touch=null;
      if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)swipe?.(dx>0?1:-1)
    },{passive:true});
  }
  function voix(t){
    if(!actif()||/\bsans\b|(?:déjà|deja) mangé|ne dîne pas/i.test(t))return false;
    const demande=horloge.demande(t);
    if(!demande)return false;
    if(c.panel!=='menu')show('menu');
    racine('reponse',auj(),{h:demande.diner,retour:demande.retour});
    return true
  }
  window.addEventListener('alfred-prepare',e=>{
    if(!actif())return;
    const repas=e.detail?.repas?.find(m=>m.date===auj()&&m.moment==='soir');
    if(!repas)return;
    const p=base.pour(repas.date);
    if(p?.active&&p.a.d===repas.date&&p.taux==null){
      setTimeout(()=>{
        if(!actif()||!['menu','fiche'].includes(c.panel)||!reserves.prepare(repas.date,'soir'))return;
        if(c.panel!=='menu')show('menu');
        racine('confirmer',auj(),{cle:signature(p),premier:p.a.d})
      },100)
    }
  });
  return {reset,vue,affiche,voix,proposition,identique:html=>html===last&&!!body.querySelector('.rp'),
    clic:b=>{if(c.panel==='menu'&&actif()&&b.isConnected)actions[+b.dataset.rp]?.()}}
};
