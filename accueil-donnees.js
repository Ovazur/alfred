/* Quatre vues du même jour. Les aperçus ne modifient ni l'agenda, ni le menu,
   ni l'état des demandes. Seul un geste explicite déclenche leur action. */
window.momentsAccueil=function(c,a,rel,normal,discret,m){
  'use strict';
  const {okH,journee,lect,plus,iso}=c;
  const fil=()=>journee.fil(false);
  if(discret||!a||c.estEnf()){
    const repos={kicker:'À votre rythme',titre:'Ma journée',texte:'Les suggestions sont en pause.',
      bouton:'Voir ma journée',action:fil};
    return {courant:repos,matin:repos,apres:repos,soir:repos};
  }
  const q=lect(),d=iso(plus(0)),horaires=c.hor(q);
  const minutes=h=>+h.slice(0,2)*60 + +h.slice(3);
  const heure=n=>Math.floor(n/60)+' h'+(n%60?' '+String(n%60).padStart(2,'0'):'');
  const hhmm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const hh=h=>okH(h)?heure(minutes(h)):'';
  const tranche=n=>n<720?'matin':n<1080?'apres':'soir';
  const photo=r=>/^[\w-]+\.webp$/.test(r?.ph)?'photos/'+r.ph:'';
  function enrichir(x){
    const carte={...x};
    if(okH(x.horaire))carte.heure=hh(x.horaire);
    if(x.rid)carte.photo=photo(c.plats[x.rid]);
    if(x.etat==='conflit'&&x.libelles?.length===2)carte.conflit=x.libelles;
    return carte;
  }

  // Un rendez-vous sans heure de fin ne suffit pas à prouver un chevauchement.
  const diner=minutes(a.h),debut=diner-a.t,present=a.conv.includes(q);
  const rdv=a.choc,depart=okH(rdv?.heure)?minutes(rdv.heure):null;
  const fin=okH(rdv?.fin)&&rdv.fin>rdv.heure?minutes(rdv.fin):null;
  const chevauche=depart!=null&&depart<diner&&m<diner&&
    (fin!=null?fin>Math.max(debut,m):depart>=Math.max(debut,m));
  function ajuster(){
    const carte={kicker:'Dîner à '+hh(a.h),titre:'On ajuste le dîner ?',
      texte:a.tard?'Le créneau prévu est passé. On peut décaler le dîner ou changer le plat.':
        'Vérifiez votre disponibilité pour préparer le dîner.',
      horaire:a.h,heure:hh(a.h),bouton:'Ajuster le dîner',action:journee.imprevu};
    if(chevauche)Object.assign(carte,{
      etat:'preparation',horaire:hhmm(Math.max(debut,depart)),heure:heure(Math.max(debut,depart)),conflit:[rdv.titre,'Préparation'],
      texte:'Un rendez-vous tombe pendant la préparation du dîner.'
    });
    return carte;
  }
  function repas(slot,menu,h){
    const duSoir=slot==='soir',r=duSoir?a.r:c.plats[menu.rid],duree=r?c.tempsTotal(r):0;
    const nom=({matin:'Petit-déjeuner',midi:'Déjeuner',gouter:h<'12:00'?'Pause du matin':'Goûter',soir:'Dîner'})[slot];
    const faits=[];
    if(duSoir&&a.fait)faits.push('Déjà préparé');
    else if(duree){
      faits.push(duree+' min');
      if(duSoir&&debut>=m)faits.push('Commencer à '+heure(debut));
    }
    if(duSoir&&a.manque)faits.push(a.manque+' ingrédient'+(a.manque>1?'s':'')+' à vérifier');
    return {kicker:nom+' à '+hh(h),horaire:h,heure:hh(h),titre:menu.plat||r?.titre||nom,
      texte:faits.join(' · ')||'Retrouvez ce repas dans le menu du jour.',
      photo:photo(r),bouton:r?'Voir la recette':'Voir le menu',
      action:r?()=>c.ouvrirFiche(r.id,duSoir?'bilan':'menu',duSoir?d:null):c.voirMenu};
  }

  // Afficher le prochain engagement du créneau. Si tout est passé, laisser
  // consulter le dernier horaire prévu sans le présenter comme accompli.
  const planning=[];
  function noter(h,carte,fin){
    if(okH(h))planning.push({n:minutes(h),jusque:okH(fin)&&fin>h?minutes(fin):minutes(h),carte});
  }
  for(const e of c.jour(d).filter(c.pourMoi)){
    if(!okH(e.heure))continue;
    const periode=okH(e.fin)&&e.fin>e.heure?'De '+hh(e.heure)+' à '+hh(e.fin):'À '+hh(e.heure);
    noter(e.heure,{kicker:'Agenda',titre:e.titre,horaire:e.heure,heure:hh(e.heure),
      texte:[periode,e.lieu].filter(Boolean).join(' · '),bouton:'Voir mon agenda',action:()=>c.show('agenda')},e.fin);
  }
  for(const t of a.todo){
    if(t.date===d&&okH(t.heure))noter(t.heure,{kicker:'À faire',titre:t.texte,horaire:t.heure,heure:hh(t.heure),
      texte:'Prévu à '+hh(t.heure)+'.',bouton:'Voir mes tâches',action:()=>c.show('taches')});
  }
  for(const slot of ['matin','midi','gouter']){
    const menu=c.meal(d,slot,q);
    if(!menu?.plat||menu.plat==='Rien de prévu')continue;
    const h=okH(menu.heure)?menu.heure:horaires[slot];
    if(okH(h))noter(h,repas(slot,menu,h));
  }
  planning.sort((x,y)=>x.n-y.n);
  function apercu(cle){
    const liste=planning.filter(x=>tranche(x.n)===cle);
    return (liste.find(x=>x.jusque>=m)||liste.at(-1))?.carte;
  }
  const vide=titre=>({kicker:'Aujourd’hui',titre,texte:'Aucun horaire renseigné pour ce moment.',
    bouton:'Voir ma journée',action:fil});
  let soir=apercu('soir');
  if(present){
    if(!a.fait&&a.r&&m<diner+30&&(a.choc||a.tard))soir=ajuster();
    else if(a.m)soir=repas('soir',a.m,a.h);
    else if(!soir&&!a.fait&&m<diner)soir={kicker:'Ce soir',titre:'Un dîner à choisir',
      texte:'Je peux proposer une idée selon vos réserves.',bouton:'Voir une idée',action:journee.idee};
  }
  const vues={
    courant:normal.action===journee.imprevu?ajuster():enrichir(normal),
    matin:apercu('matin')||vide('Ce matin'),
    apres:apercu('apres')||vide('Cet après-midi'),
    soir:soir||vide('Ce soir')
  };
  // Un relais d'un autre jour garde son libellé complet dans la priorité,
  // sans se glisser dans un créneau d'aujourd'hui.
  if(rel?.date===d&&okH(rel.horaire)){
    const creneau=tranche(minutes(rel.horaire));
    if(creneau!=='soir'||rel.etat!=='accepte'||!soir?.photo)vues[creneau]=enrichir(rel);
  }
  return vues;
};
