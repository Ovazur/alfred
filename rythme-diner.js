/* Deux variantes de la même liste de courses. Leur identifiant est neutre et
   chaque appareil peut les ouvrir depuis le menu, même sans journal privé. */
window.ajouterDinersAlfred = function(byId,ing){
  if(!ing?.gno || !ing?.moz || !ing?.tom) return;
  ing.coulis={...ing.tom,nom:'Coulis de tomate',sz:400,l:'400 g',px:ing.tom.px*400/ing.tom.sz};
  const commun={
    k:'plat',cu:'italienne',it:{
      gno:{me:250,partner:225,child:125},
      coulis:{me:150,partner:150,child:100},
      moz:{me:50,partner:50,child:25}
    },
    no:['Choisissez des gnocchis frais adaptés à la cuisson à la poêle. Vérifiez la composition et suivez le temps indiqué sur le paquet.'],
    pl:'gnocchis de pommes de terre, blé, lait, lactose, gluten, présence possible d’œuf'
  };
  byId['gnocchis-tomate']={...commun,id:'gnocchis-tomate',titre:'Gnocchis à la tomate',min:4,tot:10,ph:'d-gnocchis-poulet.webp',
    et:['Égoutte la mozzarella et coupe-la en petits dés.',
      'Fais chauffer le coulis à feu moyen dans une grande poêle. Ajoute les gnocchis et un filet d’eau.',
      'Couvre et laisse cuire environ 6 min à feu doux en remuant de temps en temps. Vérifie la cuisson indiquée sur le paquet.',
      'Quand les gnocchis sont tendres, ajoute la mozzarella et laisse fondre 2 min à couvert.']};
  byId['gnocchis-gratines']={...commun,id:'gnocchis-gratines',titre:'Gnocchis gratinés',min:8,tot:25,ph:'d-gnocchis-four.webp',
    et:['Préchauffe le four à 200 °C. Égoutte la mozzarella et coupe-la en petits dés.',
      'Fais chauffer le coulis à la poêle avec un filet d’eau, ajoute les gnocchis et laisse cuire 6 min à couvert selon les indications du paquet.',
      'Verse dans un plat à gratin et répartis la mozzarella sur le dessus.',
      'Fais gratiner 15 min à 200 °C. Sers quand le fromage est doré et les gnocchis bien chauds.']};
  // Les plats du catalogue familial incluent souvent un dessert lacté.
  // Ces deux recettes sont indépendantes, sans retrait implicite d’ingrédient.
  if(ing.hb&&ing.oi)byId['veloute-haricots-tomate']={
    id:'veloute-haricots-tomate',titre:'Velouté de tomate aux haricots blancs',k:'plat',cu:'française',soupe:true,
    min:4,tot:10,ph:'d-soupe-corail.webp',no:['Prévoir des haricots blancs déjà cuits et un mixeur plongeant.'],
    it:{hb:{me:205,partner:195,child:100},coulis:{me:170,partner:150,child:80},oi:{me:10,partner:10,child:5}},
    et:['Égoutte et rince les haricots blancs cuits.',
      'Verse-les dans une casserole avec le coulis et un petit verre d’eau. Laisse frémir environ 6 min en remuant.',
      'Hors du feu, ajoute l’huile et mixe dans la casserole. Détends avec un peu d’eau si besoin.']};
  if(ing.lc&&ing.ca&&ing.oi)byId['veloute-carotte-corail']={
    id:'veloute-carotte-corail',titre:'Velouté de carottes et lentilles corail',k:'plat',cu:'française',soupe:true,
    min:7,tot:25,ph:'d-soupe-corail.webp',no:['Prévoir un mixeur plongeant.'],
    it:{lc:{me:75,partner:65,child:35},ca:{me:180,partner:140,child:80},oi:{me:10,partner:10,child:5}},
    et:['Épluche et râpe les carottes. Rince les lentilles corail.',
      'Réunis-les dans une casserole avec quatre volumes d’eau pour un volume de lentilles.',
      'Porte à ébullition, couvre et laisse mijoter environ 18 min, jusqu’à ce que les lentilles et les carottes soient tendres.',
      'Hors du feu, ajoute l’huile et mixe. Ajuste la texture avec un peu d’eau.']};
};

window.installerRythmeDiner = function(r){
  'use strict';
  const {c,esc,icon,btn,link}=r;
  const {QUI,ADU,lect,org,reserves,meal,portionsPour,fmt,tempsTotal,S,ensemble,write}=c;
  const famille=Object.keys(QUI),autre=()=>ADU.find(q=>q!==lect());
  const rapide='gnocchis-tomate',four='gnocchis-gratines';
  const duo=id=>id===rapide||id===four;
  const jour=()=>r.date||r.today();
  const dateCourte=d=>new Date(d+'T12:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
  const titreDate=d=>d===r.today()?'Ce soir':dateCourte(d).replace(/^./,x=>x.toUpperCase());
  const personnes=d=>{
    const conv=meal(d,'soir')?.convives;
    return Array.isArray(conv)?famille.filter(q=>conv.includes(q)):famille;
  };
  const nb=d=>['Aucun convive','Pour une personne','Pour deux','Pour trois'][personnes(d).length];
  function recette(id){
    if(typeof id!=='string'||!Object.hasOwn(c.byId,id))return null;
    const plat=c.byId[id];
    return plat?.k==='plat'?plat:null;
  }
  const accord=(plat,d)=>{
    const conv=personnes(d);
    return plat?.k==='plat'&&conv.length>0&&conv.every(q=>!plat.sans?.includes(q)&&!c.interdit(plat,q)&&!c.deplait(plat,q));
  };
  const variantes=(p,d)=>duo(p.id)&&accord(recette(rapide),d)&&accord(recette(four),d);
  const catalogue=()=>Object.values(c.byId).filter(p=>p.k==='plat');
  const photo=(plat,cl='dish')=>/^[a-zA-Z0-9_-]+\.webp$/.test(plat?.ph)
    ?'<div class="'+cl+'"><img src="photos/'+esc(plat.ph)+'" alt=""></div>':'';
  const statut=(t)=>'<p class="note">'+esc(t)+'</p>';
  const titre=(k,h,b)=>'<div class="body rd"><div class="eyebrow">'+esc(k)+'</div><h1>'+h+'</h1>'+b+'</div>';
  const actions=(...a)=>'<div class="stack rd-actions">'+a.join('')+'</div>';
  const aux=(a,t)=>btn(a,esc(t)+icon('go',14),'aux');
  const ligne=(lib,v)=>'<div class="item"><div>'+esc(lib)+'</div><span>'+esc(v)+'</span></div>';
  const carte=(a,t,v='',attr='',on=false)=>btn(a,'<div><b>'+esc(t)+'</b>'+(v?'<span>'+esc(v)+'</span>':'')+'</div>'+icon(on?'yes':'go',17),'rowbtn'+(on?' lit':''),attr);
  const recAttr=p=>'data-rec="'+esc(p.id)+'"';
  const duree=p=>tempsTotal(p)+' min';
  const preparations=d=>reserves.prepare(d,'soir')||S.preparations.has(d+'_soir_famille');
  const actif=()=>r.active()&&ADU.includes(lect())&&c.profilId(c.cfg.nom)===lect();
  const lie=()=>c.LI()?.lie()&&c.LI()?.etat!=='refuse';
  const etat=d=>JSON.stringify([lect(),d,r.today(),...['profils','stock','courses','menu','preparations'].map(k=>[...S[k]])]);
  let choix='',dateChoix='',brouillon;
  function reset(){choix='';dateChoix='';brouillon=null}
  function changer(id,d){choix=id;dateChoix=d}
  const diners=()=>Object.entries(r.data.days).filter(([d,j])=>j.dinner?.eaten&&d<=r.today()).sort(([a],[b])=>b.localeCompare(a));
  function favoris(){
    const liste=new Map();
    for(const [d,j] of diners()){
      const m=j.dinner;
      if(m.rid&&m.tolerance&&!liste.has(m.rid))liste.set(m.rid,{date:d,note:m.tolerance});
    }
    return liste;
  }
  function options(d){
    const prefs=favoris(),conv=personnes(d);
    const liste=catalogue().filter(p=>accord(p,d));
    const note=p=>{
      const avis=prefs.get(p.id)?.note;
      const manque=reserves.manquants(portionsPour(p,conv),d);
      return (avis==='bien'?50:avis==='difficile'?-80:0)+(c.memoire.convient(p)?14:0)+
        c.memoire.score(p,conv)+Math.min(3,c.plait(p,''))+Number(c.saison(p,d))*3-tempsTotal(p)-manque*2;
    };
    return liste.map(p=>[p,note(p)]).sort((a,b)=>b[1]-a[1]).map(([p])=>p);
  }
  function selection(d){
    if(dateChoix===d&&accord(recette(choix),d))return recette(choix);
    const p=recette(rapide),choisi=recette(meal(d,'soir')?.rid);
    if(accord(choisi,d))return choisi;
    if(accord(p,d)&&favoris().get(rapide)?.note!=='difficile')return p;
    return options(d)[0];
  }
  function quick(d=r.today()){
    const prefs=favoris(),p=recette(rapide);
    if(accord(p,d)&&tempsTotal(p)<=10&&prefs.get(rapide)?.note!=='difficile')return changer(rapide,d);
    const liste=options(d).filter(p=>prefs.get(p.id)?.note!=='difficile');
    const plat=liste.find(p=>tempsTotal(p)<=10)||liste.sort((a,b)=>tempsTotal(a)-tempsTotal(b))[0];
    if(plat)changer(plat.id,d);
  }
  function vide(d){
    const msg=!c.CAT.length?'Le catalogue ne s’est pas chargé. Réessayez dans un instant.':
      !personnes(d).length?'Aucun convive n’est prévu pour ce dîner.':'Aucune idée disponible avec les exclusions actuelles du foyer.';
    return titre(titreDate(d),'Pas de suggestion.', '<p>'+esc(msg)+'</p>')+actions(btn('reessayer','Réessayer'),link('semaine','Voir ma semaine'));
  }
  function diner(p,d){
    const paire=variantes(p,d),gratin=paire&&p.id===four;
    const bascule=(id,l)=>btn('choix',l,'rd-option','data-rec="'+id+'" aria-pressed="'+(p.id===id)+'"');
    const met=paire?'Un panier.<br><span>Deux options.</span>':'Un dîner,<br><span>à ma façon.</span>';
    const msg=paire?(gratin?'Même panier. La mozzarella gratine au four.':'Gnocchis frais, sauce tomate et mozzarella.'):duree(p)+' en tout · '+p.min+' min de préparation';
    const infos=paire?'<div class="toggle rd-toggle'+(gratin?' rd-four':'')+'">'+bascule(rapide,'Poêle · '+duree(recette(rapide)))+bascule(four,'Four · '+duree(recette(four)))+'</div>':'';
    const lien=paire?'Voir le panier commun':'Voir le panier';
    return '<div class="rd-cover"><div class="eyebrow">'+esc(titreDate(d))+' &nbsp;·&nbsp; '+nb(d)+'</div><h1>'+met+'</h1>'+
      photo(p)+'<h2>'+esc(p.titre)+'</h2>'+infos+'<p class="small">'+esc(msg)+'</p>'+
      actions(gratin?btn('panier',lien):btn('relais','Passer le relais'),gratin?aux('express','Revenir à la version rapide'):aux('panier',lien))+
      '<div class="body rd rd-menu">'+carte('fiche','La recette pas à pas',duree(p)+' · Ingrédients et préparation')+
      carte('alternatives','Une autre idée','Selon vos goûts et les réserves')+
      (gratin?carte('relais','Passer le relais','Voir la demande avant envoi'):'')+
      (d===r.today()?carte('souvenir','Mon dîner réel','Noter ce que j’ai mangé en privé'):'')+
      '<div class="note">Photo indicative · <a href="credits-photos.html#'+esc(p.ph)+'" target="_blank" rel="noopener noreferrer">Crédits photo</a></div></div></div>';
  }
  function alternatives(d){
    const prefs=favoris(),conv=personnes(d);
    const liste=options(d).slice(0,12).map(p=>{
      const note=prefs.get(p.id)?.note;
      const n=reserves.manquants(portionsPour(p,conv),d);
      return carte('choix',p.titre,[duree(p),!n?'En réserve':n+' à vérifier',note==='bien'?'Rien d’inhabituel noté':note==='difficile'?'Digestion difficile notée':''].filter(Boolean).join(' · '),recAttr(p));
    });
    return titre(titreDate(d),'Une autre idée.',
      '<p>Les plats déjà bien tolérés, rapides et disponibles passent en premier.</p>'+statut('Vérifiez les ingrédients et les étiquettes. Vos observations ne garantissent pas la même tolérance aujourd’hui.')+
      liste.join(''))+actions(aux('diner','Revoir mon choix'));
  }
  function quantites(p,d,stock){
    return '<div class="rule rd-liste">'+Object.entries(portionsPour(p,personnes(d))).map(([i,v])=>{
      const q=stock?reserves.dispo(i,d):0;
      const info=!stock?'':q>=v?' · En réserve':q?' · Il manque '+fmt(i,v-q):' · À vérifier';
      return ligne(c.ING[i].nom,fmt(i,v)+info);
    }).join('')+'</div>';
  }
  const memeTable=(p,d)=>personnes(d).length===famille.length||meal(d,'soir')?.rid===p.id;
  function fiche(p,d){
    const etapes=p.et.filter(t=>personnes(d).some(q=>!ADU.includes(q))||!/^Pour .+?\s*:/.test(t));
    return titre(nb(d)+' · '+duree(p),esc(p.titre),photo(p,'rd-photo')+quantites(p,d,false)+
      '<ol class="rd-etapes">'+etapes.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ol>'+
      (p.no||[]).filter(t=>!/^Dessert/.test(t)).map(statut).join('')+
      statut(memeTable(p,d)?'Le mode cuisine d’Alfred ferme le journal. Seule la recette sera ouverte.':
        'Pour retrouver les quantités de ces convives dans le mode cuisine, validez d’abord ce dîner au menu.'))+
      actions(memeTable(p,d)?btn('cuisiner','Ouvrir dans Alfred'):'',aux('panier','Vérifier le panier'),aux('diner','Retour au dîner'));
  }
  function panier(p,d){
    const paire=variantes(p,d),prevu=meal(d,'soir'),fait=preparations(d);
    const lignePlat=id=>{
      const plat=recette(id);
      return carte('variante',(id===rapide?'À la poêle':'Au four')+' · '+duree(plat),plat.titre,recAttr(plat),p.id===id);
    };
    const plan=fait?'<p>Ce dîner a déjà été préparé.</p>':
      (prevu?.plat?'<p><b>Au menu</b> · '+esc(prevu.plat)+'</p>':'')+
      statut('Vous pourrez vérifier le menu et la liste de courses avant de les partager avec le foyer.');
    return titre(titreDate(d)+' · '+nb(d),paire?'On décidera<br>le jour même.':'Pour ce dîner.',
      (paire?'<p>Un panier pour les deux versions. Rien à préparer la veille.</p>':'<p>'+esc(p.titre)+'</p>')+
      quantites(p,d,true)+'<h3 class="rd-titre">'+esc(titreDate(d))+'</h3>'+
      (paire?lignePlat(rapide)+lignePlat(four):carte('fiche',p.titre,duree(p)))+plan)+
      actions(!fait?btn('projet','Vérifier avant de planifier'):'',aux('diner','Voir le choix du soir'),link('semaine','Changer de jour'));
  }
  // Réutiliser le calcul des courses avec un repas virtuel. Aucun appel à
  // write() ni modification des collections du foyer pendant l’aperçu.
  function apercuCourses(p,d){
    const changements=[],convives=personnes(d);
    const cible=(date,moment)=>date===d&&moment==='soir';
    const simulation=window.installerReserves(Object.assign(Object.create(c),{
      ensemble:f=>f(),
      meal:(date,moment,q)=>cible(date,moment)?{rid:p.id,convives}:meal(date,moment,q),
      portionsRepas:(plat,date,moment,q)=>cible(date,moment)?c.portion(p,q):c.portionsRepas(plat,date,moment,q),
      write:(_,k,v)=>{
        const ancien=S.courses.get(k);
        changements.push(ligne(v?.nom||ancien?.nom,v?(ancien?'Modifier · ':'Ajouter · ')+v.achat:'Retirer'));
      }
    }));
    simulation.calcCourses(7);
    if(!changements.length)return statut('Les courses des sept prochains jours restent inchangées.');
    return '<details class="rd-details"><summary>Voir les changements ('+changements.length+')</summary>'+
      '<div class="rd-liste">'+changements.join('')+'</div></details>';
  }
  function projet(p,d){
    const m=meal(d,'soir'),conv=personnes(d);
    const change=m?.rid!==p.id;
    const texte=change?(m?'Remplacera « '+esc(m.plat)+' ».':'Sera ajouté au menu du foyer.'):'Déjà au menu du foyer.';
    const encore=d<=r.shift(r.today(),6)&&d>=r.today();
    const dansSept=encore?'<label class="rd-check"><input type="checkbox" id="rd-courses" '+(!change?'checked':'')+'><span>Recalculer les courses des sept prochains jours. Les ajouts manuels restent sur la liste.</span></label>'+apercuCourses(p,d):
      statut('Les courses se calculent sur sept jours. Cette date est en dehors de la période.');
    brouillon={snapshot:etat(d),d,rid:p.id};
    return titre('Avant de partager','Le menu<br>du foyer.',
      '<h2 class="rd-titre">'+esc(p.titre)+'</h2><p>'+esc(titreDate(d))+' · '+esc(conv.map(q=>QUI[q]).join(', '))+'</p>'+
      '<p>'+texte+'</p>'+quantites(p,d,false)+dansSept+
      statut('Le menu et les courses sont visibles dans le foyer. Aucun élément du journal ne sera transmis. Vérifiez les ingrédients et allergènes avant de confirmer.'))+
      actions(btn('valider','Confirmer pour le foyer'),aux('panier','Annuler'));
  }
  function valider(p,d){
    if(brouillon?.snapshot!==etat(d)||brouillon.d!==d||brouillon.rid!==p.id||d<r.today()||preparations(d)||!accord(p,d)){
      r.go('panier',d);return r.toast('Le planning ou les réserves ont changé. Vérifiez votre panier.');
    }
    const achats=r.$('#rd-courses')?.checked&&d<=r.shift(r.today(),6),m=meal(d,'soir');
    const convives=personnes(d),change=m?.rid!==p.id;
    if(!change&&!achats)return r.toast('Ce plat est déjà prévu. Cochez les courses pour les recalculer.');
    const menu={date:d,moment:'soir',plat:p.titre,rid:p.id,convives,...(c.okH(m?.heure)?{heure:m.heure}:{})};
    brouillon=null;
    ensemble(()=>{
      if(change)write('menu',d+'_soir',menu);
      if(achats)reserves.calcCourses(7);
    });
    r.go('diner',d);
    r.toast(achats?'Menu et courses mis à jour.':'Menu mis à jour. Liste de courses inchangée.');
  }
  // La tâche consentie ne contient que le texte affiché et les champs usuels
  // du relais. Aucune note, aucune source de suggestion ni heure de secours.
  const envoi=(p,d)=>'Tu peux t’occuper du dîner '+(d===r.today()?'ce soir':'du '+dateCourte(d))+' ? '+p.titre+' · '+duree(p)+' · '+nb(d);
  function demande(d){
    const l=r.day(d).relay;
    if(!l)return null;
    const t=S.taches.get(l.id);
    return t&&!t.fait&&t.date===d&&t.relais?.de===lect()&&t.relais?.token===l.token?t:null;
  }
  function status(d){
    if(!r.active())return '';
    const e=demande(d)?.relais?.etat;
    if(e==='accepte')return 'Relais accepté';
    if(e==='refuse')return 'Relais refusé · Voir le plan B';
    if(e==='attente')return new Date()>=new Date(d+'T'+r.day(d).relay.at)?'Sans réponse · Voir le plan B':'Relais en attente';
    return '';
  }
  function relais(p,d){
    const q=autre(),nom=QUI[q],t=demande(d),local=r.day(d).relay;
    const heure=local?.at||'18:00',fait=preparations(d),attente=t?.relais.etat==='attente';
    const averti=c.nVoeux(q).agenda!==false;
    const texte=t?.texte||envoi(p,d),sep=texte.indexOf('? ')+1;
    const detail=sep?'<h3>'+esc(texte.slice(0,sep))+'</h3> <p>'+esc(texte.slice(sep+1))+'</p>':'<h3>'+esc(texte)+'</h3>';
    brouillon={d,q,texte,id:p.id,conv:personnes(d).join('|'),profil:lect()};
    const confirmation=t?statut('Pour retirer votre demande ou suivre la réponse, ouvrez la liste « À faire » dans Alfred.'):
      !lie()?statut('Reliez les deux téléphones dans les réglages pour pouvoir proposer ce relais.'):
      fait?statut('Ce repas a déjà été préparé.'):
      '<div class="rd-indice">'+icon('lock',18)+'<div class="note">Seule cette tâche sera partagée avec le foyer, sans vos notes ni le motif. '+
        (averti?'Si les notifications sont actives, le message sera « Une demande vous attend dans À faire. »':'Les notifications d’agenda du destinataire sont désactivées.')+'</div></div>';
    const option=(!t||attente)?'<h3>Et sans réponse ?</h3>'+
      (t?'<p>À partir de '+esc(heure.replace(':',' h '))+', la solution de secours apparaît dans Mon rythme.</p>':
        '<label class="rd-horaire">Voir la solution de secours dès<input type="time" id="rd-heure" value="18:00"></label>')+
      statut('La recette express sera proposée à votre retour. Alfred ne relancera personne.'):'';
    const cb=t?btn('taches','Ouvrir « À faire »'):!lie()?btn('reglages','Ouvrir les réglages'):!fait?btn('envoyer','Proposer à '+esc(nom)):'';
    const besoin=t&&(t.relais.etat==='refuse'||attente&&new Date()>=new Date(d+'T'+heure));
    return titre(t?'Demande à '+nom:'Avant de partager',t?esc(status(d)).replace(' · Voir le plan B','')+'.':'Ce que verra<br>'+esc(nom)+'.',
      '<div class="rd-apercu"><div>'+icon('bell',18)+'<b>Alfred</b><span>'+(t?'À faire':'Aperçu')+'</span></div>'+detail+'</div>'+
      option+confirmation)+actions(besoin?btn('express','Voir la solution de secours'):'',cb,
      besoin?'':aux('express','Voir la solution de secours'),aux('diner','Retour au dîner'));
  }
  async function envoyer(p,d){
    const b=brouillon,at=r.$('#rd-heure')?.value;
    if(!c.okH(at))return r.toast('Choisissez une heure pour la solution de secours.');
    if(!b||b.profil!==lect()||b.d!==d||d<r.today()||b.q!==autre()||b.id!==p.id||b.texte!==envoi(p,d)
      ||b.conv!==personnes(d).join('|')||!lie()||!accord(p,d)||demande(d)||preparations(d)){
      r.refresh();return r.toast('Vérifiez la demande avant de la proposer.');
    }
    const doublon=c.all('taches').find(t=>t.date===d&&!t.fait&&t.relais?.de===lect()&&t.texte===b.texte);
    const id=doublon?.id||c.uid();
    const t=doublon||org.attribuer(null,{texte:b.texte,date:d,heure:'',qui:QUI[b.q],repete:'',fait:false});
    if(t.relais?.de!==lect()||t.relais.a!==b.q)return r.toast('Vérifiez le profil et les réglages du foyer.');
    brouillon=null;
    const session=r.session();
    // L’envoi et l’enregistrement local sont deux opérations distinctes.
    if(!doublon)write('taches',id,t);
    r.entry(d).relay={id,token:t.relais.token,at,rid:p.id};
    try{await r.save()}catch{
      if(r.session()===session&&r.active())r.toast('Demande inscrite dans À faire. Horaire de secours non sauvegardé.');
      return;
    }
    if(r.active()&&r.session()===session&&r.page==='relais'){
      r.refresh();
      r.toast(doublon?'La demande existe déjà.':"Demande inscrite dans À faire. L’envoi dépend de la synchronisation.");
    }
  }
  function passe(d){
    const m=meal(d,'soir');
    return personnes(d).includes(lect())&&m?.plat?m:null;
  }
  const reponses={bien:'Rien d’inhabituel',difficile:'Digestion difficile',incertain:'Difficile à dire'};
  function rappel(d){
    const m=r.day(d).dinner;
    if(!m?.eaten||d>=r.today())return '';
    const avis=m.feedback?'<div class="rule rd-avis"><div class="eyebrow">'+(m.feedbackDate===r.shift(d,1)?'Ma note du lendemain':'Mon retour')+'</div><p class="rd-citation">« '+esc(m.feedback)+' »</p></div>'+
      statut('Une observation ne garantit pas la même tolérance aujourd’hui.'):'';
    return avis+carte('avis',m.feedback?'Modifier mon retour':'Comment s’est passée la suite ?','Une note facultative et privée')+
      (!m.skipped&&!m.feedback?aux('passer','Ne pas me le demander'):'');
  }
  function souvenir(d){
    const j=r.day(d),m=j.dinner,prevu=passe(d);
    const p=m?.eaten?recette(m.rid):null;
    const suivant=r.starts().find(x=>x>d&&x<=r.shift(d,7));
    const delai=suivant?Array.from({length:7},(_,i)=>i+1).find(n=>r.shift(d,n)===suivant):0;
    const quand=titreDate(d)+(delai?' · J − '+delai:'');
    const ressenti=[j.energy?'Énergie '+['','faible','habituelle','élevée'][j.energy]:'',
      j.appetite?'Appétit '+['','réduit','habituel','élevé'][j.appetite]:''].filter(Boolean).join(' · ');
    const reprise=m?.eaten&&p&&accord(p,r.today())?btn('reprendre','Reprendre cette idée','primary',recAttr(p)):'';
    const corps= m?.eaten?
      photo(p,'rd-photo')+'<h2 class="rd-titre">'+esc(m.title)+'</h2><p>Repas confirmé'+(p?' · '+duree(p)+(p.id===rapide?' à la poêle':p.id===four?' au four':' prévues'):'')+'</p>'+
      rappel(d)+aux('changer','Corriger mon dîner'):
      '<p>'+(m?'Ce repas n’a pas été confirmé comme mangé.':prevu?'Au menu du foyer. Seule votre confirmation fera entrer ce repas dans votre historique.':'Aucun repas confirmé pour le moment.')+'</p>'+
      (prevu?carte('confirmer','J’ai mangé ce plat',prevu.plat):'')+
      carte('changer','Noter mon dîner','Choisir une recette ou écrire un autre plat');
    return titre(quand,d===r.today()?'Mon dîner.':'Ce soir-là.',(ressenti?'<p>'+esc(ressenti)+'</p>':'')+corps+
      (m?aux('oubli','Effacer cette entrée privée'):'')+
      '<div class="rule"></div>')+actions(reprise,m?.eaten?link('compare','Comparer mes cycles'):'',aux('historique','Revoir mes dîners'),aux('journal','Ma journée complète'));
  }
  function historique(){
    const liste=diners();
    return titre('Sur cet appareil','Mes dîners.',
      (liste.length?liste.map(([d,j])=>carte('jour-diner',j.dinner.title,[dateCourte(d),reponses[j.dinner.tolerance]].filter(Boolean).join(' · '),'data-date="'+esc(d)+'"')).join(''):'<p>Confirmez un dîner pour pouvoir le retrouver ici.</p>'))+
      actions(btn('hier','Noter le dîner d’hier'),aux('aujourdhui','Noter celui de ce soir'));
  }
  function formulaire(d,avis){
    const m=r.day(d).dinner||{},prevu=passe(d);
    if(avis&&(!m.eaten||d>=r.today()))return souvenir(d);
    const valeurs=Object.entries(reponses).map(([v,t])=>'<option value="'+v+'" '+(m.tolerance===v?'selected':'')+'>'+esc(t)+'</option>').join('');
    const selectionnee=m.eaten?(m.rid||''):(prevu?.rid||'');
    const plats=catalogue().sort((a,b)=>a.titre.localeCompare(b.titre,'fr'));
    const options=plats.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selectionnee?'selected':'')+'>'+esc(p.titre)+'</option>').join('');
    const texte=avis?'<p>'+esc(m.title)+'</p><label>Mon ressenti après le repas<select id="rd-ressenti"><option value="">Sans précision</option>'+valeurs+'</select></label>'+
      '<label>Ma note personnelle<textarea id="rd-note" maxlength="500" rows="4" placeholder="Ce qui m’a convenu…" autocomplete="off" spellcheck="false">'+esc(m.note||'')+'</textarea></label>':
      '<p>Seul le plat effectivement mangé sera enregistré. Le menu du foyer ne change pas.</p><label>Recette du catalogue<select id="rd-rid"><option value="">Autre plat</option>'+options+'</select></label>'+
      '<label>Ou un autre plat<input id="rd-libre" maxlength="120" type="text" autocomplete="off" spellcheck="false" value="'+esc(m.eaten&&!m.rid?m.title:'')+'"></label>'+
      (m.feedback?statut('Changer de plat effacera le retour associé au précédent.'):'');
    return titre(titreDate(d),avis?'Et après ?':'Ce que j’ai mangé.','<div class="rd-form">'+texte+'</div>')+
      actions(btn(avis?'sauver-avis':'sauver-plat','Enregistrer en privé'),aux('souvenir','Annuler'));
  }
  async function sauver(d,m){
    if(d>r.today())return;
    const session=r.session(),entry=r.entry(d),avant=entry.dinner;
    if(m)entry.dinner=m;else delete entry.dinner;
    try{await r.save()}catch(e){
      if(avant)entry.dinner=avant;else delete entry.dinner;
      throw e;
    }
    if(r.active()&&session===r.session()){
      r.go('souvenir',d);r.toast(m?'Enregistré dans mon journal privé.':'Entrée du dîner effacée.');
    }
  }
  function view(page){
    const d=jour();
    if(page==='souvenir')return d<=r.today()?souvenir(d):titre(titreDate(d),'Dîner à venir.','<p>Le dîner pourra être confirmé le jour même.</p>')+actions(btn('diner','Choisir le dîner'));
    if(page==='diner-historique')return historique();
    if(page==='diner-saisie'||page==='diner-avis')return formulaire(d,page==='diner-avis');
    if(page==='diner-oubli')return titre(titreDate(d),'Effacer ce dîner ?',statut('Le plat mangé et le retour associé seront supprimés définitivement du journal. Le reste de la journée et le menu du foyer seront conservés.'))+actions(btn('effacer','Effacer ce dîner'),aux('souvenir','Annuler'));
    if(d<r.today())return souvenir(d);
    const p=selection(d);
    if(!p)return vide(d);
    changer(p.id,d);
    if(page==='panier')return panier(p,d);
    if(page==='relais')return relais(p,d);
    if(page==='diner-projet')return projet(p,d);
    if(page==='diner-fiche')return fiche(p,d);
    if(page==='diner-alternatives')return alternatives(d);
    return diner(p,d);
  }
  function change(el){
    if(el.id==='rd-rid'&&el.value)r.$('#rd-libre').value='';
    if(el.id==='rd-libre'&&el.value.trim())r.$('#rd-rid').value='';
  }
  async function click(a,el){
    if(!actif())return;
    const d=jour(),m=r.day(d).dinner;
    switch(a){
      case 'souvenir':case 'journal':r.go(a,d);return;
      case 'jour-diner':r.go('souvenir',el.dataset.date);return;
      case 'aujourdhui':r.go('souvenir',r.today());return;
      case 'hier':r.go('souvenir',r.shift(r.today(),-1));return;
      case 'historique':r.go('diner-historique',d);return;
      case 'changer':r.go('diner-saisie',d);return;
      case 'avis':r.go('diner-avis',d);return;
      case 'oubli':r.go('diner-oubli',d);return;
      case 'effacer':return sauver(d,null);
      case 'passer':if(m?.eaten)return sauver(d,{...m,skipped:true});return;
      case 'confirmer':{
        const prevu=passe(d);
        if(!prevu||prevu.plat!==el.querySelector('span')?.textContent)return r.refresh();
        return sauver(d,{title:prevu.plat,rid:recette(prevu.rid)?.id||'',eaten:true});
      }
      case 'sauver-plat':{
        const libre=r.$('#rd-libre').value.trim().slice(0,120),plat=libre?null:recette(r.$('#rd-rid').value);
        const title=libre||plat?.titre;
        if(!title)return r.toast('Choisissez une recette ou précisez votre plat.');
        const rid=plat?.id||'';
        return sauver(d,m?.eaten&&m.title===title&&m.rid===rid?m:{title,rid,eaten:true});
      }
      case 'sauver-avis':{
        const tolerance=r.$('#rd-ressenti').value,note=r.$('#rd-note').value.trim().slice(0,500);
        const feedback=[reponses[tolerance],note].filter(Boolean).join(' · ');
        if(!feedback)return r.toast('Notez un ressenti ou un commentaire.');
        if(m?.eaten&&d<r.today())return sauver(d,{...m,tolerance,note,feedback,feedbackDate:r.today(),skipped:false});
        return;
      }
      case 'reessayer':r.refresh();return;
      case 'reglages':case 'taches':r.go('sortie');c.show(a==='reglages'?'set':'taches');return;
      case 'reprendre':case 'choix':case 'variante':{
        const cible=a==='reprendre'?r.today():d;
        if(!accord(recette(el.dataset.rec),cible))return r.toast('Cette recette n’est plus disponible pour les convives.');
        const basculer=a==='choix'&&r.page==='diner';
        if(basculer&&choix===el.dataset.rec)return;
        changer(el.dataset.rec,cible);
        if(a==='variante'||basculer){
          r.refresh();
          if(basculer)r.$('.rd-toggle')?.classList.add('rd-bascule');
          r.$(basculer?'.rd-option[aria-pressed=true]':'.rd .rowbtn.lit')?.focus({preventScroll:true});
        }else r.go('diner',cible);
        return;
      }
    }
    const p=recette(choix);
    if(!accord(p,d)||dateChoix!==d){r.refresh();return r.toast('Le dîner a changé. Vérifiez le nouveau choix.')}
    if(a==='express'){quick(d);r.go('diner',d);return}
    if(a==='envoyer')return envoyer(p,d);
    if(a==='valider')return valider(p,d);
    if(a==='cuisiner'){
      if(!memeTable(p,d))return r.refresh();
      r.go('sortie');c.ouvrirFiche(p.id,'menu',d);return;
    }
    if(['diner','panier','relais'].includes(a))r.go(a,d);
    if(['alternatives','projet','fiche'].includes(a))r.go('diner-'+a,d);
  }
  return {view,click,change,reset,status,quick};
};
