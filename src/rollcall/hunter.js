/* ROLL CALL - Commander Nive: what he hears and sees, where he goes, and what happens when he has you */
class Hunter{
 constructor(G){this.G=G;const R=this.rig=new NIVE.Rig(),M=NIVE.M;this.skin={bones:R.bones,m:R.m,parts:[],facePart:M.face,eyes:[.35,0],at:[0,0,0]};R.step=(k,s)=>this.onStep(k,s);this.reset();}
 reset(){Object.assign(this,{on:false,scary:true,st:'off',brainy:false,path:null,pi:0,spd:1.2,speed:0,face:null,see:0,eyesOn:0,last:null,lostT:0,wait:0,then:null,idle:'stand',men:0,far:0,quiet:0,dw:0,door:null,bt:2,br:0,keen:1,rage:1,eye:.35,look:null,scan:0,q:[],chk:null,tHunt:0,tSee:0,gl:0,noDoors:false,stT:0,loud:1,under:0,killed:false,bodyT:0,barred:0,runMode:'run',tired:0,pose:null,mute:false,walkMode:'walk',stoop:0,rollT:0,csd:0,keenEye:1,back:0,cs:0,ct:0,force:0,freeze:false,y0:0});this.form('coat');const R=this.rig;R.speed=0;R.look=null;R.jawT=0;R.neckT=0;R.sideT=0;R.crouchT=0;R.arms=0;R.still=0;R.roll=0;R.hand={L:'relax',R:'relax'};R.set('stand',6);}
 form(n){const M=NIVE.M;this.fm=n;this.skin.parts=n==='coat'?[M.coat,M.head,M.hat,M.limbs,M.tags,M.face]:[M.torn,M.flesh,M.head,M.limbs,M.tags,M.face,M.arms];}
 get pos(){return this.rig.pos;}
 get d(){return V.d2(this.pos,this.G.P.p);}
 head(){return this.rig.joint('head');}
 /* stands him somewhere, facing yaw (0 looks towards +Z) or a point */
 place(p,yaw,mode='stand'){const R=this.rig;R.pos=[p[0],p[1]||0,p[2]];R.yaw=typeof yaw==='number'?yaw:Math.atan2(yaw[0]-p[0],yaw[2]-p[2]);R.speed=0;this.speed=0;this.path=null;this.face=null;this.on=true;this.idle=mode;R.set(mode,6);R.snap();R.update(.016);this.skin.m=R.m;this.skin.at=R.pos;this.gl=0;}
 gone(){this.on=false;this.path=null;this.st='off';this.brainy=false;this.eyesOn=0;this.see=0;}
 to(p,s=1.2,o={}){const P=this.G.L.path(this.pos,p,{any:o.any});this.spd=s;if(!P||!P.length){this.path=null;return V.d2(this.pos,p)<.6;}this.path=P;this.pi=0;this.goal=p;this.face=null;return true;}
 stop(face){this.path=null;if(face)this.face=face;}
 get there(){return !this.path;}
 onStep(k,s){if(k>1&&this.fm==='coat')return;const G=this.G,R=this.rig,p=R.joint(k===0?'ftL':k===1?'ftR':k===2?'hdL':'hdR'),d=this.d,run=s>2.6;if(this.under>.4){return;}const v=(run?1:.72)*this.loud;SND.play('n:step',{p,v,near:run?2.4:1.9,send:.75});if(k===1&&!run)SND.play('n:drag',{p,v:.42*this.loud,send:.5,d:-0});SND.play('n:jing',{p:R.joint('chest'),v:(run?.6:.34)*this.loud,send:.7,d:.04,near:1.8});const w=G.L.water;if(w&&w.y>.1){SND.play('step:water',{p,v:.8});GFX.drop(p[0],p[2],.42,.10);}G.P.shake(ss(run?11:6,1,d)*(run?.62:.34));}
 /* ---- getting about ---- */
 move(dt){const G=this.G,L=G.L,R=this.rig,run=this.spd>2.6;let want=0,dir=null;
  if(this.path){let q=this.path[this.pi];while(this.pi<this.path.length-1&&V.d2(q,R.pos)<(run?.55:.34))q=this.path[++this.pi];const d=V.d2(q,R.pos);if(this.pi>=this.path.length-1&&d<(run?.35:.16)){this.path=null;}else{dir=Math.atan2(q[0]-R.pos[0],q[2]-R.pos[2]);const a=angd(R.yaw,dir),tr=(run?7.5:3.0)*dt;R.yaw+=clamp(a*(1-Math.exp(-9*dt))*1.6,-tr,tr);want=this.spd*clamp(1.35-Math.abs(a)*.85,.06,1);if(this.pi>=this.path.length-1&&!run)want*=clamp(d*1.4,.35,1);}}
  else if(this.face){const p=typeof this.face==='function'?this.face():this.face,a=angd(R.yaw,Math.atan2(p[0]-R.pos[0],p[2]-R.pos[2]));const tr=2.6*dt;R.yaw+=clamp(a*(1-Math.exp(-6*dt)),-tr,tr);}
  /* a shut door in the way */
  if(this.dw>0){this.dw-=dt;want=0;if(this.dw<=0&&this.door){const l=this.door;if(l.lock||l.jam){this.path=null;this.barred=1;}else{L.setDoor(l,true,R.pos,run?3.2:1);const c=[l.cx,1.2,l.cz];if(run){SND.play('bash',{p:c,v:1,near:3,send:.9});G.P.shake(ss(12,2,this.d)*.8);}else SND.play('door:'+DOORS[l.k].snd,{p:c,v:.8,send:.7});}this.door=null;this.dg=run?.12:.5;}}
  else if(this.dg>0){this.dg-=dt;want=0;}
  else if(dir!==null&&!this.noDoors)for(const l of L.links){if(!l.k||l.win||l.open>.55||(l.tgt>.5&&!l.busy))continue;const n=[l.cx-R.pos[0],0,l.cz-R.pos[2]],d=Math.hypot(n[0],n[2]);if(d>(run?1.5:1.15)+l.w*.2)continue;const X=l.ax==='x',along=X?Math.abs(R.pos[2]-l.at):Math.abs(R.pos[0]-l.at);if(along>l.w/2+.25)continue;if(Math.sin(dir)*n[0]+Math.cos(dir)*n[2]<d*.3)continue;/* does the way really go through? */const q=this.path[Math.min(this.path.length-1,this.pi)],s0=X?R.pos[0]-l.cx:R.pos[2]-l.cz,s1=X?q[0]-l.cx:q[2]-l.cz,q2=this.path[this.path.length-1],s2=X?q2[0]-l.cx:q2[2]-l.cz;if(s0*s1>0&&s0*s2>0)continue;this.door=l;this.dw=run?.10:.55;want=0;break;}
  this.speed=damp(this.speed,want,want>this.speed?(run?4.2:3.2):8,dt);if(this.speed<.02)this.speed=0;if(dir!==null&&this.speed>0){const a=R.yaw+clamp(angd(R.yaw,dir),-.7,.7),n=Math.max(1,Math.ceil(this.speed*dt/.15));for(let i=0;i<n;i++){R.pos[0]+=Math.sin(a)*this.speed*dt/n;R.pos[2]+=Math.cos(a)*this.speed*dt/n;L.push(R.pos,.28,.55,1.7);}
   /* stuck on something: look for another way */
   this.sk=(this.sk||0)+dt;if(this.sk>.7){if(this.skp&&V.d2(this.skp,R.pos)<.12&&this.dw<=0&&!(this.dg>0)&&this.goal&&this.path){const c=L.freeCell(R.pos[0],R.pos[2],12);if(c){const g=L.G;R.pos[0]=g.x0+(c[0]+.5)*g.g;R.pos[2]=g.z0+(c[1]+.5)*g.g;}this.to(this.goal,this.spd);}this.skp=R.pos.slice();this.sk=0;}}
  R.speed=this.speed;R.set(this.speed>2.6?this.runMode:this.speed>.12?(this.walkMode||'walk'):this.idle,this.speed>2.6?9:6);
  /* he is taller than the doors */
  let cr=0;for(const l of L.links)if(!l.win&&l.h<2.35){const d=Math.hypot(l.cx-R.pos[0],l.cz-R.pos[2]);cr=Math.max(cr,ss(1.25,.45,d)*.42);}const h=L.roomAt(R.pos[0],R.pos[2],this.room);this.room=h;R.crouchT=Math.max(cr,this.stoop||0,h.h<2.4?.3:0);R.pos[1]=damp(R.pos[1],(this.y0||0)+L.floor(R.pos[0],R.pos[2])*.0,6,dt);}
 /* ---- senses ---- */
 sight(){const G=this.G,P=G.P,L=G.L;if(P.hide||P.dead||G.ghost)return 0;const h=this.head();let d=V.dist(h,P.cam);if(d>24)return 0;const y=Math.atan2(P.p[0]-h[0],P.p[2]-h[2]),a=Math.abs(angd(this.rig.yaw+(this.rig.lk?0:0),y));let c=a<1.0?1:a<1.5?.45:d<1.7?.6:0;if(this.st==='chase')c=a<1.9?1:.5;if(!c)return 0;if(!L.sees(h,P.cam)&&!L.sees(h,[P.p[0],P.p[1]+.85+P.ty,P.p[2]]))return 0;const lt=Math.max(P.tl*.9,P.lit,.0),r=(this.st==='chase'?22:mix(4.2,17,lt))*(P.duck>.5?.72:1)*(this.keenEye||1);return Math.max(0,c*(1.25-d/r));}
 heardIt(e){if(!this.on||!this.brainy||this.st==='chase'||this.st==='kill'||this.st==='yank')return;const d=this.G.L.heard([e.p[0],1,e.p[2]],this.head()).d;if(d>e.r*this.keen)return;if(this.st==='check'&&this.chk&&V.d2(this.chk.out,e.p)<1.5&&e.k!=='locker')return;const near=d<e.r*.45;this.suspect(e.p,near?1:.6);}
 suspect(p,k){const G=this.G;if(this.st==='alert'&&this.wait>0){this.q=[p.slice()];return;}this.q=[p.slice()];this.st='alert';this.stop(p);this.look=[p[0],1.4,p[2]];this.wait=rnd.r(.55,1.1);this.k=k;if(this.d<14)SND.play('n:crack',{p:this.head(),v:.7});}
 /* ---- what he does next ---- */
 hunt(o={}){this.brainy=true;this.st='idle';this.wait=o.wait||0;Object.assign(this,o);if(G.hard){this.rage*=1.06;this.keen*=1.35;}}
 /* his own recorded lines, if there are any, and never too often */
 line(n,gap,d=0){const T=this.said=this.said||{};if(!SND.has(n)||(T[n]||-1e9)>G.time-gap)return false;T[n]=G.time;SND.play(n,{p:this.head(),v:1,near:4,send:.9,d});return true;}
 /* a flare in his face: he lets go and gets away from it */
 flee(){const P=this.G.P,L=this.G.L,B=(L.beat&&L.beat.length?L.beat:L.rooms.filter(r=>r.h>2).map(r=>[r.cx,0,r.cz])).filter(b=>V.d2(b,P.p)>7).sort((a,b)=>V.d2(a,this.pos)-V.d2(b,this.pos));this.calm();this.clearLean();this.st='flee';this.stT=0;this.see=0;this.wait=0;SND.play('n:scream',{p:this.head(),v:.7,near:4,send:1,rate:1.15});for(const b of B)if(this.to(b,4.4))break;}
 brain(dt){const G=this.G,P=G.P,L=G.L,d=this.d;this.stT+=dt;const s=this.sight();this.eyesOn=s;
  if(s>0){this.last=[P.p[0],0,P.p[2]];this.tSee=0;}else this.tSee+=dt;
  const F=G.flare;if(F&&F.t>.4&&d<6.5&&!G.relentless&&this.st!=='flee'&&this.st!=='kill'&&L.sees(this.head(),P.cam)){this.flee();return;}
  if(this.st==='flee'){this.look=null;if(this.stT>7||this.there&&!(F&&d<7)){this.st='scan';this.scan=2;this.see=0;}return;}
  if(this.st!=='chase'&&this.st!=='yank'&&this.st!=='kill'){this.see=clamp(this.see+(s>0?s*dt*(d<3?6:d<7?2.8:1.5)*this.rage:-dt*.28),0,1.05);if(this.see>.32&&s>0&&this.st!=='alert'&&this.st!=='check'){this.suspect(P.p,1);this.wait=.5;}if(this.see>=1||(s>0&&d<1.9)){this.charge();return;}}
  this.men=clamp(this.men+(d<11?dt*.034*(d<6?1.7:1):-dt*.016),0,1);this.far=d>20?this.far+dt:0;
  if(this.wait>0){this.wait-=dt;if(this.wait>0&&this.st!=='chase')return;}
  switch(this.st){
  case 'idle':{this.look=null;const B=L.beat&&L.beat.length?L.beat:L.rooms.filter(r=>r.h>2).map(r=>[r.cx,0,r.cz]);/* too close for too long: give room to breathe. Too far for too long: come nearer */let best=null,bs=-1e9;const hide=this.men>.72||this.back>0;if(this.men>.72)this.back=26;for(const b of B){const dp=V.d2(b,P.p),dh=V.d2(b,this.pos);if(dh<2.5)continue;let v=rnd.r(0,7)-dh*.10;v-=hide?-dp*.9:Math.abs(dp-(this.far>22?5:9))*.75;if(this.lastB&&V.d2(this.lastB,b)<1)v-=8;if(v>bs){bs=v;best=b;}}if(!best){this.wait=1;break;}this.lastB=best;this.st='patrol';if(!this.to(best,this.far>30?2.0:1.2)){this.st='idle';this.wait=.6;}break;}
  case 'patrol':this.back=Math.max(0,(this.back||0)-dt);if(this.there){this.st='scan';this.scan=rnd.r(1.4,3.6);this.wait=0;if(rnd.c(.30)){const h=this.locker(7);if(h){this.goCheck(h);break;}}}break;
  case 'scan':this.scan-=dt;this.look=V.add(this.pos,[Math.sin(this.rig.yaw+Math.sin(this.stT*1.1)*1.25)*4,1.5,Math.cos(this.rig.yaw+Math.sin(this.stT*1.1)*1.25)*4]);if(this.scan<=0)this.st='idle';break;
  case 'alert':{const p=this.q[0];this.st='inspect';if(!p||!this.to(p,this.k>.8?2.5:1.7)){this.st='scan';this.scan=2;}break;}
  case 'inspect':this.look=this.q[0]?[this.q[0][0],1.3,this.q[0][2]]:null;if(this.there){this.st='search';this.left=rnd.r(9,15);this.sp=this.last&&this.tSee<8?this.last:this.pos.slice();this.sn=0;}break;
  case 'search':this.left-=dt;if(this.there){if(this.left<=0){this.st='idle';this.see=0;this.look=null;break;}this.sn++;if(this.force&&P.hide){this.force=0;this.goCheck(P.hide);break;}const h=this.sn%2===1&&this.locker(6.5);if(h&&rnd.c(this.sn===1?.65:.45)){this.goCheck(h);break;}const a=rnd()*TAU,r=rnd.r(1.8,5),q=[this.sp[0]+Math.cos(a)*r,0,this.sp[2]+Math.sin(a)*r];if(L.at(q[0],q[2])&&this.to(q,1.7)&&this.path&&this.path.len>r*2.6+2)this.path=null;this.wait=rnd.r(.3,1.3);this.look=null;}else this.look=V.add(this.pos,[Math.sin(this.rig.yaw+Math.sin(this.stT*1.7)*1.1)*4,1.3,Math.cos(this.rig.yaw+Math.sin(this.stT*1.7)*1.1)*4]);break;
  case 'check':this.check(dt);break;
  case 'chase':this.chase(dt,s,d);break;
  case 'yank':if(this.there||V.d2(this.pos,this.chk.out)<.8){this.stop([this.chk.in[0],0,this.chk.in[2]]);if(P.hide===this.chk){this.chk.want=1;SND.play('bash',{p:this.chk.in,v:1});G.die('locker');}else{this.st='search';this.left=8;this.sp=this.pos.slice();this.sn=0;}}break;}}
 locker(r){let b=null,bd=r;for(const h of this.G.L.hides){const d=V.d2(h.out,this.pos);if(d<bd&&h!==this.chkL){bd=d;b=h;}}return b;}
 goCheck(h){this.chk=h;this.chkL=h;this.st='check';this.ct=0;this.cs=0;this.found=0;if(!this.to(h.out,1.2)){this.st='idle';}}
 /* presses the picture to the slits of a locker, and listens */
 check(dt){const G=this.G,P=G.P,h=this.chk,R=this.rig;if(this.cs===0){if(this.there){if(V.d2(this.pos,h.out)>1){this.st='idle';return;}this.cs=1;this.ct=0;this.stop([h.in[0],0,h.in[2]]);}return;}this.ct+=dt;const mine=P.hide===h;this.look=[h.in[0],1.56,h.in[2]];const lean=ss(.6,1.7,this.ct)*ss(this.cl||4.6,(this.cl||4.6)-.7,this.ct);R.neckT=lean*.55;this.stoop=lean*.62;if(mine&&lean>.1){const u=V.norm([this.pos[0]-h.in[0],0,this.pos[2]-h.in[2]]);this.faceTo([h.in[0]+u[0]*.56,1.61,h.in[2]+u[2]*.56],dt,3);}this.rollT=lean*.24;if(this.ct>.9&&!this.csd){this.csd=1;SND.play('n:in',{p:this.head(),v:.8});this.cl=mine?5.2:3.4;}if(this.ct>2.3&&this.csd===1&&mine){this.csd=2;this.line('v:hear',40);}
  if(mine){P.fear=Math.max(P.fear,.9);G.hint('hold');if(this.ct>1.5&&this.ct<this.cl-.5&&!P.holding)this.found+=dt*(P.gasp>0?3:1);if(this.found>.85){this.csd=0;this.clearLean();h.want=1;SND.play('bash',{p:h.in,v:1});G.die('locker');return;}}
  if(this.ct>this.cl){this.csd=0;this.clearLean();if(mine){this.men=1;this.back=30;}SND.play('n:out',{p:this.head(),v:.7});this.st='idle';this.wait=.3;}}
 /* moves him so that the picture on his head comes to a place */
 faceTo(p,dt,k=6){const R=this.rig,f=R.spot('head',FACE_C),e=1-Math.exp(-k*dt);R.pos[0]+=(p[0]-f[0])*e;R.pos[2]+=(p[2]-f[2])*e;this.y0=(this.y0||0)+(p[1]-f[1])*e;R.pos[1]=this.y0;}
 clearLean(){this.y0=0;this.rig.neckT=0;this.stoop=0;this.rollT=0;this.look=null;}
 /* he has seen you */
 charge(quiet){const G=this.G,P=G.P;this.brainy=true;this.mute=false;this.clearLean();this.csd=0;this.st='chase';this.see=1;this.wait=0;this.lostT=0;this.tHunt=0;this.warm=quiet?.15:.95;this.stop(()=>P.p);this.look=()=>P.cam;this.last=P.p.slice();if(!quiet){if(!G.relentless&&rnd.c(.6))this.line('v:there',70,1.1);SND.play('n:scream',{p:this.head(),v:1,near:4,send:1,d:.18});SND.play('hit:big',{v:.55});SND.duck(.2,1);this.rig.tw=.5;P.shake(.7);}SND.hunt(true);this.rig.jawT=1;G.on('chase');}
 chase(dt,s,d){const G=this.G,P=G.P,L=G.L;this.tHunt+=dt;P.fear=Math.max(P.fear,.75);if(this.warm>0){this.warm-=dt;return;}this.look=()=>P.cam;const pd=this.path?this.path.len:d;
  /* never quite as fast as you when he is close, faster when he is not */
  const sp=clamp(3.55+Math.max(d,pd*.6)*.20,3.9,5.7)*this.rage;this.spd=sp;if(s>0||V.d2(this.pos,P.p)<2.2)this.lostT=0;else this.lostT+=dt;
  if(P.hide){const h=P.hide;if(h.seen||this.lostT<1.1){this.chk=h;this.st='yank';this.to(h.out,4.4);return;}}
  this.rp=(this.rp||0)-dt;const tgt=this.lostT<2.2||G.relentless?P.p:this.last;if(this.rp<=0){this.rp=.18;if(!P.hm&&!this.to(tgt,sp))this.lostT+=.3;}
  const reach=1.12;if(d<reach&&!P.hide&&!P.hm&&!G.ghost&&L.sees([this.pos[0],1.3,this.pos[2]],[P.p[0],1.2+P.ty,P.p[2]])){G.die('caught');return;}
  if(!G.relentless&&this.lostT>3.6&&(this.there||this.lostT>7)){SND.hunt(false);this.st='inspect';this.see=.4;this.q=[this.last];this.rig.jawT=0;this.look=null;this.to(this.last||this.pos,2.6);SND.play('n:growl',{p:this.head(),v:.8});G.on('lost');}}
 calm(){SND.hunt(false);this.rig.jawT=0;this.look=null;this.st='idle';this.see=0;}
 /* ---- every frame ---- */
 update(dt){if(!this.on){return;}const G=this.G,P=G.P,R=this.rig;if(this.freeze&&this.st!=='kill'){this.speed=0;R.speed=0;R.set('att',7);R.still=1;R.crouchT=0;}else if(this.st!=='kill'){R.still=damp(R.still,this.idle==='att'&&R.still>.5?1:0,4,dt);if(this.brainy)this.brain(dt);this.move(dt);}
  const lk=typeof this.look==='function'?this.look():this.look;R.look=lk;R.roll=damp(R.roll,this.rollT||0,4,dt);const c=this.st==='chase'||this.st==='yank';if(c){R.hand={L:'claw',R:'claw'};R.jawT=.75+.25*Math.sin(G.time*9);}else if(this.st!=='kill'&&this.brainy){R.hand={L:'relax',R:'relax'};}
  this.gl=damp(this.gl,c||this.st==='kill'?1.7:this.st==='check'&&this.cs===1?1.0:this.eye,4,dt);this.skin.eyes[0]=this.gl*(.88+.12*Math.sin(G.time*(c?31:7)));
  {const f=this.rig.spot('head',[-.05,2.24,.52]);const L=this.lt||(this.lt={kind:0,r:4.6,c:[1,.60,.24],key:5});L.p=f;L.i=(this.under>.4?0:1.0)*this.gl*(.9+.1*Math.sin(G.time*(c?31:7)));}
  /* breathing you can place in the dark */
  this.bt-=dt;const d=this.d;if(this.bt<=0&&this.under<.4&&!this.mute){this.br^=1;if(d<15){if(c)SND.play('n:growl',{p:this.head(),v:.8,near:2});else SND.play(this.br?'n:in':'n:out',{p:this.head(),v:.5,near:1.3,send:.4});}this.bt=c?1.7:this.br?1.75:rnd.r(2.3,3.4);}
  if(this.pose)this.pose(R,dt);R.update(dt);this.skin.m=R.m;this.skin.at=R.pos;
  /* how frightened you should be */
  if(this.scary&&!P.dead){const h=G.L.heard(this.pos,P.p);const near=ss(17,2.5,h.d)*(h.n?.72:1);const vis=this.shown=VIEW.vis&&VIEW.S.skins.includes(this.skin)&&P.looksAt(this.head(),.80,30);let f=near*.62;if(vis)f=Math.max(f,ss(26,4,d)*.85+.12);if(c)f=Math.max(f,.8);P.fearT=Math.max(P.fearT||0,f);if(vis){this.seenT=(this.seenT||0)+dt;if(this.seenT>.12&&(G.peekT||0)<=0&&!c){G.peekT=45;SND.play('hit:peek',{v:.5*ss(24,5,d)+.18});}}else this.seenT=0;}}
}
