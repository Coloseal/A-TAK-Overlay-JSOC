/* ROLL CALL - every surface in the bunker, made by the graphics card while the game loads (no picture files).
   Each one gives colour + roughness, and height + metal + how much of it takes paint; bumps are worked out from the height. */
const MAT={CONCRETE:0,FLOOR:1,PLASTER:2,TILE:3,LINO:4,RUST:5,PAINT:6,STEEL:7,TREAD:8,WOOD:9,FABRIC:10,CARD:11,CEIL:12,BRICK:13,RUBBER:14,FLESH:15,CLOTH:16,ROCK:17,DIRT:18};
/* how many times each repeats per metre */
const MSC=[.5,.4,.5,1,.8333,.8,.7,.8,1.25,.7,1.4,1,.8333,.8,1.5,2.2,2.5,.35,.6];
const MATS=(()=>{
const NOISE=`
uvec2 hsh(uvec2 v){v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;return v;}
vec2 h22(vec2 c){uvec2 u=hsh(uvec2(ivec2(floor(c))+ivec2(4096)));return vec2(u&0xffffu)/65535.;}
float h12(vec2 c){return h22(c).x;}
float vn(vec2 p,vec2 per){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h12(a),h12(vec2(b.x,a.y)),f.x),mix(h12(vec2(a.x,b.y)),h12(b),f.x),f.y);}
float fbm(vec2 p,vec2 per,int o){float s=0.,a=.5,t=0.;for(int i=0;i<o;i++){s+=a*vn(p,per);t+=a;p=p*2.+17.;per*=2.;a*=.5;}return s/t;}
vec3 vor(vec2 p,vec2 per){vec2 i=floor(p),f=p-i;float d1=9.,d2=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 r=g+h22(c)-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;id=h22(c+77.).y;}else if(d<d2)d2=d;}return vec3(sqrt(d1),sqrt(d2)-sqrt(d1),id);}
float crk(vec2 p,vec2 per){vec2 q=p+(vec2(fbm(p*3.,per*3.,3),fbm(p*3.+9.,per*3.,3))-.5)*.9;return vor(q,per).y;}
`;
const DEF={
CONCRETE:`float big=fbm(p*3.,vec2(3),5),mid=fbm(p*14.,vec2(14),4),fine=fbm(p*70.,vec2(70),3);float c=smoothstep(.011,.0,crk(p*3.,vec2(3)))*smoothstep(.5,.62,fbm(p*2.+5.,vec2(2),3));
 vec3 pt=vor(p*26.,vec2(26));float pit=smoothstep(.15,.05,pt.x)*step(.70,pt.z);float l=abs(fract(p.y*3.)-.5)*2.;l=smoothstep(.985,1.,l);vec2 hq=fract(p*vec2(2.,3.)+vec2(0.,.5))-.5;float hole=smoothstep(.045,.03,length(hq*vec2(1.,.667)));
 h=.62+.22*(big-.5)+.16*(mid-.5)+.10*(fine-.5)-.26*pit-.40*c-.10*l-.42*hole;float st=smoothstep(.45,.78,fbm(vec2(p.x*9.,p.y),vec2(9,1),4));
 alb=mix(vec3(.20,.20,.196),vec3(.36,.352,.335),big*.55+mid*.45);alb*=.82+.36*fine;alb*=1.-.40*st;alb*=1.-.75*c;alb*=1.-.45*pit;alb*=1.-.75*hole;alb=mix(alb,alb*vec3(.86,.78,.64),smoothstep(.5,.8,mid)*.6);ro=.88-.16*st+.10*(fine-.5);`,
FLOOR:`float big=fbm(p*3.,vec2(3),5),mid=fbm(p*12.,vec2(12),4),fine=fbm(p*64.,vec2(64),3);float c=smoothstep(.009,.0,crk(p*2.,vec2(2)))*smoothstep(.42,.58,fbm(p*2.+3.,vec2(2),3));
 float sx=smoothstep(.70,.86,fbm(vec2(p.x*3.,p.y*90.),vec2(3,90),3)),sy=smoothstep(.72,.88,fbm(vec2(p.x*90.,p.y*3.),vec2(90,3),3));vec3 pt=vor(p*40.,vec2(40));float gr=step(.6,pt.z)*smoothstep(.35,.1,pt.x);
 h=.6+.16*(big-.5)+.10*(mid-.5)+.09*(fine-.5)-.42*c-.05*(sx+sy)-.05*gr;alb=mix(vec3(.105,.103,.10),vec3(.235,.228,.212),mid*.6+big*.4);alb*=.80+.4*fine;alb+=.035*(sx+sy);alb*=1.-.8*c;alb*=1.-.25*gr;ro=mix(.46,.86,smoothstep(.34,.66,big))+.08*(fine-.5);`,
PLASTER:`float n=fbm(p*5.,vec2(5),5),e=fbm(p*26.,vec2(26),3),f2=fbm(p*80.,vec2(80),2);vec3 v=vor(p*10.+(n-.5)*2.,vec2(10));float k=n+.13*(e-.5)+.05*(v.x-.4);float pl=smoothstep(.605,.622,k),lip=smoothstep(.560,.606,k)*(1.-pl);
 float hair=smoothstep(.028,.0,crk(p*6.,vec2(6)))*(1.-pl)*smoothstep(.40,.58,n);h=mix(.66+.03*(e-.5)+.02*f2+.24*lip,.34+.22*(fbm(p*34.,vec2(34),3)-.5),pl)-.22*hair;
 alb=mix(vec3(.55,.55,.52)*(.80+.30*e)*(.93+.1*f2),vec3(.27,.245,.21)*(.55+.9*fbm(p*18.,vec2(18),3)),pl);alb*=1.-.6*hair;alb*=mix(1.,.72,smoothstep(.5,.7,fbm(vec2(p.x*12.,p.y*1.),vec2(12,1),4)));alb+=.10*lip;ro=mix(.52+.18*e,.93,pl);mk=1.-pl;`,
TILE:`vec2 q=p*8.,id=floor(q),f=fract(q);vec2 r=h22(mod(id,8.)+3.);float b=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float g=smoothstep(.018,.05,b),bv=smoothstep(.018,.10,b);float cr=step(.80,r.x)*smoothstep(.055,0.,crk(p*9.+r*0.,vec2(9)));float ms=step(.965,r.y);
 float d=fbm(p*4.,vec2(4),5),e=fbm(p*40.,vec2(40),3);h=.22+.55*bv+.16*((f.x-.5)*(r.x-.5)+(f.y-.5)*(r.y-.5))*g-.25*cr;h=mix(h,.14+.16*e,ms*g);
 alb=mix(vec3(.115,.105,.085),vec3(.60,.62,.585)*(.82+.22*r.x),g);float dd=smoothstep(.45,.78,d+.25*(1.-bv)*g);alb=mix(alb,alb*vec3(.60,.50,.34),dd*.75);alb*=1.-.7*cr;alb=mix(alb,vec3(.20,.175,.14)*(.6+.8*e),ms*g);ro=mix(.92,.12+.42*dd+.07*e,g);ro=mix(ro,.92,ms*g);`,
LINO:`vec2 q=p*4.,id=floor(q),f=fract(q);vec2 r=h22(mod(id,4.)+9.);float ch=mod(id.x+id.y,2.);float b=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float g=smoothstep(.0,.010,b);float w=fbm(p*5.,vec2(5),5),e=fbm(p*50.,vec2(50),3);float mar=fbm(p*9.+r*5.,vec2(9),4);
 float tr=smoothstep(.60,.64,w+.08*(e-.5));h=.6+.05*(e-.5)+.10*(r.x-.5)-.35*(1.-g)-.22*tr;alb=mix(vec3(.055,.075,.062),vec3(.36,.345,.29),ch)*(.72+.5*mar)*(.9+.2*r.y);alb=mix(alb,vec3(.15,.13,.105)*(.6+.8*e),tr);alb*=mix(.35,1.,g);alb*=1.-.30*smoothstep(.45,.7,fbm(p*3.+2.,vec2(3),4));ro=mix(.30+.34*w,.88,tr)+.08*(e-.5);`,
RUST:`float n=fbm(p*6.,vec2(6),5),e=fbm(p*34.,vec2(34),4),f2=fbm(p*110.,vec2(110),2);vec3 v=vor(p*16.+(n-.5)*3.,vec2(16));float fl=smoothstep(.52,.60,n+.14*(v.x-.4));h=.5+.22*(e-.5)+.22*fl*(.6+.4*v.y)+.10*(f2-.5);
 alb=mix(vec3(.125,.060,.030),vec3(.33,.155,.062),e);alb=mix(alb,vec3(.085,.066,.055),fl*.75);alb=mix(alb,vec3(.42,.235,.10),smoothstep(.66,.82,e)*.6);alb*=.78+.44*f2;ro=.86-.10*fl;me=.25*fl;mk=.35;`,
PAINT:`float n=fbm(p*5.,vec2(5),5),e=fbm(p*30.,vec2(30),4),o=fbm(p*130.,vec2(130),2);float sx=smoothstep(.74,.84,fbm(vec2(p.x*2.,p.y*120.),vec2(2,120),3)),sy=smoothstep(.76,.86,fbm(vec2(p.x*110.,p.y*2.+5.),vec2(110,2),3));float k=n+.22*(e-.5);float cp=smoothstep(.655,.672,k),ha=smoothstep(.58,.665,k)*(1.-cp);
 h=.68+.02*(o-.5)-.20*cp+.05*(e-.5)*cp-.05*(sx+sy);vec3 rs=mix(vec3(.070,.036,.022),vec3(.205,.092,.040),e*.7+.3*o);alb=mix(vec3(.50)*(.86+.2*n),rs,cp);alb=mix(alb,alb*vec3(.72,.48,.30),ha*.8);alb+=.05*(sx+sy)*(1.-cp);alb*=1.-.35*smoothstep(.5,.75,fbm(vec2(p.x*14.,p.y*1.),vec2(14,1),4));ro=mix(.36+.20*n+.12*(sx+sy),.88,cp);me=.15*cp;mk=1.-cp;`,
STEEL:`float n=fbm(p*5.,vec2(5),5),br=fbm(vec2(p.x*2.,p.y*220.),vec2(2,220),3),e=fbm(p*40.,vec2(40),3);float sx=smoothstep(.72,.82,fbm(vec2(p.x*3.,p.y*70.+7.),vec2(3,70),3));float rs=smoothstep(.66,.74,n+.15*(e-.5));h=.6+.03*(br-.5)-.05*sx+.10*rs*(e-.3);
 alb=mix(vec3(.40,.405,.41)*(.78+.3*br),vec3(.20,.10,.05)*(.6+.8*e),rs);alb*=1.-.35*smoothstep(.4,.7,n);ro=mix(.26+.24*n+.10*br,.86,rs);me=1.-.85*rs;mk=1.-rs;`,
TREAD:`vec2 q=p*8.,id=floor(q),f=fract(q)-.5;float a=mod(id.x+id.y,2.)<.5?.785:-.785;vec2 s=vec2(cos(a)*f.x-sin(a)*f.y,sin(a)*f.x+cos(a)*f.y);float d=length(s/vec2(.44,.11));float bp=smoothstep(1.,.62,d);float n=fbm(p*5.,vec2(5),5),e=fbm(p*44.,vec2(44),3);h=.35+.5*bp+.05*(e-.5);float gm=smoothstep(.45,.70,n)*(1.-bp*.8);
 alb=mix(vec3(.33,.33,.325)*(.75+.4*e),vec3(.085,.065,.048)*(.6+.8*e),max(gm,.35*(1.-bp)));ro=mix(.34+.15*e,.90,gm);me=1.-gm;`,
WOOD:`float pk=p.x*5.,id=floor(pk),f=fract(pk);float r=h12(vec2(mod(id,5.),3.));float gp=smoothstep(.0,.022,min(f,1.-f));vec2 g=vec2(p.x*46.,p.y*2.+floor(r*7.));float gr=fbm(g+vec2(fbm(vec2(p.x*8.,p.y*3.),vec2(8,3),3)*4.,0.),vec2(46,2),4);float fi=fbm(vec2(p.x*170.,p.y*6.),vec2(170,6),2),n=fbm(p*4.,vec2(4),4);
 h=.55+.20*(gr-.5)+.08*(fi-.5)-.42*(1.-gp)+.06*(r-.5);alb=mix(vec3(.082,.050,.028),vec3(.235,.150,.085),gr)*(.70+.55*r);alb*=.82+.32*fi;alb*=mix(.25,1.,gp);alb*=1.-.45*smoothstep(.52,.74,n);ro=.66+.20*gr-.10*smoothstep(.5,.7,n);`,
FABRIC:`vec2 q=p*64.;float wx=.5+.5*sin(q.x*6.2832),wy=.5+.5*sin(q.y*6.2832);float ck=mod(floor(q.x)+floor(q.y),2.);float wv=mix(wx,wy,ck);float n=fbm(p*3.,vec2(3),5),e=fbm(p*24.,vec2(24),3),fold=fbm(vec2(p.x*3.,p.y*6.),vec2(3,6),4);h=.45+.14*wv+.40*(fold-.5)+.05*e;
 alb=vec3(.46,.44,.385)*(.70+.35*wv)*(.80+.3*e);float s1=smoothstep(.55,.60,n),s2=smoothstep(.55,.57,n)-smoothstep(.58,.63,n);alb=mix(alb,alb*vec3(.56,.41,.23),s1*.7);alb=mix(alb,alb*vec3(.36,.24,.12),max(s2,0.)*.8);ro=.95;`,
CARD:`float n=fbm(p*4.,vec2(4),4),fi=fbm(vec2(p.x*18.,p.y*150.),vec2(18,150),3),e=fbm(p*60.,vec2(60),2);h=.6+.06*(fi-.5)+.10*(n-.5);alb=vec3(.40,.30,.19)*(.80+.3*fi)*(.86+.22*e);alb*=1.-.45*smoothstep(.55,.72,n);ro=.90;`,
CEIL:`vec2 q=p*2.,f=fract(q),id=floor(q);vec2 r=h22(mod(id,2.)+21.);float b=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float bar=1.-smoothstep(.018,.022,b);vec2 hq=fract(f*22.)-.5;float ho=smoothstep(.20,.12,length(hq))*step(.05,b)*step(.35,h12(mod(floor(p*44.),44.)));float n=fbm(p*3.,vec2(3),5),e=fbm(p*36.,vec2(36),3);
 h=mix(.45-.30*ho+.10*(e-.5)+.10*(r.x-.5),.8,bar);float ws=smoothstep(.54,.60,n),wr=max(0.,ws-smoothstep(.60,.70,n));alb=mix(vec3(.42,.41,.375)*(.82+.25*e),vec3(.30,.30,.29),bar);alb*=1.-.75*ho;alb=mix(alb,alb*vec3(.62,.45,.26),ws*.75);alb*=1.-.45*wr;ro=mix(.94,.45,bar);`,
BRICK:`vec2 q=vec2(p.x*4.,p.y*10.);float rw=floor(q.y);q.x+=.5*mod(rw,2.);vec2 id=vec2(floor(q.x),rw),f=fract(q);vec2 r=h22(vec2(mod(id.x,4.),mod(id.y,10.)));vec2 bd=min(f,1.-f)*vec2(.25,.1)*10.;float e=fbm(p*40.,vec2(40),4),n=fbm(p*4.,vec2(4),4);float b=min(bd.x,bd.y)+.05*(e-.5);float g=smoothstep(.05,.13,b);
 h=.22+.52*g+.16*(e-.5)+.10*(r.x-.5);alb=mix(vec3(.17,.16,.145),mix(vec3(.16,.072,.050),vec3(.27,.135,.092),r.x)*(.62+.75*e),g);alb*=1.-.5*smoothstep(.48,.72,n);alb=mix(alb,vec3(.33,.32,.30),smoothstep(.70,.80,fbm(p*7.,vec2(7),4))*.5);ro=.90-.20*smoothstep(.48,.72,n);`,
RUBBER:`float n=fbm(p*6.,vec2(6),4),e=fbm(p*90.,vec2(90),3);h=.5+.10*(e-.5)+.06*(n-.5);alb=vec3(.060)*(.70+.5*e);alb+=.030*smoothstep(.55,.75,n);ro=.50+.22*n;`,
FLESH:`vec2 w=(vec2(fbm(p*4.,vec2(4),3),fbm(p*4.+31.,vec2(4),3))-.5);vec2 pw=p*5.+w*3.;float n=fbm(p*5.,vec2(5),5),e=fbm(p*38.,vec2(38),4);float ve=abs(fbm(pw,vec2(5),4)*2.-1.),v2=abs(fbm(p*11.+w*4.,vec2(11),4)*2.-1.);float vn1=smoothstep(.075,.0,ve),vn2=smoothstep(.06,.0,v2);vec3 po=vor(p*70.,vec2(70));float wr=fbm(vec2(p.x*7.,p.y*46.)+w*3.,vec2(7,46),4);
 float so=smoothstep(.70,.745,fbm(p*6.+7.,vec2(6),4)+.10*(e-.5));h=.5+.18*vn1+.07*vn2-.12*smoothstep(.3,.05,po.x)+.24*(wr-.5)+.12*(e-.5)-.30*so;alb=mix(vec3(.150,.152,.142),vec3(.285,.282,.255),n*.5+e*.5);alb=mix(alb,vec3(.120,.105,.125),smoothstep(.46,.70,fbm(p*3.+4.,vec2(3),4))*.72);alb=mix(alb,vec3(.045,.050,.075),vn1*.70);alb=mix(alb,vec3(.12,.060,.062),vn2*.40);alb=mix(alb,vec3(.045,.018,.016)*(.5+e),so);alb*=.80+.30*wr;ro=mix(.50+.20*e,.20,so);`,
CLOTH:`vec2 q=p*90.;float tw=.5+.5*sin((q.x+q.y)*6.2832);float n=fbm(p*3.,vec2(3),5),e=fbm(p*30.,vec2(30),3);h=.5+.08*tw+.20*(n-.5)+.12*(e-.5);alb=vec3(.42,.42,.40)*(.78+.24*tw)*(.72+.45*e);alb*=1.-.6*smoothstep(.48,.72,n);alb=mix(alb,vec3(.30,.27,.22)*e,smoothstep(.60,.80,fbm(p*6.+2.,vec2(6),4))*.6);ro=.97;`,
ROCK:`float n=fbm(p*3.,vec2(3),6),e=fbm(p*22.,vec2(22),4);vec3 v=vor(p*5.+(n-.5)*2.,vec2(5));float c=smoothstep(.016,.0,crk(p*4.,vec2(4)));h=.35+.62*(n-.35)+.26*v.x*.6+.30*(e-.5)-.22*c;alb=mix(vec3(.10,.095,.088),vec3(.25,.24,.22),e*.6+n*.4);alb*=1.-.6*c;ro=.88-.25*smoothstep(.5,.7,n);`,
DIRT:`float n=fbm(p*4.,vec2(4),5),e=fbm(p*30.,vec2(30),4);vec3 v=vor(p*22.,vec2(22));float st=smoothstep(.36,.14,v.x)*step(.45,v.z);h=.40+.30*(n-.5)+.18*(e-.5)+.30*st;alb=mix(vec3(.060,.048,.036),vec3(.150,.122,.092),e);alb=mix(alb,vec3(.20,.19,.17)*(.6+.6*v.z),st*.7);ro=.93-.30*smoothstep(.58,.72,n);`};
const NAMES=Object.keys(MAT);
const FS=n=>`${NOISE}
in vec2 vT;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
void main(){vec2 p=vT;vec3 alb=vec3(.5);float ro=.8,h=.5,me=0.,mk=1.;
${DEF[n]}
o0=vec4(sqrt(clamp(alb,0.,1.)),clamp(ro,.03,1.));o1=vec4(h,me,mk,1.);}`;
/* bumps from height; the strength depends on how coarse the surface is */
const NRM=`uniform sampler2D tH;uniform float uK;in vec2 vT;out vec4 o;
void main(){ivec2 s=textureSize(tH,0),c=ivec2(gl_FragCoord.xy);
#define H(a,b) texelFetch(tH,(c+ivec2(a,b)+s)%s,0).x
float dx=(H(1,0)-H(-1,0))*2.+H(1,1)-H(-1,1)+H(1,-1)-H(-1,-1),dy=(H(0,1)-H(0,-1))*2.+H(1,1)-H(1,-1)+H(-1,1)-H(-1,-1);vec3 n=normalize(vec3(-dx*uK,-dy*uK,1.));vec4 v=texelFetch(tH,c,0);o=vec4(n.xy*.5+.5,v.y,v.z);}`;
const KN=[2.6,2.2,3.4,3.4,2.2,1.7,3.0,1.6,3.2,2.8,2.2,2.0,2.6,3.6,1.6,1.9,2.2,6.0,4.2];
/* the noise used for damp patches, streaks and drifting fog */
const NZ=`${NOISE}
in vec2 vT;out vec4 o;void main(){vec2 p=vT;o=vec4(fbm(p*4.,vec2(4),6),fbm(p*13.+3.,vec2(13),5),fbm(vec2(p.x*24.,p.y*2.),vec2(24,2),4),fbm(p*40.,vec2(40),2));o=clamp((o-.5)*1.7+.5,0.,1.);}`;
return {NAMES,FS,NRM,NZ,KN,SIZE:512};
})();
