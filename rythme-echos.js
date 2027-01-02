/* Le journal n'est lu que pendant la session privée. Aucune suggestion ne
   modifie le menu, les préférences ou le profil du foyer. */
window.installerRythmeEchos = function (r) {
  'use strict';
  const {esc, link, btn, shift} = r;
  const indicators = {
    energy:    ['Énergie','Mon énergie','peu d’énergie',['faible','habituelle','élevée']],
    sleep:     ['Sommeil','Mon sommeil','peu de sommeil',['faible','habituel','élevé']],
    appetite:  ['Appétit','Mon appétit','peu d’appétit',['faible','habituel','élevé']],
    pain:      ['Douleur','Mes douleurs','des douleurs'],
    digestion: ['Digestion','Ma digestion','une digestion sensible ou inhabituelle',['sensible','habituelle','inhabituelle']],
    mood:      ['Humeur','Mon humeur','une humeur difficile',['difficile','stable','bonne']]
  };
  const keys = Object.keys(indicators);
  const french = (d, month='long', year=false) => new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{
    day:'numeric', month, ...(year?{year:'numeric'}:{})
  });
  const num = n=>n+' jour'+(n>1?'s':'');
  const present = (k,v) => Number.isInteger(v) && (k==='pain'?v>=0&&v<=10:v>=1&&v<=3);
  const value = (k,v) => k==='pain'?v+'/10':indicators[k][3][v-1];
  const next = r.icon('go',14);
  let metric='energy',more=false,selected='';
  const condition = () => metric==='appetite'&&more?'plus d’appétit':indicators[metric][2];
  const label = () => ({energy:'Faible',sleep:'Faible',appetite:more?'Élevé':'Faible',pain:'Douleur',digestion:'Sensible ou inhabituelle',mood:'Difficile'})[metric];
  function status(d) {
    const v=r.day(d)[metric];
    if(!present(metric,v)) return 0;
    const matches=metric==='pain'?v>0:metric==='digestion'?v!==2:metric==='appetite'&&more?v===3:v===1;
    return matches ? 1 : 2;
  }
  function count(dates) {
    const n={total:0, marked:0};
    for(const d of dates){
      const s=status(d);
      if(s)n.total++;
      if(s===1)n.marked++;
    }
    return n;
  }
  function summary() {
    // Les fenêtres se terminent toujours la veille d'un début observé.
    // Un jour de règles ou déjà compté ne doit pas intégrer deux fenêtres.
    const all=r.starts().filter(d=>d<=r.today());
    const rows=all.slice(-3).map((start,i,arr)=>{
      const prev=all[all.length-arr.length+i-1];
      const days=[-3,-2,-1].map(n=>shift(start,n)).map(d=>prev&&d<=prev?'':d);
      return {start,days};
    });
    const dates=rows.flatMap(row=>row.days).filter(Boolean);
    const windows=new Set(dates);
    const first=all.at(-4)||dates[0],last=all.at(-1);
    // Comparaison restreinte aux mêmes intervalles, sans journées futures,
    // prédites, ni cycle en cours. Journée non notée ≠ symptôme absent.
    const other=Object.keys(r.data.days).filter(d=>d>=first&&d<last&&!windows.has(d));
    const a=count(dates),b=count(other);
    const repeated=rows.filter(row=>row.days.some(d=>d&&status(d)===1)).length;
    const often=repeated>=2&&a.total>=6&&b.total>=6&&a.marked*b.total>b.marked*a.total;
    return {rows,dates,a,b,often};
  }
  function picker(hero) {
    const choices=keys.map(k=>'<option value="'+k+'"'+(metric===k?' selected':'')+'>'+indicators[k][0]+'</option>').join('');
    return '<label class="echo-pick">'+indicators[metric][hero?1:0]+(hero?'.':'')+
      '<select aria-label="Indicateur à comparer" data-echo-metric>'+choices+'</select></label>';
  }
  function appetite(){
    return metric==='appetite'?'<div class="echo-choice">'+
      btn('echo-appetite','Appétit faible','', 'aria-pressed="'+!more+'" data-more="0"')+
      btn('echo-appetite','Appétit élevé','', 'aria-pressed="'+more+'" data-more="1"')+'</div>':'';
  }
  function hero() {
    const {rows,a}=summary(),n=rows.length;
    const heading=['Mon journal','Dernier début de règles','Mes deux derniers cycles','Mes trois derniers cycles'][n];
    const dots=rows.map(({days})=>'<span>'+days.map(d=>'<i class="e'+(d?status(d):0)+'"></i>').join('')+'</span>').join('');
    const expl=n?'Ajoutez vos observations dans les trois jours qui précèdent vos règles. Les jours sans note restent vides.':'Notez un premier début de règles pour retrouver les jours qui l’ont précédé.';
    return '<div class="echo-cover"><div class="eyebrow">'+heading+'</div>'+
      '<h1>'+picker(true)+'<br><span class="gradient">Avant les règles.</span></h1>'+
      '<div class="thread"><img alt="" src="fil.svg"></div>'+
      '<div class="echo-dots" aria-hidden="true">'+dots+'</div>'+
      '<div class="display">'+(a.total?num(a.marked)+' sur '+a.total:'À compléter')+'</div>'+
      '<p>'+(a.total?'avec '+condition()+' parmi les jours renseignés juste avant mes règles.':expl)+'</p>'+appetite()+
      '<div class="stack">'+(n?link('compare','Comparer mes cycles','primary'):link('regles','Noter mes règles','primary'))+
      link('semaine','Prévoir la semaine'+next)+'</div></div>'+
      '<div class="echo-links">'+link('observations','Mon bilan pour un rendez-vous'+next)+'</div>';
  }
  function pickDay({rows,dates}) {
    const valid=dates.includes(selected)||rows.some(o=>o.start===selected);
    if(!valid)selected=dates.filter(d=>r.day(d).dinner?.eaten&&status(d)).at(-1)||
      dates.filter(d=>status(d)).at(-1)||rows.at(-1)?.start||'';
  }
  function cell(d,first=false) {
    if(!d)return '<span aria-label="Jour situé hors du cycle">–</span>';
    const v=r.day(d)[metric],state=first?3:status(d);
    const date=french(d,'long',true);
    const hint=date+(first?' · Début des règles':'')+' · '+indicators[metric][0]+' '+(present(metric,v)?value(metric,v):'sans note');
    return btn('echo-day','<b>'+(state?Number(d.slice(8)):'–')+'</b>','e'+state,
      'data-echo-day="'+d+'" aria-label="'+esc(hint)+'" aria-pressed="'+(selected===d)+'"');
  }
  function selection() {
    const entry=r.day(selected),v=entry[metric],meal=entry.dinner;
    const label=present(metric,v)?indicators[metric][0]+' '+value(metric,v):'Sans note pour cet indicateur';
    const food=meal?.eaten&&meal.title?' · '+esc(meal.title):'';
    const note=entry.note?' · '+esc(entry.note.slice(0,95))+(entry.note.length>95?'…':''):'';
    return '<b>'+french(selected,'long',true)+'</b><span>'+label+food+note+'</span>';
  }
  function comparison() {
    const stats=summary(),{rows,a,b,often}=stats;
    if(!rows.length)return hero();
    pickDay(stats);
    const heading=['','Un début de règles','Deux derniers cycles','Trois derniers cycles'][rows.length];
    const grid=rows.map(({start,days})=>'<span>'+french(start,'short')+'</span>'+days.map(d=>cell(d)).join('')+cell(start,true)).join('');
    const counts=a.total?num(a.marked)+' sur '+a.total+' avec '+condition():'Aucune note pour ces trois jours';
    const others=b.total&&a.total?'Contre '+num(b.marked)+' sur '+b.total+' le reste du temps. ':'';
    const note=a.total?'Les jours sans note sont exclus.':'Touchez une date pour compléter votre journal.';
    const suggestion=often?'<p class="note">Vous l’avez noté sur plusieurs cycles. '+(metric==='appetite'?'Envie de retrouver un dîner familier ?':'Envie de vous simplifier la soirée ?')+'</p>'+
      (metric==='appetite'?link('diner-historique','Revoir mes dîners'+next):link('ralentir','Alléger ma journée'+next)):'';
    return '<div class="body echo-days"><div class="echo-meta">'+picker(false)+' · '+heading+'</div>'+
      '<h1>Les trois jours<br><span class="gradient">d’avant.</span></h1>'+
      '<p>Chaque ligne se termine au premier jour des règles notées.</p>'+appetite()+
      '<div class="echo-grid" role="group" aria-label="Jours alignés sur le début des règles"><span>Début</span><span>J − 3</span><span>J − 2</span><span>J − 1</span><span>J 1</span>'+grid+'</div>'+
      '<div class="echo-key"><span><i class="e1"></i>'+label()+'</span><span><i></i>Autre</span><span>– &nbsp;Sans note</span></div>'+
      '<div class="cut"></div><h3>'+counts+'</h3><p>'+others+note+'</p>'+
      (a.total?'<p class="note">Ce constat ne permet pas d’en identifier la cause.</p>':'')+
      '<div class="echo-selection" aria-live="polite" aria-atomic="true">'+selection()+'</div>'+
      '<div class="stack">'+btn('echo-detail','Revoir le '+french(selected))+link('semaine','Prévoir la semaine'+next)+'</div>'+
      suggestion+'<div class="stack">'+link('observations','Mon bilan pour un rendez-vous'+next)+'</div></div>';
  }
  function facts(entry) {
    const list=[];
    if(entry.start)list.push('Début des règles');
    if(entry.flow)list.push('Flux '+entry.flow);
    for(const k of keys)if(present(k,entry[k]))list.push(indicators[k][0]+' '+value(k,entry[k]));
    if(entry.lh)list.push('Test LH '+entry.lh);
    if(Number.isFinite(entry.temp))list.push('Température '+String(entry.temp).replace('.',',')+' °C');
    return list;
  }
  function dayView(){
    const d=r.date,entry=r.day(d),meal=entry.dinner;
    const data=facts(entry).map(v=>'<div class="item">'+esc(v)+'</div>').join('');
    const notes=entry.note?'<p class="echo-note">'+esc(entry.note)+'</p>':'';
    const dinner=meal?.eaten?'<h3 style="margin-top:22px">Dîner confirmé</h3><p>'+esc(meal.title)+'</p>'+
      (meal.feedback?'<p class="echo-note">'+esc(meal.feedback)+'</p>':''):'';
    return '<div class="body echo-detail"><div class="eyebrow">'+french(d,'long',true)+'</div>'+
      '<h1>Cette journée.</h1>'+(data||notes||dinner?data+notes+dinner:'<p>Aucune observation ce jour-là.</p>')+
      '<div class="stack">'+btn('echo-edit',data||notes?'Modifier mes notes':'Noter mon ressenti')+
      btn('echo-food',(meal?.eaten?'Retrouver ce dîner':'Mon dîner ce soir-là')+next,'aux')+link('compare','Comparer mes cycles'+next)+'</div></div>';
  }
  function report() {
    return '<div class="body echo-download"><div class="eyebrow">Mon rendez-vous</div>'+
      '<h1>Mon bilan<br>personnel.</h1>'+
      '<p>Un relevé chronologique des dates observées, du flux et des ressentis renseignés. Les jours vides et les prévisions sont exclus.</p>'+
      '<label>Période<select data-echo-months><option value="3">3 mois</option><option value="6">6 mois</option></select></label>'+
      '<label>Tests LH et température<input type="checkbox" data-echo-fertility></label>'+
      '<label>Dîners confirmés<input type="checkbox" data-echo-meals></label>'+
      '<label>Notes libres et avis sur les repas<input type="checkbox" data-echo-notes></label>'+
      '<p class="note">Le fichier téléchargé n’est pas protégé par le code de ce journal. Conservez-le dans un emplacement privé.</p>'+
      '<div class="stack">'+btn('echo-export','Télécharger mon bilan')+link('echos','Retour aux échos'+next)+'</div>'+
      '<p class="note">Pour l’imprimer ou en faire un PDF, ouvrez le document HTML et utilisez la commande Imprimer de votre appareil.</p></div>';
  }
  function download() {
    const months=Number(r.$('[data-echo-months]').value);
    const fertility=r.$('[data-echo-fertility]').checked, meals=r.$('[data-echo-meals]').checked;
    const notes=r.$('[data-echo-notes]').checked;
    const end=r.today(),date=new Date(end+'T12:00:00Z');
    // Si le mois de départ est plus court, on retient son dernier jour.
    const day=date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth()-months);
    const last=new Date(date);last.setUTCMonth(last.getUTCMonth()+1,0);
    date.setUTCDate(Math.min(day,last.getUTCDate()));
    const from=date.toISOString().slice(0,10);
    const rows=[];
    for(const d of Object.keys(r.data.days).sort()){
      if(d<from||d>end)continue;
      const e=r.day(d);
      const fields=facts(fertility?e:{...e,lh:null,temp:null});
      if(notes&&e.note)fields.push(e.note);
      if(meals&&e.dinner?.eaten) {
        fields.push('Dîner · '+e.dinner.title);
        if(notes&&e.dinner.feedback)fields.push(e.dinner.feedback);
      }
      if(fields.length)rows.push('<tr><th scope="row">'+french(d,'short',true)+'</th><td>'+fields.map(esc).join(' · ')+'</td></tr>');
    }
    if(!rows.length){r.toast('Aucune observation pour cette sélection.');return}
    const data='<!doctype html><html lang="fr"><meta charset="utf-8">'+
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
      '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Relevé personnel</title>'+
      '<style>body{font:16px/1.45 system-ui;color:#1d1d1f;max-width:760px;margin:2em auto;padding:0 12px}h1{letter-spacing:-.04em;line-height:1.04}p{color:#56565b}table{border-collapse:collapse;width:100%}tr{break-inside:avoid}th,td{text-align:left;padding:.7em .5em;border-bottom:1px solid #ccc;vertical-align:top}th{width:24%}td{overflow-wrap:anywhere;white-space:pre-wrap}thead{background:#eeeef0}small{font-weight:600}@media print{body{font-size:10pt;margin:0;padding:0}}</style>'+
      '<small>Alfred · Document privé</small><h1>Mon rythme</h1><p>Du '+french(from,'long',true)+' au '+french(end,'long',true)+' · '+num(rows.length)+' renseigné'+(rows.length>1?'s':'')+'</p>'+
      '<p>Observations personnelles. Les jours sans données et les prévisions ne figurent pas dans ce document.</p>'+
      '<table><thead><tr><th>Date</th><th>Observations</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></html>';
    const url=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='Releve-personnel-'+end+'.html';a.rel='noopener noreferrer';
    r.$('.echo-download').append(a);
    try{a.click()}finally{a.remove();setTimeout(URL.revokeObjectURL.bind(URL,url),15000)}
  }
  function choose(el){
    const value=el.dataset.echoDay;
    if(!value||value===selected)return;
    selected=value;
    r.$('.echo-grid [aria-pressed=true]')?.setAttribute('aria-pressed','false');
    el.setAttribute('aria-pressed','true');
    r.$('.echo-selection').innerHTML=selection();
    r.$('[data-a="echo-detail"]').textContent='Revoir le '+french(value);
  }
  function mount(){
    const grid=r.$('.echo-grid');
    if(!grid)return;
    const cells=[...grid.querySelectorAll('[data-echo-day]')];
    grid.onkeydown=e=>{
      const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.key];
      const index=cells.indexOf(e.target);
      if(!offset||index<0)return;
      e.preventDefault();
      const dest=cells[index+offset];
      if(dest){choose(dest);dest.focus()}
    };
    let pointer;
    grid.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      const el=e.target.closest('[data-echo-day]');
      if(!el)return;
      pointer=e.pointerId;
      grid.setPointerCapture(pointer);
      choose(el);
    };
    grid.onpointermove=e=>{
      if(e.pointerId!==pointer)return;
      const target=cells.find(b=>{
        const rect=b.getBoundingClientRect();
        return e.clientX>=rect.left&&e.clientX<rect.right&&e.clientY>=rect.top&&e.clientY<rect.bottom;
      });
      if(target)choose(target);
    };
    grid.onlostpointercapture=()=>{pointer=undefined};
  }
  function view(page){
    if(page==='echos')return hero();
    if(page==='compare')return comparison();
    if(page==='echo-jour')return dayView();
    if(page==='observations')return report();
    return '';
  }
  function change(el) {
    if(el.hasAttribute('data-echo-metric')&&keys.includes(el.value)){
      metric=el.value;more=false;r.refresh();
    }
  }
  function click(action,el){
    if(action==='echo-appetite'){more=el.dataset.more==='1';r.refresh()}
    if(action==='echo-day')choose(el);
    if(action==='echo-detail'&&selected)r.go('echo-jour',selected);
    if(action==='echo-edit')r.go('journal',r.date);
    if(action==='echo-food')r.go('souvenir',r.date);
    if(action==='echo-export')download();
  }
  function reset(){metric='energy';selected='';more=false}
  return {view,change,click,reset,mount};
};
