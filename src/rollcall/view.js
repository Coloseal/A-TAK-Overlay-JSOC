/* ROLL CALL - from the plan to the picture: what is in sight, which lamps reach it, what throws a shadow */
const VIEW=(()=>{
 const S={cam:{p:[0,1.62,0],yaw:0,pitch:0,roll:0,fov:66*DEG},flash:{p:[0,1.4,0],d:[0,0,-1],r:[1,0,0],u:[0,1,0],tan:Math.tan(43*DEG),i:56,c:[1,.93,.80],range:26,b:null,bc:[0,0,0]},lights:[],list:[],skins:[],decals:[],view:[],glow:[],parts:[],dust:1,dustC:[0,0,0],wet:.45,dirt:1,amb:[.0034,.0042,.0047],fogA:[.0006,.0008,.0009],fog:.030,near:.004,face:[0,0,0],time:0,dt:.016,cut:false,shaky:0,water:null,post:{exp:1}};
 let L=null,vis=new Set(),skin=[],stamp=0;const extra={glow:[],lights:[],parts:[]};
 const rd=(r,p)=>Math.hypot(Math.max(r.x0-p[0],0,p[0]-r.x1),Math.max(r.z0-p[2],0,p[2]-r.z1));
 const leafs=l=>{if(l._lo!==l.open||l._ld!==l.dir||!l._lf){l._lf=L.leafs(l);l._lo=l.open;l._ld=l.dir;}return l._lf;};
 /* rooms a lamp shines into, found again only when a door has moved */
 const reach=l=>{if(l._rs===undefined||l._rs!==stamp){l._rs=stamp;l._rm=[...L.flood(l.p,0,PI,l.room)].filter(r=>rd(r,l.p)<l.r);}return l._rm;};
 const fill=(set,out)=>{const D=new Set();for(const r of set){if(r.mesh)out.push(r);for(const l of r.links)if(l.k&&!l.win&&!D.has(l)){D.add(l);for(const q of leafs(l))out.push(q);}}for(const d of L.dyn)if(!d.hide&&d.mesh&&(!d.room||set.has(d.room)))out.push(d);for(const l of L.lamps)if(l.hang&&set.has(l.room))out.push({mesh:l.hang,m:l.fm2});return out;};
 S.casters=(p,r,l)=>{const set=l===S.flash?vis:l.room?new Set(reach(l)):vis;return{list:fill(set,[]),sk:skin.filter(s=>s.near===undefined||V.d2(s.at,p)<r+1.5)};};
 S.moving=l=>L.moving(l)||skin.some(s=>V.d2(s.at,l.p)<l.r+1.2&&!(s.froze&&s.fz===l._fz))||L.dyn.some(d=>d.live&&V.dist([d.m[12],d.m[13],d.m[14]],l.p)<l.r+.5)||l.k==='bulb'&&l.swing>0;
 function half(c,as){const ty=Math.tan(c.fov/2),tx=ty*as,cp=Math.cos(c.pitch),sp=Math.sin(c.pitch);let h=0;for(const y of [-ty,ty]){const f=cp-y*sp;if(f<=.05)return PI;h=Math.max(h,Math.atan2(tx,f));}return Math.min(PI,h+.06+Math.abs(c.roll));}
 /* fills the scene for this frame; o.skins: figures to draw [{at,room,...}] */
 function set(level,o={}){L=level;if(L!==S._l)S.room=null;/* never the room of the level before */if(L.stir&&L.stir.length||L!==S._l){stamp++;S._l=L;}const c=S.cam,room=L.roomAt(c.p[0],c.p[2],S.room);S.room=room;const as=GFX.res[0]/GFX.res[1]||2;vis=L.flood(c.p,c.yaw,half(c,as),room);S.vis=vis;
  S.list=fill(vis,[]);S.decals=[];for(const r of vis)if(r.dm)S.decals.push({mesh:r.dm,m:r.m});for(const d of L.dyn)if(d.decal&&!d.hide&&(!d.room||vis.has(d.room)))S.decals.push({mesh:d.decal,m:d.m});
  skin=o.skins||[];S.skins=skin.filter(s=>{for(const r of vis)if(rd(r,s.at)<1.1)return true;return false;});
  S.lights=[];S.glow=[];for(const l of L.lamps){if(l.i>.003||l.lv>.003){const rm=reach(l);if(rm.some(r=>vis.has(r)))S.lights.push(l);}if(vis.has(l.room))for(const g of l.glow)if(g.m){const k=l.lv*g.e;S.glow.push({mesh:g.mesh,m:g.m,e:[l.c[0]*k+.004,l.c[1]*k+.004,l.c[2]*k+.004]});}}
  for(const l of extra.lights)S.lights.push(l);
  for(const g of L.glass)if(g.rooms.some(r=>vis.has(r)))S.glow.push(g);for(const d of L.dyn)if(d.glow&&!d.hide&&(!d.room||vis.has(d.room)))for(const g of d.glow)S.glow.push({mesh:g.mesh,m:g.m||d.m,e:g.e,k:g.k,t:g.t,a:g.a,tex:g.tex});for(const g of extra.glow)S.glow.push(g);
  S.parts=extra.parts;S.water=L.water;return S;}
 return {S,set,extra,get vis(){return vis;},sees:r=>vis.has(r),rd,touch:()=>{stamp++;for(const l of L?L.lamps:[])l.dirty=true;}};
})();
