/* NIGHT WATCH - one frame after another */
const ENVOF={corr:'corr',room:'small',conc:'corr',hall:'hall',tile:'tile',ward:'corr',wood:'wood',metal:'small',tun:'tun',rock:'tun',duct:'duct'};
const TAN0=VIEW.S.flash.tan;const POST2={};
function play(dt){const L=G.L,P=G.P,N=G.N,S=VIEW.S;G.tickCo(dt);if(G.L!==L||G.state!=='play')return;NW.tick(dt);if(G.L!==L||G.state!=='play')return;S.flash.tan=TAN0;S.flash.c=[1,.93,.80];
 const li=VIEW.extra.lights=[];VIEW.extra.glow=[];const parts=VIEW.extra.parts=[];P.update(dt);if(N.on){N.update(dt);if(N.lt&&N.lt.i>.01&&V.d2(N.pos,P.p)<26)li.push(N.lt);}for(const d of G.dolls)if(d.on)d.update(dt);for(const h of L.hides)h.tick(dt);for(const d of L.dyn)if(d.tick)d.tick(dt,d);L.update(dt,G.time);
 const f=Math.max(P.fearT||0,G.base||0);P.fear=damp(P.fear,f,f>P.fear?2.6:.30,dt);P.fearT=0;G.peekT-=dt;SND.tension(N.on&&N.st==='chase'?.35:Math.max(NW.near||NW.inside?.55:0,sat((P.fear-.20)/.65)));
 NW.bulbs(parts,li);if(NW.flash>0&&!NW.cam)CAMUI.noise(NW.flash);FX.update(dt,parts);const st=P.room.st||'corr';SND.env(P.hide?'small':ENVOF[st]||'corr');buzz(L,P);
 const skins=[];if(N.on)skins.push(N.skin);for(const d of G.dolls)if(d.on)skins.push(d.skin);
 S.near=damp(S.near,P.tl>.3?.0045:.0135,.7,dt);S.wet=/tile/.test(st)?.72:.45;S.dust=1;S.fog=.034;
 /* the monitors: one of them is brought up to date every third frame */
 const real=S.cam,fl=S.flash,near=S.near,look=NW.live&&!NW.cam&&!P.dead&&P.room.id==='post'&&Math.cos(P.yaw)>-.25&&!P.hide;const me=BASE.me;for(const g of BASE.scr)if(g){const k=NW.live?1.15+.12*Math.sin(G.time*50+g.m[12]*9):0;g.e=[k*.96,k*1.04,k*.98];}
 const body=()=>{me.hide=!!P.hide||!!P.hm;if(!me.hide)me.m=M4.trs([P.p[0],0,P.p[2]],-P.yaw);};
 if(look&&G.frame%3===0){const i=NW.feedI=NW.feedI%9+1;const c2={p:[0,0,0],yaw:0,pitch:0,roll:0,fov:1},f2=Object.assign({},fl),q=S.post,pp=S.parts,xl=VIEW.extra.lights;S.cam=c2;S.flash=f2;S.near=.02;NW.aim(i,S);if(i===9)body();VIEW.extra.parts=[];VIEW.extra.lights=xl.filter(l=>l===N.lt);VIEW.set(L,{skins});S.post=Object.assign(POST2,q,{exp:1.9,sat:.05,grain:.10,vig:1.3,ca:1,lens:.16,bloom:.05,glitch:hash1(Math.floor(G.time*3)+i)<.06?.5:.03,fade:[0,0,0,0]});GFX.feed(S,i-1);S.cam=real;S.flash=fl;S.post=q;S.near=near;VIEW.extra.parts=parts;VIEW.extra.lights=xl;me.hide=true;S.fog=.034;S.dust=1;}
 if(NW.cam){NW.aim(NW.cam,S);S.near=.02;if(NW.cam===9)body();else me.hide=true;VIEW.extra.lights=li.filter(l=>l===N.lt||NW.cam===9);if(NW.cam!==9)VIEW.extra.parts=[];}else me.hide=true;
 VIEW.set(L,{skins});}
const BZ=new Map();function buzz(L,P){for(const [l,h] of BZ)if(l.lv<.3||V.dist(l.p,P.cam)>8||!L.lamps.includes(l)){h&&h.stop(.1);BZ.delete(l);}for(const l of L.lamps)if(l.buzz&&l.lv>.5&&!BZ.has(l)&&BZ.size<3&&V.dist(l.p,P.cam)<6.5)BZ.set(l,SND.play('buzz',{p:l.p,loop:true,v:.10,fade:.2,send:.2,near:.8,off:rnd()*1.9}));}
let last=0,raf=0;
function frame(now){raf=requestAnimationFrame(frame);if(window.__bot===2)return;const ms=now-last;last=now;if(ms>400||document.hidden)return;step(ms);}
function step(ms){const dt=G.dt=Math.min(.05,ms/1000);G.frame++;G.time+=dt;const S=VIEW.S;S.time=G.time;S.dt=dt;if(G.state!=='boot')resize();
 if(G.state==='boot'){boot();return;}
 if(G.state==='title')TITLE.tick(dt);
 else if(G.state==='card'){if(G.time>G.wake&&G.after){const f=G.after;G.after=null;f();}else if(G.L)play0(dt);}
 else if(G.state==='play'&&APP.away){APP.away=false;UI.black(0);MENU.pause();}
 else if(G.state==='play'){play(dt);if(G.state==='play'){if(G.fadeT>0){G.fadeT-=dt*.8;UI.black(Math.max(0,G.fadeT));}else if(!G.P.dead)UI.black(G.shut||0);if(IN.was('Escape','KeyP')&&!G.P.dead)MENU.pause();}}
 else if(G.state==='dead'){G.deadT+=dt;const n=Math.floor(G.deadT*52);UI.dead(G.deadText.slice(0,n)+(Math.floor(G.deadT*3)%2?'\u2588':''));if(G.deadT>1.2&&(G.deadT>5.2||IN.was('KeyE','Space','Mouse0','Enter'))){UI.dead(null);G.begin(G.ch,G.snap.cp,G.snap);}}
 else if(G.state==='done')G.tickCo(dt);
 else if(G.state==='fin')FIN.tick(dt);
 if(G.state==='play'||G.state==='title'||G.state==='fin')draw(dt);
 if(SND.ac&&G.state!=='pause'){const P=G.P,cm=NW.cam&&G.state==='play';SND.update(dt,cm?{p:P.cam,f:P.fwd()}:{p:S.cam.p,f:S.cam.f||[0,0,-1]});}UI.hud(dt);if(G.state!=='title')CAMUI.hud();IN.end();Q.tick(ms,dt);}
function play0(dt){if(!G.pre||G.pre!==G.L){G.pre=G.L;G.preN=0;}if(G.preN++<4){const s=G.state;G.state='play';const co=G.co;G.co=[];play(dt);G.co=co;G.state=s;draw(dt);}}
function draw(dt){const S=VIEW.S,q=S.post,P=G.P,t=G.state!=='play',cm=NW.cam&&!t,f=t?.12:P.fear,h=t?0:P.heart,ti=G.state==='title';q.exp=mix(.62,2.15,Math.pow(G.set.bright/20,1.15))*1.18*(cm?1.75:1);q.vig=1+.55*f+.10*h*f+(ti?.45:cm?.5:0);q.ca=1+2.2*f*f+(P.dead&&!t?2:0)+(ti?.8+3*TITLE.jit:0)+(cm?1.6:0);q.sat=cm?.05:ti?.60:mix(.88,.62,f);q.grain=(cm?.12:.048)+.05*f+(ti?.05:0);q.lens=cm?.22:.10+.03*f;G.glitch=damp(G.glitch||0,0,5,dt);q.glitch=Math.min(1,G.glitch+(cm?.05+.8*NW.snow*NW.snow+(hash1(Math.floor(G.time*2.3))<.05?.4:0):0)+(ti?TITLE.jit*.75*TITLE.k()+(TITLE.sn>.1?.4:.02):0)+(NW.flash>0&&!t?NW.flash:0));q.bloom=ti?.16:.10;q.fade=[0,0,0,0];S.shaky=P.shk>.3?1:0;GFX.render(S);S.cut=false;}
function resize(){const r=Math.min(1.5,window.devicePixelRatio||1),w=Math.max(64,Math.min(1920,Math.round(innerWidth*r))),h=Math.max(64,Math.round(w*innerHeight/Math.max(1,innerWidth)));const c=$('#c');if(c.width!==w||c.height!==h){GFX.size(w,h);GFX.cut();}}
const BT={s:0,p:0};function boot(){const bar=v=>{BT.p=Math.max(BT.p,v);$('#load .b i').style.width=(BT.p*100).toFixed(1)+'%';};
 switch(BT.s){
 case 0:if(!GFX.init($('#c'))){$('#load .w').textContent='This needs WebGL 2, which is not available here.';BT.s=99;return;}SND.init();SND.make($('#syn').textContent);BT.im=new Image();BT.im.src=FACE;BT.s=1;break;
 case 1:{const c=GFX.compiled();bar(.18*c);if(c>=1)BT.s=2;break;}
 case 2:{const b=GFX.bakeStep();bar(.18+.42*b);if(b>=1)BT.s=3;break;}
 case 3:if(BT.im.complete&&BT.im.naturalWidth){GFX.setAtlas(AT.build(BT.im));GFX.initParts();bar(.68);BT.s=4;NIVE.load().then(()=>{BT.s=6;},e=>{console.error(e);BT.s=98;});}break;
 case 4:break;
 case 6:G.P=new Player(G);G.N=new Hunter(G);APP.apply();bar(.78);BT.s=7;break;
 case 7:bar(.78+.22*SND.prog);if(SND.prog>=1||(BT.w=(BT.w||0)+1)>1200)BT.s=8;break;
 case 8:$('#load').classList.add('off');G.state='title';TITLE.open();MENU.title();window.__rcReady=true;APP.post('up',1);break;}}
(()=>{const c=$('#c');addEventListener('keydown',e=>{if(e.repeat){if(['Tab','Space'].includes(e.code)||e.code.startsWith('Arrow'))e.preventDefault();return;}SND.wake();if(G.state!=='boot'&&(['Tab','Space','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ControlLeft','AltLeft','F3','Slash','Quote'].includes(e.code)||G.state==='play'))e.preventDefault();if(e.code==='Escape'&&G.state==='pause'&&UI.open==='pause'){MENU.back();return;}if(e.code==='Escape'&&(UI.open==='opt'||UI.open==='chap')&&G.state==='title'){MENU.title();return;}IN.key(e.code,true);});
 addEventListener('keyup',e=>{IN.key(e.code,false);});addEventListener('blur',()=>{IN.k={};if(G.state==='play'&&!window.__bot)MENU.pause();});
 addEventListener('mousedown',e=>{SND.wake();if(G.state==='play'){if(document.pointerLockElement!==c)APP.grab();IN.drag=true;}if(G.state==='play'||G.state==='dead')IN.key('Mouse'+e.button,true);});addEventListener('mouseup',e=>{IN.drag=false;IN.key('Mouse'+e.button,false);});
 addEventListener('mousemove',e=>{if(G.state!=='play'&&G.state!=='fin')return;if(IN.lock||IN.drag){IN.mx+=clamp(e.movementX,-240,240);IN.my+=clamp(e.movementY,-240,240);}});addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===c;IN.lock=on;if(on){APP.tries=0;}else if(G.state==='play'&&!APP.exp&&!G.P.dead&&!window.__bot)MENU.pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.state==='play')MENU.pause();else if(['card','dead','done'].includes(G.state))APP.away=true;SND.nap();}else if(G.state!=='pause')SND.wake();});
 raf=requestAnimationFrame(t=>{last=t;frame(t);});})();
