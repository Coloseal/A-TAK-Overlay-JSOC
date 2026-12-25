/* ROLL CALL - start-up, the frame loop, title screen, settings, and talking to the A-TAK around it */
const APP={exp:false,sv:-1,ss:-1,tries:0,
 post(k,v){try{window.chrome.webview.postMessage(k+':'+Math.round(v));}catch(e){}},
 save(f){const v=(G.ch&7)|(G.cp&7)<<3|(G.tags&32767)<<6|(G.ends&3)<<21|(G.hard?1:0)<<23|(G.top&7)<<24;if(v!==this.sv&&(G.ch||f)){this.sv=v;this.post('rc',v);}},
 load(v){if(!v)return;G.sch=v&7;G.scp=v>>3&7;G.tags=v>>6&32767;G.ends=v>>21&3;G.hard=!!(v>>23&1);G.top=Math.max(1,v>>24&7);},
 saveSet(){const s=G.set,v=(s.sens&31)|(s.bright&31)<<5|(s.shake>0?1:0)<<10|(s.sub?1:0)<<11|(s.inv?1:0)<<12|(s.safe?1:0)<<13|(s.q&3)<<14|1<<16;if(v!==this.ss){this.ss=v;this.post('rs',v);}this.apply();},
 loadSet(v){if(!(v>>16&1))return;const s=G.set;s.sens=v&31;s.bright=v>>5&31;s.shake=v>>10&1;s.sub=!!(v>>11&1);s.inv=!!(v>>12&1);s.safe=!!(v>>13&1);s.q=v>>14&3;this.ss=v;this.apply();},
 apply(){const s=G.set;IN.sens=Math.pow(1.13,s.sens-10);IN.inv=s.inv;Q.fix=[0,1,.8,.62][s.q];if(Q.fix&&GFX.gl)GFX.scale=Q.fix;SND.volume(s.vol,s.mute);},
 grab(){const c=UI.E?$('#c'):null;c.focus();if(document.pointerLockElement===c)return;this.exp=false;try{const p=c.requestPointerLock({unadjustedMovement:false});if(p&&p.catch)p.catch(()=>{if(APP.tries++<6)setTimeout(()=>{if(G.state==='play')APP.grab();},260);});}catch(e){}},
 free(){this.exp=true;if(document.pointerLockElement)document.exitPointerLock();}
};
window.__rcConfig=o=>{if(o.test){G.test=true;G.god=true;}if(o.volume!==undefined)G.set.vol=o.volume;if(o.muted!==undefined)G.set.mute=!!o.muted;if(o.save!==undefined)APP.load(o.save);if(o.set!==undefined)APP.loadSet(o.set);APP.apply();if(G.state==='title'&&UI.open==='title')MENU.title();};
window.__rcSound=(n,b64)=>SND.add(n,b64);
/* keeps the picture smooth: fewer dots when the card cannot keep up */
const Q={fix:0,t:0,n:0,cool:0,up:0,tick(ms,dt){if(this.fix||G.state==='boot')return;this.t+=ms;this.n++;if(this.n<75)return;const a=this.t/this.n;this.t=this.n=0;this.cool--;const S=[1,.85,.72,.6,.5],i=S.reduce((b,s,k)=>Math.abs(s-GFX.scale)<Math.abs(S[b]-GFX.scale)?k:b,0);if(a>21&&i<S.length-1){GFX.scale=S[i+1];this.cool=16;if(this.up)this.up=-1;}else if(a<17.3&&i>0&&this.cool<=0&&this.up>=0){GFX.scale=S[i-1];this.cool=24;this.up=1;}}};
const MENU={
 title(){UI.scr('title');const c=G.sch>0;UI.buttons('#title .bt',[...(c?[['CONTINUE',()=>{APP.grab();const t=G.sch;G.begin(t,G.scp||0);}]]:[]),['NEW GAME',()=>{APP.grab();G.lives=0;G.sch=0;G.tags=0;G.begin(1,0);}],['CHAPTERS',()=>MENU.chap(),!G.test&&G.top<2],...(G.test?[MENU.god(()=>MENU.title())]:[]),...(G.ends||G.test?[['NIGHTMARE  '+(G.hard?'ON':'OFF'),()=>{G.hard=!G.hard;APP.save(true);MENU.title();}]]:[]),['SETTINGS',()=>MENU.opt('title')]]);let n=0;for(let k=0;k<15;k++)if(G.tags>>k&1)n++;$('#title .ft').textContent=G.ends&&!(n>14)?(G.ends&2?'42 PRESENT':'41 PRESENT, 1 ABSENT')+'    DOG TAGS  '+n+' / 15':n?'DOG TAGS  '+n+' / 15':'Headphones on. Lights off.';},
 god(back){return['GOD MODE  '+(G.god?'ON':'OFF'),()=>{G.god=!G.god;back();}];},
 chap(){const top=G.test?CH.length:G.top;UI.scr('chap');const b=$('#chap .chs');b.textContent='';CH.forEach((C,i)=>{const e=document.createElement('button');e.innerHTML=(i<top?C.name:'- - - -')+'<small>'+(i<top?'CHAPTER '+(i+1):'')+'</small>';e.disabled=i>=top;e.onclick=()=>{APP.grab();G.begin(i+1,0);};b.appendChild(e);});UI.buttons('#chap .bt',[['BACK',()=>MENU.title()]]);},
 pause(){if(G.state!=='play')return;APP.away=false;G.state='pause';SND.hunt(false);if(SND.ac)SND.nap();APP.free();UI.scr('pause');UI.buttons('#pause .bt',[['GO ON',()=>MENU.back()],['LAST CHECKPOINT',()=>{APP.grab();SND.wake();G.begin(G.ch,G.snap.cp,G.snap);}],['SETTINGS',()=>MENU.opt('pause')],...(G.test?[MENU.god(()=>{G.state='play';MENU.pause();}),['SKIP CHAPTER',()=>{APP.away=false;UI.scr(null);APP.grab();SND.wake();G.next();},G.ch>=CH.length]]:[]),['TITLE SCREEN',()=>{SND.wake();G.sch=G.ch;G.scp=G.cp;MENU.home();}]]);},
 back(){APP.away=false;UI.scr(null);SND.wake();G.state='play';if(G.N.on&&G.N.st==='chase')SND.hunt(true);APP.tries=0;APP.grab();},
 opt(from){UI.scr('opt');const s=G.set,R=$('#opt .rows');R.textContent='';const row=(t,el)=>{const d=document.createElement('div');d.className='row';const l=document.createElement('label');l.textContent=t;d.append(l,el);R.appendChild(d);};const sl=(t,k,a,b,f)=>{const i=document.createElement('input');i.type='range';i.min=a;i.max=b;i.value=f?f[0]():s[k];i.oninput=()=>{f?f[1](+i.value):s[k]=+i.value;APP.saveSet();};row(t,i);};const sw=(t,k,N)=>{const e=document.createElement('button');e.className='sw';const up=()=>{e.textContent=N[+s[k]];};up();e.onclick=()=>{s[k]=(+s[k]+1)%N.length;if(N.length===2&&typeof G.set0[k]==='boolean')s[k]=!!s[k];up();SND.play('switch',{v:.3});APP.saveSet();};row(t,e);};
  sl('Mouse speed','sens',0,20);sl('Brightness','bright',0,20);sl('Volume','vol',0,20,[()=>Math.round(s.vol*20),v=>{s.vol=v/20;s.mute=false;APP.post('vol',v*5);}]);sw('Picture quality','q',['Auto','High','Medium','Low']);sw('Subtitles','sub',['Off','On']);sw('Camera shake','shake',['Off','On']);sw('Fewer flashes','safe',['Off','On']);sw('Look up and down','inv',['Normal','Swapped']);UI.buttons('#opt .bt',[['BACK',()=>from==='title'?MENU.title():(G.state='play',MENU.pause())]]);},
 home(){APP.away=false;G.clear();SND.hush(.3);G.state='title';TITLE.open();UI.noCard();UI.black(0);UI.wipe();MENU.title();}
};
G.set0=Object.assign({},G.set);
/* the corridor behind the title: he only moves when the light is gone */
const TITLE={t:0,open(){const L=G.L=new Level({seed:7});L.room('a',-1.5,-40,1.5,3,{s:'corr'});for(let z=-1,i=0;z>-38;z-=5.2,i++)L.lamp('a','tube',0,z,{q:1,bad:0,key:1.4-i*.05});L.wall('locker','a','e',36);L.wall('locker','a','e',35.5,{s:.3});L.wall('radiator','a','w',33);L.wall('bench','a','w',28);L.hang('frame','a','e',30,1.65);L.hang('po2','a','w',36.4,1.5,{w:.6});L.hang('po1','a','w',24,1.55,{w:.6});L.wall('gurney','a','e',22);L.wall('drum','a','w',18);L.dress('a',{k:1.2});L.decal('a','w1','e',38.4,1.75,1.5);L.build();L.power={main:1};this.t=0;this.off=0;this.next=3;this.z=G.ends&1?-9:-30;G.N.reset();G.N.scary=false;G.N.mute=true;G.N.place([0,0,this.z],0);G.N.rig.still=1;SND.env('corr');SND.bed('bed:upper',.6);SND.hear=null;SND.loop('taps','taps',{v:.10,bus:'mus',fade:4,send:.9,lp:1500});GFX.cut();},
 tick(dt){this.t+=dt;const L=G.L,N=G.N;this.next-=dt;if(this.next<=0&&this.off<=0){this.off=rnd.r(.18,.6);this.next=rnd.r(2.6,6.5);SND.play('lampdie',{v:.18});this.z+=rnd.r(3,6);if(this.z>-2.6)this.z=-32;}const was=this.off>0;this.off-=dt;const on=this.off<=0;if(was&&on){N.place([rnd.r(-.35,.35),0,this.z],0);N.rig.still=1;N.rig.sideT=this.z>-9?rnd.r(-.2,.2):0;N.rig.roll=rnd.c(.4)?rnd.r(-.35,.35):0;SND.play('lampon',{v:.12});if(this.z>-8)SND.play('n:in',{v:.35});}
  L.lamps.forEach((l,i)=>{l.force=on?(G.set.safe?1:hash1(Math.floor(this.t*13)+i*7.7)<.05?.15:1):0;});N.look=[0,1.6,2];N.update(dt);const C=VIEW.S.cam;C.p=[.10+Math.sin(this.t*.19)*.10,1.55+Math.sin(this.t*.31)*.02,1.7];C.yaw=-.16+Math.sin(this.t*.13)*.03;C.pitch=.0+Math.sin(this.t*.17)*.012;C.roll=0;C.fov=52*DEG;const F=VIEW.S.flash;F.i=0;F.p=C.p;F.d=[0,0,-1];F.r=[1,0,0];F.u=[0,1,0];F.bc=[0,0,0];L.update(dt,G.time);VIEW.extra.parts=[];VIEW.extra.lights=[];VIEW.extra.glow=[];VIEW.set(L,{skins:[N.skin]});}};
const ENVOF={corr:'corr',room:'small',conc:'corr',hall:'hall',tile:'tile',ward:'corr',wood:'wood',metal:'small',tun:'tun',rock:'tun',duct:'duct'};
function play(dt){const L=G.L,P=G.P,N=G.N,S=VIEW.S,C=CH[G.ch-1];G.tickCo(dt);if(G.L!==L)return;if(C.tick)C.tick(G,dt,L);if(G.L!==L)return;
 VIEW.extra.lights=[];VIEW.extra.glow=[];const parts=VIEW.extra.parts=[];P.update(dt);if(G.N.on){N.update(dt);if(N.lt&&N.lt.i>.01&&V.d2(N.pos,P.p)<26)VIEW.extra.lights.push(N.lt);}for(const d of G.dolls)if(d.on)d.update(dt);for(const h of L.hides)h.tick(dt);for(const d of L.dyn)if(d.tick)d.tick(dt,d);L.update(dt,G.time);
 /* fear comes fast and goes slowly */
 const f=Math.max(P.fearT||0,G.base||0);P.fear=damp(P.fear,f,f>P.fear?2.6:.30,dt);P.fearT=0;G.peekT-=dt;SND.tension(G.calm?0:N.on&&N.st==='chase'?.35:Math.max(G.mood||0,sat((P.fear-.20)/.65)));
 /* small lights that say: look here */
 /* dog tags: a small warm glow, so they can be found in the dark */
 let hn=0;for(const u of L.uses){if(!u.halo||u.off||!VIEW.sees(u.room))continue;const d=V.dist(u.p,P.cam);if(d>15)continue;const k=(.82+.18*Math.sin(G.time*2.2+u.p[0]))*ss(15,9,d);parts.push([u.p[0],u.p[1]+.03,u.p[2],.24,1.9,1.15,.16,.62*k,0,0,0,0],[u.p[0],u.p[1]+.03,u.p[2],.075,4.2,2.7,.5,.85*k,0,0,0,0]);if(hn++<2)VIEW.extra.lights.push({p:[u.p[0],u.p[1]+.16,u.p[2]],r:2.0,c:[1,.62,.12],i:1.5*k,kind:0});}
 for(const u of L.uses){if(!u.glint||u.off||!VIEW.sees(u.room))continue;const d=V.dist(u.p,P.cam);if(d<9&&d>.5){const k=Math.max(0,Math.sin(G.time*1.7+u.p[0]*3+u.p[2]));const a=Math.pow(k,10)*.9*ss(9,5,d);if(a>.01)parts.push([u.p[0],u.p[1]+.05,u.p[2],.020+.018*a,1.1,1.0,.8,a,0,0,0,0]);}}
 if(G.flare)FLARE.tick(dt);for(const d of L.drips){d.t=(d.t===undefined?rnd.r(0,d.e||3):d.t)-dt;if(d.t<=0){d.t=rnd.r(.6,1.5)*(d.e||3);const l=V.dist(d.p,P.cam);if(l<16){const y=L.water?L.water.y:0,h=d.p[1]-y;FX.add(d.p,[0,0,0],{l:Math.sqrt(h/4.9),s:.012,g:-9.8,c:[.16,.18,.17],lit:2,dr:0});const q=[d.p[0],y+.02,d.p[2]];G.run((function*(){yield Math.sqrt(h/4.9);SND.play('drip',{p:q,v:.35,send:1.2});if(L.water)GFX.drop(q[0],q[2],.12,.05);else FX.splash(q,4,.4);})());}}}
 TAB.update(dt,G,S);FX.update(dt,parts);
 const st=P.room.st||'corr';SND.env(P.hide?'small':ENVOF[st]||'corr');buzz(L,P);
 const skins=[];if(N.on)skins.push(N.skin);for(const d of G.dolls)if(d.on)skins.push(d.skin);
 S.near=damp(S.near,P.tl>.3?.0045:.0135,.7,dt);S.wet=P.room.s.wet===undefined?(/tile|tun|rock/.test(st)?.72:.45):P.room.s.wet;S.dust=L.water?.35:1;S.fog=P.room.s.fog||C.fog||.030;
 VIEW.set(L,{skins});}
/* tube lamps hum when you stand under them */
const BZ=new Map();function buzz(L,P){for(const [l,h] of BZ)if(l.lv<.3||V.dist(l.p,P.cam)>8||!L.lamps.includes(l)){h&&h.stop(.1);BZ.delete(l);}for(const l of L.lamps)if(l.buzz&&l.lv>.5&&!BZ.has(l)&&BZ.size<3&&V.dist(l.p,P.cam)<6.5)BZ.set(l,SND.play('buzz',{p:l.p,loop:true,v:.10,fade:.2,send:.2,near:.8,off:rnd()*1.9}));}
/* a flare in the hand: he cannot stand it */
const FLARE={light(){if(G.flare||!(G.flares>0))return;G.flares--;G.flare={t:10,h:SND.play('flare',{loop:true,v:.4,fade:.4}),l:{p:[0,0,0],d:[0,-1,0],r:9,c:[1,.16,.08],i:7,kind:3,co:-1,ci:1,sh:true,key:9,room:null}};SND.play('flare:on',{v:.7});G.noise(G.P.p,9,'flare');G.P.shake(.2);},
 tick(dt){const f=G.flare,P=G.P;f.t-=dt;if(f.t<=0||P.dead){f.h&&f.h.stop(.8);G.flare=null;return;}const c=P.fwd(P.yaw,0),r=[Math.cos(P.yaw),0,Math.sin(P.yaw)];const p=V.add(P.cam,V.add(V.mul(c,.42),V.add(V.mul(r,-.30),[0,-.22,0])));f.l.p=p;f.l.i=6.5*(.8+.2*hash1(Math.floor(G.time*28)))*ss(0,1.2,f.t);VIEW.extra.lights.push(f.l);VIEW.extra.parts.push([p[0],p[1],p[2],.10,5,1.1,.5,.9,0,0,0,0],[p[0],p[1],p[2],.030,9,5,3,1,0,0,0,0]);if(rnd.c(.5))FX.add(p,[rnd.r(-.7,.7),rnd.r(.2,1.4),rnd.r(-.7,.7)],{l:rnd.r(.2,.5),s:.008,g:-6,c:[4,1,.35]});if(G.frame%5===0)FX.add(p,[0,.5,0],{l:2,s:.05,gr:.22,k:1,c:[.16,.035,.03],a:.18});}};
let last=0,raf=0;
function frame(now){raf=requestAnimationFrame(frame);if(window.__bot===2)return;const ms=now-last;last=now;if(ms>400||document.hidden)return;step(ms);}
function step(ms){const dt=G.dt=Math.min(.05,ms/1000);G.frame++;G.time+=dt;const S=VIEW.S;S.time=G.time;S.dt=dt;if(G.state!=="boot")resize();
 if(G.state==='boot'){boot();return;}
 if(G.state==='title'){TITLE.tick(dt);}
 else if(G.state==='card'){if(G.time>G.wake&&G.after){const f=G.after;G.after=null;f();}else if(G.L){play0(dt);}}
 else if(G.state==='play'&&APP.away){APP.away=false;UI.black(0);MENU.pause();}/* minimized before the play began: wait for the player */
 else if(G.state==='play'){play(dt);if(G.fadeT>0){G.fadeT-=dt*.8;UI.black(Math.max(0,G.fadeT));}else if(!G.P.dead)UI.black(G.shut||0);if(IN.was('Escape','KeyP')&&!G.P.dead)MENU.pause();if(IN.was('KeyG')&&!G.P.dead)FLARE.light();}
 else if(G.state==='note'){G.noteT-=dt;if(G.noteT<=0&&IN.was('KeyE','Escape','Mouse0','Space')){UI.closeNote();SND.play('paper',{v:.3});G.state='play';IN.clear();}}
 else if(G.state==='dead'){G.deadT+=dt;const n=Math.floor(G.deadT*46);UI.dead(G.deadText.slice(0,n)+(Math.floor(G.deadT*3)%2?'\u2588':''));if(G.deadT>1.2&&(G.deadT>4.2||IN.was('KeyE','Space','Mouse0','Enter'))){UI.dead(null);G.begin(G.ch,G.snap.cp,G.snap);}}
 else if(G.state==='end'){ENDING.tick(dt);}
 if(G.state==='play'||G.state==='title'||G.state==='note'||(G.state==='end'&&ENDING.draw))draw(dt);
 if(SND.ac&&G.state!=='pause'){SND.update(dt,{p:S.cam.p,f:S.cam.f||[0,0,-1]});}UI.hud(dt);IN.end();Q.tick(ms,dt);}
/* while the chapter's name is up, the first frames are drawn behind it */
function play0(dt){if(!G.pre||G.pre!==G.L){G.pre=G.L;G.preN=0;}if(G.preN++<4){play(dt);draw(dt);}}
function draw(dt){const S=VIEW.S,q=S.post,P=G.P,t=G.state==='title',f=t?.1:P.fear,h=t?0:P.heart;q.exp=mix(.62,2.15,Math.pow(G.set.bright/20,1.15))*1.18*(G.dark||1);q.vig=1+.55*f+.10*h*f;q.ca=1+2.2*f*f+(P.dead&&!t?2:0);q.sat=mix(.88,.62,f);q.grain=.048+.05*f;q.lens=.10+.03*f;G.glitch=damp(G.glitch||0,0,5,dt);q.glitch=G.glitch;q.bloom=.10;q.fade=[0,0,0,0];S.shaky=P.shk>.3?1:0;GFX.render(S);S.cut=false;}
function resize(){const r=Math.min(1.5,window.devicePixelRatio||1),w=Math.max(64,Math.min(1920,Math.round(innerWidth*r))),h=Math.max(64,Math.round(w*innerHeight/Math.max(1,innerWidth)));const c=$('#c');if(c.width!==w||c.height!==h){GFX.size(w,h);GFX.cut();}}
/* ---- starting: a little work each frame, so the tablet never freezes ---- */
const BT={s:0,p:0};function boot(){const bar=v=>{BT.p=Math.max(BT.p,v);$('#load .b i').style.width=(BT.p*100).toFixed(1)+'%';};
 switch(BT.s){
 case 0:if(!GFX.init($('#c'))){$('#load .w').textContent='This needs WebGL 2, which is not available here.';BT.s=99;return;}SND.init();SND.make($('#syn').textContent);BT.im=new Image();BT.im.src=FACE;BT.s=1;break;
 case 1:{const c=GFX.compiled();bar(.18*c);if(c>=1)BT.s=2;break;}
 case 2:{const b=GFX.bakeStep();bar(.18+.42*b);if(b>=1)BT.s=3;break;}
 case 3:if(BT.im.complete&&BT.im.naturalWidth){GFX.setAtlas(AT.build(BT.im));GFX.initParts();TAB.init();bar(.68);BT.s=4;NIVE.load().then(()=>{BT.s=6;},e=>{console.error(e);BT.s=98;});}break;
 case 4:break;
 case 6:G.P=new Player(G);G.N=new Hunter(G);APP.apply();bar(.78);BT.s=7;break;
 case 7:bar(.78+.22*SND.prog);if(SND.prog>=1||(BT.w=(BT.w||0)+1)>1200)BT.s=8;break;
 case 8:$('#load').classList.add('off');G.state='title';TITLE.open();MENU.title();window.__rcReady=true;APP.post('up',1);break;}}
(()=>{const c=$('#c');const code=e=>e.code;addEventListener('keydown',e=>{if(e.repeat){if(['Tab','Space'].includes(e.code)||e.code.startsWith('Arrow'))e.preventDefault();return;}SND.wake();if(G.state!=='boot'&&(['Tab','Space','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ControlLeft','AltLeft','F3','Slash','Quote'].includes(e.code)||G.state==='play'))e.preventDefault();if(e.code==='Escape'&&G.state==='pause'&&UI.open==='pause'){MENU.back();return;}if(e.code==='Escape'&&(UI.open==='opt'||UI.open==='chap')&&G.state==='title'){MENU.title();return;}IN.key(e.code,true);});
 addEventListener('keyup',e=>{IN.key(e.code,false);});addEventListener('blur',()=>{IN.k={};if(G.state==='play'&&!window.__bot)MENU.pause();});
 addEventListener('mousedown',e=>{SND.wake();if(G.state==='play'){if(document.pointerLockElement!==c)APP.grab();IN.drag=true;}if(G.state==='play'||G.state==='note'||G.state==='dead')IN.key('Mouse'+e.button,true);});addEventListener('mouseup',e=>{IN.drag=false;IN.key('Mouse'+e.button,false);});
 addEventListener('mousemove',e=>{if(G.state!=='play')return;if(IN.lock||IN.drag){IN.mx+=clamp(e.movementX,-240,240);IN.my+=clamp(e.movementY,-240,240);}});addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===c;IN.lock=on;if(on){APP.tries=0;}else if(G.state==='play'&&!APP.exp&&!G.P.dead&&!window.__bot)MENU.pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.state==='play')MENU.pause();else if(['card','note','dead'].includes(G.state))APP.away=true;SND.nap();}else if(G.state!=='pause')SND.wake();});
 raf=requestAnimationFrame(t=>{last=t;frame(t);});})();
