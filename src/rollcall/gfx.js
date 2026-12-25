/* ROLL CALL - the picture: shadowed flashlight and lamps, beams in the air, wet reflections, soft corner shading, film finish.
   A frame: shadow maps -> surfaces (colour, bump, roughness) -> corner shading -> light -> glow/glass/water/dust -> air -> steadying -> bloom -> film. */
const GFX=(()=>{
let gl,cv,W=2,H=2,RW=0,RH=0,scale=1,frame=0,quadV,noise,texA,texB,atlas,white,ext;
const P={};let T={},F={};const A={aP:0,aN:1,aT:2,aC:3,aM:4,aB:5,aW:6};
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;
#define sat(x) clamp(x,0.,1.)
const float PI=3.14159265;
vec2 octE(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
vec3 octD(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));float t=max(-n.z,0.);n.x+=n.x>=0.?-t:t;n.y+=n.y>=0.?-t:t;return normalize(n);}
float ign(vec2 p,float f){p+=5.588238*f;return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const FULL=`layout(location=0) in vec2 aP;out vec2 vT;void main(){vT=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
/* ---- surfaces ---- */
const VS=k=>`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aT;layout(location=3) in vec4 aC;layout(location=4) in uvec4 aM;
${k?'layout(location=5) in uvec4 aB;layout(location=6) in vec4 aW;uniform vec4 uBn[216];mat4x3 bm(uint i){int k=int(i)*3;return transpose(mat3x4(uBn[k],uBn[k+1],uBn[k+2]));}':''}
uniform mat4 uVP,uM;out vec3 vP,vN,vO;out vec2 vUV;out vec4 vC;flat out uvec4 vM;
void main(){vO=aP;vUV=aT;vC=aC;vM=aM;${k?'mat4x3 b=bm(aB.x)*aW.x+bm(aB.y)*aW.y+bm(aB.z)*aW.z+bm(aB.w)*aW.w;vec4 w=uM*vec4(b*vec4(aP,1.),1.);vN=mat3(uM)*(mat3(b)*aN.xyz);':'vec4 w=uM*vec4(aP,1.);vN=mat3(uM)*aN.xyz;'}vP=w.xyz;gl_Position=uVP*w;}`;
const VSD=k=>`layout(location=0) in vec3 aP;${k?'layout(location=5) in uvec4 aB;layout(location=6) in vec4 aW;uniform vec4 uBn[216];mat4x3 bm(uint i){int k=int(i)*3;return transpose(mat3x4(uBn[k],uBn[k+1],uBn[k+2]));}':''}
uniform mat4 uVP,uM;void main(){${k?'mat4x3 b=bm(aB.x)*aW.x+bm(aB.y)*aW.y+bm(aB.z)*aW.z+bm(aB.w)*aW.w;gl_Position=uVP*(uM*vec4(b*vec4(aP,1.),1.));':'gl_Position=uVP*(uM*vec4(aP,1.));'}}`;
const FSG=k=>`in vec3 vP,vN,vO;in vec2 vUV;in vec4 vC;flat in uvec4 vM;
uniform sampler2DArray tA,tB;uniform sampler2D tAt,tNz;uniform float uWet,uDirt,uDecal;uniform vec3 uTint;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
vec3 bump(vec3 N,vec2 uv,vec2 t){vec3 a=dFdx(vP),b=dFdy(vP);vec2 c=dFdx(uv),d=dFdy(uv);vec3 p=cross(b,N),q=cross(N,a);vec3 X=p*c.x+q*d.x,Y=p*c.y+q*d.y;float i=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-20));return normalize(X*(t.x*i)+Y*(t.y*i)+N*sqrt(max(.05,1.-dot(t,t))));}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 G=N;uint fl=vM.y;float fg=0.;
 if((fl&8u)!=0u){vec4 a=texture(tAt,vUV);if(uDecal<.5&&(fl&64u)!=0u&&a.a<.5)discard;if(a.a<.012)discard;vec3 c=a.rgb*a.rgb*vC.rgb*vC.rgb*uTint;float r=float(vM.z)/255.;if((fl&32u)!=0u){fg=2.;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(1.04,1.,.90)*l,c,.62);vec2 q=vUV/.1953125-.5;float ed=smoothstep(.36,.50,max(abs(q.x),abs(q.y)));c*=1.-.55*ed*texture(tNz,q*1.7).r;}if(uDecal>.5){float k=a.a*vC.a;o0=vec4(sqrt(c),k);o1=vec4(octE(N),r,k);}else{o0=vec4(sqrt(c),vC.a*.497);o1=vec4(octE(N),r,fg/3.);}return;}
 float L=float(vM.x);vec4 a,b;
${k?` if((fl&16u)!=0u){float s=float(vM.w)*.1;vec3 w=pow(abs(G),vec3(4.));vec3 on=normalize(cross(dFdx(vO),dFdy(vO)));w=pow(abs(on),vec3(4.));w/=w.x+w.y+w.z;vec3 q=vO*s;vec4 a1=texture(tA,vec3(q.zy,L)),a2=texture(tA,vec3(q.xz,L)),a3=texture(tA,vec3(q.xy,L)),b1=texture(tB,vec3(q.zy,L)),b2=texture(tB,vec3(q.xz,L)),b3=texture(tB,vec3(q.xy,L));a=a1*w.x+a2*w.y+a3*w.z;b=b1*w.x+b2*w.y+b3*w.z;N=normalize(bump(N,q.zy,b1.xy*2.-1.)*w.x+bump(N,q.xz,b2.xy*2.-1.)*w.y+bump(N,q.xy,b3.xy*2.-1.)*w.z);fg=1.;if(L>15.5||L<14.5)fg=0.;}else`:''}
 {a=texture(tA,vec3(vUV,L));b=texture(tB,vec3(vUV,L));N=bump(N,vUV,b.xy*2.-1.);}
 vec3 c=a.rgb*a.rgb*mix(vec3(1.),vC.rgb*vC.rgb,b.a)*uTint;float r=a.a,m=b.b,ao=vC.a;r*=float(vM.z)/128.;
 if((fl&1u)!=0u){vec2 q=abs(G.y)>.6?vP.xz:(abs(G.x)>.6?vP.zy:vP.xy);vec4 n1=texture(tNz,q*.061),n2=texture(tNz,q*.17+.37);
  if(G.y>.6){float pu=smoothstep(.62-uWet*.55,.70-uWet*.50,n1.r*.75+n2.r*.25);c*=mix(1.,.62+.5*n2.g,uDirt);float wt=pu*step(.001,uWet);c*=mix(1.,.38,wt);r=mix(r,.055,wt);N=normalize(mix(N,G,wt*.94));m*=1.-wt;}
  else if(G.y<-.6){c*=mix(1.,.45+.8*n1.r,uDirt);}
  else{float st=texture(tNz,vec2(q.x*.21,q.y*.05+.3)).b;float gd=smoothstep(1.1,0.,vP.y+n2.r*.5);float k=uDirt*sat(smoothstep(.45,.95,st)*.55+gd*.55+smoothstep(.55,.9,n1.r)*.5);c*=1.-.62*k;c=mix(c,c*vec3(1.,.86,.66),k);r=mix(r,r*.72,smoothstep(.55,.9,st)*uWet);}}
 if((fl&2u)!=0u)fg=3.;
 o0=vec4(sqrt(c),ao*.5*.996+(m>.5?.502:0.));o1=vec4(octE(N),clamp(r,.03,1.),fg/3.);}`;
/* ---- light ---- */
const LIB=`uniform vec4 fPos,fDir,fR,fU,fCol;uniform mat4 fVP;uniform sampler2DShadow sF,sA;uniform mat4 lVP[4];uniform sampler2D tNz;
float cook(vec2 q){float r=length(q);if(r>1.)return 0.;float a=atan(q.y,q.x);float c=smoothstep(1.,.45,r)*.13+smoothstep(.66,.12,r)*.42+.95*exp(-r*r*16.)+.07*exp(-pow((r-.56)/.05,2.));return c*(.94+.06*sin(a*3.+1.)+.04*sin(a*7.+r*9.));}
float fatt(vec3 X){vec3 v=X-fPos.xyz;float z=dot(v,fDir.xyz);if(z<.02)return 0.;vec2 q=vec2(dot(v,fR.xyz),dot(v,fU.xyz))/(z*fDir.w);float d2=dot(v,v);float e=sat(1.-d2/(fPos.w*fPos.w));return cook(q)*e*e/(d2*(1.-.062*min(sqrt(d2),11.5))+.55);}
float fs1(vec3 X){vec4 q=fVP*vec4(X,1.);vec3 c=q.xyz/q.w*.5+.5;return textureLod(sF,c,0.);}
float at1(int i,vec3 X,vec2 o){vec4 q=lVP[i]*vec4(X,1.);if(q.w<=.01)return 0.;vec3 c=q.xyz/q.w*.5+.5;c.xy+=o;if(min(c.x,c.y)<.003||max(c.x,c.y)>.997)return 0.;c.x=(c.x+float(i))*.25;return textureLod(sA,c,0.);}
`;
const FSL=`in vec2 vT;out vec4 o;${LIB}
uniform sampler2D tG0,tG1,tD,tAO,tHi;uniform mat4 uIVP,uVP,uPVP;uniform vec3 uEye,uAmb,uFog,uFace;uniform vec4 uP;uniform vec2 uRes,uNF;uniform vec4 fB,fBc;
uniform int nL;uniform vec4 lP[14],lC[14],lD[14],lA[14],lB[14];
float lin(float d){return 2.*uNF.x*uNF.y/((uNF.y+uNF.x)-(2.*d-1.)*(uNF.y-uNF.x));}
vec3 F0;float a2,kk,nv;vec3 dfc;float sk;
vec3 shade(vec3 N,vec3 V,vec3 L){float nl=dot(N,L);vec3 d;if(sk>.5){float w=sat((nl+.32)/1.32);d=dfc*mix(vec3(w*w*.92,w*w*w*1.02,w*w*w),vec3(max(nl,0.)),.55);}else d=dfc*max(nl,0.);if(nl<=0.)return d;vec3 h=normalize(V+L);float nh=sat(dot(N,h)),vh=sat(dot(V,h));float q=nh*nh*(a2-1.)+1.;float D=a2/(PI*q*q);float G=.25/((nl*(1.-kk)+kk)*(nv*(1.-kk)+kk));return d+(F0+(1.-F0)*pow(1.-vh,5.))*min(D*G,60.)*nl;}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);float dz=texelFetch(tD,c,0).x;vec2 nd=vT*2.-1.;
 if(dz>=1.){o=vec4(uFog,1.);return;}
 vec4 g0=texelFetch(tG0,c,0),g1=texelFetch(tG1,c,0);int fg=int(g1.a*3.+.5);vec4 hp=uIVP*vec4(nd,dz*2.-1.,1.);vec3 X=hp.xyz/hp.w;
 if(fg==3){vec4 q=uIVP*vec4(nd,.9,1.);X=uEye+normalize(q.xyz/q.w-uEye)*.55;}
 vec3 alb=g0.rgb*g0.rgb;float me=g0.a>.5?1.:0.,ao=me>.5?(g0.a-.502)*2.:g0.a*2.;ao=sat(ao*1.004);vec3 N=octD(g1.xy);float r=g1.z;vec3 V=uEye-X;float dv=length(V);V/=dv;nv=max(dot(N,V),.02);
 sk=(fg==1||fg==2)?1.:0.;F0=mix(vec3(sk>.5?.032:.04),alb,me);dfc=alb*(1.-me)/PI;float a=max(r*r,.0025);a2=a*a;kk=(r+1.)*(r+1.)*.125;float n0=ign(gl_FragCoord.xy,uP.z);
 float ss=0.;{vec2 p=vT*uRes*.5-.5;ivec2 b=ivec2(floor(p));vec2 f=p-vec2(b);float wS=0.,z0=lin(dz);ivec2 mx=ivec2(uRes*.5)-1;for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 q=clamp(b+ivec2(x,y),ivec2(0),mx);vec2 t=texelFetch(tAO,q,0).xy;float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)*exp(-abs(t.y*40.-z0)*6./(.3+z0))+1e-4;ss+=t.x*w;wS+=w;}ss/=wS;}if(fg==3)ss=1.;
 float A=ao*ss;
 vec3 amb=uAmb*(.62+.38*N.y);vec3 col=amb*(dfc*PI*A+F0*.35*A*(1.-r*.5));
 /* eyes used to the dark: a trace of light close by */
 col+=dfc*uP.w*A*(.35+.65*nv)/(1.+dv*dv*.35);
 /* flashlight */
 if(fCol.w>.001){vec3 Ld=fPos.xyz-X;float dl=length(Ld);Ld/=dl;float at=fg==3?.12:fatt(X);
  if(at>0.00002){float s=1.;if(fg!=3){vec4 q=fVP*vec4(X+N*(.012+.010*dl)*(1.-.6*sat(dot(N,Ld))),1.);vec3 k=q.xyz/q.w*.5+.5;float rr=(1.1+.14*q.w)/1024.;s=0.;for(int i=0;i<8;i++){float an=float(i)*2.39996+n0*6.2831,q1=sqrt((float(i)+.5)/8.)*rr;s+=textureLod(sF,vec3(k.xy+vec2(cos(an),sin(an))*q1,k.z),0.);}s*=.125;}
   col+=fCol.rgb*at*s*mix(1.,A,.35)*shade(N,V,Ld);}
  /* light coming back off whatever the beam hits */
  vec3 b=fB.xyz-X;float b2=dot(b,b);float nb=sat(dot(N,b)/sqrt(b2+1e-4)*.6+.4);col+=dfc*fBc.rgb*nb*A*sat(1.-b2/(fB.w*fB.w))/(b2+1.2);}
 for(int i=0;i<nL;i++){vec3 l=lP[i].xyz-X;float d2=dot(l,l),R=lP[i].w;if(d2>R*R)continue;if(any(lessThan(X,lA[i].xyz))||any(greaterThan(X,lB[i].xyz)))continue;float d=sqrt(d2);l/=d;float q=d2/(R*R);float at=(1.-q)*(1.-q)/(d2+.12);float kd=lC[i].w;
  if(kd>.5&&kd<2.5){float ca=dot(-l,lD[i].xyz);at*=smoothstep(lD[i].w,lB[i].w,ca);}if(at<.00004)continue;
  if(kd>1.5){int t=int(lA[i].w);vec3 Y=X+N*(.02+.006*d);if(kd>2.5){vec3 e=-l;t=abs(e.x)>abs(e.z)?(e.x>0.?0:1):(e.z>0.?2:3);}float s=0.;for(int k=0;k<4;k++){float an=(float(k)+n0)*1.5708;s+=at1(t,Y,vec2(cos(an),sin(an))*(.0016+.0022*fract(n0*7.+float(k)*.37)));}at*=s*.25;if(kd>2.5&&abs(l.y)>.75)at=max(at,(1.-q)*(1.-q)/(d2+.12)*smoothstep(.70,.85,abs(l.y))*.6);}
  col+=lC[i].rgb*at*mix(1.,A,.55)*shade(N,V,l);}
 if(fg==2)col+=alb*uFace*A;
 /* wet things mirror the room */
 if(r<.34&&fg!=3){vec3 Rf=normalize(reflect(-V,N)+(vec3(ign(gl_FragCoord.xy+9.,uP.z),ign(gl_FragCoord.xy+21.,uP.z),ign(gl_FragCoord.xy+43.,uP.z))-.5)*r*r*1.6);float t=.06+.10*n0;vec3 hc=vec3(0.);float hf=0.;
  for(int i=0;i<28;i++){vec3 Q=X+Rf*t;vec4 q=uVP*vec4(Q,1.);if(q.w<.06)break;vec2 u=q.xy/q.w*.5+.5;if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)break;float zS=lin(texelFetch(tD,ivec2(u*uRes),0).x),df=q.w-zS;if(df>.0&&df<.10+t*.16){float lo=t/1.17-.05,hi=t;for(int j=0;j<4;j++){float m=(lo+hi)*.5;vec4 q2=uVP*vec4(X+Rf*m,1.);vec2 u2=q2.xy/q2.w*.5+.5;if(q2.w-lin(texelFetch(tD,ivec2(u2*uRes),0).x)>0.)hi=m;else lo=m;}vec4 h=uPVP*vec4(X+Rf*hi,1.);vec2 v=h.xy/h.w*.5+.5;vec2 e=smoothstep(vec2(0.),vec2(.09),v)*smoothstep(vec2(0.),vec2(.09),1.-v);hf=e.x*e.y;hc=min(textureLod(tHi,v,0.).rgb,vec3(3.));break;}t=t*1.17+.05;}
  float fr=pow(1.-nv,5.);col+=(F0+(1.-F0)*fr)*hc*hf*(1.-smoothstep(.12,.34,r));}
 o=vec4(min(col,vec3(200.)),1.);}`;
const FSAO=`in vec2 vT;out vec4 o;uniform sampler2D tD,tG1;uniform mat4 uIVP,uVP;uniform vec2 uRes,uNF;uniform vec4 uP;
float lin(float d){return 2.*uNF.x*uNF.y/((uNF.y+uNF.x)-(2.*d-1.)*(uNF.y-uNF.x));}
void main(){ivec2 c=min(ivec2(gl_FragCoord.xy)*2,ivec2(uRes)-1);float d=texelFetch(tD,c,0).x;if(d>=1.){o=vec4(1.);return;}vec2 uv=(vec2(c)+.5)/uRes;vec4 h=uIVP*vec4(uv*2.-1.,d*2.-1.,1.);vec3 X=h.xyz/h.w,N=octD(texelFetch(tG1,c,0).xy);float n=ign(gl_FragCoord.xy,uP.z),n2=ign(gl_FragCoord.xy+37.,uP.z);
 vec3 t=normalize(abs(N.y)<.9?cross(N,vec3(0,1,0)):cross(N,vec3(1,0,0))),b=cross(N,t);float s=0.;for(int i=0;i<9;i++){float a=(float(i)+n)*2.39996,q=(float(i)+n2)/9.;float z=1.-q*.86,r=sqrt(1.-z*z);vec3 D=t*cos(a)*r+b*sin(a)*r+N*z;float R=mix(.05,.62,q*q);vec4 p=uVP*vec4(X+N*.015+D*R,1.);vec2 u=p.xy/p.w*.5+.5;float zS=lin(textureLod(tD,u,0.).x);float df=p.w-zS;s+=step(.012,df)*smoothstep(1.,0.,(df-.25)/.6);}
 float a=1.-s/9.;o=vec4(a*a*(1.6-.6*a),sat(lin(d)/40.),0.,1.);}`;
/* ---- the air: beams, glow round lamps, drifting haze ---- */
const FSV=`in vec2 vT;out vec4 o;${LIB}
uniform sampler2D tD;uniform mat4 uIVP;uniform vec3 uEye,uFogA;uniform vec4 uP;uniform vec2 uRes;uniform int nL;uniform vec4 lP[14],lC[14],lD[14],lA[14],lB[14];
void main(){ivec2 c=min(ivec2(gl_FragCoord.xy)*2,ivec2(uRes)-1);float d=texelFetch(tD,c,0).x;vec4 h=uIVP*vec4(vT*2.-1.,d*2.-1.,1.);vec3 r=h.xyz/h.w-uEye;float L=min(length(r),22.);r=normalize(r);float n=ign(gl_FragCoord.xy,uP.z);vec3 s=vec3(0.);float tr=1.,pt=0.;
 for(int i=0;i<18;i++){float q=(float(i)+n)/18.;float t=L*q*sqrt(q);float st=t-pt;pt=t;vec3 X=uEye+r*t;vec2 w=vec2(uP.y*.021,uP.y*.013);float nz=textureLod(tNz,X.xz*.085+w+X.y*.05,0.).r*.6+textureLod(tNz,X.xy*.13-w*1.7+X.z*.07,0.).g*.4;float dn=uP.x*(.25+1.7*nz*nz*1.4);vec3 li=uFogA;
  if(fCol.w>.001){float a=fatt(X);if(a>.0003){vec3 q=X-fPos.xyz;float d2=dot(q,q);li+=fCol.rgb*a*fs1(X)*.115*d2/(d2+11.);}}
  for(int j=0;j<nL;j++){float kd=lC[j].w;if(kd<1.5)continue;vec3 l=lP[j].xyz-X;float d2=dot(l,l),R=lP[j].w;if(d2>R*R)continue;float dd=sqrt(d2);l/=dd;float at=(1.-d2/(R*R));at=at*at/(d2+.2);if(kd<2.5)at*=smoothstep(lD[j].w,lB[j].w,dot(-l,lD[j].xyz));if(at<.0004)continue;int k=int(lA[j].w);if(kd>2.5){vec3 e=-l;k=abs(e.x)>abs(e.z)?(e.x>0.?0:1):(e.z>0.?2:3);if(abs(e.y)>.7){li+=lC[j].rgb*at*.08;continue;}}li+=lC[j].rgb*at*at1(k,X,vec2(0.))*.16;}
  s+=li*dn*tr*st;tr*=exp(-dn*st);}
 for(int j=0;j<nL;j++){if(lC[j].w>1.5)continue;vec3 l=lP[j].xyz-uEye;float b=dot(l,r),h2=max(dot(l,l)-b*b,.012),hh=sqrt(h2);if(hh>lP[j].w)continue;float g=(atan((L-b)/hh)-atan(-b/hh))/hh;if(lC[j].w>.5)g*=.5;s+=lC[j].rgb*g*uP.x*.055*sat(1.-hh/lP[j].w);}
 o=vec4(s,tr);}`;
const FSVU=`in vec2 vT;out vec4 o;uniform sampler2D tV,tD;uniform vec2 uRes,uNF;float lin(float d){return 2.*uNF.x*uNF.y/((uNF.y+uNF.x)-(2.*d-1.)*(uNF.y-uNF.x));}
void main(){vec2 p=vT*uRes*.5-.5;ivec2 b=ivec2(floor(p));vec2 f=p-vec2(b);float z=lin(texelFetch(tD,ivec2(gl_FragCoord.xy),0).x),wS=0.;vec4 s=vec4(0.);ivec2 mx=ivec2(uRes*.5)-1;for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 q=clamp(b+ivec2(x,y),ivec2(0),mx);float zq=lin(texelFetch(tD,min(q*2,ivec2(uRes)-1),0).x);float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)*exp(-abs(zq-z)*3./(.4+z))+1e-4;s+=texelFetch(tV,q,0)*w;wS+=w;}o=s/wS;}`;
/* ---- steadying: mixes in the last frames ---- */
const FST=`in vec2 vT;out vec4 o;uniform sampler2D tC,tHi,tD;uniform mat4 uIVP,uPVP;uniform vec2 uRes;uniform vec4 uP;
vec3 tw(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 ut(vec3 c){return c/max(1e-3,1.-max(c.r,max(c.g,c.b)));}
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,dot(c,vec3(-.25,.5,-.25))*2.);}vec3 cy(vec3 y){float t=y.x-y.z*.5;float g=y.z+t;return vec3(t+y.y*.5,g,t-y.y*.5);}
void main(){ivec2 c=ivec2(gl_FragCoord.xy),mx=ivec2(uRes)-1;vec3 m=vec3(0.),q=vec3(0.),cc=vec3(0.);float md=1.;ivec2 bc=c;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 p=clamp(c+ivec2(x,y),ivec2(0),mx);vec3 s=yc(tw(texelFetch(tC,p,0).rgb));if(x==0&&y==0)cc=s;m+=s;q+=s*s;float d=texelFetch(tD,p,0).x;if(d<md){md=d;bc=p;}}
 m/=9.;q=sqrt(max(q/9.-m*m,0.));vec2 bu=(vec2(bc)+.5)/uRes;vec4 h=uIVP*vec4(bu*2.-1.,md*2.-1.,1.);vec4 k=uPVP*vec4(h.xyz/h.w,1.);vec2 v=vT+(k.xy/k.w*.5+.5-bu);
 if(uP.x>.5||min(v.x,v.y)<0.||max(v.x,v.y)>1.){o=vec4(ut(cy(cc)),1.);return;}
 vec2 s=v*uRes,t1=floor(s-.5)+.5,f=s-t1;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);vec2 w12=w1+w2,o12=w2/w12;vec2 a0=(t1-1.)/uRes,a3=(t1+2.)/uRes,a1=(t1+o12)/uRes;
 vec3 hi=textureLod(tHi,vec2(a1.x,a0.y),0.).rgb*(w12.x*w0.y)+textureLod(tHi,vec2(a0.x,a1.y),0.).rgb*(w0.x*w12.y)+textureLod(tHi,a1,0.).rgb*(w12.x*w12.y)+textureLod(tHi,vec2(a3.x,a1.y),0.).rgb*(w3.x*w12.y)+textureLod(tHi,vec2(a1.x,a3.y),0.).rgb*(w12.x*w3.y);
 hi/=(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y);vec3 y=yc(tw(max(hi,0.)));vec3 e=q*1.25+.0015;vec3 df=y-m;vec3 ts=abs(df/e);float mt=max(ts.x,max(ts.y,ts.z));if(mt>1.)y=m+df/mt;float mo=length((v-vT)*uRes);float bl=mix(.075,.16,sat(mo*.12))+uP.y;
 o=vec4(max(ut(cy(mix(y,cc,sat(bl)))),0.),1.);}`;
const FSDN=`in vec2 vT;out vec4 o;uniform sampler2D tC;uniform vec2 uPx;uniform float uK;vec3 s(float x,float y){return min(textureLod(tC,vT+vec2(x,y)*uPx,0.).rgb,vec3(30.));}
void main(){vec3 a=s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.),b=s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.),c=s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.),d=s(0.,0.);vec3 r=a*.125+b*.03125+c*.0625+d*.125;if(uK>.5){float l=max(r.r,max(r.g,r.b));r*=max(l-.02,0.)/max(l,1e-4);}o=vec4(r,1.);}`;
const FSUP=`in vec2 vT;out vec4 o;uniform sampler2D tC;uniform vec2 uPx;uniform float uK;vec3 s(float x,float y){return textureLod(tC,vT+vec2(x,y)*uPx,0.).rgb;}void main(){vec3 r=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.);o=vec4(r/16.*uK,1.);}`;
const FSEX=`out vec4 o;uniform sampler2D tC,tP;uniform vec2 uK;void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<6;x++){vec3 c=textureLod(tC,(vec2(x,y)+.5)/vec2(6.,4.),0.).rgb;s+=dot(min(c,vec3(1.5)),vec3(.3,.6,.1));}s/=24.;float p=texelFetch(tP,ivec2(0),0).x;o=vec4(uK.y>.5?s:mix(p,s,s>p?uK.x*2.5:uK.x),0.,0.,1.);}`;
/* ---- film: lens, bloom, colour, grain, and the picture breaking up when he is close ---- */
const FSF=`in vec2 vT;out vec4 o;uniform sampler2D tC,tB,tX,tNz,tAt;uniform vec4 uP,uG,uH,uFl;uniform vec2 uRes;uniform vec3 uSh,uHi;uniform vec4 uFc;
vec3 aces(vec3 x){x*=.72;return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14));}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 u=vT,q=u-.5;float t=uP.x,gl=uG.x;float as=uRes.x/uRes.y;
 if(gl>.001){float b=floor(u.y*46.+t*7.);float k=step(1.-gl*.55,h1(vec2(b,floor(t*17.))));u.x+=k*(h1(vec2(b*1.7,floor(t*23.)))-.5)*.16*gl;float rb=smoothstep(.06,0.,abs(fract(t*.37)-u.y))*gl;u.x+=rb*.035*sin(t*90.+u.y*60.);u.y+=step(.985,h1(vec2(floor(t*9.),3.)))*gl*.12;}
 float r2=dot(q*vec2(as>1.?1.:as,as>1.?1./as*1.35:1.),q);vec2 dv=(u-.5)*(1.+r2*uG.y);u=.5+dv/(1.+uG.y*.22);
 float ca=(.0010+.0045*r2+gl*.006)*uG.z;vec2 e=(u-.5)*ca*2.;vec3 c;c.r=textureLod(tC,u+e,0.).r;vec3 m=textureLod(tC,u,0.).rgb;c.g=m.g;c.b=textureLod(tC,u-e,0.).b;
 vec2 px=1./uRes;vec3 nb=textureLod(tC,u+vec2(px.x,0.),0.).rgb+textureLod(tC,u-vec2(px.x,0.),0.).rgb+textureLod(tC,u+vec2(0.,px.y),0.).rgb+textureLod(tC,u-vec2(0.,px.y),0.).rgb;c+=clamp((m-nb*.25)*uH.w,-m*.35,m*.5);
 vec3 bl=textureLod(tB,u,0.).rgb;c=max(c,0.)*.94+bl*uH.z;
 float ex=clamp(pow(.055/(texelFetch(tX,ivec2(0),0).x+.012),.38),.62,1.9);c*=uP.y*ex;
 c*=mix(1.,smoothstep(1.05,.18,length(q*vec2(1.,.86))*uH.x),.92);
 c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uG.w);c=mix(c*uSh,c*uHi,smoothstep(.0,.62,l));c+=uSh*.0;
 c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.16);
 float g=h1(gl_FragCoord.xy+fract(t*3.7)*917.)-.5,g2=h1(floor(gl_FragCoord.xy*.5)+fract(t*5.1)*613.)-.5;c+=(g*.65+g2*.5)*uH.y*(.35+1.1*sqrt(l)-.9*l);
 if(gl>.001){float s=h1(vec2(floor(gl_FragCoord.x*.5),floor(gl_FragCoord.y))+fract(t*11.)*331.);c=mix(c,vec3(s)*vec3(.72,.80,.76),gl*.34*smoothstep(.35,1.,h1(vec2(floor(u.y*90.),floor(t*13.)))));c*=1.-gl*.22*step(.5,fract(gl_FragCoord.y*.5));}
 if(uFc.w>.001){vec2 f=(vT-.5)*vec2(as,1.)*uFc.z+.5+vec2(uFc.x,uFc.y);if(min(f.x,f.y)>0.&&max(f.x,f.y)<1.){vec4 a=textureLod(tAt,vec2(f.x,1.-f.y)*.1953125,0.);float k=smoothstep(.5,.30,length(f-.5));vec3 z=a.rgb*vec3(1.1,.62,.5);c=mix(c,z*z*1.7,uFc.w*k*a.a);}}
 c=mix(c,uFl.rgb,uFl.a);o=vec4(c+(h1(gl_FragCoord.xy)-.5)/255.,1.);}`;
/* ---- things that glow, glass, dust ---- */
const VSE=`layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aT;layout(location=3) in vec4 aC;uniform mat4 uVP,uM;out vec2 vUV;out vec3 vP,vN;out vec4 vC;void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=mat3(uM)*aN.xyz;vUV=aT;vC=aC;gl_Position=uVP*w;}`;
const FSE=`in vec2 vUV;in vec3 vP,vN;in vec4 vC;out vec4 o;uniform vec4 uE,uK;uniform vec3 uEye;uniform sampler2D tAt,tNz,tTb;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=uE.rgb;float k=uK.x,t=uK.y;float d=length(vP-uEye);
 if(k<.5){c*=vC.rgb;}
 else if(k<1.5){vec2 q=vUV;float s=h1(floor(q*vec2(150.,110.))+floor(t*24.)*7.);float b=smoothstep(.12,0.,abs(fract(q.y-t*.21)-.5)-.38);c*=(.18+.9*s*s)*(.7+.3*sin(q.y*690.))*(.6+.4*b);}
 else if(k<2.5){vec2 q=vUV;float j=step(.93,h1(vec2(floor(q.y*40.),floor(t*11.))));q.x+=j*(h1(vec2(floor(t*19.),floor(q.y*40.)))-.5)*.25;vec3 f=texture(tAt,vec2(q.x,q.y)*.1953125).rgb;float l=dot(f*f,vec3(.35,.5,.15));float s=h1(floor(vUV*vec2(150.,110.))+floor(t*24.)*7.);c*=(l*2.4+.10+.20*s)*(.72+.28*sin(vUV.y*690.));}
 else if(k<3.5){vec4 a=texture(tAt,vUV);c*=a.rgb*a.rgb*(.78+.22*sin(vUV.y*4000.));}
 else if(k>4.5){vec3 a=texture(tTb,vUV).rgb;c*=a*a*(.9+.1*sin(vUV.y*900.));}
 else {vec3 V=normalize(uEye-vP);float f=pow(1.-abs(dot(normalize(vN),V)),2.);float g=texture(tNz,vP.xy*.35+vP.z*.35).r;o=vec4(uE.rgb*(.4+g),(.10+.55*smoothstep(.35,.8,g)+.25*f)*uE.a);return;}
 o=vec4(c*exp(-d*uK.z),1.);}`;
const VSP=`layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in vec4 aJ;layout(location=3) in vec4 aL;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 q;out vec4 c;out float vz;out float kd;void main(){float s=aI.w,a=aL.y;vec2 p=vec2(aQ.x*cos(a)-aQ.y*sin(a),aQ.x*sin(a)+aQ.y*cos(a))*s;q=aQ;c=aJ;kd=aL.x;vec4 w=uVP*vec4(aI.xyz+uR*p.x+uU*p.y,1.);vz=w.w;gl_Position=w;}`;
const FSP=`in vec2 q;in vec4 c;in float vz;in float kd;out vec4 o;uniform sampler2D tD,tNz;uniform vec2 uNF;float lin(float d){return 2.*uNF.x*uNF.y/((uNF.y+uNF.x)-(2.*d-1.)*(uNF.y-uNF.x));}
void main(){float r=length(q);if(r>1.)discard;float z=lin(texelFetch(tD,ivec2(gl_FragCoord.xy),0).x);float f=sat((z-vz)*(kd>.5?2.5:30.));float a;if(kd<.5)a=exp(-r*r*3.5)-.03;else a=(1.-r*r)*smoothstep(.25,.75,texture(tNz,q*.16+c.rg*.7+kd*.13).r+.25*(1.-r));o=vec4(c.rgb,1.)*max(a,0.)*f*c.a;if(kd>.5)o.a=max(a,0.)*f*c.a;else o.a=0.;}`;
/* dust in the beam: only seen where the light reaches */
const VSM=`layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;uniform mat4 uVP;uniform vec3 uR,uU,uEye;uniform vec4 uK;out vec2 q;flat out vec3 c,cf,ls;${LIB}
void main(){vec3 B=vec3(9.,5.,9.);vec3 p=aI.xyz*B+vec3(sin(uK.x*.21+aI.w*40.)*.35,uK.x*(.012+.03*aI.w)*(aI.w>.5?1.:-1.)+sin(uK.x*.4+aI.w*70.)*.12,cos(uK.x*.17+aI.w*60.)*.35);p=uEye+(fract((p-uEye)/B+.5)-.5)*B;float a=fCol.w>.001?fatt(p):0.;float k0=.35+1.6*aI.w*aI.w;q=aQ;vec3 v=p-uEye;float d=length(v);k0*=smoothstep(.25,.9,d)*smoothstep(5.,3.,d);c=uK.yzw*k0;cf=fCol.rgb*a*.034*k0;vec4 lq=fVP*vec4(p,1.);ls=lq.xyz/max(lq.w,.01)*.5+.5;float s=(.0016+.0030*aI.w)*(1.+.25*d);gl_Position=uVP*vec4(p+(uR*aQ.x+uU*aQ.y)*s,1.);if(max(c.r+cf.r,c.g+cf.g)<.0006)gl_Position=vec4(2.,2.,2.,1.);}`;
const FSM=`in vec2 q;flat in vec3 c,cf,ls;out vec4 o;uniform sampler2DShadow sF;void main(){float r=dot(q,q);if(r>1.)discard;o=vec4((c+cf*textureLod(sF,ls,0.))*(1.-r),0.);}`;
/* ---- black water: ripples, what lies under it, what it mirrors ---- */
const FSRP=`in vec2 vT;out vec4 o;uniform sampler2D tC;uniform vec2 uPx,uSh;uniform vec4 uDr[8];void main(){vec2 u=vT+uSh;vec2 c=textureLod(tC,u,0.).xy;float l=textureLod(tC,u-vec2(uPx.x,0.),0.).x+textureLod(tC,u+vec2(uPx.x,0.),0.).x+textureLod(tC,u-vec2(0.,uPx.y),0.).x+textureLod(tC,u+vec2(0.,uPx.y),0.).x;float v=c.y+(l*.25-c.x)*1.15;v*=.982;float h=c.x+v;for(int i=0;i<8;i++){vec2 d=(vT-uDr[i].xy)/max(uDr[i].z,1e-4);h+=uDr[i].w*exp(-dot(d,d)*3.);}vec2 e=smoothstep(vec2(0.),vec2(.06),vT)*smoothstep(vec2(0.),vec2(.06),1.-vT);h*=mix(.9,1.,e.x*e.y);o=vec4(h*.9985,v,0.,1.);}`;
const VSW=`layout(location=0) in vec3 aP;uniform mat4 uVP;uniform float uY;out vec3 vP;void main(){vP=vec3(aP.x,uY,aP.z);gl_Position=uVP*vec4(vP,1.);}`;
const FSW=`in vec3 vP;out vec4 o;${LIB}
uniform sampler2D tC,tD,tHi,tRp;uniform mat4 uIVP,uVP,uPVP;uniform vec3 uEye,uWc;uniform vec2 uRes,uNF;uniform vec4 uP,uRc;uniform int nL;uniform vec4 lP[14],lC[14],lD[14],lA[14],lB[14];
float lin(float d){return 2.*uNF.x*uNF.y/((uNF.y+uNF.x)-(2.*d-1.)*(uNF.y-uNF.x));}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 V=uEye-vP;float dv=length(V);V/=dv;vec2 rp=(vP.xz-uRc.xy)/uRc.z+.5;float e=1./256.;float hx=textureLod(tRp,rp+vec2(e,0.),0.).x-textureLod(tRp,rp-vec2(e,0.),0.).x,hz=textureLod(tRp,rp+vec2(0.,e),0.).x-textureLod(tRp,rp-vec2(0.,e),0.).x;if(min(rp.x,rp.y)<.01||max(rp.x,rp.y)>.99){hx=0.;hz=0.;}
 float t=uP.y;vec2 n2=(textureLod(tNz,vP.xz*.32+vec2(t*.013,t*.009),0.).rg-.5)*.10+(textureLod(tNz,vP.xz*.95-vec2(t*.02,-t*.016),0.).gr-.5)*.05;vec3 N=normalize(vec3(-hx*3.2-n2.x*.55,1.,-hz*3.2-n2.y*.55));
 float zw=lin(gl_FragCoord.z);vec2 ur=u+N.xz*.045/(1.+dv*.25);float zb=lin(texelFetch(tD,ivec2(clamp(ur,0.,.999)*uRes),0).x);if(zb<zw){ur=u;zb=lin(texelFetch(tD,ivec2(u*uRes),0).x);}float dp=max(zb-zw,0.);vec3 ab=exp(-dp*vec3(1.35,.95,1.05)*uWc.x);vec3 under=textureLod(tC,ur,0.).rgb*ab;
 vec3 lit=vec3(0.),sp=vec3(0.);if(fCol.w>.001){float a=fatt(vP);if(a>.00005){float s=0.;float n0=ign(gl_FragCoord.xy,uP.z);for(int i=0;i<4;i++){float an=(float(i)+n0)*1.5708;vec4 q=fVP*vec4(vP+vec3(cos(an),0.,sin(an))*.05,1.);vec3 c=q.xyz/q.w*.5+.5;s+=textureLod(sF,c,0.);}s*=.25;vec3 L=normalize(fPos.xyz-vP);lit+=fCol.rgb*a*s*max(L.y,.05);vec3 h=normalize(L+V);sp+=fCol.rgb*a*s*pow(sat(dot(N,h)),420.)*26.;}}
 for(int i=0;i<nL;i++){vec3 l=lP[i].xyz-vP;float d2=dot(l,l),R=lP[i].w;if(d2>R*R)continue;l*=inversesqrt(d2);float q=1.-d2/(R*R);float at=q*q/(d2+.12);if(lC[i].w>.5&&lC[i].w<2.5)at*=smoothstep(lD[i].w,lB[i].w,dot(-l,lD[i].xyz));lit+=lC[i].rgb*at*max(l.y,0.)*.7;sp+=lC[i].rgb*at*pow(sat(dot(N,normalize(l+V))),260.)*14.;}
 vec3 mur=vec3(.012,.026,.023)*uWc.y;under+=mur*(lit*.8+uWc.z)*(1.-ab);
 float fr=.02+.98*pow(1.-sat(dot(N,V)),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 rc=vec3(.0015,.0022,.0022);float tt=.12+.2*ign(gl_FragCoord.xy,uP.z);for(int i=0;i<30;i++){vec3 Q=vP+R*tt;vec4 q=uVP*vec4(Q,1.);if(q.w<.06)break;vec2 k=q.xy/q.w*.5+.5;if(min(k.x,k.y)<0.||max(k.x,k.y)>1.)break;float zS=lin(texelFetch(tD,ivec2(k*uRes),0).x),df=q.w-zS;if(df>0.&&df<.15+tt*.2){vec4 h=uPVP*vec4(Q,1.);vec2 v=h.xy/h.w*.5+.5;vec2 ee=smoothstep(vec2(0.),vec2(.08),v)*smoothstep(vec2(0.),vec2(.08),1.-v);rc=mix(rc,min(textureLod(tHi,v,0.).rgb,vec3(5.)),ee.x*ee.y);break;}tt=tt*1.16+.05;}
 o=vec4(mix(under,rc,fr)+sp*(.04+fr),1.);}`;

function mk(type,src){const s=gl.createShader(type);gl.shaderSource(s,HEAD+src);gl.compileShader(s);return s;}
function prog(n,vs,fs){const p=gl.createProgram(),a=mk(gl.VERTEX_SHADER,vs),b=mk(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);return P[n]={p,a,b,n,u:null,s:null};}
function done(o){return !ext.par||gl.getProgramParameter(o.p,ext.par.COMPLETION_STATUS_KHR);}
function fin(o){if(o.u)return o;if(!gl.getProgramParameter(o.p,gl.LINK_STATUS))throw new Error('shader '+o.n+': '+(gl.getShaderInfoLog(o.a)||'')+(gl.getShaderInfoLog(o.b)||'')+(gl.getProgramInfoLog(o.p)||''));o.u={};o.s={};gl.useProgram(o.p);let un=0;const c=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<c;i++){const f=gl.getActiveUniform(o.p,i),k=f.name.replace(/\[0\]$/,''),l=gl.getUniformLocation(o.p,f.name);if(f.type===gl.SAMPLER_2D||f.type===gl.SAMPLER_2D_ARRAY||f.type===gl.SAMPLER_2D_SHADOW){gl.uniform1i(l,un);o.s[k]=[un++,f.type];}else o.u[k]=[l,f.type];}return o;}
let cur=null;
function use(n){const o=P[n];if(!o.u)fin(o);gl.useProgram(o.p);cur=o;return o;}
function U(k,v){const u=cur.u[k];if(!u)return;const l=u[0];switch(u[1]){case gl.FLOAT:typeof v==='number'?gl.uniform1f(l,v):gl.uniform1fv(l,v);break;case gl.INT:gl.uniform1i(l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(l,false,v);break;}}
function X(k,t){const s=cur.s[k];if(!s)return;gl.activeTexture(gl.TEXTURE0+s[0]);gl.bindTexture(s[1]===gl.SAMPLER_2D_ARRAY?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D,t);}
function tex(w,h,i,f,t,o={}){const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texStorage2D?gl.texStorage2D(gl.TEXTURE_2D,o.lv||1,i,w,h):0;const l=o.near?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,l);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.lv>1?gl.LINEAR_MIPMAP_LINEAR:l);const w1=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w1);if(o.cmp){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);}return x;}
function fbo(cs,d){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);cs.forEach((c,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,c,0));if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(cs.length>1)gl.drawBuffers(cs.map((c,i)=>gl.COLOR_ATTACHMENT0+i));if(!cs.length){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);}const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)throw new Error('framebuffer '+s);return f;}
function full(){gl.bindVertexArray(quadV);gl.drawArrays(gl.TRIANGLES,0,3);}
function to(f,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);}

/* ---- start: get the card ready, ask for all the shaders at once ---- */
function init(c){cv=c;gl=c.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl)return false;
 ext={cb:gl.getExtension('EXT_color_buffer_float'),an:gl.getExtension('EXT_texture_filter_anisotropic'),par:gl.getExtension('KHR_parallel_shader_compile'),inf:gl.getExtension('WEBGL_debug_renderer_info')};if(!ext.cb&&!gl.getExtension('EXT_color_buffer_half_float'))return false;
 quadV=gl.createVertexArray();gl.bindVertexArray(quadV);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 MATS.NAMES.forEach(n=>prog('m_'+n,FULL,MATS.FS(n)));prog('m_n',FULL,MATS.NRM);prog('m_z',FULL,MATS.NZ);
 prog('g',VS(0),FSG(0));prog('gk',VS(1),FSG(1));prog('d',VSD(0),'void main(){}');prog('dk',VSD(1),'void main(){}');
 prog('l',FULL,FSL);prog('ao',FULL,FSAO);prog('v',FULL,FSV);prog('vu',FULL,FSVU);prog('t',FULL,FST);prog('dn',FULL,FSDN);prog('up',FULL,FSUP);prog('ex',FULL,FSEX);prog('f',FULL,FSF);prog('e',VSE,FSE);prog('ek',VS(1).replace('uniform mat4 uVP,uM;','uniform mat4 uVP,uM;'),`in vec3 vP,vN,vO;in vec2 vUV;in vec4 vC;flat in uvec4 vM;out vec4 o;uniform sampler2D tAt;uniform vec4 uE;uniform vec3 uEye;void main(){if((vM.y&32u)==0u)discard;vec4 a=texture(tAt,vUV);vec2 q=vUV/.1953125;vec2 d=(q-vec2(.285,.485))/vec2(.265,.155);float m=smoothstep(1.,.35,dot(d,d));float am=smoothstep(.02,.25,a.r-a.b*1.15);vec3 g=vec3(1.,.50,.10)*m*(.12+am*1.6)*a.g*1.7;vec2 e=(q-vec2(.722,.405))/vec2(.030,.018),e2=(q-vec2(.957,.425))/vec2(.030,.018);float ey=smoothstep(1.,.0,dot(e,e))+smoothstep(1.,.0,dot(e2,e2));o=vec4((g*uE.x+vec3(.75,.85,1.)*ey*uE.y)*vC.a,1.);}`);
 prog('p',VSP,FSP);prog('m',VSM,FSM);prog('rp',FULL,FSRP);prog('w',VSW,FSW);
 return true;}
function compiled(){let n=0,t=0;for(const k in P){t++;if(P[k].u||done(P[k]))n++;}return n/t;}
/* one surface per call, so the loading screen keeps moving */
let mi=0,mTmp;
function bakeStep(){const N=MATS.NAMES.length,S=MATS.SIZE,lv=Math.log2(S)+1;
 if(!mi){const arr=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,S,S,N);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(ext.an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.an.TEXTURE_MAX_ANISOTROPY_EXT,8);return t;};texA=arr();texB=arr();
  mTmp={h:tex(S,S,gl.RGBA16F,0,0,{near:1})};mTmp.f=gl.createFramebuffer();mTmp.g=gl.createFramebuffer();
  noise=tex(256,256,gl.RGBA8,0,0,{lv:9,rep:1});const f=fbo([noise]);use('m_z');to(f,256,256);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);full();gl.bindTexture(gl.TEXTURE_2D,noise);gl.generateMipmap(gl.TEXTURE_2D);gl.deleteFramebuffer(f);}
 if(mi<N){gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,mTmp.f);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,texA,0,mi);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,mTmp.h,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,S,S);use('m_'+MATS.NAMES[mi]);full();
  gl.bindFramebuffer(gl.FRAMEBUFFER,mTmp.g);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,texB,0,mi);use('m_n');X('tH',mTmp.h);U('uK',MATS.KN[mi]*1.4);full();gl.deleteProgram(P['m_'+MATS.NAMES[mi]].p);delete P['m_'+MATS.NAMES[mi]];}
 mi++;if(mi===N){for(const t of [texA,texB]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}gl.deleteTexture(mTmp.h);gl.deleteFramebuffer(mTmp.f);gl.deleteFramebuffer(mTmp.g);}
 return mi/N;}
function setAtlas(canvas){if(atlas)gl.deleteTexture(atlas);const n=canvas.width;atlas=tex(n,n,gl.RGBA8,0,0,{lv:Math.log2(n)+1});gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);if(ext.an)gl.texParameterf(gl.TEXTURE_2D,ext.an.TEXTURE_MAX_ANISOTROPY_EXT,8);}
/* the little screen in your hand */
function setTab(cv2){if(!T.tab)T.tab=tex(cv2.width,cv2.height,gl.RGBA8);gl.bindTexture(gl.TEXTURE_2D,T.tab);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cv2);}
function patchAtlas(canvas,x,y){gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,canvas);gl.generateMipmap(gl.TEXTURE_2D);}

/* ---- render targets ---- */
const BL=5;
function targets(){const w=Math.max(16,Math.round(W*scale)&~1),h=Math.max(16,Math.round(H*scale)&~1);if(w===RW&&h===RH)return;RW=w;RH=h;for(const k in F){if(F[k]!==F.fs&&F[k]!==F.fa&&k!=='ex0'&&k!=='ex1'&&k!=='r0'&&k!=='r1'&&k!=='cam')gl.deleteFramebuffer(F[k]);}const keep={sf:1,sa:1,ex0:1,ex1:1,r0:1,r1:1,tab:1,cam:1};for(const k in T)if(!keep[k]){gl.deleteTexture(T[k]);delete T[k];}
 T.g0=tex(w,h,gl.RGBA8,0,0,{near:1});T.g1=tex(w,h,gl.RGB10_A2,0,0,{near:1});T.d=tex(w,h,gl.DEPTH_COMPONENT24,0,0,{near:1});T.d2=tex(w,h,gl.DEPTH_COMPONENT24,0,0,{near:1});T.l=tex(w,h,gl.RGBA16F);T.cp=tex(w,h,gl.RGBA16F);F.cp=fbo([T.cp]);
 F.g=fbo([T.g0,T.g1],T.d);F.l=fbo([T.l]);F.fw=fbo([T.l],T.d2);F.d2=fbo([],T.d2);F.gd=fbo([],T.d);
 const hw=w>>1,hh=h>>1;T.ao=tex(hw,hh,gl.RG8,0,0,{near:1});F.ao=fbo([T.ao]);T.v=tex(hw,hh,gl.RGBA16F,0,0,{near:1});F.v=fbo([T.v]);
 T.h0=tex(w,h,gl.RGBA16F);T.h1=tex(w,h,gl.RGBA16F);F.h0=fbo([T.h0]);F.h1=fbo([T.h1]);
 let bw=w,bh=h;for(let i=0;i<BL;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);T['b'+i]=tex(bw,bh,gl.R11F_G11F_B10F);F['b'+i]=fbo([T['b'+i]]);T['b'+i].w=bw;T['b'+i].h=bh;}
 fresh=true;}
let fresh=true;
const FSZ=1024,ASZ=512;
function fixed(){T.sf=tex(FSZ,FSZ,gl.DEPTH_COMPONENT24,0,0,{cmp:1});F.fs=fbo([],T.sf);T.sa=tex(ASZ*4,ASZ,gl.DEPTH_COMPONENT24,0,0,{cmp:1});F.fa=fbo([],T.sa);T.ex0=tex(1,1,gl.RGBA16F,0,0,{near:1});T.ex1=tex(1,1,gl.RGBA16F,0,0,{near:1});F.ex0=fbo([T.ex0]);F.ex1=fbo([T.ex1]);T.r0=tex(256,256,gl.RGBA16F);T.r1=tex(256,256,gl.RGBA16F);F.r0=fbo([T.r0]);F.r1=fbo([T.r1]);for(const k of ['r0','r1']){to(F[k],256,256);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}}
function size(w,h,s){W=w;H=h;if(s)scale=s;cv.width=w;cv.height=h;if(!F.fs)fixed();targets();}

/* ---- meshes: MB (mesh.js) hands over packed vertices ---- */
function mesh(m){if(!m.n)return null;const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,m.bytes(),gl.STATIC_DRAW);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);const ix=m.index();gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 const S=32;for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.FLOAT,false,S,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,S,12);gl.vertexAttribPointer(2,2,gl.FLOAT,false,S,16);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,S,24);gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,S,28);gl.bindVertexArray(null);
 return {v,b,e,n:ix.length,t:ix instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bb:m.bounds()};}
/* skinned: 36 bytes a corner: place, bump, picture spot, colour, surface, 4 bones, 4 weights */
function skinMesh(buf,ix){const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);const S=36;for(let i=0;i<7;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.FLOAT,false,S,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,S,12);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,S,16);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,S,20);gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,S,24);gl.vertexAttribIPointer(5,4,gl.UNSIGNED_BYTE,S,28);gl.vertexAttribPointer(6,4,gl.UNSIGNED_BYTE,true,S,32);gl.bindVertexArray(null);return {v,b,e,n:ix.length,t:ix instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT};}
function free(m){if(!m)return;gl.deleteVertexArray(m.v);gl.deleteBuffer(m.b);gl.deleteBuffer(m.e);}
const ID=M4.id();let draws=0;
function draw(m){gl.bindVertexArray(m.v);gl.drawElements(gl.TRIANGLES,m.n,m.t,0);draws++;}

/* ---- particles and dust ---- */
let pV,pB,pData=new Float32Array(12*700),mV,mN=1400,rip=0,ripC=[0,0],drops=[];
function initParts(){const q=new Float32Array([-1,-1,1,-1,-1,1,1,1]);const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,q,gl.STATIC_DRAW);pV=gl.createVertexArray();gl.bindVertexArray(pV);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);pB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pB);gl.bufferData(gl.ARRAY_BUFFER,pData.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(1+i,1);}
 mV=gl.createVertexArray();gl.bindVertexArray(mV);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);const d=new Float32Array(mN*4),r=RNG(77);for(let i=0;i<d.length;i++)d[i]=r();const mb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(1,1);gl.bindVertexArray(null);}

/* ---- one frame ---- */
const HAL=[];for(let i=1;i<=16;i++){const h=(n,b)=>{let f=1,r=0;while(n>0){f/=b;r+=f*(n%b);n=Math.floor(n/b);}return r;};HAL.push([h(i,2)-.5,h(i,3)-.5]);}
let pvp=null,hi=0,ex=0,tiles=[null,null,null,null];
const NEAR=.045,FAR=70;
function setL(S,L){U('nL',L.n);if(L.n){U('lP',L.P);U('lC',L.C);U('lD',L.D);U('lA',L.A);U('lB',L.B);}U('lVP',L.VP);}
function setF(S){const f=S.flash;U('fPos',[f.p[0],f.p[1],f.p[2],f.range||24]);U('fDir',[f.d[0],f.d[1],f.d[2],f.tan]);U('fR',[...f.r,0]);U('fU',[...f.u,0]);U('fCol',[f.c[0]*f.i,f.c[1]*f.i,f.c[2]*f.i,f.i]);U('fVP',f.vp);X('sF',T.sf);X('sA',T.sa);X('tNz',noise);}
function depthList(vp,list,sk){use('d');U('uVP',vp);for(const o of list){if(!o.mesh)continue;U('uM',o.m||ID);draw(o.mesh);}if(sk&&sk.length){use('dk');U('uVP',vp);for(const o of sk){U('uM',o.m||ID);U('uBn',o.bones);for(const q of o.parts)draw(q);}}}
const LP={P:new Float32Array(56),C:new Float32Array(56),D:new Float32Array(56),A:new Float32Array(56),B:new Float32Array(56),VP:new Float32Array(64),n:0};
function lights(S){const e=S.cam.p,L=LP;let a=S.lights.filter(l=>l.i>.003);for(const l of a){const d=V.dist(l.p,e);l._k=(l.i*(l.c[0]+l.c[1]+l.c[2])*(l.key||1))/(1+Math.max(0,d-l.r*.5)*Math.max(0,d-l.r*.5)*.12);}a.sort((x,y)=>y._k-x._k);a=a.slice(0,14);
 const om=out?null:a.find(l=>l.kind===3);let sh=om||out?[]:a.filter(l=>l.sh&&l.kind===1).slice(0,4);
 if(!out)for(let i=0;i<4;i++)if(tiles[i]&&(om||!sh.includes(tiles[i])))tiles[i]=null;
 const rend=(i,l,vp,near,far)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,F.fa);gl.enable(gl.SCISSOR_TEST);gl.scissor(i*ASZ,0,ASZ,ASZ);gl.viewport(i*ASZ,0,ASZ,ASZ);gl.clear(gl.DEPTH_BUFFER_BIT);const c=S.casters(l.p,l.r,l);depthList(vp,c.list,c.sk);gl.disable(gl.SCISSOR_TEST);};
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);gl.disable(gl.CULL_FACE);
 if(om){const pj=M4.persp(PI/2,1,.05,om.r),D=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];for(let i=0;i<4;i++){const vp=M4.mul(pj,M4.look(om.p,V.add(om.p,D[i])));LP.VP.set(vp,i*16);rend(i,om,vp);}}
 else for(const l of sh){let i=tiles.indexOf(l);let nw=false;if(i<0){i=tiles.indexOf(null);tiles[i]=l;nw=true;}l._t=i;const mv=l.move||nw||!l._vp;if(mv)l._vp=M4.mul(M4.persp(Math.min(2.6,Math.acos(l.co)*2+.06),1,.05,l.r),M4.look(l.p,V.add(l.p,l.d)));LP.VP.set(l._vp,i*16);if(mv||l.dirty||S.moving(l)){rend(i,l,l._vp);l.dirty=false;l._was=true;}}
 gl.disable(gl.POLYGON_OFFSET_FILL);
 L.n=a.length;a.forEach((l,i)=>{const s=l.kind===3?3:(l.kind===1?(sh.includes(l)?2:1):0),b=(s===1&&l.rbox)||l.box||[-1e4,-1e4,-1e4,1e4,1e4,1e4];L.P.set([l.p[0],l.p[1],l.p[2],l.r],i*4);L.C.set([l.c[0]*l.i,l.c[1]*l.i,l.c[2]*l.i,s],i*4);const d=l.d||[0,-1,0];L.D.set([d[0],d[1],d[2],l.co===undefined?-1:l.co],i*4);L.A.set([b[0],b[1],b[2],l._t||0],i*4);L.B.set([b[3],b[4],b[5],l.ci===undefined?1:l.ci],i*4);});return L;}
function render(S){if(!gl||gl.isContextLost())return;targets();frame++;draws=0;const c=S.cam,w=RW,h=RH;const j=HAL[frame%16],as=w/h;
 const f=[Math.sin(c.yaw)*Math.cos(c.pitch),Math.sin(c.pitch),-Math.cos(c.yaw)*Math.cos(c.pitch)];let r=[Math.cos(c.yaw),0,Math.sin(c.yaw)],u=V.cross(r,f);if(c.roll){const cr=Math.cos(c.roll),sr=Math.sin(c.roll),r2=V.add(V.mul(r,cr),V.mul(u,sr));u=V.sub(V.mul(u,cr),V.mul(r,sr));r=r2;}
 const view=M4.view(c.p,r,u,f),pj=M4.persp(c.fov,as,NEAR,FAR),vp0=M4.mul(pj,view),pjj=new Float32Array(pj);pjj[8]+=j[0]*2/w;pjj[9]+=j[1]*2/h;const vp=M4.mul(pjj,view),ivp=M4.inv(vp);if(!pvp||S.cut)pvp=vp0;S.cam.f=f;S.cam.r=r;S.cam.u=u;S.cam.vp=vp0;
 const fl=S.flash;gl.disable(gl.BLEND);gl.colorMask(true,true,true,true);
 /* flashlight's shadow map */
 fl.vp=M4.mul(M4.persp(Math.atan(fl.tan)*2+.02,1,.06,fl.range||24),M4.view(fl.p,fl.r,fl.u,fl.d));
 if(fl.i>.001){to(F.fs,FSZ,FSZ);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.4,2.5);gl.disable(gl.CULL_FACE);const k=S.casters(fl.p,fl.range||24,fl);depthList(fl.vp,k.list,k.sk);gl.disable(gl.POLYGON_OFFSET_FILL);}
 const L=lights(S);
 /* surfaces */
 to(F.g,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
 const gb=n=>{use(n);U('uVP',vp);X('tA',texA);X('tB',texB);X('tAt',atlas);X('tNz',noise);U('uWet',S.wet||0);U('uDirt',S.dirt===undefined?1:S.dirt);U('uDecal',0);U('uTint',[1,1,1]);};
 gb('g');let two=false;for(const o of S.list){if(!o.mesh)continue;U('uM',o.m||ID);if(o.tint)U('uTint',o.tint);if(!!o.two!==two){two=!!o.two;two?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE);}draw(o.mesh);if(o.tint)U('uTint',[1,1,1]);}if(two)gl.enable(gl.CULL_FACE);
 if(S.skins.length){gb('gk');gl.disable(gl.CULL_FACE);for(const o of S.skins){U('uM',o.m||ID);U('uBn',o.bones);U('uTint',o.tint||[1,1,1]);for(const q of o.parts)draw(q);}gl.enable(gl.CULL_FACE);}
 /* stains, papers, signs: painted over what is there */
 if(S.decals.length){gb('g');U('uDecal',1);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1.5,-3);gl.disable(gl.CULL_FACE);for(const o of S.decals){if(!o.mesh)continue;U('uM',o.m||ID);draw(o.mesh);}gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);}
 const vq=M4.persp(.95,as,.02,6);vq[8]+=j[0]*2/w;vq[9]+=j[1]*2/h;const vpv=M4.mul(vq,view),cw=M4.basis(r,u,V.mul(f,-1),c.p);if(S.view&&S.view.length){gb('g');gl.depthRange(0,.02);U('uVP',vpv);for(const o of S.view){U('uM',M4.mul(cw,o.m));draw(o.mesh);}gl.depthRange(0,1);}
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthMask(false);
 const time=S.time,fr=frame%64,NF=[NEAR,FAR],res=[w,h];
 to(F.ao,w>>1,h>>1);use('ao');X('tD',T.d);X('tG1',T.g1);U('uIVP',ivp);U('uVP',vp);U('uRes',res);U('uNF',NF);U('uP',[0,time,fr,0]);full();
 /* light */
 to(F.l,w,h);use('l');setF(S);setL(S,L);X('tG0',T.g0);X('tG1',T.g1);X('tD',T.d);X('tAO',T.ao);X('tHi',T['h'+hi]);U('uIVP',ivp);U('uVP',vp);U('uPVP',pvp);U('uEye',c.p);U('uAmb',S.amb);U('uFog',[0,0,0]);U('uFace',S.face||[0,0,0]);U('uP',[S.fog,time,fr,S.near||0]);U('uRes',res);U('uNF',NF);const b=fl.b||fl.p;U('fB',[b[0],b[1],b[2],6]);U('fBc',[...(fl.bc||[0,0,0]),0]);full();
 /* things drawn on top, sorted against what is there */
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.gd);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.d2);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
 if(S.water){const q=S.water;ripples(S);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.l);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.cp);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);to(F.fw,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);use('w');setF(S);setL(S,L);U('uVP',vp);U('uIVP',ivp);U('uPVP',pvp);U('uEye',c.p);U('uY',q.y);U('uWc',q.c||[1,1,.02]);U('uRes',res);U('uNF',NF);U('uP',[0,time,fr,0]);U('uRc',[ripC[0],ripC[1],RPS,0]);X('tC',T.cp);X('tD',T.d);X('tHi',T['h'+hi]);X('tRp',T['r'+rip]);for(const m of q.meshes)draw(m);gl.depthMask(false);}
 to(F.fw,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);
 if(S.glow.length){gl.blendFunc(gl.ONE,gl.ONE);use('e');U('uVP',vp);U('uEye',c.p);X('tAt',atlas);X('tNz',noise);if(T.tab)X('tTb',T.tab);for(const o of S.glow){if(o.view){gl.depthRange(0,.02);U('uVP',vpv);U('uM',M4.mul(cw,o.m));U('uE',[...o.e,1]);U('uK',[o.k||0,time,0,0]);draw(o.mesh);gl.depthRange(0,1);U('uVP',vp);continue;}U('uM',o.m||ID);U('uE',[...o.e,o.a===undefined?1:o.a]);U('uK',[o.k||0,time+(o.t||0),S.fog*.6,0]);if(o.tex)X('tTb',T[o.tex]);if(o.k===4){gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);draw(o.mesh);gl.blendFunc(gl.ONE,gl.ONE);}else draw(o.mesh);}}
 const sk=S.skins.filter(o=>o.eyes&&o.facePart);if(sk.length){gl.blendFunc(gl.ONE,gl.ONE);use('ek');U('uVP',vp);X('tAt',atlas);U('uEye',c.p);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-1);for(const o of sk){U('uM',o.m||ID);U('uBn',o.bones);U('uE',[o.eyes[0],o.eyes[1],0,0]);draw(o.facePart);}gl.disable(gl.POLYGON_OFFSET_FILL);}
 if(S.parts.length){const n=Math.min(700,S.parts.length);for(let i=0;i<n;i++)pData.set(S.parts[i],i*12);gl.bindBuffer(gl.ARRAY_BUFFER,pB);gl.bufferSubData(gl.ARRAY_BUFFER,0,pData.subarray(0,n*12));use('p');U('uVP',vp);U('uR',r);U('uU',u);U('uNF',NF);X('tD',T.d);X('tNz',noise);gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(pV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.enable(gl.DEPTH_TEST);}
 if(S.dust>0){gl.blendFunc(gl.ONE,gl.ONE);use('m');setF(S);U('uVP',vp);U('uR',r);U('uU',u);U('uEye',c.p);U('uK',[time,...(S.dustC||[0,0,0])]);gl.bindVertexArray(mV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.floor(mN*S.dust));}
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 /* the air */
 to(F.v,w>>1,h>>1);use('v');setF(S);setL(S,L);X('tD',T.d);U('uIVP',ivp);U('uEye',c.p);U('uFogA',S.fogA||[0,0,0]);U('uP',[S.fog,time,fr,0]);U('uRes',res);full();
 to(F.l,w,h);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.SRC_ALPHA);use('vu');X('tV',T.v);X('tD',T.d);U('uRes',res);U('uNF',NF);full();gl.disable(gl.BLEND);
 /* steady */
 const hn=1-hi;to(F['h'+hn],w,h);use('t');X('tC',T.l);X('tHi',T['h'+hi]);X('tD',T.d);U('uIVP',ivp);U('uPVP',pvp);U('uRes',res);U('uP',[fresh||S.cut?1:0,S.shaky||0,0,0]);full();hi=hn;fresh=false;pvp=vp0;
 /* bloom + how bright it is */
 let src=T['h'+hi],sw=w,sh=h;for(let i=0;i<BL;i++){const t=T['b'+i];to(F['b'+i],t.w,t.h);use('dn');X('tC',src);U('uPx',[1/sw,1/sh]);U('uK',i?0:1);full();src=t;sw=t.w;sh=t.h;}
 to(F['ex'+(1-ex)],1,1);use('ex');X('tC',T.b3);X('tP',T['ex'+ex]);U('uK',[Math.min(1,(S.dt||.016)*1.1),S.cut?1:0]);full();ex=1-ex;
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=BL-1;i>0;i--){const t=T['b'+i],q=T['b'+(i-1)];to(F['b'+(i-1)],q.w,q.h);use('up');X('tC',t);U('uPx',[1/t.w,1/t.h]);U('uK',.85);full();}gl.disable(gl.BLEND);
 /* film */
 const p=S.post;out?(gl.bindFramebuffer(gl.FRAMEBUFFER,F.cam),gl.viewport(out[0],out[1],W,H)):to(null,W,H);use('f');X('tC',T['h'+hi]);X('tB',T.b0);X('tX',T['ex'+ex]);X('tNz',noise);X('tAt',atlas);U('uRes',[W,H]);U('uP',[time%97,p.exp,0,0]);U('uG',[p.glitch||0,p.lens===undefined?.10:p.lens,p.ca===undefined?1:p.ca,p.sat===undefined?.86:p.sat]);U('uH',[p.vig===undefined?1:p.vig,p.grain===undefined?.055:p.grain,p.bloom===undefined?.10:p.bloom,p.sharp===undefined?.55:p.sharp]);U('uSh',p.sh||[.90,1.0,1.05]);U('uHi',p.hi||[1.05,1.0,.92]);U('uFl',p.fade||[0,0,0,0]);U('uFc',p.face||[0,0,1,0]);full();}
/* a second, small look at the world, painted into one square of the monitors' sheet (Night Watch): its own targets, no lamp shadows */
let out=null,alt=null;const CW=288,CH2=180,CN=3;
function feed(S,i){if(!T.cam){T.cam=tex(CW*CN,CH2*CN,gl.RGBA8);F.cam=fbo([T.cam]);gl.viewport(0,0,CW*CN,CH2*CN);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);}
 if(!alt){const t={},f={};for(const k of ['sf','sa','r0','r1','cam'])t[k]=T[k];for(const k of ['fs','fa','r0','r1','cam'])f[k]=F[k];for(const k of ['ex0','ex1']){t[k]=tex(1,1,gl.RGBA16F,0,0,{near:1});f[k]=fbo([t[k]]);}alt={T:t,F:f,RW:0,RH:0,W:CW,H:CH2,scale:1,hi:0,ex:0,pvp:null};}
 const m={T,F,RW,RH,W,H,scale,hi,ex,pvp,fresh,cut:S.cut,wa:S.water};const go=o=>{T=o.T;F=o.F;RW=o.RW;RH=o.RH;W=o.W;H=o.H;scale=o.scale;hi=o.hi;ex=o.ex;pvp=o.pvp;};go(alt);out=[(i%CN)*CW,Math.floor(i/CN)*CH2];S.cut=true;S.water=null;try{render(S);}finally{alt.RW=RW;alt.RH=RH;alt.hi=hi;alt.ex=ex;out=null;go(m);fresh=m.fresh;S.cut=m.cut;S.water=m.wa;}}
const cell=i=>[(i%CN)/CN,Math.floor(i/CN)/CN,(i%CN+1)/CN,(Math.floor(i/CN)+1)/CN];
/* ripples follow the player around on a 20 m square */
const RPS=20;
function ripples(S){const e=S.cam.p,st=RPS/256,cx=Math.round(e[0]/st)*st,cz=Math.round(e[2]/st)*st;const dx=(cx-ripC[0])/RPS,dz=(cz-ripC[1])/RPS;ripC=[cx,cz];const D=new Float32Array(32);drops.slice(0,8).forEach((d,i)=>D.set([(d[0]-cx)/RPS+.5,(d[1]-cz)/RPS+.5,d[2]/RPS,d[3]],i*4));drops=[];gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);for(let k=0;k<2;k++){const n=1-rip;to(F['r'+n],256,256);use('rp');X('tC',T['r'+rip]);U('uPx',[1/256,1/256]);U('uSh',k?[0,0]:[dx,dz]);U('uDr',k?new Float32Array(32):D);full();rip=n;}}
function drop(x,z,r,a){if(drops.length<8)drops.push([x,z,r,a]);}
return {feed,cell,init,compiled,bakeStep,setAtlas,setTab,patchAtlas,size,mesh,skinMesh,free,render,initParts,drop,
 get gl(){return gl;},get draws(){return draws;},get scale(){return scale;},set scale(s){scale=s;},get res(){return [RW,RH];},cut:()=>{fresh=true;pvp=null;},resetTiles:()=>{tiles=[null,null,null,null];},
 gpu:()=>gl&&ext.inf?gl.getParameter(ext.inf.UNMASKED_RENDERER_WEBGL):'',waterMesh:(x0,z0,x1,z1)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([x0,0,z0,x1,0,z0,x1,0,z1,x0,0,z1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([0,2,1,0,3,2]),gl.STATIC_DRAW);gl.bindVertexArray(null);return {v,b,e,n:6,t:gl.UNSIGNED_SHORT};}};
})();
