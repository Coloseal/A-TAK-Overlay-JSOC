/* ROLL CALL - you: keys and mouse, walking, running, ducking, breath, torch, hiding places */
const IN={k:{},hit:{},mx:0,my:0,lock:false,drag:false,sens:1,inv:false,
 key(c,d){if(d){if(!this.k[c])this.hit[c]=true;this.k[c]=true;}else this.k[c]=false;},
 on(...c){return c.some(x=>this.k[x]);},was(...c){return c.some(x=>this.hit[x]);},clear(){this.k={};this.hit={};this.mx=this.my=0;},end(){this.hit={};this.mx=this.my=0;}};
class Player{
 constructor(G){this.G=G;this.reset([0,0,0],0);}
 reset(p,yaw){Object.assign(this,{p:p.slice(),v:[0,0,0],yaw,pitch:0,duck:0,eye:1.64,stam:1,tired:0,air:1,holding:false,gasp:0,ph:0,bobA:0,side:1,torch:true,tl:1,fy:yaw,fp:0,hide:null,hm:null,ctl:true,look:null,shk:0,shT:0,kick:0,fov:66,roll:0,lean:0,quiet:0,moving:0,run:false,wet:0,dead:false,auto:null,sel:null,heart:0,hb:0,fear:0,bT:1,lit:0,lT:0,flT:0,flick:0,held:0,mess:0,over:null,ty:0});this.cam=[p[0],1.64,p[2]];}
 get eyeP(){return this.cam;}
 fwd(y=this.yaw,q=this.pitch){return[Math.sin(y)*Math.cos(q),Math.sin(q),-Math.cos(y)*Math.cos(q)];}
 shake(a){this.shk=Math.min(1.6,Math.max(this.shk,a));}
 /* is a place in front of the eyes, and nothing in between? */
 looksAt(q,c=.93,max=40){const d=V.sub(q,this.cam),l=V.len(d);if(l>max)return false;if(V.dot(V.mul(d,1/l),this.fwd())<c)return false;return this.G.L.sees(this.cam,q);}
 update(dt){const G=this.G,L=G.L,S=G.set;const free=this.ctl&&!this.dead&&!this.hm;
  /* looking */
  if(this.ctl&&!this.dead){const k=.0021*IN.sens;let x=IN.mx*k,y=IN.my*k*(IN.inv?-1:1);const kb=1.9*dt;if(IN.on('ArrowLeft'))x-=kb;if(IN.on('ArrowRight'))x+=kb;if(IN.on('ArrowUp'))y-=kb*.8;if(IN.on('ArrowDown'))y+=kb*.8;this.yaw+=x;this.pitch=clamp(this.pitch-y,-1.45,1.45);this.mx=x/dt;}else this.mx=0;
  if(this.look){const d=V.sub(this.look.p,this.cam),y=Math.atan2(d[0],-d[2]),q=Math.atan2(d[1],Math.hypot(d[0],d[2]));this.yaw=dampA(this.yaw,y,this.look.k||4,dt);this.pitch=damp(this.pitch,q,this.look.k||4,dt);}
  if(this.hide){const h=this.hide;const a=angd(h.yaw,this.yaw);this.yaw=h.yaw+clamp(a,-(h.wide||.62),h.wide||.62);this.pitch=clamp(this.pitch,-.45,.35);}
  /* moving */
  let f=0,s=0;if(free&&!this.hide){if(IN.on('KeyW'))f+=1;if(IN.on('KeyS'))f-=1;if(IN.on('KeyD'))s+=1;if(IN.on('KeyA'))s-=1;}
  const low=!this.hide&&L.blocked(this.p[0],this.p[2],.2,this.ty+1.05,this.ty+1.6);const wd=free&&!this.hide&&IN.on('KeyC','ControlLeft','ControlRight')||low;this.duck=damp(this.duck,wd?1:0,9,dt);
  const wa=L.water?clamp((L.water.y-this.ty)/.6,0,1):0;this.wet=wa;const wantRun=IN.on('ShiftLeft','ShiftRight')&&f>0&&this.duck<.4&&!this.tired;let sp=mix(mix(2.05,1.02,this.duck),0,0);if(f<0)sp*=.8;if(wantRun)sp=4.6;sp*=1-.42*wa;this.run=wantRun&&(f||s);
  let wx=0,wz=0;if(this.auto){const d=[this.auto[0]-this.p[0],0,this.auto[2]-this.p[2]],l=Math.hypot(d[0],d[2]);if(l>.05){wx=d[0]/l;wz=d[2]/l;}sp=this.autoS||sp;this.run=sp>3;}else if(f||s){const l=Math.hypot(f,s),c=Math.cos(this.yaw),n=Math.sin(this.yaw);wx=(n*f+c*s)/l;wz=(-c*f+n*s)/l;}
  const mv=wx||wz;const ac=mv?(this.run?7:11):13;this.v[0]=damp(this.v[0],wx*sp,ac,dt);this.v[2]=damp(this.v[2],wz*sp,ac,dt);
  if(this.run){this.stam-=dt/(G.N.on&&G.N.st==='chase'?15:6.5);if(this.stam<=0){this.stam=0;this.tired=1;}}else{this.stam=Math.min(1,this.stam+dt*(mv?.11:.17));if(this.tired&&this.stam>.45)this.tired=0;}
  const o=this.p.slice();if(!this.hide&&!this.hm){const n=Math.max(1,Math.ceil(Math.hypot(this.v[0],this.v[2])*dt/.12));for(let i=0;i<n;i++){this.p[0]+=this.v[0]*dt/n;this.p[2]+=this.v[2]*dt/n;L.push(this.p,.27,this.ty+.40,this.ty+mix(1.7,.84,this.duck));}}
  const gone=V.d2(o,this.p),spd=gone/Math.max(dt,1e-4);this.moving=damp(this.moving,spd,12,dt);if(spd>.12)this.quiet=0;else this.quiet+=dt;
  const fl=L.floor(this.p[0],this.p[2]);this.ty=damp(this.ty,fl,fl>this.ty?7:9,dt);this.room=L.roomAt(this.p[0],this.p[2],this.room);
  /* steps you can hear, and so can he */
  const st=this.run?1.12:mix(.80,.62,this.duck);this.ph+=gone/st;if(this.ph>=1){this.ph-=1;this.side*=-1;const wt=wa>.12,sf=wt?'water':(this.room.snd||'hard');const v=this.run?.62:this.duck>.5?.09:.27;SND.play('step:'+sf,{v:v*(wt?1.15:1),send:.35,pan:this.side*.12});const r=(this.run?13:this.duck>.5?1.4:4.6)*(wt?1.35:sf==='metal'?1.25:1);G.noise(this.p,r,'step');if(this.run)this.kick=.4;if(wt)GFX.drop(this.p[0]+this.side*.12,this.p[2],.30,.05+(this.run?.05:0));}
  if(wa>.12&&spd>.3&&G.frame%6===0)GFX.drop(this.p[0],this.p[2],.34,.012*spd);
  /* breath */
  const wantHold=this.ctl&&!this.dead&&IN.on('Space')&&this.gasp<=0&&this.air>.02;if(wantHold&&!this.holding){this.holding=true;if(this.air>.3)SND.play('b:in',{v:.35});}if(this.holding){this.air-=dt/(16-3*this.fear);if(!wantHold||this.air<=0){this.holding=false;if(this.air<=.15){SND.play('b:gasp',{v:.75});this.gasp=1.1;G.noise(this.p,this.air<=0?4.5:2.2,'gasp');}}}else{this.gasp-=dt;this.air=Math.min(1,this.air+dt*.24);}
  if(G.god){this.stam=1;this.tired=0;this.air=1;}
  this.bT-=dt;if(!this.holding&&this.gasp<=0&&this.bT<=0&&!this.dead){const h=this.stam<.45||this.run;if(h){SND.play('b:run',{v:mix(.65,.25,this.stam)});this.bT=mix(.75,1.15,this.stam);if(this.stam<.25)G.noise(this.p,4,'breath');}else{SND.play('b:calm',{v:.10+.22*this.fear,r:1+.35*this.fear});this.bT=mix(4.6,2.5,this.fear);}}
  /* heart follows the fear */
  this.hb-=dt;if(this.hb<=0&&this.fear>.14&&!this.dead){const r=mix(1.02,.40,this.fear);this.hb=r;SND.play('heart',{v:.16+.75*this.fear*this.fear+(this.holding?.25:0),fix:1});this.heart=1;}this.heart=damp(this.heart,0,7,dt);
  /* torch */
  if(free&&IN.was('KeyF')&&!this.hide&&!G.noTorch){this.torch=!this.torch;SND.play('switch',{v:.5});}
  const want=this.torch&&!this.hide&&!this.hm&&!G.noTorch?1:0;let fk=1;const nd=G.N&&G.N.on?V.d2(G.N.pos,this.p):99;const j=Math.max(this.flick,nd<9&&G.N.scary&&!G.N.under?ss(9,2.5,nd)*.6:0);this.flick=damp(this.flick,0,.9,dt);if(j>.02){this.flT-=dt;if(this.flT<=0){this.flT=rnd.r(.03,.16);this.flV=rnd()<j*.75?rnd.r(.05,.6):1;}fk=this.flV===undefined?1:this.flV;}this.tl=damp(this.tl,want*fk,want*fk<this.tl?34:22,dt);
  /* where the eyes are */
  const ba=clamp(this.moving/2,0,1.25)*(this.run?1.35:1)*(1-.35*this.duck);this.bobA=damp(this.bobA,ba,7,dt);const a=(this.ph+(this.side>0?0:1))*PI,by=-Math.abs(Math.sin(a))*.034*this.bobA+.016*this.bobA,bx=Math.cos(a)*.017*this.bobA*1;this.kick=damp(this.kick,0,9,dt);
  this.lean=damp(this.lean,free&&!this.hide?s*.014*clamp(this.moving,0,1.4):0,6,dt);const t=G.time,bz=this.holding?.2:1+this.fear*1.2;const sx=wob(t*.45,2)*.0042*bz,sy=wob(t*.52,6)*.0050*bz+Math.sin(t*1.5)*.0014*bz;
  this.shT+=dt*31;this.shk=damp(this.shk,0,3.6,dt);const q=this.shk*this.shk*.05*S.shake;const nx=(hash1(Math.floor(this.shT))-.5)*2*q,ny=(hash1(Math.floor(this.shT)+99)-.5)*2*q;
  this.eye=mix(1.64,.74,this.duck)-(wa>.5?.03:0);const c=Math.cos(this.yaw),n=Math.sin(this.yaw);let cp=[this.p[0]+c*bx,this.ty+this.eye+by-this.kick*.03+ny*.5,this.p[2]+n*bx];
  if(this.hm)cp=this.hm.step(dt,cp);else if(this.hide)cp=[this.hide.in[0],(this.hide.y||1.60)+by*0+Math.sin(t*1.5)*.004*(this.holding?0:1),this.hide.in[2]];this.cam=cp;
  const C=VIEW.S.cam;C.p=cp.slice();C.yaw=this.yaw+sx+nx;C.pitch=clamp(this.pitch+sy+ny-this.kick*.012,-1.5,1.5);C.roll=-this.lean*2.2+nx*.6-clamp(this.mx||0,-6,6)*.0026+this.roll;this.fov=damp(this.fov,S.fov+(this.run?7:0)-(this.holding?2.5:0)+(G.zoom||0),5,dt);C.fov=this.fov*DEG;
  if(this.over)this.over(dt,C);
  /* the beam follows the eyes a little late */
  const F=VIEW.S.flash;this.fy=dampA(this.fy,C.yaw,17,dt);this.fp=damp(this.fp,C.pitch-.02,17,dt);const sw=Math.sin(a)*.012*this.bobA;const d=this.fwd(this.fy+sw,this.fp+Math.abs(Math.cos(a))*.010*this.bobA),cy=Math.cos(this.fy),ny2=Math.sin(this.fy);F.d=d;F.r=[cy,0,ny2];F.u=V.cross(F.r,F.d);F.p=[cp[0]+cy*.17+d[0]*.05,cp[1]-.20,cp[2]+ny2*.17+d[2]*.05];if(L.ray([cp[0],cp[1]-.2,cp[2]],F.r,.24)<.23)F.p=[cp[0]+d[0]*.05,cp[1]-.14,cp[2]+d[2]*.05];
  F.i=58*this.tl;if(this.tl>.01){const h=L.ray(F.p,d,13);F.b=V.mad(F.p,d,Math.max(.1,h-.18));F.bc=V.mul([.32,.29,.23],Math.min(1,3.2/(h+1))*this.tl);}else F.bc=[0,0,0];
  this.lT-=dt;if(this.lT<=0){this.lT=.21;this.lit=L.lit([this.p[0],this.ty+1.1,this.p[2]]);}
  /* what the hands can reach */
  this.reach(dt,free);}
 reach(dt,free){const G=this.G,L=G.L;let b=null,bs=1e9;if((free||this.hide)&&!G.noHands){const f=this.fwd(VIEW.S.cam.yaw,VIEW.S.cam.pitch),c=this.cam;const test=(u,p,r,mx)=>{const d=V.sub(p,c),l=V.len(d);if(l>mx)return;const z=V.dot(d,f);if(z<.05&&l>.5)return;const off=Math.sqrt(Math.max(0,l*l-z*z));if(off>r+l*.10)return;const s=off/(r+.1)+l*.25+(u.pri||0);if(s<bs){if(u.los!==false&&!u.link&&l>.6){const q=L.ray(c,V.mul(d,1/l),l-.18);if(q<l-.35&&!(L.hit&&L.hit.use===u))return;}bs=s;b=u;}};
   if(this.hide)b=this.hide.use;else{for(const u of L.uses){if(u.off||(u.when&&!u.when()))continue;const p=typeof u.p==='function'?u.p():u.p;test(u,p,u.r||.28,u.far||2.0);}for(const l of L.links){if(!l.k||l.win||l.nouse)continue;const X=l.ax==='x';const hw=l.w/2;const i=X?0:2,j=2-i,q=((X?l.cx:l.cz)-c[i])/(Math.abs(f[i])>.04?f[i]:1e9),a=clamp(q>0&&q<3?c[j]+f[j]*q:c[j],l.at-hw,l.at+hw),n=X?[l.cx,this.ty+1.15,a]:[a,this.ty+1.15,l.cz];/* the spot on the door you look at */l.use=l.use||{link:l,pri:.12};if(l.open>.3&&l.open<.98)continue;if(V.dist(n,c)>2.2)continue;const d=V.sub(n,c),z=V.dot(V.norm([d[0],0,d[2]]),V.norm([f[0],0,f[2]]));if(z<.72)continue;test(l.use,[n[0],clamp(c[1]+f[1]*1.2,.5,1.9),n[2]],.75,2.6);}}}
  if(b!==this.sel){this.sel=b;this.held=b&&b.keep&&b.pr||0;}G.prompt=null;if(!b)return;const l=b.link;let lab,hold=b.hold;if(l){if(l.busy)return;lab=l.open>.5?'Close':l.lock?(l.lockLabel||'Open'):'Open';}else lab=typeof b.label==='function'?b.label():b.label;if(!lab)return;G.prompt={label:lab,hold:hold?this.held/hold:0,isHold:!!hold};
  if(hold){if(IN.on('KeyE')||IN.on('Mouse0')&&IN.lock){if(this.held===0&&b.start)b.start();this.held+=dt;if(b.keep)b.pr=this.held;if(b.tick)b.tick(dt,this.held/hold);if(this.held>=hold){this.held=0;IN.k.KeyE=false;IN.k.Mouse0=false;b.fn(b);}}else{if(b.keep)return;if(this.held>0&&b.stop)b.stop();this.held=Math.max(0,this.held-dt*2);}}
  else if(IN.was('KeyE')||(IN.was('Mouse0')&&IN.lock)){IN.hit.KeyE=false;IN.hit.Mouse0=false;if(l)G.useDoor(l);else b.fn(b);}}
 /* climbing into a locker and out again */
 enter(h){if(this.hm||this.hide)return;const G=this.G,from=this.cam.slice(),y0=this.yaw,P=this;let t=0;this.hmo=h.out;h.want=1;SND.play('locker:open',{p:h.in,v:.6});G.noise(this.p,3.2,'locker');this.v=[0,0,0];const nd=G.N&&G.N.on&&G.N.eyesOn;h.seen=nd>0?1:0;this.hm={step(dt){t+=dt;const k=ss(0,.75,t),m=V.mix(from,[h.out[0],1.6,h.out[2]],ss(0,.35,t));const q=V.mix(m,[h.in[0],h.y||1.6,h.in[2]],ss(.3,.85,t));P.yaw=y0+angd(y0,h.yaw)*k;P.pitch=damp(P.pitch,0,6,dt);if(t>.62&&h.want){h.want=0;}if(t>1.05){SND.play('locker:shut',{p:h.in,v:.5});P.hm=null;P.hide=h;P.p=[h.in[0],0,h.in[2]];h.use.label='Get out';}return q;}};}
 leave(fast){const h=this.hide,P=this;if(!h||this.hm)return;h.use.label='Hide';let t=0;this.hmo=h.out;h.want=1;SND.play('locker:open',{p:h.in,v:.6});this.G.noise([h.out[0],0,h.out[2]],3.2,'locker');this.hide=null;this.hm={step(dt){t+=dt;const q=V.mix([h.in[0],h.y||1.6,h.in[2]],[h.out[0],1.64,h.out[2]],ss(.15,.7,t));if(t>.75){P.hm=null;P.p=[h.out[0],0,h.out[2]];h.want=0;setTimeout(()=>SND.play('locker:shut',{p:h.in,v:.4}),350);}return q;}};}
}
