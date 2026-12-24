/* The silly parts: Commander Nive smashing through things, falling over, turning up where he shouldn't,
   and anything that gets hit hard enough to leave the planet. Nothing in here can ever hurt or block the player. */
var fly=[],ev=null,evIn=20,evBag=[],tumble=null,stepT=0,sneak={t:-7,x:0,z:0,ph:'',run:0};
/* something heavy leaves for space: spins off up the track and ends as a twinkle */
function launch(it,x,z,sp){
 if(it.t==='coin'||it.t==='power'||it.t==='ramp')return;if(fly.length>11)fly.shift();
 var up=it.t==='train'||it.t==='nive';fly.push({it:it,x:x,y:up?2.2:1.2,z:z,vx:(Math.random()-0.5)*(up?30:44),vy:(up?37:30)+Math.random()*(up?7:12),vz:(up?120:46)*(sp||1)+Math.random()*20,rx:0,ry:Math.random()*6,rz:0,wx:5+Math.random()*7,wy:(Math.random()-0.5)*5,wz:(Math.random()-0.5)*9,t:0,end:up?1.75:1.35,space:up});
 if(up&&live()){blip(420,1.1,0.075,'sine',2600);}
}
function jokesReset(){fly=[];ev=null;evIn=16+Math.random()*12;tumble=null;sneak={t:-5-Math.random()*4,x:0,z:0,ph:'',run:0};update.pg=1;}
function niveAt(){var kk=ss(0,0.95,gap),sd=drawRun.side===undefined?-1:drawRun.side;return [wx(copX)+sd*(2.0+kk*1.5),-0.6-kk*5.6];}
function startTumble(){var n=niveAt(),sd=n[0]>0?1:-1;tumble={t:0,x:n[0],z:n[1],s:sd,z0:n[1],hit:false,off:0};if(live())blip(700,0.5,0.06,'sine',190);}
/* which way the background jokes come */
function startEv(k){ev={k:k,t:0,s:Math.random()<0.5?1:-1,said:false};if(k==='surf'){var b=null;items.forEach(function(q){if(q.t==='train'&&!q.block&&(q.len||0)>0.3&&q.z>1.3&&(!b||q.z<b.z))b=q;});if(!b){ev=null;evIn=1.5;return;}b.nv=1;ev.it=b;}}
function stepJokes(dt){
 var i,f;
 var go=mode==='play'&&!paused&&countdown<=0,mv=go?speed*ZU*dt:0;
 for(i=fly.length-1;i>=0;i--){f=fly[i];f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt-mv*0.4;f.vy-=(f.space?13:30)*dt;f.rx+=f.wx*dt;f.ry+=f.wy*dt;f.rz+=f.wz*dt;
  if(f.t>=f.end){fly.splice(i,1);if(f.space){parts.push({k:4,x:f.x,y:f.y,z:f.z,vx:0,vy:0,vz:0,s:7,life:0.5,t:0,c:[1,1,1],g:0});if(live()){blip(3100,0.45,0.05,'sine');blip(4650,0.35,0.03,'sine');}}}}
 if(mode==='title'){stepSneak(dt);return;}
 if(!go)return;
 /* he stamps along while he is close, and goes straight through whatever you dodged */
 var chase=gap<0.985;
 if(chase){tumble=null;
  stepT-=dt;if(stepT<=0){stepT=0.21;shake=Math.max(shake,0.05*(1-gap));hiss(0.09,0.16*(1.1-gap),130,50,'lowpass');}
  var n=niveAt();
  for(i=items.length-1;i>=0;i--){var it=items[i],z=it.z*ZU,big=it.t==='train';if((it.t!=='bar'&&it.t!=='over'&&it.t!=='duck'&&!big)||it.block||z>n[1]+1.5||z<n[1]-5||z>-2.6)continue;
   if(it.t!=='over'&&Math.abs(wx(it.lane)-n[0])>(big?2.6:3.1))continue;if(big&&(Math.abs(it.lane-laneX)<0.75||supH>0.1))continue;
   items.splice(i,1);launch(it,it.t==='over'?0:wx(it.lane),z+1,1);debris(it.t==='over'?1:it.lane,0,it.z,['#8a8b88','#b0341f','#8f949a']);thud(big?1:0.6);shake=Math.max(shake,big?0.22:0.12);
   
  }}
 if(gap>=0.985&&update.pg<0.985&&!tumble)startTumble();update.pg=gap;
 if(tumble){var q=tumble;q.t+=dt;q.off+=mv*ss(0.7,1.25,q.t);if(!q.hit&&q.t>1.15){q.hit=true;thud(0.9);shake=Math.max(shake,0.16);dust(q.s*7,0.4,16.5-q.off,9,6,null,1.2,0.8);}if(q.t>4||17-q.off<-24)tumble=null;}
 /* every now and then something happens in the distance */
 if(ev){ev.t+=dt;
  if(ev.k==='giant'){if(ev.t<1.4&&Math.floor(ev.t*3)!==Math.floor((ev.t-dt)*3)){shake=Math.max(shake,0.07);hiss(0.4,0.3,90,38,'lowpass');}if(ev.t>5.4)ev=null;}
  else if(ev.k==='rocket'){if(!ev.said&&ev.t>1.4){ev.said=true;hiss(3.2,0.13,900,300);}var rp=rocketAt(ev);if(Math.random()<dt*42)parts.push({k:1,x:rp[0]-ev.s*5,y:rp[1],z:rp[2],vx:0,vy:0.5,vz:mv/dt,s:1.7,grow:1.1,life:1.5,t:0,c:[0.6,0.56,0.52],a:0.5,g:-0.2,rot:Math.random()*6});if(ev.t>4.6){if(live()){hitSnd(boomB||BOOMB(),0.8,0.35,0.1,700);}ev=null;}}
  else if(ev.k==='surf'){var tr=ev.it;if(items.indexOf(tr)<0)ev=null;else{if(!ev.said&&tr.z<1.15){ev.said=true;if(live()){blip(311,0.7,0.06,'sawtooth',300);blip(415,0.7,0.05,'sawtooth',400);}}
    if(tr.z<0.16&&Math.abs(laneX-tr.lane)<0.75&&supH>0.5){tr.nv=0;launch({t:'nive'},wx(tr.lane),tr.z*ZU+6,1);thud(1);ev=null;}else if(tr.z+tr.len<0)ev=null;}}
  if(!ev)evIn=24+Math.random()*16;}
 else if(introT>INTRO+3||runT>6){evIn-=dt;if(evIn<=0&&tubeNow<0.05&&(tubeB<=tubeA||tubeA>1.6||tubeB<0)){if(!evBag.length)evBag=shuf(['giant','rocket','surf']);startEv(evBag.shift());}}
}
function BOOMB(){busOn();return boomB;}
function thud(p){if(busOn())hitSnd(boomB,1.5,0.32*p,0);}
function rocketAt(e){var u=e.t/4.6;return [e.s*mix(-62,62,u),19+Math.sin(e.t*5)*2.6+Math.sin(e.t*2.1)*2,70];}

/* ---------- main menu: he creeps up behind the guy, and freezes the moment the guy looks round ---------- */
function stepSneak(dt){
 var s=sneak,look=Math.abs(menu.pose().ny||0)>17;s.t+=dt;
 if(s.t<0){s.ph='';return;}
 if(!s.ph){s.ph='go';s.x=-7.4;s.z=31;s.run=0;s.fr=0;}
 if(s.ph==='go'){
  s.fr=look&&s.z<29?1:0;
  if(!s.fr){var v=2.5*dt;s.run+=dt*1.15;s.z-=v*(0.5+Math.abs(Math.sin(s.run*6.28)));s.x+=(-2.5-s.x)*Math.min(1,dt*0.35);if(Math.floor(s.run*2)!==Math.floor((s.run-dt*1.15)*2))blip(520+Math.random()*60,0.07,0.035,'sine',380);}
  if(s.z<6.2){s.ph='caught';s.t=0;if(live())blip(900,0.35,0.07,'square',240);}}
 else if(s.ph==='caught'){if(s.t>1.5){s.ph='flee';s.t=0;if(live())blip(320,0.9,0.06,'sine',1500);}}
 else if(s.ph==='flee'){s.run+=dt*3.4;s.z+=dt*(9+s.t*26);s.x-=dt*1.6;if(Math.random()<dt*30)dust(s.x,0.2,s.z-1,1,3,null,0.7,0.8);if(s.z>95){s.ph='';s.t=-11-Math.random()*9;}}
}
var POLE={ll:176,rl:176,ls:3,rs:3,le:2,re:2,lh:0,rh:0,nx:0},TIPTOE={as:0,tx:20,nx:-14};
function sneakPose(){
 var s=sneak,p,a=s.run*6.28;if(s.fr)return POLE;
 if(s.ph==='caught')return {ll:20,rl:20,ls:64,rs:64,le:74,re:74,nx:-6,nz:Math.sin(time*30)*3,lh:0,rh:0,tz:Math.sin(time*26)*2};
 if(s.ph==='flee'){p=SO.run(s.run*0.9,1.25);p.gm=0;p.ll=160+Math.sin(time*22)*14;p.rl=160-Math.sin(time*22)*14;p.nx=-10;return p;}
 return {tx:18,nx:-16,hy:-0.10,ll:62+Math.sin(a)*8,rl:62-Math.sin(a)*8,le:96,re:96,ls:10,rs:10,lh:Math.max(0,Math.sin(a))*72,lk:Math.max(0,Math.sin(a))*96+4,rh:Math.max(0,-Math.sin(a))*72,rk:Math.max(0,-Math.sin(a))*96+4,tz:Math.sin(a)*7,lf:20,rf:20};
}
/* you pressed start while he was behind you */
function sneakPanic(){if(sneak.ph&&sneak.z<60){launch({t:'nive'},sneak.x,sneak.z,0.8);thud(0.6);}sneak.ph='';}

/* ---------- drawing ---------- */
var evB=new Float32Array(256*1.5),flB=new Float32Array(256*1.5),snB=new Float32Array(256*1.5);
function drawNive(buf,p,root,k,sh){k=k||1;SO.pose(p,buf,M.mul(root,M.sc(1.26*K*k,1.04*K*k,1.22*K*k)));R.draw(nive,null,{bones:buf,shadow:sh!==false});}
var TUCK={lh:118,rh:118,lk:128,rk:128,ll:70,rl:70,le:80,re:80,tx:34,nx:40},FLAIL={lh:30,rh:-24,lk:50,rk:30,ll:150,rl:120,ls:50,rs:60,le:20,re:30},FACEDOWN={hy:-1.9,hrx:96,tx:-6,nx:14,ll:150,le:16,ls:40,rl:146,re:10,rs:46,lh:-8,rh:-14,lk:8,rk:62,lho:16,rho:20};
function drawJokes(pz){
 var i,f,m,q,o;
 for(i=0;i<fly.length;i++){f=fly[i];m=M.trs([f.x,f.y,f.z],[f.rx,f.ry,f.rz]);
  if(f.it.t==='nive')drawNive(flB,FLAIL,M.mul(m,M.tr(0,-2,0)),1);
  else if(f.it.t==='train'){var c=f.it.c===undefined?(f.it.red?1:0):f.it.c,ln=Math.max(5,(f.it.len||0.3)*ZU);m=M.mul(m,M.tr(0,-1.9,-ln/2));R.draw(G['eng'+c],m,null);if(ln>5)R.draw(G['bod'+c],M.mul(m,M.mul(M.tr(0,0,5),M.sc(1,1,ln-5))),null);if(Math.random()<0.8)R.part(f.x,f.y,f.z-3,2.2,1.5,0.6,0.15,0.6,0,0);}
  else R.draw(G[f.it.t],M.mul(m,M.tr(0,-1.2,0)),SHT);}
 if(tumble){q=tumble;var u=clamp(q.t/1.15,0,1),x=mix(q.x,q.s*7.0,ss(0.15,1,u)),z=mix(q.z0,17,u*(2-u))-q.off;
  if(u<1)drawNive(snB,TUCK,M.mul(M.trs([x,1.5+Math.abs(Math.sin(u*9.4))*1.7*(1-u*0.5),z],[u*15.7,0,0]),M.tr(0,-2.0,0)),1);
  else{var w=q.t-1.15;drawNive(snB,FACEDOWN,M.trs([x,Math.max(0,Math.sin(Math.min(1,w*4)*3.14)*0.7),z],[0,0.4,0]),1);for(i=0;i<4;i++){var a=time*4+i*1.57;R.part(x+Math.cos(a)*1.3,2.3,z+2+Math.sin(a)*1.3,0.34,2.2,1.7,0.3,0.9,0,0);}}
 }
 if(ev&&ev.k==='giant'){var up=ss(0,1.5,ev.t)*(1-ss(4.2,5.4,ev.t)),gx=ev.s*21,w2=Math.sin(ev.t*2.4)*8;drawNive(evB,{ll:86,le:6,ls:4,lt:0,rl:24,re:70,rs:26,nx:8,nz:w2*0.5,ny:-ev.s*6,tz:w2*0.25},M.trs([gx,mix(-46,-9,up)+(up<1&&up>0?Math.sin(time*30)*0.4:0),92],[0,Math.PI+ev.s*0.2,0]),8.6,false);}
 if(ev&&ev.k==='rocket'){var rp=rocketAt(ev),tilt=Math.sin(ev.t*5+1.4)*0.22;m=M.mul(M.trs(rp,[0,ev.s*Math.PI/2,0]),M.mul(M.rx(-tilt),M.rz(Math.sin(ev.t*3)*0.5)));R.draw(G.rocket,M.mul(m,M.sc(1.7,1.7,1.7)),null);drawNive(evB,{lh:78,rh:78,lho:26,rho:26,lk:86,rk:86,ll:150+Math.sin(time*19)*18,rl:150-Math.sin(time*19)*18,ls:26,rs:26,nx:-12},M.mul(m,M.tr(0,0.4,0)),1.7,false);var bk=M.pt(m,[0,0,-8]);R.part(bk[0],bk[1],bk[2],3.6+Math.random()*1.4,2.4,1.0,0.25,0.9,0,0);R.part(bk[0],bk[1],bk[2],8,0.6,0.22,0.05,0.5,0,0);}
 if(ev&&ev.k==='surf'&&ev.it){var tz=ev.it.z*ZU+Math.min(8,ev.it.len*ZU*0.45),b=time*7.5;drawNive(evB,{hy:-0.22-Math.abs(Math.sin(b))*0.16,lh:24,lk:44,rh:24,rk:44,lho:20,rho:20,ll:Math.sin(b)>0?168:40,rl:Math.sin(b)>0?40:168,le:Math.sin(b)>0?6:80,re:Math.sin(b)>0?80:6,ls:20,rs:20,hx:Math.sin(b)*0.34,tz:-Math.sin(b)*13,nz:Math.sin(b)*11},M.trs([wx(ev.it.lane),TH*L+0.02,tz],[0,Math.PI,0]),1.15);}
 if(mode==='title'&&sneak.ph){drawNive(snB,sneakPose(),M.trs([sneak.x,sneak.fr?0.02:0.02,sneak.z],[0,sneak.ph==='flee'?0:Math.PI-0.1,0]),1);}
}
