/* Horaires de Repas. Aucun changement de menu avant la décision du foyer.
   Les heures sont des minutes locales par rapport au jour du dîner. */
window.installerHorairesRepas=function(c){
  'use strict';
  const deux=n=>String(n).padStart(2,'0');
  function minutes(h){
    const t=typeof h==='string'&&/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(h);
    return t?Number(t[1])*60+Number(t[2]):NaN;
  }
  function heure(n){
    if(!Number.isFinite(n))return '';
    const m=((Math.round(n)%1440)+1440)%1440;
    return Math.floor(m/60)+' h'+(m%60?' '+deux(m%60):'')+(n<0?' la veille':n>=1440?' le lendemain':'');
  }

  // Ne traiter ici que les demandes explicites comportant les deux heures.
  // Une consigne ambiguë reste disponible pour la conversation habituelle.
  const unites='zero un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' ');
  const nombres={'une':1};
  for(let n=0;n<60;n++){
    const d=['','','vingt','trente','quarante','cinquante'][Math.floor(n/10)];
    const mot=n<20?unites[n]:n%10===0?d:d+(n%10===1?' et ':' ')+unites[n%10];
    nombres[mot.replaceAll('-',' ')]=n;
    if(n>=20&&n%10===1)nombres[mot+'e']=n;
  }
  const dict=new RegExp('\\b(?:'+Object.keys(nombres).sort((a,b)=>b.length-a.length).join('|')+')\\b','g');
  const retour=/\b(rentre|rentrer|rentrera|rentrons|rentrerons|rentrerai|retour|arrive|arriver|arrivera|arriverai|arrivons|arriverons|a la maison|chez (moi|nous))\b/;
  const repas=/\b(dine|diner|dinons|dinera|mange|manger|mangera|mangeons|repas|souper|soupe|a table|servir)\b/;
  function demande(texte){
    let s=String(texte||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-\s]+/g,' ');
    if(!retour.test(s)||!repas.test(s)||/\b(demain|hier|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|ne rentre pas|pas avant)\b/.test(s))return null;
    s=s.replace(/\bet (?:un )?quart\b/g,'15').replace(/\bet demie?\b/g,'30').replace(dict,m=>nombres[m])
      .replace(/\b0 ([0-9])\b/g,'0$1').replace(/\b(\d{1,2}) *(?:heures?|h) moins (?:le quart|(\d{1,2}))\b/g,
        (_,h,m)=>+h>0&&+h<=23&&(!m||+m>0&&+m<60)?(+h-1)+'h'+(60-+(m||15)):'');
    const horaires=[...s.matchAll(/\b(\d{1,2}) *(?:: *(\d{2})|(?:heures?|h)(?: *(\d{1,2}))?)\b/g)];
    if(horaires.length!==2)return null;
    const [a,b]=horaires;
    const avant=s.slice(0,a.index),apres=s.slice(a.index+a[0].length,b.index);
    const lire=m=>deux(m[1])+':'+deux(m[2]||m[3]||0);
    const t=retour.test(avant)&&repas.test(apres)?[a,b]:repas.test(avant)&&retour.test(apres)?[b,a]:null;
    if(!t)return null;
    const r=lire(t[0]),d=lire(t[1]);
    return minutes(r)<minutes(d)?{retour:r,diner:d}:null;
  }

  // Le cadran est tracé à la résolution de l’écran. La frontière orange/bleu
  // correspond à la part réelle de préparation, le repère blanc la matérialise.
  const palettes=['ffbd40 ff7522 ff4920 ff8d34 ffd47e','71e4ff 19adff 5866fa b06dfd e096ff 8875ff 1ba3ff 77edff']
    .map(g=>g.split(' ').map(hex=>hex.match(/../g).map(ch=>parseInt(ch,16))));
  function teinte(liste,t){
    const x=t*(liste.length-1),k=Math.min(liste.length-2,Math.floor(x));
    return '#'+liste[k].map((v,i)=>Math.round(v+(x-k)*(liste[k+1][i]-v)).toString(16).padStart(2,'0')).join('');
  }
  const cache=new Map();
  function cadran(prep,total){
    const borne=total?Math.round(prep/total*360):360;
    if(cache.has(borne))return cache.get(borne);
    const rad=Math.PI/180;
    const pt=(i,r)=>[(170+Math.sin(rad*i)*r).toFixed(2),(170-Math.cos(rad*i)*r).toFixed(2)];
    const ligne=(i,a,b)=>'M'+pt(i,a)+'L'+pt(i,b);
    const path=(d,col,w,o)=>'<path d="'+d+'" stroke="'+col+'" stroke-width="'+w+'" opacity="'+o+'"/>';
    const phase=i=>i<borne?i/borne:(i-borne)/(360-borne);
    const couleur=i=>teinte(palettes[i<borne?0:1],phase(i));
    const id='rpCadran'+borne;
    const art=[`<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 340 340" style="width:100%;height:100%;display:block;stroke:none;fill:none;stroke-linecap:round">
      <defs><filter id="${id}Flou" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
      <radialGradient id="${id}Verre"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#191927"/></radialGradient></defs>
      <circle cx="170" cy="170" r="118" fill="url(#${id}Verre)"/><g filter="url(#${id}Flou)">`];
    for(let i=0;i<360;i+=3){
      art.push(path('M'+pt(i,135)+'A135 135 0 0 1 '+pt(i+.057/rad,135),couleur(i),15,.64));
    }
    art.push('</g>');
    for(let i=2;i<359;i++){
      if(Math.abs(i-borne)<=1)continue;
      const t=phase(i),col=couleur(i),h=11+2*Math.sin(t*Math.PI*2)**2,wave=4*Math.sin(t*4*Math.PI);
      art.push(path(ligne(i,135-h,135+h),col,i%6?1.58:2,i%6?0.9:1));
      art.push(path(ligne(i,132.5+wave,136.5+wave),'#fff',1.25,(.38+.45*Math.sin(t*6)**8).toFixed(2)));
      if(i%6===0)art.push(path(ligne(i,i%30?112:106,116),col,i%30?0.9:1.8,.86));
    }
    for(const i of borne>0&&borne<360?[0,borne]:[0]){
      const [x,y]=pt(i,157);
      art.push(path(ligne(i,120,151),'#fff',2.4,1),`<circle cx="${x}" cy="${y}" r="2.9" fill="#fff"/>`);
    }
    art.push('</svg>');
    if(cache.size>=6)cache.delete(cache.keys().next().value);
    const svg=art.join('');
    cache.set(borne,svg);
    return svg;
  }

  // Temps relatifs au service pour les opérations réellement décrites par
  // ces recettes. Les gestes simultanés ne s’ajoutent pas au temps total.
  const jalons={
    'tian-poulet':[
      [45,'Enfourner','45 minutes de cuisson au four.'],
      [15,'Revenir en cuisine','Préparer le poulet pendant la fin de la cuisson du tian.']
    ],
    'boulettes-dinde':[
      [20,'Cuire en parallèle','Sauce 15 min et boulettes 12 min. Remuer les boulettes à mi-cuisson.'],
      [5,'Faire gonfler la semoule','Couvrir 5 min et vérifier la cuisson des boulettes.']
    ],
    'gnocchis-poulet':[
      [8,'Réchauffer la sauce','Réchauffer la sauce à feu doux.'],
      [6,'Dorer les gnocchis','Poêler 6 min, puis ajouter le poulet cuit et la sauce.']
    ],
    'pizza-wrap':[[7,'Enfourner','7 min au four ou à l’airfryer à 200 °C.']],
    'burritos':[
      [15,'Laisser mijoter','Ajouter la tomate et les carottes à la dinde. Laisser mijoter 12 min.'],
      [3,'Garnir les galettes','Ajouter les haricots et le riz. Rouler les galettes.']
    ],
    'riz-mexicain':[
      [18,'Couvrir le riz','Cuire avec la dinde, la tomate et les carottes.'],
      [8,'Ajouter les petits pois','Poursuivre la cuisson 8 minutes.']
    ],
    'ratatouille-poulet':[[30,'Laisser compoter','Pendant ce temps, préparer le boulgour et le poulet.']],
    'roti-dinde':[
      [50,'Enfourner le rôti','Cuire le rôti à 180 °C en vérifiant la cuisson à cœur.'],
      [20,'Cuire les légumes','Ajouter les petits pois pour les 8 dernières minutes.']
    ],
    'lasagnes-boeuf':[[30,'Enfourner les lasagnes','30 minutes à 190 °C.']],
    'pot-au-feu':[[35,'Ajouter les légumes','En cocotte, poursuivre 35 min, jusqu’à ce que les légumes soient fondants.']],
    'boeuf-carottes':[[25,'Ajouter les pommes de terre','Poursuivre la cuisson jusqu’à ce que la viande se défasse.']],
    'chili-dinde':[[25,'Laisser mijoter','Cuire à feu doux.'],[5,'Ajouter les haricots','Rincer et ajouter les haricots rouges.']],
    'chili-boeuf':[[20,'Laisser mijoter','Préparer le riz pendant la cuisson.'],[5,'Ajouter les haricots','Rincer et ajouter les haricots rouges.']],
    'congee':[
      [40,'Laisser mijoter','Remuer le riz de temps en temps.'],
      [20,'À mi-cuisson','Ajouter les carottes et les dés de poulet.']
    ],
    'pan-bagnat':[[10,'Laisser reposer','Une fois garni, garder le pain 10 min au frais.']]
  };
  const debuts={
    'tian-poulet':'Couper et disposer les légumes.',
    'boulettes-dinde':'Former les boulettes et préparer les carottes.',
    'gnocchis-poulet':'Dorer le poulet à cœur. Mixer la tomate et les carottes déjà cuites.',
    'pizza-wrap':'Garnir les galettes avec la sauce, le poulet déjà cuit et la mozzarella.',
    'boeuf-brocoli':'Lancer le riz et cuire le brocoli à la vapeur.',
    'burritos':'Lancer le riz et faire dorer la dinde.',
    'roti-dinde':'Préchauffer le four. Préparer le rôti.',
    'lasagnes-boeuf':'Dorer le bœuf. Faire mijoter la sauce puis monter les lasagnes.',
    'congee':'Préparer le riz et le gingembre.',
    'pan-bagnat':'Garnir le pain. Prévoir le repos au frais.'
  };

  // Dater la dernière cuisson seulement si sa durée figure dans l’instruction
  // finale. Une fourchette de temps réserve sa borne supérieure.
  function auFour(derniere=''){
    const cuisson=derniere.match(/(?:enfourne|gratiner?|au four) (\d+) (?:à (\d+) )?min(?: à (\d+) °C)?/i)
      ||derniere.match(/(\d+) (?:à (\d+) )?min au four(?: à (\d+) °C)?/i);
    if(!cuisson)return null;
    const [,duree,max,temperature]=cuisson;
    const detail=duree+(max?' à '+max:'')+' min au four'+(temperature?' à '+temperature+' °C':'')+'.';
    return [[Number(max||duree),'Enfourner',detail]];
  }

  function plan(r,h,conv=Object.keys(c.QUI),options={}){
    const fin=minutes(h),total=Math.max(0,Math.round(c.tempsTotal(r)||0));
    const debut=fin-total;
    // Le temps de préparation observé peut allonger le créneau. Il ne faut
    // pas changer pour autant la cuisson d’origine, notamment au four.
    const reste=Math.min(total,Math.max(0,(r.tot||0)-(r.min||0))),prep=total-reste;
    const tian=r.id==='tian-poulet',base=!!options.basePrete;
    const legende=[prep+' min de préparation'];
    if(reste){
      const cuisson=tian&&reste===45?'au four':
        ['riz-mexicain','chili-dinde','chili-boeuf','congee','ratatouille-poulet'].includes(r.id)?'de cuisson':'pour finir';
      legende.push(reste+' min '+cuisson);
    }
    const enfant=Object.keys(c.QUI).find(q=>c.roleDe(q)==='enf');
    const nom=enfant&&conv.includes(enfant)&&r.k==='plat'?c.QUI[enfant]:'';
    const gestes=(r.et||[]).filter(s=>!/^Pour [^:]+\s*:/.test(s));
    const etapes=[];
    function ajout(m,titre,texte,enfant=false){etapes.push({m,titre,texte,enfant})}
    let premier=debuts[r.id]||gestes[0]?.match(/^[^.!?]+[.!?]?/)?.[0]||'Suivre les étapes de la recette.';
    if(base){
      premier=r.id==='gnocchis-poulet'?'Dorer le poulet à cœur. Utiliser la sauce réservée.':
        r.id==='boulettes-dinde'?'Former les boulettes. Reprendre la sauce réservée.':
        'Reprendre la base réservée et préparer le reste des ingrédients.';
    }
    const depart=tian?'Préparer le tian':'Commencer la recette';
    if(nom){
      ajout(debut,depart,premier+' Réserver la part de '+nom+' avant d’assaisonner.',true);
    }else ajout(debut,depart,premier);

    let note='Horaires indicatifs. Vérifier les cuissons.';
    const reperes=jalons[r.id]||auFour(gestes.at(-1));
    if(reperes?.some(([,titre])=>titre.startsWith('Enfourner')))note='Horaires indicatifs. Prévoir le préchauffage.';
    if(reperes){
      for(const [avant,titre,texte] of reperes){
        if(avant>=total)continue;
        if(base&&r.id==='boulettes-dinde'&&avant===20){
          ajout(fin-avant,'Cuire les boulettes','Secouer à mi-cuisson. Réchauffer la sauce réservée.');
        }else ajout(fin-avant,titre,texte);
      }
    }else if(prep>0&&reste>0){
      // Si les étapes ne sont pas individuellement minutées, le rappel
      // reste un point de contrôle, pas une heure de cuisson inventée.
      const mi=gestes.some(s=>s.includes('à mi-cuisson'));
      const texte=r.id==='boeuf-brocoli'?'Faire sauter le bœuf. Ajouter le brocoli quand la viande est cuite.':
        mi?'Vérifier les cuissons. Penser à retourner ou secouer à mi-cuisson.':
        'Vérifier les étapes en cours et les accompagnements.';
      ajout(debut+prep,'Point en cuisine',texte);
      note='Repères indicatifs. Des étapes peuvent se chevaucher.';
    }
    if(gestes.some(s=>s.includes('sous pression')))note='Ces repères utilisent la cuisson classique.';
    if(base)note='Base déjà prête. La durée reste une estimation prudente.';
    else if(r.id==='pan-bagnat')note='Prévoir plus de temps si la garniture reste à préparer.';
    else if(r.id==='gnocchis-poulet')note='Ces horaires supposent les carottes déjà cuites.';
    else if(r.id==='pizza-wrap')note='Prévoir du poulet et des carottes déjà cuits.';
    else if(gestes.some(s=>/la veille/i.test(s)))note='Une partie se prépare la veille. Consulter la recette.';
    ajout(fin,conv.length>1?'Servir à chacun':'Servir',nom?
      (tian?'Servir les légumes à part pour '+nom+'.':'Adapter la présentation pour '+nom+'.'):
      'Dresser une fois la recette terminée.',!!nom);
    return {total,prep,reste,debut,fin,legende,etapes,note,get svg(){return cadran(prep,total)}};
  }
  return {plan,heure,minutes,demande};
};
