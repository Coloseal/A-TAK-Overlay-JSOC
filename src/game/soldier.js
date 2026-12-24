/* The soldier: built from the reference pictures, in the same proportions (one unit = the width of his arm).
   He faces +z; his left is +x. Also: the rifle, his run taken from the reference video, the camp idles, and the chaser. */
var SO=(function(){
'use strict';
var M=R.M,V=R.V,T=TX.T,D=Math.PI/180;
/* joints in the resting pose */
var HIP=0,TOR=1,HEAD=2,ARU=3,ARL=4,ALU=5,ALL=6,LRU=7,LRL=8,LLU=9,LLL=10,FR=11,FL=12,GUN=13,MAG=14,NVG=15;
var PIV=[[0,2.35,0],[0,2.6,0],[0,4.6,0],[-1.42,4.08,0],[-1.42,3.38,0],[1.42,4.08,0],[1.42,3.38,0],[-0.48,2.18,0],[-0.48,1.26,0],[0.48,2.18,0],[0.48,1.26,0],[-0.48,0.32,0],[0.48,0.32,0],[0,0,0],[0,-0.02,0.42],[0,5.66,0.52]];
var PAR=[-1,0,1,1,3,1,5,0,7,0,9,8,10,-1,13,2];
var C={cloth:'#22262e',cloth2:'#1f232a',vest:'#262a32',web:'#2a2f38',web2:'#22262d',pack:'#262c35',black:'#14171c',boot:'#12151a',glove:'#282d35',helm:'#222831',gun:'#23272e',gun2:'#2b3038',mag:'#363b45',gold:'#8f7a42',olive:'#46543c',cup:'#34362f'};

/* a block limb: rings from top to bottom, each {y,x,z(half sizes),w(how much it follows the lower joint)} */
function limb(m,cx,cz,rings,a,b,col,lay,r){
 m.set({col:col});m.bone=a;m.bone2=b;var top=rings[0].y,bot=rings[rings.length-1].y,ids=[];
 for(var i=0;i<rings.length;i++){var g=rings[i],row=[],q=[[1,1],[1,-1],[-1,-1],[-1,1]],vv=(top-g.y)/(top-bot);
  /* around: +x side (z from front to back), -z side, -x side, +z side; three points on every corner */
  for(var c=0;c<4;c++){var sx=q[c][0],sz=q[c][1];for(var k=0;k<3;k++){var an=(c%2===0?k:k)*45*D,first=c%2===0?[0,0,1]:[1,0,0],n;
    /* corner c turns from side c-1 to side c */
    var A=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][c],B=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1]][c];n=V.add(V.mul(A,Math.cos(an)),V.mul(B,Math.sin(an)));
    var px=cx+(g.dx||0)+sx*(g.x-r)+n[0]*r,pz=cz+(g.dz||0)+sz*(g.z-r)+n[2]*r,side=k<1?c:(k>1?c+1:c+0.5),fl=Math.floor(side)%4;   /* 0 front 1 left(+x) 2 back 3 right(-x) */
    var u=fl===0?(px-cx)/g.x*0.5+0.5:fl===1?(-(pz-cz)/g.z*0.5+0.5):fl===2?(-(px-cx)/g.x*0.5+0.5):((pz-cz)/g.z*0.5+0.5);
    m.layer=lay[fl];row.push(m.v([px,g.y,pz],n,u,vv,g.w));}}
  ids.push(row);}
 for(i=0;i<ids.length-1;i++)for(c=0;c<12;c++){var e=(c+1)%12;m.q(ids[i][e],ids[i][c],ids[i+1][c],ids[i+1][e]);}
 m.layer=T.cloth;
 [[0,1],[ids.length-1,-1]].forEach(function(z){var g=rings[z[0]],n=[0,z[1],0],ix=[];for(c=0;c<12;c++){var f=ids[z[0]][c]*8;ix.push(m.v([m.f[f],m.f[f+1],m.f[f+2]],n,m.f[f],m.f[f+2],g.w));}for(c=1;c<11;c++){if(z[1]>0)m.tri(ix[0],ix[c],ix[c+1]);else m.tri(ix[0],ix[c+1],ix[c]);}});
}
function noM(m){m.m=null;m.stack=[];return m;}

/* ---------- rifle: muzzle towards +z, sights up, 0,0,0 is the middle of the pistol grip ---------- */
function rifle(m,bone,magBone){
 m.bone=m.bone2=bone;m.w=0;m.set({layer:T.shell,col:C.gun,uvs:2});
 m.push(M.rx(-0.30)).box(0,-0.05,-0.03,0.13,0.40,0.18,{b:0.045}).pop();                          /* pistol grip */
 m.box(0,0.21,0.16,0.14,0.15,0.86,{b:0.03});m.box(0,0.33,0.20,0.13,0.14,0.92,{b:0.045});           /* receivers */
 m.box(0,0.10,0.44,0.15,0.20,0.27,{b:0.025});                                                      /* magazine well */
 m.pipe([[0,0.12,0.06],[0,0.02,0.10],[0,0.02,0.26],[0,0.10,0.31]],0.016,5);m.box(0,0.075,0.13,0.02,0.09,0.03,{b:0.008});
 m.set({col:C.gun2});m.box(0.085,0.31,0.18,0.02,0.07,0.22,{b:0.01});m.cyl([0.06,0.31,-0.06],[0.13,0.31,-0.08],0.03,0.022,8);m.box(0,0.40,-0.22,0.15,0.025,0.10,{b:0.01});
 m.set({col:C.gun});m.cyl([0,0.28,-0.27],[0,0.28,-0.82],0.055,0.055,10);                             /* stock */
 m.box(0,0.27,-0.70,0.12,0.17,0.40,{b:0.03});m.box(0,0.18,-0.80,0.10,0.26,0.22,{b:0.03,tz:1.5});m.set({col:C.black}).box(0,0.17,-0.93,0.115,0.38,0.05,{b:0.02});
 m.set({layer:T.rail,col:C.gun2,uvs:1.6});                                                          /* rail handguard */
 m.box(0,0.33,1.06,0.17,0.17,0.80,{b:0.02,faces:{l:T.shell,r:T.shell}});
 for(var i=0;i<15;i++){m.set({layer:T.plain});m.box(0,0.435,0.02+i*0.098,0.085,0.03,0.052,{b:0.008});if(i>6){m.box(0,0.225,0.02+i*0.098,0.085,0.03,0.052,{b:0.008});m.box(0.105,0.33,0.02+i*0.098,0.03,0.085,0.052,{b:0.008});m.box(-0.105,0.33,0.02+i*0.098,0.03,0.085,0.052,{b:0.008});}}
 m.set({layer:T.shell,col:C.gun,uvs:2});
 m.push(M.trs([0,0.18,1.20],[0.16,0,0])).cyl([0,0.03,0],[0,-0.13,0],0.075,0.06,10).cyl([0,-0.13,0],[0,-0.36,0],0.055,0.058,10).cyl([0,-0.36,0],[0,-0.43,0],0.064,0.055,10);for(i=0;i<4;i++)m.cyl([0,-0.17-i*0.035,0],[0,-0.185-i*0.035,0],0.066,0.066,10);m.pop();   /* front grip */
 m.cyl([0,0.33,1.45],[0,0.33,1.92],0.033,0.030,8);m.cyl([0,0.33,1.52],[0,0.33,1.60],0.055,0.055,8);
 m.pipe([[0,0.36,1.50],[0,0.60,1.55],[0,0.36,1.68]],0.022,5);m.box(0,0.60,1.55,0.075,0.05,0.05,{b:0.01});   /* front sight */
 m.set({col:'#262c36'}).cyl([0,0.33,1.84],[0,0.33,1.92],0.062,0.082,12).cyl([0,0.33,1.92],[0,0.33,2.62],0.085,0.085,14).cyl([0,0.33,2.62],[0,0.33,2.67],0.085,0.066,14);m.set({col:'#050608',layer:T.plain}).cyl([0,0.33,2.665],[0,0.33,2.676],0.032,0.032,8);
 m.set({layer:T.shell,col:C.gun});                                                                 /* sight and magnifier */
 m.box(0,0.475,0.42,0.11,0.05,0.20,{b:0.012});m.box(0,0.56,0.46,0.14,0.15,0.17,{b:0.03});m.cyl([0,0.62,0.33],[0,0.62,0.60],0.088,0.088,14);
 m.set({glow:0.0,col:'#4a86b8',layer:T.plain});m.cyl([0,0.62,0.601],[0,0.62,0.606],0.068,0.068,14);m.set({layer:T.shell,col:C.gun});
 m.box(0,0.475,0.10,0.11,0.05,0.16,{b:0.012});m.box(0.02,0.54,0.10,0.12,0.12,0.10,{b:0.02});m.cyl([0,0.62,-0.06],[0,0.62,0.23],0.072,0.080,14);m.cyl([0,0.62,-0.10],[0,0.62,-0.06],0.086,0.086,14);
 m.set({col:'#365f86',layer:T.plain});m.cyl([0,0.62,-0.105],[0,0.62,-0.101],0.062,0.062,14);
 m.bone=m.bone2=magBone;m.set({layer:T.shell,col:C.mag});                                          /* magazine: two sections, bent forward */
 m.push(M.trs([0,-0.02,0.44],[-0.06,0,0])).box(0,-0.10,0,0.105,0.30,0.21,{b:0.02}).pop();m.push(M.trs([0,-0.25,0.465],[-0.22,0,0])).box(0,-0.10,0,0.105,0.32,0.21,{b:0.02});for(i=0;i<4;i++){m.set({col:'#23272e'});m.box(0.055,-0.02-i*0.06,0,0.012,0.018,0.17,{b:0.004});m.box(-0.055,-0.02-i*0.06,0,0.012,0.018,0.17,{b:0.004});}m.set({col:'#1b1f25'}).box(0,-0.27,0,0.125,0.045,0.235,{b:0.012}).pop();
 m.bone=m.bone2=bone;
}

/* ---------- the whole soldier ---------- */
function helmetPt(a,b,out){                                          /* a: around (0 front), b: 0 top .. 1 rim */
 var f=Math.cos(a),s=Math.abs(Math.sin(a));
 var rim=f>0?0.10+0.10*Math.pow(s,3):-0.02;                           /* front rim height above the middle */
 var ear=Math.exp(-Math.pow((a>Math.PI?a-Math.PI*2:a),2)>9?0:0);
 var sd=Math.pow(s,7)*(f>-0.45?1:0.0),low=f>0?(0.245+0.115*sd):(-0.30+0.62*Math.pow(s,5));
 var lat=b*Math.acos(Math.max(-1,Math.min(1,low)));
 var y=Math.cos(lat),r=Math.pow(Math.sin(lat),0.92),k=1+(out||0);
 return [Math.sin(a)*r*0.715*k,5.262+y*0.665*k,-0.05+Math.cos(a)*r*(f>0?0.755:0.82)*k];
}
function soldier(){
 var m=new R.Mesh(),i,s;m.uvs=1;
 /* legs: slightly wider at the knee, straight sided like the pictures */
 [[-0.48,LRU,LRL],[0.48,LLU,LLL]].forEach(function(l){
  var out=l[0]<0?[T.legF,T.armI,T.legF,T.legS]:[T.legF,T.legS,T.legF,T.armI];
  limb(m,l[0],0,[{y:2.42,x:0.455,z:0.50,w:0},{y:2.05,x:0.47,z:0.535,w:0},{y:1.62,x:0.478,z:0.54,w:0},{y:1.44,x:0.48,z:0.54,w:0.12},{y:1.30,x:0.482,z:0.545,w:0.42},{y:1.18,x:0.482,z:0.54,w:0.72},{y:1.02,x:0.478,z:0.53,w:1},{y:0.62,x:0.475,z:0.515,w:1},{y:0.30,x:0.47,z:0.51,w:1}],l[1],l[2],C.cloth2,out,0.045);
 });
 [[-0.48,FR],[0.48,FL]].forEach(function(l){                          /* boots */
  noM(m);m.bone=m.bone2=l[1];m.w=0;m.set({layer:T.cloth,col:C.boot,uvs:1});m.box(l[0],0.21,0.01,0.955,0.24,1.06,{b:0.05});m.set({col:'#0d1014'}).box(l[0],0.06,0.015,0.985,0.12,1.10,{b:0.03,faces:{d:T.sole}});
  for(i=0;i<9;i++){m.box(l[0]-0.40+i*0.10,0.045,0.565,0.055,0.07,0.02,{b:0.008});m.box(l[0]+(l[0]<0?-0.49:0.49),0.045,-0.42+i*0.105,0.02,0.07,0.055,{b:0.008});}
  m.set({col:'#22262c'});for(i=0;i<3;i++)m.box(l[0],0.17+i*0.055,0.542,0.42,0.016,0.018,{b:0.006});
 });
 /* arms */
 [[-1.42,ARU,ARL],[1.42,ALU,ALL]].forEach(function(l){
  var out=l[0]<0?[T.armI,T.armI,T.armI,T.armO]:[T.armI,T.armO,T.armI,T.armI],x=l[0];
  limb(m,x,0,[{y:4.60,x:0.475,z:0.52,w:0},{y:4.35,x:0.485,z:0.53,w:0},{y:3.85,x:0.49,z:0.54,w:0},{y:3.60,x:0.49,z:0.545,w:0.10},{y:3.46,x:0.49,z:0.55,w:0.36},{y:3.32,x:0.49,z:0.545,w:0.70},{y:3.14,x:0.487,z:0.53,w:1},{y:2.62,x:0.475,z:0.515,w:1}],l[1],l[2],C.cloth,out,0.035);
  noM(m);m.bone=m.bone2=l[2];m.w=0;                                   /* glove: a separate block with ridges over the knuckles */
  m.set({layer:T.cloth,col:C.glove,uvs:1});m.box(x,2.445,0,1.0,0.39,1.085,{b:0.07});m.set({col:'#1b1f25'});m.box(x,2.625,0,0.985,0.05,1.07,{b:0.02});
  var o=x<0?-1:1;for(i=0;i<4;i++){m.set({col:'#20242b'});m.box(x+o*0.50,2.40,-0.36+i*0.24,0.035,0.17,0.10,{b:0.015});m.set({col:'#363c46'});m.box(x+o*0.512,2.40,-0.36+i*0.24,0.025,0.12,0.045,{b:0.01});m.set({col:'#1d2127'});m.box(x-0.33+i*0.22,2.40,0.545,0.09,0.12,0.03,{b:0.012});}
  if(x>0){m.set({col:'#c43a2e',layer:T.plain});m.box(x-0.12,2.50,0.553,0.035,0.06,0.012,{b:0.004});m.set({col:'#e6e6e6'});m.box(x-0.12,2.445,0.553,0.035,0.04,0.012,{b:0.004});}
 });
 /* gold watch on the left wrist */
 m.bone=m.bone2=ALL;m.set({layer:T.gold,col:C.gold});
 (function(){var x=1.42,y=2.74,h=0.052,X=0.505,Z=0.548,p=[[X,Z],[X,-Z],[-X,-Z],[-X,Z]];for(i=0;i<4;i++){var a=p[i],b=p[(i+1)%4],w=Math.hypot(a[0]-b[0],a[1]-b[1])*1.2;m.face([x+a[0],y-h,a[1]],[x+b[0],y-h,b[1]],[x+b[0],y+h,b[1]],[x+a[0],y+h,a[1]],[0,0,w,1]);m.face([x+a[0],y+h,a[1]],[x+b[0],y+h,b[1]],[x+b[0]*0.95,y+h,b[1]*0.95],[x+a[0]*0.95,y+h,a[1]*0.95],[0,0,w,0.1]);}
  m.set({layer:T.plain,col:'#94803f'});m.cyl([x+0.49,y,0],[x+0.565,y,0],0.135,0.128,20);m.box(x+0.53,y,0.15,0.05,0.05,0.05,{b:0.012});m.set({layer:T.dial,col:'#747474'});m.cyl([x+0.564,y,0],[x+0.570,y,0],0.115,0.115,20);})();
 /* hips and belt */
 noM(m);m.bone=m.bone2=HIP;m.w=0;m.set({layer:T.cloth,col:C.cloth2,uvs:1});m.box(0,2.40,0,1.86,0.34,1.02,{b:0.05});
 m.set({layer:T.molle,col:'#23272e',uvs:1.2});m.box(0,2.47,0,1.93,0.19,1.09,{b:0.03});m.set({layer:T.cloth,col:'#2b3038'});m.box(0,2.47,0.555,0.24,0.15,0.05,{b:0.02});m.set({col:'#262b33'});
 m.box(-0.72,2.42,0.56,0.30,0.25,0.13,{b:0.035});m.box(0.70,2.42,0.56,0.34,0.25,0.13,{b:0.035});m.box(0.36,2.44,0.55,0.20,0.20,0.09,{b:0.03});m.box(-0.99,2.42,-0.10,0.13,0.27,0.42,{b:0.035});m.box(0.99,2.42,-0.10,0.13,0.27,0.42,{b:0.035});m.box(0,2.42,-0.57,0.90,0.24,0.12,{b:0.035});
 /* chest */
 m.bone=m.bone2=TOR;m.set({layer:T.cloth,col:C.cloth2,uvs:1});m.box(0,3.56,0,1.86,2.04,0.98,{b:0.045});
 m.set({col:C.vest});m.box(0,3.70,0.52,1.30,1.45,0.14,{b:0.05,tx:0.84});m.box(0,3.70,-0.52,1.36,1.5,0.12,{b:0.04,tx:0.86});               /* plates */
 m.set({col:'#2c313a'});m.box(0,4.27,0.585,1.00,0.13,0.05,{b:0.02});                                                                       /* admin strip */
 m.set({layer:T.molle,col:C.web});for(i=0;i<3;i++)m.box(0,4.10-i*0.155,0.60,0.86-(i?0:0.04),0.115,0.035,{b:0.012});
 m.set({layer:T.cloth,col:C.vest});                                                                                                       /* shoulder straps with sewn edge */
 for(s=-1;s<=1;s+=2){m.push(M.trs([s*0.60,4.32,0.565],[-0.05,0,s*0.10])).box(0,0,0,0.27,0.66,0.07,{b:0.025}).set({col:'#30353f'}).box(0,0,0.035,0.12,0.60,0.025,{b:0.01}).set({col:C.vest}).pop();m.box(s*0.62,4.63,0,0.27,0.09,1.10,{b:0.03});m.box(s*0.62,4.30,-0.56,0.27,0.62,0.07,{b:0.025});}
 m.set({layer:T.molle,col:C.web2,uvs:1.4});m.box(0,3.32,0,1.95,0.46,1.07,{b:0.04});for(s=-1;s<=1;s+=2)for(i=0;i<3;i++)m.box(s*0.985,3.17+i*0.15,0,0.03,0.105,0.94,{b:0.012});   /* side wrap */
 m.set({layer:T.molle,col:'#282d36',uvs:1.5});m.box(0,3.10,0.69,1.12,0.62,0.24,{b:0.04});for(i=0;i<4;i++)m.box(0,2.885+i*0.145,0.82,1.10,0.105,0.03,{b:0.012});                                                    /* magazine pouch */
 m.set({layer:T.shell});for(i=0;i<6;i++){m.set({col:i%2?'#3d434e':'#353a44'});m.push(M.trs([-0.42+i*0.168,3.47,0.70],[0,0,(i%2?-0.10:0.09)])).box(0,0,0,0.135,0.19,0.17,{b:0.018}).set({col:'#23272e'}).box(0,0.07,0.088,0.10,0.012,0.012,{b:0.003}).pop();}
 for(i=0;i<3;i++){m.set({col:'#15181d',layer:T.plain});m.pipe([[-0.335+i*0.336,3.28,0.83],[-0.335+i*0.336,3.52,0.80],[-0.335+i*0.336,3.58,0.69]],0.013,5);}
 m.set({layer:T.shell,col:'#30363f'});m.box(-0.47,3.98,0.65,0.14,0.26,0.07,{b:0.02});m.box(-0.60,3.96,0.63,0.16,0.11,0.06,{b:0.02});m.set({col:'#c8ccd2',layer:T.plain});m.cyl([-0.52,4.02,0.69],[-0.52,4.02,0.70],0.012,0.012,6);m.cyl([-0.52,3.92,0.69],[-0.52,3.92,0.70],0.012,0.012,6);m.set({col:'#101216'});m.pipe([[-0.52,3.88,0.66],[-0.53,3.80,0.68],[-0.47,3.74,0.66],[-0.45,3.80,0.66]],0.012,5);   /* right-hand clip and cord */
 m.set({layer:T.shell,col:'#30363f'});m.box(0.50,4.09,0.65,0.19,0.09,0.09,{b:0.025});m.set({col:'#8d7c4c'});m.box(0.50,4.03,0.66,0.17,0.025,0.05,{b:0.008});m.set({col:'#2a2f37'});m.cyl([0.50,3.93,0.62],[0.50,3.93,0.705],0.105,0.095,16);m.set({col:'#6d747e',layer:T.shell});m.push(M.trs([0.50,3.93,0.70],[Math.PI/2,0,0])).ball([0,0,0],[0.062,0.03,0.062],12,6,{half:0.5}).pop();   /* chest light */
 m.set({layer:T.plain,col:'#14171c'});m.pipe([[0.44,4.45,0.60],[0.36,4.35,0.63],[0.40,4.22,0.64],[0.50,4.14,0.66]],0.016,5);
 m.set({col:'#7d838c',layer:T.plain});m.pipe([[-0.38,4.62,0.44],[-0.31,4.53,0.55],[-0.19,4.47,0.60],[-0.07,4.44,0.62]],0.014,5);m.pipe([[0.38,4.62,0.44],[0.31,4.53,0.55],[0.19,4.47,0.60],[0.07,4.44,0.62]],0.014,5);       /* neck chain */
 /* smoke grenade on his right */
 m.set({layer:T.label,col:'#53624a'});m.cyl([-0.80,3.44,0.66],[-0.80,2.96,0.66],0.135,0.135,18,{ru:-1,rv:1});m.set({layer:T.shell,col:'#3c4636'});m.cyl([-0.80,3.44,0.66],[-0.80,3.47,0.66],0.135,0.115,18);m.box(-0.80,3.535,0.66,0.13,0.13,0.13,{b:0.03});m.box(-0.75,3.60,0.70,0.17,0.035,0.09,{b:0.012});m.push(M.trs([-0.67,3.47,0.72],[0,0,0.10])).box(0,0,0,0.03,0.24,0.08,{b:0.01}).pop();m.set({col:'#8a8f86',layer:T.plain});(function(){var p=[];for(var a=0;a<=10;a++)p.push([-0.92,3.50+Math.sin(a*0.628)*0.055,0.70+Math.cos(a*0.628)*0.055]);m.pipe(p,0.010,5);})();
 m.set({layer:T.molle,col:'#262b33'});m.box(-0.80,3.17,0.56,0.30,0.30,0.10,{b:0.03});
 /* backpack */
 m.set({layer:T.packS,col:C.pack,uvs:1});m.box(0,3.70,-0.93,1.40,2.12,0.72,{b:0.20,fit:true,soft:0.35,tx:0.92,tz:0.86,faces:{b:T.pack,l:T.packS,r:T.packS,t:T.cloth,d:T.cloth}});
 m.set({layer:T.cloth,col:'#2a303a'});m.box(0,3.22,-1.27,1.08,0.86,0.12,{b:0.055,soft:0.3});m.set({col:'#2f3540'});m.box(0,4.32,-1.285,0.52,0.24,0.03,{b:0.012});
 m.set({layer:T.molle,col:'#2b313b',uvs:1.3});m.box(0,3.98,-1.29,1.16,0.085,0.03,{b:0.012});m.box(0,3.80,-1.30,1.16,0.085,0.03,{b:0.012});
 m.set({layer:T.cloth,col:'#20252c'});for(s=-1;s<=1;s+=2){m.box(s*0.72,3.05,-0.93,0.13,0.62,0.50,{b:0.05});m.box(s*0.44,3.95,-1.315,0.07,0.16,0.05,{b:0.02});m.box(s*0.60,4.18,-1.20,0.05,0.13,0.06,{b:0.018});m.box(s*0.715,3.92,-0.90,0.03,0.07,0.60,{b:0.01});m.box(s*0.715,3.60,-0.90,0.03,0.07,0.60,{b:0.01});}
 m.set({col:'#1a1d23'});m.pipe([[-0.16,4.70,-0.86],[-0.13,4.84,-0.86],[0.13,4.84,-0.86],[0.16,4.70,-0.86]],0.035,6);
 for(s=-1;s<=1;s+=2){m.set({col:'#15181d',layer:T.plain});m.pipe([[s*0.44,3.87,-1.33],[s*0.44,3.70,-1.34],[s*0.42,3.60,-1.33]],0.013,5);}
 /* ---------- head ---------- */
 m.bone=m.bone2=HEAD;m.set({layer:T.cloth,col:'#282c35',uvs:1});
 m.cyl([0,4.38,0],[0,4.72,0],0.44,0.42,16,{open:true});
 function headPt(a,b){var y=b,yy=(b-0.5)*2,r=0.565*Math.pow(1-Math.pow(Math.abs(yy),5),0.36);return [Math.sin(a)*r,4.56+y*1.20,Math.cos(a)*r*0.98];}
 m.sheet(22,12,function(u,v){return headPt(62*D+u*(360-124)*D,1-v*0.999-0.0005);},{flip:true,ru:3,rv:2});
 m.set({layer:T.face,col:'#787878'});m.sheet(18,14,function(u,v){return headPt((-62+u*124)*D,1-v*0.999-0.0005);},{flip:true});
 m.set({layer:T.cloth,col:'#3a2119'});for(s=-1;s<=1;s+=2)m.box(s*0.535,5.26,0.20,0.07,0.24,0.24,{b:0.03});                               /* hair by the ears */
 /* thin gold glasses */
 m.set({layer:T.plain,col:'#6f6a3c'});var GU=0.00071,GY=5.226;function gz(x){return Math.sqrt(Math.max(0,0.375-x*x*0.92))+0.005;}
 for(s=-1;s<=1;s+=2){(function(){var p=[],n=TX.LENS.length;for(var k=0;k<=n;k++){var q=TX.LENS[k%n],x=s*q[0]*GU;p.push([x,GY-q[1]*GU,gz(x)]);}m.pipe(p,0.0085,5);})();m.pipe([[s*0.390,GY+0.026,gz(0.39)],[s*0.52,GY+0.026,0.32],[s*0.60,GY+0.026,0.05]],0.010,5);}
 m.pipe([[-0.037,GY+0.076,0.617],[0,GY+0.078,0.625],[0.037,GY+0.076,0.617]],0.0085,5);m.set({col:'#7e8d8c'});m.pipe([[-0.145,GY+0.152,gz(0.145)],[0,GY+0.154,0.622],[0.145,GY+0.152,gz(0.145)]],0.008,5);m.pipe([[-0.040,GY-0.030,0.612],[-0.058,GY-0.080,0.602]],0.011,5);m.pipe([[0.040,GY-0.030,0.612],[0.058,GY-0.080,0.602]],0.011,5);
 /* helmet shell, rim, pads */
 m.set({layer:T.shell,col:C.helm,uvs:2});m.sheet(44,14,function(u,v){return helmetPt((u*360-180)*D,0.001+v*0.999);},{flip:true,ru:3,rv:2});
 m.set({col:'#12151a'});m.sheet(44,3,function(u,v){var a=(u*360-180)*D,p=helmetPt(a,1),q=helmetPt(a,0.93,-0.09);return V.mix(p,q,v);},{ru:3});
 m.set({col:'#453d30',layer:T.cloth});(function(){var p=[];for(var k=0;k<=52;k++)p.push(helmetPt((k/52*360-180)*D,1.0,0.004));m.pipe(p,0.012,5);})();
 function patch(a0,a1,b0,b1,out,nu,nv,lay,col){m.set({layer:lay,col:col});m.sheet(nu,nv,function(u,v){return helmetPt((a0+(a1-a0)*u)*D,b0+(b1-b0)*v,out*Math.min(1,8*Math.min(u,1-u,v,1-v)+0.25));},{flip:true,ru:1.2,rv:0.8});}
 patch(-34,34,0.16,0.40,0.022,12,6,T.cloth,'#2a2f38');                                                                                  /* top fabric panels */
 for(s=-1;s<=1;s+=2){patch(s>0?42:-84,s>0?84:-42,0.24,0.58,0.022,10,6,T.camo,'#3b3f42');patch(s>0?100:-150,s>0?150:-100,0.22,0.62,0.022,10,6,T.camo,'#393d40');}
 patch(158,202,0.20,0.52,0.022,8,6,T.cloth,'#2a2f38');
 for(s=-1;s<=1;s+=2){                                                                                                                    /* side rails follow the curved cut */
  m.set({layer:T.rail,col:'#2a2f37'});m.sheet(20,2,function(u,v){var a=s*(48+u*92)*D,p=helmetPt(a,0.80+v*0.15,0.055);return p;},{flip:s>0,ru:0.4,rv:4,nfix:function(p){return V.nrm([p[0],(p[1]-5.24)*0.5,p[2]]);}});
  m.set({layer:T.plain,col:'#1a1e24'});var p=[];for(i=0;i<=16;i++)p.push(helmetPt(s*(46+i*6)*D,0.785,0.05));m.pipe(p,0.024,5);p=[];for(i=0;i<=16;i++)p.push(helmetPt(s*(46+i*6)*D,0.965,0.045));m.pipe(p,0.024,5);
  for(i=0;i<5;i++){var q=helmetPt(s*(58+i*18)*D,0.875,0.075);m.set({col:'#40392e'});m.push(M.trs(q,[0,s*(58+i*18)*D,0])).box(0,0,0,0.075,0.045,0.02,{b:0.008}).pop();}
  /* headset cup, band, straps */
  m.set({layer:T.shell,col:C.cup});m.box(s*0.665,5.05,0.03,0.17,0.50,0.40,{b:0.075});m.set({col:'#262a2c'});m.box(s*0.765,5.05,0.03,0.07,0.36,0.28,{b:0.03});m.set({col:'#15181c'});m.cyl([s*0.79,5.05,0.03],[s*0.815,5.05,0.03],0.05,0.045,12);m.box(s*0.575,5.05,0.03,0.07,0.46,0.36,{b:0.03});
  m.pipe([[s*0.70,5.28,0.03],[s*0.735,5.42,-0.02],[s*0.72,5.55,-0.06]],0.026,6);m.set({col:'#181b21',layer:T.cloth});m.pipe([helmetPt(s*52*D,0.98),[s*0.50,4.92,0.36],[s*0.27,4.60,0.47]],0.026,5);m.pipe([helmetPt(s*130*D,0.98),[s*0.54,4.86,0.05],[s*0.27,4.60,0.45]],0.022,5);
 }
 m.set({layer:T.plain,col:'#14171b'});m.pipe([[0.74,4.90,0.12],[0.72,4.78,0.34],[0.52,4.72,0.52],[0.30,4.73,0.605],[0.16,4.745,0.63]],0.017,6);m.ball([0.12,4.75,0.635],[0.075,0.052,0.052],10,8);m.ball([0.025,4.75,0.645],[0.052,0.044,0.044],10,8);   /* boom mic, his left */
 /* rear battery box, front mount */
 m.set({layer:T.shell,col:'#2a303a'});m.box(0,5.36,-0.88,0.34,0.25,0.13,{b:0.03});m.set({col:'#1d2128'});m.box(0,5.36,-0.955,0.26,0.16,0.03,{b:0.012});m.box(0,5.20,-0.86,0.40,0.05,0.10,{b:0.015});m.set({col:'#40392e'});m.pipe([[-0.55,5.06,-0.52],[-0.30,5.02,-0.72],[0,5.0,-0.79],[0.30,5.02,-0.72],[0.55,5.06,-0.52]],0.016,5);
 m.set({layer:T.shell,col:'#262b33'});m.push(M.trs([0,5.60,0.62],[-0.42,0,0])).box(0,0,0,0.36,0.27,0.09,{b:0.03}).set({col:'#30353e'}).box(0,0.0,0.06,0.20,0.18,0.09,{b:0.02}).set({col:'#15181c'}).cyl([-0.13,0.09,0.04],[-0.13,0.09,0.06],0.018,0.018,6).cyl([0.13,0.09,0.04],[0.13,0.09,0.06],0.018,0.018,6).cyl([-0.13,-0.09,0.04],[-0.13,-0.09,0.06],0.018,0.018,6).cyl([0.13,-0.09,0.04],[0.13,-0.09,0.06],0.018,0.018,6).pop();
 /* night vision tubes: built flipped down in front of the eyes, the joint swings them up */
 m.bone=m.bone2=NVG;m.set({layer:T.shell,col:'#2a2f38'});
 m.box(0,5.62,0.74,0.14,0.10,0.26,{b:0.025});m.box(0,5.44,0.92,0.10,0.40,0.12,{b:0.03});m.box(0,5.24,0.92,0.42,0.09,0.16,{b:0.03});m.cyl([0,5.36,0.80],[0,5.36,1.10],0.055,0.045,10);
 for(s=-1;s<=1;s+=2){var x=s*0.215;m.set({col:'#2b303a',layer:T.shell});m.cyl([x,5.13,0.70],[x,5.13,0.96],0.115,0.125,16);m.cyl([x,5.13,0.96],[x,5.13,1.20],0.137,0.137,16);m.cyl([x,5.13,1.20],[x,5.13,1.36],0.122,0.147,16);m.set({col:'#20242b'});for(i=0;i<3;i++)m.cyl([x,5.13,1.00+i*0.07],[x,5.13,1.025+i*0.07],0.146,0.146,16);m.box(x+s*0.135,5.13,1.06,0.05,0.17,0.17,{b:0.02});m.cyl([x,5.13,0.67],[x,5.13,0.72],0.127,0.127,16);
  m.set({col:'#2438b0',layer:T.dial.plain||T.plain,glow:0.16});m.cyl([x,5.13,0.664],[x,5.13,0.669],0.092,0.092,16);m.set({col:'#1b3f63',glow:0.05});m.cyl([x,5.13,1.361],[x,5.13,1.366],0.115,0.115,16);m.set({glow:0});}
 rifle(m,GUN,MAG);
 return m.build();
}

/* ---------- Commander Nive: the same joints and block limbs, a lot fatter, in dress uniform, with the photo as the face ---------- */
function chaser(){
 var m=new R.Mesh(),i,s,coat='#4b5236',dark='#343a26',pants='#3a3f2b',gold='#a8873a',lea='#3a2214';
 [[-0.48,LRU,LRL],[0.48,LLU,LLL]].forEach(function(l){limb(m,l[0],0,[{y:2.42,x:0.46,z:0.53,w:0},{y:1.62,x:0.47,z:0.55,w:0},{y:1.44,x:0.47,z:0.55,w:0.12},{y:1.30,x:0.47,z:0.54,w:0.42},{y:1.18,x:0.46,z:0.52,w:0.72},{y:1.02,x:0.45,z:0.50,w:1},{y:0.30,x:0.44,z:0.48,w:1}],l[1],l[2],pants,[T.legF,T.legS,T.legF,T.legS],0.06);
  noM(m);m.bone=m.bone2=l[1];m.w=0;m.set({layer:T.plain,col:'#8e2a22'});m.box(l[0]+(l[0]<0?-0.468:0.468),1.95,0,0.02,0.84,0.12,{b:0.006});                         /* red trouser stripe */
  m.bone=m.bone2=l[2];m.set({layer:T.shell,col:'#17130f'});m.box(l[0],0.66,0,0.97,0.86,1.06,{b:0.07});m.box(l[0],1.09,0,1.0,0.08,1.09,{b:0.03});});                     /* tall boots */
 [[-0.48,FR],[0.48,FL]].forEach(function(l){noM(m);m.bone=m.bone2=l[1];m.w=0;m.set({layer:T.shell,col:'#17130f'});m.box(l[0],0.19,0.07,0.97,0.34,1.20,{b:0.10});m.set({col:'#0c0a08'}).box(l[0],0.04,0.07,1.0,0.08,1.24,{b:0.03});});
 [[-1.42,ARU,ARL],[1.42,ALU,ALL]].forEach(function(l){var x=l[0];limb(m,x,0,[{y:4.60,x:0.475,z:0.52,w:0},{y:3.85,x:0.49,z:0.54,w:0},{y:3.60,x:0.49,z:0.54,w:0.10},{y:3.46,x:0.49,z:0.54,w:0.36},{y:3.32,x:0.49,z:0.54,w:0.70},{y:3.14,x:0.485,z:0.53,w:1},{y:2.62,x:0.48,z:0.52,w:1}],l[1],l[2],coat,[T.armI,T.armI,T.armI,T.armI],0.06);
  noM(m);m.w=0;m.bone=m.bone2=l[2];m.set({layer:T.plain,col:gold});m.box(x,2.80,0,1.01,0.05,1.09,{b:0.015});m.box(x,2.70,0,1.01,0.05,1.09,{b:0.015});m.set({layer:T.cloth,col:'#b9b5a6'});m.box(x,2.44,0,0.95,0.38,1.02,{b:0.09});                    /* cuff rings, white gloves */
  m.bone=m.bone2=l[1];m.set({layer:T.gold,col:gold});m.box(x,4.645,0,0.92,0.09,0.72,{b:0.03});m.set({layer:T.plain,col:'#7a1f1a'});m.box(x,4.70,0,0.70,0.03,0.50,{b:0.01});m.set({col:'#e8cf86'});for(i=0;i<3;i++)m.push(M.tr(x-0.22+i*0.22,4.72,0)).cyl([0,-0.01,0],[0,0.03,0],0.075,0.055,5).pop();
  m.set({col:gold});for(i=0;i<9;i++)m.cyl([x+(x<0?-0.47:0.47),4.62,-0.32+i*0.08],[x+(x<0?-0.50:0.50),4.42,-0.32+i*0.08],0.028,0.024,5);                                                             /* shoulder boards with fringe */
  if(x>0){m.set({layer:T.cloth,col:'#7a1f1a'});m.box(x+0.485,4.02,0,0.03,0.34,0.40,{b:0.01});m.set({layer:T.plain,col:'#e8cf86'});m.push(M.trs([x+0.50,4.02,0],[0,0,-Math.PI/2])).cyl([0,-0.01,0],[0,0.02,0],0.12,0.10,5).pop();}
 });
 noM(m);m.bone=m.bone2=HIP;m.w=0;m.set({layer:T.cloth,col:pants});m.box(0,2.42,0,1.84,0.36,1.06,{b:0.05});m.set({col:coat});m.sheet(30,3,function(u,v){var a=u*6.2832;return [Math.sin(a)*(1.10+v*0.05),2.66-v*0.42,0.10+Math.cos(a)*(0.93+v*0.05)];},{flip:true,ru:4});
 m.bone=m.bone2=TOR;m.set({layer:T.cloth,col:coat});m.box(0,3.60,0,1.88,2.0,1.04,{b:0.10});m.ball([0,3.38,0.32],[1.10,0.92,0.92],28,18,{ru:3,rv:2});m.ball([0,3.30,-0.14],[1.13,0.80,0.68],26,14,{ru:3,rv:2});m.ball([0,4.10,0.12],[0.90,0.52,0.62],20,12,{ru:3,rv:2});   /* the belly */
 function on(x,y,o){var k=1-Math.pow(x/1.10,2)-Math.pow((y-3.38)/0.92,2),z=k>0?0.32+0.92*Math.sqrt(k):0.52,k2=1-Math.pow(x/0.90,2)-Math.pow((y-4.10)/0.52,2),z2=k2>0?0.12+0.62*Math.sqrt(k2):0;return [x,y,Math.max(z,z2,0.52)+(o||0)];}
 m.set({layer:T.shell,col:lea});m.sheet(36,1,function(u,v){var a=u*6.2832;return [Math.sin(a)*1.155,2.98-v*0.20,0.16+Math.cos(a)*1.02];},{flip:true,ru:4,rv:0.4});m.set({layer:T.plain,col:gold});m.box(0,2.88,1.19,0.36,0.24,0.06,{b:0.03});m.set({col:'#5b4419'});m.box(0,2.88,1.215,0.22,0.12,0.03,{b:0.01});      /* belt */
 m.set({layer:T.shell,col:lea});(function(){var p=[];for(i=0;i<=12;i++)p.push(on(-0.62+i*0.112,4.42-i*0.115,0.035));m.pipe(p,0.05,6);})();                                                                               /* strap across the chest */
 m.set({layer:T.plain,col:'#d8d4c6'});m.sheet(4,4,function(u,v){var x=(u-0.5)*0.42*(1-v*0.75);return on(x,4.52-v*0.52,0.012);},{flip:true});m.set({col:'#20170f'});m.sheet(2,8,function(u,v){var x=(u-0.5)*0.13;return on(x,4.50-v*0.48,0.03);},{flip:true});                              /* shirt and tie */
 m.set({layer:T.cloth,col:dark});for(s=-1;s<=1;s+=2)(function(s){m.sheet(2,8,function(u,v){var x=s*(0.24+u*0.20)*(1-v*0.62);return on(x,4.58-v*0.70,0.03);},{flip:s>0});})(s);
 m.set({layer:T.plain,col:gold});for(i=0;i<4;i++)m.ball(on(0.02,3.76-i*0.21,0.02),0.05,8,6);
 var rib=['#8e2a22','#2b4a86','#b08a2c','#2f6b3c','#8e2a22','#6a6a70','#2b4a86','#a44d1f','#2f6b3c'];for(i=0;i<9;i++){m.set({col:rib[i]});var q=on(0.36+(i%3)*0.155,4.26-Math.floor(i/3)*0.085,0.02);m.push(M.trs(q,[-0.25,0.35,0])).box(0,0,0,0.14,0.07,0.03,{b:0.006}).set({col:'#d8d4c6'}).box(0,0,0.003,0.03,0.07,0.03,{b:0.004}).pop();}   /* medal ribbons */
 for(i=0;i<3;i++){q=on(0.36+i*0.17,3.90,0.03);m.set({col:rib[i]});m.push(M.trs(q,[-0.1,0.4,0])).box(0,0,0,0.08,0.12,0.03,{b:0.006}).set({col:gold}).push(M.trs([0,-0.12,0.01],[Math.PI/2,0,0])).cyl([0,-0.015,0],[0,0.02,0],0.075,0.065,8).pop().pop();}
 m.set({layer:T.plain,col:gold});for(var c2=0;c2<2;c2++){var pp=[];for(i=0;i<=10;i++){var t=i/10;pp.push(on(-0.86+t*0.70,4.46-t*0.20-Math.sin(t*3.14)*(0.30+c2*0.14),0.05));}m.pipe(pp,0.024,5);}                                                                     /* gold cord */
 m.bone=m.bone2=HEAD;m.set({layer:T.plain,col:'#8d674d'});m.cyl([0,4.45,0],[0,4.80,0],0.42,0.42,14);m.set({layer:T.cloth,col:dark});m.cyl([0,4.50,0],[0,4.66,0],0.50,0.46,16);
 m.set({layer:T.plain,col:'#24170f'});m.push(M.trs([0,5.55,0],[Math.PI/2,0,0])).cyl([0,-0.16,0],[0,0.16,0],0.92,0.92,32).pop();
 /* the photo, on both sides, so he always looks at you */
 for(s=-1;s<=1;s+=2){m.set({layer:T.nive,col:'#8a8a8a',glow:0.10});(function(){var c=m.v([0,5.55,s*0.17],[0,0,s],0.5,0.5),p=[];for(i=0;i<=36;i++){var a=i/36*6.2832;p.push(m.v([s*Math.cos(a)*0.88,5.55+Math.sin(a)*0.88,s*0.17],[0,0,s],0.5+Math.cos(a)*0.5,0.5-Math.sin(a)*0.5));}for(i=0;i<36;i++)m.tri(c,p[i],p[i+1]);})();}m.set({glow:0});
 /* officer's cap */
 m.set({layer:T.cloth,col:'#5b1a16'});m.cyl([0,6.16,0],[0,6.38,0],0.80,0.82,28,{ru:4,rv:0.4,open:true});m.set({col:coat});
 m.sheet(32,5,function(u,v){var a=u*6.2832,r=v<0.55?0.82+v*0.62:1.16-(v-0.55)*0.25,tilt=Math.cos(a)*0.17*Math.min(1,v*1.6);return [Math.sin(a)*r*1.02,6.36+Math.sin(Math.min(1,v)*1.57)*0.34+tilt,Math.cos(a)*r*0.88];},{flip:false,ru:4});
 m.sheet(32,2,function(u,v){var a=u*6.2832,r=1.05*(1-v*0.999)+0.001,tilt=Math.cos(a)*0.17*(1-v*0.6);return [Math.sin(a)*r*1.02,6.70+tilt+v*0.05,Math.cos(a)*r*0.88];},{flip:false,ru:4,nfix:function(){return [0,1,0];}});
 m.set({layer:T.gold,col:gold});m.cyl([0,6.15,0],[0,6.21,0],0.835,0.835,28,{open:true,ru:3,rv:1});for(s=-1;s<=1;s+=2){
  m.set({layer:T.shell,col:'#0d0f0c'});m.sheet(18,3,function(u,v){var a=(-68+u*136)*D;return [Math.sin(a)*(0.80+v*0.20),6.20-v*0.17-Math.cos(a)*v*0.10,s*Math.cos(a)*(0.80+v*0.42)];},{flip:s<0});m.sheet(18,1,function(u,v){var a=(-68+u*136)*D;return [Math.sin(a)*(1.0-v*0.2),6.03+v*0.13-Math.cos(a)*0.10*(1-v),s*Math.cos(a)*(1.22-v*0.42)];},{flip:s<0});
  m.set({layer:T.plain,col:gold});var br=[];for(i=0;i<=12;i++){var a=(-58+i*9.67)*D;br.push([Math.sin(a)*0.965,6.075-Math.cos(a)*0.075,s*Math.cos(a)*1.14]);}m.pipe(br,0.028,5);
  m.push(M.trs([0,6.50,s*0.98],[s*(Math.PI/2-0.25),0,0])).cyl([0,-0.03,0],[0,0.05,0],0.17,0.13,5).pop();m.push(M.trs([0,6.28,s*0.82],[s*Math.PI/2,0,0])).cyl([0,-0.03,0],[0,0.05,0],0.10,0.08,12).pop();
  for(var w=-1;w<=1;w+=2)for(i=0;i<4;i++)m.push(M.trs([w*(0.20+i*0.085),6.47+i*0.045,s*(0.955-i*0.03)],[0,0,w*(0.5+i*0.1)])).box(0,0,0,0.16,0.035,0.03,{b:0.01}).pop();}
 return m.build();
}

/* ---------- posing ---------- */
/* a pose is a plain list of numbers; anything missing is 0 */
var KEYS=['hx','hy','hz','hrx','hry','hrz','tx','ty','tz','nx','ny','nz','rl','rs','rt','re','ll','ls','lt','le','rh','rho','rk','rf','lh','lho','lk','lf','nv','gx','gy','gz','grx','gry','grz','gm','ikr','ikl','rx','ry','rz','lx','ly','lz','mg','as','gh','gp','gw'];
function blend(a,b,t){var o={},i,k;for(i=0;i<KEYS.length;i++){k=KEYS[i];o[k]=(a[k]||0)*(1-t)+(b[k]||0)*t;}if(a.lt3||b.lt3)o.lt3=b.lt3||a.lt3;return o;}
function add(a,b,s){var o={},k;for(k in a)o[k]=a[k];for(k in b)o[k]=(o[k]||0)+b[k]*(s===undefined?1:s);return o;}
/* two-part arm that reaches for a point: returns the upper and lower joint */
function reach(sh,tg,pole,l1,l2){
 var d=V.sub(tg,sh),L=V.len(d),mx=(l1+l2)*0.985;if(L>mx){var pull=Math.min(L-mx,0.75);sh=V.add(sh,V.mul(V.nrm(d),pull));d=V.sub(tg,sh);L=Math.min(V.len(d),mx);}L=Math.max(L,0.35);
 var n=V.nrm(d),c=(l1*l1+L*L-l2*l2)/(2*l1*L),ang=Math.acos(Math.max(-1,Math.min(1,c))),pp=V.nrm(V.sub(pole,V.mul(n,V.dot(pole,n)))),el=V.add(sh,V.add(V.mul(n,Math.cos(ang)*l1),V.mul(pp,Math.sin(ang)*l1)));
 return {s:sh,e:el,t:V.add(sh,V.mul(n,L)),p:pp};
}
function seg(a,b,fw){var y=V.nrm(V.sub(a,b)),x=V.nrm(V.crs(y,fw)),z=V.crs(x,y);return M.basis(x,y,z,a);}   /* joint at a, limb runs down to b, front faces fw */
function pose(p,out,root,sling){
 var W=[],i;function ch(b,r,ex){var pv=PIV[b],pr=PAR[b]>=0?PIV[PAR[b]]:[0,0,0],loc=M.eul(r[0]*D,r[1]*D,r[2]*D);loc[12]=pv[0]-pr[0]+(ex?ex[0]:0);loc[13]=pv[1]-pr[1]+(ex?ex[1]:0);loc[14]=pv[2]-pr[2]+(ex?ex[2]:0);W[b]=PAR[b]>=0?M.mul(W[PAR[b]],loc):M.mul(root,loc);}
 function g(k){return p[k]||0;}
 ch(HIP,[g('hrx'),g('hry'),g('hrz')],[g('hx'),g('hy'),g('hz')]);ch(TOR,[g('tx'),g('ty'),g('tz')]);ch(HEAD,[g('nx'),g('ny'),g('nz')]);
 var slim=g('as'),inw=slim*0.45;
 ch(ARU,[-g('rl'),g('rt'),-g('rs')],[inw,0,0]);ch(ARL,[-g('re'),0,0]);ch(ALU,[-g('ll'),-g('lt'),g('ls')],[-inw,0,0]);ch(ALL,[-g('le'),0,0]);
 ch(LRU,[-g('rh'),0,-g('rho')]);ch(LRL,[g('rk'),0,0]);ch(FR,[g('rf'),0,0]);ch(LLU,[-g('lh'),0,g('lho')]);ch(LLL,[g('lk'),0,0]);ch(FL,[g('lf'),0,0]);
 ch(NVG,[-(1-g('nv'))*102,0,0],[0,-0.40*(1-g('nv')),-0.10*(1-g('nv'))]);
 /* rifle: gm 0 = held at the place given (chest space), 1 = slung across the back like in the video */
 var hold=M.eul(g('grx')*D,g('gry')*D,g('grz')*D);hold[12]=g('gx');hold[13]=g('gy')-2.6;hold[14]=g('gz');hold=M.mul(W[TOR],hold);
 var gm=g('gm'),gw=hold;
 if(gm>0.001){var dz=V.nrm([-0.50,-0.80,-0.30]),up=V.nrm(V.crs(dz,[0.75,-0.45,0.2])),xx=V.nrm(V.crs(up,dz));up=V.crs(dz,xx);var sl=M.basis(xx,up,dz,[-0.02,4.05-2.6,-0.60]);sl=M.mul(W[TOR],sl);if(gm>0.999)gw=sl;else{gw=new Float32Array(16);for(i=0;i<16;i++)gw[i]=hold[i]*(1-gm)+sl[i]*gm;var a=V.nrm([gw[0],gw[1],gw[2]]),c=V.nrm([gw[8],gw[9],gw[10]]),b=V.nrm(V.crs(c,a));a=V.crs(b,c);gw=M.basis(a,b,c,[gw[12],gw[13],gw[14]]);}}
 W[GUN]=gw;W[MAG]=M.mul(gw,M.trs([PIV[MAG][0]+g('mg')*0.0,PIV[MAG][1]-g('mg')*0.75,PIV[MAG][2]+g('mg')*0.10],[g('mg')*0.5,0,0]));
 /* hands that hold on to the rifle or touch something: rx.. / lx.. are places in rifle space (when gun) or chest space */
 function arm(up,lo,w,tg,side){
  if(w<=0.001)return;var sh=M.pt(W[TOR],V.add(V.sub(PIV[up],PIV[TOR]),[-side*inw,0,0])),pole=M.dir(W[TOR],[side*0.55,-0.9,-0.35]),r=reach(sh,tg,pole,0.70,0.86);
  var fw=V.nrm(V.add(V.mul(V.nrm(V.sub(r.t,r.e)),0.001),M.dir(W[TOR],[0,0.35,1]))),fu=V.nrm(V.sub(r.e,r.s)),fl=V.nrm(V.sub(r.t,r.e));
  var U=seg(r.s,r.e,V.nrm(V.sub(fl,V.mul(fu,V.dot(fl,fu)-0.0001)))),L=seg(r.e,r.t,V.nrm(V.sub(V.mul(fu,-1),V.mul(fl,-V.dot(fu,fl)-0.0001))));
  if(w>=0.999){W[up]=U;W[lo]=L;return;}
  [[up,U],[lo,L]].forEach(function(e){var A=W[e[0]],B=e[1],m=new Float32Array(16);for(var k=0;k<16;k++)m[k]=A[k]*(1-w)+B[k]*w;var y=V.nrm([m[4],m[5],m[6]]),z=V.nrm([m[8],m[9],m[10]]),x=V.nrm(V.crs(y,z));z=V.crs(x,y);W[e[0]]=M.basis(x,y,z,[m[12],m[13],m[14]]);});
  /* the lower part must start where the upper part ends */
  var j=M.pt(W[up],[0,-0.70,0]);W[lo][12]=j[0];W[lo][13]=j[1];W[lo][14]=j[2];
 }
 var gR=M.pt(gw,[g('rx'),g('ry'),g('rz')]),gL=M.pt(gw,[g('lx'),g('ly'),g('lz')]);
 if(p.lt3)gL=M.pt(W[TOR],[p.lt3[0],p.lt3[1]-2.6,p.lt3[2]]);   /* touching something in front of the chest instead of the rifle */
 var gh=g('gh')*(1-gm);
 if(gh>0.001){var hm=M.mul(W[ARL],M.trs([0,-0.80,0.10],[g('gp')*D,g('gw')*D,0]));if(gh<0.999){var mm=new Float32Array(16);for(i=0;i<16;i++)mm[i]=W[GUN][i]*(1-gh)+hm[i]*gh;var c1=V.nrm([mm[8],mm[9],mm[10]]),b1=V.nrm([mm[4],mm[5],mm[6]]),a1=V.nrm(V.crs(b1,c1));b1=V.crs(c1,a1);hm=M.basis(a1,b1,c1,[mm[12],mm[13],mm[14]]);}W[GUN]=hm;W[MAG]=M.mul(hm,M.tr(PIV[MAG][0],PIV[MAG][1],PIV[MAG][2]));}
 arm(ARU,ARL,g('ikr'),gR,-1);arm(ALU,ALL,g('ikl'),gL,1);
 if(slim>0.001)[ARU,ARL,ALU,ALL].forEach(function(b){for(var k=0;k<3;k++){W[b][k]*=1-slim;W[b][8+k]*=1-slim;}});
 for(i=0;i<16;i++){var pv=PIV[i];if(i===GUN)pv=[0,0,0];var t=W[i];out.set(t,i*16);out[i*16+12]=t[12]-(t[0]*pv[0]+t[4]*pv[1]+t[8]*pv[2]);out[i*16+13]=t[13]-(t[1]*pv[0]+t[5]*pv[1]+t[9]*pv[2]);out[i*16+14]=t[14]-(t[2]*pv[0]+t[6]*pv[1]+t[10]*pv[2]);}
 return W;
}
/* smooth loop through a list of values */
function loopv(a,t){var n=a.length;t=((t%1)+1)%1*n;var i=Math.floor(t),f=t-i,p0=a[(i-1+n)%n],p1=a[i%n],p2=a[(i+1)%n],p3=a[(i+2)%n];return 0.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f*f*f);}
/* the sprint, read frame by frame from the video: 14 steps for one full cycle of 0.58 s (left side; the right side is half a cycle later) */
var RUN={arm:[2,14,24,28,27,14,-6,-34,-62,-78,-82,-78,-62,-28],el:[92,92,90,88,88,90,92,92,90,86,84,84,88,92],
 th:[24,10,-6,-22,-38,-40,-22,-4,12,34,52,58,50,38],kn:[30,26,20,14,10,30,74,96,100,96,88,62,38,30],ft:[0,-4,-6,-4,14,22,16,10,6,2,0,-4,-8,-6]};
function run(ph,k){
 k=k===undefined?1:k;var q=ph+0.5,p={gm:1,nv:0,as:0.15};
 p.ll=loopv(RUN.arm,ph)*k+4;p.le=loopv(RUN.el,ph);p.rl=loopv(RUN.arm,q)*k+4;p.re=loopv(RUN.el,q);p.ls=7;p.rs=7;p.lt=6;p.rt=6;
 p.lh=loopv(RUN.th,ph)*k;p.lk=loopv(RUN.kn,ph)*k+4;p.lf=loopv(RUN.ft,ph)*k;p.rh=loopv(RUN.th,q)*k;p.rk=loopv(RUN.kn,q)*k+4;p.rf=loopv(RUN.ft,q)*k;
 var tw=Math.sin((ph+0.10)*6.2832);
 p.hrx=9*k;p.tx=19*k;p.nx=-21*k;p.hry=-7*tw*k;p.ty=15*tw*k;p.ny=-8*tw*k;p.hrz=2.5*Math.sin(ph*6.2832)*k;p.tz=-3*Math.sin(ph*6.2832)*k;
 p.lh+=9*k;p.rh+=9*k;p.hy=(-0.10+0.10*Math.cos((ph-0.30)*12.566))*k;
 return p;
}
return {build:soldier,buildChaser:chaser,pose:pose,run:run,blend:blend,add:add,loopv:loopv,rifle:rifle,limb:limb,PIV:PIV,HIP:HIP,TOR:TOR,HEAD:HEAD,ARL:ARL,ALL:ALL,GUN:GUN,FR:FR,FL:FL,NVG:NVG,MAG:MAG,C:C};
})();
