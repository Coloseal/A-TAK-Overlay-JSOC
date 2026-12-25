/* NIGHT WATCH - a night at the desk: the clock, the power, two doors, a vent, nine cameras, a telephone */
const HOUR=50,HRS=['12:00','1:00','2:00','3:00','4:00','5:00','6:00'];
/* a: how restless he is at midnight and at six; g: how long he waits in an open doorway; the rest: what else can happen */
const NIGHTS=[null,
 {name:'NIGHT ONE',line:'Five nights. The last guard did four.',a:[.05,.42],g:6.2,w:0},
 {name:'NIGHT TWO',line:'In the morning he was back in his case.',a:[.35,.66],g:5.0,w:5,red:1,glass:1},
 {name:'NIGHT THREE',line:'The men in the barracks are only figures too.',a:[.42,.78],g:4.3,w:4,red:1,glass:1,men:1,trip:1,run:2.45},
 {name:'NIGHT FOUR',line:'The shutter on the vent will not stay down.',a:[.55,.90],g:3.7,w:3,red:1,glass:1,men:1,trip:1,vent:1},
 {name:'NIGHT FIVE',line:'Your relief comes at six.',a:[.66,1],g:3.2,w:3,red:1,glass:1,men:1,trip:1,vent:1,run:1.7,liar:1},
 {name:'NIGHTMARE',line:'He knows this post better than you do.',a:[.95,1.15],g:2.4,w:2,red:1,glass:1,men:1,trip:1,vent:1,run:3.3}];
const NW={n:1,hr:0,pw:100,cam:0,last:4,snow:0,learn:{W:0,E:0,H:0},
 reset(n){Object.assign(this,{n,C:NIGHTS[n],hr:0,pw:100,cam:0,cT:0,pan:0,snow:0,cutT:0,trip:false,out:false,running:false,over:false,hold:false,inside:null,near:null,dead0:0,see:[0,0,0,0,0,0,0,0,0,0],ring:null,rest:0,feedI:0,calls:0,menOut:false,flash:0,still:0,pwT:0,hush:0,seenCase:0,lampT:0,fuseDone:false,fakeSix:false,lie:false,cp:0});},
 get A(){const a=this.C.a;return mix(a[0],a[1],sat(this.hr/6));},
 get live(){return this.pw>0&&!this.trip&&!this.running&&!this.out;},
 shut(k){return G.L.door(k).open<.45;},
 /* ---- doors ---- */
 door(k,o={}){const L=G.L,l=L.door(k),c=[l.cx,1.1,l.cz],down=l.tgt>.5;if(!o.force){if(!this.live){SND.play('deny',{p:c,v:.35});SND.play('switch',{v:.5});return;}/* he is standing in it: it goes shut on him, and throws him back out */if(down&&k!=='V'&&this.near===k&&G.N.on&&Math.abs(G.N.pos[0]-l.cx)<.62&&Math.abs(G.N.pos[2]-l.cz)<.8){const N=G.N,s=k==='W'?-1:1;SND.play('nw:hit',{p:c,v:.95,near:3});SND.play('n:growl',{p:N.head(),v:.8,near:2});G.P.shake(.6);FX.dust([l.cx-s*.2,2.1,l.cz],6,.4);N.pose=null;N.clearLean();N.rig.tw=.3;N.rig.pos[0]=s*3.52;}if(k==='V'&&!this.C.vent){SND.play('locked',{p:c,v:.6});UI.sub('','It is bolted shut.',2);return;}}
  l.jam=0;L.setDoor(l,!down,null,down?3.6:2.3);if(down)l.jam=1;SND.play(down?'nw:door':'door:gate',{p:c,v:down?1:.8,near:2.4,send:.8});if(down)G.P.shake(.28);VIEW.touch();},
 openAll(){for(const k of ['W','E',...(this.C.vent?['V']:[])]){const l=G.L.door(k);if(l.tgt<.5)this.door(k,{force:1});}},
 /* ---- lamps and current ---- */
 lights(on){const p=G.L.power;for(const z of ['post','desk','case','main'])if(on)G.lampsOn(z);else p[z]=0;},
 tripNow(){if(this.trip||!this.live)return;this.trip=true;G.lampsOff('post');G.lampsOff('desk');SND.play('breaker',{p:[-.95,1.5,4.2],v:1});SND.play('nw:off',{v:.8});if(this.cam)this.leave(true);this.openAll();G.hint('The breaker is on the back wall. <b>HOLD E</b>',6);UI.goal('Reset the breaker');},
 reset1(){this.trip=false;G.lampsOn('post');G.lampsOn('desk');SND.play('breaker',{v:1});SND.play('nw:on',{v:.8});UI.goal();this.tripT=G.time;},
 /* ---- the cameras ---- */
 look(i){const P=G.P;if(this.cam===i)return;const first=!this.cam;if(!this.live){SND.play('deny',{v:.3});return;}if(first){P.ctl=false;P.p=[0,0,1.22];P.v=[0,0,0];P.pitch=0;this.cT=0;SND.play('switch',{v:.5});}this.cam=i;this.last=i;this.pan=0;this.camT=0;this.snow=Math.max(this.snow,.55);SND.play('nw:cut',{v:.38});GFX.cut();CAMUI.set(i);AI.flash(i);},
 leave(force){if(!this.cam)return;const P=G.P;this.cam=0;this.snow=0;P.ctl=true;P.yaw=0;P.pitch=-.05;GFX.cut();SND.play('switch',{v:.5});CAMUI.set(0);if(!force)AI.lowered();},
 signal(t){this.cutT=Math.max(this.cutT,t);SND.play('static',{v:.5,len:t,fade:.02});},
 inView(i){const c=CAMS[i],N=G.N;if(!c||!N.on)return false;const h=N.head(),d=V.sub(h,c.p),l=V.len(d);if(l>17)return false;const f=[Math.sin(c.yaw)*Math.cos(c.pitch),Math.sin(c.pitch),-Math.cos(c.yaw)*Math.cos(c.pitch)];return V.dot(d,f)/l>Math.cos(c.f*.72*DEG)&&G.L.sees(c.p,h);},
 /* ---- every frame ---- */
 tick(dt){const L=G.L,P=G.P,C=this.C;if(this.over)return;
  if(!this.hold){const h0=Math.floor(this.hr);this.hr=Math.min(6,this.hr+dt/HOUR);const h=Math.floor(this.hr);if(h>h0&&h<6){SND.play('nw:bell',{v:.22,lp:900});if(h===3&&this.n<6&&!this.running)G.checkpoint(1,{pw:Math.max(48,this.pw)});}if(this.hr>=6)AI.six();}
  /* what it all draws */
  const u=1+(this.live?(this.shut('W')?1:0)+(this.shut('E')?1:0)+(C.vent&&this.shut('V')?1:0)+(this.cam?1:0):0);this.use=u;
  if(this.live){const k=[0,.80,.95,1,1.06,1.08,1.2][this.n];this.pw-=dt*k*(.070+(this.shut('W')?.15:0)+(this.shut('E')?.15:0)+(C.vent&&this.shut('V')?.12:0)+(this.cam?.07:0));if(this.pw<=0){this.pw=0;AI.blackout();}}
  /* what you have been watching */
  for(let i=1;i<10;i++)this.see[i]*=Math.exp(-dt/38);if(this.cam)this.see[this.cam]+=dt;
  this.snow=damp(this.snow,this.cutT>0?1:.05,this.cutT>0?30:7,dt);this.cutT-=dt;
  if(this.cam){this.camT+=dt;this.cT+=dt;if(!this.live)this.leave(true);else this.keys(dt);}
  else if(IN.was('KeyQ')&&!P.dead)this.hideKey();else if(this.live&&!P.hide&&!P.hm&&IN.was('Tab')&&V.d2(P.p,[0,0,.9])<1.7)this.look(this.last);
  /* lamps in the room feel him coming */
  const N=G.N,d=N.on&&N.under<.4?N.d:99;const pl=L.lamps.find(l=>l.room.id==='post'&&l.k==='warm'),dl=L.lamps.find(l=>l.room.id==='post'&&l.k==='desk');if(pl){const w=(this.inside||this.near)?ss(9,2,d):0;const k=w>.05&&!G.set.safe&&hash1(Math.floor(G.time*17))<w*.5?rnd.r(.05,.6):1;pl.force=this.live?k*(this.cam?.35:1):null;dl.force=this.live?(k<1&&hash1(Math.floor(G.time*11))<.5?.3:1):null;}
  if(!P.dead&&AI.tick)AI.tick(dt);},
 keys(dt){for(let i=1;i<10;i++)if(IN.was('Digit'+i,'Numpad'+i))this.look(i);if(IN.was('KeyD','ArrowRight','Mouse0'))this.look(this.cam%9+1);if(IN.was('KeyA','ArrowLeft','Mouse2'))this.look((this.cam+7)%9+1);this.pan=clamp(this.pan+IN.mx*.0012,-.34,.34);if(this.camT>.12&&(IN.was('KeyE','KeyS','Space','Tab','ArrowDown','KeyQ'))){const q=IN.was('KeyQ');this.leave();if(q&&!G.P.dead)this.hideKey();}},
 hideKey(){const P=G.P,h=this.desk;if(P.hm)return;if(P.hide){P.leave();return;}G.N.eyesOn=this.inside&&G.N.on?1:0;if(V.d2(P.p,h.out)<2.6&&P.room.id==='post')P.enter(h);},
 /* the picture from camera i */
 aim(i,S){const c=CAMS[i],C=S.cam,F=S.flash,t=G.time;const sway=Math.sin(t*.21+i*2)*.055+(this.cam===i?this.pan:0);C.p=c.p.slice();C.yaw=c.yaw+sway;C.pitch=c.pitch;C.roll=0;C.fov=c.f*DEG;const cp=Math.cos(C.pitch),d=[Math.sin(C.yaw)*cp,Math.sin(C.pitch),-Math.cos(C.yaw)*cp];F.p=V.add(c.p,[0,-.10,0]);F.d=d;F.r=[Math.cos(C.yaw),0,Math.sin(C.yaw)];F.u=V.cross(F.r,F.d);F.i=(c.ir===undefined?1:c.ir)*(this.cam===i&&AI.lens?3:28);S.fog=.011;S.dust=.35;F.b=null;F.bc=[0,0,0];F.c=[1,1,1];F.tan=1.5;},
 /* ---- signals: red and green eyes on the buttons, the phone ---- */
 bulbs(parts,li){const L=G.L,on=this.live;const dot=(p,c,s,k)=>{parts.push([p[0],p[1],p[2],s,c[0]*k,c[1]*k,c[2]*k,.8,0,0,0,0],[p[0],p[1],p[2],s*.35,c[0]*3*k,c[1]*3*k,c[2]*3*k,1,0,0,0,0]);};
  if(on)for(const [k,x] of [['W',-2.56],['E',2.56]]){const r=L.door(k).tgt<.5,c=r?[1.6,.10,.04]:[.12,1.0,.22];dot([x,1.33,3.72],c,.11,1);if(V.d2(G.P.p,[x,0,3.72])<9)li.push({p:[x*.95,1.33,3.72],r:1.5,c:r?[1,.12,.05]:[.15,1,.3],i:.20,kind:0});}
  /* no power: only his face, when it feels like it */if(this.out&&!G.P.dead&&G.N.on&&G.N.gl>1){const h=G.N.head(),d=V.norm(V.sub(G.P.cam,h));li.push({p:V.add(h,[d[0]*.55,.05,d[2]*.55]),r:2.4,c:[1,.80,.52],i:1.5,kind:0});}
  const q=this.ring;if(q){const b=q.t%1.1<.55?1:.12,c=q.red?[2.2,.10,.05]:[.15,1.6,.35];dot([1.28,.90,.25],c,.12,b);li.push({p:[1.28,1.02,.42],r:2.3,c:q.red?[1,.10,.05]:[.15,1,.3],i:1.3*b,kind:0});}}
};
/* ---- what the desk is fitted with ---- */
function fitDesk(L){const post=L.R.post;const U=u=>{u.room=post;L.uses.push(u);return u;};
 const cams={label:'Cameras',far:1.75,when:()=>NW.live&&!NW.cam,fn:()=>NW.look(NW.last)};for(const x of [-1.97,0,1.97])U(Object.assign({},cams,{p:[x,x?1.55:1.05,.5],r:x?.5:.34,los:false,pri:.1}));
 for(const [k,x] of [['W',-2.6],['E',2.6]])U({p:[x,1.28,3.72],r:.42,far:2.3,los:false,pri:-.2,label:()=>L.door(k).tgt>.5?'Shut the '+(k==='W'?'west':'east')+' door':'Open the '+(k==='W'?'west':'east')+' door',fn:()=>NW.door(k)});
 U({p:[.72,1.05,4.33],r:.34,far:2.1,los:false,label:()=>NW.C.vent?(L.door('V').tgt>.5?'Shut the vent':'Open the vent'):null,fn:()=>NW.door('V')});
 U({p:[-.95,1.45,4.25],r:.4,far:2.0,los:false,hold:2.3,label:()=>NW.trip?'Reset the breaker':null,start:()=>SND.play('fuse',{v:.6}),tick:()=>{if(rnd.c(.05))SND.play('zap',{v:.25});},fn:()=>NW.reset1()});
 L.dyn.push({mesh:once('it:phone',ITEM.phone),m:M4.trs([1.28,.782,.22],0),room:post});
 U({p:[1.28,.86,.22],r:.30,far:1.8,los:false,pri:-.4,label:()=>NW.ring?'Pick up':null,fn:()=>{const r=NW.ring;if(r)r.up=true;}});
 /* under the desk: open to the room, nothing in front of you */
 const h=NW.desk={in:[0,0,.36],out:[0,0,1.32],y:.53,wide:1.15,yaw:PI,room:post,open:0,want:0,desk:1,set(){},tick(){}};h.use={p:[0,.42,.55],r:.36,far:1.9,label:'Hide',los:false,fn:()=>{const P=G.P;P.hide?P.leave():P.enter(h);}};L.uses.push(h.use);
 /* breaker, on the back wall */
}
/* getting under a desk does not sound like a locker */
for(const f of ['enter','leave']){const o=Player.prototype[f];Player.prototype[f]=function(...a){const h=f==='enter'?a[0]:this.hide;if(!h||!h.desk)return o.apply(this,a);const p=SND.play,q=(n,z)=>/^locker/.test(n)?p('b:in',Object.assign({},z,{v:.3})):p(n,z);SND.play=q;try{o.apply(this,a);}finally{SND.play=p;}if(this.hm){const s=this.hm.step;this.hm.step=(dt,cp)=>{SND.play=q;try{return s(dt,cp);}finally{SND.play=p;if(this.hide===h)h.use.label='Come out';}};}SND.play('n:drag',{v:.25,lp:900});};}
/* ---- the men: plain figures that are not always where they were ---- */
class Man{
 constructor(p,yaw,mode,hat){const R=this.rig=new NIVE.Rig(),M=NIVE.M;this.on=true;this.skin={bones:R.bones,m:R.m,parts:hat?[M.coat,M.head,M.hat,M.limbs,M.tags,M.face]:[M.coat,M.head,M.limbs,M.face],facePart:M.face,eyes:[hat?.9:0,0],at:p,froze:!hat};this.set(p,yaw,mode);}
 set(p,yaw,mode='att',o={}){const R=this.rig;R.pos=[p[0],p[1]||0,p[2]];R.yaw=typeof yaw==='number'?yaw:Math.atan2(yaw[0]-p[0],yaw[2]-p[2]);R.speed=0;R.still=1;R.roll=o.roll||0;R.jawT=o.jaw||0;R.crouchT=o.cr||0;R.hand=o.hand||{L:'relax',R:'relax'};R.look=o.look||null;R.lookRate=99;R.set(mode,99);R.snap();R.update(.016);R.update(.3);this.skin.m=R.m;this.skin.at=R.pos;VIEW.touch();}
 update(dt){if(this.play)this.play(dt,this.rig);this.skin.m=this.rig.m;}
}
const BUNKS=[[-12.8,-1.55,PI],[-10.4,-1.55,PI],[-8,-1.55,PI],[-12.8,1.55,0],[-10.4,1.55,0],[-8,1.55,0]];
const MEN={list:[],v:0,st:0,make(){this.v=0;this.st=0;this.list=BUNKS.map(([x,z,y])=>new Man([x,0,z],y,'att'));G.dolls=this.list.slice();},
 pose(k){this.st=k;const c=CAMS[3].p;this.list.forEach((m,i)=>{const [x,z,y]=BUNKS[i];m.on=k<3;if(k===0)m.set([x,0,z],y,'att');else if(k===1)m.set([x,0,z],i%2?y:Math.PI/2,'att',{roll:i%3?0:.4,look:i%2?null:c});else if(k===2){const q=[[-9.2,-.9],[-10.2,.3],[-7.9,.2],[-8.8,1.0],[-7.1,-1.2],[-10.9,-.6]][i];m.set([q[0],0,q[1]],c,i%2?'att':'stand',{look:c,roll:[0,.5,-.4,0,.3,-.6][i],hand:{L:'claw',R:'claw'}});}});},
 tick(dt){if(!NW.C.men||NW.running||NW.over||NW.menOut)return;const w=NW.cam===3&&NW.cutT<=0;this.v=clamp(this.v+(w?-.42*dt:dt*(.010+.024*NW.A)*(NW.hr<.35?0:1)),0,3.05);const k=Math.floor(this.v);if(k!==this.st&&!w){if(k===3){this.pose(3);NW.menOut=true;G.run(this.rush(),'men');}else this.pose(k);}},
 /* they come out all at once, to the door that is nearest them */
 *rush(){const at=[-4,1,-1.2];const h=SND.play('nw:boots',{p:at,v:1,loop:true,near:3.4,send:1});G.hint('They are out. <b>WEST DOOR</b>',2.4);let t=0;const T=3.6;while(t<T){t+=G.dt;const k=t/T;h&&h.pos&&h.pos([mix(-9,-3.5,ss(0,.55,k)),1,mix(-1.2,DZ,ss(.4,1,k))]);G.P.shake(.10+.25*k);yield .001;}
  h&&h.stop(.1);if(NW.shut('W')){for(let i=0;i<5;i++){SND.play('nw:hit',{p:[-2.8,1.3,DZ],v:1,near:3});G.P.shake(.7);NW.pw=Math.max(1,NW.pw-1.1);yield rnd.r(.16,.42);}yield .8;SND.play('nw:boots',{p:[-4,1,-1],v:.5,len:1.4,fade:.2});yield 6;this.v=.3;this.st=-1;this.pose(0);NW.menOut=false;return;}
  if(G.god){G.spare();yield 5;this.v=.3;this.pose(0);NW.menOut=false;return;}
  if(NW.cam)NW.leave(true);const P=G.P,N=G.N;G.cancel('ai');G.cancel('ev');N.reset();N.skin.parts=this.list[0].skin.parts;N.place(P.hide?[0,0,1.6]:[-1.9,0,DZ],[P.p[0],0,P.p[2]]);if(P.hide)P.hide.want=1;G.die('men');}
};
