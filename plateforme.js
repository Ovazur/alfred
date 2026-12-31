/* Remplace les services de Claude par des services joints directement depuis ce téléphone.
   Les clés et les données restent dans ce navigateur : rien n'est dans le dépôt. */
(()=>{
const lire=(k,d)=>{try{return JSON.parse(localStorage.getItem('alfred.'+k))??d}catch{return d}},ecrire=(k,v)=>localStorage.setItem('alfred.'+k,JSON.stringify(v));
const cles=()=>lire('cles',{});
/* ---------- dépenses estimées ---------- */
const mois=()=>new Date().toISOString().slice(0,7);
const conso=()=>{const c=lire('conso',{});return c.mois===mois()?c:{mois:mois(),usd:0,car:0}};
const plus=(usd,car=0)=>{const c=conso();c.usd+=usd;c.car+=car;ecrire('conso',c)};
/* ---------- données ---------- */
const COL='alfred.db.',abos=new Map(),canal='BroadcastChannel'in window?new BroadcastChannel('alfred'):null;
const coll=c=>{try{return JSON.parse(localStorage.getItem(COL+c))||{}}catch{return{}}};
const dire=c=>(abos.get(c)||[]).forEach(f=>f({docs:Object.entries(coll(c)).map(([id,v])=>({id,data:()=>v}))}));
if(canal)canal.onmessage=e=>dire(e.data);
const poser=(p,v)=>{const[c,id]=p.split('/'),o=coll(c);if(v)o[id]=v;else delete o[id];localStorage.setItem(COL+c,JSON.stringify(o));canal?.postMessage(c);dire(c)};
const db={doc:p=>({set:async v=>poser(p,v),delete:async()=>poser(p,null)}),collection:c=>({onSnapshot(f){abos.set(c,[...(abos.get(c)||[]),f]);setTimeout(()=>dire(c))}})};
/* ---------- intelligence ---------- */
const PRIX={'claude-sonnet-5-6':[2,10,2.5,.1],'claude-opus-5-6':[4,20,5,.4]};
const erreur=(code,message)=>({code,message});
async function appel(corps,signal){
  const k=cles().claude;if(!k)throw erreur('cle_claude','clé Claude absente');
  const plaf=+(lire('plafond',10));if(conso().usd>=plaf)throw erreur('plafond','plafond de '+plaf+' $ atteint');
  let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':k,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(corps)})}
  catch(e){throw e?.name==='AbortError'?erreur('cancelled','arrêt'):erreur('upstream_error','réseau')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const m=j.error?.message||'HTTP '+r.status;throw erreur(r.status===401?'cle_claude':/credit balance|billing/i.test(m)||r.status===402?'credit':r.status===429||r.status===529?'rate_limited':'claude_'+r.status,m)}
  const u=j.usage||{},p=PRIX[corps.model]||PRIX['claude-opus-5-6'];
  plus(((u.input_tokens||0)*p[0]+(u.output_tokens||0)*p[1]+(u.cache_creation_input_tokens||0)*p[2]+(u.cache_read_input_tokens||0)*p[3])/1e6+(u.server_tool_use?.web_search_requests||0)*.01);
  return j}
async function sample(entree,o={}){
  let msgs=(typeof entree==='string'?[{role:'user',content:entree}]:entree).map(m=>({...m}));
  const corps={model:lire('modele','claude-sonnet-5-6'),max_tokens:8000};
  /* la consigne fixe est mise en cache, les données du moment la suivent */
  if(msgs.length>2&&/^Bien compris/.test(msgs[1].content)){const t=msgs[0].content,i=t.indexOf('\nMaintenant : ');corps.system=[{type:'text',text:t.slice(0,i),cache_control:{type:'ephemeral'}},{type:'text',text:t.slice(i+1)}];msgs=msgs.slice(2)}
  while(msgs.length&&msgs[0].role!=='user')msgs.shift();
  if(o.webSearch)corps.tools=[{type:'web_search_20260318',name:'web_search',max_uses:3,allowed_callers:['direct'],user_location:{type:'approximate',country:'FR',timezone:'Europe/Paris'}}];
  else if(o.tools)corps.tools=o.tools.map(t=>({name:t.name,description:t.description,input_schema:t.inputSchema||{type:'object',properties:{}}}));
  let texte='';const sources=new Map();
  for(let tour=0;tour<9;tour++){
    if(tour===8&&o.tools)corps.tool_choice={type:'none'};
    const r=await appel({...corps,messages:msgs},o.signal),T=r.content.filter(b=>b.type==='text');
    const t=T.map(b=>b.text).join('').trim();if(t)texte=o.webSearch&&texte?texte+' '+t:t;
    T.forEach(b=>(b.citations||[]).forEach(c=>c.url&&sources.set(c.url,c.title||c.url)));
    if(t)o.onText?.({text:texte,delta:t});
    if(r.stop_reason==='pause_turn'){msgs.push({role:'assistant',content:r.content});continue}
    if(r.stop_reason==='refusal')throw erreur('refused','refus');
    const A=r.content.filter(b=>b.type==='tool_use');
    if(r.stop_reason!=='tool_use'||!A.length)break;
    msgs.push({role:'assistant',content:r.content});
    const R=[];for(const a of A){let c,ko=false;try{const f=o.tools.find(x=>x.name===a.name);if(!f)throw Error('Outil inconnu');c=await f.execute(a.input||{},{signal:o.signal})}catch(e){ko=true;c='Erreur : '+(e?.message||e?.code||e)}
      if(o.signal?.aborted)throw erreur('cancelled','arrêt');
      R.push({type:'tool_result',tool_use_id:a.id,content:(typeof c==='string'?c:JSON.stringify(c)??'ok').slice(0,30000),...(ko?{is_error:true}:{})})}
    msgs.push({role:'user',content:R})}
  if(!texte&&!o.tools)throw erreur('empty_completion','réponse vide');
  return{text:texte,truncated:false,...(o.webSearch?{sources:[...sources].map(([url,title])=>({url,title}))}:{})}}
sample.limits=async()=>({maxPromptBytes:262144,tools:{maxCount:32},webSearch:{maxSearches:3}});
/* ---------- voix ElevenLabs ---------- */
let ctx,ana,buf=new Uint8Array(256),jeu=0,srcs=new Set(),fin=null;const garde=new Map();
const reveil=()=>{try{ctx??=new(window.AudioContext||window.webkitAudioContext)();if(!ana){ana=ctx.createAnalyser();ana.fftSize=512;ana.connect(ctx.destination)}ctx.resume()}catch{}};
addEventListener('click',reveil,true);addEventListener('touchend',reveil,true);
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}};
async function audio(texte,rate,signal,avant){
  const K=cles(),v=K.voix,m=lire('modeleVoix','eleven_v4_turbo'),id=[v,m,rate,texte].join('|');if(garde.has(id))return garde.get(id);
  if(!K.eleven||!v)throw erreur('cle_voix','clé ou voix ElevenLabs absente');
  const url='https://api.elevenlabs.io/v1/text-to-speech/'+encodeURIComponent(v)+'?output_format=mp3_44100_128';
  const cache=await caches?.open('alfred-voix').catch(()=>null),req='https://voix.local/'+encodeURIComponent(id);
  let b=texte.length<70?await cache?.match(req).then(r=>r?.arrayBuffer()).catch(()=>null):null;
  if(!b){let r;try{r=await fetch(url,{method:'POST',signal,headers:{'content-type':'application/json','xi-api-key':K.eleven},body:JSON.stringify({text:texte,model_id:m,language_code:'fr',...(rate!==1?{voice_settings:{speed:Math.min(1.2,Math.max(.7,rate))}}:{}),...(avant&&m==='eleven_flash_v2_5'?{previous_text:avant}:{})})})}
    catch(e){throw e?.name==='AbortError'?erreur('stopped','arrêt'):erreur('voix_reseau','ElevenLabs injoignable')}
    if(!r.ok){const j=await r.json().catch(()=>({})),d=j.detail;throw erreur(r.status===401?'cle_voix':'voix_'+r.status,(d?.message||(typeof d==='string'?d:'')||'HTTP '+r.status))}
    b=await r.arrayBuffer();plus(0,texte.length);if(texte.length<70)cache?.put(req,new Response(b.slice(0))).catch(()=>{})}
  const a=await ctx.decodeAudioData(b);garde.set(id,a);if(garde.size>40)garde.delete(garde.keys().next().value);return a}
let abandon=null;
const tts={
  async speak(texte,o={}){
    const no=++jeu;arret();reveil();abandon=new AbortController();const sg=abandon.signal,rate=+o.rate||1;
    /* la première phrase part seule, la suite se prépare pendant qu'elle est dite */
    const P=String(texte).replace(/\s+/g,' ').trim().match(/[^.!?…]+[.!?…]*\s*/g)||[texte];let un=P.shift();while(P.length&&un.length<40)un+=P.shift();const L=[un.trim(),P.join('').trim()].filter(Boolean);
    const F=L.map((t,i)=>audio(t,rate,sg,i?L[0]:''));F.forEach(f=>f.catch(()=>{}));let quand=0;const fins=[];
    for(const f of F){const a=await f;if(no!==jeu)throw erreur('stopped','remplacé');
      if(ctx.state!=='running'){await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,700))]);if(ctx.state!=='running')throw erreur('no_gesture','son bloqué')}
      session('playback');const s=ctx.createBufferSource();s.buffer=a;s.connect(ana);srcs.add(s);quand=Math.max(quand,ctx.currentTime+.03);s.start(quand);quand+=a.duration+.12;fins.push(new Promise(r=>s.onended=()=>{srcs.delete(s);r()}))}
    await Promise.race([Promise.all(fins),new Promise(r=>fin=r)]);session('auto');if(no!==jeu)throw erreur('stopped','arrêt');return{playedMs:0}},
  async stop(){jeu++;arret()},onSound(){},onState(){},
  niveau(){if(!srcs.size||!ana)return 0;ana.getByteTimeDomainData(buf);return Math.min(.22,buf.reduce((a,v)=>a+Math.abs(v-128),0)/256/128*1.6)}};
function arret(){abandon?.abort();srcs.forEach(s=>{try{s.onended=null;s.stop()}catch{}});srcs.clear();fin?.();fin=null}
window.claude={use:async n=>({db,sample,tts})[n]??null};
/* ---------- installation, sauvegarde ---------- */
const TOUT=['menu','courses','stock','recettes','taches','memoire','agenda','notes','favoris','reglages','profils'];
window.ALFRED={reveil,lire,ecrire,cles,conso,foyer:()=>lire('foyer',null),
  exporter:()=>JSON.stringify({alfred:1,foyer:lire('foyer',null),voix:cles().voix,donnees:Object.fromEntries(TOUT.map(c=>[c,coll(c)]))},null,1),
  importer(t){const j=JSON.parse(t);if(j.alfred!==1||!j.donnees)throw Error('Ce fichier n’est pas une sauvegarde d’Alfred');if(j.foyer)ecrire('foyer',{...j.foyer,...Object.fromEntries(Object.entries(lire('foyer',{})).filter(([,v])=>v))});if(j.voix)ecrire('cles',{...cles(),voix:j.voix});/* on complète sans effacer : pratique entre deux téléphones */
    for(const c of TOUT)if(j.donnees[c]){const ici=coll(c),la=j.donnees[c];for(const id in la)if(!(c==='profils'&&ici[id]?.t>(la[id]?.t||0)))ici[id]=la[id];localStorage.setItem(COL+c,JSON.stringify(ici))}},
  async testVoix(){reveil();await tts.speak('Alfred, à votre service.')},
  async testClaude(){const r=await sample('Réponds uniquement : prêt');return r.text}};
navigator.storage?.persist?.().catch(()=>{});
})();
