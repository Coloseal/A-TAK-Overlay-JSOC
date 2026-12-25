/* NIGHT WATCH - the place: a guard room in the middle of a closed barracks museum, two doors, one vent, nine cameras */
window.MORE_SIGNS=(add,{txt,plate,sten,scrawl,paper,wear,fit,F,g})=>{
 for(const s of ['MEMORIAL HALL','BARRACKS','MESS HALL','GUARD ROOM','SOUTH PASSAGE'])add('p:'+s,198,44,plate(s));
 add('rules',220,290,(q,w,h)=>{paper(w,h,91,'#cdc3a4');const c='#1d1912',G=g();txt('STANDING ORDERS',w/2,24,'bold 20px '+F.st,'#7d1a12');G.fillStyle=c;G.fillRect(14,38,w-28,1.5);
  ['1. Stay at your post','   until 06:00.','','2. He belongs in his case.','','3. If he is not in his','   case, shut a door.','','4. Green light: pick up.','   Red light: do not.','','5. When he looks for you,','   do not breathe.'].forEach((l,i)=>txt(l,14,56+i*16.6,'bold 13.5px '+F.ty,c,'left'));});
 add('plaque',240,84,(q,w,h)=>{const G=g();G.fillStyle='#8a6a2c';G.fillRect(0,0,w,h);G.fillStyle='#2a1c08';G.strokeStyle='#2a1c08';G.lineWidth=2;G.strokeRect(5,5,w-10,h-10);txt('COMMANDER NIVE',w/2,30,'bold 25px '+F.st,'#1c1204');txt('Site 41.  On loan.  Do not touch.',w/2,60,'bold 12px '+F.ty,'#1c1204');wear(w,h,.35,5);});
 add('nw1',360,84,(q,w,h)=>scrawl(['HE KNOWS WHICH DOOR'],w,h,'#7a1710',201));add('nw2',300,120,(q,w,h)=>scrawl(['ONE MAN','SHORT'],w,h,'#7a1710',202));add('nw3',300,84,(q,w,h)=>scrawl(['UNDER THE DESK'],w,h,'#7a1710',203));
 add('log',150,200,(q,w,h)=>{paper(w,h,95,'#d0c7aa');const G=g();txt('NIGHT GUARD',w/2,16,'bold 14px '+F.ty,'#241f16');G.fillStyle='#241f16';G.fillRect(10,26,w-20,1);['ELLISON','PRUITT','OKONJO','HADLEY','WARREN'].forEach((n,i)=>{txt(n,14,44+i*24,'bold 13px '+F.hw,'#1f2a55','left');txt(i<4?'5 nights':'4 nights',w-14,44+i*24,'11px '+F.ty,'#241f16','right');});txt('41, 41, 41, 41, 41',w/2,180,'bold 11px '+F.ty,'#7d1a12');});
};
/* the guard room doors slide into the wall, and a grille covers the vent */
DOORS.guard={w:1.16,h:2.12,snd:'blast',slide:1};DOORS.shutter={w:.96,h:.86,snd:'gate',slide:1};
Object.assign(PROPS,{
 station:[3.3,.80,.78,1,m=>{m.set(MAT.PAINT,{c:[.30,.35,.33]});m.box(-1.65,.735,-.40,1.65,.78,.40,.010);m.set(MAT.STEEL,{c:[.55,.55,.52]}).box(-1.65,.725,.392,1.65,.782,.408,.003);m.set(MAT.PAINT,{c:[.24,.28,.26]});for(const s of [-1,1]){m.box(s*1.20-.44,.05,-.38,s*1.20+.44,.735,.36,.008);for(let i=0;i<3;i++){m.set(MAT.PAINT,{c:[.29,.34,.31]}).box(s*1.20-.40,.09+i*.215,.355,s*1.20+.40,.285+i*.215,.372,.005);m.set(MAT.STEEL).tube([[s*1.20-.07,.19+i*.215,.37],[s*1.20-.07,.19+i*.215,.395],[s*1.20+.07,.19+i*.215,.395],[s*1.20+.07,.19+i*.215,.37]],.006,6);}m.set(MAT.PAINT,{c:[.24,.28,.26]});}m.box(-.77,.0,-.39,.77,.735,-.37,.003);
  PRINT(m,'log',.92,.784,.10,.19,undefined,{a:.12});PRINT(m,'pp1',-.62,.783,.16,.19,undefined,{a:-.2});PRINT(m,'pp2',-.78,.784,.20,.19,undefined,{a:.35});m.set(MAT.PAINT,{c:[.75,.74,.68],r:.5}).lathe([.56,.78,.24],[[0,0],[.036,0],[.040,.09],[.036,.09],[.033,.012],[0,.012]],16);}],
 crt:[.52,.36,.42,0,(m,o)=>{const w=o.w||.52,h=o.hh||.40,d=.34;m.set(MAT.PAINT,{c:o.c||[.20,.22,.21]});m.box(-w/2,-h/2,0,w/2,h/2,d-.05,.012);m.box(-w/2,h/2-.032,d-.06,w/2,h/2,d,.006);m.box(-w/2,-h/2,d-.06,w/2,-h/2+.045,d,.006);m.box(-w/2,-h/2,d-.06,-w/2+.032,h/2,d,.006);m.box(w/2-.032,-h/2,d-.06,w/2,h/2,d,.006);m.set(MAT.STEEL,{c:[.4,.4,.4]});for(let i=0;i<3;i++)m.cyl([w/2-.06-i*.045,-h/2+.022,d],[w/2-.06-i*.045,-h/2+.022,d+.010],.010,.010,8);}],
 plinth:[1.7,1.7,.16,0,m=>{m.set(MAT.WOOD,{c:[.42,.30,.20]}).box(-.85,0,-.85,.85,.10,.85,.012);m.box(-.80,.10,-.80,.80,.16,.80,.010);m.set(MAT.STEEL,{c:[.9,.74,.42]});for(const x of [-.79,.79])for(const z of [-.79,.79])m.box(x-.016,.16,z-.016,x+.016,2.95,z+.016,.003);for(const y of [2.95]){for(const s of [-.79,.79]){m.box(-.80,y,s-.02,.80,y+.04,s+.02,.004);m.box(s-.02,y,-.80,s+.02,y+.04,.80,.004);}}PIC(m,'plaque',0,.085,.8515,.42,.13);}],
 rope:[.1,.1,.95,0,(m,o)=>{const n=o.n||2,w=o.w||1.6;for(let i=0;i<=n;i++){const x=-w*n/2+i*w;m.set(MAT.STEEL,{c:[.9,.74,.42]}).lathe([x,0,0],[[0,0],[.13,0],[.13,.015],[.03,.03],[.018,.06],[.018,.90],[.034,.92],[.03,.96],[0,.97]],14);if(i<n){const P=[];for(let k=0;k<=8;k++){const t=k/8;P.push([x+t*w,.86-.22*Math.sin(t*PI),0]);}m.set(MAT.FABRIC,{c:[.45,.07,.06]}).tube(P,.017,8,0);}}}],
 flag:[.8,.05,1.6,0,m=>{m.set(MAT.WOOD,{c:[.6,.45,.3]}).cyl([-.5,2.02,.05],[.5,2.02,.05],.016,.016,8);m.set(MAT.FABRIC,{c:[.36,.09,.07]});m.grid((u,v)=>[-.44+u*.88,2.0-v*1.55,.045+.028*Math.sin(u*13)*(.3+v)],18,6,true);PIC(m,'s41',0,1.35,.088,.5,.4,{cut:1});}],
 lampbox:[.3,.12,.4,0,(m,o)=>{m.set(MAT.PAINT,{c:[.60,.50,.14]}).box(-.13,-.18,0,.13,.18,.07,.008);m.set(MAT.PAINT,{c:[.15,.15,.15]}).cyl([0,.05,.07],[0,.05,.085],.062,.062,20);m.set(MAT.PAINT,{c:[.62,.12,.09],r:.6}).cyl([0,.05,.085],[0,.05,.125],.046,.040,20);PIC(m,'volt',0,-.105,.0715,.085);}],
 lever2:[.3,.2,.8,0,m=>{m.set(MAT.PAINT,{c:[.27,.30,.29]}).box(-.09,-.22,0,.09,.22,.06,.006);m.set(MAT.STEEL).box(-.014,-.17,.058,.014,.17,.064,.002);}],
 fusebig:[1.0,.25,1.5,0,m=>{m.set(MAT.PAINT,{c:[.30,.33,.32]}).box(-.5,-.72,0,.5,.72,.09,.010);m.set(MAT.PAINT,{c:[.10,.11,.10]}).box(-.40,-.55,.085,.40,.60,.092,.002);m.set(MAT.STEEL,{c:[.95,.70,.40]});for(const x of [-.2,0,.2])for(const y of [-.32,.30])m.box(x-.035,y-.05,.09,x+.035,y+.05,.14,.004);PIC(m,'volt',0,.66,.0925,.10);}]
});
/* a flat bright glass for a monitor, showing square i of the sheet */
const screenMesh=(i,w,h)=>{const b=new MB(400),c=GFX.cell(i),n=8;b.set(0,{f:0});b.grid((u,v)=>{const x=(u-.5)*w,y=(v-.5)*h,k=(1-(2*u-1)**2)*(1-(2*v-1)**2);return[x,y,.016*k,mix(c[0],c[2],u),mix(c[1],c[3],v)];},n,n);return GFX.mesh(b);};
/* ---- the cameras: where they hang, where they look ---- */
const CAMS=[null,
 {n:'MEMORIAL HALL',room:'mem',p:[4.6,3.05,-8.5],t:[-.1,1.45,-13.6],f:44,ir:2.2,x:50,y:8},
 {n:'NORTH CORRIDOR',room:'nc',p:[4.85,2.35,-6.2],t:[-3.4,1.0,-6.35],f:56,ir:1.7,x:50,y:29},
 {n:'BARRACKS',room:'bar',p:[-5.75,2.75,3.5],t:[-11.4,.75,-1.6],f:66,ir:2.1,x:13,y:44},
 {n:'WEST CORRIDOR',room:'wc',p:[-4.1,2.35,11.8],t:[-3.98,1.0,-1],f:44,ir:3.6,x:33,y:52},
 {n:'MESS HALL',room:'mess',p:[-5.75,2.6,11.5],t:[-11.5,.7,6],f:66,ir:2.6,x:13,y:74},
 {n:'EAST CORRIDOR',room:'ec',p:[4.1,2.35,-4.8],t:[3.98,1.0,9],f:44,ir:3.6,x:67,y:52},
 {n:'GENERATOR',room:'gen',p:[12.0,3.5,11.5],t:[6.4,.9,7],f:62,ir:2.4,x:88,y:74},
 {n:'SOUTH PASSAGE',room:'sc',p:[-4.8,2.15,14.2],t:[1.2,.75,12.5],f:58,ir:1.3,x:50,y:92},
 {n:'GUARD ROOM',room:'post',p:[2.48,2.55,4.18],t:[-.75,.95,.5],f:70,ir:1.2,x:50,y:55}];
const dirTo=(p,t)=>{const d=V.sub(t,p);return[Math.atan2(d[0],-d[2]),Math.atan2(d[1],Math.hypot(d[0],d[2]))];};
for(const c of CAMS)if(c)[c.yaw,c.pitch]=dirTo(c.p,c.t);
const DZ=2.7;/* both doors sit this far south of the north wall */
const BASE={
 rooms:{post:'GUARD ROOM',lobby:'FOYER',wc:'WEST CORRIDOR',ec:'EAST CORRIDOR',nc:'NORTH CORRIDOR',mem:'MEMORIAL HALL',bar:'BARRACKS',mess:'MESS HALL',sto:'STORES',gen:'GENERATOR',sc:'SOUTH PASSAGE',vent:'VENT'},
 build(L){const R=(...a)=>L.room(...a);R('post',-2.7,0,2.7,4.4,{s:'room',h:2.75});R('lobby',-2.7,-5,2.7,-.2,{s:'corr'});R('wc',-5.1,-5,-2.9,12);R('ec',2.9,-5,5.1,12);R('nc',-5.1,-7.4,5.1,-5.2,{s:'corr'});R('mem',-6,-17.4,6,-7.6,{s:'wood',h:3.9});R('bar',-14,-4,-5.3,4,{s:'conc'});R('mess',-14,4.2,-5.3,12,{s:'tile'});R('sto',5.3,-5,12,4.6,{s:'conc'});R('gen',5.3,4.8,12.6,12,{s:'hall',h:3.9});R('sc',-5.1,12.2,5.1,14.5,{s:'conc',h:3.0});R('vent',-.5,4.6,.5,12,{s:'duct'});
  L.link('wc','post',DZ,'guard',{id:'W',open:1});L.link('post','ec',DZ,'guard',{id:'E',open:1});L.link('lobby','post',0,'',{id:'glass',win:true,w:2.3,h:1.0,y:1.0});L.link('post','vent',0,'shutter',{id:'V',open:0,w:.96,h:.86});L.link('vent','sc',0,'',{w:.96,h:.86,id:'mouth'});
  L.link('wc','nc',-4,'',{w:1.9,h:2.3});L.link('nc','ec',4,'',{w:1.9,h:2.3});L.link('nc','lobby',0,'',{w:1.8,h:2.3});L.link('wc','sc',-4,'',{w:1.9,h:2.3});L.link('ec','sc',4,'',{w:1.9,h:2.3});
  L.link('mem','nc',0,'double',{id:'mem',open:1,sign:[null,'MEMORIAL HALL'],w:1.9});L.link('bar','wc',-1.2,'double',{id:'bar',open:1,sign:[null,'BARRACKS']});L.link('mess','wc',8.6,'double',{id:'mess',open:1,sign:[null,'MESS HALL']});L.link('ec','sto',-1.4,'steel',{id:'sto',sign:['STORES',null],lock:'Locked.'});L.link('ec','gen',8.8,'steel',{id:'gen',open:1,sign:['GENERATOR',null]});
  /* guard room */
  L.wall('station','post','n',2.7,{gap:.0});for(const x of [-2.34,-1.60])for(const y of [1.33,1.78])L.hang('crt','post','n',x+2.7,y,{w:.62,hh:.42});for(const x of [1.60,2.34])for(const y of [1.33,1.78])L.hang('crt','post','n',x+2.7,y,{w:.62,hh:.42});{const m=L.R.post.mb;m.at(0,1.012,.18,0);PROPS.crt[4](m,{w:.68,hh:.46,c:[.25,.27,.24]});m.pop();}
  L.put('chair','post',.95,1.32,2,{t:.5,col:0});L.lamp('post','warm',0,2.35,{zone:'post',i:1.35,q:1,r:7});L.lamp('post','desk',-1.12,.34,{y:.78,q:0,zone:'desk',i:.9,sh:false});L.hang('rules','post','s',1.05,1.55,{w:.46});L.hang('clock','post','n',2.7,2.36);L.wall('cabinet','post','s',4.7,{s:.3});L.wall('cabinet','post','s',5.15,{s:.6,open:1});L.put('coat','post',-2.36,4.06,1,{t:-.6});L.hang('notice','post','s',3.95,1.55);L.hang('nw1','post','w',.95,1.85,{w:.9});
  for(const [s,a] of [['w',3.72],['e',3.72]])L.hang('lampbox','post',s,a,1.28);L.hang('lever2','post','s',3.42,1.05);L.hang('horn','post','e',1.35,2.35);L.horn('post','w',1.35,2.4);
  /* foyer behind the glass */
  L.lamp('lobby','tube',0,-3.6,{bad:2,i:.35,id:'lob'});L.wall('bench','lobby','w',2.4);L.wall('rope','lobby','n',1.0,{n:1,w:1.0});L.hang('board','lobby','e',2.4,1.75,{w:2.4});L.hang('frame','lobby','w',2.4,1.75);
  /* corridors */
  for(const [z,b] of [[-3.4,1],[7.4,0]])L.lamp('wc','tube',-4,z,{q:1,bad:b,i:.55});L.lamp('wc','tube',-4,2.4,{q:1,bad:1,i:.38});for(const [z,b] of [[-3.0,0],[10.4,1]])L.lamp('ec','tube',4,z,{q:1,bad:b,i:.55});L.lamp('ec','tube',4,2.6,{q:1,bad:1,i:.38});L.lamp('nc','tube',-2.6,-6.3,{bad:1,i:.5});L.lamp('nc','tube',2.8,-6.3,{bad:0,i:.45});
  L.wall('radiator','wc','w',6.6);L.hang('frame','wc','w',8.4,1.7);L.hang('frame','wc','w',6.0,1.7);L.hang('po1','wc','e',3.6,1.55,{w:.6});L.wall('bench','wc','w',15.4);L.hang('nw2','wc','e',13.2,1.6,{w:1.3});L.wall('drum','wc','e',14.6);
  L.hang('frame','ec','e',7.4,1.7);L.hang('po2','ec','w',3.6,1.55,{w:.6});L.wall('locker','ec','e',10.3,{s:.2});L.wall('locker','ec','e',10.8,{s:.6});L.hide('ec','e',11.8);L.hide('ec','w',14.8);L.wall('radiator','ec','w',11.6);L.wall('crate','ec','w',16.2,{h:.7});L.horn('ec','w',12.6);L.horn('wc','w',10.8);L.horn('nc','n',1.4);
  L.hang('frame','nc','n',2.6,1.7);L.hang('frame','nc','n',7.8,1.7);L.wall('bench','nc','n',8.6);L.wall('bench','nc','n',1.6);
  /* memorial hall */
  L.put('plinth','mem',0,-13.6,0,{});L.lamp('mem','warm',0,-12.7,{y:3.8,zone:'case',i:4.2,r:8});L.lamp('mem','warm',-4,-10,{y:3.8,zone:'main',i:.35,bad:1});for(const [x,q] of [[-1.7,0],[1.7,0]])L.put('rope','mem',x,-12.2,0,{n:1,w:1.4});L.hang('board','mem','n',6,2.0,{w:3.6,h:1.8});for(const a of [1.2,10.8])L.hang('flag','mem','n',a,.9);for(const a of [2,4.4,6.8])for(const s of ['w','e'])L.hang('frame','mem',s,a,1.9);L.wall('bench','mem','w',8.4);L.wall('bench','mem','e',8.4);L.wall('crate','mem','w',1,{h:.8,pic:'s41'});
  /* barracks */
  for(const a of [1.2,3.6,6.0]){L.wall('bunk','bar','n',a,{s:a*3});L.wall('bunk','bar','s',a,{s:a*5});}L.lamp('bar','red',-14,0,{side:'w',y:2.3,i:.9});L.lamp('bar','tube',-9.6,0,{y:3.0,bad:2,i:.35});for(const a of [2.4,4.8])for(const s of ['n','s'])L.wall('locker','bar',s,a,{s:a});L.hang('s41','bar','w',4,1.7,{w:1,cut:1});L.hang('notice','bar','e',6.4,1.5);
  /* mess hall */
  for(const [x,z] of [[-11.6,6.3],[-8.2,6.3],[-11.6,9.6],[-8.2,9.6]]){L.put('table','mess',x,z,0,{});L.put('bench','mess',x,z-.72,0);L.put('bench','mess',x,z+.72,0);}L.lamp('mess','cold',-9.9,8,{bad:1,i:.4});L.wall('sink','mess','w',2);L.wall('sink','mess','w',3);L.hang('po1','mess','w',5.4,1.55,{w:.6});{const m=L.R.mess.mb;m.at(-11.6,.755,6.3,0);PROPS.plates[4](m,{n:6});m.pop();m.at(-8.2,.755,9.6,0);PROPS.cans[4](m,{n:6});m.pop();}
  /* generator */
  L.put('gen','gen',9.3,8.4,1);L.lamp('gen','warm',7.4,6.6,{y:3.7,drop:.8,i:.9});L.lamp('gen','warm',10.8,10.4,{y:3.7,i:.7,bad:1});L.hang('fusebig','gen','e',2.6,1.35);L.lamp('gen','red',12.6,7.4,{side:'e',y:2.55,zone:'fuse',i:1.3});L.wall('panel','gen','n',5.4,{a:'pan1',b:'pan2'});L.wall('drum','gen','n',.6);L.wall('drum','gen','n',1.3,{c:C.dgreen});L.wall('drum','gen','s',5.2,{c:C.dgreen});L.wall('drum','gen','s',4.5);L.wall('toolbox','gen','s',1.4);L.hide('gen','s',2.6);L.hide('gen','n',3.4);L.wall('crate','gen','w',1.2,{h:.8});L.horn('gen','n',4.4,2.9);
  /* stores, south passage */
  L.wall('shelf','sto','n',2);L.wall('shelf','sto','n',4);
  L.lamp('sc','wall',0,14.5,{side:'s',y:2.2,i:.7});L.lamp('sc','wall',-4.4,14.5,{side:'s',y:2.2,i:.45,bad:2});L.wall('drum','sc','s',7.6);L.wall('drum','sc','s',8.3,{c:C.dgreen});L.wall('crate','sc','s',2.4,{h:.7});L.decal('sc','drag','f',5.1,.9,.8,{h:1.7});L.decal('sc','nw3','s',6.2,1.7,1.7);L.wall('jerry','sc','n',7.4);
  for(const [r,o] of [['post',{k:.45,web:0}],['lobby',{k:.7}],['wc',{k:.8}],['ec',{k:.8}],['nc',{k:.8}],['mem',{k:.4}],['bar',{}],['mess',{lit:0}],['gen',{k:.7}],['sc',{}]])L.dress(r,o);},
 /* things that need the finished level: screens, the case, buttons, the phone */
 fit(L){const NWm=this;for(const [k,d] of [['mem',-1],['bar',-1],['mess',-1]]){const l=L.door(k);l.dir=l.was=d;l._lf=null;}L.power={main:1,post:1,desk:1,case:1,fuse:1};
  /* nobody walks out of the guard room without a reason: a bar at shin height that only stops you */
  NWm.bars=[L.col(-2.82,DZ-.7,-2.74,DZ+.7,.41,.54,{nav:false,los:false}),L.col(2.74,DZ-.7,2.82,DZ+.7,.41,.54,{nav:false,los:false})];
  L.col(-.6,4.38,.6,4.5,0,.95,{nav:false,los:false});
  /* the wall of monitors: top row 1 2 6 7, bottom row 3 4 8 5 */
  NWm.scr=[];const put=(i,p,w,h)=>{const g={mesh:screenMesh(i-1,w,h),m:M4.trs(p,0),e:[1.5,1.6,1.5],k:5,tex:'cam'};L.free.push(g.mesh);L.dyn.push({mesh:null,glow:[g],m:M4.id(),room:L.R.post});NWm.scr[i]=g;return g;};
  const sw=.55,sh=.34,z=.31;[[1,-2.34,1.78],[2,-1.60,1.78],[3,-2.34,1.33],[4,-1.60,1.33],[6,1.60,1.78],[7,2.34,1.78],[8,1.60,1.33],[5,2.34,1.33]].forEach(([i,x,y])=>put(i,[x,y+.006,z],sw,sh));put(9,[0,1.019,.18+.31],.61,.38);
  /* the glass case; the front comes away when he does */
  NWm.pane=[];const G=(a,b)=>{const m=new MB(8);m.set(0,{f:0});m.quad([a[0],.16,a[1]],[b[0],.16,b[1]],[b[0],2.95,b[1]],[a[0],2.95,a[1]]);const q={mesh:GFX.mesh(m),k:4,e:[.016,.019,.018],a:.35,rooms:[L.R.mem]};L.glass.push(q);return q;};const X=.78,Z=-13.6;NWm.pane.push(G([-X,Z+X],[X,Z+X]),G([-X,Z-X],[-X,Z+X]),G([X,Z+X],[X,Z-X]));
  L.col(-.85,Z-.85,.85,Z-.76,0,3,{los:false});L.col(-.85,Z-.85,-.76,Z+.85,0,3,{los:false});L.col(.76,Z-.85,.85,Z+.85,0,3,{los:false});
  /* you, as the ninth camera sees you */
  NWm.me=L.thing('post',once('guardman',m=>{const c=[.16,.18,.14];m.set(MAT.FABRIC,{c});for(const s of [-1,1]){m.tube([[s*.10,.05,0],[s*.105,.48,.02],[s*.095,.90,0]],u=>.062+.024*u,12);m.tube([[s*.19,1.40,0],[s*.255,1.16,.02],[s*.20,1.02,-.24]],u=>.056-.014*u,10);m.set(MAT.CARD,{c:[.8,.62,.5]}).ball([s*.195,1.01,-.27],.045,10);m.set(MAT.RUBBER,{c:[.2,.2,.2]}).box(s*.10-.05,0,-.17,s*.10+.05,.09,.09,.02);m.set(MAT.FABRIC,{c});}
   m.push(M4.sc(1,1,.66)).lathe([0,0,0],[[0,.86],[.165,.88],[.17,1.05],[.205,1.30],[.20,1.42],[.10,1.50],[.055,1.53],[.055,1.58]],20).pop();m.set(MAT.CARD,{c:[.8,.62,.5]}).push(M4.mul(M4.tr(0,1.66,0),M4.sc(.86,1.12,1))).ball([0,0,0],.105,16).pop();m.set(MAT.FABRIC,{c:[.10,.11,.09]}).lathe([0,1.70,0],[[.112,0],[.116,.03],[.125,.075],[.10,.105],[0,.115]],20);m.box(-.085,1.700,-.185,.085,1.710,-.08,.004);}),M4.id(),{hide:true});
  return this;}
};
