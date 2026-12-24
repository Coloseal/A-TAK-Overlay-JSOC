/* The open patrol jeep from the player's video, modelled from its front, side and back views. Faces +z, his left (the driver's side) is +x.
   Wheels are 2.64 across and stand at x 2.32, z 4.7 / -4.7; they are a separate piece so they can turn and steer. */
var JP=(function(){
'use strict';
var M=R.M,V=R.V,T=TX.T;
var OL='#434a39',OD='#353b2d',ST='#2c3034',BK='#1a1d20',SEAT='#34383c',RUB='#232527';
/* a four-cornered face that always looks towards n, whatever order the corners come in */
function Q(m,p,n,uv){var c=V.crs(V.sub(p[1],p[0]),V.sub(p[2],p[0]));if(V.dot(c,c)<1e-9)c=V.crs(V.sub(p[2],p[0]),V.sub(p[3],p[0]));if(V.dot(c,n)<0)p=[p[3],p[2],p[1],p[0]];var k=m.uvs,a=Math.abs(n[0]),b=Math.abs(n[1]),d=Math.abs(n[2]),nn=V.nrm(V.dot(c,n)<0?V.mul(c,-1):c);function U(q){return a>=b&&a>=d?[q[2]*k,-q[1]*k]:b>=d?[q[0]*k,q[2]*k]:[q[0]*k,-q[1]*k];}var id=p.map(function(q){var u=U(q);return m.v(q,nn,u[0],u[1]);});m.q(id[0],id[1],id[2],id[3]);}
/* cut a flat outline into triangles */
function ears(P){var n=P.length,ix=[],out=[],i;for(i=0;i<n;i++)ix.push(i);function cr(a,b,c){return (P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[b][1]-P[a][1])*(P[c][0]-P[a][0]);}
 var guard=0;while(ix.length>3&&guard++<500){for(i=0;i<ix.length;i++){var a=ix[(i+ix.length-1)%ix.length],b=ix[i],c=ix[(i+1)%ix.length];if(cr(a,b,c)<=1e-7)continue;var ok=true;for(var j=0;j<ix.length;j++){var q=ix[j];if(q===a||q===b||q===c)continue;if(cr(a,b,q)>=0&&cr(b,c,q)>=0&&cr(c,a,q)>=0){ok=false;break;}}if(ok){out.push([a,b,c]);ix.splice(i,1);break;}}if(i>=ix.length)break;}
 if(ix.length===3)out.push(ix);return out;}
/* a side-view outline [z,y] pushed out from x0 to x1, with a small bevel all round */
function plate(m,P,x0,x1,b){
 var i,n=P.length,ar=0;for(i=0;i<n;i++){var q=P[(i+1)%n];ar+=P[i][0]*q[1]-q[0]*P[i][1];}if(ar<0)P=P.slice().reverse();b=b===undefined?0.03:b;
 var In=P.map(function(p,i){var a=P[(i+n-1)%n],c=P[(i+1)%n],e=[p[0]-a[0],p[1]-a[1]],f=[c[0]-p[0],c[1]-p[1]],le=Math.hypot(e[0],e[1]),lf=Math.hypot(f[0],f[1]),n1=[-e[1]/le,e[0]/le],n2=[-f[1]/lf,f[0]/lf],s=1+n1[0]*n2[0]+n1[1]*n2[1],k=b/Math.max(0.35,s);return [p[0]+(n1[0]+n2[0])*k,p[1]+(n1[1]+n2[1])*k];});
 var lo=Math.min(x0,x1),hi=Math.max(x0,x1),t=ears(In),k=m.uvs;
 [[hi,1],[lo,-1]].forEach(function(s){var id=In.map(function(p){return m.v([s[0],p[1],p[0]],[s[1],0,0],p[0]*k,-p[1]*k);});t.forEach(function(q){if(s[1]>0)m.tri(id[q[0]],id[q[2]],id[q[1]]);else m.tri(id[q[0]],id[q[1]],id[q[2]]);});});
 for(i=0;i<n;i++){var j=(i+1)%n,A=P[i],B=P[j],nz=B[1]-A[1],ny=-(B[0]-A[0]),N=[0,ny,nz];
  Q(m,[[lo+b,A[1],A[0]],[hi-b,A[1],A[0]],[hi-b,B[1],B[0]],[lo+b,B[1],B[0]]],N);
  if(b>0.001){var ln=Math.hypot(ny,nz)||1;Q(m,[[hi-b,A[1],A[0]],[hi,In[i][1],In[i][0]],[hi,In[j][1],In[j][0]],[hi-b,B[1],B[0]]],[ln,ny,nz]);Q(m,[[lo+b,A[1],A[0]],[lo,In[i][1],In[i][0]],[lo,In[j][1],In[j][0]],[lo+b,B[1],B[0]]],[-ln,ny,nz]);}}
}
function mir(fn){fn(1);fn(-1);}
/* a ring lying across an axis: tube of radius r bent round a circle */
function ring(m,c,rad,r,ax,seg,tube){m.sheet(seg||22,tube||8,function(u,v){var a=u*6.28319,b=v*6.28319,q=rad+Math.cos(b)*r,s=Math.sin(b)*r,x=Math.cos(a)*q,y=Math.sin(a)*q;return ax==='x'?[c[0]+s,c[1]+y,c[2]+x]:ax==='y'?[c[0]+x,c[1]+s,c[2]+y]:[c[0]+x,c[1]+y,c[2]+s];},{flip:ax!=='z',ru:4});}
function bolt(m,x,y,z,n,r){r=r||0.035;m.cyl([x,y,z],[x+n[0]*0.03,y+n[1]*0.03,z+n[2]*0.03],r,r*0.8,6);}
/* a turned shape round the x axis: list of [x,radius] from the inside out */
function lathe(m,P,seg,cx,ru,rv){m.sheet(seg,P.length-1,function(u,v){var f=v*(P.length-1),i=Math.min(P.length-2,Math.max(0,Math.floor(f))),t=f-i,x=P[i][0]+(P[i+1][0]-P[i][0])*t,r=P[i][1]+(P[i+1][1]-P[i][1])*t,a=u*6.28319;return [cx+x,Math.cos(a)*r,Math.sin(a)*r];},{flip:true,ru:ru||1,rv:rv||1});}

function wheel(m,spare){
 /* tyre: rounded shoulders, side wall with raised rings, blocky tread */
 m.set({layer:T.shell,col:RUB});lathe(m,[[0.40,0.80],[0.47,0.88],[0.485,1.02],[0.47,1.14],[0.41,1.235],[0.25,1.285],[0,1.295],[-0.25,1.285],[-0.41,1.235],[-0.47,1.14],[-0.485,1.02],[-0.47,0.88],[-0.40,0.80]],44,0,6,2);
 m.set({col:'#2d2f31'});for(var i=0;i<38;i++){var a=i/38*6.28319;for(var s=-1;s<=1;s+=2){m.push(M.mul(M.rx(a+(s>0?0.1:0)),M.tr(s*0.225,1.288,0)));m.box(0,0,0,0.39,0.052,0.155,{b:0.016});m.pop();m.push(M.mul(M.rx(a+(s>0?0.1:0)),M.trs([s*0.434,1.206,0],[0,0,-s*0.95])));m.box(0,0,0,0.12,0.030,0.12,{b:0.010});m.pop();}}
 m.set({layer:T.shell,col:'#303234'});for(s=-1;s<=1;s+=2){ring(m,[s*0.478,0,0],1.10,0.016,'x',36,5);ring(m,[s*0.474,0,0],0.90,0.018,'x',36,5);}
 /* steel rim: dish, bolts, hub */
 m.set({layer:T.paint,col:'#3a4033',uvs:0.3});lathe(m,[[0.36,0.02],[0.36,0.22],[0.30,0.34],[0.18,0.42],[0.16,0.60],[0.26,0.68],[0.40,0.72],[0.45,0.80],[0.40,0.83]],32,0,3,1);lathe(m,[[-0.40,0.83],[-0.44,0.80],[-0.30,0.74],[-0.10,0.55],[-0.10,0.02]],24,0,3,1);
 m.set({layer:T.shell,col:'#15171a'});for(i=0;i<8;i++){a=i/8*6.28319+0.2;m.cyl([0.165,Math.cos(a)*0.55,Math.sin(a)*0.55],[0.215,Math.cos(a)*0.55,Math.sin(a)*0.55],0.055,0.055,10);}
 m.set({col:'#5c6166'});for(i=0;i<8;i++){a=i/8*6.28319;m.cyl([0.31,Math.cos(a)*0.285,Math.sin(a)*0.285],[0.41,Math.cos(a)*0.285,Math.sin(a)*0.285],0.035,0.03,6);}
 m.set({col:OD});m.cyl([0.30,0,0],[0.52,0,0],0.155,0.13,14);m.set({col:'#6d7278'});m.cyl([0.52,0,0],[0.56,0,0],0.07,0.06,8);
}

function body(m){
 var i,s;
 /* ---- frame and floor ---- */
 m.set({layer:T.shell,col:BK,uvs:0.4});m.box(0,1.30,0,3.0,0.34,12.6,{b:0.05});m.box(0,1.62,-1.4,4.3,0.14,9.8,{b:0.03});mir(function(s){m.cyl([s*0.4,1.32,4.7],[s*1.9,1.32,4.7],0.16,0.13,10);m.cyl([s*0.4,1.32,-4.7],[s*1.9,1.32,-4.7],0.16,0.13,10);m.set({col:'#5a5f45'});m.cyl([s*1.45,1.4,4.3],[s*1.45,2.5,4.0],0.09,0.09,8);m.cyl([s*1.45,1.4,-5.1],[s*1.45,2.5,-4.8],0.09,0.09,8);m.set({col:BK});for(var q=0;q<6;q++){ring(m,[s*1.15,1.55+q*0.16,4.75],0.20,0.03,'y',12,5);ring(m,[s*1.15,1.55+q*0.16,-4.65],0.20,0.03,'y',12,5);}});
 m.ball([0,1.28,4.75],[0.42,0.40,0.42],12,8);m.ball([0,1.28,-4.7],[0.46,0.44,0.46],12,8);m.cyl([0,1.25,-1],[0,1.28,-4.4],0.09,0.09,8);m.cyl([-1.0,1.12,1.4],[-1.0,1.12,-3.8],0.13,0.13,8);m.cyl([-1.0,1.12,-2.2],[-1.0,1.12,-3.6],0.26,0.26,12);
 /* ---- side: sill, cowl panel, door posts, back quarter ---- */
 mir(function(s){var x0=s*1.98,x1=s*2.30;
  m.set({layer:T.paint,col:OL,uvs:0.22});
  plate(m,[[2.62,1.38],[2.62,3.02],[1.52,3.10],[1.46,1.95],[1.30,1.80],[-0.55,1.80],[-0.80,1.95],[-0.93,2.60],[-0.98,3.42],[-1.28,3.42],[-1.32,2.55],[-1.42,1.95],[-1.62,1.80],[-2.45,1.80],[-2.70,1.95],[-3.30,2.95],[-3.36,3.46],[-6.55,3.46],[-6.62,1.75],[-6.30,1.70],[-6.02,2.60],[-5.60,2.92],[-3.78,2.92],[-3.42,2.72],[-2.86,1.60],[-2.72,1.38]],x0,x1,0.035);
  /* raised cowl plate with latch, hinge line and bolts */
  plate(m,[[2.56,1.50],[2.56,2.96],[1.62,3.02],[1.62,1.50]],s*2.30,s*2.36,0.02);m.set({layer:T.shell,col:'#2a2f27'});m.box(s*2.365,2.45,2.28,0.03,0.24,0.24,{b:0.02});m.cyl([s*2.37,2.45,2.28],[s*2.41,2.45,2.28],0.05,0.05,8);m.box(s*2.365,2.24,1.95,0.012,1.4,0.018,{b:0.002});
  [[2.48,1.6],[2.48,2.86],[1.70,1.6],[1.70,2.92],[1.86,2.1],[1.86,2.62]].forEach(function(q){bolt(m,s*2.36,q[1],q[0],[s,0,0]);});
  /* back quarter: top rail, seam, bolts, lashing hooks */
  m.set({layer:T.paint,col:OD});plate(m,[[-3.34,3.40],[-3.34,3.54],[-6.60,3.54],[-6.60,3.40]],s*1.92,s*2.36,0.025);plate(m,[[-3.50,3.02],[-3.50,3.32],[-6.45,3.32],[-6.45,3.02]],s*2.30,s*2.325,0.01);
  m.set({layer:T.shell,col:ST});for(i=0;i<4;i++){m.pipe([[s*2.33,3.10,-3.9-i*0.75],[s*2.44,3.12,-3.9-i*0.75],[s*2.44,3.24,-3.9-i*0.75],[s*2.33,3.26,-3.9-i*0.75]],0.018,5);}
  /* door hinges */
  m.set({col:OD});[[1.50,2.1],[1.50,2.75],[-1.12,2.1],[-1.12,2.95]].forEach(function(q){m.cyl([s*2.33,q[1]-0.11,q[0]],[s*2.33,q[1]+0.11,q[0]],0.05,0.05,8);});
  /* running board on three brackets */
  m.set({layer:T.paint,col:OL});m.box(s*2.62,1.13,-0.55,0.52,0.13,4.5,{b:0.05});m.set({layer:T.shell,col:BK});for(i=0;i<9;i++)m.box(s*2.62,1.20,-2.45+i*0.475,0.40,0.02,0.20,{b:0.005});[1.25,-0.6,-2.4].forEach(function(z){m.box(s*2.38,1.25,z,0.35,0.24,0.12,{b:0.02});});
 });
 /* ---- wings: curved in front, folded at the back, each with a turned-down lip and a dark wheel well ---- */
 function wing(s,P,x0,x1,lip,col){
  m.set({layer:T.paint,col:col||OL,uvs:0.25});
  for(i=0;i<P.length-1;i++){var A=P[i],B=P[i+1],dz=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dz,dy),N=[0,-dz/l,dy/l];if(P.up>0){N=[0,Math.abs(dz)/l,dy/l*(dz<0?1:-1)];}
   function pt(q,x,d){return [s*x,q[1]-d*q[2],q[0]-d*q[3]];}
   Q(m,[pt(A,x0,0),pt(A,x1-0.07,0),pt(B,x1-0.07,0),pt(B,x0,0)],[0,(A[2]+B[2])/2,(A[3]+B[3])/2]);
   Q(m,[pt(A,x1-0.07,0),pt(A,x1,0.07),pt(B,x1,0.07),pt(B,x1-0.07,0)],[s*0.8,(A[2]+B[2])/2,(A[3]+B[3])/2]);
   Q(m,[pt(A,x1,0.07),pt(A,x1,lip),pt(B,x1,lip),pt(B,x1,0.07)],[s,0,0]);
   Q(m,[pt(A,x1,lip),pt(A,x1-0.05,lip),pt(B,x1-0.05,lip),pt(B,x1,lip)],[0,-(A[2]+B[2])/2,-(A[3]+B[3])/2]);
   Q(m,[pt(A,x1-0.05,lip),pt(A,x1-0.05,0.05),pt(B,x1-0.05,0.05),pt(B,x1-0.05,lip)],[-s,0,0]);
   m.set({layer:T.shell,col:'#14161a'});Q(m,[pt(A,x0,0.05),pt(A,x1-0.05,0.05),pt(B,x1-0.05,0.05),pt(B,x0,0.05)],[0,-(A[2]+B[2])/2,-(A[3]+B[3])/2]);m.set({layer:T.paint,col:col||OL});}
  /* front and back ends of the strip */
 }
 function path(P){return P.map(function(p,i){var a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],dz=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dz,dy);return [p[0],p[1],-dz/l*1,dy/l*1];});}
 var fr=[[6.92,2.02],[6.90,2.45],[6.80,2.74],[6.60,2.93],[6.30,3.02],[5.2,3.05],[4.0,3.05],[3.55,2.98],[3.28,2.80],[2.95,2.22],[2.66,1.62],[2.60,1.42]],bk=[[-2.72,1.42],[-2.95,1.95],[-3.36,2.78],[-3.58,3.02],[-3.85,3.10],[-5.55,3.10],[-5.85,3.02],[-6.06,2.80],[-6.30,2.20],[-6.42,1.72]];
 mir(function(s){wing(s,path(fr),1.70,2.82,0.26);wing(s,path(bk),2.20,2.84,0.24);
  /* dark inner wells */
  m.set({layer:T.shell,col:'#101215'});m.box(s*1.66,2.2,4.75,0.08,1.6,4.0,{b:0.02});m.box(s*1.80,2.3,-4.7,0.10,1.7,3.6,{b:0.02});
  /* stiffener loop above the wheel, side marker */
  m.set({col:ST});m.pipe([[s*2.05,2.62,5.05],[s*2.05,2.94,5.05],[s*2.05,2.94,4.75],[s*2.05,2.62,4.75]],0.03,5);
  m.set({layer:T.plain,col:'#e07a1a',glow:0.25});m.cyl([s*2.25,2.80,6.72],[s*2.25,2.79,6.84],0.13,0.12,12);m.cyl([s*1.50,2.18,6.78],[s*1.50,2.18,6.90],0.10,0.09,12);m.set({glow:0,layer:T.shell,col:BK});ring(m,[s*2.25,2.80,6.80],0.14,0.025,'z',14,5);ring(m,[s*1.50,2.18,6.87],0.11,0.02,'z',14,5);
 });
 /* ---- bonnet: crowned, rolled over the front, with the straps and side racks of the video ---- */
 m.set({layer:T.paint,col:OL,uvs:0.22});
 function hood(u,v){var x=(u-0.5)*2,z=2.62+v*4.02,w=1.96-v*0.22,ed=Math.pow(Math.abs(x),5),roll=Math.pow(Math.max(0,v-0.84)/0.16,2.2);return [x*w,3.66-v*0.20-ed*0.42-x*x*0.07-roll*0.34,z+roll*0.06-ed*roll*0.10];}
 m.sheet(22,20,hood,{ru:1.2,rv:1.2,flip:true,nfix:function(p,n){return n[1]<0?V.mul(n,-1):n;}});
 mir(function(s){plate(m,[[2.62,2.95],[2.62,3.26],[6.60,3.06],[6.62,2.80]],s*1.60,s*1.76,0.03);});
 m.set({col:OD});m.sheet(10,10,function(u,v){var x=(u-0.5)*1.5,p=hood(0.5+x/3.9,0.10+v*0.62);return [p[0],p[1]+0.045*Math.min(1,Math.min(u,1-u)*9)*Math.min(1,Math.min(v,1-v)*9),p[2]];},{flip:true,nfix:function(p,n){return n[1]<0?V.mul(n,-1):n;}});
 mir(function(s){m.set({layer:T.paint,col:'#3d4430',uvs:0.4});m.box(s*1.42,3.60,5.10,0.40,0.24,1.35,{b:0.04});m.set({layer:T.shell,col:BK});[4.72,5.42].forEach(function(z){m.box(s*1.30,3.76,z,0.22,0.12,0.14,{b:0.03});m.cyl([s*1.52,3.70,z],[s*1.52,3.84,z],0.07,0.06,8);});m.box(s*1.80,3.12,5.75,0.10,0.30,0.12,{b:0.02});m.box(s*1.84,3.20,5.75,0.05,0.10,0.18,{b:0.02});});
 m.set({layer:T.cloth,col:'#25282a'});[4.72,5.42].forEach(function(z){m.pipe([[-1.4,3.80,z],[-0.7,3.71,z],[0,3.70,z],[0.7,3.71,z],[1.4,3.80,z]],0.055,6);});
 /* ---- face of the car: seven slots, round lamps, bull bar with its two big rings, bumper, skid plate ---- */
 m.set({layer:T.paint,col:OL,uvs:0.25});m.box(0,2.60,6.60,3.55,1.16,0.16,{b:0.05});m.box(0,3.18,6.60,3.40,0.16,0.20,{b:0.06});
 for(i=0;i<7;i++){var gx=(i-3)*0.235;m.set({layer:T.plain,col:'#07080a'});m.box(gx,2.62,6.69,0.135,0.78,0.02,{b:0.008});m.set({layer:T.paint,col:OD});for(s=-1;s<=1;s+=2)m.box(gx+s*0.085,2.62,6.70,0.03,0.84,0.07,{b:0.012});m.box(gx,3.03,6.70,0.19,0.03,0.07,{b:0.012});m.box(gx,2.21,6.70,0.19,0.03,0.07,{b:0.012});m.set({layer:T.shell,col:'#202327'});for(var k=0;k<4;k++)m.box(gx,2.35+k*0.18,6.695,0.13,0.018,0.03,{b:0.004});}
 mir(function(s){m.set({layer:T.shell,col:'#8f959b'});ring(m,[s*1.30,2.72,6.72],0.36,0.045,'z',28,8);m.set({layer:T.plain,col:'#0e1114'});m.cyl([s*1.30,2.72,6.60],[s*1.30,2.72,6.70],0.35,0.35,20);m.set({layer:T.plain,col:'#e9f1ff',glow:0.8});m.ball([s*1.30,2.72,6.69],[0.31,0.31,0.10],16,8);m.set({glow:0});});
 m.set({layer:T.shell,col:ST,uvs:0.4});m.box(0,1.88,7.28,3.6,0.50,0.52,{b:0.06,tz:0.86});mir(function(s){plate2(m,s);});
 function plate2(m,s){m.push(M.trs([s*2.28,1.88,7.12],[0,s*0.42,0])).box(0,0,0,1.12,0.50,0.46,{b:0.06,tz:0.86}).pop();m.set({col:'#8b9096'});ring(m,[s*0.98,1.80,7.62],0.11,0.030,'x',14,6);m.set({col:ST});m.box(s*0.98,1.92,7.56,0.10,0.16,0.10,{b:0.02});for(var q=0;q<3;q++)bolt(m,s*(1.35+q*0.16),1.98,7.52,[0,0,1],0.03);}
 m.box(0,1.88,7.55,1.05,0.26,0.10,{b:0.03});m.set({col:'#0b0c0e'});m.box(0,1.88,7.61,0.72,0.12,0.03,{b:0.01});m.set({col:'#6b7177'});m.box(0,1.84,7.63,0.16,0.10,0.05,{b:0.02});
 m.set({layer:T.shell,col:'#3c444d'});m.push(M.trs([0,1.42,6.95],[0.75,0,0])).box(0,0,0,2.2,0.06,1.0,{b:0.02}).pop();
 mir(function(s){m.set({layer:T.shell,col:'#24282b',uvs:0.4});plate(m,[[7.46,2.05],[7.50,2.60],[7.42,3.18],[7.30,3.30],[7.16,3.18],[7.10,2.60],[7.02,2.05]],s*0.60,s*0.74,0.025);ring(m,[s*0.67,3.40,7.26],0.215,0.055,'x',26,8);m.pipe([[s*0.67,2.30,7.05],[s*0.67,2.35,6.72]],0.05,6);bolt(m,s*0.74,2.4,7.28,[s,0,0],0.04);bolt(m,s*0.74,2.9,7.28,[s,0,0],0.04);});
 m.set({layer:T.shell,col:'#24282b'});m.pipe([[-0.62,2.95,7.28],[0.62,2.95,7.28]],0.055,8);
 /* ---- windscreen frame, folded roof roll, wipers, dash, wheel ---- */
 var wb=[2.62,3.60],wt=[1.42,4.58];
 mir(function(s){m.set({layer:T.paint,col:OL,uvs:0.3});m.set({w:0});var a=[s*1.86,wb[1],wb[0]],b=[s*1.74,wt[1],wt[0]],dn=V.nrm([0,1.2,1.0]);[0].forEach(function(){Q(m,[[a[0],a[1],a[2]],[a[0]-s*0.30,a[1],a[2]],[b[0]-s*0.24,b[1],b[2]],[b[0],b[1],b[2]]],[0,0.6,0.8]);Q(m,[[a[0],a[1]-0.10,a[2]-0.22],[a[0]-s*0.30,a[1]-0.10,a[2]-0.22],[b[0]-s*0.24,b[1]-0.12,b[2]-0.16],[b[0],b[1]-0.12,b[2]-0.16]],[0,-0.6,-0.8]);Q(m,[[a[0],a[1],a[2]],[a[0],a[1]-0.10,a[2]-0.22],[b[0],b[1]-0.12,b[2]-0.16],[b[0],b[1],b[2]]],[s,0,0]);Q(m,[[a[0]-s*0.30,a[1],a[2]],[a[0]-s*0.30,a[1]-0.10,a[2]-0.22],[b[0]-s*0.24,b[1]-0.12,b[2]-0.16],[b[0]-s*0.24,b[1],b[2]]],[-s,0,0]);});m.set({layer:T.shell,col:BK});for(var q=0;q<5;q++){var t=0.12+q*0.19;bolt(m,a[0]+(b[0]-a[0])*t+s*0.005,a[1]+(b[1]-a[1])*t-0.05,a[2]+(b[2]-a[2])*t-0.10,[s,0,0],0.028);}});
 m.set({layer:T.paint,col:OL});m.box(0,4.55,1.36,3.50,0.20,0.20,{b:0.04});m.box(0,3.62,2.52,3.60,0.16,0.24,{b:0.04});m.set({layer:T.paint,col:'#3b4231'});m.push(M.trs([0,3.52,2.35],[0,0,0])).box(0,0,0,3.9,0.12,0.55,{b:0.04}).pop();
 m.set({layer:T.shell,col:BK});[-0.9,0.55].forEach(function(x){m.pipe([[x,3.72,2.60],[x+0.15,3.78,2.52],[x+0.95,3.92,2.28]],0.022,5);m.cyl([x,3.66,2.60],[x,3.76,2.60],0.06,0.05,8);});
 m.set({layer:T.cloth,col:'#24272a',uvs:0.8});m.sheet(30,10,function(u,v){var x=(u-0.5)*3.4,a=v*6.28319,r=0.15+0.022*Math.sin(u*47)+0.014*Math.sin(u*23+a*2);return [x,4.76+Math.sin(a)*r,1.18+Math.cos(a)*r*1.15];},{ru:5});m.set({col:'#3a3e34'});[-1.25,-0.4,0.4,1.25].forEach(function(x){m.sheet(3,12,function(u,v){var a=v*6.28319;return [x+(u-0.5)*0.11,4.76+Math.sin(a)*0.185,1.18+Math.cos(a)*0.205];});});
 mir(function(s){m.set({layer:T.shell,col:BK});m.cyl([s*1.72,4.76,1.18],[s*1.80,4.76,1.18],0.13,0.11,12);});
 m.set({layer:T.shell,col:'#22262a',uvs:0.5});m.box(0,3.22,2.10,3.8,0.62,0.55,{b:0.10,tz:0.7});m.box(0,2.2,2.2,3.8,1.5,0.35,{b:0.05});m.set({layer:T.plain,col:'#0a0b0d'});[0.72,1.02,1.32].forEach(function(x){m.cyl([x,3.30,1.86],[x,3.30,1.80],0.115,0.115,14);});m.set({col:'#b8ffcf',glow:0.35});[0.72,1.02,1.32].forEach(function(x){m.box(x,3.31,1.79,0.012,0.12,0.01,{b:0.002});});m.set({glow:0,layer:T.shell,col:BK});m.box(-0.2,3.18,1.84,0.7,0.34,0.08,{b:0.03});m.set({layer:T.plain,col:'#3f6b4c',glow:0.18});m.box(-0.2,3.18,1.79,0.56,0.24,0.02,{b:0.01});m.set({glow:0});
 m.set({layer:T.shell,col:BK});m.cyl([1.02,2.85,1.95],[1.02,3.10,1.35],0.07,0.07,8);m.push(M.mul(M.tr(1.02,3.12,1.30),M.rx(-0.42)));ring(m,[0,0,0],0.50,0.050,'z',30,8);for(i=0;i<3;i++){var an=i*2.094+1.571;m.pipe([[0,0,0],[Math.cos(an)*0.49,Math.sin(an)*0.49,0]],0.035,6);}m.cyl([0,0,-0.04],[0,0,0.06],0.12,0.11,14);m.pop();
 m.cyl([0.05,1.7,0.9],[0.12,2.45,0.75],0.035,0.03,6);m.ball([0.12,2.50,0.75],0.07,10,7);m.cyl([-0.15,1.7,0.6],[-0.12,2.2,0.5],0.03,0.03,6);m.ball([-0.12,2.24,0.5],0.06,10,7);m.box(0,1.95,0.0,0.62,0.5,2.2,{b:0.08});
 /* ---- seats ---- */
 function seat(x,z){m.set({layer:T.cloth,col:SEAT,uvs:0.7});m.box(x,2.02,z,1.18,0.34,1.20,{b:0.12});m.box(x-0.5,2.12,z+0.02,0.20,0.36,1.12,{b:0.09});m.box(x+0.5,2.12,z+0.02,0.20,0.36,1.12,{b:0.09});m.push(M.trs([x,2.95,z-0.66],[-0.14,0,0]));m.box(0,0,0,1.10,1.62,0.24,{b:0.11});m.box(-0.47,-0.1,0.10,0.18,1.25,0.26,{b:0.08});m.box(0.47,-0.1,0.10,0.18,1.25,0.26,{b:0.08});m.pop();m.push(M.trs([x,3.88,z-0.80],[-0.10,0,0])).box(0,0,0,0.62,0.34,0.20,{b:0.09}).pop();m.set({layer:T.shell,col:BK});for(var q=-1;q<=1;q+=2){m.cyl([x+q*0.18,3.66,z-0.77],[x+q*0.18,3.86,z-0.79],0.025,0.025,6);m.box(x+q*0.45,1.80,z,0.10,0.16,1.1,{b:0.02});}}
 m.push(M.tr(0,-0.30,0));seat(1.02,-0.35);seat(-1.02,-0.35);m.pop();
 function flat(x,z){m.set({layer:T.shell,col:'#565c63',uvs:0.6});m.box(x,2.12,z,0.95,0.10,1.10,{b:0.03});m.box(x,2.98,z-0.56,0.95,1.55,0.10,{b:0.03});m.set({layer:T.cloth,col:'#33373b'});m.box(x,2.20,z,0.84,0.10,0.98,{b:0.04});m.box(x,3.0,z-0.48,0.84,1.35,0.08,{b:0.035});}
 flat(1.25,-2.25);flat(0.1,-2.25);flat(-1.05,-2.25);
 /* triangular dark braces beside the seats, with round holes */
 mir(function(s){[[-0.05,1.0],[-1.95,1.0]].forEach(function(q){m.set({layer:T.shell,col:'#2a2e32',uvs:0.5});var z=q[0];plate(m,[[z+0.95,1.74],[z+0.95,1.86],[z-0.62,2.95],[z-0.74,2.95],[z-0.74,2.1],[z-0.45,1.74]],s*1.80,s*1.86,0.012);m.set({layer:T.plain,col:'#0d0f11'});[[0.22,0.10],[-0.10,0.12],[-0.42,0.13]].forEach(function(h,k){m.cyl([s*1.795,1.98+k*0.22,z+h[0]],[s*1.868,1.98+k*0.22,z+h[0]],h[1]*0.8,h[1]*0.8,12);});});});
 /* ---- load bed ---- */
 m.set({layer:T.paint,col:OD,uvs:0.25});mir(function(s){m.box(s*1.72,2.75,-4.95,0.12,1.35,3.25,{b:0.03});m.box(s*1.45,2.35,-4.9,0.55,0.8,3.2,{b:0.06});});m.box(0,1.78,-4.9,3.2,0.10,3.3,{b:0.02});m.set({layer:T.wood,col:'#4d5138',uvs:0.6});m.box(-0.55,2.20,-4.6,1.25,0.72,0.85,{b:0.04});m.set({layer:T.shell,col:BK});m.box(-0.55,2.58,-4.17,0.34,0.08,0.05,{b:0.02});m.set({layer:T.plain,col:'#c2b35a'});m.box(-0.55,2.28,-4.165,0.70,0.10,0.01,{b:0.002});m.set({layer:T.cloth,col:'#4a4a38',uvs:0.7});m.push(M.trs([0.62,2.18,-5.3],[0,0.3,1.571])).cyl([0,-0.62,0],[0,0.62,0],0.32,0.32,16).pop();m.set({layer:T.shell,col:'#4b5338'});for(i=0;i<2;i++){m.box(0.68+i*0.42,2.28,-4.35,0.34,0.95,0.70,{b:0.05});m.set({col:BK});m.cyl([0.68+i*0.42,2.75,-4.15],[0.68+i*0.42,2.86,-4.15],0.07,0.07,8);m.pipe([[0.68+i*0.42,2.76,-4.55],[0.68+i*0.42,2.88,-4.50],[0.68+i*0.42,2.88,-4.32],[0.68+i*0.42,2.76,-4.28]],0.025,5);m.set({col:'#4b5338'});}
 /* ---- roll cage ---- */
 function tube(P,r){m.set({layer:T.shell,col:'#262a2d',uvs:0.5});m.pipe(P,r||0.092,10);for(var q=1;q<P.length-1;q++)m.ball(P[q],r||0.092,8,6);}
 mir(function(s){
  tube([[s*1.72,4.48,1.30],[s*1.76,4.66,0.85],[s*1.77,4.70,-0.6],[s*1.76,4.72,-3.0],[s*1.74,4.70,-5.55],[s*1.74,4.62,-5.86],[s*1.95,3.50,-6.40]]);
  tube([[s*1.77,4.70,-0.62],[s*2.06,3.40,-1.13]]);tube([[s*1.76,4.71,-1.95],[s*2.06,3.40,-1.16]],0.075);tube([[s*1.76,4.71,-3.30],[s*2.0,3.50,-3.42]]);tube([[s*1.75,4.70,-5.10],[s*1.97,3.50,-5.42]],0.080);
  tube([[s*1.76,4.70,-0.62],[s*1.40,3.3,-1.35],[s*1.40,1.8,-1.40]],0.07);
  m.set({layer:T.cloth,col:'#1b1d20',uvs:1});m.cyl([s*1.768,4.71,-1.2],[s*1.765,4.72,-1.7],0.125,0.125,10);m.cyl([s*1.76,4.72,-3.6],[s*1.75,4.71,-4.6],0.125,0.125,10);
  m.set({layer:T.shell,col:BK});m.cyl([s*2.06,3.42,-1.13],[s*2.06,3.50,-1.13],0.14,0.14,12);m.cyl([s*2.0,3.50,-3.42],[s*2.0,3.58,-3.42],0.14,0.14,12);m.cyl([s*1.95,3.50,-6.38],[s*1.95,3.58,-6.36],0.14,0.14,12);
 });
 tube([[-1.76,4.66,0.85],[1.76,4.66,0.85]]);tube([[-1.77,4.70,-0.62],[1.77,4.70,-0.62]]);tube([[-1.76,4.72,-3.30],[1.76,4.72,-3.30]]);tube([[-1.74,4.70,-5.55],[1.74,4.70,-5.55]]);
 /* ---- turret ring, gunner's sling, post and machine gun ---- */
 m.set({layer:T.shell,col:'#2b2f33',uvs:0.5});m.sheet(36,4,function(u,v){var a=u*6.28319,P=[[1.02,4.76],[1.02,4.92],[1.30,4.92],[1.30,4.76],[1.02,4.76]],q=P[Math.round(v*4)]||P[4];var f=Math.max(0,v*4),i=Math.min(3,Math.floor(f)),t=f-i,A=P[i],B=P[i+1];return [Math.sin(a)*(A[0]+(B[0]-A[0])*t),A[1]+(B[1]-A[1])*t,-1.96+Math.cos(a)*(A[0]+(B[0]-A[0])*t)];},{ru:6});
 m.box(0,4.84,-0.62,1.5,0.16,0.42,{b:0.04});for(i=0;i<12;i++){var g=i/12*6.28319;bolt(m,Math.sin(g)*1.16,4.92,-1.96+Math.cos(g)*1.16,[0,1,0],0.035);}
 m.set({layer:T.cloth,col:'#26292c',uvs:0.8});mir(function(s){m.pipe([[s*0.95,4.76,-2.2],[s*0.55,4.05,-2.45]],0.045,6);});m.box(0,4.0,-2.46,1.15,0.09,0.42,{b:0.04});
 m.set({layer:T.shell,col:'#2a2d30'});m.cyl([0,4.90,-0.66],[0,5.46,-0.66],0.10,0.085,12);m.cyl([0,4.90,-0.66],[0,5.05,-0.66],0.17,0.13,12);m.set({col:'#77756a'});m.box(0,5.52,-0.66,0.20,0.20,0.26,{b:0.04});
 (function(){var y=5.74;m.set({layer:T.shell,col:'#1f2225',uvs:0.7});
  m.box(0,y,-1.02,0.22,0.24,1.05,{b:0.03});m.box(0,y+0.15,-0.95,0.20,0.08,0.80,{b:0.025});m.set({col:'#2a2e31'});for(i=0;i<5;i++)m.box(0,y+0.205,-1.22+i*0.13,0.14,0.03,0.06,{b:0.008});
  m.set({col:'#1b1d20'});m.cyl([0,y+0.02,-0.5],[0,y+0.02,1.12],0.052,0.044,10);m.cyl([0,y+0.02,1.12],[0,y+0.02,1.34],0.072,0.060,10);m.cyl([0,y-0.10,-0.5],[0,y-0.10,0.62],0.042,0.042,8);m.box(0,y-0.04,0.62,0.12,0.22,0.12,{b:0.02});m.box(0,y-0.02,-0.12,0.20,0.20,0.75,{b:0.05});for(i=0;i<6;i++)m.box(0,y+0.09,-0.40+i*0.11,0.21,0.02,0.05,{b:0.005});
  m.box(0,y+0.14,1.00,0.03,0.20,0.05,{b:0.01});m.box(0,y+0.23,1.00,0.09,0.03,0.05,{b:0.01});m.pipe([[0,y+0.10,-0.12],[-0.10,y+0.24,-0.05],[-0.10,y+0.26,0.22]],0.022,6);m.box(0,y+0.24,-0.62,0.10,0.10,0.09,{b:0.02});
  mir(function(s){m.pipe([[s*0.07,y-0.16,0.55],[s*0.10,y-0.17,-0.20]],0.022,5);});
  m.push(M.trs([0,y-0.24,-1.34],[0.28,0,0])).box(0,0,0,0.11,0.34,0.15,{b:0.035}).pop();m.pipe([[0,y-0.12,-1.12],[0,y-0.22,-1.14],[0,y-0.22,-1.28]],0.014,5);
  m.cyl([0,y+0.02,-1.52],[0,y+0.02,-1.88],0.055,0.055,8);m.box(0,y-0.02,-1.96,0.10,0.34,0.14,{b:0.03});m.box(0,y-0.10,-1.78,0.08,0.10,0.30,{b:0.02});m.set({col:'#3a3e42'});m.pipe([[-0.12,y+0.02,-0.95],[-0.24,y+0.02,-0.95]],0.022,6);
  /* tan and green ammunition box on his left, belt going in */
  m.set({layer:T.tent,col:'#6e674c',uvs:0.8});m.push(M.trs([0.34,y-0.16,-0.92],[0,0,0]));m.box(0,0,0,0.34,0.44,0.62,{b:0.04});m.set({layer:T.paint,col:'#454d38'});m.box(0.02,-0.02,-0.20,0.35,0.36,0.28,{b:0.02});m.set({layer:T.shell,col:'#3c4236'});m.cyl([0.17,0,0.12],[0.19,0,0.12],0.11,0.11,14);m.pop();
  m.set({layer:T.plain,col:'#a8812f'});for(i=0;i<7;i++){var t=i/6;m.push(M.trs([0.34-t*0.20,y+0.06+Math.sin(t*3.14)*0.09,-0.90],[0,0,-1.2+t*2.0])).cyl([0,0,-0.10],[0,0,0.12],0.022,0.016,6).pop();}
 })();
 /* ---- back: ribbed tailgate, hinges, lamps, bumper with gussets, hitch, spare wheel ---- */
 m.set({layer:T.paint,col:OL,uvs:0.25});m.box(0,2.62,-6.58,4.34,1.80,0.16,{b:0.05});m.set({col:OD});for(i=0;i<6;i++)m.box(0,2.02+i*0.24,-6.68,3.0,0.10,0.06,{b:0.028});m.box(-1.62,2.62,-6.67,0.05,1.62,0.04,{b:0.01});m.box(1.62,2.62,-6.67,0.05,1.62,0.04,{b:0.01});
 m.set({layer:T.shell,col:ST});[3.28,2.55].forEach(function(y){m.box(-1.55,y,-6.74,0.95,0.12,0.08,{b:0.03});m.cyl([-1.98,y-0.12,-6.74],[-1.98,y+0.12,-6.74],0.065,0.065,8);});m.box(1.72,3.24,-6.72,0.28,0.24,0.08,{b:0.03});
 mir(function(s){m.set({layer:T.shell,col:'#1a1c1e'});m.box(s*1.90,2.28,-6.70,0.36,0.52,0.12,{b:0.05});m.set({layer:T.plain,col:'#ff2a1c',glow:0.75});m.cyl([s*1.90,2.33,-6.75],[s*1.90,2.33,-6.79],0.145,0.135,16);m.set({glow:0,col:'#6b1a12'});m.cyl([s*1.90,2.10,-6.75],[s*1.90,2.10,-6.78],0.05,0.05,8);});
 m.set({layer:T.shell,col:ST,uvs:0.4});m.box(0,1.62,-7.00,4.7,0.40,0.46,{b:0.05});m.cyl([-2.3,1.85,-7.02],[2.3,1.85,-7.02],0.085,0.085,10);for(i=-3;i<=3;i++)if(i)m.box(i*0.62,1.60,-7.25,0.05,0.32,0.06,{b:0.015});m.set({col:'#5b6167'});m.box(0,1.56,-7.36,0.24,0.24,0.36,{b:0.04});ring(m,[0,1.58,-7.62],0.13,0.045,'y',16,6);m.set({col:BK});m.cyl([0,2.86,-6.6],[0,2.86,-7.0],0.32,0.28,12);m.pipe([[-0.5,2.4,-6.7],[0,2.86,-6.95],[0.5,2.4,-6.7]],0.05,6);
 m.push(M.mul(M.tr(0,2.86,-7.30),M.mul(M.ry(Math.PI/2),M.sc(0.80,0.94,0.94))));wheel(m,true);m.pop();
 /* whip aerial and shovel */
 m.set({layer:T.shell,col:BK});m.cyl([-2.02,3.50,-6.10],[-2.02,3.75,-6.10],0.07,0.05,8);m.pipe([[-2.02,3.75,-6.10],[-2.06,6.0,-6.35],[-2.14,8.0,-6.85]],0.016,5);
 m.set({layer:T.wood,col:'#8a6a45',uvs:1.2});m.cyl([-2.40,3.18,-3.7],[-2.40,3.18,-5.3],0.035,0.035,7);m.set({layer:T.shell,col:'#4d5438'});m.box(-2.40,3.18,-5.65,0.05,0.42,0.62,{b:0.02});
}
var G=WO.G;
return {WHEELS:[[2.32,4.7],[-2.32,4.7],[2.32,-4.7],[-2.32,-4.7]],
 build:function(){var m=new R.Mesh();body(m);G.jeep=m.build();m=new R.Mesh();wheel(m);G.wheel=m.build();return G.jeep.tris+' '+G.wheel.tris;},
 /* o: draw settings, spin: how far the wheels have turned, steer: front wheel angle */
 /* where the driver sits */
 SEAT:M.mul(M.tr(1.02,0.62,-0.50),M.sc(0.72,0.72,0.72)),
 draw:function(root,o,spin,steer){R.draw(G.jeep,root,o);this.WHEELS.forEach(function(w,i){var r=M.mul(root,M.mul(M.tr(w[0],1.32,w[1]),M.mul(M.ry((w[0]>0?0:Math.PI)+(i<2?steer||0:0)),M.rx(w[0]>0?spin:-spin))));R.draw(G.wheel,r,o);});}};
})();
