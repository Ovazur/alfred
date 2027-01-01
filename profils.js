/* Questions du premier entretien. Aucun prénom ici : ils viennent du téléphone.
   t : choix (une réponse), multi (plusieurs), texte, heure, date. */
window.PROFILS=(()=>{
const J=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const ALL=['Aucune','Gluten','Lait','Œufs','Arachides','Fruits à coque','Poisson','Crustacés','Soja','Sésame'];
const PLUS=['Pâtes','Riz','Pommes de terre','Semoule','Lentilles','Pois chiches','Poulet','Dinde','Bœuf','Poisson blanc','Thon','Sardines','Œufs','Fromage','Courgette','Carottes','Brocoli','Haricots verts','Épinards','Poireau','Courge','Poivron','Petits pois','Tomate','Banane','Pomme','Poire','Kiwi','Fruits rouges'];
const adulte=[
 {s:'Faisons connaissance',id:'appel',t:'choix',q:'Comment souhaitez-vous que je vous appelle ?',o:['Par mon prénom','Madame','Monsieur'],autre:1},
 {id:'adresse',t:'choix',q:'Préférez-vous que je vous vouvoie, ou que je vous tutoie ?',o:['Vouvoiement','Tutoiement']},
 {id:'ton',t:'multi',q:'Quel ton vous met à l’aise ?',o:['Chaleureux','Discret','Humour pince-sans-rire','Direct et franc','Encourageant','Très formel']},
 {id:'longueur',t:'choix',q:'Mes réponses doivent être plutôt…',o:['Très courtes','Équilibrées','Détaillées']},
 {id:'naissance',t:'date',q:'Quelle est votre date de naissance ? Je n’oublierai pas votre anniversaire.'},
 {s:'Votre rythme',id:'semaine',t:'multi',q:'À quoi ressemblent vos semaines en ce moment ?',o:['Travail salarié','À mon compte','Recherche d’emploi','Formation','À la maison','Horaires décalés','Télétravail'],autre:1},
 {id:'joursT',t:'multi',q:'Quels jours êtes-vous pris ou au travail ?',o:[...J,'Aucun','Variable']},
 {id:'lever',t:'heure',q:'À quelle heure vous levez-vous en semaine ?',d:'07:00'},
 {id:'leverWe',t:'heure',q:'Et le week-end ?',d:'08:30'},
 {id:'coucher',t:'heure',q:'À quelle heure vous couchez-vous ?',d:'22:30'},
 {id:'hMatin',t:'heure',q:'À quelle heure prenez-vous votre petit-déjeuner ?',d:'07:30'},
 {id:'hMidi',t:'heure',q:'Et votre déjeuner ?',d:'12:30'},
 {id:'hPause',t:'heure',q:'Prenez-vous une pause ou un goûter ? À quelle heure ?',d:'16:30'},
 {id:'hSoir',t:'heure',q:'À quelle heure dînez-vous ?',d:'19:30'},
 {id:'ouMidi',t:'choix',q:'Où déjeunez-vous le plus souvent en semaine ?',o:['À la maison','Au travail, repas emporté','Dehors','Cantine ou restaurant','Je saute souvent ce repas']},
 {id:'tendu',t:'multi',q:'Quels sont les moments les plus tendus de vos journées ?',o:['Le réveil','Le départ du matin','La sortie d’école','La préparation du dîner','Le coucher de l’enfant','La fin de soirée','Le dimanche soir','Aucun en particulier'],autre:1},
 {s:'À table',id:'allergies',t:'multi',crit:1,q:'C’est important : avez-vous une allergie ou une intolérance alimentaire ?',o:ALL,autre:1},
 {id:'regime',t:'multi',q:'Suivez-vous un régime ou une règle alimentaire ?',o:['Aucun','Végétarien','Végétalien','Sans porc','Halal','Casher','Peu de viande','Peu de sel','Peu de sucre'],autre:1},
 {id:'aime',t:'multi',q:'Qu’aimez-vous vraiment manger ?',o:PLUS,autre:1},
 {id:'aimePas',t:'multi',q:'Et qu’est-ce que vous ne voulez pas voir dans votre assiette ?',o:['Rien, je mange de tout',...PLUS],autre:1},
 {id:'cuisines',t:'multi',q:'Quelles cuisines vous font envie ?',o:['Française','Provençale','Italienne','Asiatique','Orientale','Mexicaine','Indienne','Plats d’enfance'],autre:1},
 {id:'matinT',t:'choix',q:'Votre petit-déjeuner idéal ?',o:['Sucré','Salé','Les deux','Juste un café','Je n’en prends pas']},
 {id:'niveau',t:'choix',q:'Et la cuisine, vous et elle ?',o:['J’adore ça','Je me débrouille','Je débute','C’est une corvée']},
 {id:'tempsSoir',t:'choix',q:'Un soir de semaine, combien de temps acceptez-vous de cuisiner ?',o:['15 minutes','25 minutes','35 minutes','45 minutes','Peu importe']},
 {s:'Ce qui vous pèse',id:'pese',t:'multi',q:'Qu’est-ce qui vous pèse le plus au quotidien ?',o:['Décider des repas','Les courses','Le ménage','Le linge','Les papiers','Les rendez-vous','L’organisation de l’enfant','Penser à tout','Le budget','Manquer de temps pour moi'],autre:1},
 {id:'oubli',t:'multi',q:'Qu’est-ce que vous oubliez facilement ?',o:['Les anniversaires','Les rendez-vous','Les factures','Rappeler quelqu’un','Sortir un plat du congélateur','Les affaires d’école','Boire de l’eau','Rien, ou presque'],autre:1},
 {id:'taches',t:'texte',q:'Quelles tâches reviennent chaque semaine chez vous, et quel jour ? Par exemple : les poubelles le mardi soir.'},
 {id:'demarches',t:'texte',q:'Avez-vous des démarches ou des rendez-vous en cours que je devrais suivre ?'},
 {s:'Vous, en dehors du reste',id:'plaisir',t:'multi',q:'Qu’est-ce qui vous fait du bien ?',o:['Lire','Musique','Séries et films','Marcher','Sport','Mer et plage','Cuisiner','Voir des amis','Jardin','Bricolage','Respiration ou méditation','Dormir'],autre:1},
 {id:'sport',t:'texte',q:'Faites-vous une activité régulière ? Dites-moi laquelle, quel jour et à quelle heure.'},
 {id:'objectif',t:'texte',q:'Si je pouvais vous aider à réussir une seule chose dans les trois prochains mois, ce serait quoi ?'},
 {id:'proches',t:'texte',q:'Quelles personnes comptent pour vous, et quelles dates ne dois-je jamais oublier ?'},
 {id:'sante',t:'texte',q:'Y a-t-il une contrainte physique dont je dois tenir compte dans mes conseils ? Vous pouvez passer.'},
 {s:'Mon service',id:'proactif',t:'choix',q:'Jusqu’où dois-je prendre des initiatives ?',o:['Seulement quand je demande','Une suggestion de temps en temps','Anticipez tout pour moi']},
 {id:'briefing',t:'multi',q:'Que voulez-vous trouver dans votre point du jour ?',o:['Météo','Agenda','Repas','À faire','Une idée avec l’enfant','Une actualité','Un mot d’encouragement','Une idée pour souffler']},
 {id:'rappel',t:'choix',q:'Combien de temps avant un rendez-vous dois-je vous prévenir ?',o:['5 minutes','15 minutes','30 minutes','1 heure','Jamais']},
 {id:'debit',t:'choix',q:'Ma voix doit être plutôt…',o:['Posée','Naturelle','Plus vive']},
 {id:'ambiance',t:'choix',q:'Quelle couleur vous ressemble ? Je la porterai pour vous.',o:['Bordeaux','Azur','Émeraude','Or','Rose','Violet']},
 {id:'silence',t:'texte',q:'Dernière question sur vous : y a-t-il un sujet que je ne dois jamais aborder de moi-même ?'}];
const enfant=c=>[
 {s:'Faisons connaissance',id:'surnom',t:'texte',q:'Parlons de '+c.enf+'. A-t-il ou elle un surnom à la maison ?'},
 {id:'naissance',t:'date',q:'Quelle est sa date de naissance ?'},
 {id:'classe',t:'choix',q:'En quelle classe est '+c.enf+' ?',o:['Pas encore à l’école','Petite section','Moyenne section','Grande section','CP','CE1','CE2','CM1','CM2','Collège']},
 {id:'joursE',t:'multi',q:'Quels jours a-t-il ou elle école ?',o:J.slice(0,6)},
 {id:'hEntree',t:'heure',q:'À quelle heure commence l’école ?',d:'08:30'},
 {id:'hSortie',t:'heure',q:'Et à quelle heure se termine-t-elle ?',d:'16:30'},
 {id:'cantine',t:'multi',q:'Quels jours mange-t-il ou elle à la cantine ?',o:[...J.slice(0,5),'Jamais']},
 {id:'trajet',t:'texte',q:'Qui l’emmène et qui va le ou la chercher, selon les jours ?'},
 {s:'Ses journées',id:'lever',t:'heure',q:'À quelle heure se lève '+c.enf+' ?',d:'07:15'},
 {id:'hMatin',t:'heure',q:'Son petit-déjeuner ?',d:'07:30'},
 {id:'hMidi',t:'heure',q:'Son déjeuner, à la maison ?',d:'12:00'},
 {id:'hPause',t:'heure',q:'Son goûter ?',d:'16:45'},
 {id:'hSoir',t:'heure',q:'Son dîner ?',d:'19:30'},
 {id:'coucher',t:'heure',q:'Et à quelle heure doit-il ou elle dormir ?',d:'20:30'},
 {id:'rituel',t:'multi',q:'Que comprend le rituel du soir ?',o:['Bain','Dents','Pyjama','Histoire','Câlin','Musique douce','Veilleuse','Doudou'],autre:1},
 {s:'Dans son assiette',id:'allergies',t:'multi',crit:1,q:'C’est essentiel : '+c.enf+' a-t-il ou elle une allergie ou une intolérance ?',o:ALL,autre:1},
 {id:'aime',t:'multi',q:'Qu’est-ce que '+c.enf+' mange avec plaisir ?',o:PLUS,autre:1},
 {id:'aimePas',t:'multi',q:'Qu’est-ce qu’il ou elle refuse ?',o:['Rien, mange de tout',...PLUS],autre:1},
 {id:'appetit',t:'choix',q:'Son appétit, en général ?',o:['Petit','Variable','Bon','Très bon']},
 {id:'texture',t:'multi',q:'Y a-t-il des textures qui coincent ?',o:['Aucune','Les morceaux','Les aliments mélangés','Les sauces','Le croquant','Les légumes visibles'],autre:1},
 {id:'matinT',t:'texte',q:'Que prend '+c.enf+' au petit-déjeuner d’habitude ?'},
 {s:'Son univers',id:'passions',t:'multi',q:'Qu’est-ce qui passionne '+c.enf+' ?',o:['Voitures','Super-héros','Animaux','Dinosaures','Espace','Dessin','Construction','Ballon','Musique','Danse','Cuisine','Histoires','Eau et piscine'],autre:1},
 {id:'activites',t:'texte',q:'A-t-il ou elle des activités ? Dites-moi le jour et l’heure.'},
 {id:'peurs',t:'texte',q:'De quoi a-t-il ou elle peur, et qu’est-ce qui rassure ?'},
 {id:'progres',t:'multi',q:'Sur quoi aimeriez-vous l’aider en ce moment ?',o:['S’habiller seul','Goûter de nouveaux plats','S’endormir','Gérer la colère','Compter et lire','Ranger','Partager','Parler devant les autres'],autre:1},
 {id:'ecrans',t:'texte',q:'Quelles sont vos règles sur les écrans ?'},
 {id:'copains',t:'texte',q:'Comment s’appellent ses copains, et les adultes importants pour lui ou elle ?'},
 {id:'sante',t:'texte',q:'Y a-t-il une information de santé que je dois connaître ? Vous pouvez passer.'}];
const foyer=[
 {s:'La maison',id:'ville',t:'texte',q:'Pour finir, la maison. Dans quelle ville habitez-vous ? Cela sert à la météo.'},
 {id:'magasins',t:'texte',q:'Où faites-vous vos courses ?'},
 {id:'jourCourses',t:'choix',q:'Quel jour faites-vous les courses, le plus souvent ?',o:[...J,'Variable']},
 {id:'budget',t:'choix',q:'Quel budget de courses par semaine ?',o:['80 €','100 €','120 €','150 €','200 €','Pas de limite'],autre:1},
 {id:'equip',t:'multi',q:'De quoi disposez-vous en cuisine ?',o:['Four','Micro-ondes','Friteuse à air','Robot cuiseur','Mixeur','Cocotte-minute','Barbecue ou plancha','Congélateur'],autre:1},
 {id:'avance',t:'choix',q:'Aimez-vous cuisiner à l’avance ?',o:['Oui, le week-end','Un peu, des restes','Non, au jour le jour']},
 {id:'animaux',t:'texte',q:'Avez-vous un animal ? Son nom, et ce dont je dois me souvenir pour lui.'},
 {id:'regles',t:'texte',q:'Y a-t-il une habitude de famille que je dois respecter ? Par exemple, le vendredi c’est pizza.'}];
const n=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
/* mots cherchés dans le titre et les ingrédients ; larges exprès pour les allergies */
const MOTS={gluten:['semoule','pizza','nouille','lasagne','croque','burger','boulgour','gnocchi','chapelure','sauce-soja','muffin','gateau','moelleux','couscous','avoine','farine','galette','pain','tartine','mouillette','crepe','pancake','spaghetti','pates','gratin','raviolis','wrap','roul','croque','porridge','biscuit','nesquik'],lait:['lait','yaourt','fromage','emmental','mozzarella','parmesan','feta','ricotta','nesquik','creme','raviolis','gratin','croque'],oeufs:['oeuf','omelette','crepe','pancake','raviolis','pain-perdu','florentine'],arachides:['cacahuete','arachide'],'fruits a coque':['noix','amande','noisette','pistache','cajou'],poisson:['colin','thon','sardine','saumon','cabillaud','maquereau','poisson'],crustaces:['crevette','crabe','crustace'],soja:['soja','tofu'],sesame:['sesame','tahin'],
 pates:['spaghetti','raviolis','pates'],'pommes de terre':['patate-terre'],semoule:['semoule','couscous'],'poisson blanc':['colin'],pomme:['pomme'],boeuf:['boeuf'],fromage:['emmental','fromage','mozzarella','parmesan','feta','ricotta'],'petits pois':['petits-pois'],'haricots verts':['haricots-verts'],'pois chiches':['pois-chiches'],'fruits rouges':['fruits-rouges'],
 vegetarien:['poulet','dinde','boeuf','colin','thon','sardine','saumon','cabillaud','maquereau','raviolis'],vegetalien:['poulet','dinde','boeuf','colin','thon','sardine','saumon','cabillaud','maquereau','raviolis','oeuf','lait','yaourt','fromage','emmental','mozzarella','parmesan','feta','ricotta','nesquik','creme','miel'],halal:[],casher:[]};
const vide=/^(aucune?|rien.*|jamais|non)$/;
const STOP=/^(suis|allerg\w*|intoler\w*|avec|dans|sans|tres|trop|elle|nous|tous|tout\w*|sont|mais|aussi|pour|contre|surtout|egalement|mange\w*|aime\w*|deteste\w*|supporte\w*|fait|cote|plat\w*|legume\w*|sauce\w*|chose\w*)$/;
const mots=v=>(Array.isArray(v)?v:[v]).flatMap(x=>String(x||'').split(/,|;| et /)).map(n).filter(x=>x&&!vide.test(x)).flatMap(x=>MOTS[x]||x.replace(/^(le|la|les|du|de la|des|l|d) /,'').split(' ').filter(w=>w.length>3&&!STOP.test(w)).map(w=>w.replace(/s$/,'')));
/* ---------- comprendre une réponse dite à voix haute ---------- */
const NB={zero:0,une:1,un:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,trente:30,quarante:40,midi:12,minuit:0};
function heure(t){let s=' '+n(t)+' ';s=s.replace(/ (vingt|trente|quarante) (et )?(une?|deux|trois|quatre|cinq|six|sept|huit|neuf) /g,(_,a,b,c)=>' '+(NB[a]+NB[c])+' ').replace(/ dix (sept|huit|neuf) /g,(_,a)=>' '+(10+NB[a])+' ').replace(/ (\w+)(?= )/g,(m,w)=>w in NB?' '+NB[w]:m);
  const m=s.match(/ (\d{1,2}) ?(?:heures?|h)? ?(\d{1,2})?/);if(!m)return'';let h=+m[1],mi=+(m[2]||0);if(/ et demi/.test(s))mi=30;else if(/ et quart/.test(s))mi=15;else if(/ moins (le )?quart/.test(s)){h--;mi=45}
  if(/ soir| apres midi/.test(s)&&h<12)h+=12;return h>=0&&h<24&&mi<60?String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0'):''}
const MO=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
function date(t){const s=n(t),m=s.match(/(\d{1,2}|premier|1er) (?:(\w+)|(\d{1,2})) (\d{4})/);if(!m)return'';const mo=/^\d+$/.test(m[2]||m[3])?+(m[2]||m[3]):MO.indexOf(m[2])+1,j=/^\d+$/.test(m[1])?+m[1]:1;return mo>0&&mo<13&&j<32?m[4]+'-'+String(mo).padStart(2,'0')+'-'+String(j).padStart(2,'0'):''}
function comprendre(Q,t){
  if(Q.t==='texte')return t.trim();if(Q.t==='heure')return heure(t);if(Q.t==='date')return date(t);
  const s=' '+n(t).replace(/tuto\w+/g,'tutoiement').replace(/vouvo\w+/g,'vouvoiement')+' ',R=[];let reste=s;
  for(const o of [...Q.o].sort((a,b)=>b.length-a.length)){const c=n(o),cle=c.replace(/s$/,'').replace(/^(le|la|les|un|une|des) /,'').replace(/^(plutot|tres|juste) /,'');if(reste.includes(' '+cle)){R.push(o);reste=reste.replace(cle,' ')}}
  if(!R.length)for(const o of Q.o){const W=n(o).split(' ').filter(w=>w.length>4);if(W.some(w=>s.includes(w.replace(/(ement|e|s)$/,''))))R.push(o)}
  if(!R.length&&/ (non|aucune?|rien|pas de?|jamais) /.test(s)){const v=Q.o.find(o=>vide.test(n(o))||/^(aucun|jamais)/.test(n(o)));if(v)R.push(v)}
  /* allergies : on garde aussi la phrase dès qu'un mot n'a pas été reconnu */
  if(Q.crit&&R.length&&!R.some(o=>vide.test(n(o)))&&reste.split(' ').some(w=>w.length>3&&!/^(suis|allerg|intoler|egalement|aussi|avec|tres|elle|nous|sont|mais|donc|voila|oui|pour|dans|un peu)/.test(w)))R.push(t.trim());
  if(Q.t==='choix')return R[0]||(Q.autre?t.trim():'');
  const V=R.filter(o=>vide.test(n(o)));if(V.length&&R.length>1)return R.filter(o=>!V.includes(o));
  return R.length?R:Q.autre?[t.trim()]:[]}
const pour=(type,c)=>{let s='';return(type==='enfant'?enfant(c):type==='foyer'?foyer:adulte).map(q=>({...q,s:s=q.s||s}))};
return{pour,mots,n,heure,date,comprendre,J,
  libelles:(type,c,rep)=>Object.fromEntries(pour(type,c).filter(q=>{const v=rep[q.id];return v!==undefined&&v!==''&&!(Array.isArray(v)&&!v.length)}).map(q=>[q.q.replace(/^(C’est important|C’est essentiel) : /,''),rep[q.id]]))};
})();
