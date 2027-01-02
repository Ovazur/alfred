/* Import volontaire dans le journal privé. Aucun accès réseau, ni copie du fichier
   dans le stockage. Lire uniquement les déclarations explicites du fichier. */
window.installerRythmeSante=function(r){
  'use strict';
  const {btn,link,esc}=r;
  const typeFlux='HKCategoryTypeIdentifierMenstrualFlow';
  const typeLH='HKCategoryTypeIdentifierOvulationTestResult';
  const typeTemp='HKQuantityTypeIdentifierBasalBodyTemperature';
  const modes=[['flow','Règles et flux'],['lh','Tests urinaires LH'],['temp','Température basale']];
  const flux=new Map([['Light','léger'],['Medium','moyen'],['Heavy','abondant']]
    .map(([k,v])=>['HKCategoryValueMenstrualFlow'+k,v]));
  const tests=new Map([['LuteinizingHormoneSurge','positif'],['Positive','positif'],['Negative','négatif']]
    .map(([k,v])=>['HKCategoryValueOvulationTestResult'+k,v]));
  const jours=[90,365,730];
  const msgZip='Archive non prise en charge. Décompressez le ZIP dans Fichiers et sélectionnez le fichier XML de Santé.';
  const msgXml='Fichier illisible ou incomplet. Sélectionnez le fichier XML de Santé ou le JSON du compagnon Alfred.';
  class Erreur extends Error {}
  const impose=(ok,msg=msgXml)=>{if(!ok)throw new Erreur(msg)};
  const valide=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)
    &&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
  const dateXml=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d(?:[ T]\d\d:\d\d:\d\d(?:\.\d+)?(?: ?[+-]\d\d:?\d\d|Z)?)?$/.test(s)&&valide(s.slice(0,10))?s.slice(0,10):'';
  const debutDeCycle=k=>k==='HKMenstrualCycleStart'||k==='HKMetadataKeyMenstrualCycleStart'||k==='MenstrualCycleStart';
  const defaut=()=>({flow:true,lh:false,temp:false,n:365});
  let options=defaut(), apercu=null, erreur='', attente='', tache=null;
  function reset(){
    tache?.abort();tache=null;
    options=defaut();apercu=null;erreur='';attente='';
  }
  // Lit la table centrale du ZIP, puis uniquement l’entrée XML. Pas d’extraction sur disque.
  const vue=async(f,a,n)=>new DataView(await f.slice(a,a+n).arrayBuffer());
  function offset(v,i){return v.getUint32(i,true)}
  function court(v,i){return v.getUint16(i,true)}
  async function archive(f){
    const fin=await vue(f,Math.max(0,f.size-65557),65557);
    let i=fin.byteLength-22;
    while(i>=0&&(offset(fin,i)!==0x06054b50||i+22+court(fin,i+20)!==fin.byteLength))i--;
    impose(i>=0&&!court(fin,i+4)&&!court(fin,i+6),msgZip);
    const n=court(fin,i+10),len=offset(fin,i+12),pos=offset(fin,i+16);
    impose(n<65535&&len<=16*1024*1024&&pos+len<=f.size-22,msgZip);
    const table=await vue(f,pos,len), decode=new TextDecoder();
    let xml=null;
    for(let k=0,p=0;k<n;k++){
      impose(p+46<=len&&offset(table,p)===0x02014b50,msgZip);
      const taille=court(table,p+28),suiv=p+46+taille+court(table,p+30)+court(table,p+32);
      impose(suiv<=len,msgZip);
      const nom=decode.decode(new Uint8Array(table.buffer,p+46,taille)).split('/').pop();
      if(/\.xml$/i.test(nom)&&!/^\.|cda/i.test(nom)){
        const priorite=/^export(?:ation)?\.xml$/i.test(nom)?2:1;
        if(!xml||priorite>xml.priorite||priorite===xml.priorite&&offset(table,p+24)>xml.size)
          xml={priorite,flags:court(table,p+8),codec:court(table,p+10),crc:offset(table,p+16),
            octets:offset(table,p+20),size:offset(table,p+24),start:offset(table,p+42)};
      }
      p=suiv;
    }
    impose(xml&&!(xml.flags&1)&&[0,8].includes(xml.codec)&&xml.start+30<=pos&&xml.size<0xffffffff&&xml.size<=xml.octets*500,msgZip);
    const entete=await vue(f,xml.start,30);
    impose(offset(entete,0)===0x04034b50&&court(entete,8)===xml.codec,msgZip);
    const a=xml.start+30+court(entete,26)+court(entete,28);
    impose(a+xml.octets<=pos,msgZip);
    let stream=f.slice(a,a+xml.octets).stream();
    if(xml.codec===8){
      try{stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))}
      catch{throw new Erreur(msgZip)}
    }
    return {stream,size:xml.size,crc:xml.crc};
  }

  // Les éléments XML ne sont jamais injectés dans le DOM ni passés à un résolveur
  // d’entités. Le fragment en attente est limité, quelle que soit la taille de l’export.
  function lecteurXml(ajout,opts,premier,dernier){
    let reste='',racine=false,ferme=false,rec=null;
    const attr=(s,k)=>{
      const m=s.match(new RegExp('(?:^|\\s)'+k+'=(?:"([^"]*)"|\'([^\']*)\')'));
      return m?.[1]??m?.[2]??'';
    };
    function termine(){
      if(!rec)return;
      const {type,d,fin,minuit,unit,v,start}=rec;
      rec=null;
      if(type===typeFlux){
        if(!flux.has(v)&&v!=='HKCategoryValueMenstrualFlowUnspecified')return;
        if(!fin||fin<d||fin>r.shift(d,365))return;
        const finIncluse=minuit&&fin!==d?r.shift(fin,-1):fin;
        for(let j=d;j<=finIncluse&&j<=dernier;j=r.shift(j,1)){
          if(j===d&&start)ajout(j,'start',true);
          if(flux.has(v))ajout(j,'flow',flux.get(v));
        }
      }else if(type===typeLH&&tests.has(v))ajout(d,'lh',tests.get(v));
      else if(type===typeTemp&&/^\d{1,3}(?:[.,]\d+)?$/.test(v)){
        let x=Number(v.replace(',','.'));
        if(['degF','°F','F','&#176;F','&#xB0;F'].includes(unit))x=(x-32)*5/9;
        else if(!['degC','°C','C','&#176;C','&#xB0;C'].includes(unit))return;
        ajout(d,'temp',x);
      }
    }
    return function morceau(texte,fin=false){
      const s=reste+texte;reste='';
      let i=0;
      while((i=s.indexOf('<',i))!==-1){
        const ignorer=s.startsWith('<!--',i)?'-->':s.startsWith('<![CDATA[',i)?']]>':null;
        const j=s.indexOf(ignorer||'>',i+1);
        if(j===-1){reste=s.slice(i);impose(reste.length<=1024*1024);break}
        const p=i+1;i=j+(ignorer?.length||1);
        if(ignorer)continue;
        if(s.startsWith('HealthData',p)&&/[\s>]/.test(s[p+10])){
          impose(!racine);racine=true;continue;
        }
        if(s.startsWith('/HealthData>',p)){impose(racine&&!ferme&&!rec);ferme=true;continue}
        if(!racine||ferme)continue;
        if(s.startsWith('/Record>',p)){termine();continue}
        if(rec&&s.startsWith('MetadataEntry ',p)){
          const t=s.slice(p,j);
          if(debutDeCycle(attr(t,'key')))rec.start=/^(1|true|yes)$/i.test(attr(t,'value'));
          continue;
        }
        if(!s.startsWith('Record',p)||!(/\s/.test(s[p+6])))continue;
        impose(!rec);
        const t=s.slice(p,j);
        if(!t.includes(typeFlux)&&!t.includes(typeLH)&&!t.includes(typeTemp))continue;
        impose(t.length<=65536,'Une donnée du fichier est trop volumineuse. Utilisez un export sélectif du compagnon.');
        const type=attr(t,'type');
        if(!(opts.flow&&type===typeFlux||opts.lh&&type===typeLH||opts.temp&&type===typeTemp))continue;
        const d=dateXml(attr(t,'startDate')),end=attr(t,'endDate');
        if(!d||d>dernier||d<r.shift(premier,-365))continue;
        rec={type,d,fin:end?dateXml(end):d,minuit:/[ T]00:00:00(?:\.0+)?(?:[ Z+-]|$)/.test(end),unit:attr(t,'unit'),v:attr(t,'value')};
        if(t.endsWith('/'))termine();
      }
      if(fin)impose(racine&&ferme&&!reste);
    };
  }
  const crcTable=Uint32Array.from({length:256},(_,i)=>{
    for(let n=0;n<8;n++)i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  async function extraire(f,signal,opts,progression){
    const dernier=r.today(), premier=r.shift(dernier,1-opts.n);
    const donnees=new Map();
    let total=0;
    function ajout(d,k,v){
      impose(++total<=200000,'Trop de mesures dans cet export. Réduisez la période ou les rubriques choisies.');
      if(!valide(d)||d<premier||d>dernier)return;
      if(k==='temp'){
        if(!Number.isFinite(v)||v<30||v>45)return;
        v=Math.round(v*100)/100;
      }
      if(!donnees.has(d))donnees.set(d,{});
      const ligne=donnees.get(d);
      // Des valeurs divergentes pour un même champ sont exclues de l’import.
      if(k in ligne&&ligne[k]!==v)ligne[k]=null;
      else ligne[k]=v;
    }
    if(/\.json$/i.test(f.name)){
      impose(f.size<=2*1024*1024);
      const obj=JSON.parse(await f.text());
      impose(obj?.format==='alfred-rythme-1'&&Array.isArray(obj.records)&&obj.records.length<=10000);
      for(const row of obj.records){
        if(!valide(row?.date))continue;
        if(opts.flow&&row.start===true)ajout(row.date,'start',true);
        if(opts.flow&&['léger','moyen','abondant'].includes(row.flow))ajout(row.date,'flow',row.flow);
        if(opts.lh&&['positif','négatif'].includes(row.lh))ajout(row.date,'lh',row.lh);
        if(opts.temp)ajout(row.date,'temp',row.temp);
      }
    }else{
      const zip=/\.zip$/i.test(f.name);
      impose(zip||/\.xml$/i.test(f.name));
      const {stream,size,crc}=zip?await archive(f):{stream:f.stream(),size:f.size};
      impose(size>0&&size<=8*1024**3,'Fichier trop volumineux. Utilisez un export sélectif du compagnon.');
      const reader=stream.getReader(),decode=new TextDecoder('utf-8',{fatal:true});
      const lire=lecteurXml(ajout,opts,premier,dernier);
      let lus=0,controle=-1,last=0;
      try{
        while(!signal.aborted){
          const {value,done}=await reader.read();
          if(done)break;
          lus+=value.length;
          impose(lus<=size);
          if(zip)for(let i=0;i<value.length;i++)controle=crcTable[(controle^value[i])&255]^(controle>>>8);
          lire(decode.decode(value,{stream:true}));
          if(performance.now()-last>100){
            progression(Math.floor(100*lus/size));last=performance.now();
            await new Promise(resolve=>setTimeout(resolve,0));
          }
        }
        impose(!signal.aborted&&lus===size&&(!zip||((~controle)>>>0)===crc));
        lire(decode.decode(),true);
      }finally{reader.cancel().catch(()=>{})}
    }
    if(signal.aborted)return null;
    const lignes=[];let exclus=0;
    for(const d of [...donnees.keys()].sort().reverse()){
      const existant=r.day(d),valeurs={};
      for(const [k,v] of Object.entries(donnees.get(d))){
        if(v==null||existant[k]!=null||k==='start'&&['aucun','traces'].includes(existant.flow)){exclus++;continue}
        valeurs[k]=v;
      }
      if(Object.keys(valeurs).length)lignes.push({d,valeurs,choisi:true});
    }
    return {lignes,exclus};
  }
  function resume(v){
    return [v.start&&'Début des règles',v.flow&&'Flux '+v.flow,v.lh&&'LH '+v.lh,
      v.temp&&String(v.temp).replace('.',',')+' °C'].filter(Boolean).join(' · ');
  }
  function nombre(){
    const n=apercu?.lignes.filter(l=>l.choisi).length||0;
    return 'Importer '+n+(n>1?' jours':' jour');
  }
  function view(){
    const title='<div class="body mr-sante"><div class="eyebrow">Import privé · Sur cet appareil</div><h1>Apple Santé.</h1>';
    const avert=erreur?'<p role="alert">'+esc(erreur)+'</p>':'';
    if(attente)return title+'<p role="status" id="mr-progress">'+esc(attente)+'</p><div class="stack">'+
      (tache?btn('sante-cancel','Annuler','outline'):'')+'</div></div>';
    if(apercu){
      const {lignes,exclus}=apercu;
      return title+'<p>Vérifiez les dates avant de les ajouter à votre journal privé. Décochez celles à laisser de côté.</p>'+
        (exclus?'<p class="note">'+exclus+(exclus===1?' champ déjà rempli ou contradictoire ignoré.':' champs déjà remplis ou contradictoires ignorés.')+'</p>':'')+avert+
        '<div class="mr-choix">'+btn('sante-all','Tout cocher','aux')+btn('sante-none','Tout décocher','aux')+'</div>'+
        '<div class="mr-list" role="group" aria-label="Dates proposées">'+lignes.map(({d,valeurs,choisi},i)=>
          '<label><input type="checkbox" data-jour="'+i+'" '+(choisi?'checked':'')+'><span><b>'+esc(r.pretty(d))+' · '+d.slice(0,4)+'</b><small>'+esc(resume(valeurs))+'</small></span></label>').join('')+
        '</div><div class="stack">'+btn('sante-save',nombre(),'primary',lignes.some(l=>l.choisi)?'':'disabled')+btn('sante-cancel','Annuler','aux')+'</div></div>';
    }
    return title+'<p>Choisissez les données à reprendre depuis un fichier. Vous pourrez les vérifier avant de confirmer.</p>'+
      '<div class="rule">'+modes.map(([k,label])=>'<label class="item">'+label+'<input type="checkbox" data-opt="'+k+'" '+(options[k]?'checked':'')+'></label>').join('')+
      '<label class="item">Période<select data-opt="n">'+jours.map(v=>'<option value="'+v+'" '+(v===options.n?'selected':'')+'>'+v+' derniers jours</option>').join('')+'</select></label></div>'+
      '<p class="note">Alfred lit le fichier ici, sans l’envoyer. Aucun champ déjà renseigné ne sera remplacé. Seuls les débuts de règles explicitement indiqués sont repris.</p>'+
      '<details><summary>Où trouver le fichier ?</summary><p class="note">Avec le compagnon iOS compatible, ouvrez la rubrique Apple Santé et exportez les données choisies au format JSON.</p>'+
      '<p class="note">Sinon, ouvrez Santé sur l’iPhone, touchez votre profil puis « Exporter toutes les données de santé ». Enregistrez le ZIP dans Fichiers, de préférence sur votre iPhone. Vous pouvez aussi le décompresser puis choisir le XML principal.</p>'+
      '<p class="note">L’archive complète contient aussi vos autres données de santé. Gardez-la privée et supprimez les copies après import, y compris dans Suppressions récentes.</p></details>'+
      avert+'<input hidden type="file" id="mr-file" accept=".json,.zip,.xml,application/json,application/zip,application/xml,text/xml">'+
      '<div class="stack">'+btn('sante-pick','Choisir un fichier','primary',modes.some(([k])=>options[k])?'':'disabled')+link('prive','Retour à mes préférences')+'</div></div>';
  }
  async function change(el,event){
    if(event?.type&&event.type!=='change')return;
    if(!r.active()||r.page!=='sante'||attente)return;
    const k=el.dataset.opt;
    if(k){
      if(k==='n'&&jours.includes(+el.value))options.n=+el.value;
      else if(modes.some(([v])=>v===k))options[k]=el.checked;
      const b=r.$('[data-a="sante-pick"]');
      if(b)b.disabled=!modes.some(([v])=>options[v]);
      return;
    }
    if(apercu&&el.dataset.jour!=null){
      const l=apercu.lignes[+el.dataset.jour];
      if(l)l.choisi=el.checked;
      const b=r.$('[data-a="sante-save"]');
      if(b){b.textContent=nombre();b.disabled=!apercu.lignes.some(l=>l.choisi)}
      return;
    }
    if(el.id!=='mr-file'||apercu||!el.files?.length)return;
    const fichier=el.files[0],session=r.session(),ctrl=tache=new AbortController();
    const valideSession=()=>ctrl===tache&&r.active()&&r.session()===session&&r.page==='sante';
    el.value='';attente='Lecture du fichier…';erreur='';r.refresh();
    try{
      const data=await extraire(fichier,ctrl.signal,{...options},p=>{
        const zone=valideSession()&&r.$('#mr-progress');
        if(zone)zone.textContent='Lecture sur cet appareil · '+p+' %';
      });
      if(!valideSession())return;
      if(data?.lignes.length)apercu=data;
      else erreur='Aucune nouvelle donnée exploitable. Vérifiez la période, les rubriques choisies et les dates déjà saisies.';
    }catch(e){if(valideSession())erreur=e instanceof Erreur?e.message:msgXml}
    finally{if(valideSession()){attente='';tache=null;r.refresh()}}
  }
  async function click(a){
    if(!r.active()||r.page!=='sante')return;
    if(a==='sante-cancel'&&(!attente||tache)){reset();r.refresh();return}
    if(attente)return;
    if(a==='sante-pick'&&modes.some(([k])=>options[k])){r.$('#mr-file')?.click();return}
    if(!apercu)return;
    if(a==='sante-all'||a==='sante-none'){
      for(const row of apercu.lignes)row.choisi=a==='sante-all';
      r.refresh();return;
    }
    if(a!=='sante-save'||!apercu.lignes.some(l=>l.choisi))return;
    const session=r.session(), doc=r.data, ancien=doc.days;
    const modifs={...ancien};
    for(const {d,valeurs,choisi} of apercu.lignes){
      if(!choisi)continue;
      const ligne=modifs[d]={...ancien[d]};
      for(const [k,v] of Object.entries(valeurs)){
        if(ligne[k]==null&&!(k==='start'&&['aucun','traces'].includes(ligne.flow)))ligne[k]=v;
      }
    }
    attente='Enregistrement dans le journal…';r.refresh();
    doc.days=modifs;
    try{await r.save()}
    catch{
      if(doc.days===modifs)doc.days=ancien;
      if(r.active()&&r.session()===session&&r.page==='sante'){
        attente='';erreur='L’import n’a pas pu être enregistré. Rouvrez le journal et vérifiez les dates.';r.refresh();
      }
      return;
    }
    if(r.active()&&r.session()===session&&r.page==='sante'){reset();r.go('cal',r.today());r.toast('Import terminé.')}
  }
  return {view,change,click,reset,leave:reset};
};
