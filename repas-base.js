/* Une base pour deux dîners. Les menus restent l'autorité sur les convives.
   Une suggestion, une inscription au menu et une préparation effective sont
   trois décisions distinctes. Seule la dernière consomme du stock. */
window.installerBaseRepas=function(c){
  'use strict';
  const {S,QUI,meal,iso,plus,okDate,portionsPour,estEnf,interdit,deplait,saison,
    reserves,ensemble,write,toast,fmt}=c;
  const jour=()=>iso(plus(0)),ids=Object.keys(QUI),produits=['tom','ca'];
  const decal=(d,n)=>{const t=new Date(d+'T12:00');t.setDate(t.getDate()+n);return iso(t)};
  const cle=d=>d+'_base_tom_ca';
  const arr=x=>Math.round(x*1000)/1000;
  const erreur=t=>{toast(t);return false};
  // Ne pas relier deux plats au seul motif qu'ils contiennent tomate et
  // carotte. La base doit être mixée avant l'ajout de viande ou d'épices.
  const cuisson='Fais mijoter la tomate et les carottes râpées 15 min, puis mixe la sauce.';
  const mixage='Mixe la tomate avec les carottes déjà cuites';
  const etape=s=>s.startsWith(cuisson)||s.startsWith(mixage);
  const adaptee=r=>r?.k==='plat'&&r.it?.tom&&r.it.ca&&r.et?.some(etape);
  const personnes=m=>Array.isArray(m?.convives)?ids.filter(q=>m.convives.includes(q)):ids;
  const permis=(r,conv)=>adaptee(r)&&conv.length>0&&
    conv.every(q=>!r.sans?.includes(q)&&!interdit(r,q));
  function soir(d,rid){
    const m=meal(d,'soir'),r=c.byId[m?m.rid:rid],conv=personnes(m);
    if(!permis(r,conv)||!m&&(S.preparations.has(d+'_soir_famille')||!saison(r,d)||
      conv.some(q=>deplait(r,q))||c.memoire.score(r,conv)<0))return null;
    const o=portionsPour(r,conv);
    if(!produits.every(i=>o[i]>0))return null;
    return {d,r,conv,o,prevu:!!m,fait:reserves.prepare(d,'soir','famille',r.id)};
  }
  // Si le plat ou une portion change sur l'autre appareil, l'ancienne
  // confirmation ne peut pas valider une quantité différente.
  const identifiant=(a,b)=>JSON.stringify([a,b].map(x=>[x.r.id,x.conv,x.o.tom,x.o.ca]));
  function etat(a,b){
    const s=S.preparations.get(cle(a.d));
    return a.prevu&&b.prevu&&s?.serie===identifiant(a,b)?s:null;
  }
  function lie(d){
    if(!S.preparations.has(cle(d)))return false;
    const a=soir(d),b=soir(decal(d,1));
    return !!(a&&b&&etat(a,b));
  }
  function assembler(a,b){
    if(!a||!b||a.r.id===b.r.id||b.fait)return null;
    const s=etat(a,b);
    // Deux bases trop différentes demanderaient des préparations séparées.
    if(!s&&(a.fait||a.d<jour()||lie(decal(a.d,-1))||lie(b.d)||
      Math.abs(a.o.tom/(a.o.tom+a.o.ca)-b.o.tom/(b.o.tom+b.o.ca))>.03))return null;
    const taux=Number.isFinite(s?.taux)&&s.taux>=0&&s.taux<=100?s.taux:null;
    const lignes=produits.map(i=>{
      const x=a.o[i],y=b.o[i],reste=arr(y*(1-(taux||0)/100));
      const besoin=arr((a.fait||a.d<jour()?0:x)+reste);
      const dispo=reserves.dispo(i,a.fait||a.d<jour()||taux!==null?b.d:a.d);
      return {i,nom:c.ING[i].nom,a:x,b:y,total:x+y,reste,besoin,dispo,
        manque:Math.max(0,arr(besoin-dispo))};
    });
    const part=Math.round(100*(b.o.tom+b.o.ca)/(a.o.tom+a.o.ca+b.o.tom+b.o.ca));
    const version=JSON.stringify([identifiant(a,b),a.prevu,b.prevu,a.fait,s?.t,s?.taux]);
    return {a,b,lignes,prevu:a.prevu&&b.prevu,active:!!s,taux,part,version,
      egales:lignes.every(l=>l.a===l.b)};
  }
  function pour(d){
    if(!okDate(d)||d<decal(jour(),-1))return null;
    const ici=soir(d);
    if(!ici)return null;
    const avant=assembler(soir(decal(d,-1)),ici);
    if(avant?.active)return avant;
    const apres=assembler(ici,soir(decal(d,1)));
    return apres||avant;
  }
  function paire(d=jour()){
    if(!okDate(d)||d<jour())d=jour();
    // L'écran du deuxième soir doit retrouver la sauce de la veille.
    let offre=null;
    for(let n=-1;n<6;n++){
      const x=decal(d,n),y=decal(x,1),ma=meal(x,'soir'),mb=meal(y,'soir');
      if(ma&&mb){
        const p=assembler(soir(x),soir(y));
        if(p?.active)return p;
        if(p&&n>=0&&!offre)offre=p;
      }
    }
    if(offre)return offre;
    const candidats=c.CAT.filter(adaptee);
    if(!candidats.length)return null;
    const deja=new Set(c.all('menu').filter(m=>m.date>=decal(d,-6)&&m.date<=decal(d,6)).map(m=>m.rid));
    const choix=(x,pref)=>{
      if(meal(x,'soir'))return [soir(x)].filter(Boolean);
      const score=r=>(r.id===pref?5:0)+(S.favoris.has(r.id)?2:0)+
        c.memoire.score(r,ids)*3+ids.reduce((v,q)=>v+Math.min(2,c.plait(r,q)),0)-(deja.has(r.id)?10:0);
      const options=candidats.map(r=>soir(x,r.id)).filter(Boolean);
      // Donner la priorité aux plats compatibles avec les contraintes
      // horaires et les denrées à utiliser, sans imposer leur choix.
      const prioritaires=new Set(c.journee?.selection(x,options.map(h=>h.r)));
      return options.map(h=>({...h,score:score(h.r)+(prioritaires.has(h.r)?15:0)}))
        .sort((a,b)=>b.score-a.score);
    };
    // Compléter d'abord une recette du menu sans jamais en remplacer une.
    for(const avecMenu of [true,false])for(let n=0;n<6;n++){
      const x=decal(d,n),y=decal(x,1),ma=meal(x,'soir'),mb=meal(y,'soir');
      if(ma&&mb||Boolean(ma||mb)!==avecMenu||lie(decal(x,-1))||lie(y))continue;
      const A=choix(x,'boulettes-dinde'),B=choix(y,'gnocchis-poulet');
      for(const a of A)for(const b of B){
        const p=assembler(a,b);
        if(p)return p;
      }
    }
    return null;
  }

  function verifier(p){
    if(estEnf())return erreur('Demande à un adulte.');
    if(p&&okDate(p.a.d)&&p.b.d===decal(p.a.d,1)&&p.b.d>=jour()){
      const x=assembler(soir(p.a.d,p.a.r.id),soir(p.b.d,p.b.r.id));
      if(x&&x.version===p.version)return x;
    }
    return erreur('Les repas ont changé. Vérifiez la semaine.');
  }
  function planifier(p){
    const x=verifier(p);if(!x)return false;
    if(!x.prevu)ensemble(()=>{
      for(const h of [x.a,x.b])if(!h.prevu)
        write('menu',h.d+'_soir',{date:h.d,moment:'soir',rid:h.r.id,plat:h.r.titre});
      reserves.actualiser();
    });
    return true;
  }
  function activer(p){
    const x=verifier(p);if(!x)return false;
    if(!x.prevu)return erreur('Inscrivez d’abord les deux dîners au menu.');
    if(!x.active)ensemble(()=>{
      write('preparations',cle(x.a.d),{serie:identifiant(x.a,x.b),t:Date.now(),taux:null});
      reserves.actualiser();
    });
    return true;
  }
  function desactiver(p){
    const x=verifier(p);if(!x)return false;
    if(x.taux>0)return erreur('Corrigez la quantité mise de côté.');
    if(x.active)ensemble(()=>{
      write('preparations',cle(x.a.d),null);
      reserves.actualiser();
    });
    return true;
  }

  function confirmer(p,taux){
    const x=verifier(p);if(!x)return false;
    if(!x.active||x.a.d>jour())return erreur('Confirmez la sauce après sa préparation.');
    if(!Number.isInteger(taux)||taux<0||taux>100)return erreur('Indiquez un pourcentage entre 0 et 100.');
    if(x.taux===taux)return true;
    const id=cle(x.a.d),old=S.preparations.get(id);
    // Une quantité entamée ne se retransforme pas en ingrédients crus. Les
    // corrections déduisent uniquement ce qui dépasse le maximum déjà retiré.
    const max=Math.max(taux,old.max||0);
    const o=Object.fromEntries(x.lignes.map(l=>[l.i,arr(l.b*(max-(old.max||0))/100)]));
    const {modifs}=reserves.plan([{date:jour(),o}]);
    const v={...old,taux,max,t:Date.now()};
    ensemble(()=>{
      for(const m of modifs)write('stock',m.id,m.v);
      write('preparations',id,v);
      reserves.actualiser();
    });
    toast(taux?'Sauce prise en compte.':'La sauce reste à préparer.',()=>{
      if(estEnf()||JSON.stringify(S.preparations.get(id))!==JSON.stringify(v)||
        reserves.prepare(x.b.d,'soir')||
        modifs.some(m=>JSON.stringify(S.stock.get(m.id)||null)!==JSON.stringify(m.v)))return;
      ensemble(()=>{
        for(const m of modifs)write('stock',m.id,m.old);
        write('preparations',id,old);
        reserves.actualiser();
      });
    });
    return true;
  }
  function ajouterLots(p,valeurs){
    if(!verifier(p)||!valeurs.length)return false;
    const ajouts=[],lots=[];
    for(const [i,texte] of valeurs){
      if(!produits.includes(i))return false;
      const val=String(texte??'').trim();
      const n=reserves.quantite(i,/^\d+(?:[.,]\d+)?$/.test(val)?val+' g':val);
      if(!n)return erreur('Précisez le poids en grammes ou en kilos.');
      ajouts.push({nom:c.ING[i].nom,qte:n+' g'});
    }
    ensemble(()=>{
      for(const e of ajouts)reserves.stocker(e,(k,id,v)=>{lots.push({id,v});write(k,id,v)},true);
      reserves.actualiser();
    });
    toast('Réserves mises à jour.',()=>{
      if(estEnf()||lots.some(l=>JSON.stringify(S.stock.get(l.id))!==JSON.stringify(l.v)))return;
      ensemble(()=>{
        for(const l of lots)write('stock',l.id,null);
        reserves.actualiser();
      });
    });
    return true;
  }
  const ajouter=(p,i,n)=>ajouterLots(p,[[i,n]]);
  function courses(p){
    const x=verifier(p);if(!x)return false;
    if(!x.prevu)return erreur('Inscrivez d’abord les deux dîners au menu.');
    const n=Array.from({length:14},(_,j)=>iso(plus(j))).indexOf(x.b.d);
    if(n<0)return erreur('Les courses couvrent les 14 prochains jours.');
    const j=c.all('courses').find(a=>a.auto)?.jours||7;
    return reserves.calcCourses(Math.max(n+1,j));
  }

  // Ajustements sur le besoin du foyer, jamais sur une assiette individuelle.
  function ajuster(r,d,o){
    if(!r||!okDate(d)||!S.preparations.has(cle(decal(d,-1))))return o;
    const x=pour(d);
    if(!x?.active||!x.taux||x.b.d!==d||x.b.r.id!==r.id)return o;
    const v={...o};
    for(const l of x.lignes)if(v[l.i])v[l.i]=l.reste;
    return v;
  }
  function ingredients(r,d,o){
    if(!r||!okDate(d))return o;
    const x=pour(d);
    if(!x?.active||x.a.d!==d||x.a.r.id!==r.id||x.taux!==null||x.a.fait)return ajuster(r,d,o);
    const v={...o};for(const l of x.lignes)v[l.i]=l.total;
    return v;
  }
  function pourCourses(R){
    // Reporter les deux ingrédients au premier soir pour appliquer les
    // bonnes dates de péremption, sans les recompter au second.
    const repas=new Map(R.filter(h=>h.moment==='soir').map(h=>[h.date,h]));
    for(const [d,h] of repas){
      if(!S.preparations.has(cle(d)))continue;
      const x=pour(d);
      if(!x?.active||x.a.d!==d||x.taux!==null)continue;
      const b=repas.get(x.b.d);
      for(const l of x.lignes){h.o[l.i]=l.total;if(b)delete b.o[l.i]}
    }
    return R;
  }
  function etapes(r,d,et){
    if(!r||!okDate(d))return et;
    const x=pour(d);
    if(!x?.active)return et;
    const debut=x.a.d===d;
    if(r.id!==(debut?x.a:x.b).r.id||debut&&(x.a.fait||x.taux!==null)||!debut&&!x.taux)return et;
    const quantites=champ=>x.lignes.map(l=>fmt(l.i,l[champ])+' de '+l.nom.toLowerCase()).join(' et ');
    return et.map(t=>{
      if(!etape(t))return t.replace('Mixe la tomate et les carottes très lisse, sans aucun morceau.',
        'Vérifie que la sauce est bien lisse, sans morceau.');
      const fin=t.startsWith(cuisson)?t.slice(cuisson.length).trim():
        t.slice(mixage.length).replace(/^ et l’origan,/, 'Ajoute l’origan,')
          .replace(/^ et |^, puis |^, /,'').replace(/^./,z=>z.toUpperCase());
      if(debut){
        const part=x.egales?'la moitié':'environ '+x.part+' %';
        return 'Pour les deux soirs, utilise '+quantites('total')+'. '+cuisson+
          ' Avant d’assaisonner, réserve '+part+' de cette base pour le lendemain. '+fin;
      }
      return (x.taux===100?'Reprends la sauce déjà préparée.':
        'Complète la sauce mise de côté avec '+quantites('reste')+'. '+cuisson)+
        (fin.startsWith('Réchauffe')?' ':' Réchauffe la sauce. ')+fin;
    });
  }
  return {paire,pour,planifier,activer,desactiver,confirmer,ajouter,ajouterLots,courses,ajuster,ingredients,pourCourses,etapes};
};
