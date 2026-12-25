/* ROLL CALL - every sound is made here from sums and noise while the game loads; there are no recordings in this file */
const SYN=SR=>{
const R=RNG(4141);
const B=s=>new Float32Array(Math.ceil(s*SR)),N=()=>R()*2-1;
const white=s=>{const b=B(s);for(let i=0;i<b.length;i++)b[i]=N();return b;};
const pink=s=>{const b=B(s);let a=0,c=0,d=0;for(let i=0;i<b.length;i++){const w=N();a=.99765*a+w*.0990460;c=.96300*c+w*.2965164;d=.57000*d+w*1.0526913;b[i]=(a+c+d+w*.1848)*.22;}return b;};
/* filter that can be swept while it runs: m 0 low, 1 band, 2 high */
const flt=(x,f,q,m)=>{let a=0,b=0;const fn=typeof f==='function',n=x.length;let g=0,k=1/q,a1=0,a2=0,a3=0;const o=new Float32Array(n);for(let i=0;i<n;i++){if(i===0||(fn&&(i&31)===0)){const F=clamp(fn?f(i/SR):f,18,SR*.46);g=Math.tan(PI*F/SR);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2;}const v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;o[i]=m===0?v2:m===1?v1*k:x[i]-k*v1-v2;}return o;};
const lp=(x,f,q=.7)=>flt(x,f,q,0),bp=(x,f,q=2)=>flt(x,f,q,1),hp=(x,f,q=.7)=>flt(x,f,q,2);
/* lays y onto x starting at t seconds */
const lay=(x,y,t=0,g=1)=>{const o=Math.round(t*SR),n=Math.min(y.length,x.length-o);for(let i=Math.max(0,-o);i<n;i++)x[i+o]+=y[i]*g;return x;};
const env=(x,f)=>{for(let i=0;i<x.length;i++)x[i]*=f(i/SR);return x;};
const dec=(a,d)=>t=>t<a?t/a:Math.exp(-(t-a)/d);
const pts=P=>t=>{if(t<=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(t<P[i][0]){const k=(t-P[i-1][0])/(P[i][0]-P[i-1][0]);return P[i-1][1]+(P[i][1]-P[i-1][1])*k;}return P[P.length-1][1];};
const drive=(x,g)=>{const k=1/Math.tanh(g);for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*g)*k;return x;};
const norm=(x,p=.9)=>{let m=1e-9;for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);if(a>m)m=a;}const k=p/m;for(let i=0;i<x.length;i++)x[i]*=k;return x;};
const fade=(x,a=.002,b=.02)=>{const n=x.length,p=Math.min(n,a*SR|0),q=Math.min(n,b*SR|0);for(let i=0;i<p;i++)x[i]*=i/p;for(let i=0;i<q;i++)x[n-1-i]*=i/q;return x;};
const rev=x=>Float32Array.from(x).reverse();
/* struck things: each f rings for d seconds */
const ring=(x,t,f,d,a)=>{const o=t*SR|0;if(o>=x.length||f>SR*.47)return x;const w=TAU*f/SR,r=Math.exp(-1/(d*SR)),c=2*r*Math.cos(w),n=Math.min(x.length-o,Math.ceil(d*SR*7));let y1=0,y2=-Math.sin(w)*a/r;/* starts at 0 */y2=0;let y=0;y1=Math.sin(w)*a;for(let i=0;i<n;i++){x[i+o]+=y;const nx=c*y1-r*r*y2;y2=y1;y=y1;y1=nx;}return x;};
const modes=(x,t,F,d,a,sp=.04)=>{F.forEach((f,i)=>ring(x,t,f*(1+N()*sp),d*(1+N()*.3)/(1+i*.35),a*(.5+R()*.8)/(1+i*.28)));return x;};
const thump=(x,t,f0,f1,d,a)=>{const o=t*SR|0;let p=0;const n=Math.min(x.length-o,d*SR*6|0);for(let i=0;i<n;i++){const s=i/SR,f=f1+(f0-f1)*Math.exp(-s/(d*.35));p+=TAU*f/SR;x[i+o]+=Math.sin(p)*a*Math.min(1,s/.002)*Math.exp(-s/d);}return x;};
const puff=(x,t,f,q,d,a,at=.002)=>lay(x,env(bp(white(d*6+at),f,q),dec(at,d)),t,a);
/* sharp grains, like grit under a boot */
const grit=(x,t,l,n,f0,f1,a)=>{for(let i=0;i<n;i++){const k=R();ring(x,t+k*l,R.r(f0,f1),R.r(.0008,.004),a*R()*(1-k*.7));}return x;};
/* stick and slip: doors, valves, straining metal */
const creak=(l,rate,F,d,a=1,jit=.35)=>{const x=B(l+d*3);let t=0;while(t<l){const u=t/l;modes(x,t,F,d,a*(.4+R()*.6)*Math.pow(Math.max(0,Math.sin(Math.min(1,u*1.15)*PI)),.6),.012);t+=(1/rate(u))*(1+N()*jit);}return x;};
const saw=(f,s,n)=>{const x=B(s);let p=R();for(let i=0;i<x.length;i++){const F=typeof f==='function'?f(i/SR):f;p+=F/SR;p-=Math.floor(p);const dt=F/SR;let v=2*p-1;if(p<dt){const q=p/dt;v-=q+q-q*q-1;}else if(p>1-dt){const q=(p-1)/dt;v-=q*q+q+q+1;}x[i]=v;}return x;};
const add=(...L)=>{const n=Math.max(...L.map(a=>a.length)),o=new Float32Array(n);for(const a of L)for(let i=0;i<a.length;i++)o[i]+=a[i];return o;};
const gain=(x,g)=>{for(let i=0;i<x.length;i++)x[i]*=g;return x;};
/* makes the end run into the beginning */
const loop=(x,c)=>{const k=c*SR|0,n=x.length-k,o=x.slice(0,n);for(let i=0;i<k;i++){const t=i/k;o[i]=x[i]*Math.sqrt(t)+x[n+i]*Math.sqrt(1-t);}return o;};

/* ---- a small talking machine: letters to mouth shapes. Heard through a radio or a horn it is nearly a voice ---- */
const VW={a:[730,1200,2500],e:[540,1850,2520],i:[400,2000,2600],o:[560,920,2450],u:[620,1180,2400],ee:[290,2280,3000],oo:[320,880,2250],er:[480,1330,1700],ai:[480,2050,2650],ow:[680,1050,2500],y:[300,2200,2900]};
const LQ={l:[360,1100,2600],r:[330,1150,1550],w:[300,650,2200],m:[250,1050,2200],n:[270,1550,2400],ng:[280,1900,2500],v:[260,1150,2300],z:[280,1600,2500],dh:[280,1350,2500],b:[220,850,2200],d:[240,1700,2600],g:[240,2000,2500],j:[260,1900,2600]};
const FR={s:[5600,1.4,.75],sh:[2700,1.6,.8],f:[4200,.7,.30],th:[4800,.7,.26],h:[1300,.8,.34],k:[2100,2.2,.8],t:[4300,1.3,.8],p:[1000,1,.6],ch:[3000,1.6,.85],x:[4600,1.4,.7],c:[2100,2.2,.8]};
const spell=w=>{w=w.toLowerCase().replace(/[^a-z]/g,'');const o=[];for(let i=0;i<w.length;){const a=w[i],b=w.substr(i,2);if(b==='th'){o.push(i===0&&w.length<5?['c','dh']:['f','th']);i+=2;continue;}if(b==='sh'||b==='ch'){o.push(['f',b]);i+=2;continue;}if(b==='ng'){o.push(['c','ng']);i+=2;continue;}if(b==='ph'){o.push(['f','f']);i+=2;continue;}if(b==='ck'||b==='qu'){o.push(['s','k']);if(b==='qu')o.push(['c','w']);i+=2;continue;}if(b==='wh'){o.push(['c','w']);i+=2;continue;}if(b==='gh'){i+=2;continue;}
 if(b==='ee'||b==='ea'||b==='ie'){o.push(['v','ee',1.3]);i+=2;continue;}if(b==='oo'){o.push(['v','oo',1.3]);i+=2;continue;}if(b==='ou'||b==='ow'){o.push(['v','ow',.8],['v','oo',.6]);i+=2;continue;}if(b==='ai'||b==='ay'||b==='ei'||b==='ey'){o.push(['v','ai',.8],['v','ee',.6]);i+=2;continue;}if((b==='er'||b==='ir'||b==='ur'||b==='or'||b==='ar')&&!'aeiou'.includes(w[i+2]||'x')){if(b==='or'||b==='ar')o.push(['v',b[0],1]);o.push(['v','er',.9]);i+=2;continue;}
 if('aeiou'.includes(a)){if(a==='e'&&i===w.length-1&&w.length>2){i++;continue;}const lg=w[i+2]==='e'&&i+3===w.length;if(lg&&a==='i'){o.push(['v','a',.8],['v','ee',.6]);}else if(lg&&a==='a'){o.push(['v','ai',.8],['v','ee',.6]);}else if(lg&&a==='o'){o.push(['v','o',.9],['v','oo',.6]);}else o.push(['v',a,1]);i++;continue;}
 if(a==='y'){o.push(i===0?['c','ee']:['v','ee',1]);i++;continue;}if('lrwmnvzj'.includes(a)){o.push(['c',a]);i++;if(w[i]===a)i++;continue;}if('bdg'.includes(a)){o.push(['b',a]);i++;if(w[i]===a)i++;continue;}if('ktpcx'.includes(a)){o.push(['s',a]);i++;if(w[i]===a)i++;continue;}if('sfh'.includes(a)){o.push(['f',a]);i++;if(w[i]===a)i++;continue;}i++;}return o;};
/* o: f0 pitch, sp speed, br breath 0..1 (1 = whisper), size of throat (1 = grown man), fall, rough */
function speak(text,o={}){const f0=o.f0||105,sp=o.sp||1,br=o.br===undefined?.08:o.br,sz=o.size||1,ro=o.rough||0;const K=[];let t=.04;const key=(F,av,an,fr,d)=>{K.push([t,F,av,an,fr]);t+=d/sp;};let last=[500,1500,2500];const acc=[];
 for(const raw of text.split(/\s+/)){if(!raw)continue;const ph=spell(raw);let st=0;for(const [c,k,l=1] of ph){if(c==='v'){const F=VW[k];if(!st){acc.push(t);st=1;}key(F,1,0,null,.045);key(F,1,0,null,.085*l);last=F;}else if(c==='c'){const F=LQ[k];key(F,.55,k==='z'||k==='v'?.12:0,k==='z'?FR.s:null,.06);last=F;}else if(c==='b'){key(LQ[k],.10,0,null,.045);key(LQ[k],.5,.35,FR.k,.016);}else if(c==='s'){key(last,0,0,null,.055);key(last,0,1,FR[k]||FR.t,.028);key(last,.15,.25,FR.h,.018);if(k==='x')key(last,0,.8,FR.s,.07);}else{key(last,0,.2,FR[k],.03);key(last,0,1,FR[k],k==='h'?.045:.085);}}
  const pz=/[.!?]$/.test(raw)?.34:/,$/.test(raw)?.20:.035;key(last,0,0,null,.05);if(pz>.1)key(last,0,0,null,pz);}
 t+=.1;const n=Math.ceil(t*SR),x=new Float32Array(n);const st=[[0,0],[0,0],[0,0],[0,0]],fs=[0,0];let ki=0,ph=0,jt=0,rg=1;const g=[0,0,0,0],kq=[0,0,0,0],A=[0,0,0,0];let F=[500,1500,2500],av=0,an=0,fr=[2000,1,0],fg=0,fk=1,fa=0,f=f0,lpS=0,ga=0;
 for(let i=0;i<n;i++){if((i&63)===0){const T=i/SR;while(ki<K.length-1&&K[ki+1][0]<=T)ki++;const a=K[ki],b=K[Math.min(K.length-1,ki+1)],u=b===a?0:sat((T-a[0])/(b[0]-a[0]));const w=u*u*(3-2*u);F=[mix(a[1][0],b[1][0],w),mix(a[1][1],b[1][1],w),mix(a[1][2],b[1][2],w)];av=mix(a[2],b[2],w);an=mix(a[3],b[3],w);const q=a[4]||b[4];if(q)fr=q;let ac=0;for(const s of acc){const d=T-s;if(d>-.05&&d<.35)ac=Math.max(ac,Math.exp(-Math.pow((d-.06)/.10,2)));}f=f0*(1.10-(o.fall===undefined?.22:o.fall)*T/t+.13*ac+.02*Math.sin(T*5.1));
   for(let k=0;k<4;k++){const c=(k<3?F[k]:3500)/sz;g[k]=Math.tan(PI*Math.min(c,SR*.45)/SR);kq[k]=1/[7,10,12,12][k];A[k]=1/(1+g[k]*(g[k]+kq[k]));}fg=Math.tan(PI*Math.min(fr[0]/Math.sqrt(sz),SR*.45)/SR);fk=1/fr[1];fa=1/(1+fg*(fg+fk));}
  const dt=f*jtr()/SR;ph+=dt;if(ph>=1){ph-=1;rg=1-ro*R()*.8;jt=1+N()*(.012+ro*.10);}
  /* throat: opens slowly, shuts fast */
  let s=ph<.42?.5-.5*Math.cos(PI*ph/.42):ph<.60?Math.cos(PI*.5*(ph-.42)/.18):0;const e=s-ga;ga=s;const w=N();let v=(e*SR/f*.030*rg*(1-br)+w*(br*.55+.03)*(br>.9?1:.4+.6*s))*av;
  let y=0;for(let k=0;k<4;k++){const S=st[k],v3=v-S[1],v1=A[k]*(S[0]+g[k]*v3),v2=S[1]+g[k]*v1;S[0]=2*v1-S[0];S[1]=2*v2-S[1];y+=v1*kq[k]*[1,.62,.36,.18][k]*(k&1?-1:1);}
  {const v3=w-fs[1],v1=fa*(fs[0]+fg*v3),v2=fs[1]+fg*v1;fs[0]=2*v1-fs[0];fs[1]=2*v2-fs[1];y+=v1*fk*fr[2]*an*.16;}x[i]=y;}
 function jtr(){return jt||1;}return norm(x,.8);}
const radio=(x,k=1)=>{let y=hp(lp(x,2700,.8),420,.9);y=drive(gain(y,2.2+k*2),1.6);const n=bp(white(x.length/SR),1900,.6);let drop=1,g=1;for(let i=0;i<y.length;i++){if((i&1023)===0&&R.c(.10*k))drop=drop===1?R.r(.0,.45):1;g+=(drop-g)*.01;y[i]=y[i]*g*.55+n[i]*(.020+.05*k*(1-g*.6));}return norm(lp(hp(y,350),3000),.6);};
const horn=(x,l=.6)=>{let y=hp(lp(x,3400,.8),380,.9);y=add(y,gain(bp(x,820,4),.9),gain(bp(x,1650,5),.6));y=drive(gain(norm(y,1),2.6),1.4);const o=B(y.length/SR+l);lay(o,y,0,.8);lay(o,lp(y,1900),.13,.32);lay(o,lp(y,1300),.29,.18);lay(o,lp(y,900),.46,.10);return norm(o,.75);};
/* a bugle that has been left in the damp: [note number, start, length] */
const bugle=(Q,o={})=>{const L=Math.max(...Q.map(q=>q[1]+q[2]))+.8,x=B(L);for(const [n,s,l] of Q){const f=440*Math.pow(2,(n-69)/12)*(1+N()*(o.off||.006)),K=B(l+.3);const ph=[];for(let k=0;k<12;k++)ph.push(R()*TAU);let p=0;for(let i=0;i<K.length;i++){const t=i/SR,e=Math.min(1,t/.07)*(t>l?Math.exp(-(t-l)/.07):1)*(.82+.18*Math.exp(-t*3)),v=f*(1-.035*Math.exp(-t/.03))*(1+.004*Math.sin(t*29)*sat(t*2-.4)+(o.wow||0)*Math.sin((s+t)*2.3)+(o.wow||0)*.6*Math.sin((s+t)*5.9));p+=TAU*v/SR;let y=0;for(let k=1;k<=12;k++)y+=Math.sin(p*k+ph[k-1])*Math.pow(k,-.35)*Math.exp(-k*(.62-.40*e));K[i]=y*e*.3;}lay(x,K,s);}return x;};
return {SR,R,B,N,white,pink,lp,bp,hp,flt,lay,env,dec,pts,drive,norm,fade,rev,ring,modes,thump,puff,grit,creak,saw,add,gain,loop,speak,radio,horn,bugle};
};
/* SY for most sounds, SL for the low, slow ones that need no top end */
const SY=SYN(32000),SL=SYN(12000);
