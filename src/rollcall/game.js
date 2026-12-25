/* ROLL CALL - holds it all together: chapters, scripts that wait and go on, radio, loudspeakers, dying, saving */
const FACE_C=[0,2.33,.16];
const CH=[];/* the chapters, filled in by their own files */
const G={state:'boot',time:0,frame:0,dt:.016,L:null,P:null,N:null,ch:0,cp:0,tags:0,ends:0,top:1,hard:false,set:{shake:1,fov:66,bright:10,sens:10,sub:true,inv:false,safe:false,q:0,vol:.7,mute:false},co:[],hooks:{},prompt:null,tab:0,snap:null,rq:[],rb:false,items:[],dolls:[],peekT:20,
 /* ---- things that happen over time: a script yields seconds, or a question to wait for ---- */
 run(g,tag){const o={g,w:0,q:null,tag,end:false};this.co.push(o);return o;},
 cancel(tag){this.co=this.co.filter(o=>o.tag!==tag);},
 tickCo(dt){for(const o of this.co.slice()){if(o.end||!this.co.includes(o))continue;if(o.w>0){o.w-=dt;if(o.w>0)continue;}if(o.q){if(!o.q())continue;o.q=null;}let n=0;while(n++<20){const r=o.g.next();if(r.done){o.end=true;break;}const v=r.value;if(typeof v==='number'){o.w=v;if(v>0)break;}else if(typeof v==='function'){if(v())continue;o.q=v;break;}else if(v&&v.next){const up=o.g;o.g=(function*(){yield*v;yield*up;})();}else break;}}this.co=this.co.filter(o=>!o.end);},
 on(e,...a){const h=this.hooks[e];if(h)h(...a);},
 noise(p,r,k){if(this.N&&this.N.on)this.N.heardIt({p,r,k});this.on('noise',p,r,k);},
 goal(t,n,m){UI.goal(t,n,m);if(t){SND.play('take',{v:.22});}},
 hint(k,s){const H={hold:'<b>SPACE</b> hold your breath',torch:'<b>F</b> torch',duck:'<b>C</b> duck',run:'<b>SHIFT</b> run',tab:'<b>TAB</b> tablet',hide:'Get out of sight. Lockers will hide you.',still:'<b>STAND STILL</b>',flare:'<b>G</b> light a flare'}[k]||k;this.hs=this.hs||{};if(k!=='hold'&&k!=='still'&&this.hs[k])return;this.hs[k]=1;UI.tip(H,s||(k==='hold'?.6:5));},
 /* ---- the voice on the radio ---- */
 hale(t,o={}){this.rq.push([t,o]);},
 get talking(){return this.rb||this.rq.length>0;},
 *radio(){for(;;){yield ()=>this.rq.length>0;this.rb=true;const [t,o]=this.rq.shift();SND.play('squelch',{v:.22,bus:'vox'});yield .12;let ln=0,ok=false,h=null;const vo=Object.assign({f0:104,sp:1.13,br:.07,via:'radio',k:this.fuzz||.5,fall:.18},o.v||{});SND.say(t,vo,{v:o.vol||.42,bus:'vox'},(q,d)=>{ok=true;h=q;ln=d||0;});const t0=this.time;yield ()=>ok||this.time-t0>.8;UI.sub(o.who||'HALE',o.sub||t,30);yield Math.max(ln,(o.sub||t).length*.047+.5);UI.sub();SND.play('roger',{v:.13,bus:'vox'});yield o.gap===undefined?.45:o.gap;this.rb=false;}},
 /* ---- his voice, out of the horns on the walls ---- */
 pa(t,o={}){const L=this.L,P=this.P;const S=(L.pas.length?L.pas:[[P.p[0]+6,2.4,P.p[2]]]).map(p=>[V.dist(p,P.p),p]).sort((a,b)=>a[0]-b[0]).slice(0,3);const go=(b,d)=>{S.forEach(([q,p],i)=>SND.play('voice',{buf:b,p,v:(o.vol||1)*[1,.7,.45][i],near:5,send:1.1,d:(o.wait||0)+i*.05+q/340,fix:1}));if(!o.mute)UI.sub(o.who===undefined?'LOUDSPEAKER':o.who,o.sub||t,d+.6,true);};
  const rec=o.rec&&SND.has(o.rec);if(rec){SND.play(o.rec,{p:S[0][1],near:5,send:1.2,v:1,fix:1});UI.sub('LOUDSPEAKER',o.sub||t,3,true);return;}SND.voice(t,Object.assign({f0:60,size:1.2,sp:.66,br:.16,rough:.38,via:'horn',fall:.28},o.v||{}),b=>b&&go(b,b.duration));},
 chime(){for(const p of this.L.pas.slice(0,3))SND.play('chime',{p,v:.5,near:4,send:1});},
 /* ---- papers and tags ---- */
 read(t,b){this.state='note';UI.note(t,b);SND.play('paper',{v:.6});this.noteT=.25;},
 tag(i,name){const b=1<<i;if(this.tags&b)return;this.tags|=b;SND.play('tag',{v:.6});let n=0;for(let k=0;k<15;k++)if(this.tags>>k&1)n++;UI.pop('DOG TAG  '+n+' / 15',name);APP.save();},
 useDoor(l){const L=this.L,P=this.P,c=[l.cx,1.1,l.cz];if(l.fn){l.fn(l);return;}if(l.open>.5){L.setDoor(l,false);this.noise(c,3,'door');return;}if(l.lock||l.jam){SND.play('locked',{p:c,v:.6});this.noise(c,4,'door');if(l.lock&&l.lock!==true)UI.sub('',l.lock,2.6);return;}L.setDoor(l,true,P.p);SND.play('door:'+DOORS[l.k].snd,{p:c,v:.62});this.noise(c,l.k==='steel'?6:4.5,'door');},
 /* ---- making and changing chapters ---- */
 clear(){this.calm=false;this.co=[];this.rq=[];this.rb=false;this.hooks={};this.items=[];this.dolls=[];this.prompt=null;this.relentless=false;this.ghost=false;this.noTorch=false;this.noHands=false;this.zoom=0;this.fuzz=.5;this.tab=0;this.tabOn=false;this.noTab=false;this.shut=0;this.mood=null;this.dark=1;this.flare=null;VIEW.extra.glow=[];VIEW.extra.lights=[];VIEW.extra.parts=[];if(this.L){this.L.dispose();this.L=null;}},
 load(ch,cp,snap){SND.hush(.25);this.clear();this.ch=ch;this.cp=cp;const C=CH[ch-1];const L=this.L=new Level({seed:40+ch});C.build(L,this);L.build();L.onShut=l=>{const c=[l.cx,1.1,l.cz];SND.play('shut:'+DOORS[l.k].snd,{p:c,v:l.fast?1:.6,send:.8});this.noise(c,l.k==='steel'?7:5,'door');};
  this.N.reset();const s=snap&&snap.s?JSON.parse(JSON.stringify(snap.s)):{};this.s=s;UI.wipe();const at=C.start(this,L,cp,s)||{};const p=snap&&snap.p||at.p||[0,0,0],y=snap&&snap.p?snap.yaw:at.yaw||0;this.P.reset(p,y);this.P.room=L.roomAt(p[0],p[2]);if(at.after)at.after();this.snap={cp,s:JSON.parse(JSON.stringify(s)),p:p.slice(),yaw:y};this.P.fear=0;this.P.fearT=0;SND.hear=(q,e)=>L.heard(q,e);if(C.bed)SND.bed(C.bed);this.run(this.radio());this.run(this.mumble());GFX.cut();L.update(.016,this.time);this.warm=3;},
 /* saved while you sit in a locker (or climb in or out): you come back in front of it, not inside its walls */
 checkpoint(n,s){const P=this.P,p=P.hide?P.hide.out:P.hm&&P.hmo||P.p;this.cp=n;this.snap={cp:n,s:JSON.parse(JSON.stringify(s||this.s||{})),p:[p[0],0,p[2]],yaw:this.P.yaw};APP.save();},
 begin(ch,cp=0,snap){const G=this;if(!snap&&CH[ch-1].solo&&!CH[ch-1].solo.includes(cp))cp=0;/* these checkpoints need what you had done */G.state='card';G.top=Math.max(G.top,ch);UI.scr(null);UI.black(1);const C=CH[ch-1];const show=!snap&&cp===0;if(show)UI.card('CHAPTER '+['ONE','TWO','THREE','FOUR','FIVE'][ch-1],C.name,C.line);G.wake=G.time+(show?3.1:.35);G.load(ch,cp,snap);G.after=()=>{UI.noCard();UI.again();G.state='play';G.fadeT=1;APP.save();APP.grab();};},
 next(){if(this.ch<CH.length)this.begin(this.ch+1,0);else this.credits();},
 /* ---- he has you ---- */
 /* play testing only (PlayTest=1 in the settings file): nothing can kill you, the game says when it would have */
 spare(){if(this.time<(this.spT||0))return;this.spT=this.time+3;UI.tip('<b>GOD MODE</b> he had you there',2);SND.play('hit:peek',{v:.5});this.P.shake(.4);},
 die(how){const P=this.P,N=this.N,G=this;if(P.dead||this.state!=='play')return;if(this.god){this.spT=this.time<(this.spT||0)?this.spT:0;this.spare();if(P.hide)P.hide.want=0;if(this.relentless){N.stop(()=>P.p);N.warm=2;}else N.flee();return;}P.dead=true;this.on('die',how);SND.hunt(false);SND.tension(0);N.st='kill';N.path=null;N.on=true;const R=N.rig;this.co=this.co.filter(o=>o.tag==='keep');this.rq=[];UI.sub();UI.tip();UI.goal();this.tabOn=false;
  const cam=P.cam.slice(),hid=P.hide;let t=0,st=0;if(hid){P.hide=null;P.p=[hid.out[0],0,hid.out[2]];hid.want=1;}
  /* he is turned to face you, close enough to smell */
  const yw=hid?hid.yaw:Math.atan2(N.pos[0]-cam[0],-(N.pos[2]-cam[2]));const f=[Math.sin(yw),0,-Math.cos(yw)];const p0=N.pos.slice();let sp=[cam[0]+f[0]*.60,0,cam[2]+f[2]*.60];const y1=Math.atan2(cam[0]-sp[0],cam[2]-sp[2]);N.under=0;N.y0=0;N.freeze=false;N.pose=null;SND.play('n:grab',{v:1});P.shake(1.2);if(how==='water'){SND.play('surge',{v:1});FX.splash([N.pos[0],this.L.water?this.L.water.y:0,N.pos[2]],60,1.6);}SND.duck(.05,3);R.crouchT=.55;R.neckT=.05;R.jawT=0;R.hand={L:'claw',R:'claw'};/* when the jaw opens his head tips back, so you look up into it */let lift=0;N.look=()=>lift?[P.cam[0],P.cam[1]+lift,P.cam[2]]:P.cam;N.rollT=0;R.lookRate=18;R.set('reach',22);R.still=1;const S0=G.set;const drop=P.eye<1.2?1:0;
  /* first only the calm printed face, close enough to touch; then what is under it */
  let q=cam.slice(),aim=null;const fc=()=>R.spot('head',FACE_C);
  P.over=(dt,C)=>{t+=dt;const k=ss(0,.16,t),op=ss(.98,1.16,t),go=ss(1.16,1.62,t);lift=.56*op;R.pos[0]=mix(p0[0],sp[0],k);R.pos[2]=mix(p0[2],sp[2],k);R.pos[1]=drop?-.7*k:0;R.yaw=R.yaw+angd(R.yaw,y1)*k;const a=fc(),n=V.norm([-f[0],.02,-f[2]]);const w=V.mad(V.add(a,[0,-.02-.30*op,0]),n,mix(.60,.27,go));q=V.mix(cam,w,k);const tr=.0025+op*.022;q[0]+=(rnd()-.5)*tr;q[1]+=(rnd()-.5)*tr;const tg=V.add(a,[0,-.03-.13*op,0]);aim=aim?V.mix(aim,tg,1-Math.exp(-16*dt)):tg;const d=V.sub(aim,q);C.p=q;C.yaw=Math.atan2(d[0],-d[2]);C.pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]));C.fov=mix(56,40,ss(0,.95,t)*(1-op))*DEG;C.roll=.035*Math.sin(t*2.1)+op*.05*Math.sin(t*37);P.cam=q;const rt=[Math.cos(C.yaw),0,Math.sin(C.yaw)];
   /* his left hand is on your right */for(const [h,x] of [['hL',1],['hR',-1]])R.reach(h,R.toLocal(V.add(q,V.add(V.mul(rt,x*mix(.30,.40,op)),[f[0]*mix(.10,.20,op),mix(-.16,.02,op),f[2]*mix(.10,.20,op)]))),k,null,null);
   const F=VIEW.S.flash;P.tl=1;F.p=V.add(q,V.add(V.mul(rt,.14),[0,-.12,0]));F.d=V.norm(V.sub(aim,F.p));F.r=V.norm(V.cross(F.d,[0,1,0]));F.u=V.cross(F.r,F.d);F.i=t<.05?0:4.2*(op>.5?(hash1(Math.floor(t*28))<(S0.safe?0:.35)?.08:1):hash1(Math.floor(t*13))<.10?.45:1);F.b=aim;F.bc=[.010,.010,.008];
   if(st===0&&t>.12){st=1;SND.play('n:in',{v:.9});}if(st===1&&t>.90){st=2;SND.play('n:jaw',{v:1});R.jawT=1;R.still=0;}if(st===2&&t>1.16){st=3;SND.play('n:scream',{v:1});if(SND.has('v:scream'))SND.play('v:scream',{v:.9});SND.play('hit:big',{v:.8});R.tw=.6;P.shake(1.2);}if(t>1.78&&st===3){st=4;G.dieEnd(how);}};},
 dieEnd(how){const G=this;UI.black(1);SND.hush(.05);G.state='dead';const n=41+(G.lives=(G.lives||0)+1);G.deadT=0;const C=CH[G.ch-1];G.deadText='SITE 41 / NIGHT ROLL\n--------------------\nSTRENGTH      42\nPRESENT       42\nABSENT         0\n\nALL ACCOUNTED FOR';UI.dead('');SND.play('hit:low',{v:.6});},
 /* murmurs now and then, never the same place twice */
 *mumble(){for(;;){yield rnd.r(14,34);const C=CH[this.ch-1];if(this.state!=='play'||!C||C.still||this.P.dead)continue;const a=rnd()*TAU,d=rnd.r(9,20),p=[this.P.p[0]+Math.cos(a)*d,rnd.r(1,3),this.P.p[2]+Math.sin(a)*d];SND.play(rnd.p(C.far||['groan','bang','groan','drip']),{p,v:rnd.r(.25,.6),near:4,send:1.1,lp:rnd.r(500,1600)});}},
 /* ---- lamps ---- */
 lampsOff(z,clunk){for(const l of this.L.lamps)if(l.zone===z&&l.lv>.1){if(clunk)SND.play('lampdie',{p:l.p,v:.5});}this.L.power[z]=0;},
 lampsOn(z){this.L.power[z]=1;for(const l of this.L.lamps)if(l.zone===z){l.warm=rnd.r(.1,1.0);l.dirty=true;if(l.k==='tube')SND.play('lampon',{p:l.p,v:.4,d:l.warm*.4});}},
 where(r){const n=CH[this.ch-1].rooms;return n&&n[r.id]||'SITE 41';},
 /* he comes to where you are, looks about, listens at the locker you are in, and leaves again */
 *prowl(from,o={}){const N=this.N,P=this.P,L=this.L;N.form(o.form||'coat');N.place(from,[P.p[0],0,P.p[2]]);N.hunt();N.force=1;N.suspect(P.p.slice(),1);N.wait=o.wait||.2;L.beat=o.beat||[from];let t=0,out=0;const T=o.t||60;yield ()=>{t+=this.dt;if(N.st==='chase'||N.st==='yank'){out=0;return false;}if(!N.force)out+=this.dt;return (out>5&&N.d>(o.far||9)&&!P.looksAt(N.head(),.3,40)&&!L.sees(N.head(),P.cam))||(t>T&&!L.sees(N.head(),P.cam)&&!P.hide);};N.gone();SND.hunt(false);},
 /* ends the chapter in the dark */
 *out(t=1.6){for(let k=0;k<1;k+=this.dt/t){this.shut=k;yield .001;}this.shut=1;this.P.ctl=false;SND.hush(.8);yield .7;this.next();},
 credits(){this.state='end';}
};
