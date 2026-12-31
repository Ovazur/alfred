/* Le visage d'Alfred : 9 bouches et 6 mines fondues en direct. Un maillage aligne les lèvres d'une image à l'autre, sans fondu fantôme. */
window.VISAGE=(()=>{
const VOY='aeiouyàâäéèêëîïôöùûüœæ';
const T=980,D=window.VISAGE_D,cv=document.createElement('canvas');cv.width=cv.height=T;
const o={pret:false,canvas:cv,dessine(){},phonemes,instant};
const gl=D&&cv.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false,alpha:true});if(!gl)return o;
const oct=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),M=new Uint16Array(oct(D.m).buffer),NF=D.formes.length,LI=D.bandes*4,CO=D.cols,NS=LI*CO;
const MV=`attribute vec2 p;attribute vec4 a,b;attribute vec2 k;uniform float s;varying vec4 va,vb;varying vec2 vk;void main(){va=a;vb=b;vk=k;gl_Position=vec4((p-vec2(235.,345.))/490.-1.,0.,1.);}`;
const MF=`precision highp float;uniform sampler2D t0,t1;uniform vec4 w,cx,cy;varying vec4 va,vb;varying vec2 vk;
vec3 mine(vec2 q,float x,float y){return x<-.5?texture2D(t0,(q-vec2(235.,345.))/980.).rgb:texture2D(t1,(vec2(x,y)+clamp(q-vec2(500.,870.),vec2(.6),vec2(449.4,274.4)))/vec2(1800.,1170.)).rgb;}
void main(){vec4 z=w;z*=vk.x>.5?step(-.5,cx):vec4(1.);float n=dot(z,vec4(1.));if(n<.001)discard;z/=n;
 vec3 c=mine(va.xy,cx.x,cy.x)*z.x+mine(va.zw,cx.y,cy.y)*z.y+mine(vb.xy,cx.z,cy.z)*z.z+mine(vb.zw,cx.w,cy.w)*z.w;gl_FragColor=vec4(c,vk.y);}`;
const FV='attribute vec2 p;varying vec2 v;uniform float fl;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5*fl)*980.;gl_Position=vec4(p,0.,1.);}';
const FF=`precision highp float;varying vec2 v;uniform sampler2D t0,t1,t2,t4;uniform float e0,e1,et,b,ti,tu,re;
vec2 flux(vec2 q,float e){if(e<-.5||e>4.5)return vec2(0.);vec2 g=clamp((q-vec2(500.,560.))/vec2(450.,310.),0.,1.);vec2 uv=vec2(.5+g.x*45.,.5+g.y*31.+32.*e)/vec2(46.,160.);return(texture2D(t2,uv).rg*255.-128.)/4.;}
vec3 haut(vec2 q,float e){if(e<-.5)return texture2D(t0,(q-vec2(235.,345.))/980.).rgb;vec2 c=vec2(mod(e,4.)*450.,550.+floor(e/4.)*310.);return texture2D(t1,(c+clamp(q-vec2(500.,560.),vec2(.6),vec2(449.4,309.4)))/vec2(1800.,1170.)).rgb;}
void oeil(vec2 p,float cx,inout vec3 c){float u=(p.x-cx)/47.;if(abs(u)>1.||p.y<738.||p.y>822.)return;float q=min(1.,u*u*1.15),h=752.+34.*q,f=798.-5.*q,pli=min(h-2.,742.+40.*q),lid=mix(h,f,b),bord=1.-smoothstep(.84,1.,abs(u));
 float y=p.y<lid?mix(pli,f,clamp((p.y-pli)/max(1.,lid-pli),0.,1.)):f+(p.y-lid);if(p.y<pli)y=p.y;vec3 k=haut(vec2(p.x,y),5.);
 float al=p.y<lid?smoothstep(pli-6.,pli+1.,p.y):0.;c=mix(c,k,al*bord*smoothstep(0.,.12,b));
 if(p.y>=lid){float d=p.y-lid;vec3 m=min(c,k);c=mix(c,mix(m,k,smoothstep(.75,1.,b)),bord*(1.-smoothstep(9.,20.,d))*smoothstep(.02,.2,b));}}
void main(){vec2 p=v;float tete=1.-smoothstep(700.,900.,p.y);vec2 n=vec2(490.,790.),q=p-n;float a=ti*tete,ca=cos(a),sa=sin(a);p=n+vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y);
 vec2 r=(p-vec2(490.,480.))/vec2(270.,330.);p.x-=tu*tete*max(0.,1.-dot(r,r));p.y+=re*(1.-smoothstep(500.,980.,p.y)*.6);p+=vec2(235.,345.);
 vec3 c=haut(p,-1.);
 if(p.x>502.&&p.x<948.&&p.y>562.&&p.y<868.){float m=smoothstep(502.,528.,p.x)*(1.-smoothstep(922.,948.,p.x))*smoothstep(562.,585.,p.y)*(1.-smoothstep(838.,868.,p.y));
  vec3 u=c;if(e0>-.5||e1>-.5){vec2 z=p;for(int i=0;i<3;i++)z=p-mix(flux(z,e0),flux(z,e1),et);u=mix(haut(z+flux(z,e0),e0),haut(z+flux(z,e1),e1),et);}
  if(b>.01){oeil(p,634.,u);oeil(p,818.,u);}c=mix(c,u,m);}
 float al=texture2D(t4,(p-vec2(235.,345.))/980.).r,mv=smoothstep(8.,26.,(c.b-c.r)*255.)*(1.-smoothstep(52.,80.,max(c.r,max(c.g,c.b))*255.));if(p.y<1040.)al*=1.-mv*step(al,.999);gl_FragColor=vec4(c,al);}`;
const prog=(a,b)=>{const P=gl.createProgram();for(const[k,s]of[[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));gl.attachShader(P,x)}gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
  const u={},at={};for(let i=0,n=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);i<n;i++){const x=gl.getActiveUniform(P,i).name;u[x]=gl.getUniformLocation(P,x)}for(let i=0,n=gl.getProgramParameter(P,gl.ACTIVE_ATTRIBUTES);i<n;i++){const x=gl.getActiveAttrib(P,i).name;at[x]=gl.getAttribLocation(P,x)}return{P,u,at}};
let A,B;try{A=prog(MV,MF);B=prog(FV,FF)}catch(e){console.warn('Visage :',e.message);return o}
const tex=(n,src,w,h)=>{gl.activeTexture(gl.TEXTURE0+n);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);src instanceof Image?gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src):gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,src);
  for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
const plein=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,plein);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
/* maillage : position, 4 textures possibles, intérieur de la bouche, fondu au bord */
const S=12,X=new Float32Array(NS*S),vb=gl.createBuffer(),ib=gl.createBuffer(),I=[];
for(let r=0;r<LI-1;r++){if(r%4===3)continue;for(let c=0;c<CO-1;c++){const i=r*CO+c;I.push(i,i+1,i+CO,i+1,i+CO+1,i+CO)}}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);
for(let r=0;r<LI;r++)for(let c=0;c<CO;c++){const i=(r*CO+c)*S,l=Math.floor(r/4)+(r%4)/3,u=c/(CO-1)*10,f=Math.min(1,l,(9-l)*1,u*1.1,(10-u)*1.1);X[i+10]=Math.floor(r/4)===3?1:0;X[i+11]=Math.max(0,Math.min(1,f))}
const G=(f,i)=>{const k=(f*NS+i)*2;return[500+M[k]/64,870+M[k+1]/64]};
const P9=new Float32Array(NF*NS*2);for(let f=0;f<NF;f++)for(let i=0;i<NS;i++){const g=G(f,i);P9[(f*NS+i)*2]=g[0];P9[(f*NS+i)*2+1]=g[1]}
let fb,cible;
const charge=s=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=s});
Promise.all([charge('visage.webp'),charge('visage-mines.webp'),charge('visage-forme.png')]).then(([a,b,f])=>{
  o.t0=tex(0,a);tex(1,b);tex(4,f);tex(2,oct(D.f),46,160);cible=tex(3,null,T,T);fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,cible,0);o.pret=true;o.dessine({})}).catch(()=>{});
cv.addEventListener('webglcontextlost',()=>{o.pret=false});
const IB=3*4*CO;/* début des rangées de l'intérieur */
o.dessine=e=>{if(!o.pret)return;
  /* les trois formes dominantes, le reste est la bouche fermée */
  let F=Object.entries(e.v||{}).map(([k,w])=>[D.formes.indexOf(k),w]).filter(x=>x[0]>0&&x[1]>.004).sort((x,y)=>y[1]-x[1]).slice(0,3);
  let som=F.reduce((s,x)=>s+x[1],0);if(som>1){F=F.map(x=>[x[0],x[1]/som]);som=1}
  const L=[[0,1-som],...F];while(L.length<4)L.push([0,0]);
  for(let i=0;i<NS;i++){let x=0,y=0;const j=i*S;for(let n=0;n<4;n++){const k=(L[n][0]*NS+i)*2,w=L[n][1];x+=P9[k]*w;y+=P9[k+1]*w;X[j+2+n*2]=P9[k];X[j+3+n*2]=P9[k+1]}X[j]=x;X[j+1]=y}
  /* dans la bouche, les dents du haut gardent leur taille : c'est la lèvre qui les découvre */
  for(let c=0;c<CO;c++){const h=12*CO+c,b=15*CO+c,ouv=X[b*S+1]-X[h*S+1];for(let n=1;n<4;n++){const k=L[n][0]*NS*2,y0=P9[k+h*2+1],g=P9[k+b*2+1]-y0,s=g>.1?Math.min(1,ouv/g):1;for(let r=13;r<16;r++)X[(r*CO+c)*S+3+n*2]=y0+(r-12)/3*g*s}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,T,T);gl.disable(gl.BLEND);
  gl.useProgram(B.P);gl.bindBuffer(gl.ARRAY_BUFFER,plein);for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);gl.enableVertexAttribArray(B.at.p);gl.vertexAttribPointer(B.at.p,2,gl.FLOAT,false,0,0);
  const U=B.u;gl.uniform1i(U.t0,0);gl.uniform1i(U.t1,1);gl.uniform1i(U.t2,2);gl.uniform1i(U.t4,4);gl.uniform1f(U.fl,-1);for(const k of['b','ti','tu','re','et'])gl.uniform1f(U[k],0);gl.uniform1f(U.e0,-1);gl.uniform1f(U.e1,-1);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(A.P);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,X,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  for(const[k,n,d]of[['p',2,0],['a',4,2],['b',4,6],['k',2,10]]){gl.enableVertexAttribArray(A.at[k]);gl.vertexAttribPointer(A.at[k],n,gl.FLOAT,false,S*4,d*4)}
  gl.uniform1i(A.u.t0,0);gl.uniform1i(A.u.t1,1);gl.uniform4f(A.u.w,...L.map(x=>x[1]));gl.uniform4f(A.u.cx,...L.map(x=>x[0]?((x[0]-1)%4)*450:-1));gl.uniform4f(A.u.cy,...L.map(x=>x[0]?Math.floor((x[0]-1)/4)*275:0));
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);if(som>.004)gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(B.P);gl.bindBuffer(gl.ARRAY_BUFFER,plein);for(const k of['p','a','b','k'])gl.disableVertexAttribArray(A.at[k]);gl.enableVertexAttribArray(B.at.p);gl.vertexAttribPointer(B.at.p,2,gl.FLOAT,false,0,0);
  gl.uniform1i(U.t0,3);gl.uniform1f(U.fl,1);for(const k of['b','ti','tu','re','et'])gl.uniform1f(U[k],e[k]||0);const m=n=>D.mines.indexOf(n);gl.uniform1f(U.e0,m(e.mine0));gl.uniform1f(U.e1,m(e.mine1));gl.drawArrays(gl.TRIANGLES,0,3)};

/* ---------- du texte aux formes de bouche (français) ---------- */
function phonemes(txt,deb,fin){
  const s=txt.map(c=>c.toLowerCase()).join(''),n=txt.length,E=[],est=(i,x)=>i<n&&x.includes(s[i])&&s[i]!=='',voy=i=>est(i,VOY),fmot=i=>i>=n||!/[a-zà-ÿœ0-9]/.test(s[i]);
  const add=(i,l,f,a)=>{const d=deb[i],g=fin[Math.min(n-1,i+l-1)];E.push({t:(d+g)/2,d,f:g,s:f,a})};
  for(let i=0;i<n;){const c=s[i],r=s.slice(i,i+4),p=(x)=>r.startsWith(x);let l=1;
    if(fmot(i)){let j=i;while(j<n&&fmot(j))j++;const g=fin[j-1]-deb[i];if(g>.16||/[.,;:!?…]/.test(s.slice(i,j)))E.push({t:(deb[i]+fin[j-1])/2,d:deb[i],f:fin[j-1],s:'',a:0});i=j;continue}
    if(p('eau')){l=3;add(i,l,'oh',.8)}else if(p('au')){l=2;add(i,l,'oh',.8)}else if(p('oeu')||p('œu')||p('eu')){l=p('oeu')?3:2;add(i,l,'oh',.55)}
    else if(p('ou')||p('où')||p('oû')){l=2;add(i,l,'ou',.95)}else if(p('oi')||p('oî')||p('oy')){l=2;add(i,1,'ou',.6);add(i+1,1,'ah',.7)}
    else if((p('on')||p('om'))&&!voy(i+2)&&!est(i+2,'nm')){l=2;add(i,l,'oh',.75)}
    else if(/^(an|am|en|em)/.test(r)&&!voy(i+2)&&!est(i+2,'nm')&&!(p('ent')&&fmot(i+3)&&i>2&&!est(i-1,'mi'))){l=2;add(i,l,'ah',.55)}
    else if(/^(ain|ein|aim)/.test(r)&&!voy(i+3)){l=3;add(i,l,'ee',.5)}else if(/^(in|im|un|yn|ym)/.test(r)&&!voy(i+2)&&!est(i+2,'nm')){l=2;add(i,l,'ee',.45)}
    else if(p('ent')&&fmot(i+3)){l=3}
    else if(p('ai')||p('ei')||p('aî')){l=2;add(i,l,'ee',.6)}else if(/^(er|ez|et)/.test(r)&&fmot(i+2)){l=2;add(i,l,'ee',.6)}
    else if(p('es')&&fmot(i+2)){l=2;if(i>1&&!fmot(i-2))0;else add(i,l,'ee',.45)}
    else if(p('ch')||p('sh')){l=2;add(i,l,'ch',.9)}else if(c==='j'||(c==='g'&&est(i+1,'eiéèêy'))){add(i,1,'ch',.8)}
    else if(p('ph')){l=2;add(i,l,'fv',.9)}else if(c==='f'||c==='v'||c==='w'){add(i,1,'fv',.95);if(s[i+1]===c)l=2}
    else if(p('gn')){l=2;add(i,l,'l',.35)}else if(p('ill')&&i>0&&voy(i-1)){l=3;add(i,l,'ee',.45)}
    else if(p('qu')){l=2;add(i,l,'ah',.22)}else if(c==='g'&&s[i+1]==='u'&&voy(i+2)){l=2;add(i,l,'ah',.22)}
    else if(est(i,'bpm')){if(s[i+1]===c)l=2;if(!(c==='p'&&fmot(i+1)))add(i,l,'',1)}
    else if(est(i,'tdsxz')&&fmot(i+1)&&i>0&&!fmot(i-1)){}
    else if(est(i,'ltdn')){if(s[i+1]===c)l=2;add(i,l,'l',.5)}
    else if(est(i,'szxçc')&&(c!=='c'||est(i+1,'eiéèêy'))){if(s[i+1]===c)l=2;add(i,l,'ee',.38)}
    else if(est(i,'kcgrq')){add(i,1,'ah',.25)}
    else if(est(i,'aàâæ'))add(i,1,'ah',.9);else if(est(i,'oôö'))add(i,1,'oh',.85);else if(est(i,'uùûü'))add(i,1,'ou',.85);else if(est(i,'iîïy'))add(i,1,'ee',.85);else if(est(i,'éèêë'))add(i,1,'ee',.62);
    else if(c==='e'){if(!(fmot(i+1)&&i>1&&!fmot(i-1)&&!fmot(i-2)))add(i,1,'oh',.35)}
    else if(/\d/.test(c)){const g=Math.max(1,Math.round((fin[i]-deb[i])/.13)),q=['ah','ee','oh','l'];for(let k=0;k<g;k++){const d=deb[i]+(fin[i]-deb[i])*k/g,f=deb[i]+(fin[i]-deb[i])*(k+1)/g;E.push({t:(d+f)/2,d,f,s:q[(+c+k)%4],a:.6})}}
    i+=l}
  return E}
/* mélange au temps t : chaque forme glisse vers la suivante, les lèvres se ferment vraiment sur m, b, p */
function instant(E,t){if(!E?.length)return{};let i=0,j=E.length-1;if(t<=E[0].t-.12||t>=E[j].t+.16)return{};
  while(i<j){const m=(i+j+1)>>1;E[m].t<=t?i=m:j=m-1}
  const a=E[i],b=E[i+1],v={};if(t<a.t){const k=Math.max(0,1-(a.t-t)/.12);if(a.s)v[a.s]=a.a*k;return v}
  if(!b){const k=Math.max(0,1-(t-a.t)/.16);if(a.s)v[a.s]=a.a*k;return v}
  let k=(t-a.t)/Math.max(.02,b.t-a.t);if(b.t-a.t>.3){const f=Math.min(1,Math.max(0,(t-a.t-.1)/(b.t-a.t-.2)));k=f}k=k*k*(3-2*k);
  if(a.s)v[a.s]=(v[a.s]||0)+a.a*(1-k);if(b.s)v[b.s]=(v[b.s]||0)+b.a*k;return v}
return o})();
