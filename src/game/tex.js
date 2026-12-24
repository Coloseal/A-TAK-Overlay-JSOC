/* Pictures painted by the game itself (cloth, webbing, camo, concrete, containers...). Middle grey means "no change", the see-through value says how shiny it is. */
var TX=(function(){
'use strict';
var S=512,names=[],cvs=[],sd=11;
function rnd(){sd=(sd*16807)%2147483647;return sd/2147483647;}
function hash(x,y){var h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967295;}
/* smooth noise that repeats, so it can be tiled */
var cache={};
function noise(p,oct){
 var k=p+'_'+oct;if(cache[k])return cache[k];var o=new Float32Array(S*S),q=p,am=0.5,t=0,x,y,i;
 for(i=0;i<oct&&q<=S;i++){
  var L=new Float32Array(q*q);for(y=0;y<q*q;y++)L[y]=hash(y%q,(y/q)|0)*am;var x0=new Int32Array(S),x1=new Int32Array(S),fx=new Float32Array(S);for(x=0;x<S;x++){var v=x*q/S,c=Math.floor(v),f=v-c;x0[x]=c;x1[x]=(c+1)%q;fx[x]=f*f*(3-2*f);}
  var row=new Float32Array(S),ro2=new Float32Array(S),cy=-1;
  for(y=0;y<S;y++){var a=x0[y]*q,b=x1[y]*q,g=fx[y],at=y*S;if(x0[y]!==cy){cy=x0[y];for(x=0;x<S;x++){row[x]=L[a+x0[x]]+(L[a+x1[x]]-L[a+x0[x]])*fx[x];ro2[x]=L[b+x0[x]]+(L[b+x1[x]]-L[b+x0[x]])*fx[x];}}for(x=0;x<S;x++)o[at+x]+=row[x]+(ro2[x]-row[x])*g;}
  t+=am;am*=0.5;q*=2;}
 for(i=0;i<o.length;i++)o[i]/=t;return cache[k]=o;
}
function layer(name,gloss,fn){var c=document.createElement('canvas');c.width=c.height=S;var g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,S,S);fn(g,c);
 var d=g.getImageData(0,0,S,S),p=d.data;for(var i=3;i<p.length;i+=4){var gl=typeof gloss==='function'?gloss(p[i-3],p[i-2],p[i-1],(i>>2)%S,(i>>2)/S|0):gloss;p[i]=Math.max(1,gl*255);}
 /* keep the shine value exact: hand over the raw numbers, not a see-through picture */
 names.push(name);cvs.push(new Uint8Array(p.buffer));T[name]=names.length-1;return c;}
var T={};
function px(g,fn){var d=g.getImageData(0,0,S,S),p=d.data,i=0;for(var y=0;y<S;y++)for(var x=0;x<S;x++,i+=4){var r=fn(x,y,p[i],p[i+1],p[i+2]);if(typeof r==='number'){p[i]=p[i+1]=p[i+2]=r;}else{p[i]=r[0];p[i+1]=r[1];p[i+2]=r[2];}}g.putImageData(d,0,0);}
function line(g,pts,w,c,dash){g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash||[]);g.lineJoin='round';g.beginPath();g.moveTo(pts[0],pts[1]);for(var i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke();g.setLineDash([]);}
/* a sewn seam: dark groove, light edge, tiny stitches */
function seam(g,pts){line(g,pts,4,'rgba(40,42,48,0.45)');g.save();g.translate(2,2);line(g,pts,1.5,'rgba(200,205,215,0.22)');g.restore();g.save();g.translate(-5,-1);line(g,pts,1.2,'rgba(190,195,205,0.30)',[7,5]);g.restore();}
function cloth(g,amt){var n=noise(5,5),f=noise(64,1);px(g,function(x,y,r){var w=((x&7)===0||(y&7)===0)?-5:0,k=((x+y)&1)?2:-2;return r+(n[y*S+x]-0.5)*(amt||70)+w+k+(f[y*S+x]-0.5)*14;});}
function folds(g,list){for(var i=0;i<list.length;i++){var f=list[i];var gr=g.createLinearGradient(f[0],f[1]-f[3],f[0],f[1]+f[3]);gr.addColorStop(0,'rgba(210,214,224,0)');gr.addColorStop(0.42,'rgba(210,214,224,0.10)');gr.addColorStop(0.55,'rgba(20,22,28,0.20)');gr.addColorStop(1,'rgba(20,22,28,0)');g.save();g.translate(f[0],f[1]);g.rotate(f[4]||0);g.translate(-f[0],-f[1]);g.fillStyle=gr;g.beginPath();g.ellipse(f[0],f[1],f[2],f[3],0,0,6.3);g.fill();g.restore();}}
function hazard(g,x,y,w,h,n,a,b){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=a;g.fillRect(x,y,w,h);g.fillStyle=b;var s=w/n,k=h===S?s*3:h*0.8;for(var i=-5;i<n+2;i+=1){g.beginPath();g.moveTo(x+i*s,y+h);g.lineTo(x+i*s+s*0.5,y+h);g.lineTo(x+i*s+s*0.5+k,y);g.lineTo(x+i*s+k,y);g.closePath();g.fill();}g.restore();}
function camoFill(g,cols,n,sz){for(var i=0;i<n;i++){g.fillStyle=cols[Math.floor(rnd()*cols.length)];var x=rnd()*S,y=rnd()*S,r=sz*(0.5+rnd());for(var ox=-1;ox<=1;ox++)for(var oy=-1;oy<=1;oy++){g.beginPath();var a0=rnd()*6;g.moveTo(x+ox*S+r,y+oy*S);sd=(i*7919+17)%2147483647||1;for(var a=0;a<9;a++){var an=a/9*6.283,q=r*(0.55+0.55*rnd());g.lineTo(x+ox*S+Math.cos(an)*q*1.3,y+oy*S+Math.sin(an)*q*0.8);}g.closePath();g.fill();}sd=(i*104729+91)%2147483647||1;}}

/* ---------- the soldier ---------- */
var faceC,faceG;
/* his face behind the glasses: drawn again when he blinks or looks around. look -1..1 (his left/right), lid 0 open..1 shut */
/* outline of one lens in the picture: right of the middle of the glasses, down from the eyes */
var LENS=[[52,-62],[66,-135],[106,-186],[186,-203],[300,-200],[408,-178],[497,-138],[542,-84],[555,-22],[548,68],[526,140],[476,198],[396,230],[326,236],[256,218],[188,172],[118,98],[66,18]];
function face(look,lookY,lid){
 var g=faceG;g.setTransform(1,0,0,1,0,0);g.fillStyle='#262a32';g.fillRect(0,0,S,S);
 /* head sock */
 g.fillStyle='#23272f';g.fillRect(0,300,S,212);line(g,[0,392,512,392],3,'rgba(10,12,16,0.7)');line(g,[0,395,512,395],1.5,'rgba(120,126,140,0.25)');
 for(var i=0;i<5;i++){line(g,[40+i*100,318+i%2*20,120+i*90,330+i%3*8],3,'rgba(12,14,18,0.35)');}
 /* skin */
 var sk=g.createLinearGradient(0,128,0,302);sk.addColorStop(0,'#a87a68');sk.addColorStop(0.25,'#cf9f8a');sk.addColorStop(0.8,'#cc9a85');sk.addColorStop(1,'#9c6f60');
 g.fillStyle='#2c1a15';g.fillRect(0,110,S,150);                                      /* brown hair at the temples */
 for(i=0;i<40;i++){line(g,[i<20?i*2.4:512-(i-20)*2.4,112,(i<20?i*2.4:512-(i-20)*2.4)+(i<20?6:-6),250],2,i%3?'rgba(70,40,30,0.7)':'rgba(24,12,10,0.8)');}
 g.fillStyle=sk;g.beginPath();g.moveTo(34,302);g.lineTo(34,250);g.quadraticCurveTo(40,180,66,120);g.lineTo(446,120);g.quadraticCurveTo(472,180,478,250);g.lineTo(478,302);g.closePath();g.fill();
 g.fillStyle='rgba(120,70,60,0.20)';g.beginPath();g.ellipse(256,262,26,46,0,0,6.3);g.fill();
 /* mask edge over the nose */
 g.fillStyle='#262a32';g.beginPath();g.moveTo(0,300);g.quadraticCurveTo(130,300,215,286);g.quadraticCurveTo(256,272,297,286);g.quadraticCurveTo(382,300,512,300);g.lineTo(512,345);g.lineTo(0,345);g.closePath();g.fill();line(g,[0,304,130,302,215,290,256,281,297,290,382,302,512,304],3,'rgba(8,9,12,0.6)');
 /* traced from the player's own picture: distances are in its pixels, measured from the middle of each eye */
 for(var s=-1;s<=1;s+=2){
  var ex=256+s*77,ey=224,KX=0.296*s,KY=0.285,pth=function(P){g.beginPath();g.moveTo(ex+P[0]*KX,ey+P[1]*KY);for(var n=2;n<P.length;n+=4)g.quadraticCurveTo(ex+P[n]*KX,ey+P[n+1]*KY,ex+P[n+2]*KX,ey+P[n+3]*KY);g.closePath();};
  /* skin seen through the lens is a little darker */
  g.fillStyle='rgba(150,88,74,0.20)';g.beginPath();LENS.forEach(function(q,n){var X=256+s*q[0]*0.296,Y=ey+q[1]*KY;if(n)g.lineTo(X,Y);else g.moveTo(X,Y);});g.closePath();g.fill();
  var EYE=[-163,-40, -90,-58,20,-57, 110,-54,162,-32, 168,-10,130,26, 90,58,40,60, -20,63,-78,60, -140,50,-163,-40];
  g.save();pth(EYE);g.fillStyle='#d5dde8';g.fill();g.clip();
  var ix=ex-s*4+look*15,iy=ey+lookY*6;g.fillStyle='#142f55';g.beginPath();g.ellipse(ix,iy,17,19,0,0,6.3);g.fill();g.fillStyle='#0b1b33';g.beginPath();g.ellipse(ix,iy,13.5,16,0,0,6.3);g.fill();g.fillStyle='#07080c';g.beginPath();g.ellipse(ix,iy,9.5,11,0,0,6.3);g.fill();
  g.fillStyle='rgba(30,34,52,0.35)';g.fillRect(ex-60,ey-18,120,6);
  if(lid>0.01){g.fillStyle='#c18f7b';g.fillRect(ex-60,ey-20,120,Math.min(1,lid)*39);g.fillStyle='#33242a';g.fillRect(ex-60,ey-21+Math.min(1,lid)*39,120,3);}g.restore();
  g.lineJoin='round';g.strokeStyle='rgba(58,40,46,0.85)';g.lineWidth=2.2;pth(EYE);g.stroke();line(g,[ex-163*KX,ey-41*KY,ex-60*KX,ey-55*KY,ex+20*KX,ey-57*KY,ex+110*KX,ey-50*KY,ex+163*KX,ey-32*KY],3.2,'#33242a');
  /* thick straight brow, square towards the nose */
  g.fillStyle='#0e0d13';pth([-181,-120, -90,-126,-10,-125, 110,-118,197,-84, 202,-70,190,-62, 100,-92,-10,-94, -90,-96,-181,-92, -184,-106,-181,-120]);g.fill();
 }
 g.lineCap='butt';
 g.fillStyle='rgba(20,18,22,0.35)';g.fillRect(0,118,S,16);                           /* shade under the helmet */
 return faceC;
}
function all(){
 layer('plain',0.12,function(){});
 layer('cloth',0.02,function(g){cloth(g);});
 layer('armO',0.02,function(g){           /* outside of the arm: slanted pocket with two black bars, elbow patch */
  g.fillStyle='rgb(122,123,126)';g.fillRect(0,0,S,S);
  g.save();g.translate(255,142);g.rotate(-0.42);
  g.fillStyle='rgb(112,113,117)';g.fillRect(-150,-100,300,200);seam(g,[-150,-100,150,-100,150,100,-150,100,-150,-100]);
  g.fillStyle='rgb(78,80,85)';g.fillRect(-92,-76,66,152);g.fillRect(14,-76,66,152);line(g,[-92,-76,-26,-76,-26,76,-92,76,-92,-76],2,'rgba(170,175,185,0.35)');line(g,[14,-76,80,-76,80,76,14,76,14,-76],2,'rgba(170,175,185,0.35)');
  seam(g,[-150,-62,-104,-100]);g.restore();
  g.strokeStyle='rgba(30,32,38,0.8)';g.lineWidth=5;g.beginPath();g.moveTo(40,215);g.quadraticCurveTo(70,352,255,360);g.quadraticCurveTo(440,352,470,215);g.stroke();g.strokeStyle='rgba(190,195,205,0.25)';g.lineWidth=2;g.beginPath();g.moveTo(44,218);g.quadraticCurveTo(74,356,255,364);g.quadraticCurveTo(444,356,474,218);g.stroke();
  folds(g,[[250,262,170,14,0.06],[200,300,130,10,-0.08],[320,330,120,9,0.1],[250,405,190,8,0.03]]);cloth(g,60);});
 layer('armI',0.02,function(g){g.fillStyle='rgb(120,121,125)';g.fillRect(0,0,S,S);seam(g,[256,0,250,250,258,512]);folds(g,[[250,240,220,18,0.05],[240,275,180,12,-0.06],[270,305,190,12,0.05],[250,350,150,8,-0.04],[250,110,200,12,0.08]]);cloth(g,64);});
 layer('legS',0.02,function(g){           /* outside of the leg: cargo pocket */
  g.fillStyle='rgb(122,123,126)';g.fillRect(0,0,S,S);seam(g,[262,0,256,512]);
  g.fillStyle='rgb(114,115,119)';g.fillRect(96,96,310,150);seam(g,[96,96,406,96,406,246,96,246,96,96]);seam(g,[96,142,406,142]);seam(g,[250,142,250,246]);
  folds(g,[[250,268,210,16,0.04],[230,300,170,12,-0.05],[270,335,190,10,0.06],[250,400,200,9,-0.03],[250,450,210,12,0.03]]);cloth(g,64);});
 layer('legF',0.02,function(g){g.fillStyle='rgb(121,122,126)';g.fillRect(0,0,S,S);folds(g,[[140,40,150,16,0.5],[360,40,150,16,-0.5]]);seam(g,[30,196,482,196]);seam(g,[30,318,482,318]);folds(g,[[250,225,200,12,0.05],[230,258,220,15,-0.04],[280,290,190,12,0.06],[250,380,210,10,0.03],[240,440,220,14,-0.05]]);cloth(g,66);});
 layer('molle',0.03,function(g){          /* rows of sewn webbing */
  g.fillStyle='rgb(104,105,109)';g.fillRect(0,0,S,S);
  for(var r=0;r<4;r++){var y=r*128+16;g.fillStyle='rgb(138,139,143)';g.fillRect(0,y,S,88);g.fillStyle='rgba(20,22,26,0.6)';g.fillRect(0,y+88,S,9);g.fillStyle='rgba(215,220,230,0.28)';g.fillRect(0,y,S,4);
   for(var x=0;x<8;x++){line(g,[x*64+4,y+4,x*64+4,y+84],5,'rgba(30,32,38,0.75)');line(g,[x*64+9,y+4,x*64+9,y+84],1.5,'rgba(200,205,215,0.25)');}
   for(var q=0;q<22;q++)line(g,[0,y+q*4+2,S,y+q*4+2],1,'rgba(40,42,48,0.18)');}
  cloth(g,30);});
 layer('camo',0.05,function(g){g.fillStyle='#74777c';g.fillRect(0,0,S,S);camoFill(g,['#5f6460','#8a8a7e','#6b7078','#9a998c','#53575e'],46,52);cloth(g,40);});
 faceC=document.createElement('canvas');faceC.width=faceC.height=S;faceG=faceC.getContext('2d');
 layer('face',0.10,function(g){g.drawImage(face(0,0,0),0,0);px(g,function(x,y,r,a,b){return [r,a,b];});});
 layer('rail',0.30,function(g){for(var i=0;i<16;i++){g.fillStyle='rgb(150,152,156)';g.fillRect(0,i*32,S,19);g.fillStyle='rgb(58,60,66)';g.fillRect(0,i*32+19,S,13);g.fillStyle='rgba(230,235,240,0.35)';g.fillRect(0,i*32,S,3);}for(i=0;i<4;i++){g.fillStyle='rgba(20,22,26,0.45)';g.fillRect(i*128+58,0,12,S);}});
 layer('gold',0.95,function(g){for(var i=0;i<16;i++){g.fillStyle=i%2?'rgb(150,150,150)':'rgb(134,134,134)';g.fillRect(i*32,0,32,S);g.fillStyle='rgba(30,20,0,0.55)';g.fillRect(i*32,0,4,S);}g.fillStyle='rgba(30,20,0,0.45)';g.fillRect(0,166,S,10);g.fillRect(0,336,S,10);g.fillStyle='rgba(255,250,220,0.4)';g.fillRect(0,90,S,18);});
 layer('dial',0.6,function(g){g.fillStyle='rgb(150,140,104)';g.fillRect(0,0,S,S);g.fillStyle='#16191f';g.beginPath();g.arc(256,256,222,0,6.3);g.fill();g.strokeStyle='#e9d58c';g.lineWidth=12;g.stroke();g.fillStyle='#0b0d11';g.beginPath();g.arc(256,256,160,0,6.3);g.fill();
  for(var i=0;i<12;i++){g.save();g.translate(256,256);g.rotate(i/12*6.283);g.fillStyle='#eef2e2';if(i%3)g.fillRect(-8,-148,16,24);else g.fillRect(-9,-150,18,44);g.restore();}
  for(i=0;i<60;i++){g.save();g.translate(256,256);g.rotate(i/60*6.283);g.fillStyle='#d9c987';g.fillRect(-2,-212,4,18);g.restore();}
  line(g,[256,256,196,206],16,'#f3f5ea');line(g,[256,256,330,160],11,'#f3f5ea');line(g,[256,256,250,380],4,'#e8b64c');g.fillStyle='#e8d48b';g.beginPath();g.arc(256,256,13,0,6.3);g.fill();});
 layer('pack',0.03,function(g){           /* back of the backpack */
  g.fillStyle='rgb(126,127,131)';g.fillRect(0,0,S,S);
  g.fillStyle='rgb(140,141,146)';g.fillRect(166,44,180,80);seam(g,[166,44,346,44,346,124,166,124,166,44]);g.fillStyle='rgba(20,22,26,0.18)';for(var i=0;i<18;i++)g.fillRect(170,50+i*4,172,1.5);
  seam(g,[20,14,60,2,452,2,492,14]);g.strokeStyle='rgba(30,32,38,0.85)';g.lineWidth=7;g.beginPath();g.moveTo(34,512);g.lineTo(34,90);g.quadraticCurveTo(38,22,110,18);g.lineTo(402,18);g.quadraticCurveTo(474,22,478,90);g.lineTo(478,512);g.stroke();g.strokeStyle='rgba(200,205,215,0.25)';g.lineWidth=2;g.beginPath();g.moveTo(40,512);g.lineTo(40,92);g.quadraticCurveTo(44,28,112,24);g.lineTo(400,24);g.quadraticCurveTo(468,28,472,92);g.lineTo(472,512);g.stroke();
  [[150,26],[196,14],[246,26]].forEach(function(b){g.fillStyle='rgb(108,109,113)';g.fillRect(44,b[0],424,b[1]);line(g,[44,b[0],468,b[0]],2,'rgba(205,210,220,0.35)');line(g,[44,b[0]+b[1],468,b[0]+b[1]],4,'rgba(18,20,24,0.7)');for(var x=0;x<7;x++)line(g,[44+x*70.6,b[0],44+x*70.6,b[0]+b[1]],3,'rgba(26,28,34,0.55)');});
  folds(g,[[250,320,190,22,0.03],[250,400,170,26,-0.04],[180,350,60,30,1.2],[340,360,60,30,-1.2]]);seam(g,[60,470,452,470]);cloth(g,56);});
 layer('packS',0.03,function(g){g.fillStyle='rgb(121,122,126)';g.fillRect(0,0,S,S);seam(g,[250,0,250,512]);seam(g,[0,330,512,330]);g.fillStyle='rgb(112,113,117)';g.fillRect(20,340,472,172);g.fillStyle='rgb(100,101,105)';g.fillRect(0,176,S,24);g.fillRect(0,258,S,24);line(g,[0,200,512,200],3,'rgba(18,20,24,0.7)');line(g,[0,282,512,282],3,'rgba(18,20,24,0.7)');folds(g,[[250,120,200,20,0.1],[250,420,180,20,-0.05]]);cloth(g,56);});
 layer('sole',0.10,function(g){for(var i=0;i<8;i++)for(var j=0;j<8;j++){g.fillStyle='rgb(70,72,76)';g.fillRect(i*64+(j%2?0:20),j*64,40,44);}});
 layer('label',0.15,function(g){          /* smoke grenade */
  g.fillStyle='rgb(128,128,128)';g.fillRect(0,0,S,S);g.fillStyle='rgb(60,62,66)';g.fillRect(0,150,S,50);g.fillRect(0,384,S,46);g.fillStyle='rgb(225,228,220)';g.textAlign='center';g.font='bold 92px Arial,sans-serif';for(var k=0;k<3;k++){g.fillText('M83',86+k*171,124);g.font='bold 34px Arial,sans-serif';g.fillText('SMOKE',86+k*171,250);g.font='bold 74px Arial,sans-serif';g.fillText('TA',86+k*171,334);g.font='bold 92px Arial,sans-serif';}cloth(g,24);});
 layer('shell',0.16,function(g){var n=noise(6,4),f=noise(128,1);px(g,function(x,y){return 122+(n[y*S+x]-0.5)*26+(f[y*S+x]-0.5)*22;});});
 /* ---------- the world ---------- */
 layer('conc',0.04,function(g){var n=noise(4,6),f=noise(96,2);px(g,function(x,y){return 126+(n[y*S+x]-0.5)*92+(f[y*S+x]-0.5)*34;});line(g,[0,2,512,2],4,'rgba(30,30,30,0.5)');line(g,[2,0,2,512],4,'rgba(30,30,30,0.5)');for(var i=0;i<7;i++){var x=rnd()*S;var gr=g.createLinearGradient(0,0,0,300);gr.addColorStop(0,'rgba(40,36,30,0.35)');gr.addColorStop(1,'rgba(40,36,30,0)');g.fillStyle=gr;g.fillRect(x,0,8+rnd()*22,300);}for(i=0;i<4;i++){g.fillStyle='rgba(30,30,30,0.6)';g.beginPath();g.arc(128+(i%2)*256,128+(i>>1)*256,7,0,6.3);g.fill();}});
 layer('gravel',0.06,function(g){var n=noise(4,3),a=noise(64,2),b=noise(128,1);px(g,function(x,y){var v=122+(n[y*S+x]-0.5)*50+(a[y*S+x]-0.5)*120+(b[y*S+x]-0.5)*70;return [v*1.02,v,v*0.96];});});
 layer('road',0.10,function(g){var n=noise(3,5),b=noise(128,1);px(g,function(x,y){return 118+(n[y*S+x]-0.5)*46+(b[y*S+x]-0.5)*46;});line(g,[90,0,120,140,80,260,130,420,90,512],2.5,'rgba(20,20,20,0.5)');line(g,[390,0,360,120,420,300,390,512],2,'rgba(20,20,20,0.4)');});
 layer('corr',0.20,function(g){var n=noise(4,4);px(g,function(x,y){var t=(x%64)/64,v=t<0.3?148:t<0.42?96:t<0.75?118:160;return v+(n[y*S+x]-0.5)*46;});for(var i=0;i<26;i++){var x=rnd()*S,y=rnd()*S;var h=30+rnd()*150,gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'rgba(120,58,22,0.55)');gr.addColorStop(1,'rgba(120,58,22,0)');g.fillStyle=gr;g.fillRect(x,y,3+rnd()*9,h);}});
 layer('paint',0.34,function(g){var n=noise(5,5),f=noise(96,2),st=noise(24,2);px(g,function(x,y){var d=Math.max(0,n[y*S+x]-0.55)*70;return [126+(n[y*S+x]-0.5)*20+(f[y*S+x]-0.5)*9+d*0.55,126+(n[y*S+x]-0.5)*20+(f[y*S+x]-0.5)*9+d*0.42,126+(n[y*S+x]-0.5)*18+(f[y*S+x]-0.5)*9+d*0.1];});for(var i=0;i<26;i++){var x=rnd()*S,y=rnd()*S,l=14+rnd()*50;line(g,[x,y,x+l,y+(rnd()-0.5)*7],0.8,rnd()<0.6?'rgba(205,208,190,0.20)':'rgba(30,34,26,0.35)');}for(i=0;i<40;i++){g.fillStyle='rgba(60,54,40,0.25)';g.beginPath();g.arc(rnd()*S,rnd()*S,1+rnd()*2.4,0,6.3);g.fill();}});
 layer('panel',0.28,function(g){var n=noise(4,5);px(g,function(x,y){return 128+(n[y*S+x]-0.5)*44;});for(var i=0;i<4;i++){line(g,[i*128+2,0,i*128+2,512],4,'rgba(25,25,28,0.55)');line(g,[i*128+6,0,i*128+6,512],1.5,'rgba(230,230,235,0.28)');}line(g,[0,170,512,170],4,'rgba(25,25,28,0.5)');line(g,[0,340,512,340],4,'rgba(25,25,28,0.5)');g.fillStyle='rgba(24,24,28,0.6)';for(i=0;i<16;i++)for(var j=0;j<3;j++){g.beginPath();g.arc(16+i*32,j*170+14,3.2,0,6.3);g.fill();}});
 layer('hazard',0.12,function(g){hazard(g,0,0,S,S,4,'rgb(190,142,20)','rgb(28,28,30)');cloth(g,34);});
 layer('redwhite',0.12,function(g){hazard(g,0,0,S,S,4,'rgb(196,196,190)','rgb(176,34,26)');cloth(g,34);});
 layer('wood',0.05,function(g){var n=noise(4,4),a=noise(8,3);px(g,function(x,y){var v=122+Math.sin((x*0.10+a[((y>>3)%S)*S+x]*9))*14+(n[y*S+x]-0.5)*50;return v;});for(var i=0;i<4;i++)line(g,[i*128,0,i*128,512],6,'rgba(15,10,6,0.7)');});
 layer('forest',0.02,function(g){var n=noise(5,5),b=noise(96,2);px(g,function(x,y){var k=n[y*S+x],v=(b[y*S+x]-0.5)*72;var m=Math.max(0,Math.min(1,(k-0.46)*7));return [118+v+m*-14,116+v+m*22,102+v*0.8-m*30];});for(var i=0;i<160;i++){g.save();g.translate(rnd()*S,rnd()*S);g.rotate(rnd()*6);g.fillStyle=rnd()<0.5?'rgba(150,112,62,0.75)':'rgba(92,84,48,0.75)';g.beginPath();g.ellipse(0,0,8+rnd()*6,3,0,0,6.3);g.fill();g.restore();}});
 layer('leaf',0.08,function(g){var n=noise(6,4);px(g,function(x,y){return 124+(n[y*S+x]-0.5)*70;});line(g,[256,0,256,512],7,'rgba(210,220,180,0.4)');for(var i=0;i<9;i++){line(g,[256,40+i*56,40,i*56],3,'rgba(205,215,175,0.28)');line(g,[256,40+i*56,472,i*56],3,'rgba(205,215,175,0.28)');}});
 layer('tent',0.03,function(g){g.fillStyle='rgb(126,126,126)';g.fillRect(0,0,S,S);seam(g,[256,0,256,512]);seam(g,[0,440,512,440]);folds(g,[[120,150,140,24,0.5],[400,170,140,24,-0.5],[130,320,150,20,0.25],[390,330,150,20,-0.25]]);cloth(g,60);});
 var signC=['HOLD THE LINE','ZONE 7','NO ENTRY','CHECKPOINT'];
 layer('signs',0.10,function(g){for(var i=0;i<4;i++){g.save();g.translate((i%2)*256,(i>>1)*256);g.fillStyle=['rgb(40,58,44)','rgb(150,30,24)','rgb(186,140,24)','rgb(34,46,70)'][i];g.fillRect(6,6,244,244);g.strokeStyle='rgba(235,235,225,0.9)';g.lineWidth=7;g.strokeRect(20,20,216,216);g.fillStyle='rgb(235,235,225)';g.textAlign='center';var w=signC[i].split(' ');g.font='bold '+(w[0].length>7?32:52)+'px Bahnschrift,Arial,sans-serif';for(var k=0;k<w.length;k++)g.fillText(w[k],128,(w.length===1?144:w.length===2?116+k*62:88+k*58));g.restore();}cloth(g,22);});
 layer('win',0.35,function(g){g.fillStyle='rgb(112,112,114)';g.fillRect(0,0,S,S);cloth(g,40);for(var y=0;y<4;y++)for(var x=0;x<4;x++){g.fillStyle='rgb(34,38,46)';g.fillRect(x*128+26,y*128+26,76,70);g.fillStyle='rgba(150,165,190,0.25)';g.fillRect(x*128+26,y*128+26,36,70);line(g,[x*128+64,y*128+26,x*128+64,y*128+96],4,'rgb(70,72,76)');line(g,[x*128+20,y*128+100,x*128+108,y*128+100],6,'rgba(210,210,210,0.4)');}});
 layer('shutter',0.22,function(g){for(var i=0;i<16;i++){g.fillStyle='rgb(140,140,142)';g.fillRect(0,i*32,S,20);g.fillStyle='rgb(82,82,86)';g.fillRect(0,i*32+20,S,12);}var n=noise(4,4);px(g,function(x,y,r){return r+(n[y*S+x]-0.5)*40;});g.fillStyle='rgba(180,40,28,0.95)';g.beginPath();g.arc(256,230,104,0,6.3);g.fill();g.fillStyle='rgb(230,230,222)';g.fillRect(180,206,152,48);});
 layer('nive',0.05,function(g){g.fillStyle='rgb(150,120,100)';g.fillRect(0,0,S,S);if(all.photo)g.drawImage(all.photo,0,0,S,S);});
 layer('coin',0.9,function(g){g.fillStyle='rgb(140,140,140)';g.fillRect(0,0,S,S);g.strokeStyle='rgb(92,92,92)';g.lineWidth=22;g.beginPath();g.arc(256,256,196,0,6.3);g.stroke();g.fillStyle='rgb(200,200,200)';g.beginPath();for(var i=0;i<10;i++){var a=-1.571+i*0.6283,r=i%2?62:150;g[i?'lineTo':'moveTo'](256+Math.cos(a)*r,256+Math.sin(a)*r);}g.closePath();g.fill();g.strokeStyle='rgb(80,80,80)';g.lineWidth=7;g.stroke();});
 layer('tyre',0.06,function(g){g.fillStyle='rgb(110,110,112)';g.fillRect(0,0,S,S);for(var i=0;i<16;i++){g.fillStyle='rgb(60,60,62)';g.save();g.translate(i*32,0);g.transform(1,0,0.18,1,0,0);g.fillRect(0,0,12,S*0.5);g.restore();g.save();g.translate(i*32+16,S*0.5);g.transform(1,0,-0.18,1,0,0);g.fillRect(0,0,12,S*0.5);g.restore();}cloth(g,24);});
 return cvs;
}
return {all:all,T:T,S:S,face:face,LENS:LENS,noise:noise,names:names};
})();
