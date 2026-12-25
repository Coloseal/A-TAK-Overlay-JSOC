/* Run Away From Nive: rules, main menu in the station, high score film, on-screen writing. */
(function(){
'use strict';
var cv3=document.getElementById('v'),cv=document.getElementById('c'),g=cv.getContext('2d'),M=R.M,V=R.V,L=WO.L,ZU=WO.Z,G=WO.G;
var W=300,H=400,dpr=1,dirty=true,time=0,ready=false,noGl='';
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function ss(a,b,x){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}
function mix(a,b,t){return a+(b-a)*t;}
function post(m){try{window.chrome.webview.postMessage(m);}catch(e){}}
function fit(){dpr=Math.min(2,window.devicePixelRatio||1);W=Math.max(120,innerWidth);H=Math.max(160,innerHeight);cv.width=cv3.width=Math.round(W*dpr);cv.height=cv3.height=Math.round(H*dpr);if(R.ok)R.size(cv3.width,cv3.height);dirty=true;}
addEventListener('resize',fit);

/* ---------- state ---------- */
var best=0,mode='title',paused=false,countdown=0,score=0,coins=0,speed=0.55,speedMul=1,dist=0,overAt=0,shake=0,nextZ=1,safe=1,frozen=false;
var lane=1,prevLane=1,laneX=1,pos=0,vel=0,slide=0,supH=0,stumble=0,invuln=0,gap=1,copX=1,copT=0,tun=0,newBest=false,prevBest=0,lastPower=0,groundP=0;
var items=[],scn=[],msgs=[],parts=[],sfxChase=false,combo=0,comboT=0,comboMax=1,smoke=1,smokeT=0,tubeA=0,tubeB=0,nextTube=16,tubeNow=0,nvA=0,runPh=0,camY=0,camB=0,jeepSpin=0,jeepOut=0,jeepHad=false,runT=0,hard=0,tempo=1,tier=0,introT=99,lean=0,landT=9,sceneT=0,cineT=0,fadeIn=1,hitStop=0;
var stat={},goals=[],goalN=0;
var SPEED0=0.60,SPEEDMAX=1.35,GR=14,V0=5.4,TH=1.5,ZMIN=-0.35,Z0=4.4;
var PW={magnet:{dur:8,c:'#ff5a4a',n:'COIN MAGNET'},sneakers:{dur:8,c:'#46d070',n:'JUMP BOOTS'},shield:{dur:12,c:'#5aa8ff',n:'PLATE UP'},x2:{dur:10,c:'#ffc23a',n:'DOUBLE SCORE'},jeep:{dur:7,c:'#d6f08f',n:'GET IN THE JEEP'}};
var pw={magnet:0,sneakers:0,shield:0,x2:0,jeep:0};
/* the size of the people against the yard: a man is a bit over half as tall as a train */
var K=0.62,INTRO=2.0,YAW0=2.88;
function wx(l){return -(l-1)*L;}
function msg(t,c,big){msgs.push({t:t,c:c,life:1.3,big:big});if(msgs.length>4)msgs.shift();}
function shuf(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function mult(){return Math.min(5,1+Math.floor(combo/4));}
function style(n){var a=mult();combo+=n||1;comboT=4.5;var b=mult();if(b>comboMax)comboMax=b;if(b>a){msg('COMBO x'+b,'#ffc23a');blip(620+b*90,0.10,0.12,'triangle');}}

/* ---------- sound: everything plays inside this sandboxed page; the app hands the mp3 files over, the small effects are made here ---------- */
var AC=window.AudioContext||window.webkitAudioContext,ac=null,master=null,raw={},buf={},snd={},sndLog=[],vol=60,muted=false,nb=null,eng=null;
function actx(){if(!ac&&AC){try{ac=new AC();master=ac.createGain();master.connect(ac.destination);applyVol();}catch(e){ac=null;}}return ac;}
function applyVol(){if(master)master.gain.value=muted?0:Math.pow(vol/100,1.6);}
function decode(name){var a=actx();if(!a||!raw[name])return;var s=atob(raw[name]),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);delete raw[name];a.decodeAudioData(u.buffer,function(b){buf[name]=b;sndLog.push('loaded '+name);},function(){sndLog.push('unreadable '+name);if(name==='music'){songBad++;songUsed=true;}});}
/* songs: one is ready to play, the next one waits as a file. A new one comes up when a song ends and with every new run */
var songNext=null,songMore=false,songUsed=false,songN=0,songBad=0;
function nextSong(){if(!songNext||songBad>5)return;raw.music=songNext;songNext=null;songUsed=false;songN++;delete buf.music;decode('music');post('song:1');}
function unlock(){var a=actx();if(a&&a.state==='suspended'&&!paused)a.resume();}
function sndStart(name,loop,gain,file){file=buf[file||name];sndStop(name);if(!ac||!file)return;var s=ac.createBufferSource(),gn=ac.createGain();s.buffer=file;s.loop=loop;gn.gain.value=gain;s.connect(gn);gn.connect(master);var rec={s:s,g:gn,want:gain};s.onended=function(){if(snd[name]!==rec)return;delete snd[name];if(name==='music'&&!s.loop)nextSong();};snd[name]=rec;s.start();sndLog.push('play '+name);}
function sndStop(name){var r=snd[name];if(!r)return;delete snd[name];try{r.s.stop();}catch(e){}sndLog.push('stop '+name);}
function sndGain(name,v){var r=snd[name];if(r&&r.want!==v){r.want=v;r.g.gain.setTargetAtTime(v,ac.currentTime,0.18);}}
/* Nive's own voice as a run starts: one of his lines, shuffled, and every line once before any comes again. The music makes room for it */
var VOICES=6,voiceBag=[],voiceN=0,voiceT=0;
function voiceCue(){voiceStop();if(!voiceBag.length){for(var i=1;i<=VOICES;i++)voiceBag.push(i);shuf(voiceBag);if(voiceBag[0]===voiceN)voiceBag.push(voiceBag.shift());}voiceN=voiceBag.shift();voiceT=time+2;}
function voiceStop(){voiceT=0;sndStop('voice');}
/* what should be playing right now: music while you run (quieter while he chases) and in the film, his theme for as long as he is on screen */
function syncAudio(){
 if(!ac)return;
 var run=mode==='play',chase=run&&gap<0.9;
 if(voiceT){if(time>voiceT||!run)voiceT=0;else if(!paused&&buf['voice'+voiceN]){voiceT=0;sndStart('voice',false,1,'voice'+voiceN);}}
 var talk=voiceT||snd.voice;
 if(run||mode==='cine'){var mg=chase||talk?0.3:0.75;if(!snd.music&&buf.music){sndStart('music',!songMore,mg);songUsed=true;}else if(!buf.music&&songUsed)nextSong();sndGain('music',mg);sndStop('slowed');}else{sndStop('music');if(songUsed)nextSong();}
 if(chase){if(!snd.ambience)sndStart('ambience',true,0.9);}else sndStop('ambience');
 if(mode==='title'){sndStop('enrique');sndStop('slowed');}
 if(run&&sfxChase&&gap>=0.9){sfxChase=false;sndStop('enrique');}
 if(rum)rum.g.gain.setTargetAtTime(mode==='over'&&live()?(S.n<9?0.34:S.n<18?0.16:0)+quake*0.5:0,ac.currentTime,0.1);
 var want=(run&&!paused&&pw.jeep>0)?0.16:(mode==='cine'?0.20*ss(0,1.5,cineT)*(1-ss(7.2,8.2,cineT)):0);
 if(want>0&&!eng&&ac.state==='running'){eng={a:ac.createOscillator(),b:ac.createOscillator(),f:ac.createBiquadFilter(),g:ac.createGain()};eng.a.type='sawtooth';eng.b.type='square';eng.f.type='lowpass';eng.f.frequency.value=260;eng.g.gain.value=0;eng.a.connect(eng.f);eng.b.connect(eng.f);eng.f.connect(eng.g);eng.g.connect(master);eng.a.start();eng.b.start();}
 if(eng){eng.g.gain.setTargetAtTime(want,ac.currentTime,0.12);var rv=mode==='cine'?46+18*Math.sin(cineT*1.3)+20*ss(5.2,6.2,cineT):58+speed*22;eng.a.frequency.setTargetAtTime(rv,ac.currentTime,0.1);eng.b.frequency.setTargetAtTime(rv*0.502,ac.currentTime,0.1);if(want<=0&&mode==='title'){try{eng.a.stop();eng.b.stop();}catch(e){}eng=null;}}
}
function live(){return ac&&ac.state==='running'&&!muted&&!frozen;}
function blip(f,d,v,ty,f2){if(!live())return;var o=ac.createOscillator(),q=ac.createGain(),t=ac.currentTime;o.type=ty||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(v,t);q.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(q);q.connect(master);o.start(t);o.stop(t+d+0.02);}
function hiss(d,v,f,f2,ty){if(!live())return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);var a=nb.getChannelData(0);for(var i=0;i<a.length;i++)a[i]=Math.random()*2-1;}var s=ac.createBufferSource(),q=ac.createGain(),b=ac.createBiquadFilter(),t=ac.currentTime;s.buffer=nb;s.loop=true;b.type=ty||'bandpass';b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(v,t);q.gain.exponentialRampToValueAtTime(0.0008,t+d);s.connect(b);b.connect(q);q.connect(master);s.start(t);s.stop(t+d+0.02);}
/* ---------- sound of destruction, worked out once while the game loads: a deep hit, breaking ground, falling pieces ---------- */
var BOOM=null,RUB=null,boomB=null,rubB=null,bus=null,rum=null;
function mkBoom(){
 var sr=32000,n=Math.floor(sr*2.7),b=new Float32Array(n),r=new Float32Array(n),i,g,ph=0,a=0,c=0,d=0,t,w;
 for(i=0;i<n;i++){t=i/sr;ph+=6.28318*(32+105*Math.exp(-t*13))/sr;w=Math.random()*2-1;a+=(w-a)*0.42;c+=(w-c)*0.055;d+=(c-d)*0.055;
  b[i]=Math.sin(ph)*1.25*Math.exp(-t*2.3)+a*1.5*Math.exp(-t*20)+c*3.6*Math.exp(-t*4.2)+d*7*Math.exp(-t*1.5)*(0.7+0.3*Math.sin(t*41));r[i]=d*5*Math.exp(-t*1.1)*Math.min(1,t*6);}
 for(g=0;g<95;g++){var at=0.03+Math.pow(Math.random(),1.7)*2.0,s0=Math.floor(at*sr),L=Math.floor(sr*(0.03+Math.random()*0.09)),fr=6.28318*(160+Math.random()*Math.random()*2200)/sr,am=(0.18+Math.random()*0.5)*(1-at/2.6),dk=5/L,lp=0;
  for(i=0;i<L&&s0+i<n;i++){lp+=((Math.random()*2-1)-lp)*0.5;w=(Math.sin(i*fr)*0.5+lp)*am*Math.exp(-i*dk);b[s0+i]+=w*0.8;r[s0+i]+=w*1.2;}}
 for(i=0;i<n;i++){t=Math.min(1,(n-i)/3000);b[i]=Math.tanh(b[i]*1.7)*0.9*t;r[i]=Math.tanh(r[i]*1.3)*0.8*t;}
 BOOM=b;RUB=r;
}
function busOn(){if(!live()||!BOOM)return false;if(!bus){bus=ac.createDynamicsCompressor();bus.threshold.value=-9;bus.ratio.value=14;bus.attack.value=0.002;bus.release.value=0.16;bus.connect(master);boomB=ac.createBuffer(1,BOOM.length,32000);boomB.getChannelData(0).set(BOOM);rubB=ac.createBuffer(1,RUB.length,32000);rubB.getChannelData(0).set(RUB);}return true;}
function hitSnd(b,rate,vol,wait,cut){var s=ac.createBufferSource(),q=ac.createGain(),o=q;s.buffer=b;s.playbackRate.value=rate;q.gain.value=vol;s.connect(q);if(cut){o=ac.createBiquadFilter();o.type='lowpass';o.frequency.value=cut;q.connect(o);}o.connect(bus);s.start(ac.currentTime+(wait||0));}
function boom(p,n){
 if(!busOn())return;var v=n<5?1:n<9?0.6:0.35;hitSnd(boomB,1.22-0.30*Math.min(p,1.8)/1.2,(0.6+0.5*Math.min(p,1.6))*v,0);hitSnd(rubB,0.9+Math.random()*0.2,(0.35+0.4*Math.min(p,1.6))*v,0.07);
 if(p>1.5)hitSnd(boomB,0.52,1.1,0.10);
 if(p>0.7&&n<5)[417,633,1187].forEach(function(f){blip(f*(0.94+Math.random()*0.12),0.7,0.035*p,'triangle',f*0.93);});       /* rails ringing */
 if(!rum){rum={s:ac.createBufferSource(),g:ac.createGain()};rum.s.buffer=rubB;rum.s.loop=true;rum.s.playbackRate.value=0.5;rum.g.gain.value=0;var lf=ac.createBiquadFilter();lf.type='lowpass';lf.frequency.value=240;rum.s.connect(rum.g);rum.g.connect(lf);lf.connect(bus);rum.s.start();}
}
function crash(b){if(!busOn())return;var far=clamp(1.15+b.z/170,0.35,1);hitSnd(rubB,0.62+Math.random()*0.2,0.75*far,0.05,2600*far);hitSnd(boomB,0.8+Math.random()*0.25,0.42*far,0.02,900);}
function setVol(v,save){vol=clamp(Math.round(v),0,100);if(muted&&vol>0){muted=false;post('mute:0');}applyVol();dirty=true;if(save)post('vol:'+vol);}
function toggleMute(){muted=!muted;applyVol();dirty=true;post('mute:'+(muted?1:0));}

/* ---------- goals: three small jobs per run, a new one as soon as one is done ---------- */
var GOALS=[['coins','Grab @ coins',[25,50,90]],['slides','Slide under @ bars',[3,6,10]],['jumps','Clear @ barriers',[3,6,10]],['roofs','Land on @ trains',[1,3,5]],['near','Get @ close calls',[2,5,8]],['dist','Run @ metres',[300,800,1500]],['smokes','Lose Nive with @ smoke',[1,2,3]]];
function newGoal(slot){var used=goals.map(function(q){return q&&q.k;}),c=GOALS.filter(function(q){return used.indexOf(q[0])<0;}),q=c[Math.floor(Math.random()*c.length)],lv=Math.min(2,Math.floor(goalN/3));goals[slot]={k:q[0],n:q[2][lv],from:stat[q[0]]||0,t:q[1].replace('@',q[2][lv]),flash:0};if(q[2][lv]===1)goals[slot].t=goals[slot].t.replace('trains','train');}
function count(k,n){stat[k]=(stat[k]||0)+(n||1);}
function checkGoals(){for(var i=0;i<goals.length;i++){var q=goals[i];if(!q||q.flash)continue;if((stat[q.k]||0)-q.from>=q.n){goalN++;q.flash=1;var bonus=150+goalN*50;score+=bonus;msg('GOAL DONE  +'+bonus,'#9be564');blip(660,0.12,0.12,'triangle');setTimeout(function(){blip(990,0.2,0.12,'triangle');},110);}}}
function rank(s){var r=[[0,'RECRUIT'],[300,'PRIVATE'],[800,'CORPORAL'],[1600,'SERGEANT'],[3000,'LIEUTENANT'],[5000,'CAPTAIN'],[8000,'MAJOR'],[12000,'COLONEL'],[18000,'GENERAL']],o=r[0];for(var i=0;i<r.length;i++)if(s>=r[i][0])o=r[i];return o[1];}

/* ---------- scenery beside the tracks ---------- */
var poleN=0,bridgeDue=false,bridgeIn=17;
function inTube(z){return tubeB>tubeA&&z>tubeA-0.25&&z<tubeB+0.15;}
/* is something of this kind standing between z0 and z1 on that side? */
function taken(s,z0,z1,kinds){for(var i=0;i<scn.length;i++){var e=scn[i];if((e.side===s||!e.side)&&kinds.indexOf(e.t)>=0&&e.z<z1&&e.z+(e.len||e.depth||0.05)>z0)return true;}return false;}
var SIDE=[['cont1',0.30],['cont2',0.26],['cont3',0.18],['ware',0.68],['tower',0.16],['pine',0.14],['pine',0.14],['bags',0.2],['tentm',0.24],['mast',0.1],['cont1',0.3],['plat',0.98]];
function spawnScn(z){
 var s;
 if(--bridgeIn<=0)bridgeDue=true;
 if(bridgeDue){if(z>=spawnScn[-1]&&z>=spawnScn[1]&&!inTube(z)){scn.push({t:'bridge',z:z+0.05,side:0,x:0,len:0.05,r:0});spawnScn[-1]=spawnScn[1]=z+0.16;bridgeDue=false;bridgeIn=26+Math.floor(Math.random()*8);}}
 else for(s=-1;s<=1;s+=2){if(z<spawnScn[s]||inTube(z))continue;
  /* a sign only ever goes on free ground, with room around it */
  if(Math.random()<0.10&&!taken(s,z-0.9,z,['sign','sign2'])){scn.push({t:Math.random()<0.5?'sign':'sign2',z:z+0.03,side:s,x:9.9,len:0.03,r:0});spawnScn[s]=z+0.12;continue;}
  var c=SIDE[Math.floor(Math.random()*SIDE.length)];if(c[0]==='plat'&&Math.random()<0.5)c=SIDE[0];
  /* towers, trees and masts stand around their middle, the rest starts at its front edge */
  var mid=c[0]==='pine'||c[0]==='tower'||c[0]==='mast'?0.06:0.01,x=c[0]==='plat'?9.4:c[0]==='pine'?12.2+Math.random()*2.4:c[0]==='mast'?16:c[0]==='tower'?12.8:11.5+Math.random()*1.3;
  scn.push({t:c[0],z:z+mid,side:s,x:x,len:c[1]-mid,r:Math.random()});if(c[0]==='pine')scn.push({t:'pine',z:z+0.07,side:s,x:x+5.6+Math.random()*3,len:0.06,r:Math.random()});spawnScn[s]=z+c[1]+0.05+Math.random()*0.14;}
 if(inTube(z))return;
 poleN++;if(poleN%3===0){s=poleN%2?1:-1;if(!taken(s,z-0.05,z+0.06,['plat','sign','sign2','bridge','gate']))scn.push({t:'pole',z:z,side:s,x:8.8,len:0.02,r:0});}
 if(poleN%5===1){s=poleN%10===1?1:-1;scn.push({t:'wall',z:z,side:s,x:33,len:0.5,r:0});}
}

/* ---------- rules ---------- */
/* menu = the main menu: the very same yard, standing still in the station, with him facing you. Starting only sets it in motion */
function reset(menuUp){
 introT=menuUp?0:99;runT=0;hard=0;tempo=1;tier=0;jeepHad=false;
 mode=menuUp?'title':'play';paused=false;countdown=0;score=0;coins=0;speed=menuUp?0:SPEED0;speedMul=1;dist=0;lane=1;prevLane=1;laneX=1;pos=0;vel=0;slide=0;supH=0;items=[];scn=[];msgs=[];parts=[];
 nextZ=menuUp?1.95:1.15;safe=1;bridgeIn=17;bridgeDue=false;shake=0;stumble=0;invuln=0;gap=1;copX=1;copT=0;tun=0;sfxChase=false;lastPower=0;newBest=false;combo=0;comboT=0;comboMax=1;smoke=1;smokeT=0;tubeA=tubeB=0;nextTube=16;tubeNow=0;nvA=0;runPh=0;camY=0;camB=0;jeepOut=0;lean=0;landT=9;sceneT=0;stompReset();jokesReset();hitStop=0;fadeIn=1;drawRun.side=undefined;
 stat={};goals=[];goalN=0;newGoal(0);newGoal(1);newGoal(2);for(var k in pw)pw[k]=0;
 sndStop('slowed');sndStop('enrique');voiceStop();
 if(menuUp){for(var q=-1;q<=1;q+=2){scn.push({t:'cont1',z:-0.30,side:q,x:12,len:0.3,r:0});scn.push({t:'plat',z:0.10,side:q,x:9.4,len:0.98,r:0});spawnScn[q]=1.14;}scn.push({t:'bridge',z:1.20,side:0,x:0,len:0.05,r:0});spawnScn[-1]=spawnScn[1]=1.30;items.push({t:'train',lane:2,z:0.72,len:0.8,c:0});}
 else{if(ac)ac.resume();spawnScn[-1]=spawnScn[1]=-9;}
 poleN=0;for(var z=menuUp?1.0:0;z<Z0+0.4;z+=0.12)spawnScn(z);nextScn=0.12;
 while(nextZ<Z0)spawnRow();
 dirty=true;
}
var nextScn=0;
function toTitle(){reset(true);menu.reset();}
function begin(){sneakPanic();mode='play';voiceCue();last=menu.pose();introT=0;msgs=[];if(ac)ac.resume();hiss(0.25,0.16,420,1500);dirty=true;}
var koHit=false,KD=0.62;   /* KD: how long he stays stuck to the train */
/* ---------- the commander's stomping: bigger with every jump, and the whole place comes down with it ---------- */
/* wind up, rise, hang, drop, stand in the hole; how high */
var JUMP=[[0.34,0.24,0.02,0.15,0.15,3.0],[0.15,0.32,0.06,0.15,0.18,5.5],[0.18,0.40,0.12,0.15,0.24,9],[0.20,0.48,0.24,0.14,0.32,13],[0.32,0.62,0.42,0.13,1.1,20]],JUMP2=[0.25,0.40,0.10,0.15,0.85,6.5];
var PIT=[[2.1,0.40,0.05],[2.6,0.85,0.14],[3.0,1.35,0.24],[3.4,1.90,0.32],[4.1,2.60,0.40]];
var S={n:0,ph:0,t:0,h:0,u:0,since:9,r:0,d:0,e:0,ap:0,jolt:0,skip:false},quake=0,quakeT=0,HOP=0,nPose=null;
/* the town behind: x, z (from where he lies), storeys, look, which stomp brings it down, after how long */
var TOWN=[[13,-30,3,0,0,0.10],[-24,-52,4,1,0,0.35],[-13,-34,3,2,1,0.05],[25,-60,4,0,1,0.30],[3,-108,5,1,2,0.40],[14,-52,4,2,2,0.05],[-36,-78,5,0,2,0.25],[-14,-60,4,1,3,0.05],[37,-84,5,2,3,0.25],[-12,-98,6,2,3,0.45],[20,-96,6,0,4,0.0],[-26,-108,6,1,4,0.15],[-1,-134,7,0,4,0.3],[34,-122,7,1,4,0.45]];
var town=[];
function stompReset(){S.n=S.ph=S.t=S.h=S.u=S.r=S.d=S.e=S.ap=S.jolt=0;S.since=9;S.skip=false;quake=0;HOP=0;nPose=null;town=TOWN.map(function(b){return {x:b[0],z:b[1],m:b[2],k:b[3],at:b[4],wait:b[5],t:-1,dir:b[0]>0?1:-1};});if(rum){try{rum.s.stop();}catch(e){}rum=null;}}
function fireball(x,y,z,p){var i,a,q;for(i=0;i<13;i++){a=Math.random()*6.28;q=Math.random()*5*p;parts.push({k:3,rot:Math.random()*6,a:0.95,x:x+Math.cos(a)*q,y:y+Math.random()*4*p,z:z+Math.sin(a)*q,vx:Math.cos(a)*6,vy:6+Math.random()*9,vz:Math.sin(a)*4,s:(1.7+Math.random()*2.3)*p,grow:1.3,life:0.5+Math.random()*0.7,t:0,c:i%3?[1.15,0.52,0.13]:[1.3,0.9,0.4],g:-4});}
 for(i=0;i<7;i++){a=Math.random()*6.28;parts.push({k:0,x:x,y:y,z:z,vx:Math.cos(a)*16,vy:14+Math.random()*16,vz:Math.sin(a)*10,s:0.35,life:1.2,t:0,c:[1.6,0.9,0.3],g:22});}}
function puff(x,y,z,sp,sz,life,c,a){parts.push({k:1,x:x,y:y,z:z,vx:(Math.random()-0.5)*sp,vy:1+Math.random()*sp*0.45,vz:(Math.random()-0.5)*sp,s:sz,grow:1.3,life:life,t:0,c:c||[0.36,0.31,0.26],a:a||0.5,g:-0.4,rot:Math.random()*6});}
/* the moment he lands */
function slam(){
 var n=S.n,i=Math.min(n,4),p=n<5?[0.55,0.75,1.0,1.25,1.8][n]:0.7,x=wx(laneX),z=koZ1(),a,v,k;
 quake=Math.max(quake,p);S.since=0;S.jolt=1;S.pr=PIT[i][0]+Math.min(0.5,Math.max(0,n-4)*0.05);S.pd=PIT[i][1]+Math.min(0.5,Math.max(0,n-4)*0.06);S.pe=PIT[i][2];
 if(n===0&&tubeB>tubeA){tubeA=tubeB=0;}
 for(k=0;k<10+8*Math.min(n,4);k++){a=Math.random()*6.28;v=5+Math.random()*13*p;parts.push({k:2,x:x+Math.cos(a)*S.pr*0.7,y:0.4,z:z+Math.sin(a)*S.pr*0.7,vx:Math.cos(a)*v,vy:9+Math.random()*17*p,vz:Math.sin(a)*v,s:0.14+Math.random()*Math.random()*0.62*p,life:1.5+Math.random()*0.5,t:0,c:R.hex(['#4b463e','#3c2f25','#3d3933','#57503f'][k%4]),g:30,rot:Math.random()*6,rv:(Math.random()-0.5)*16});}
 for(k=0;k<20;k++){a=k/20*6.28;v=(14+Math.random()*7)*(0.7+p*0.5);parts.push({k:1,x:x+Math.cos(a)*S.pr,y:0.5,z:z+Math.sin(a)*S.pr,vx:Math.cos(a)*v,vy:0.8+Math.random()*2,vz:Math.sin(a)*v,s:1.0+0.6*p,grow:1.5,life:0.9+Math.random()*0.5,t:0,c:[0.42,0.36,0.30],a:0.42,g:-0.3,rot:Math.random()*6});}
 for(k=0;k<6;k++)puff(x+(Math.random()-0.5)*S.pr*2,0.6,z-1.5+(Math.random()-0.5)*2,7*p,1.0+0.5*p,0.9);
 if(n>=5){var b=town[Math.floor(Math.random()*town.length)];fireball(b.x+x,4,b.z+z,1.2);}
 
 boom(p,n);S.n++;
}
function koZ1(){return koHit?-17*(1-Math.pow(1-clamp((time-overAt-KD)/0.5,0,1),3)):0;}
function stompStep(dt){
 var J=S.n<5?JUMP[S.n]:JUMP2,k=Math.min(1,dt*20),i,b,x=wx(laneX),z=koZ1();
 if(S.ph===4)J=S.n<=5?JUMP[S.n-1]:JUMP2;
 S.t+=dt;S.since+=dt;S.jolt*=Math.exp(-dt*6);S.ap+=(Math.min(1,S.n/5)-S.ap)*Math.min(1,dt*2.2);tubeNow*=Math.exp(-dt*4);
 if(S.n>0){S.r+=(S.pr-S.r)*k;S.d+=(S.pd-S.d)*k;S.e+=(S.pe-S.e)*k;}
 if(S.t>=J[S.ph]){
  if(S.ph===4&&S.n>=18)S.t=0;
  else{S.t-=J[S.ph];S.ph=(S.ph+1)%5;
   if(S.ph===1){for(i=0;i<5;i++)puff(x,0.6-S.d,z,5,0.7,0.6);hiss(0.22,0.16,300,900);}
   if(S.ph===3)hiss(0.2,0.10+0.05*Math.min(S.n,4),500,3200);
   if(S.ph===4)slam();}
  J=S.ph===4?(S.n<=5?JUMP[S.n-1]:JUMP2):S.n<5?JUMP[S.n]:JUMP2;}
 var u=clamp(S.t/J[S.ph],0,1);S.u=u;S.h=S.ph===1?J[5]*(1-Math.pow(1-u,2.3)):S.ph===2?J[5]:S.ph===3?J[5]*(1-u*u):0;
 for(i=0;i<town.length;i++){b=town[i];if(b.t<0){if(S.n>b.at&&(b.wait-=dt)<=0){b.t=0;fireball(x+b.x,3,z+b.z+5,1.1);fireball(x+b.x+b.dir*2,b.m*4.5,z+b.z+5,0.9);crash(b);}}
  else{var was=b.t;b.t+=dt;if(b.t<1.7&&Math.floor(was*9)!==Math.floor(b.t*9)){puff(x+b.x+(Math.random()-0.5)*13,1+Math.random()*3,z+b.z+6,9,4.2,1.9,[0.30,0.25,0.21],0.55);puff(x+b.x+(Math.random()-0.5)*13,Math.random()*b.m*6*Math.max(0,1-b.t),z+b.z+5,6,3.4,1.4,[0.34,0.28,0.23],0.45);}}}
}
/* wrecked: thrown back off whatever you ran into. Otherwise he simply catches you */
function ended(hit){
 koHit=!!hit;if(!hit)items=items.filter(function(q){return q.z+(q.len||0)<-0.02||q.z>0.45;});
 mode='over';overAt=time;shake=0.6;stompReset();tumble=null;ev=null;
 /* clear the spot: no train to lie on, nothing half way through the hole, and room for the town behind */
 var kz=hit?-17/ZU:0;items=items.filter(function(q){return !((q.t==='train'||q.t==='ramp')&&!q.block&&Math.abs(q.lane-laneX)<0.9&&q.z<kz+0.12&&q.z+(q.len||0)>kz-0.7)&&!(q.z+(q.len||0)<kz-0.3);});scn=scn.filter(function(q){return q.z+(q.len||0)>kz-0.32;});supH=0;copT=0;sfxChase=false;for(var k in pw)pw[k]=0;hitStop=0;
 sndStop('enrique');voiceStop();sndStart('slowed',false,0.95);hiss(0.35,0.5,300,60,'lowpass');
 prevBest=best;if(Math.floor(score)>best){best=Math.floor(score);newBest=true;post('best:'+best);}
}
function trip(){stumble=0.9;invuln=0.9;gap-=0.55;shake=0.35;combo=0;msg('TRIPPED','#ff8a5a');hiss(0.25,0.45,500,90,'lowpass');sfxChase=true;if(!snd.enrique)sndStart('enrique',false,0.95);if(gap<=0.12){gap=0;ended();}}
function closeCall(){score+=25*mult();count('near');style(2);gap=Math.max(0,gap-0.08);msg('CLOSE CALL','#ffe08a');hiss(0.22,0.18,900,2600);if(gap<=0.12){gap=0;ended();}}
function burst(l,h,z,c,n,sp){for(var i=0;i<n;i++){var a=Math.random()*6.28,s=(sp||9)*(0.4+Math.random());parts.push({k:0,x:wx(l),y:h*L+0.6,z:z*ZU,vx:Math.cos(a)*s,vy:3+Math.random()*s,vz:Math.sin(a)*s,s:0.14+Math.random()*0.16,life:0.5+Math.random()*0.4,t:0.9,c:R.hex(c),g:16});}}
function dust(x,y,z,n,sp,col,sz,life){for(var i=0;i<n;i++)parts.push({k:1,x:x+(Math.random()-0.5)*0.8,y:y+0.2+Math.random()*0.3,z:z+(Math.random()-0.5)*0.8,vx:(Math.random()-0.5)*sp,vy:0.5+Math.random()*sp*0.4,vz:-1-Math.random()*sp,s:(sz||0.5)*(0.7+Math.random()*0.6),grow:1.6,life:(life||0.6)*(0.7+Math.random()*0.6),t:0,c:col||[0.34,0.31,0.27],a:0.32,g:-0.4,rot:Math.random()*6});}
function debris(l,h,z,cols){for(var i=0;i<16;i++){var a=Math.random()*6.28,s=6+Math.random()*15;parts.push({k:2,x:wx(l)+(Math.random()-0.5)*3,y:h*L+1+Math.random()*4,z:z*ZU+Math.random()*4,vx:Math.cos(a)*s,vy:6+Math.random()*12,vz:10+Math.random()*22,s:0.35+Math.random()*0.9,life:1.3,t:0,c:R.hex(cols[i%cols.length]),g:30,rot:Math.random()*6,rv:(Math.random()-0.5)*14});}dust(wx(l),1,z*ZU,8,7,[0.4,0.36,0.3],1.3,0.9);for(i=0;i<14;i++){a=Math.random()*6.28;parts.push({k:0,x:wx(l),y:2,z:z*ZU,vx:Math.cos(a)*14,vy:Math.random()*14,vz:8+Math.random()*14,s:0.12,life:0.5,t:0,c:[2.2,1.2,0.4],g:20});}}
function takePower(k){
 if(k==='smoke'){smoke=Math.min(3,smoke+1);msg('SMOKE GRENADE','#a9c48c');blip(520,0.12,0.12,'triangle',700);return;}
 pw[k]=PW[k].dur;msg(PW[k].n,PW[k].c);burst(laneX,pos+0.4,0,PW[k].c,18);blip(440,0.25,0.13,'triangle',880);
 if(k==='jeep'){slide=0;pos=0;vel=0;gap=Math.max(gap,0.9);shake=0.25;dust(wx(laneX),0.3,0,14,8,null,1.4,0.9);}
}
/* pull the pin: he loses you in the smoke */
function popSmoke(){
 if(mode!=='play'||paused||countdown>0||smoke<=0||smokeT>1.6)return;smoke--;smokeT=2.4;var was=gap;gap=1;invuln=Math.max(invuln,1.2);score+=50*mult();style(1);if(was<0.9)count('smokes');
 msg(was<0.9?'LOST HIM':'SMOKE OUT','#cfd8c8');hiss(1.6,0.4,2600,500);shake=Math.max(shake,0.12);
 for(var i=0;i<46;i++)parts.push({k:1,x:wx(laneX)+(Math.random()-0.5)*7,y:0.5+Math.random()*3.4,z:-2.5-Math.random()*5,vx:(Math.random()-0.5)*5,vy:0.4+Math.random()*1.6,vz:-2-Math.random()*4,s:1.6+Math.random()*1.4,grow:1.5,life:1.5+Math.random()*1.0,t:0,c:[0.62,0.66,0.62],a:0.42,g:-0.2,rot:Math.random()*6});
}
/* you hit something that would trip you: the shield takes it instead, if you have one */
function hurt(){
 if(pw.shield>0){pw.shield=0;invuln=1.0;msg('PLATE TOOK IT','#8ac4ff');burst(laneX,pos+0.4,0,'#8ac4ff',18);hiss(0.2,0.4,1800,500);return;}
 trip();
}
/* you hit something head-on: with a shield you smash through it, otherwise you are caught */
function wreck(i){
 var it=items[i];
 if(pw.shield>0){
  pw.shield=0;invuln=1.0;shake=0.4;msg('BROKE THROUGH','#8ac4ff');burst(laneX,pos+0.5,0,'#8ac4ff',22);debris(it.lane,0,0.03,['#4d5b4a','#363f36','#22282a']);if(!it.block)launch(it,wx(it.lane),2,1);thud(1.1);smash(i);return false;
 }
 burst(laneX,pos+0.6,0,'#ffb060',20,14);dust(wx(laneX),1,-1,6,7,null,1.0,0.7);it.z=Math.max(it.z,0.075);ended(true);thud(1.8);return true;
}
function smash(i){var it=items[i];items.splice(i,1);hiss(0.5,0.6,700,70,'lowpass');if(it.block)for(var k=0;k<scn.length;k++)if(scn[k].t==='gate'&&Math.abs(scn[k].z-it.z)<0.02)scn[k].st[it.lane]='open';}
function support(){
 var h=0;
 for(var i=0;i<items.length;i++){var it=items[i];if(it.t!=='train'&&it.t!=='ramp')continue;if(it.block)continue;if(Math.abs(laneX-it.lane)>=0.52)continue;
  if(it.z<=0.005&&it.z+it.len>=-0.005){
   var th=it.th||TH,gh=it.t==='train'?th:TH*Math.min(1,(0-it.z)/it.len);
   if(it.t==='train'&&pos<gh-0.3)continue;
   if(gh>h)h=gh;}}
 return h;
}
function rampH(it){return TH*Math.min(1,Math.max(0,(0-it.z)/it.len));}
function addGate(z,st){
 var depth=0.30,l;scn=scn.filter(function(e){return e.t==='gate'||e.t==='wall'||!(e.z+(e.len||0.05)>z-0.07&&e.z<z+depth+0.06);});scn.push({t:'gate',z:z,depth:depth,st:st});
 for(l=0;l<3;l++){
  if(st[l]==='closed')items.push({t:'train',lane:l,z:z,len:depth,th:3.4,block:1});
  else if(st[l]==='train')items.push({t:'train',lane:l,z:z+0.06,len:0.62,c:Math.floor(Math.random()*3)});
 }
}
function spawnGate(z){
 var st=[],i,r;
 for(i=0;i<3;i++){r=Math.random();st.push(r<0.34?'open':(r<0.67?'train':'closed'));}
 var cand=[];for(i=0;i<3;i++)if(Math.abs(i-safe)<=1)cand.push(i);
 var ok=false;for(i=0;i<cand.length;i++)if(st[cand[i]]==='open')ok=true;
 if(!ok)st[cand[Math.floor(Math.random()*cand.length)]]='open';
 var op=[];for(i=0;i<3;i++)if(st[i]==='open')op.push(i);
 safe=op[Math.floor(Math.random()*op.length)];
 addGate(z,st);
 return 0.3+0.7+0.5;
}
/* puts the next row of things on the track at nextZ, then moves nextZ on */
function spawnRow(){var a=nextZ;row();nextZ+=0.22*hard;if(nextZ<a+0.3)nextZ=a+0.3;}
function row(){
 var z=nextZ,far=dist+z,step=0.62+Math.random()*0.38,r=Math.random(),i,l,ls;if(r>=0.80&&Math.random()<hard*0.8)r=Math.random()*0.80;
 /* every so often: a long dark tunnel over all three lanes */
 if(far>nextTube&&tubeB<z-1){tubeA=z+0.35;tubeB=tubeA+4.5+Math.random()*2;nextTube=far+22+Math.random()*10;scn=scn.filter(function(e){return e.t==='gate'||!(e.z+(e.len||0)>tubeA-0.2&&e.z<tubeB+0.15);});nextZ=z+0.9;return;}
 var dark=z>tubeA-0.4&&z<tubeB+0.3;
 if(far>2&&far-lastPower>8&&Math.random()<0.30){var kinds=['magnet','sneakers','shield','x2','smoke','smoke'],kd=kinds[Math.floor(Math.random()*kinds.length)];
  /* the jeep is a rare treat: at most once a run, and most runs never see it */
  if(far>40&&!dark&&!jeepHad&&Math.random()<0.012){kd='jeep';jeepHad=true;}items.push({t:'power',kind:kd,lane:safe,z:z,h:0});lastPower=far;nextZ=z+0.55;return;}
 if(r<0.17){ls=shuf([0,1,2]).slice(0,Math.random()<0.6?2:1);for(i=0;i<ls.length;i++)items.push({t:'bar',lane:ls[i],z:z});if(Math.random()<0.5)arc(ls[0],z);}
 else if(r<0.32){
  var c=[];for(i=0;i<3;i++)if(Math.abs(i-safe)<=1)c.push(i);
  var f=c[Math.floor(Math.random()*c.length)],others=[],any=false;for(i=0;i<3;i++)if(i!==f)others.push(i);
  for(i=0;i<others.length;i++){if(Math.random()<0.8){items.push({t:'train',lane:others[i],z:z,len:0.34+Math.random()*0.25,c:Math.floor(Math.random()*3)});any=true;}}
  if(!any)items.push({t:'train',lane:others[0],z:z,len:0.4,c:0});
  if(hard>0.4&&Math.random()<hard*0.6){items.push({t:Math.random()<0.65?'bar':'duck',lane:f,z:z+0.2});step+=0.12;}else for(i=0;i<4;i++)items.push({t:'coin',lane:f,z:z+i*0.09,h:0});
  safe=f;step+=0.2;}
 else if(r<0.41){items.push({t:'over',lane:1,z:z});for(i=0;i<3;i++)items.push({t:'coin',lane:safe,z:z-0.08+i*0.08,h:-0.18});}
 else if(r<0.51){ls=shuf([0,1,2]).slice(0,Math.random()<0.4?2:1);for(i=0;i<ls.length;i++)items.push({t:'duck',lane:ls[i],z:z});}
 else if(r<0.66&&!dark){
  var Q=Math.floor(Math.random()*3),rl=0.28,tl=0.8+Math.random()*0.5;
  items.push({t:'ramp',lane:Q,z:z,len:rl});items.push({t:'train',lane:Q,z:z+rl,len:tl,c:0});
  for(i=0;i<5;i++)items.push({t:'coin',lane:Q,z:z+rl+0.12+i*0.11,h:TH});
  var N=Q===1?(Math.random()<0.5?0:2):1,nz=z+rl+tl*0.45+0.12+Math.random()*0.1,nl=0.7+Math.random()*0.4;
  items.push({t:'train',lane:N,z:nz,len:nl,c:1});
  for(i=0;i<4;i++)items.push({t:'coin',lane:N,z:nz+0.12+i*0.12,h:TH});
  safe=[0,1,2].filter(function(x){return x!==Q&&x!==N;})[0];
  nextZ=z+Math.max(tl+rl,nz-z+nl)+0.6;return;}
 else if(r<0.80&&!dark){nextZ=z+spawnGate(z);return;}
 else{l=Math.floor(Math.random()*3);for(i=0;i<6;i++)items.push({t:'coin',lane:l,z:z+i*0.09,h:0});}
 nextZ=z+step;
}
/* coins in a jump-shaped curve over a barrier */
function arc(l,z){for(var i=0;i<5;i++)items.push({t:'coin',lane:l,z:z-0.14+i*0.07,h:0.55+0.55*Math.sin((i+0.5)/5*Math.PI)});}
function stepFx(dt){
 for(var m=msgs.length-1;m>=0;m--){msgs[m].life-=dt;if(msgs[m].life<=0)msgs.splice(m,1);}
 var mv=(mode==='play'&&!paused&&countdown<=0)?speed*ZU*dt:0;
 for(var q=parts.length-1;q>=0;q--){var p=parts[q];p.life-=dt;p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt-mv;p.vy-=(p.g||0)*dt;if(p.k===2&&p.y<0.2&&(mode!=='over'||S.n<1||Math.abs(p.x-wx(laneX))+Math.abs(p.z-koZ1())>S.r*1.2||p.y<-S.d)){p.y=Math.max(p.y,-S.d);if(p.y>-0.5)p.y=0.2;p.vy*=-0.35;p.vx*=0.6;p.vz*=0.6;}if(p.k===1){p.vx*=1-dt*1.5;p.vz*=1-dt*1.5;}if(p.life<=0)parts.splice(q,1);}
 var cap=mode==='over'?560:420;if(parts.length>cap)parts.splice(0,parts.length-cap);
}
function update(dt){
 time+=dt;sceneT+=dt;fadeIn=Math.max(0,fadeIn-dt*2.4);
 if(shake>0)shake=Math.max(0,shake-dt);
 if(quake>0){quake*=Math.exp(-dt*(quake>0.5?2.6:1.5));if(quake<0.01)quake=0;}
 if(!(paused&&mode==='play'))stepJokes(dt);
 if(mode==='title'){menu.update(dt);stepFx(dt);return;}
 if(mode==='cine'){cineT+=dt;if(cineT>CINE_LEN)toTitle();return;}
 if(!(paused&&countdown<=0))stepFx(dt);
 if(countdown>0){countdown-=dt;if(countdown<=0){countdown=0;paused=false;if(ac)ac.resume();}return;}
 if(mode==='over'){
  var stuck=koHit&&time-overAt<KD;if(!stuck)gap=Math.max(0,gap-dt*2.2);if(gap<=0.02){copT+=dt;stompStep(dt);}
  copX+=(laneX-copX)*Math.min(1,dt*8);
  if(stuck){vel=0;pos=Math.max(0,pos-dt*0.12);}
  else if(pos>supH||vel>0){vel-=GR*tempo*tempo*dt;pos+=vel*dt;if(pos<=supH){pos=supH;vel=0;}}
  if(newBest&&(S.skip||(S.n>=5&&S.since>1.1)||time-overAt>10)){if(cine.ready()){mode='cine';cineT=0;msgs=[];sceneT=0;}else toTitle();}
  return;}
 if(mode!=='play'||paused)return;
 var i,it,k,jeep=pw.jeep>0;
 for(k in pw)if(pw[k]>0){pw[k]=Math.max(0,pw[k]-dt);if(k==='jeep'&&pw[k]===0){jeep=false;jeepOut=1;vel=V0*0.9;pos=0.35;invuln=1.4;msg('BAIL OUT','#b7d07a');dust(wx(laneX),0.4,2,14,8,null,1.3,0.9);}}
 var ml=(pw.x2>0?2:1)*mult();
 comboT=Math.max(0,comboT-dt);if(comboT<=0&&combo>0)combo=0;
 smokeT=Math.max(0,smokeT-dt);landT+=dt;if(jeepOut>0)jeepOut=Math.max(0,jeepOut-dt*0.8);
 stumble=Math.max(0,stumble-dt);invuln=Math.max(0,invuln-dt);
 speedMul=(stumble>0?0.55+0.45*(1-stumble/0.9):1)*(jeep?1.18:1);
 if(introT<INTRO+3)introT+=dt;else runT+=dt;
 /* quicker and quicker, levelling off: about half way after 40 s, close to the limit after 3 minutes. Jumps, slides and lane changes quicken with it */
 hard=1-Math.exp(-runT/58);tempo=1+0.42*hard;speed=(SPEED0+(SPEEDMAX-SPEED0)*hard)*speedMul;var ramp=introT<INTRO?ss(0.30,1.10,introT):1;speed*=ramp;
 if(tier<4&&hard>[0.30,0.55,0.78,0.94][tier]){tier++;msg(tier===4?'TOP SPEED':'FASTER','#ffc27a');blip(300+tier*70,0.22,0.09,'triangle',600+tier*120);}
 dist+=speed*dt;stat.dist=dist*8;score+=speed*dt*10*ml;gap=Math.min(1,gap+dt*0.07);if(jeep)gap=Math.min(1,gap+dt*0.4);
 var ox=laneX;laneX+=(lane-laneX)*Math.min(1,dt*14*tempo);copX+=(laneX-copX)*Math.min(1,dt*3);lean+=(((laneX-ox)/Math.max(dt,0.001))*0.11-lean)*Math.min(1,dt*16);
 var ph0=runPh;runPh+=dt*(1.28+speed*0.72)*ramp;if(!jeep&&slide<=0&&pos<=supH+0.02&&Math.floor(ph0*2)!==Math.floor(runPh*2)){hiss(0.06,0.07,pos>0.5?900:320,120,'lowpass');if(pos<0.3)dust(wx(laneX)+(Math.floor(runPh*2)%2?0.4:-0.4),0.1,-0.5,1,1.6,null,0.34,0.42);}
 if(jeep){jeepSpin+=dt*speed*34;if(Math.random()<dt*26)dust(wx(laneX)+(Math.random()<0.5?1.7:-1.7),0.2,-4.4,1,3,null,0.9,0.7);}
 if(slide>0){slide-=dt;if(Math.random()<dt*30)dust(wx(laneX),0.1,0.8,1,2.4,null,0.5,0.45);}
 for(i=0;i<items.length;i++)items[i].z-=speed*dt;
 for(i=0;i<scn.length;i++)scn[i].z-=speed*dt;
 tubeA-=speed*dt;tubeB-=speed*dt;spawnScn[-1]-=speed*dt;spawnScn[1]-=speed*dt;
 for(i=scn.length-1;i>=0;i--){var e=scn[i];if(e.z+(e.len||e.depth||0.1)<ZMIN)scn.splice(i,1);}
 nextZ-=speed*dt;var guard=0;while(nextZ<Z0&&guard++<6)spawnRow();
 nextScn-=speed*dt;if(nextScn<=0){spawnScn(Z0+0.4);nextScn+=0.12;}
 var dk=tubeB>tubeA&&tubeA<0.05&&tubeB>0;tubeNow+=((dk?1:0)-tubeNow)*Math.min(1,dt*5);nvA+=((dk&&tubeB>0.25?1:0)-nvA)*Math.min(1,dt*(dk?7:9));if(dk&&!update.dk){msg('NIGHT VISION','#d2ffdc');blip(2400,0.35,0.05,'sine',5200);}if(!dk&&update.dk)blip(3600,0.2,0.04,'sine',1200);update.dk=dk;
 /* collisions (using where the player was this frame) */
 for(i=items.length-1;i>=0;i--){
  it=items[i];
  if(it.t==='coin'&&(pw.magnet>0||jeep)&&it.z<(jeep?0.22:0.6)&&it.z>-0.1){var mm=Math.min(1,dt*10);it.lane+=(laneX-it.lane)*mm;it.h=(it.h||0)+(pos-(it.h||0))*mm;}
  var d=Math.abs(laneX-it.lane),near=d<0.6,len=it.len||0,inW=it.z<0.04&&it.z>-0.04,th=it.th||TH;
  if(it.t==='coin'){if(it.z<0.05&&it.z>-0.07&&near&&Math.abs(pos-(it.h||0))<0.7){coins++;count('coins');if(coins%8===0)style(1);score+=10*ml;gap=Math.min(1,gap+0.012);burst(it.lane,(it.h||0)+0.35,it.z,'#ffd060',4,6);blip(1150+(coins%5)*110,0.09,0.07,'triangle');items.splice(i,1);continue;}}
  else if(it.t==='power'){if(it.z<0.06&&it.z>-0.08&&near&&pos<1.1){items.splice(i,1);takePower(it.kind);jeep=pw.jeep>0;continue;}}
  else if(jeep){                                                       /* the jeep goes through everything */
   var hitJ=it.t==='over'?it.z<0.10:(d<0.72&&it.z<0.10);
   if(hitJ&&it.t==='ramp'&&it.z<0.10&&it.z+len>-0.05){items.splice(i,1);continue;}
   if(hitJ&&it.z+len>-0.05){debris(it.t==='over'?laneX:it.lane,0,0.10,it.t==='train'?['#4d5b4a','#6e362c','#22282a']:['#8a8b88','#b0341f','#8f949a']);if(!it.block){launch(it,it.t==='over'?0:wx(it.lane),5,1.1);}thud(0.7);smash(i);score+=30*ml;count('wrecks');style(1);shake=Math.max(shake,0.28);continue;}
  }
  else if(it.t==='bar'){
   if(inW&&near){it.minPos=Math.min(it.minPos===undefined?9:it.minPos,pos);if(pos<0.45&&invuln<=0&&!it.hit){it.hit=1;hurt();if(mode==='over')return;}}
   if(it.z<=-0.04&&!it.hit&&!it.cc&&it.minPos!==undefined&&it.minPos>=0.45){it.cc=1;count('jumps');style(1);if(it.minPos<0.62){closeCall();if(mode==='over')return;}}
  }
  else if(it.t==='over'||it.t==='duck'){
   var okS=slide>0&&pos<0.3;
   if(inW&&(it.t==='over'||near)){
    if(!okS&&invuln<=0&&!it.hit){it.hit=1;hurt();if(mode==='over')return;}
    else if(okS){if(!it.sl){it.sl=1;count('slides');style(1);}if(slide<0.14&&!it.cc&&!it.hit){it.cc=1;closeCall();if(mode==='over')return;}}
   }
  }
  else if(it.t==='train'){
   if(it.z<=0.005&&it.z>-0.04&&near&&pos<th-0.12&&!it.hit&&jeepOut<=0){if(wreck(i))return;continue;}
   if(inW&&d>=0.6&&d<0.85&&!it.cc&&pos<th-0.12){it.cc=1;closeCall();if(mode==='over')return;}
   if(it.z<=-0.04&&it.z+len>=0&&near&&pos<th-0.25&&jeepOut<=0){lane=prevLane;if(invuln<=0&&!it.hit){it.hit=1;hurt();if(mode==='over')return;}}
  }
  else if(it.t==='ramp'){
   if(it.z<=0&&it.z+len>=0&&near&&pos<rampH(it)-0.25){lane=prevLane;if(invuln<=0&&!it.hit){it.hit=1;hurt();if(mode==='over')return;}}
  }
  if(it.z+len<ZMIN-0.02)items.splice(i,1);
 }
 var osh=supH;supH=jeep?0:support();
 if(pos>supH+0.0005||vel>0){vel-=GR*tempo*tempo*dt;pos+=vel*dt;if(pos<=supH&&vel<=0){if(vel<-2.5){landT=0;hiss(0.12,0.22,260,70,'lowpass');dust(wx(laneX),supH*L,0,5,3.5,null,0.6,0.5);if(supH>1.3&&osh<=supH)count('roofs');}pos=supH;vel=0;}}
 else{pos=supH;vel=0;}
 var inT=false;for(i=0;i<scn.length;i++){if(scn[i].t==='gate'&&scn[i].z<=0&&scn[i].z+scn[i].depth>=0){inT=true;break;}}
 tun+=((inT?1:0)-tun)*Math.min(1,dt*8);
 for(i=0;i<goals.length;i++)if(goals[i]&&goals[i].flash>0){goals[i].flash-=dt*0.6;if(goals[i].flash<=0)newGoal(i);}
 checkGoals();
}

/* ---------- light and colour through the day ---------- */
var DAY=[   /* late evening, night, first light, day */
 {sun:[0.55,0.34,0.75],sunC:[2.3,1.25,0.62],sky:[0.42,0.40,0.55],gnd:[0.22,0.17,0.14],top:[0.045,0.075,0.16],hor:[0.72,0.33,0.16],fog:[0.40,0.22,0.15],fogS:[0.9,0.42,0.14],rim:[0.30,0.20,0.16],star:0.1,cloud:0.55,disc:[2.6,1.3,0.5],dk:[0.9985,1.0]},
 {sun:[-0.45,0.62,0.55],sunC:[0.62,0.78,1.15],sky:[0.20,0.26,0.42],gnd:[0.08,0.09,0.12],top:[0.008,0.014,0.036],hor:[0.045,0.075,0.14],fog:[0.035,0.055,0.10],fogS:[0.06,0.09,0.16],rim:[0.14,0.20,0.32],star:1,cloud:0.35,disc:[0.9,0.98,1.1],dk:[0.9990,1.4]},
 {sun:[0.62,0.30,0.70],sunC:[2.1,1.35,1.05],sky:[0.48,0.46,0.62],gnd:[0.22,0.19,0.20],top:[0.10,0.16,0.34],hor:[0.86,0.52,0.42],fog:[0.50,0.36,0.36],fogS:[0.75,0.40,0.24],rim:[0.26,0.22,0.24],star:0.12,cloud:0.6,disc:[2.6,1.7,1.1],dk:[0.9985,1.0]},
 {sun:[0.45,0.72,-0.42],sunC:[2.5,2.3,2.0],sky:[0.72,0.80,0.98],gnd:[0.32,0.30,0.26],top:[0.13,0.32,0.66],hor:[0.56,0.70,0.82],fog:[0.52,0.62,0.70],fogS:[0.12,0.11,0.08],rim:[0.12,0.13,0.15],star:0,cloud:0.7,disc:[2.6,2.4,2.0],dk:[0.9993,1.2]}];
function m3(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
function dayEnv(d){
 var p=((d+8.4)/14)%4,i=Math.floor(p),f=clamp((p-i-0.62)/0.38,0,1),A=DAY[i],B=DAY[(i+1)%4],e=R.env,k=tubeNow;f=f*f*(3-2*f);
 e.sun=V.nrm(m3(A.sun,B.sun,f));e.sunC=m3(A.sunC,B.sunC,f);e.sky=m3(A.sky,B.sky,f);e.gnd=m3(A.gnd,B.gnd,f);e.top=m3(A.top,B.top,f);e.hor=m3(A.hor,B.hor,f);e.fog=m3(A.fog,B.fog,f);e.fogS=m3(A.fogS,B.fogS,f);e.rim=m3(A.rim,B.rim,f);e.disc=e.sun;e.discC=m3(A.disc,B.disc,f);e.cloud=mix(A.cloud,B.cloud,f);
 e.skyK=[mix(A.star,B.star,f),mix(A.dk[0],B.dk[0],f),mix(A.dk[1],B.dk[1],f),e.skyK&&A===DAY[1]?1:0];e.exp=1.12;
 if(k>0.01){e.sunC=V.mul(e.sunC,1-k*0.97);e.sky=m3(e.sky,[0.10,0.12,0.13],k);e.gnd=m3(e.gnd,[0.07,0.08,0.08],k);e.fog=m3(e.fog,[0.012,0.016,0.018],k);e.fogS=V.mul(e.fogS,1-k);e.rim=m3(e.rim,[0.10,0.12,0.12],k);}
 e.fogP=[0.0062+k*0.004,26,0.35,0.0];
}

/* ---------- the run, drawn ---------- */
var sol,nive,solB=new Float32Array(256*1.5),nivB=new Float32Array(256*1.5),blink=3,lid=0,lookX=0,lookY=0,faceKey='';
function setFace(lx,ly,l){var k=Math.round(lx*8)+','+Math.round(ly*8)+','+Math.round(l*6);if(k===faceKey)return;faceKey=k;R.texLayer(TX.T.face,TX.face(lx,ly,l));}
var AIR={gm:1,hrx:4,tx:10,nx:-10,ll:62,le:70,ls:34,rl:-20,re:80,rs:34,lh:66,lk:86,lf:10,rh:-12,rk:62,rf:20};
var FALL={gm:1,hrx:-2,tx:6,nx:4,ll:34,le:52,ls:58,rl:34,re:52,rs:58,lh:34,lk:44,rh:8,rk:30,lf:-6,rf:10};
var SLIDE={gm:1,hy:-1.62,hz:-0.3,hrx:-44,tx:18,nx:30,ll:-46,le:22,ls:24,rl:40,re:70,rs:18,lh:46,lk:8,lf:-20,rh:62,rk:104,rf:0,hry:-14,nz:4};
var DRIVE={gm:1,hy:0,tx:-4,nx:2,ll:58,le:34,rl:58,re:34,ls:-8,rs:-8,lh:80,lk:58,rh:80,rk:58};
var DOWN={gm:1,hy:-1.92,hrx:84,tx:4,nx:-26,ny:28,ll:150,le:40,ls:16,rl:128,re:62,rs:24,lh:-2,lk:14,rh:4,rk:32,lho:6,rho:10};
var DOWNR={gm:1,hy:-1.92,hrx:76,tx:-10,nx:-46,ny:8,ll:222,le:6,ls:10,rl:150,re:30,rs:26,lh:4,lk:22,rh:10,rk:44,lho:6,rho:10};
var SPLAT={gm:1,ll:100,rl:100,ls:74,rs:74,le:58,re:58,lho:38,rho:38,lh:20,rh:20,lk:30,rk:30,nx:0,ny:78};
var last={},ALERT=null;
/* the commander: crouched to jump, tucked up in the air, legs rammed down, standing in the hole */
var NJ=[{hy:-0.86,lh:62,lk:98,rh:62,rk:98,lho:12,rho:12,tx:20,ll:-38,le:18,rl:-38,re:18,ls:20,rs:20,nx:-12},{lh:64,lk:96,rh:58,rk:92,lho:14,rho:14,ll:164,rl:164,ls:26,rs:26,le:12,re:12,tx:-6,nx:18},{lh:72,lk:104,rh:66,rk:100,lho:16,rho:16,ll:168,rl:168,ls:30,rs:30,le:8,re:8,tx:4,nx:26},{lh:4,lk:2,rh:4,rk:2,lho:5,rho:5,ll:176,rl:176,ls:14,rs:14,le:4,re:4,tx:4,nx:24},{hy:-0.80,lh:56,lk:90,rh:56,rk:90,lho:14,rho:14,tx:22,ll:34,le:58,rl:34,re:58,ls:48,rs:48,nx:6}];
function solPose(dt){
 var p;
 if(introT<0.24)p=ALERT||(ALERT=P(HOLD,{ny:-46,ty:-24,nx:4,hy:-0.22,hrx:4,lh:22,lk:36,rh:14,rk:34,ls:14,ex:-0.7}));
 else if(pw.jeep>0)p=DRIVE;
 else if(slide>0)p=SLIDE;
 else if(pos>supH+0.03)p=vel>0.4?AIR:FALL;
 else{p=SO.run(runPh,0.86+0.14*clamp(speed,0,1.1));if(landT<0.22){var q=(1-landT/0.22);p.hy-=0.38*q;p.lk+=34*q;p.rk+=34*q;p.lh+=20*q;p.rh+=20*q;p.tx+=9*q;}}
 if(stumble>0.02&&pw.jeep<=0){var s=stumble/0.9;p=SO.add(p,{tx:26*s,hrz:Math.sin(time*26)*9*s,ls:46*s,rs:46*s,ll:24*Math.sin(time*21)*s,nx:-14*s});}
 last=SO.blend(last,p,clamp(dt*(introT<0.24?16:introT<1.0?11:p===SLIDE?20:p.gm===1&&pos<=supH+0.03&&slide<=0?26:15),0,1));if(slide<=0&&pos<=supH+0.03&&pw.jeep<=0&&stumble<=0.02&&solPose.runT>0.16&&introT>1.1)last=p;
 solPose.runT=(slide<=0&&pos<=supH+0.03&&pw.jeep<=0)?(solPose.runT||0)+dt:0;
 last.nv=nvA;return last;
}
var tmpI=[],seen={};
function putZ(mesh,x,y,z,sx,sy,sz,o){var m=new Float32Array(16);m[0]=sx;m[5]=sy;m[10]=sz;m[12]=x;m[13]=y+HOP;m[14]=z;m[15]=1;R.draw(mesh,m,o);}
var SH={shadow:true},SHT={shadow:true,two:true},TWO={two:true};
function drawTrain(it){
 var x=wx(it.lane),z=it.z*ZU,len=it.len*ZU,c=it.c===undefined?(it.red?1:0):it.c,o=z<60?SH:null;
 putZ(G['eng'+c],x,0,z,1,1,Math.min(1,len/5),o);if(len>5){putZ(G['bod'+c],x,0,z+5,1,1,len-5,o);for(var q=9;q<len-1;q+=5.5)putZ(G.rib,x,0,z+q,1,1,1,null);}
}
function drawWorld(){
 var i,e,it,o,z,vis=Z0*ZU+30;
 var ov=mode==='over',base=-(dist%1)*ZU,gh=ov&&S.r>0.05?{hole:[wx(laneX),koZ1(),S.r*0.99]}:null;for(i=ov?-4:-1;i<6;i++)putZ(G.ground,0,0,base+i*ZU,1,1,1,gh);
 function hop(z,k){HOP=ov&&quake>0.04?Math.abs(Math.sin(quakeT*21+k*1.7))*quake*0.9*clamp(1-Math.abs(z)/110,0,1):0;}
 if(tubeB>tubeA&&tubeB>-0.5){if(tubeA<Z0+0.4){putZ(G.mouth,0,0,tubeA*ZU-2.4,1,1,1,TWO);for(z=tubeA;z<tubeB-0.02;z+=1){var ln=Math.min(1,tubeB-z);if(z+ln>-0.45&&z<Z0+0.4)putZ(G.tube,0,0,z*ZU,1,1,ln,TWO);}}}
 for(i=0;i<scn.length;i++){e=scn[i];z=e.z*ZU;if(z>vis)continue;hop(z,i);
  if(e.t==='gate'){putZ(G.gate,0,0,z,1,1,1,z<70?SH:null);for(var l=0;l<3;l++)putZ(e.st[l]==='closed'?G.shut:G.go,wx(l),0,z,1,1,1,null);}
  else if(e.t==='bridge')putZ(G.bridge,0,0,z,1,1,1,null);
  else if(ov&&S.n>0&&TIP[e.t]){var tl=clamp((S.ap*1.5-((i*7)%5)*0.12)*TIP[e.t],0,1.35);R.draw(G[e.t],M.trs([e.side*e.x,HOP,z],[Math.sin(i*2.3)*tl*0.5,0,-e.side*tl+Math.sin(quakeT*17+i)*quake*0.07]),z<55?SHT:TWO);}
  else if(!tubeNow||!inTube(e.z)){var s=e.side;o=z<55&&z>-20?SHT:TWO;putZ(G[e.t],s*e.x,0,z,e.t==='sign'||e.t==='sign2'?1:s,(e.t==='pine'?0.8+e.r*0.7:1),1,o);
   if(e.t==='pole'&&z<120){R.part(s*(e.x-2.4),8.75,z,2.4,0.55,0.34,0.14,0.55,0,0);}
   if(e.t==='mast'&&Math.sin(time*3)>0)R.part(s*e.x,26.3,z,2.6,0.9,0.12,0.06,0.8,0,0);
   if(e.t==='tower'&&z>0){R.part(s*(e.x-2.4),12.6,z-2.6,2.0,0.5,0.6,0.7,0.6,0,0);}}
 }
 for(i=0;i<items.length;i++){it=items[i];z=it.z*ZU;if(z>vis)continue;hop(z,i+5);var x=wx(it.lane);o=z<60?SH:null;
  if(it.t==='train'){if(!it.block)drawTrain(it);if(z>-2&&z<110&&!it.block){var f=1-clamp(z/110,0,1);R.part(x-1.35,3.35,z-0.5,1.5+f,0.8,0.62,0.34,0.5,0,0);R.part(x+1.35,3.35,z-0.5,1.5+f,0.8,0.62,0.34,0.5,0,0);}}
  else if(it.t==='ramp'){putZ(G.ramp,x,0,z,1,1,it.len*ZU,o);var an=M.trs([x,1.9+Math.sin(time*5)*0.0,z+3.2],[-1.05,0,0]);for(var k=0;k<3;k++){if((Math.floor(time*6)%3)===k)R.draw(G.arrow,M.mul(M.trs([x,1.55+k*1.5,z+2.6+k*2.8],[Math.PI/2-0.49,0,0],1.5),M.rz(Math.PI)));}}
  else if(it.t==='bar')putZ(G.bar,x,0,z,1,1,1,o);
  else if(it.t==='over')putZ(G.over,0,0,z,1,1,1,o);
  else if(it.t==='duck'){putZ(G.duck,x,0,z,1,1,1,o);R.draw(G.arrow,M.trs([x,6.0+Math.sin(time*7)*0.18,z-0.3],[0,0,0],1.0));}
  else if(it.t==='coin'){var y=((it.h||0)+0.34)*L;R.draw(G.coin,M.trs([x,y,z],[0,time*3.2+it.z*7,0],0.82),z<40?SH:null);if(z<50)R.part(x,y,z-0.2,0.76,0.30,0.18,0.04,0.35,0,0);}
  else if(it.t==='power'){var P=it.kind==='smoke'?[0.55,0.75,0.45]:R.hex(PW[it.kind].c),by=1.95+Math.sin(time*3.4)*0.2;
   if(it.kind==='jeep')JP.draw(M.trs([x,1.1+Math.sin(time*3.4)*0.2,z],[0,time*1.6,0],0.30),SH,time*3,0);else R.draw(G['p_'+it.kind],M.trs([x,by,z],[0.12,Math.sin(time*2.2)*0.75,0],0.98),SH);
   R.draw(G.ring,M.trs([x,0.35,z],[0,0,0],1.15+0.12*Math.sin(time*5)),{tint:[P[0]*1.6,P[1]*1.6,P[2]*1.6,0.75]});R.part(x,by,z,2.4,P[0]*0.5,P[1]*0.5,P[2]*0.5,0.55,0,0);for(k=0;k<4;k++){var tt=(time*0.8+k*0.25)%1;R.part(x+Math.sin(k*2.1+time)*1.2,0.4+tt*4,z+Math.cos(k*2.1+time)*1.2,0.16*(1-tt),P[0]*2,P[1]*2,P[2]*2,1-tt,0,0);}}
 }
 HOP=0;
}
/* what topples when the ground shakes, and how readily */
var TIP={pole:1,mast:0.35,pine:0.9,sign:1.1,sign2:1.1,tower:0.45};
/* pit, fissures, thrown-up ground */
function drawPit(x,z){
 if(S.r<0.05)return;var r=S.r,i,q=Math.max(0,Math.sqrt(Math.max(0,r*r-1.74))),n=Math.min(S.n,5),far=6+n*5.2,heat=clamp((S.n-1)/3,0,1)*(0.75+0.25*Math.sin(time*5)),k=ss(0,0.25,S.since),fr=mix(n>1?6+(n-1)*5.2:3,far,k);
 var m=new Float32Array(16);m[0]=r;m[5]=S.d;m[10]=r;m[12]=x;m[13]=0.02;m[14]=z;m[15]=1;R.draw(G.crater,m,TWO);
 R.draw(G.slabs,M.mul(M.tr(x,0,z),M.sc(r,r*0.62,r)),SHT);
 if(S.n>0&&(S.ph===2||S.ph===3)){var gs=S.ph===2?0.35:0.35+S.u*0.65;groundShadow(x,-S.d+0.9,z,1.6+gs*2.2,gs*1.1);}
 putZ(G.crack,x,0.145,z,fr,1,fr,TWO);if(heat>0.02)R.draw(G.lava,M.mul(M.tr(x,0.165,z),M.sc(fr,1,fr)),{two:true,tint:[0.03,0.01,0.01,1-heat]});
 if(q>1)for(i=0;i<4;i++){var sx=i%2?1:-1,sz=i<2?1:-1;if(sz>0&&S.n>2)continue;R.draw(G.bent,M.mul(M.tr(x+sx*1.32,0,z+sz*(q-0.2)),M.sc(sx,0.5+S.d*0.36,-sz)),SHT);}
 for(i=0;i<16;i++){var a=0.75+i/15*4.78,d=r*1.7+2.2+((i*37)%11)*0.9*(0.5+n*0.14),up=clamp((S.n-(i%4)*0.7)/3,0,1)*(0.35+((i*13)%7)*0.16);if(up<=0)continue;R.draw(G.slab,M.trs([x+Math.sin(a)*d,up*0.9-0.15+Math.abs(Math.sin(quakeT*19+i*2))*quake*0.5,z+Math.cos(a)*d],[Math.cos(a)*up*0.55,i*1.3,-Math.sin(a)*up*0.55],1.0+((i*5)%4)*0.45),SHT);}
}
/* the town: storeys drop into each other, then it burns */
function drawTown(x0,z0){
 for(var i=0;i<town.length;i++){var b=town[i],x=x0+b.x,z=z0+b.z,u=Math.max(0,b.t),down=b.t>=0,j,h=down?0:Math.sin(quakeT*23+i)*quake*0.012;
  for(j=0;j<b.m;j++){var tt=Math.max(0,u-0.07*(b.m-j)),drop=Math.min(j*8+5.6-(i+j)%3*1.1,13*tt*tt),lean=down?Math.min(1,drop/(j*8+5.6)):0;
   R.draw(G['storey'+b.k],M.trs([x+b.dir*lean*(1.5+j*1.6)*((i%3)-0.6),j*8-drop+Math.abs(h)*20,z+lean*j*0.9],[lean*0.22*Math.sin(i*3+j*2),((i*5)%7-3)*0.05,h+lean*0.42*Math.sin(i*1.7+j*2.4)]),null);}
  if(!down)continue;
  var g1=ss(0.5,1.5,u);if(g1>0)R.draw(G.rubble,M.mul(M.trs([x,0,z+2.5],[0,i*1.1,0]),M.sc(1,g1,1)),null);
  var f=ss(0.25,1.6,u),far=1+Math.abs(b.z)/170;
  for(j=0;j<9;j++){var q=(time*(0.75+(j%3)*0.2)+j*0.37+i*0.21)%1,px=x+Math.sin(j*2.4+i)*5.2,fl=(1-q)*f;R.part(px+Math.sin(time*4+j)*0.5,1.6+q*(6.5+(j%3)*2),z+5.5+Math.cos(j*1.9)*2,(2.7-q*1.5)*far*(0.6+0.4*f),2.6,1.05-q*0.75,0.16,0.9*fl,j*2+time*(j%2?1.3:-1.3),1);}
  R.part(x,4,z+6,9*far,0.5*f,0.18*f,0.03*f,0.55*f,0,0);
  for(j=0;j<5;j++){q=(time*0.16+j*0.2+i*0.13)%1;R.part(x+b.dir*q*7+Math.sin(j+i)*2,7+q*34,z+3,3.5+q*8,0.055,0.045,0.042,0.55*f*Math.min(1,q*5)*(1-q),j*2+q*1.5,1);}
 }
 /* burning bits in the air */
 if(S.ap>0.05)for(i=0;i<44;i++){q=(time*(0.10+(i%5)*0.02)+i*0.173)%1;R.part(x0+Math.sin(i*2.7+time*0.4)*(6+(i%9)*2.4),q*19,z0-16+((i*7)%30),0.09+(i%3)*0.05,2.4*S.ap,1.0*S.ap,0.25*S.ap,(1-q)*S.ap,0,0);}
}
function drawParts(){var ovr=mode==='over',ce=R.camera().eye;for(var i=0;i<parts.length;i++){var p=parts[i];if(p.k===2){var cm=M.trs([p.x,p.y,p.z],[p.rot+p.t*p.rv,p.rot*2+p.t*p.rv*0.7,0],p.s*clamp(p.life*3,0,1));if((p.x-ce[0])*(p.x-ce[0])+(p.y-ce[1])*(p.y-ce[1])+(p.z-ce[2])*(p.z-ce[2])<(ovr?80:40))continue;cm=M.mul(cm,M.sc(1.25,0.40+(p.rot%0.5),0.85));R.draw(G.chunk,cm,{tint:[p.c[0]*p.c[0],p.c[1]*p.c[1],p.c[2]*p.c[2],0.6]});}
  else{var a=clamp(p.life*2.5,0,1)*(p.a||1)*(p.k===1?clamp(p.t*8,0,1):1),s=p.s*(1+(p.grow||0)*p.t),e=p.k===1?R.env.sky[1]*0.9+R.env.sunC[1]*0.30:1.5;if(p.k===4){var tw=Math.sin(clamp(p.life/0.5,0,1)*3.14);R.part(p.x,p.y,p.z,3+tw*7,1.6*tw,1.6*tw,1.9*tw,0.9*tw,0,0);for(var sb=-6;sb<=6;sb++){var sl=(1-Math.abs(sb)/7)*tw;R.part(p.x+sb*1.9*tw,p.y,p.z,1.5*sl+0.1,2.6*sl,2.6*sl,3*sl,sl,0,0);R.part(p.x,p.y+sb*1.9*tw,p.z,1.5*sl+0.1,2.6*sl,2.6*sl,3*sl,sl,0,0);}}
   else if(p.k===3)R.part(p.x,p.y,p.z,s,p.c[0]*(0.35+1.9*clamp(p.life*1.6,0,1)),p.c[1]*(0.15+1.9*clamp(p.life*1.6,0,1)),p.c[2]*(0.1+1.6*clamp(p.life*1.6,0,1)),a,p.rot+p.t*0.9,1);else if(p.k===1)R.part(p.x,p.y,p.z,s,p.c[0]*e,p.c[1]*e,p.c[2]*e,a,p.rot+p.t*0.4,1);else R.part(p.x,p.y,p.z,s,p.c[0]*p.c[0]*3,p.c[1]*p.c[1]*3,p.c[2]*p.c[2]*3,a,0,0);}}}
function drawJeep(x,y,z,k,yaw,roll,o){var r=M.trs([x,y,z],[0,yaw,roll],k);JP.draw(r,o,jeepSpin,yaw*1.2);return r;}
function groundShadow(x,y,z,s,a){R.part(x,y+0.35,z,s,0,0,0,a*0.5,0,1);}
var FADE=[0,0,0,0];
function drawRun(dt){
 dayEnv(dist);var e=R.env,x=wx(laneX),y=pos*L,jeep=pw.jeep>0,over=mode==='over',chase=1-clamp(gap/0.9,0,1);
 e.bend=[0.00042,0.00016*Math.sin(dist*0.13),14];e.lights=[];e.noSh=false;e.shBox=[x*0.5,0,13,26];R.time=time;
 var pz=over?koZ1():0;if(over){var ap=S.ap;e.shBox=[x,0,pz-1,19];e.sunC=m3(e.sunC,[1.5,0.72,0.36],ap*0.7);e.sky=m3(e.sky,[0.40,0.22,0.17],ap*0.8);e.gnd=m3(e.gnd,[0.34,0.15,0.08],ap*0.8);e.hor=m3(e.hor,[0.62,0.17,0.05],ap);e.top=m3(e.top,[0.07,0.03,0.035],ap);e.fog=m3(e.fog,[0.34,0.11,0.045],ap);e.rim=m3(e.rim,[0.30,0.13,0.06],ap*0.8);e.fogP=[mix(e.fogP[0],0.0048,ap),30,0.35,0];e.skyK=[e.skyK[0]*(1-ap),e.skyK[1],e.skyK[2],e.skyK[3]];quakeT+=dt;
  var fk=0.8+0.2*Math.sin(time*13)+0.12*Math.sin(time*29);if(S.n>0)e.lights.push({p:[x,3.4,pz+2.5],r:13,c:[1.5+1.6*ap*fk,1.2+0.3*ap*fk,1.0-0.2*ap]});if(S.n>0){e.lights.push({p:[x+13,7,pz-22],r:52,c:[3.0*ap*fk,1.15*ap*fk,0.3*ap*fk]});e.lights.push({p:[x-13,7,pz-25],r:52,c:[2.8*ap,1.05*ap,0.28*ap]});}}
 var still=mode==='title',sw=introT<INTRO?ss(0.18,1.95,introT):1,off=introT<99?-dist*ZU:-999,fl=1+0.16*Math.sin(time*11)+0.10*Math.sin(time*17.3+1)+0.07*Math.sin(time*29);
 if(off>-60&&!over)e.lights=stationLights(fl,off);
 if(tubeNow>0.02)e.lights.push({p:[x,5.5,7],r:40,c:[0.5*tubeNow,0.55*tubeNow,0.5*tubeNow]});
 /* camera: behind and above, leans into turns, drops back when he is close; swings round to the front when you are caught */
 camY+=((supH>0.4||pos>1.2?pos*L*0.80:0)-camY)*Math.min(1,dt*5);camB+=((jeep?5.0:(chase>0?3.2+chase*2.6:0))-camB)*Math.min(1,dt*3);
 var tall=clamp(H/W-1.2,0,0.7),koZ=pz,eye=[x*0.70,7.7+camY+camB*0.32+tall*1.1,-11.2-camB-tall*1.8],at=[x*0.80,3.2+camY*0.95,13],fov=0.94+clamp(speed-0.8,0,0.7)*0.14+tall*0.12,up=[lean*0.05,1,0];
 if(over){var kd=koHit?KD:0,oT=ss(0.0,0.72,time-overAt-kd),an=mix(Math.PI,Math.PI*0.055,oT),rr=mix(12,14.2,oT)+S.ap*3.0,spin=Math.sin((time-overAt)*0.35)*0.07;var oe=[x+Math.sin(an+spin)*rr,mix(7.7,6.0,oT)+S.ap*2.6,koZ+Math.cos(an+spin)*rr];eye=V.mix(eye,oe,oT);var air=S.n>0&&(S.ph===1||S.ph===2);S.look=(S.look||0)+((air?-0.9-S.d*0.75:S.n?0:Math.min(1.2,S.h*0.3))-(S.look||0))*Math.min(1,dt*(air?7:14));eye[1]-=S.look*1.9;eye[2]+=S.look*0.9;at=V.mix(at,[x,4.1-S.ap*1.3+S.look,koZ],oT);fov=mix(fov,0.78+tall*0.2,oT);up=[0,1,0];}
 if(shake>0){eye[0]+=(Math.random()-0.5)*shake*1.6;eye[1]+=(Math.random()-0.5)*shake*1.6;}
 if(quake>0){var qa=quake*0.85;eye[0]+=(Math.sin(quakeT*67)*0.6+Math.random()-0.5)*qa;eye[1]+=(Math.sin(quakeT*53)*0.8+Math.random()-0.5)*qa;at[0]+=(Math.sin(quakeT*59+1)*0.6+Math.random()-0.5)*qa*0.7;at[1]+=(Math.random()-0.5)*qa;up=[up[0]+Math.sin(quakeT*41)*quake*0.075,1,0];eye[1]=Math.max(eye[1],1.2);}
 if(sw<1){var c0=menuCam(),lag=Math.sin(sw*3.14159)*2.4;eye=V.mix([c0.eye[0]+x*sw,c0.eye[1],c0.eye[2]-lag],eye,sw);at=V.mix([c0.at[0]+x*sw,c0.at[1],c0.at[2]],at,sw*sw);fov=mix(c0.fov,fov,sw);}
 drawRun.cam=[eye[0],eye[1],eye[2]-off*(off>-900),at[0],at[1],at[2],fov];
 R.begin({eye:eye,at:at,up:up,fov:fov,near:0.4,far:900});
 if(off>-60&&(!over||off>pz-8))stationDraw(time,off,fl);
 drawWorld();if(tubeNow<0.6)R.draw(G.ridge,M.tr(0,0,0),{tint:[e.fog[0]*0.9+e.fogS[0]*0.05,e.fog[1]*0.9+e.fogS[1]*0.05,e.fog[2]*0.95,0.72]});
 if(over){if(gap<=0.02)drawPit(x,koZ);drawTown(x,koZ);R.draw(G.ridge,M.trs([0,0,0],[0,Math.PI,0]),{tint:[e.fog[0]*0.8,e.fog[1]*0.8,e.fog[2]*0.8,0.75]});}
 /* the soldier */
 var p,root;
 if(over){
  /* flat on his back; an arm goes up while the commander is in the air, everything jumps when he lands */
  last=SO.blend(last,S.n>1&&(S.ph===2||S.ph===1)?DOWNR:DOWN,clamp(dt*9,0,1));p=S.jolt>0.02?SO.add(last,{lh:58*S.jolt,rh:50*S.jolt,lk:20*S.jolt,rk:26*S.jolt,ll:34*S.jolt,rl:44*S.jolt,nx:-26*S.jolt}):last;root=M.trs([x,y-S.d*0.97-S.e+Math.sin(clamp((time-overAt-kd)/0.5,0,1)*3.14)*(koHit?2.6:0),koZ-S.r*0.20],[0,0.25,0],K);
  if(koHit&&time-overAt<KD){var st=time-overAt,wb=Math.exp(-st*9)*Math.sin(st*60)*0.10;last=p=SPLAT;root=M.mul(M.trs([x,y+0.55,1.75],[0,0,Math.sin(st*14)*0.03]),M.sc(K*(1.12+wb),K*(1.10-wb),K*0.16));}
  else if(koHit&&time-overAt<KD+0.5)root=M.mul(root,M.rx(-(1-(time-overAt-KD)/0.5)*6.28318));}
 else{p=still?menu.look(dt):solPose(dt);var turn=introT<INTRO?1-ss(0.10,0.74,introT):0;root=M.trs([x,y+0.04*(1-sw),0],[0,clamp(-lean*0.45,-0.6,0.6)+YAW0*turn,clamp(lean*0.16,-0.25,0.25)],K);}
 var flash=invuln>0&&!over&&Math.floor(time*14)%2===0&&stumble<=0.02?{bones:solB,shadow:true,tint:[0.35,0.55,0.9,0.22]}:{bones:solB,shadow:true};
 if(jeep){var jr=drawJeep(x,0.02+Math.abs(Math.sin(time*17))*0.05,0.6,0.80,clamp(-lean*0.35,-0.4,0.4),clamp(-lean*0.05,-0.08,0.08),SH);SO.pose(p,solB,M.mul(jr,JP.SEAT));flash={bones:solB,shadow:true};R.part(x-1.04,2.2,6.4,2.4,1.0,0.85,0.55,0.5,0,0);R.part(x+1.04,2.2,6.4,2.4,1.0,0.85,0.55,0.5,0,0);e.lights.push({p:[x,3,13],r:32,c:[1.6,1.4,1.0]});}
 else SO.pose(p,solB,root);
 R.draw(sol,null,flash);
 if(pw.shield>0){R.draw(G.ring,M.trs([x,y+0.2+((time*1.3)%1)*3.5,0],[0,0,0],1.12),{tint:[0.35,0.8,1.8,0.85]});R.draw(G.ring,M.trs([x,y+0.2+((time*1.3+0.5)%1)*3.5,0],[0,0,0],1.12),{tint:[0.35,0.8,1.8,0.85]});R.part(x,y+1.9,0,2.8,0.05,0.14,0.34,0.55,0,0);}
 if(pw.magnet>0)for(var i=0;i<2;i++){var q=1-((time*1.1+i*0.5)%1);R.draw(G.ring,M.trs([x,y+1.6,0],[1.571,0,0],0.75+q*1.6),{tint:[1.8,0.35,0.25,0.8]});}
 if(pw.sneakers>0&&!jeep){R.part(x-0.30,y+0.2,-0.1,0.58,0.1,0.7,0.25,0.7,0,0);R.part(x+0.30,y+0.2,-0.1,0.58,0.1,0.7,0.25,0.7,0,0);}
 if(pw.x2>0)R.part(x,y+4.4,0,0.95,0.7,0.45,0.08,0.5+0.2*Math.sin(time*8),0,0);
 /* Commander Nive */
 /* he comes running from behind the camera as you take off, then drops back */
 var near0=introT>0.6&&introT<INTRO+2;
 if(over?!(koHit&&time-overAt<KD+0.12):(gap<0.985||near0)){
  var np,nr,nx=wx(copX),kk=gap<0.985||over?ss(0,0.95,gap):introT<1.85?mix(2.7,0.34,ss(0.5,1.85,introT)):mix(0.34,1.7,ss(2.2,3.9,introT));drawRun.side=mix(drawRun.side===undefined?(near0?1:-1):drawRun.side,near0||laneX>1.3?1:-1,clamp(dt*5,0,1));
  if(over){
   if(gap>0.02){np=SO.run(time*2.1,0.9);np.gm=0;np.nx=30;np.ll=120;np.rl=120;nPose=np;nr=M.trs([nx,0.05,koZ-(koHit?16:6)*gap],[0,0.12,0]);}
   else{var ft=S.ph===4||S.ph===3?30:S.ph===0?16:13;nPose=SO.blend(nPose||{},NJ[S.ph],clamp(dt*ft,0,1));np=nPose;
    var by=(S.n?-S.d*0.97-S.e*0.8:0)+0.62,flip=S.n>=3&&S.n<5&&(S.ph===1||S.ph===2)?(S.ph===1?S.u*0.62:0.62+S.u*0.38):0,sq=S.jolt*0.16;     /* the last two are somersaults */
    nr=M.trs([nx,by+S.h,koZ-S.r*0.12],[0,0.12,0]);if(flip>0)nr=M.mul(nr,M.mul(M.tr(0,2.1,0),M.mul(M.rx(flip*6.28318),M.tr(0,-2.1,0))));nr=M.mul(nr,M.sc(1+sq*0.8,1-sq,1+sq*0.8));}
  }
  else{np=SO.run(runPh*0.92+0.2,0.8);np.gm=0;np.ll=82+Math.sin(time*13)*16;np.rl=82-Math.sin(time*13)*16;np.le=18;np.re=18;np.ls=-6;np.rs=-6;np.nx=34;np.tx=12;np.hrx=0;np.ny=-drawRun.side*10;var cl=near0&&gap>=0.985?1:0;nx+=drawRun.side*(2.0+kk*(cl?2.9:1.5));nr=M.trs([nx,Math.min(pos,supH)*L,cl?-1.0-kk*8.4:-0.6-kk*5.6],[0,0,Math.sin(time*13)*0.05]);}
  nr=M.mul(nr,M.sc(1.26*K,1.04*K,1.22*K));SO.pose(np,nivB,nr);R.draw(nive,null,{bones:nivB,shadow:true});
 }
 drawJokes(pz);drawParts();
 if(speed>0.95&&!over)for(i=0;i<16;i++){var sd=i%2?1:-1,zz=((i*37.7-time*speed*120)%90+90)%90;R.part(sd*(9+((i*7)%5)*1.7),2+((i*13)%9),zz,0.10,0.6,0.65,0.7,clamp((speed-0.95)*0.6,0,0.35),0,0);}
 FADE[3]=fadeIn>0?ss(0,1,fadeIn):0;
 var warn=chase*0.16*(0.7+0.3*Math.sin(time*9));
 R.end({nv:nvA,vig:mix(0.75,0.55+chase*0.35,sw),glow:mix(0.70,0.55,sw),thr:mix(0.80,0.95,sw),ca:0.004+shake*0.03+quake*0.03+(jeep?0.006:0),fade:FADE,gain:over?[1.0+S.jolt*0.22,0.96+S.jolt*0.16,0.93+S.jolt*0.08]:[1+warn,1-warn*0.35,1-warn*0.4]});
}

/* ---------- main menu: he waits in the station, on the very track you are about to run ---------- */
/* standing easy: rifle hanging from his right hand, left arm loose */
var HOLD={as:0.17,tx:1,ty:3,nx:3,ny:2,lh:4,lk:5,lho:4,rh:2,rk:4,rho:5,gh:1,gp:58,gw:-6,gx:-1.36,gy:2.66,gz:0.42,grx:44,gry:10,rl:3,re:15,rs:6,rt:3,ll:4,le:14,ls:6,lt:3,ex:0,ey:0};
function P(b,o){var q={},k;for(k in b)q[k]=b[k];for(k in o)q[k]=o[k];return q;}
/* rifle up beside the shoulder, muzzle to the sky */
var UP=P(HOLD,{rl:12,re:104,rs:5,rt:-4,gp:26,gw:0,nx:0,ny:-8,ex:-0.2,ey:0.2});
var CLIPS={
 look:[[0.0,HOLD],[0.8,P(HOLD,{ny:34,ty:12,nx:0,ex:0.8})],[2.0,P(HOLD,{ny:38,ty:13,nx:-3,ex:0.5})],[3.0,P(HOLD,{ny:-34,ty:-8,nx:1,ex:-0.8})],[4.4,P(HOLD,{ny:-38,ty:-9,nx:-2,ex:-0.4})],[5.3,HOLD]],
 rifle:[[0.0,HOLD],[0.9,UP],[1.7,P(UP,{nx:4,ny:-24,ex:-0.6,ey:0.3})],[2.6,P(UP,{re:98,gp:32,nx:5,ny:-22,ex:-0.6,ey:0.3})],[3.6,P(UP,{ny:18,ty:8,ex:0.6})],[4.6,UP],[5.6,HOLD]],
 watch:[[0.0,HOLD],[0.8,P(HOLD,{ll:34,le:92,lt:34,ls:4,nx:24,ny:16,ty:8,ex:0.4,ey:0.8})],[2.5,P(HOLD,{ll:35,le:94,lt:36,ls:4,nx:25,ny:17,ty:8,ex:0.4,ey:0.8})],[3.1,P(HOLD,{ll:18,le:50,lt:18,ls:6,nx:2,ny:8,ty:6,ex:0,ey:0})],[3.9,HOLD]],
 nvg:[[0.0,HOLD],[0.5,P(HOLD,{nx:-7})],[0.75,P(HOLD,{nx:17,nv:0.9})],[0.95,P(HOLD,{nx:4,nv:1})],[1.9,P(HOLD,{nv:1,ny:30,ty:10,nx:0})],[3.1,P(HOLD,{nv:1,ny:-30,ty:-7,nx:0})],[4.0,P(HOLD,{nv:1,nx:4})],[4.35,P(HOLD,{nx:-13,nv:0.15})],[4.6,P(HOLD,{nx:-4,nv:0})],[5.1,HOLD]],
 gear:[[0.0,HOLD],[0.7,P(HOLD,{nx:24,ny:10,ey:0.8,tz:-2})],[1.6,P(HOLD,{nx:26,ny:16,tz:-3,ey:0.8,ll:10,le:26})],[2.5,P(HOLD,{lh:16,lk:12,lf:-8,nx:30,ny:12,tx:5,ey:0.9,ex:0.2})],[3.2,P(HOLD,{lh:16,lk:12,lf:10,nx:30,ny:12,tx:5,ey:0.9,ex:0.2})],[3.9,P(HOLD,{lh:15,lk:12,lf:-8,nx:29,ny:10,tx:5,ey:0.9})],[4.7,HOLD]],
 roll:[[0.0,HOLD],[0.7,P(HOLD,{nz:16,nx:8,tz:-2})],[1.4,P(HOLD,{nx:22,nz:0})],[2.1,P(HOLD,{nz:-16,nx:6,tz:3})],[2.8,P(HOLD,{nx:-10,tx:-5,ls:16,ll:-10})],[3.7,HOLD]]};
function keyPose(cl,t){var i=0;while(i<cl.length-2&&t>=cl[i+1][0])i++;var a=cl[i],b=cl[i+1],f=clamp((t-a[0])/(b[0]-a[0]),0,1);f=f*f*f*(f*(f*6-15)+10);return blend2(a[1],b[1],f);}
var EK=['ex','ey','cw','cx','cy','cz'];
function blend2(a,b,t){var o=SO.blend(a,b,t),i,k;for(i=0;i<EK.length;i++){k=EK[i];o[k]=(a[k]||0)*(1-t)+(b[k]||0)*t;}if(!a.cw&&b.cw){o.cx=b.cx;o.cy=b.cy;o.cz=b.cz;}if(a.cw&&!b.cw){o.cx=a.cx;o.cy=a.cy;o.cz=a.cz;}if(!a.ikl&&b.ikl){o.lx=b.lx||0;o.ly=b.ly||0;o.lz=b.lz||0;}if(a.ikl&&!b.ikl){o.lx=a.lx||0;o.ly=a.ly||0;o.lz=a.lz||0;}return o;}
function stationLights(fl,off){return [{p:[2.3,2.4,0.9+off],r:13,c:[4.4*fl,1.9*fl,0.6*fl]},{p:[-3.6,6.4,-7.5+off],r:19,c:[2.5,2.45,2.5]},{p:[-3.4,5.4,5.5+off],r:12,c:[1.0,1.5,2.4]}];}
function menuCam(){var t=time,tall=clamp(H/W-1.33,0,0.5),push=1-ss(0,2.4,sceneT);
 return {eye:[Math.sin(t*0.16)*0.9-0.5,2.75+Math.sin(t*0.21)*0.10+push*0.7,-10.4-tall*3.0-push*2.2],at:[0,2.62-tall*0.1,0],fov:0.71+tall*0.03};}
/* the drum fire, his kit and a little steam: they stay behind when you leave */
function stationDraw(t,off,fl){
 var i,a,X=2.3,Zd=0.9;function cp(x,y,z,s,r,g,b,al,ro,k){R.part(x,y,z+off,s,r,g,b,al,ro,k);}
 putZ(G.drum,X,0,Zd+off,1,1,1,SHT);R.draw(G.kit,M.trs([-2.35,0,1.5+off],[0,0.35,0]),SHT);
 for(i=0;i<14;i++){a=(t*(1.1+(i%4)*0.17)+i*0.137)%1;var s=(1-a)*0.30+0.05,w=Math.sin(t*5+i*2.4)*0.12*a+Math.sin(i*5.3)*0.24*(1-a);cp(X+w,1.45+a*1.35,Zd+Math.cos(i*3.1)*0.2*(1-a),s,0.95*(1-a*0.3),0.34*(1-a*0.7),0.06*(1-a),0.55*(1-a*0.7),i,0);}
 cp(X,1.9,Zd,2.0*fl,0.20,0.07,0.02,0.36,0,0);
 for(i=0;i<12;i++){a=(t*(0.22+(i%5)*0.05)+i*0.31)%1;cp(X+Math.sin(i*4.1+a*5)*(0.2+a*0.9),1.7+a*5,Zd+Math.cos(i*2.2+a*4)*(0.2+a*0.7),0.032,2.6,1.1,0.3,(1-a)*0.95,0,0);}
 for(i=0;i<7;i++){a=(t*0.085+i/7)%1;cp(X+a*1.6+Math.sin(i*3+a*4)*0.4,2.3+a*7,Zd+a*2,0.5+a*1.6,0.17,0.155,0.16,0.18*(1-a)*Math.min(1,a*6),i+a*2,1);}
 for(i=0;i<6;i++){a=(t*0.10+i/6)%1;cp(-4.6+(i%2?1.9:-1.9)*(0.8+a),0.5+a*1.8,33+Math.sin(i*2)*0.6,0.9+a*2.2,0.30,0.31,0.34,0.20*(1-a)*Math.min(1,a*5),i+a,1);}
}
var menu={clip:'',t:0,wait:2.2,order:[],flies:[],emb:0,force:'',
 reset:function(){this.clip='';this.t=0;this.wait=1.8;faceKey='';},
 update:function(dt){this.t+=dt;if(this.clip){var c=CLIPS[this.clip];if(this.t>=c[c.length-1][0]){this.clip='';this.t=0;this.wait=1.4+Math.random()*2.2;}}else if(this.t>this.wait){if(!this.order.length)this.order=['look','rifle','watch'].concat(shuf(['nvg','gear','roll']));this.clip=this.force||this.order.shift();this.t=0;}},
 pose:function(){var p=this.clip?keyPose(CLIPS[this.clip],this.t):P(HOLD,{}),b=Math.sin(time*1.75),s=Math.sin(time*0.62);
  p.tx+=b*0.9;p.nx+=-b*0.6+Math.sin(time*0.9)*0.8;p.ny+=Math.sin(time*0.43)*3;p.hx=(p.hx||0)+s*0.045;p.hrz=(p.hrz||0)+s*0.9;p.tz=(p.tz||0)-s*1.2;p.ls+=1.2+b*0.8;p.gy+=b*0.022;p.hy=(p.hy||0)+b*0.008;
  if(p.cw>0)p.lt3=[p.cx,p.cy,p.cz];return p;},
 /* what he does right now, with his eyes on it */
 look:function(dt){
  var p=this.pose(),t=time;
  blink-=dt;if(blink<0){blink=2+Math.random()*3.5;menu.bl=0.16;}menu.bl=Math.max(0,(menu.bl||0)-dt);lid=menu.bl>0?1-Math.abs(menu.bl/0.16*2-1):0;lookX+=(clamp((p.ex||0)+Math.sin(t*0.37)*0.12,-1,1)-lookX)*Math.min(1,dt*12);lookY+=(clamp(p.ey||0,-1,1)-lookY)*Math.min(1,dt*12);setFace(lookX,lookY,lid);
  return p;
 }};

/* ---------- the film for a new high score: a drive-by at sundown, shot like the player's own video of the jeep ---------- */
var CINE_LEN=12.7;
var FSC=['#version 300 es','precision highp float;in vec2 u;out vec4 o;uniform vec4 uK,uS;',
'float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
'float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.)*.27+ns(p*4.3+9.)*.18;}',
'float ridge(float x,float s,float a){return a*(ns(vec2(x*s,3.))*.62+ns(vec2(x*s*2.7,8.))*.26+ns(vec2(x*s*7.,5.))*.12);}',
/* uK: aspect, time, pan, horizon; uS: sun x, sun y, flash, speed */
'void main(){vec2 p=vec2((u.x-.5)*uK.x,u.y);float hz=uK.w,pan=uK.z,y=p.y-hz;vec2 s=vec2(uS.x*uK.x,hz+uS.y);float ds=length((p-s)*vec2(1.,1.));',
' vec3 top=vec3(.010,.022,.055),mid=vec3(.085,.055,.10),low=vec3(.62,.19,.06);float g=clamp(y/.62,0.,1.);vec3 c=mix(mix(low,mid,smoothstep(0.,.26,g)),top,smoothstep(.16,.80,g));',
' c+=vec3(1.5,.55,.14)*exp(-max(ds-.12,0.)*13.)*.34+vec3(1.,.36,.10)*exp(-ds*4.2)*.26;',
' float st=step(.9982,h(floor(p*420.)))*smoothstep(.35,.9,g)*(1.-.75*smoothstep(2.4,3.4,uK.y));c+=st*vec3(.7,.8,1.)*(.4+.6*h(floor(p*230.)+3.));',
' float disc=smoothstep(.1255,.123,ds);vec3 sc=mix(vec3(1.9,.46,.07),vec3(2.5,1.20,.34),clamp((p.y-s.y)/.12*.5+.5,0.,1.));float band=smoothstep(.3,.7,ns(vec2(p.x*2.2+uK.y*.02,p.y*34.)));sc*=1.-.42*band*smoothstep(.06,-.12,p.y-s.y);c=mix(c,sc,disc);',
' float cl=fb(vec2(p.x*1.5+uK.y*.012+pan,p.y*7.));cl=smoothstep(.50,.86,cl)*smoothstep(.02,.16,y)*(1.-smoothstep(.34,.66,y));vec3 cc=mix(vec3(.05,.035,.06),vec3(.95,.27,.08),exp(-ds*4.5));c=mix(c,cc,cl*.82);',
' float r1=hz+.012+ridge(p.x+pan+3.,2.1,.115),r2=hz-.004+ridge(p.x+pan+9.,2.9,.085),r3=hz-.012+ridge(p.x+pan+1.,5.2,.045);',
' c=mix(c,mix(vec3(.13,.052,.055),vec3(.50,.16,.055),exp(-ds*5.)),smoothstep(.0015,-.0015,p.y-r1));c=mix(c,vec3(.050,.024,.030)+vec3(.16,.045,.012)*exp(-ds*6.),smoothstep(.0015,-.0015,p.y-r2));c=mix(c,vec3(.014,.009,.013),smoothstep(.0015,-.0015,p.y-r3));',
' if(p.y<hz){float d=.055/(hz-p.y+.0045);vec2 q=vec2((p.x-s.x*.0)*d+pan*.62,d*1.0);float n=fb(vec2(q.x*2.3,q.y*5.5)),f=fb(vec2(q.x*11.,q.y*26.));vec3 gc=vec3(.046,.025,.021)*(.45+n*1.1+f*.35);float refl=exp(-pow(abs(p.x-s.x)/(.09+(hz-p.y)*.85),1.6));gc+=vec3(.75,.22,.05)*refl*(.06+.45*smoothstep(.45,.85,f*.6+n*.5))*(.35+.65*smoothstep(.5,.0,hz-p.y));',
'  float tr=smoothstep(.55,.8,ns(vec2(q.x*.7,q.y*22.)));gc*=1.-.25*tr;c=mix(gc,vec3(.22,.075,.035)+vec3(.42,.13,.035)*exp(-ds*5.),exp(-(hz-p.y)*26.));}',
' float hz2=fb(vec2(p.x*2.4-pan*.35-uK.y*.05,p.y*9.));c+=vec3(.55,.17,.05)*exp(-abs(y)*18.)*(.06+.36*hz2);',
' vec2 q2=p-s;float an=atan(q2.y,q2.x);float ray=smoothstep(.45,.9,ns(vec2(an*7.,uK.y*.10))*.6+ns(vec2(an*17.,-uK.y*.06))*.4);c+=vec3(1.,.42,.13)*ray*exp(-ds*4.)*.16*step(hz-.02,p.y);',
' c+=vec3(1.6,.8,.35)*uS.z*(.35+exp(-ds*2.));o=vec4(c,1.);}'].join('\n');
var cine={heli:null,tab:null,path:null,dust:[],last:0,
 ready:function(){return R.ok&&!!G.jeep;},
 init:function(){R.prog('dawn',R.VSQ,FSC);
  /* the road it drives: comes towards you, then swings round to pass side-on. Place and heading for every half unit */
  var P=this.path={},x=0,z=0,i,a;function yaw(s){return s>-6?1.90:1.90+0.80*ss(-6,-52,s);}
  P[0]=[0,0,yaw(0)];for(i=1;i<=160;i++){a=yaw(-i/2);x-=Math.sin(a)*0.5;z-=Math.cos(a)*0.5;P[-i]=[x,z,a];}x=z=0;for(i=1;i<=300;i++){a=yaw(i/2);x+=Math.sin(a)*0.5;z+=Math.cos(a)*0.5;P[i]=[x,z,a];}
  /* how far along it is at each moment: fast, slow motion as it passes, then gone */
  var T2=this.tab=[],d=0;for(i=0;i<=1000;i++){T2.push(d);d+=this.speed(i/100)*0.01;}var o=T2[455];for(i=0;i<T2.length;i++)T2[i]-=o;},
 speed:function(t){return 21*(1-ss(2.15,2.95,t))+2.1*ss(2.2,2.9,t)+44*ss(6.0,7.1,t);},
 at:function(t){var q=clamp(t*100,0,999),i=Math.floor(q);return mix(this.tab[i],this.tab[i+1],q-i);},
 place:function(d){var q=clamp(d*2,-159,298),i=Math.floor(q),a=this.path[i],b=this.path[i+1],f=q-i;return [mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];},
 draw:function(){
  var gl=R.gl,t=cineT,e=R.env,d=this.at(t),p=this.place(d),sp=this.speed(t),slow=1-clamp((sp-2)/14,0,1),asp=W/H,i,k;
  /* camera: low, follows him in, creeps closer in slow motion, then lets him go */
  var hold=ss(6.0,6.75,t),fx=mix(p[0],this.place(this.at(6.0))[0]+1.5,hold),fz=mix(p[1],0,hold),push=ss(2.4,6.2,t),dist=mix(28,22.5,push)+ss(6.1,8.5,t)*2.5,tv=clamp(8.7/(23.5*asp),0.30,0.80),fov=2*Math.atan(tv);
  var eye=[mix(-1.5,1.2,ss(0,6,t))+fx*0.10,mix(1.5,2.7,ss(0.4,3.4,t)),-dist],lead=mix(2.0,0.3,ss(0,2.6,t)),at=[fx*mix(0.86,1,ss(1.2,2.6,t))+lead,0,0],reach=Math.hypot(at[0]-eye[0],fz-eye[2]);
  at[2]=mix(fz,0,0.3);at[1]=eye[1]+reach*tv*0.33;                                              /* horizon sits a little below the middle */
  var bump=(shake>0?shake*0.5:0)+0.05*(1-slow)*ss(1.4,2.2,t)*(1-ss(7,8,t));eye[0]+=(Math.random()-0.5)*bump;eye[1]+=(Math.random()-0.5)*bump;at[1]+=(Math.random()-0.5)*bump;
  e.sun=V.nrm([0.42,0.30,0.86]);e.sunC=[3.6,1.75,0.74];e.sky=[0.50,0.42,0.52];e.gnd=[0.34,0.19,0.12];e.fog=[0.30,0.105,0.045];e.fogS=[0.42,0.15,0.045];e.fogP=[0.0125,16,0.30,0.0];e.rim=[1.05,0.50,0.22];e.bend=[0,0,0];e.exp=1.12;e.noSh=false;e.shBox=[p[0]+1.5,0,p[1]-3,15];R.time=time;
  var root=M.trs([p[0],Math.sin(t*23)*0.018*(1-slow*0.7),p[1]],[Math.sin(t*9.0)*0.006+(t>6?-0.018*ss(6,6.5,t)*(1-ss(7,7.6,t)):0),p[2],Math.sin(t*7.1)*0.008],1),fw=[Math.sin(p[2]),0,Math.cos(p[2])];
  /* soft fill from the camera side so you can see the paint, and a warm kick from behind */
  e.lights=[{p:[p[0]+9,7,p[1]-15],r:36,c:[1.15,0.92,0.80]},{p:[p[0]-6,3.2,p[1]+8],r:20,c:[2.6,1.15,0.42]}];
  R.begin({eye:eye,at:at,fov:fov,near:0.4,far:900});
  R.draw(G.sand,null,{});for(i=0;i<22;i++){var gx=-46+((i*17.3)%78),gz=-15+((i*9.7)%46);if(gz>-11&&gz<9&&gx>-40)gz=9+((i*3.1)%12);if(i<4){gx=[-7.6,8.8,-9.4,10.5][i];gz=[-10,-11.5,-7.5,-8][i];}R.draw(G.grass,M.trs([gx,0,gz],[Math.sin(t*1.9+i)*0.09,i*1.7,Math.sin(t*1.6+i*2)*0.09],0.8+(i%4)*0.22),TWO);}
  var spin=d/1.32;JP.draw(root,SH,spin,0.10*ss(-46,-20,d)*(1-ss(-16,-2,d)));
  /* he drives, and gives you a look as he passes */
  var look=ss(3.0,3.7,t)*(1-ss(5.5,6.0,t)),q=P(DRIVE,{ny:62*look,nv:-0.5,nx:DRIVE.nx+7*Math.sin(ss(4.0,4.7,t)*3.14)*look,ty:8*look});SO.pose(q,solB,M.mul(root,JP.SEAT));setFace(0.35*look,0,t>4.72&&t<4.86?1:0.12);R.draw(sol,null,{bones:solB,shadow:true});
  /* lamps, dust, sparks in the air */
  var face=ss(-0.25,0.75,-fw[2]),lit=0.35+0.65*face;for(k=-1;k<=1;k+=2){var h=M.pt(root,[k*1.30,2.72,6.95]);R.part(h[0],h[1],h[2],1.05*lit+0.2,1.5,1.12,0.66,0.8*lit,0,0);R.part(h[0],h[1],h[2],4.4*face+0.4,0.36,0.22,0.10,0.75*face,0,0);}
  var dt=clamp(t-this.last,0,0.05);if(t<this.last||t-this.last>0.4)this.dust=[];this.last=t;var ds=dt*(slow>0.5?0.30:1),n=dt*(slow>0.5?16:120);
  while(n>Math.random()){n--;var w=[[2.32,-5.6],[-2.32,-5.6],[2.32,3.6],[-2.32,3.6]][slow>0.3||Math.random()<0.8?(Math.random()<0.25?0:1):3],o=M.pt(root,[w[0],0.35,w[1]]);this.dust.push({x:o[0],y:o[1]+Math.random()*0.4,z:o[2],vx:-fw[0]*(1+Math.random()*3)+(Math.random()-0.5)*2.4,vy:0.8+Math.random()*2.0,vz:-fw[2]*(1+Math.random()*3)+0.8+Math.random()*2.6,s:0.7+Math.random()*0.9,l:0,m:1.5+Math.random()*1.7,r:Math.random()*6});}
  for(i=this.dust.length-1;i>=0;i--){var u=this.dust[i];u.l+=ds;if(u.l>u.m){this.dust.splice(i,1);continue;}u.x+=u.vx*ds;u.y+=u.vy*ds;u.z+=u.vz*ds;u.vx*=1-ds*0.8;u.vy*=1-ds*0.9;u.vz*=1-ds*0.8;var a=1-u.l/u.m;R.part(u.x,u.y,u.z,u.s*(1+u.l*2.3),0.50,0.245,0.120,a*0.34*Math.min(1,u.l*7),u.r+u.l*0.7,1);}if(this.dust.length>330)this.dust.splice(0,this.dust.length-330);
  for(i=0;i<34;i++){var uu=(i*0.618+t*(0.02+(i%5)*0.006))%1;R.part(eye[0]-9+uu*18,0.5+((i*0.377)%1)*8+Math.sin(t*0.9+i)*0.4,-13+((i*0.731)%1)*20,0.045+(i%3)*0.02,2.2,0.95,0.35,0.7*Math.sin(uu*3.14),0,0);}
  var tn=t-7.7;if(tn>0){var nx=at[0]+mix(-10.5,0.2,1-Math.pow(1-clamp(tn/2.3,0,1),1.5)),np,ph=tn*1.9,nz=-7.5;
   if(tn<2.15){np=SO.run(ph,1.05);np.gm=0;np.ll=118+Math.sin(t*15)*26;np.rl=118-Math.sin(t*15)*26;np.nx=-16;np.tx=20;drawNive(snB,np,M.trs([nx,0,nz],[0,Math.PI/2,Math.sin(t*15)*0.05]),1);for(k=0;k<3;k++){var pa=(tn*2.6+k/3)%1;R.part(nx-1-pa*2.6,0.3+pa*0.9,nz,0.4+pa*0.9,0.5,0.25,0.12,0.4*(1-pa),k+pa,1);}}
   else if(tn<3.75){var br=Math.sin(tn*11);np={hy:-0.28,tx:46+br*5,nx:-26+br*6,lh:26,lk:40,rh:26,rk:40,lho:10,rho:10,ll:62,rl:62,le:14,re:14,ls:8,rs:8};drawNive(snB,np,M.trs([nx,0,nz],[0,Math.PI*0.72,0]),1);}
   else{var fa=clamp((tn-3.75)/0.28,0,1);drawNive(snB,FACEDOWN,M.mul(M.trs([nx,0.05,nz],[0,Math.PI*0.62,0]),M.rx(-(1-fa*fa)*1.5)),1);if(fa>=1&&!this.thud){this.thud=true;shake=0.35;thud(1);}for(k=0;k<9;k++){pa=clamp((tn-4.03)*1.3,0,1);if(pa>0&&pa<1){var pb=k/9*6.28;R.part(nx+Math.cos(pb)*(1+pa*3),0.4+pa*0.8,nz+Math.sin(pb)*(1+pa*2),0.6+pa*1.4,0.5,0.25,0.12,0.4*(1-pa),k+pa,1);}}}
   e.shBox=[nx,0,nz,9];}else this.thud=false;
  /* sky */
  var s0=R.project([eye[0]+300*0.02,eye[1]+300*0.055,eye[2]+300],1,1)||[2,0],hzp=R.project([at[0]*40,eye[1],eye[2]+(at[2]-eye[2])*40],1,1)||[0,0.5],pan=Math.atan2(-(at[0]-eye[0]),at[2]-eye[2])/(2*tv),hz=1-hzp[1];
  var flash=Math.exp(-Math.max(0,t-3.0)*3.4)*ss(2.88,3.0,t)*0.35,bar=ss(0,0.5,t);
  var back=function(){var q=R.P.dawn;gl.useProgram(q.p);gl.uniform4f(q.u.uK,asp,t,pan,hz);gl.uniform4f(q.u.uS,s0[0]-0.5,1-s0[1]-hz,flash,1);R.fsq();
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(R.P.flat.p);gl.uniform1i(R.P.flat.u.uA,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cine.heli[Math.floor(t*22)%2]);for(var h=0;h<3;h++){var hw=0.15-h*0.03,hx=1.25-t*(0.145-h*0.014)+h*0.17,hy=1-hz-0.150+h*0.035+Math.sin(t*1.3+h*2)*0.004;gl.uniform4f(R.P.flat.u.uR,hx,hy,hw,hw*0.40*asp);R.fsq();}gl.disable(gl.BLEND);};
  FADE[3]=Math.max(1-ss(0,0.55,t),ss(CINE_LEN-0.75,CINE_LEN-0.05,t));
  R.end({back:back,vig:0.62,glow:0.50,thr:1.0,ca:0.003+flash*0.01,fade:FADE,gain:[1.04,1.0,0.98],lift:[0.010,0.012,0.026]});
 }};
function buildHeli(){
 var gl=R.gl;R.prog('flat',['#version 300 es','precision highp float;uniform vec4 uR;out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);v=p;vec2 q=uR.xy+p*uR.zw;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}'].join('\n'),'#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D uA;void main(){if(v.x>1.||v.y>1.)discard;float a=texture(uA,v).a;o=vec4(vec3(.018,.012,.016)*a,a);}');
 cine.heli=[0,1].map(function(n){var c=document.createElement('canvas');c.width=256;c.height=102;var q=c.getContext('2d');q.fillStyle='#000';q.strokeStyle='#000';q.beginPath();q.moveTo(30,58);q.quadraticCurveTo(34,42,62,36);q.lineTo(118,34);q.quadraticCurveTo(136,38,150,46);q.lineTo(228,42);q.lineTo(238,20);q.lineTo(248,20);q.lineTo(244,50);q.lineTo(150,62);q.quadraticCurveTo(128,78,96,78);q.lineTo(52,76);q.quadraticCurveTo(32,72,30,58);q.closePath();q.fill();q.fillRect(86,20,10,16);q.fillRect(82,18,18,6);q.lineWidth=3;q.beginPath();q.moveTo(44,90);q.lineTo(120,90);q.moveTo(62,76);q.lineTo(56,90);q.moveTo(106,76);q.lineTo(110,90);q.stroke();q.globalAlpha=n?0.9:0.55;q.lineWidth=n?3:5;q.beginPath();if(n){q.moveTo(4,14);q.lineTo(178,24);}else{q.moveTo(24,24);q.lineTo(160,13);}q.stroke();q.lineWidth=2;q.beginPath();q.arc(242,24,n?13:9,0,6.3);q.stroke();
  var x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return x;});
}

/*{{jokes}}*/

/* ---------- writing on top ---------- */
var FN="Bahnschrift,'Segoe UI Semibold','Segoe UI',sans-serif";
function txt(t,x,y,px,col,al,sp,w){g.font=(w||600)+' '+px+'px '+FN;try{g.letterSpacing=(sp||0)+'px';}catch(e){}g.textAlign=al||'left';g.textBaseline='alphabetic';g.fillStyle='rgba(0,0,0,0.55)';g.fillText(t,x+(al==='center'&&sp?sp/2:0),y+clamp(px*0.045,1,2.2));g.fillStyle=col;g.fillText(t,x+(al==='center'&&sp?sp/2:0),y);}
function fitPx(t,px,max,sp){g.font='600 '+px+'px '+FN;try{g.letterSpacing=(sp||0)+'px';}catch(e){}var w=g.measureText(t).width;return w>max?px*max/w:px;}
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function panel(x,y,w,h,r,a){g.fillStyle='rgba(9,12,14,'+(a||0.52)+')';rr(x,y,w,h,r);g.fill();}
function ui(){var u=clamp(W*0.062,17,26);return {u:u,sx:10,sy:H-u-10,mx:10+u+6,mw:Math.min(W*0.26,u*4.0),px:W-u-10,gx:W-u*2-24};}
function drawControls(){
 var r=ui(),u=r.u,i,x=r.sx,y=r.sy;
 panel(r.sx-5,r.sy-5,r.mx+r.mw+5-(r.sx-5),u+10,7,0.42);
 var col=muted?'#e0705a':'#dfe6ea';
 g.fillStyle=col;g.fillRect(x+u*0.08,y+u*0.34,u*0.2,u*0.32);g.beginPath();g.moveTo(x+u*0.28,y+u*0.34);g.lineTo(x+u*0.52,y+u*0.14);g.lineTo(x+u*0.52,y+u*0.86);g.lineTo(x+u*0.28,y+u*0.66);g.closePath();g.fill();
 g.strokeStyle=col;g.lineWidth=Math.max(1.4,u*0.08);g.lineCap='round';
 if(muted){g.beginPath();g.moveTo(x+u*0.62,y+u*0.36);g.lineTo(x+u*0.92,y+u*0.66);g.moveTo(x+u*0.92,y+u*0.36);g.lineTo(x+u*0.62,y+u*0.66);g.stroke();}
 else{if(vol>0){g.beginPath();g.arc(x+u*0.52,y+u*0.5,u*0.18,-0.8,0.8);g.stroke();}if(vol>40){g.beginPath();g.arc(x+u*0.52,y+u*0.5,u*0.34,-0.8,0.8);g.stroke();}}
 var n=10,gp=2,bw=(r.mw-(n-1)*gp)/n;
 for(i=0;i<n;i++){var bh=u*(0.28+0.62*i/(n-1)),on=!muted&&vol>i*100/n+0.5;g.fillStyle=on?'rgba(255,196,90,0.95)':'rgba(255,255,255,0.18)';g.fillRect(r.mx+i*(bw+gp),y+u*0.95-bh,bw,bh);}
 if(mode==='play'){
  g.globalAlpha=hudA;panel(r.px-5,r.sy-5,u+10,u+10,7,0.42);g.fillStyle='#dfe6ea';var px=r.px;
  if(paused){g.beginPath();g.moveTo(px+u*0.28,y+u*0.18);g.lineTo(px+u*0.82,y+u*0.5);g.lineTo(px+u*0.28,y+u*0.82);g.closePath();g.fill();}
  else{g.fillRect(px+u*0.24,y+u*0.2,u*0.18,u*0.6);g.fillRect(px+u*0.58,y+u*0.2,u*0.18,u*0.6);}
  /* smoke grenades: click or press E */
  panel(r.gx-5-u*0.9,r.sy-5,u*1.9+10,u+10,7,smoke>0&&gap<0.6?0.75:0.42);for(i=0;i<3;i++){var gx=r.gx-u*0.75+i*u*0.55;g.fillStyle=i<smoke?'#9fb983':'rgba(255,255,255,0.16)';rr(gx,y+u*0.30,u*0.36,u*0.62,2);g.fill();g.fillRect(gx+u*0.10,y+u*0.14,u*0.16,u*0.14);}
  if(smoke>0&&gap<0.6){g.strokeStyle='rgba(190,225,150,'+(0.5+0.5*Math.sin(time*9))+')';g.lineWidth=2;rr(r.gx-5-u*0.9,r.sy-5,u*1.9+10,u+10,7);g.stroke();}
  txt('E',r.gx+u*0.88,y+u*0.74,u*0.42,'#dfe6ea','center');g.globalAlpha=1;
 }
}
function hit(x,y){var r=ui();if(y<r.sy-6)return '';if(x<=r.sx+r.u+3)return 'mute';if(x<=r.mx+r.mw+6)return 'meter';if(x>=r.px-6)return 'pause';if(x>=r.gx-r.u*0.9-6)return 'smoke';return '';}
function coinIcon(x,y,r){g.fillStyle='#f2b63a';g.beginPath();g.arc(x,y,r,0,6.3);g.fill();g.strokeStyle='#9a6a14';g.lineWidth=r*0.22;g.beginPath();g.arc(x,y,r*0.72,0,6.3);g.stroke();}
var shown=0;
function drawHud(fs){
 var i,m=mult();shown+=(score-shown)*0.25;if(Math.abs(score-shown)<1||score<shown)shown=score;
 var sc=String(Math.floor(shown));txt(sc,12,fs*2.15,fs*2.0,'#ffffff','left',0.5,700);txt('BEST '+Math.max(best,Math.floor(score)),13,fs*3.15,fs*0.72,'rgba(223,230,234,0.75)','left',1);
 coinIcon(W-14-fs*0.1,fs*1.45,fs*0.52);txt(String(coins),W-20-fs*0.75,fs*1.85,fs*1.25,'#ffd98a','right',0.3,700);
 txt(Math.floor(dist*8)+' m',W-12,fs*2.95,fs*0.78,'rgba(223,230,234,0.75)','right',0.5);
 if(mode!=='play')return;
 if(m>1){var pu=1+0.06*Math.sin(time*10),cw=fs*2.6;txt('x'+m,12,fs*5.1,fs*1.7*pu,'#ffc23a','left',0,700);g.fillStyle='rgba(255,255,255,0.18)';g.fillRect(13,fs*5.45,cw,3);g.fillStyle='#ffc23a';g.fillRect(13,fs*5.45,cw*clamp(comboT/4.5,0,1),3);}
 var y=fs*3.8,keys=['jeep','magnet','sneakers','shield','x2'];
 for(i=0;i<keys.length;i++){var k=keys[i];if(pw[k]<=0)continue;var Pk=PW[k],w=fs*5.4;var nm={jeep:'JEEP',magnet:'MAGNET',sneakers:'BOOTS',shield:'PLATE',x2:'2X'}[k];txt(nm,W-12,y+fs*0.62,fs*0.68,Pk.c,'right',0.8);g.fillStyle='rgba(255,255,255,0.18)';g.fillRect(W-12-w,y+fs*0.85,w,3);g.fillStyle=Pk.c;g.fillRect(W-12-w*clamp(pw[k]/Pk.dur,0,1),y+fs*0.85,w*clamp(pw[k]/Pk.dur,0,1),3);y+=fs*1.55;}
 if(gap<0.9){var bw=W*0.42,cl=gap/0.9;txt(gap<0.4?'NIVE IS RIGHT BEHIND YOU':'NIVE IS CHASING YOU',W/2,H-ui().u-34,fs*0.80,gap<0.4?'#ff7a5e':'#ffc9a0','center',1);g.fillStyle='rgba(0,0,0,0.5)';rr(W/2-bw/2,H-ui().u-27,bw,5,2.5);g.fill();g.fillStyle=gap<0.4?'#ff5a3e':'#ffab54';rr(W/2-bw/2,H-ui().u-27,Math.max(5,bw*(1-cl)),5,2.5);g.fill();}
}
function drawGoals(x,y,w,fs){for(var i=0;i<goals.length;i++){var q=goals[i];if(!q)continue;var d=clamp(((stat[q.k]||0)-q.from)/q.n,0,1),yy=y+i*fs*2.0;txt(q.t,x,yy,fs*0.9,d>=1?'#9be564':'#e6ebee','left',0.2);txt(Math.min(q.n,Math.floor((stat[q.k]||0)-q.from))+'/'+q.n,x+w,yy,fs*0.8,'rgba(223,230,234,0.7)','right');g.fillStyle='rgba(255,255,255,0.15)';g.fillRect(x,yy+fs*0.45,w,3);g.fillStyle=d>=1?'#9be564':'#ffc23a';g.fillRect(x,yy+fs*0.45,w*d,3);}}
function key(x,y,t,fs){g.font='600 '+fs+'px '+FN;try{g.letterSpacing='0px';}catch(e){}var w=Math.max(fs*1.5,g.measureText(t).width+fs*0.8);g.strokeStyle='rgba(255,255,255,0.45)';g.lineWidth=1;rr(x+0.5,y-fs*1.1+0.5,w,fs*1.5,3);g.stroke();g.fillStyle='rgba(0,0,0,0.35)';g.fill();txt(t,x+w/2,y,fs,'#ffffff','center');return w;}
function title(k){
 k=k===undefined?1:k;g.globalAlpha=k;var a=ss(0.3,1.6,sceneT)*k,y=H*0.105,t1='RUN AWAY',t2='FROM NIVE',px=fitPx(t2,W*0.155,W*0.80,W*0.006);
 var gr=g.createLinearGradient(0,0,0,H*0.36);gr.addColorStop(0,'rgba(3,6,10,0.72)');gr.addColorStop(1,'rgba(3,6,10,0)');g.fillStyle=gr;g.fillRect(0,0,W,H*0.36);gr=g.createLinearGradient(0,H*0.72,0,H);gr.addColorStop(0,'rgba(3,6,10,0)');gr.addColorStop(1,'rgba(3,6,10,0.82)');g.fillStyle=gr;g.fillRect(0,H*0.72,W,H*0.28);
 g.globalAlpha=a;txt(t1,W/2,y,px*0.62,'rgba(255,255,255,0.88)','center',px*0.16,600);txt(t2,W/2,y+px*0.92,px,'#ffffff','center',W*0.006,700);
 var lw=W*0.30*a;g.fillStyle='rgba(255,170,80,0.9)';g.fillRect(W/2-lw/2,y+px*1.13,lw,2);
 if(best>0){var fs=Math.max(10,W*0.034);txt('HIGH SCORE  '+best+'   '+rank(best),W/2,y+px*1.13+fs*1.75,fs,'rgba(255,214,160,0.95)','center',1);}
 var b=0.62+0.38*Math.sin(time*2.6),f2=Math.max(11,W*0.044),yb=H-ui().u-10-f2*4.0;g.globalAlpha=a*b;txt('PRESS ANY KEY',W/2,yb,f2*1.15,'#ffffff','center',f2*0.22,600);g.globalAlpha=a;
 var ks=Math.max(8.5,W*0.0275),rows=[[['A','D'],'move'],[['W'],'jump'],[['S'],'slide'],[['E'],'smoke']],tot=0,i,j;
 function rowW(r){var w=0;g.font='600 '+ks+'px '+FN;r[0].forEach(function(k){w+=ks*1.5+3;});return w+g.measureText(r[1]).width+ks*0.5;}
 for(i=0;i<4;i++)tot+=rowW(rows[i])+(i?ks*1.1:0);var x=W/2-tot/2;for(i=0;i<4;i++){for(j=0;j<rows[i][0].length;j++)x+=key(x,yb+f2*2.0,rows[i][0][j],ks)+3;txt(rows[i][1],x+ks*0.3,yb+f2*2.0,ks,'rgba(230,236,240,0.85)','left');x+=g.measureText(rows[i][1]).width+ks*1.6;}
 g.globalAlpha=1;
}
function cineText(){
 var t=cineT,b=ss(0,0.7,t)*H*0.085,o=1-ss(CINE_LEN-1.0,CINE_LEN-0.4,t);g.fillStyle='#000';g.fillRect(0,0,W,b);g.fillRect(0,H-b,W,b);
 var a=ss(3.2,3.9,t)*o,y=H*0.215;
 if(a>0){var s=Math.max(11,W*0.042);g.globalAlpha=a;txt('NEW HIGH SCORE',W/2,y-W*0.115,fitPx('NEW HIGH SCORE',s,W*0.8,s*mix(0.9,0.42,ss(3.2,4.6,t))),'#ffe2bd','center',s*mix(0.9,0.42,ss(3.2,4.6,t)),600);
  var n=Math.floor(best*(1-Math.pow(1-ss(3.4,5.2,t),3))),px=Math.min(W*0.235,W*0.8/(String(best).length*0.56));txt(String(n),W/2,y+px*0.50,px,'#ffffff','center',0,700);
  var lw=W*0.34*ss(3.6,4.6,t);g.fillStyle='rgba(255,170,80,0.95)';g.fillRect(W/2-lw/2,y+px*0.70,lw,2);
  g.globalAlpha=a*ss(4.7,5.3,t);var sub=(prevBest>0?'PREVIOUS  '+prevBest+'     ':'')+rank(best);txt(sub,W/2,y+px*0.70+W*0.066,Math.max(10,W*0.036),'rgba(255,226,194,0.95)','center',1.5);g.globalAlpha=1;}
 if(t<2.6&&t>0.9){g.globalAlpha=0.55*(1-ss(2.0,2.6,t));txt('any key to skip',W/2,H-b*0.38,Math.max(9,W*0.028),'#ffffff','center',1);g.globalAlpha=1;}
}
var hudA=1;
function drawTop(){
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 var fs=clamp(W*0.043,11,20),i;
 if(noGl){txt('3D graphics are not available here',W/2,H*0.45,fitPx('3D graphics are not available here',fs,W*0.9),'#fff','center');txt('Turn on hardware acceleration / update the graphics driver',W/2,H*0.45+fs*1.8,fitPx('Turn on hardware acceleration / update the graphics driver',fs*0.8,W*0.92),'#aab','center');return;}
 if(!ready){txt('LOADING',W/2,H*0.5,fs,'rgba(255,255,255,0.8)','center',4);g.fillStyle='rgba(255,255,255,0.15)';g.fillRect(W*0.3,H*0.5+10,W*0.4,2);g.fillStyle='#ffab54';g.fillRect(W*0.3,H*0.5+10,W*0.4*loadP,2);return;}
 if(mode==='cine'){cineText();return;}
 if(mode==='title'){title();drawControls();return;}
 if(mode==='play'){
  if(introT<0.5)title(1-ss(0.05,0.45,introT));
  hudA=introT<INTRO?ss(1.0,1.8,introT):1;g.save();g.globalAlpha=hudA;g.translate(0,(hudA-1)*fs*4);
  var gr=g.createLinearGradient(0,0,0,fs*4.6);gr.addColorStop(0,'rgba(3,6,10,0.55)');gr.addColorStop(1,'rgba(3,6,10,0)');g.fillStyle=gr;g.fillRect(0,0,W,fs*4.6);drawHud(fs);g.restore();
  var my=H*0.30;for(i=msgs.length-1;i>=0;i--){var m=msgs[i],mf=fitPx(m.t,clamp(W*0.064,14,28),W*0.86,1.5),in2=ss(0,0.14,1.3-m.life);g.globalAlpha=clamp(m.life*2.2,0,1)*in2*(i===msgs.length-1?1:0.6);txt(m.t,W/2,my+(1-in2)*10,mf*(1+0.25*(1-in2)),m.c,'center',1.5,700);g.globalAlpha=1;my+=mf*1.3;}
  for(i=0;i<goals.length;i++)if(goals[i].flash>0){g.globalAlpha=clamp(goals[i].flash*2,0,1);txt(goals[i].t,W/2,H*0.24,fs*0.95,'#9be564','center',0.5);g.globalAlpha=1;break;}
 }
 if(mode==='over'){
  var t=time-overAt,a=ss(0.5,1.0,t),qs=Math.min(quake,1.2)*fs*0.9;g.save();g.translate((Math.random()-0.5)*qs,(Math.random()-0.5)*qs);g.globalAlpha=a;gr=g.createLinearGradient(0,0,0,H*0.42);gr.addColorStop(0,'rgba(3,5,8,0.70)');gr.addColorStop(1,'rgba(3,5,8,0)');g.fillStyle=gr;g.fillRect(0,0,W,H*0.42);
  txt('NIVE GOT YOU',W/2,H*0.085,fitPx('NIVE GOT YOU',W*0.075,W*0.8,3),'#ff8a6a','center',3,700);var sp=W*0.17;txt(String(Math.floor(score)),W/2,H*0.085+sp*1.0,sp,'#ffffff','center',0,700);
  txt(newBest?'NEW HIGH SCORE':'BEST '+best+'   '+rank(Math.floor(score)),W/2,H*0.085+sp*1.42,fs*0.95,newBest?'#ffc23a':'rgba(230,236,240,0.85)','center',1.2);
  if(!newBest){txt(Math.floor(dist*8)+' m    '+coins+' coins    combo x'+comboMax,W/2,H*0.085+sp*1.42+fs*1.5,fs*0.82,'rgba(230,236,240,0.75)','center',0.5);
   if(t>0.9){var yb=H-ui().u-fs*2.4;gr=g.createLinearGradient(0,H*0.78,0,H);gr.addColorStop(0,'rgba(3,5,8,0)');gr.addColorStop(1,'rgba(3,5,8,0.8)');g.fillStyle=gr;g.fillRect(0,H*0.78,W,H*0.22);txt('SPACE  run again      C  menu',W/2,yb,fs*0.95,'#ffffff','center',0.8);}}
  g.globalAlpha=1;g.restore();
 }
 else if(countdown>0){g.fillStyle='rgba(4,7,10,0.25)';g.fillRect(0,0,W,H);txt(String(Math.min(3,Math.ceil(countdown/0.4))),W/2,H*0.52,W*0.28,'#ffffff','center',0,700);}
 else if(paused){g.fillStyle='rgba(4,7,10,0.62)';g.fillRect(0,0,W,H);txt('PAUSED',W/2,H*0.34,W*0.10,'#ffffff','center',4,700);txt('press any key',W/2,H*0.34+fs*1.8,fs*0.95,'rgba(230,236,240,0.8)','center',1);txt('GOALS',W*0.14,H*0.52,fs*0.8,'#ffab54','left',2);drawGoals(W*0.14,H*0.52+fs*1.9,W*0.72,fs);}
 if(mode!=='over'||!newBest)drawControls();
}
function draw(dt){
 if(ready&&!noGl){if(mode==='cine')cine.draw();else drawRun(dt);}
 drawTop();
}

/* ---------- input ---------- */
function act(code,key){
 var c=code||'',k=(key||'').toLowerCase();
 if(c==='ArrowLeft'||c==='KeyA'||k==='arrowleft'||k==='a')return 'L';
 if(c==='ArrowRight'||c==='KeyD'||k==='arrowright'||k==='d')return 'R';
 if(c==='ArrowUp'||c==='KeyW'||k==='arrowup'||k==='w')return 'U';
 if(c==='ArrowDown'||c==='KeyS'||k==='arrowdown'||k==='s')return 'D';
 if(c==='Space'||k===' ')return 'SP';
 if(c==='Enter'||k==='enter')return 'EN';
 if(c==='KeyP'||k==='p')return 'P';
 if(c==='KeyM'||k==='m')return 'M';
 if(c==='KeyE'||k==='e'||c==='KeyF'||k==='f')return 'E';
 if(c==='KeyC'||k==='c')return 'C';
 if(k==='-'||k==='_')return 'VD';
 if(k==='='||k==='+')return 'VU';
 return '';
}
function jump(){if(pw.jeep>0)return;if(pos<=supH+0.02){vel=(pw.sneakers>0?V0*1.45:V0)*tempo;slide=0;hiss(0.16,0.12,500,1400);}}
function pauseGame(){if(mode!=='play'||(paused&&countdown<=0))return;paused=true;countdown=0;if(ac)ac.suspend();dirty=true;}
function resumeGame(){if(!paused||countdown>0)return;countdown=1.2;dirty=true;}
addEventListener('keydown',function(e){
 var a=act(e.code,e.key);
 if(a)e.preventDefault();
 if(a==='M'){if(!e.repeat)toggleMute();return;}
 if(a==='VD'){setVol(vol-10,true);return;}
 if(a==='VU'){setVol(vol+10,true);return;}
 unlock();var plain=!e.repeat&&e.key!=='Tab'&&e.key!=='Shift'&&e.key!=='Control'&&e.key!=='Alt';
 if(!ready||noGl)return;
 if(mode==='title'){if(plain)begin();return;}
 if(mode==='cine'){if(plain&&cineT>0.8)toTitle();return;}
 if(mode==='over'){if(newBest&&time-overAt>1.4&&(a==='SP'||a==='EN'))S.skip=true;if(time-overAt>0.6&&!newBest){if(a==='SP'||a==='EN'){reset();voiceCue();}else if(a==='C'&&!e.repeat)toTitle();}return;}
 if(paused){if(!e.repeat)resumeGame();return;}
 if(e.repeat)return;
 if(a==='L'){if(lane>0){prevLane=lane;lane--;hiss(0.10,0.06,700,1500);}}
 else if(a==='R'){if(lane<2){prevLane=lane;lane++;hiss(0.10,0.06,700,1500);}}
 else if(a==='U'||a==='SP')jump();
 else if(a==='D'){if(pw.jeep<=0){if(pos>supH+0.02)vel=-9*tempo;else{slide=0.6/tempo;hiss(0.4,0.14,900,300);}}}
 else if(a==='E')popSmoke();
 else if(a==='P')pauseGame();
});
addEventListener('blur',function(){dragging=false;pauseGame();});
/* the tablet was minimized: wait right here, without a sound */
document.addEventListener('visibilitychange',function(){if(document.hidden){pauseGame();if(ac)ac.suspend();}else{if(ac&&!paused)ac.resume();dirty=true;}});
var dragging=false;
function setFromX(x){var r=ui();setVol(Math.round((x-r.mx)/r.mw*20)*5,false);}
cv.addEventListener('mousedown',function(e){
 e.preventDefault();window.focus();cv.focus();unlock();if(!ready||noGl)return;
 if(mode==='cine'){if(cineT>0.8)toTitle();return;}
 var h=hit(e.offsetX,e.offsetY);
 if(h==='mute'){toggleMute();return;}
 if(h==='meter'){dragging=true;setFromX(e.offsetX);return;}
 if(h==='pause'&&mode==='play'){if(paused)resumeGame();else pauseGame();return;}
 if(h==='smoke'&&mode==='play'&&!paused){popSmoke();return;}
 if(mode==='title')begin();else if(paused)resumeGame();
});
addEventListener('mousemove',function(e){if(dragging)setFromX(e.offsetX);cv.style.cursor=hit(e.offsetX,e.offsetY)?'pointer':'default';});
addEventListener('mouseup',function(){if(dragging){dragging=false;post('vol:'+vol);}});
cv.addEventListener('wheel',function(e){e.preventDefault();setVol(vol+(e.deltaY<0?5:-5),true);},{passive:false});

/* ---------- what the app tells the page ---------- */
window.__rrBest=function(n){best=n;};
window.__rrConfig=function(c){if(typeof c.volume==='number')vol=clamp(c.volume,0,100);muted=!!c.muted;if(c.best>best)best=c.best;applyVol();dirty=true;};
window.__rrSound=function(name,b64){raw[name]=b64;decode(name);};
window.__rrSong=function(b64,more){songMore=!!more;if(!songN){songN=1;raw.music=b64;decode('music');if(songMore)post('song:1');}else songNext=b64;};

/* ---------- developer test hooks ---------- */
window.__rr=function(){return JSON.stringify({mode:mode,lane:lane,pos:Math.round(pos*100)/100,air:pos>supH+0.02,slide:slide>0,score:Math.floor(score),coins:coins,gap:Math.round(gap*100)/100,stumble:stumble>0,paused:paused,items:items.length,scn:scn.length,tunnel:tun>0.5,w:W,h:H,magnet:pw.magnet>0,sneakers:pw.sneakers>0,shield:pw.shield>0,x2:pw.x2>0,jeep:pw.jeep>0,smoke:smoke,combo:mult(),nv:Math.round(nvA*10)/10,ready:ready,vol:vol,muted:muted,best:best,countdown:countdown>0});};
window.__rrAudio=function(){var p={},k;for(k in snd)p[k]=snd[k].want;return JSON.stringify({state:ac?ac.state:'none',loaded:Object.keys(buf).sort(),playing:p,voice:snd.voice?voiceN:0,vol:vol,muted:muted,master:master?Math.round(master.gain.value*100)/100:-1,t:ac?Math.round(ac.currentTime*100)/100:0});};
window.__rrSpawn=function(t,l,z,len,h,kind){items.push({t:t,lane:l,z:z,len:len!==undefined&&len!==null&&len!==0?len:(t==='ramp'?0.28:t==='train'?0.34:0),h:h||0,kind:kind});};
window.__rrPower=function(k){takePower(k);};
window.__rrGate=function(z,list){addGate(z,list.split(','));};
window.__rrGateStats=function(){var cnt={open:0,train:0,closed:0},bad=0;for(var n=0;n<300;n++){scn=[];items=[];safe=Math.floor(Math.random()*3);spawnGate(1);var st=scn[0].st,o=0;for(var i=0;i<3;i++){cnt[st[i]]++;if(st[i]==='open')o++;}if(o<1)bad++;}scn=[];items=[];return JSON.stringify({cnt:cnt,bad:bad});};
window.__rrStep=function(dt){update(dt);dirty=true;};
window.__rrStart=function(){reset();fadeIn=0;};
window.__rrClear=function(){items=[];scn=scn.filter(function(e){return e.t!=='gate';});nextZ=99;tubeA=tubeB=0;nextTube=1e9;lastPower=1e9;};
window.__rrFreeze=function(f){frozen=f;dirty=true;};
window.__rrSetGap=function(v){gap=v;};
window.__rrSetDist=function(v){dist=v;dirty=true;};
window.__rrTube=function(a,b){tubeA=a;tubeB=b;};
window.__rrMenu=function(c,t){if(mode!=='title')toTitle();menu.clip=c||'';menu.t=t||0;menu.wait=99;sceneT=9;fadeIn=0;dirty=true;};
window.__rrCam=function(){return drawRun.cam;};
window.__rrSongs=function(){return songN+(snd.music?' playing':' silent');};
window.__rrStomp=function(){return {n:S.n,ph:S.ph,u:S.u,h:S.h,since:S.since,q:quake,r:S.r,d:S.d};};window.__rrRum=function(){return (bus?"sounds on":"no sounds")+(rum?", rumbling":", quiet");};window.__rrBoom=function(){return [BOOM,RUB].map(function(b){var m=0,e=0;for(var i=0;i<b.length;i++){m=Math.max(m,Math.abs(b[i]));e+=b[i]*b[i];}return [b.length,m,Math.sqrt(e/b.length)];});};
window.__rrJoke=function(k){if(k==='fall'){update.pg=0.5;gap=1;startTumble();}else if(k==='sneak'){sneak.t=0;sneak.ph='';}else startEv(k);return ev?ev.k:k;};window.__rrSneak=function(){return sneak;};window.__rrSilly=function(){return {fly:fly.length,ev:ev&&ev.k,evt:ev?ev.t:0,tumble:tumble&&tumble.t,evIn:evIn,over:time-overAt};};
window.__rrT=function(){return cineT;};
window.__rrIntro=function(){return mode==='play'?introT:-1;};
window.__rrSetRun=function(t){runT=t;tier=4;};
window.__rrSpeed=function(){return JSON.stringify({speed:speed,hard:hard,tempo:tempo,runT:runT,dist:dist});};
window.__rrLook=function(){return {laneX:laneX,lane:lane,pos:pos,supH:supH,slide:slide,mode:mode,speed:speed,tempo:tempo,items:items,scn:scn,dist:dist,gap:gap,tube:[tubeA,tubeB]};};
window.__rrKinds=function(n){var c={},runs=0;for(var q=0;q<n;q++){reset();var j=0;for(dist=0;dist<180;dist+=0.5){nextZ-=0.5;while(nextZ<Z0)spawnRow();for(var i=0;i<items.length;i++)if(items[i].t==='power'&&!items[i].seen){items[i].seen=1;c[items[i].kind]=(c[items[i].kind]||0)+1;if(items[i].kind==='jeep')j=1;}for(i=items.length-1;i>=0;i--){items[i].z-=0.5;if(items[i].z<-1)items.splice(i,1);}}runs+=j;}c.runsWithJeep=runs;return JSON.stringify(c);};
window.__rrCine=function(t,s){if(s!==undefined){best=s;prevBest=Math.floor(s*0.8);}mode='cine';cineT=t||0;dirty=true;return 'ok';};
window.__rrDraws=0;window.__rrStats=function(){return JSON.stringify({q:R.q,scale:R.scale,gpu:R.gpu,draws:R.stats.draws,tris:R.stats.tris,parts:R.stats.parts,ms:Math.round(avg*10)/10,load:loadMs});};
window.__rrUi=function(){return JSON.stringify(ui());};

/* ---------- the clock. Quality steps down by itself if this computer cannot keep up ---------- */
var lastT=0,avg=16,slowN=0,acc=0;
function auto(ms){avg+=(ms-avg)*0.05;if(mode==='title'&&sceneT<2)return;if(avg>24)slowN++;else slowN=Math.max(0,slowN-2);if(slowN>50){slowN=0;avg=17;if(R.scale>0.8)R.scale=0.8;else if(R.q>1)R.q=1;else if(R.scale>0.62)R.scale=0.62;else if(R.q>0)R.q=0;R.size(cv3.width,cv3.height);}}
function loop(ts){
 requestAnimationFrame(loop);
 var raw=lastT?ts-lastT:16;
 /* the menu only needs half the frames while you are busy in the other window */
 if(lastT&&mode==='title'&&!document.hasFocus()&&raw<30&&!frozen)return;
 lastT=ts;var dt=Math.min(0.05,raw/1000);
 if(ready&&!frozen)update(dt);
 syncAudio();
 if(dirty||countdown>0||msgs.length||mode==='over'||mode==='title'||mode==='cine'||(mode==='play'&&!paused)){if(!frozen&&raw<200&&(document.hasFocus()||mode!=='title'))auto(raw);draw(frozen?0.016:dt);dirty=false;window.__rrDraws++;}
}
/* draw every model and every kind of writing once behind the loading screen: the first time costs the graphics driver up to a
   fifth of a second each, and that must not happen in the middle of a run */
function warmWorld(){
 var k,o=[null,SHT,TWO,SH],i;dayEnv(0);R.env.lights=stationLights(1,0);R.env.shBox=[0,0,13,26];R.env.bend=[0.00042,0,14];R.time=0;
 [0,1].forEach(function(nv){R.begin({eye:[0,7.7,-11.2],at:[0,3.2,13],up:[0,1,0],fov:0.94,near:0.4,far:900});
  for(k in G)for(i=0;i<4;i++)R.draw(G[k],M.trs([0,0,20],[0,0,0],0.02),o[i]);R.draw(G.ground,M.trs([0,0,20],[0,0,0],0.02),{hole:[0,20,0.1]});JP.draw(M.trs([0,0,20],[0,0,0],0.1),SH,0,0);
  SO.pose(HOLD,solB,M.trs([0,0,20],[0,0,0],0.1));R.draw(sol,null,{bones:solB,shadow:true});R.draw(sol,null,{bones:solB,shadow:true,tint:[0.3,0.5,0.9,0.2]});SO.pose(SO.run(0,1),nivB,M.trs([1,0,20],[0,0,0],0.1));R.draw(nive,null,{bones:nivB,shadow:true});
  R.draw(G.ring,M.trs([0,1,20],[0,0,0],0.1),{tint:[1,1,1,0.5]});R.part(0,1,20,0.5,1,1,1,0.5,0,0);R.part(0,1,20,0.5,0.1,0.1,0.1,0.5,0,1);R.end({nv:nv,vig:0.6,glow:0.6,thr:0.9,ca:0.004,fade:[0,0,0,0],gain:[1,1,1]});});
}
var warmC=null;
/* what is written on the page only really gets drawn once somebody looks at it */
function flushText(){if(!warmC){warmC=document.createElement('canvas');warmC.width=warmC.height=8;warmC=warmC.getContext('2d',{willReadFrequently:true});}warmC.drawImage(cv,0,0,8,8);warmC.getImageData(0,0,1,1);}
function warmText(){
 var was=ready,b=best;ready=true;reset();gap=0.5;score=1234567890;coins=1234567890;combo=9;comboT=3;for(var k in pw)pw[k]=1;['FASTER','CLOSE CALL','TRIPPED'].forEach(function(t){msg(t,'#ffc27a');});msgs.forEach(function(m){m.life=0.8;});
 [0.02,0.2,0.3,1.2,1.5,99].forEach(function(t){introT=t;gap=t>2?0.2:0.5;drawTop();flushText();});
 for(k in pw)pw[k]=0;msgs=[];combo=0;gap=1;[1.3,1.6,99].forEach(function(t){introT=t;drawTop();flushText();});
 paused=true;drawTop();flushText();countdown=1;drawTop();flushText();toTitle();best=Math.max(b,1);sceneT=1;drawTop();flushText();sceneT=3;drawTop();flushText();best=b;sceneT=0;ready=was;
}
/* make the pictures and models a few at a time so the page never locks up */
var loadP=0,loadMs=0;
function start(){
 var t0=performance.now();
 try{if(!R.init(cv3)){noGl='none';}}catch(e){noGl=String(e.message||e);window.__err.push(noGl);}
 fit();actx();requestAnimationFrame(loop);cv.focus();if(noGl)return;
 cv3.addEventListener('webglcontextlost',function(e){e.preventDefault();noGl='lost';dirty=true;});
 var list,steps=[function(){list=TX.all();R.textures(list,TX.S);list=null;},function(){sol=SO.build();},function(){nive=SO.buildChaser();}].concat(WO.build).concat([function(){JP.build();},function(){cine.init();buildHeli();},warmWorld,function(){cineT=4;if(cine.ready())cine.draw();cineT=0;},mkBoom,warmText,R.wait]),n=0;
 function next(){try{steps[n]();}catch(e){noGl=String(e.message||e);window.__err.push(noGl);dirty=true;return;}n++;loadP=n/steps.length;dirty=true;if(n<steps.length)setTimeout(next,0);else{ready=true;loadMs=Math.round(performance.now()-t0);toTitle();}}
 var ph=new Image();ph.onload=ph.onerror=function(){if(ph.naturalWidth)TX.all.photo=ph;setTimeout(next,30);};ph.src=window.NIVE||'data:,';
}
start();
})();
