/* ROLL CALL - sculpts Nive's body out of simple solids and saves it, thinned out and packed, as src/rollcall/nive-mesh.js
   Run it again after changing a shape:  node tools/make-nive.js [part ...]
   He stands facing +Z with his left hand towards +X, 1 unit = 1 metre. */
const {Worker,isMainThread,workerData,parentPort}=require('worker_threads'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const {hypot,min,max,abs,sin,cos,PI,floor,sqrt,exp,atan2}=Math;
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);};
/* ---- skeleton: name, parent, joint ---- */
const B=[],BI={};const bone=(n,p,x,y,z)=>{BI[n]=B.length;B.push({n,p:p===null?-1:BI[p],j:[x,y,z]});};
bone('hips',null,0,1.30,0);bone('sp1','hips',0,1.42,-.005);bone('sp2','sp1',0,1.60,-.02);bone('chest','sp2',0,1.78,-.03);bone('nk1','chest',0,2.00,-.025);bone('nk2','nk1',0,2.10,0);bone('head','nk2',0,2.20,.025);bone('jaw','head',0,2.262,.022);
const FG=[['a',.330,.668,.058,.327,.560,.078,.322,.440,.082,.0095],['b',.350,.655,.030,.351,.535,.040,.350,.400,.040,.0100],['c',.362,.662,.000,.366,.550,.000,.367,.425,-.002,.0092],['d',.366,.678,-.030,.373,.590,-.037,.376,.490,-.042,.0082]];
const TH=[.318,.755,.052,.292,.690,.092,.280,.600,.112];
for(const s of ['L','R']){const k=s==='L'?1:-1;bone('cl'+s,'chest',.06*k,1.93,-.02);bone('ua'+s,'cl'+s,.225*k,1.925,-.03);bone('fa'+s,'ua'+s,.300*k,1.39,-.045);bone('hd'+s,'fa'+s,.345*k,.80,.010);for(const f of FG){bone('f'+f[0]+'1'+s,'hd'+s,f[1]*k,f[2],f[3]);bone('f'+f[0]+'2'+s,'f'+f[0]+'1'+s,f[4]*k,f[5],f[6]);}bone('t1'+s,'hd'+s,TH[0]*k,TH[1],TH[2]);bone('t2'+s,'t1'+s,TH[3]*k,TH[4],TH[5]);}
for(const s of ['L','R']){const k=s==='L'?1:-1;bone('th'+s,'hips',.105*k,1.24,0);bone('sh'+s,'th'+s,.115*k,.68,.012);bone('ft'+s,'sh'+s,.120*k,.10,-.012);}
/* six chains that carry the skirt of the coat, going round from the front left */
const CA=[.42,1.45,2.62,-2.62,-1.45,-.42];CA.forEach((a,i)=>{bone('c'+i+'a','hips',sin(a)*.17,1.24,cos(a)*.13);bone('c'+i+'b','c'+i+'a',sin(a)*.25,.80,cos(a)*.20);});
/* the other arms */
const XA=[[.16,1.80,-.10,1],[-.16,1.80,-.10,-1],[.13,1.58,-.10,1],[-.13,1.58,-.10,-1]];XA.forEach((a,i)=>{const k=a[3];bone('x'+i+'u','chest',a[0],a[1],a[2]);bone('x'+i+'f','x'+i+'u',a[0]+.10*k,a[1]-.56,a[2]-.04);bone('x'+i+'h','x'+i+'f',a[0]+.14*k,a[1]-1.18,a[2]+.02);});
bone('tgA','chest',.05,1.80,.12);bone('tgB','hips',-.15,1.44,.10);
const J=n=>B[BI[n]].j;
/* he is sculpted with his arms held away from the coat, or cloth and sleeve would grow together. JH: joints with the arms hanging */
const AR=26*PI/180,PV=[.225,1.925],JH=(()=>{const h=B.map(b=>b.j.slice());for(const b of B)if(/^(fa|hd|f[abcd][12]|t[12])[LR]$/.test(b.n)){const k=b.n.endsWith('L')?1:-1,x=b.j[0]*k-PV[0],y=b.j[1]-PV[1];b.j[0]=k*(PV[0]+x*cos(AR)-y*sin(AR));b.j[1]=PV[1]+x*sin(AR)+y*cos(AR);}return n=>h[BI[n]];})();
const toH=(X,y)=>{const a=X-PV[0],b=y-PV[1];return[PV[0]+a*cos(AR)+b*sin(AR),PV[1]-a*sin(AR)+b*cos(AR)];};
/* ---- solids ---- */
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;},smax=(a,b,k)=>-smin(-a,-b,k);
const cap=(x,y,z,a,b,ra,rb)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=cl((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return hypot(px-bx*h,py-by*h,pz-bz*h)-(ra+(rb-ra)*h);};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k0=hypot(a,b,d),k1=hypot(a/r[0],b/r[1],d/r[2]);return k1<1e-6?-min(r[0],r[1],r[2]):k0*(k0-1)/k1;};
const box=(x,y,z,c,h,r)=>{const a=abs(x-c[0])-h[0]+r,b=abs(y-c[1])-h[1]+r,d=abs(z-c[2])-h[2]+r;return hypot(max(a,0),max(b,0),max(d,0))+min(max(a,b,d),0)-r;};
const hs=(x,y,z)=>{let n=(x*374761393+y*668265263+z*1274126177)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;};
const vn=(x,y,z)=>{const X=floor(x),Y=floor(y),Z=floor(z);let a=x-X,b=y-Y,c=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);const L=(i,j)=>mix(hs(X,Y+i,Z+j),hs(X+1,Y+i,Z+j),a);return mix(mix(L(0,0),L(1,0),b),mix(L(0,1),L(1,1),b),c);};
const fbm=(x,y,z,o=3)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*vn(x,y,z);t+=a;x=x*2.03+7.1;y=y*2.03+3.7;z=z*2.03+1.3;a*=.5;}return s/t-.5;};
/* smooth table: rows of [y, values...] */
const tab=(T,y)=>{if(y<=T[0][0])return T[0].slice(1);const n=T.length;if(y>=T[n-1][0])return T[n-1].slice(1);let i=0;while(T[i+1][0]<y)i++;const a=T[i],b=T[i+1],h=b[0]-a[0],t=(y-a[0])/h,p=T[max(0,i-1)],q=T[min(n-1,i+2)];return a.slice(1).map((v,k)=>{k++;const m0=i>0?(b[k]-p[k])/(b[0]-p[0])*h:(b[k]-a[k]),m1=i<n-2?(q[k]-a[k])/(q[0]-a[0])*h:(b[k]-a[k]),t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1;});};
/* ---- the parts ---- */
const BODY=[[.28,.350,.290,-.015],[.60,.305,.245,-.005],[1.00,.245,.185,.005],[1.30,.197,.142,.005],[1.45,.168,.122,.005],[1.62,.205,.142,-.012],[1.80,.232,.152,-.034],[1.90,.215,.130,-.036],[1.97,.150,.105,-.034],[2.05,.085,.080,-.022]];
const WR=(x,y,z)=>fbm(x*9+3,y*5,z*9,3);
function torso(x,y,z,off){const Y=cl(y,.28,2.05),[rx,rz,cz]=tab(BODY,Y);const th=atan2(x/rx,(z-cz)/rz);let k=0;if(y<1.42){const g=ss(1.42,.5,y);k=g*(.030*sin(th*5+1.1+y*1.3)+.022*sin(th*9-2+y*2.1)+.012*sin(th*15+y*3));}const dr=hypot(x/rx,(z-cz)/rz)-1;return dr*min(rx,rz)*1.04-k-(off||0);}
const SL={sh:[.215,1.915,-.030],el:JH('faL'),wr:[.342,.835,.006]};
function sleeve(x0,y0,z){const [X,y]=toH(abs(x0),y0),s=x0<0?1:0,x=x0<0?-X:X;let d=cap(X,y,z,SL.sh,SL.el,.084,.066);d=smin(d,cap(X,y,z,SL.el,SL.wr,.066,.060),.05);
 const e=hypot(y-SL.el[1],0),u=(y-SL.el[1]);d-=.0085*exp(-e*e/.016)*sin((u+(z+.05)*.8)*70+s*2)*.8;const w=(y-1.86);d-=.005*exp(-w*w/.008)*sin((w-X*.7)*80+s);d-=.010*WR(x+s*4,y*1.6,z);
 /* turned-back cuff, hollow at the end */
 const c=cap(X,y,z,[.330,1.00,-.012],[.344,.795,.008],.071,.080);d=min(d,smax(c,max(.800-y,y-1.00),.014));d=max(d,-cap(X,y,z,[.341,.870,.004],[.348,.74,.014],.050,.062));return d;}
const inPoly=(x,y,P)=>{let d=1e9,s=1;for(let i=0,n=P.length,j=n-1;i<n;j=i++){const a=P[i],b=P[j],ex=b[0]-a[0],ey=b[1]-a[1],wx=x-a[0],wy=y-a[1],h=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1);d=min(d,hypot(wx-ex*h,wy-ey*h));const c1=y>=a[1],c2=y<b[1],c3=ex*wy>ey*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s;}return s*d;};
function collar(x,y,z,open){const t=cl((y-1.955)/.20,0,1),r=mix(.112,.132,t),cz=-.018-.006*t,dx=x,dz=z-cz,rr=hypot(dx,dz*1.02),th=abs(atan2(dx,dz));const top=mix(2.045,2.155,ss(.5,2.2,th))+.006*sin(th*9);let d=abs(rr-r)-.0085;d=max(d,y-top,1.94-y);d=max(d,((open||.42)-th)*.11);return d;}
/* the coat: closed (0), or torn open down the front (1) */
function coat(x,y,z,torn){let t=torso(x,y,z);const up=ss(1.30,1.45,y);t-=.009*WR(x,y,z)*(.4+up);
 let solid=smax(t,1.235-y,.02);let sh=abs(t+.010)-.0098;sh=max(sh,y-1.30);
 const th=atan2(x,z),hem=.33+.045*fbm(th*2.2+9,0,0,3)*2+(torn?.10:0)*fbm(th*5+3,1,0,2)*2;let rip=-1;for(const [a,w,h] of torn?[[.9,.10,.34],[1.9,.12,.46],[2.7,.09,.30],[-1.2,.13,.50],[-2.1,.10,.36],[-2.9,.08,.42],[.45,.08,.30]]:[[1.15,.055,.20],[-2.05,.07,.26],[2.5,.04,.15],[-1.0,.04,.12]]){let q=abs(atan2(sin(th-a),cos(th-a)))-w*(1-(y-hem)/h);rip=max(rip,-q);}
 sh=max(sh,hem-y,rip*.22);
 /* front opening and the slit at the back */
 if(z>0){const w=torn?mix(.13,.05,ss(.4,1.3,y)):mix(.085,-.03,ss(.38,1.16,y));sh=max(sh,w-abs(x-.012));}else{sh=max(sh,mix(.028,-.03,ss(.35,1.02,y))-abs(x));}
 let d=min(solid,sh);
 if(torn){const w=.052+.030*ss(1.2,1.7,y)+.018*fbm(y*9,x>0?3:8,0,2)*2,k=w-abs(x-.01);if(z>-.02){d=smax(d,k,.012);}/* hollow, so his ribs show */const inn=torso(x,y,z)+.020;if(y>1.15)d=max(d,-smax(inn,-(y-1.15),.01));}
 d=smin(d,sleeve(x,y,z),.035);
 /* flaps and seams sit a little proud of the cloth */
 const X=abs(x),front=.02-z;const patch=(P,h,m)=>{d=min(d,smax(smax(torso(x,y,z)-h,inPoly(m?X:x,y,P),.006),front,.004));};
 if(!torn){patch([[.004,2.02],[.040,2.03],[.128,1.86],[.098,1.825],[.115,1.79],[.010,1.545]],.016,1);patch([[-.105,1.66],[-.012,1.56],[-.012,1.47],[-.105,1.47]],.012);patch([[-.112,1.41],[.02,1.41],[.03,1.16],[-.110,1.16]],.012);}
 else patch([[.085,1.99],[.125,1.97],[.158,1.84],[.120,1.80],[.128,1.76],[.080,1.60]],.018,1);
 patch([[.075,1.335],[.165,1.345],[.170,1.285],[.080,1.275]],.015,1);
 /* belt */
 if(!torn||X>.07){let b=smax(torso(x,y,z)-.013,abs(y-1.452)-.030,.006);if(torn)b=max(b,.075-X);d=min(d,b);if(!torn)d=min(d,box(x,y,z,[.0,1.452,.138],[.036,.036,.010],.006));}
 /* shoulder boards */
 {const c=cos(.30),s=sin(.30),px=X-.165,py=y-1.996,ax=px*c-py*s,ay=px*s+py*c;d=min(d,box(ax,ay,z,[0,0,-.030],[.070,.010,.036],.007));}
 d=min(d,collar(x,y,z,torn?.95:.50));return d;}
const coatMat=(x,y,z,n,torn)=>{const X=abs(x);if(X<.205&&abs(y-1.452)<.031&&torso(x,y,z)>.006&&!(torn&&X<.07))return X<.037&&z>.13?'brass':'leather';return 'coat';};
/* one hand: long, dry, all knuckles */
function hand(x,y,z){const W=JH('hdL');let d=cap(x,y,z,[.341,.88,.004],[.345,.785,.010],.0275,.0245);
 for(const f of FG){const k=[f[1],f[2],f[3]];d=smin(d,cap(x,y,z,[mix(W[0],k[0],.25),W[1]-.012,mix(W[2],k[2],.5)],k,.0185,.0150),.016);}
 for(const f of FG){const a=[f[1],f[2],f[3]],b=[f[4],f[5],f[6]],c=[f[7],f[8],f[9]],r=f[10];const m=[mix(b[0],c[0],.52)+.0008,mix(b[1],c[1],.52),mix(b[2],c[2],.52)+.0025];let g=cap(x,y,z,a,b,r*1.10,r*.86);g=smin(g,hypot(x-a[0],y-a[1],z-a[2]-.001)-r*1.42,.012);g=smin(g,hypot(x-b[0]-.0015,y-b[1],z-b[2])-r*1.24,.008);g=smin(g,cap(x,y,z,b,m,r*.86,r*.76),.006);g=smin(g,hypot(x-m[0]-.001,y-m[1],z-m[2])-r*1.05,.007);g=smin(g,cap(x,y,z,m,c,r*.78,r*.62),.005);/* nail */g=smin(g,cap(x,y,z,[mix(m[0],c[0],.75)+r*.35,mix(m[1],c[1],.75),mix(m[2],c[2],.75)],[c[0]+.0015,c[1]-.026,c[2]+.002],r*.50,.0014),.003);d=smin(d,g,.009);
  /* cord on the back of the hand */d=smin(d,cap(x,y,z,[W[0]+.013,W[1]+.01,W[2]*.5+f[3]*.25],[a[0]+r*.95,a[1]+.004,a[2]],.0042,.0036),.008);}
 {const a=[TH[0],TH[1],TH[2]],b=[TH[3],TH[4],TH[5]],c=[TH[6],TH[7],TH[8]];let g=cap(x,y,z,[W[0]-.004,W[1]-.01,W[2]+.012],a,.020,.0160);g=smin(g,cap(x,y,z,a,b,.0135,.0110),.012);g=smin(g,hypot(x-b[0],y-b[1],z-b[2])-.0142,.008);g=smin(g,cap(x,y,z,b,c,.0108,.0078),.006);g=smin(g,cap(x,y,z,[mix(b[0],c[0],.7),mix(b[1],c[1],.7),mix(b[2],c[2],.7)+.005],[c[0]-.002,c[1]-.024,c[2]+.004],.006,.0016),.004);d=smin(d,g,.014);}
 return d-.0016*fbm(x*55,y*22,z*55,3)*2;}
function leg(x,y,z){const H=[.105,1.26,0],K=J('shL'),A=J('ftL');let t=cap(x,y,z,H,K,.092,.066);t=smin(t,cap(x,y,z,K,[.117,.50,.0],.068,.064),.03);t-=.010*sin(y*38+z*9)*exp(-((y-.72)**2)/.02)+.008*WR(x,y,z);t=max(t,.47-y);
 let b=cap(x,y,z,[.116,.50,.0],[.119,.30,-.012],.075,.066);b=smin(b,cap(x,y,z,[.119,.30,-.012],[.120,.11,-.008],.066,.054),.03);b-=.006*sin(y*85+z*20)*exp(-((y-.17)**2)/.004);b=max(b,y-.535);
 let f=ell(x,y,z,[.121,.062,.105],[.056,.052,.155]);f=smin(f,ell(x,y,z,[.120,.075,-.01],[.050,.075,.075]),.04);f=smin(f,ell(x,y,z,[.122,.060,.19],[.052,.046,.070]),.02);b=smin(b,f,.03);let s=smax(ell(x,0,z,[.121,0,.075],[.061,1,.200]),abs(y-.014)-.014,.004);s=min(s,box(x,y,z,[.120,.022,-.045],[.045,.022,.042],.006));b=max(b,.008-y);b=min(b,s,smax(abs(hypot(x-.116,z)-.074)-.007,abs(y-.52)-.016,.006));return min(t,b);}
const legMat=(x,y,z)=>y>.54||(y>.47&&hypot(x-.116,z)<.066)?'trouser':'boot';
/* what is under the mask */
function skull(x,y,z){const X=abs(x);let d=ell(x,y,z,[0,2.365,-.030],[.098,.118,.128]);d=smin(d,ell(x,y,z,[0,2.300,.040],[.078,.070,.070]),.05);d=smin(d,cap(X,y,z,[.055,2.335,.075],[.078,2.300,.030],.022,.018),.025);
 /* eye pits */d=smax(d,-(hypot(X-.036,(y-2.335)*1.1,z-.112)-.027),.012);d=smax(d,-ell(x,y,z,[0,2.288,.118],[.012,.020,.022]),.008);
 /* upper jaw */d=smin(d,ell(x,y,z,[0,2.255,.066],[.052,.034,.052]),.02);
 /* the hollow of the mouth */
 d=smax(d,-ell(x,y,z,[0,2.196,.060],[.044,.040,.066]),.010);
 /* lower jaw, a horseshoe hanging a little open */
 let j=cap(X,y,z,[.074,2.285,.010],[.064,2.185,.034],.0165,.0170);j=smin(j,cap(X,y,z,[.064,2.185,.034],[.030,2.140,.108],.0165,.0170),.02);j=smin(j,cap(x,y,z,[-.030,2.140,.108],[.030,2.140,.108],.0175,.0175),.015);d=smin(d,j,.010);
 /* skin drawn between the jaws */let ck=ell(X,y,z,[.063,2.215,.040],[.0085,.055,.048]);d=smin(d,ck,.012);
 /* throat */d=smin(d,smax(cap(x,y,z,[0,2.215,.012],[0,2.10,.008],.050,.044),-ell(x,y,z,[0,2.196,.060],[.036,.036,.060]),.01),.022);
 d=smin(d,cap(x,y,z,[0,2.26,-.04],[0,1.93,-.03],.050,.054),.03);for(const s of [.018,.038])d=smin(d,cap(X,y,z,[s+.012,2.25,.01-s*.8],[s*.45+.004,1.95,.035],.0075,.0085),.012);
 for(let i=0;i<5;i++)d=smin(d,hypot(x,(y-(2.20-i*.052))*.9,z+.090-abs(i-2)*.004)-.0145,.014);
 return d-.0030*fbm(x*38,y*24,z*38,4)*2;}
/* ribs, spine, hollow belly */
function flesh(x,y,z){const X=abs(x);let d=ell(x,y,z,[0,1.76,-.030],[.158,.215,.118]);d=smin(d,cap(x,y,z,[0,1.60,-.035],[0,1.30,-.015],.075,.080),.10);d=smin(d,ell(x,y,z,[0,1.27,0],[.135,.095,.095]),.06);
 const r=y+X*X*2.2-.30*(z+.03)*(z>-.03?1:-.4),k=ss(1.47,1.56,y)*ss(1.95,1.86,y)*ss(.012,.045,X);d-=.0095*cos((r-1.55)*PI*2/.052)*k;d+=.018*exp(-X*X/.0007)*ss(1.45,1.6,y)*(z>0?1:0);d=smin(d,cap(x,y,z,[0,1.60,.066],[0,1.86,.072],.012,.014),.018);
 d=smin(d,cap(X,y,z,[.012,1.925,.055],[.165,1.935,-.010],.0125,.0130),.016);d=smin(d,cap(X,y,z,[.17,1.92,-.03],[.225,1.925,-.03],.050,.045),.05);d=smin(d,cap(x,y,z,[0,1.92,-.03],[0,2.02,-.03],.060,.055),.05);
 for(let i=0;i<13;i++)d=smin(d,hypot(x,y-(1.30+i*.052),z+.128-.030*abs(i-7)/7)-.015,.016);d=smin(d,ell(X,y,z,[.085,1.78,-.125],[.050,.095,.022]),.03);d=smin(d,cap(X,y,z,[.105,1.335,.055],[.140,1.30,-.02],.020,.022),.03);
 return d-.004*fbm(x*26,y*18,z*26,4)*2;}
/* another arm, too thin, with two hands' worth of finger */
function xarm(x,y,z){const S=[.16,1.80,-.10],E=[.26,1.24,-.14],W=[.30,.62,-.08];let d=cap(x,y,z,S,[.215,1.50,-.125],.030,.033);d=smin(d,cap(x,y,z,[.215,1.50,-.125],E,.031,.021),.03);d=smin(d,hypot(x-E[0],y-E[1],(z-E[2]))-.029,.018);d=smin(d,cap(x,y,z,E,[.275,1.02,-.12],.022,.027),.02);d=smin(d,cap(x,y,z,[.275,1.02,-.12],W,.026,.0155),.03);d=smin(d,hypot(x-W[0]-.004,y-W[1]-.01,z-W[2])-.0205,.012);d=smin(d,ell(x,y,z,[.303,.555,-.070],[.016,.055,.036]),.02);
 const F=[[.300,.512,-.040,.290,.405,-.010,.296,.300,-.004],[.305,.500,-.062,.306,.375,-.045,.312,.250,-.052],[.308,.503,-.084,.318,.385,-.084,.322,.265,-.098],[.306,.520,-.103,.322,.425,-.118,.324,.330,-.138],[.296,.585,-.040,.270,.520,.005,.262,.445,.030]];
 for(const f of F){let g=cap(x,y,z,[f[0],f[1],f[2]],[f[3],f[4],f[5]],.0094,.0074);g=smin(g,hypot(x-f[3],y-f[4],z-f[5])-.0104,.006);g=smin(g,cap(x,y,z,[f[3],f[4],f[5]],[f[6],f[7],f[8]],.0076,.0050),.005);g=min(g,cap(x,y,z,[f[6],f[7]+.012,f[8]],[f[6]-.002,f[7]-.030,f[8]+.003],.0046,.0012));d=smin(d,g,.008);}
 return d-.0024*fbm(x*42,y*16,z*42,3)*2;}
const PARTS={
 coat:{f:(x,y,z)=>coat(x,y,z,0),b:[-.86,.24,-.36,.86,2.20,.36],h:.0105,t:13500,m:(x,y,z,n)=>coatMat(x,y,z,n,0),sh:.3},
 torn:{f:(x,y,z)=>coat(x,y,z,1),b:[-.86,.20,-.36,.86,2.20,.36],h:.0105,t:12000,m:(x,y,z,n)=>coatMat(x,y,z,n,1)},
 hand:{f:hand,b:[.24,.36,-.08,.42,.92,.15],h:.0036,t:5200,m:(x,y,z)=>'skin',sym:1,arm:1},
 leg:{f:leg,b:[-.02,-.01,-.14,.24,1.38,.30],h:.0095,t:3000,m:legMat,sym:1},
 skull:{f:skull,b:[-.13,1.90,-.19,.13,2.51,.16],h:.0050,t:7000,m:(x,y,z)=>hypot(x/.046,(y-2.198)/.044,(z-.055)/.074)<1.0?'mouth':'skin'},
 flesh:{f:flesh,b:[-.30,1.14,-.20,.30,2.06,.15],h:.0085,t:6500,m:()=>'skin'},
 xarm:{f:xarm,b:[.10,.19,-.19,.38,1.86,.07],h:.0050,t:3400,m:()=>'skin'}};
/* ---- turning a solid into a skin of triangles (surface nets), then thinning it ---- */
function net(f,b,h){const N=[0,1,2].map(i=>Math.ceil((b[i+3]-b[i])/h)+1),[nx,ny,nz]=N,G=new Float32Array(nx*ny*nz).fill(9),at=(i,j,k)=>i+nx*(j+ny*k);const S=4;
 for(let k=0;k<nz;k+=S)for(let j=0;j<ny;j+=S)for(let i=0;i<nx;i+=S){const c=f(b[0]+min(i+S/2,nx-1)*h,b[1]+min(j+S/2,ny-1)*h,b[2]+min(k+S/2,nz-1)*h);const far=abs(c)>h*S*2.6;for(let c2=k;c2<min(k+S,nz);c2++)for(let b2=j;b2<min(j+S,ny);b2++)for(let a2=i;a2<min(i+S,nx);a2++)G[at(a2,b2,c2)]=far?c:f(b[0]+a2*h,b[1]+b2*h,b[2]+c2*h);}
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],T=[];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,sx=0,sy=0,sz=0,c=0;const g=[];for(let q=0;q<8;q++){const v=G[at(i+(q&1),j+(q>>1&1),k+(q>>2))];g.push(v);if(v<0)m|=1<<q;}if(m===0||m===255)continue;for(let a=0;a<8;a++)for(let ax=0;ax<3;ax++){const e=a|(1<<ax);if(e===a)continue;const u=g[a],v=g[e];if((u<0)===(v<0))continue;const t=u/(u-v);sx+=(a&1)+(ax===0?t:0);sy+=(a>>1&1)+(ax===1?t:0);sz+=(a>>2)+(ax===2?t:0);c++;}id[at(i,j,k)]=P.length;P.push([b[0]+(i+sx/c)*h,b[1]+(j+sy/c)*h,b[2]+(k+sz/c)*h]);}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const v=G[at(i,j,k)]<0;const q=(A,B2,C,D,fl)=>{if(A<0||B2<0||C<0||D<0)return;fl?T.push([A,C,B2],[A,D,C]):T.push([A,B2,C],[A,C,D]);};if(v!==(G[at(i+1,j,k)]<0))q(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!v);if(v!==(G[at(i,j+1,k)]<0))q(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!v);if(v!==(G[at(i,j,k+1)]<0))q(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!v);}
 return {P,T};}
const grad=(f,p,e)=>{const [x,y,z]=p,a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=hypot(a,b,c)||1;return[a/l,b/l,c/l,l/(2*e)];};
/* keep only big connected pieces */
function clean(M,minV){const n=M.P.length,r=Int32Array.from({length:n},(_,i)=>i);const fd=i=>{while(r[i]!==i){r[i]=r[r[i]];i=r[i];}return i;};for(const t of M.T){const a=fd(t[0]);r[fd(t[1])]=a;r[fd(t[2])]=a;}const c=new Int32Array(n);for(let i=0;i<n;i++)c[fd(i)]++;const T=M.T.filter(t=>c[fd(t[0])]>=minV);return{P:M.P,T};}
function thin(M,target){const n=M.P.length,P=M.P,T=M.T,C=M.C,Qd=new Float64Array(n*10),inc=Array.from({length:n},()=>new Set()),alive=new Uint8Array(T.length).fill(1);
 T.forEach((t,i)=>{for(const v of t)inc[v].add(i);const [a,b,c]=t.map(v=>P[v]);let x=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),y=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),z=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const l=hypot(x,y,z);if(l<1e-14)return;x/=l;y/=l;z/=l;const d=-(x*a[0]+y*a[1]+z*a[2]),w=l*.5,q=[x*x,x*y,x*z,x*d,y*y,y*z,y*d,z*z,z*d,d*d];for(const v of t)for(let k=0;k<10;k++)Qd[v*10+k]+=q[k]*w;});
 if(C){const eg=new Map();T.forEach((t,i)=>{for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],q=min(a,b)*n+max(a,b),o=eg.get(q);if(o===undefined)eg.set(q,i);else if(C[o]!==C[i]){const A=P[a],Bq=P[b],nr=j=>{const [u,v,w]=T[j].map(z=>P[z]);return[(v[1]-u[1])*(w[2]-u[2])-(v[2]-u[2])*(w[1]-u[1]),(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]),(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])];},n1=nr(o),n2=nr(i),m=[n1[0]+n2[0],n1[1]+n2[1],n1[2]+n2[2]],d=[Bq[0]-A[0],Bq[1]-A[1],Bq[2]-A[2]];let x=d[1]*m[2]-d[2]*m[1],y=d[2]*m[0]-d[0]*m[2],z=d[0]*m[1]-d[1]*m[0];const l=hypot(x,y,z);if(l<1e-16)continue;x/=l;y/=l;z/=l;const e=-(x*A[0]+y*A[1]+z*A[2]),w=(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])*2.2,qq=[x*x,x*y,x*z,x*e,y*y,y*z,y*e,z*z,z*e,e*e];for(const v of [a,b])for(let h=0;h<10;h++)Qd[v*10+h]+=qq[h]*w;}}});}
 const ver=new Int32Array(n),E=(a,b,p)=>{let s=0;const q=k=>Qd[a*10+k]+Qd[b*10+k];const[x,y,z]=p;s=q(0)*x*x+2*q(1)*x*y+2*q(2)*x*z+2*q(3)*x+q(4)*y*y+2*q(5)*y*z+2*q(6)*y+q(7)*z*z+2*q(8)*z+q(9);return max(s,0);};
 const H=[];const up=(i)=>{const e=H[i];while(i>0){const p=(i-1)>>1;if(H[p][0]<=e[0])break;H[i]=H[p];i=p;}H[i]=e;},dn=()=>{const top=H[0],e=H.pop();if(H.length){let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=e[0])break;H[i]=H[c];i=c;}H[i]=e;}return top;};
 const cost=(a,b)=>{const A=P[a],Bq=P[b],m=[(A[0]+Bq[0])/2,(A[1]+Bq[1])/2,(A[2]+Bq[2])/2];
  /* best spot from the little 3x3 system, if it is well behaved */
  const q=k=>Qd[a*10+k]+Qd[b*10+k];const a0=q(0),a1=q(1),a2=q(2),a4=q(4),a5=q(5),a7=q(7),r0=-q(3),r1=-q(6),r2=-q(8);const D=a0*(a4*a7-a5*a5)-a1*(a1*a7-a5*a2)+a2*(a1*a5-a4*a2);let best=m,c=E(a,b,m);const L=hypot(A[0]-Bq[0],A[1]-Bq[1],A[2]-Bq[2]);if(abs(D)>1e-18){const x=(r0*(a4*a7-a5*a5)-a1*(r1*a7-a5*r2)+a2*(r1*a5-a4*r2))/D,y=(a0*(r1*a7-a5*r2)-r0*(a1*a7-a5*a2)+a2*(a1*r2-r1*a2))/D,z=(a0*(a4*r2-r1*a5)-a1*(a1*r2-r1*a2)+r0*(a1*a5-a4*a2))/D;if(hypot(x-m[0],y-m[1],z-m[2])<L){const e=E(a,b,[x,y,z]);if(e<c){c=e;best=[x,y,z];}}}for(const p of [A,Bq]){const e=E(a,b,p);if(e<c){c=e;best=p.slice();}}return[c+L*L*1e-9+L*L*L*2e-7,a,b,best,ver[a],ver[b]];};
 const seen=new Set();T.forEach(t=>{for(let i=0;i<3;i++){const a=min(t[i],t[(i+1)%3]),b=max(t[i],t[(i+1)%3]),k=a*n+b;if(!seen.has(k)){seen.add(k);H.push(cost(a,b));up(H.length-1);}}});
 let left=T.length;while(left>target&&H.length){const [c,a,b,p,va,vb]=dn();if(ver[a]!==va||ver[b]!==vb)continue;/* does a face turn over? */let bad=0;const shared=[];for(const v of [a,b])for(const ti of inc[v]){const t=T[ti];if(t.includes(a)&&t.includes(b)){if(v===a)shared.push(ti);continue;}const o=t.map(q=>P[q]),w=t.map(q=>q===v?p:P[q]);const nr=q=>{const x=(q[1][1]-q[0][1])*(q[2][2]-q[0][2])-(q[1][2]-q[0][2])*(q[2][1]-q[0][1]),y=(q[1][2]-q[0][2])*(q[2][0]-q[0][0])-(q[1][0]-q[0][0])*(q[2][2]-q[0][2]),z=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]),l=hypot(x,y,z)||1e-12;return[x/l,y/l,z/l,l];};const n0=nr(o),n1=nr(w);if(n0[0]*n1[0]+n0[1]*n1[1]+n0[2]*n1[2]<.25||n1[3]<1e-9){bad=1;break;}}if(bad||shared.length>2)continue;
  /* the link condition keeps the skin a proper skin */const na=new Set(),nb=new Set();for(const ti of inc[a])for(const v of T[ti])na.add(v);for(const ti of inc[b])for(const v of T[ti])nb.add(v);let cm=0;for(const v of na)if(nb.has(v)&&v!==a&&v!==b)cm++;if(cm>shared.length)continue;
  P[a]=p;for(let k=0;k<10;k++)Qd[a*10+k]+=Qd[b*10+k];for(const ti of shared){alive[ti]=0;left--;for(const v of T[ti])inc[v].delete(ti);}for(const ti of inc[b]){T[ti]=T[ti].map(v=>v===b?a:v);inc[a].add(ti);}inc[b].clear();ver[a]++;ver[b]++;const nn=new Set();for(const ti of inc[a])for(const v of T[ti])if(v!==a)nn.add(v);for(const v of nn){H.push(cost(min(a,v),max(a,v)));up(H.length-1);}}
 return{P,T:T.filter((t,i)=>alive[i]),C:C&&C.filter((t,i)=>alive[i])};}
/* ---- which bones carry a spot ---- */
const seg=(p,a,b)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],h=cl(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/l,0,1);return[hypot(p[0]-a[0]-d[0]*h,p[1]-a[1]-d[1]*h,p[2]-a[2]-d[2]*h),h,sqrt(l)];};
const chain=(p,names,end,r,j=J)=>{const pt=names.map(j).concat([end]);let best=1e9,s=0,acc=0;const at=[];for(let i=0;i<names.length;i++){at.push(acc);const[d,h,l]=seg(p,pt[i],pt[i+1]);if(d<best){best=d;s=acc+h*l;}acc+=l;}const w={};let rem=1;for(let i=names.length-1;i>=1;i--){const k=ss(at[i]-r,at[i]+r,s);const u=rem*k;if(u>0)w[names[i]]=u;rem-=u;}w[names[0]]=rem;return[w,best,s];};
const blend=(a,b,t)=>{const o={};for(const k in a)o[k]=(o[k]||0)+a[k]*(1-t);for(const k in b)o[k]=(o[k]||0)+b[k]*t;return o;};
const spineW=p=>{const N=['hips','sp1','sp2','chest'],y=p[1],w={};let rem=1;for(let i=3;i>=1;i--){const k=ss(J(N[i])[1]-.08,J(N[i])[1]+.08,y),u=rem*k;if(u>0)w[N[i]]=u;rem-=u;}w.hips=rem;return w;};
const flip=n=>n.endsWith('L')?n.slice(0,-1)+'R':n.endsWith('R')?n.slice(0,-1)+'L':n;
const armW=(p,S)=>{const h=toH(abs(p[0]),p[1]),[w]=chain([h[0],h[1],p[2]],['uaL','faL','hdL'],[.35,.45,.03],.055,JH);if(S==='L')return w;const o={};for(const k in w)o[flip(k)]=w[k];return o;};
const WT={
 coat:p=>{const[x,y,z]=p,X=abs(x),S=x>0?'L':'R';let w=spineW(p);w=blend(w,{['cl'+S]:1},.75*ss(.05,.15,X)*ss(1.72,1.90,y));
  /* skirt: between the two nearest chains */
  if(y<1.32){const th=atan2(x/.25,z/.19);let o={};const n=6;for(let i=0;i<n;i++){const a=CA[i],b=CA[(i+1)%n];let sp=atan2(sin(b-a),cos(b-a)),t=atan2(sin(th-a),cos(th-a));if(sp<0)sp=-sp;if(t<=1e-9&&t>=-sp-1e-9){t=-t/sp;}else if(t>=0&&t<=sp+1e-9)t/=sp;else continue;t=ss(0,1,t);const lo=ss(.95,.62,y);const add=(k,u)=>{o['c'+k+'a']=(o['c'+k+'a']||0)+u*(1-lo);o['c'+k+'b']=(o['c'+k+'b']||0)+u*lo;};add(i,1-t);add((i+1)%n,t);break;}if(!Object.keys(o).length)o={hips:1};w=blend(w,o,ss(1.31,1.12,y));}
  const arm=sleeve(x,y,z),body=torso(x,y,z);const [hx,hy]=toH(X,y),along=seg([hx,hy,z],SL.sh,SL.el);const a=ss(.02,-.02,arm-body*.9)*ss(.0,.12,(along[1]*along[2])+(X-.20)*.8);if(hy>.74&&arm<.06)w=blend(w,armW(p,S),hy<1.72?ss(.05,.015,arm)*ss(-.01,.03,body-arm*.2):a);return w;},
 hand:p=>{let w={hdL:1},best=1e9,o=null;for(const f of FG){const[q,d,s]=chain(p,['f'+f[0]+'1L','f'+f[0]+'2L'],[f[7],f[8]-.03,f[9]],.012,JH);if(d<best){best=d;o=q;o.k=s;}}{const[q,d,s]=chain(p,['t1L','t2L'],[TH[6],TH[7]-.03,TH[8]],.012,JH);if(d<best-.002){best=d;o=q;o.k=s;}}const k=o.k;delete o.k;const t=ss(.000,.020,k);w=blend(w,o,t);if(p[1]>.80)w=blend(w,{faL:1},ss(.79,.86,p[1]));return w;},
 leg:p=>{const[w]=chain(p,['thL','shL','ftL'],[.12,.05,.1],.05);if(p[1]<.12&&w.ftL!==undefined)return{ftL:1};return blend(w,{hips:1},.6*ss(1.20,1.34,p[1]));},
 skull:p=>{const[x,y,z]=p,X=abs(x);let w={head:1};const nk=ss(2.23,2.13,y-max(0,z)*.35);const line=2.198+.02*ss(.10,-.02,z);let j=ss(line+.018,line-.020,y)*ss(-.02,.030,z);if(z<.03)j*=ss(2.30,2.24,y);const thr=ss(.045,.0,z)*ss(2.19,2.12,y);j*=1-thr*.8;w=blend(w,{jaw:1},j);let n=y>2.10?{nk2:1}:{nk1:1};n=blend({nk1:1},{nk2:1},ss(2.06,2.14,y));n=blend(n,{chest:1},ss(2.03,1.94,y));const k=nk*(1-j*.85);return blend(w,n,k);},
 flesh:p=>{const X=abs(p[0]),S=p[0]>0?'L':'R';let w=spineW(p);w=blend(w,{['cl'+S]:1},.7*ss(.05,.14,X)*ss(1.80,1.92,p[1]));w=blend(w,armW(p,S),ss(.17,.25,X)*ss(1.70,1.85,p[1]));return blend(w,{nk1:1},ss(1.98,2.04,p[1])*.6);},
 xarm:p=>{const[w]=chain(p,['x0u','x0f','x0h'],[.31,.3,-.05],.045);return w;}};WT.torn=WT.coat;
/* ---- work ---- */
const MATN=['coat','leather','brass','braid','skin','mouth','trouser','boot','band','peak'];
function whole(x,y,z){let d=1e9;const X=abs(x);if(y>1.88)d=min(d,skull(x,y,z));if(y<1.4)d=min(d,leg(X,y,z));const h=toH(X,y);if(h[1]<.95)d=min(d,hand(h[0],h[1],z));return min(d,coat(x,y,z,0));}
const wholeH=(x,y,z)=>{const a=x-PV[0],b=y-PV[1];return whole(PV[0]+a*cos(AR)-b*sin(AR),PV[1]+a*sin(AR)+b*cos(AR),z);};
function make(name){const q=PARTS[name],t0=Date.now();let M=clean(net(q.f,q.b,q.h),60);const raw=M.T.length;
 for(const p of M.P)for(let i=0;i<2;i++){const g=grad(q.f,p,q.h*.4),d=q.f(p[0],p[1],p[2]),k=cl(d/max(g[3],.3),-q.h*.5,q.h*.5);p[0]-=g[0]*k;p[1]-=g[1]*k;p[2]-=g[2]*k;}
 M.C=M.T.map(t=>{const[a,b,c]=t.map(v=>M.P[v]);return MATN.indexOf(q.m((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3));});M=thin(M,q.t);const map=new Map(),P=[],T=[],Mt=[];M.T.forEach((t,j)=>{const c=M.C[j];T.push(t.map(v=>{const k=v*16+c;let i=map.get(k);if(i===undefined){i=P.length;map.set(k,i);P.push(M.P[v]);Mt.push(c);}return i;}));});
 const N=P.map(p=>grad(q.f,p,q.h*.55)),A=P.map((p,i)=>{const n=N[i],f=name==='torn'||name==='flesh'||name==='xarm'?q.f:q.arm?wholeH:whole;let o=0,w=1;for(const h of [.012,.03,.065,.12]){const d=f(p[0]+n[0]*h,p[1]+n[1]*h,p[2]+n[2]*h);o+=w*cl(1-d/h,0,1.2);w*=.72;}return cl(1.02-o/2.45,.10,1);});
 const W=P.map(p=>{let e=Object.entries(WT[name](p)).filter(a=>a[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=e.reduce((a,b)=>a+b[1],0);e=e.map(a=>[BI[a[0]],a[1]/s]);while(e.length<4)e.push([0,0]);return e;});
 if(q.arm){const c=cos(AR),s=sin(AR);P.forEach((p,i)=>{const a=p[0]-PV[0],b=p[1]-PV[1],n=N[i],nx=n[0],ny=n[1];P[i]=[PV[0]+a*c-b*s,PV[1]+a*s+b*c,p[2]];N[i]=[nx*c-ny*s,nx*s+ny*c,n[2]];});}
 return{name,P,N:N.map(n=>n.slice(0,3)),A,Mt,W,T,raw,ms:Date.now()-t0};}
if(!isMainThread){parentPort.postMessage(make(workerData));}
else module.exports={B,BI,PARTS,MATN,XA,FG,TH,make,flip,run:names=>Promise.all(names.map(n=>new Promise((ok,no)=>{const w=new Worker(__filename,{workerData:n});w.on('message',ok);w.on('error',no);})))};
/* ---- the file for the game ---- */
if(isMainThread&&require.main===module)(async()=>{const names=Object.keys(PARTS),out=await module.exports.run(names);const bufs=[],info=[];
 for(const m of out){const n=m.P.length,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of m.P)for(let i=0;i<3;i++){lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i]);}
  /* number the corners in the order they are used, then store small differences: packs far better */
  const pos=[new Uint8Array(n*3),new Uint8Array(n*3)],rest=new Uint8Array(n*(3+1+1+4+3)),pr=[0,0,0];m.P.forEach((p,i)=>{for(let k=0;k<3;k++){const v=Math.round((p[k]-lo[k])/(hi[k]-lo[k])*65535),d=(v-pr[k])&65535;pr[k]=v;const z=((d<<1)^((d<<16)>>31))&65535;pos[0][k*n+i]=z&255;pos[1][k*n+i]=z>>8;}});
  m.P.forEach((p,i)=>{const N=m.N[i],w=m.W[i];for(let k=0;k<3;k++)rest[k*n+i]=Math.round(N[k]*127)&255;rest[3*n+i]=Math.round(m.A[i]*255);rest[4*n+i]=m.Mt[i];const q=w.map(a=>Math.round(a[1]*255));q[0]+=255-q.reduce((a,b)=>a+b,0);for(let k=0;k<4;k++)rest[(5+k)*n+i]=w[k][0];for(let k=0;k<3;k++)rest[(9+k)*n+i]=q[k];});
  const ix=new Uint8Array(m.T.length*6);let hiw=0;m.T.flat().forEach((v,i)=>{const d=hiw-v;if(v===hiw)hiw++;ix[i]=d&255;ix[m.T.length*3+i]=d>>8;});
  bufs.push(Buffer.from(pos[0].buffer),Buffer.from(pos[1].buffer),Buffer.from(rest.buffer),Buffer.from(ix.buffer));info.push([m.name,n,m.T.length,lo.concat(hi).map(v=>+v.toFixed(4))]);console.log(m.name.padEnd(6),'raw',m.raw,'->',m.T.length,'triangles',n,'corners',m.ms+'ms');}
 const z=zlib.deflateRawSync(Buffer.concat(bufs),{level:9});const js='/* made by tools/make-nive.js - do not edit */\nconst NVD='+JSON.stringify({ar:+AR.toFixed(5),b:B.map(b=>[b.n,b.p,...b.j.map(v=>+v.toFixed(4))]),m:MATN,x:XA,p:info})+';\nNVD.z="'+z.toString('base64')+'";\n';fs.writeFileSync(path.join(__dirname,'../src/rollcall/nive-mesh.js'),js);console.log('saved',(js.length/1024).toFixed(0)+' KB,',out.reduce((a,m)=>a+m.T.length,0),'triangles');})();
