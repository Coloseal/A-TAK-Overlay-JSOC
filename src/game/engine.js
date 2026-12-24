/* Small 3D engine for the game: written for this app, no outside code. Everything is drawn with WebGL 2. */
var R=(function(){
'use strict';
var gl=null,E={ok:false,q:2,scale:1};
/* ---------- matrices (column by column, like WebGL wants them) ---------- */
var M={
 id:function(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);},
 mul:function(a,b,o){o=o||new Float32Array(16);var t=(o===a||o===b)?new Float32Array(16):o;for(var c=0;c<4;c++)for(var r=0;r<4;r++)t[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];if(t!==o)o.set(t);return o;},
 tr:function(x,y,z){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);},
 sc:function(x,y,z){return new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]);},
 rx:function(a){var c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]);},
 ry:function(a){var c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]);},
 rz:function(a){var c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]);},
 /* turn order: y, then x, then z */
 eul:function(x,y,z){return M.mul(M.mul(M.ry(y),M.rx(x)),M.rz(z));},
 trs:function(p,r,s){var m=M.eul(r[0],r[1],r[2]);if(s){for(var i=0;i<12;i++)m[i]*=s;}m[12]=p[0];m[13]=p[1];m[14]=p[2];return m;},
 pt:function(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];},
 dir:function(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];},
 basis:function(x,y,z,p){return new Float32Array([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,p[0],p[1],p[2],1]);},
 rinv:function(m){var o=new Float32Array(16);for(var r=0;r<3;r++)for(var c=0;c<3;c++)o[c*4+r]=m[r*4+c];for(r=0;r<3;r++)o[12+r]=-(o[r]*m[12]+o[4+r]*m[13]+o[8+r]*m[14]);o[15]=1;return o;},
 persp:function(f,a,n,fr){var t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/a;o[5]=t;o[10]=(fr+n)/(n-fr);o[11]=-1;o[14]=2*fr*n/(n-fr);return o;},
 ortho:function(l,r,b,t,n,f){var o=new Float32Array(16);o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);o[15]=1;return o;},
 look:function(e,c,u){var z=V.nrm(V.sub(e,c)),x=V.nrm(V.crs(u,z)),y=V.crs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]);}
};
var V={
 add:function(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];},sub:function(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];},mul:function(a,s){return [a[0]*s,a[1]*s,a[2]*s];},
 dot:function(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];},crs:function(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];},
 len:function(a){return Math.sqrt(V.dot(a,a));},nrm:function(a){var l=V.len(a)||1;return l!==l?[0,1,0]:[a[0]/l,a[1]/l,a[2]/l];},mix:function(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
};
function hex(c){if(typeof c!=='string')return c;var n=parseInt(c.slice(1),16);return [(n>>16)/255,((n>>8)&255)/255,(n&255)/255];}

/* ---------- mesh builder ----------
   a corner is: place(3) direction(3) picture(2) + colour(4 bytes, last = glow) + bone a, bone b, mix, picture layer (4 bytes) */
function Mesh(){this.f=[];this.b=[];this.i=[];this.n=0;this.m=null;this.bone=0;this.bone2=0;this.w=0;this.col=[1,1,1];this.glow=0;this.layer=0;this.uvs=1;this.stack=[];}
Mesh.prototype={
 set:function(o){for(var k in o)this[k]=k==='col'?hex(o[k]):o[k];return this;},
 push:function(m){this.stack.push(this.m);this.m=this.m?M.mul(this.m,m):m;return this;},
 pop:function(){this.m=this.stack.pop();return this;},
 v:function(p,n,u,vv,w){
  if(this.m){p=M.pt(this.m,p);n=V.nrm(M.dir(this.m,n));}
  this.f.push(p[0],p[1],p[2],n[0],n[1],n[2],u||0,vv||0);var c=this.col;
  this.b.push(Math.min(255,Math.max(0,c[0]*255)),Math.min(255,Math.max(0,c[1]*255)),Math.min(255,Math.max(0,c[2]*255)),this.glow*255,this.bone,this.bone2,(w===undefined?this.w:w)*255,this.layer);
  return this.n++;
 },
 tri:function(a,b,c){this.i.push(a,b,c);},
 q:function(a,b,c,d){this.i.push(a,b,c,a,c,d);},
 /* flat four-cornered face, corners given anti-clockwise seen from the front */
 face:function(a,b,c,d,uv){var n=V.nrm(V.crs(V.sub(b,a),V.sub(c,a)));uv=uv||[0,0,1,1];this.q(this.v(a,n,uv[0],uv[3]),this.v(b,n,uv[2],uv[3]),this.v(c,n,uv[2],uv[1]),this.v(d,n,uv[0],uv[1]));return this;},
 /* a box with softly rounded edges. o: b edge size, tx/tz how much narrower the top is, uv picture size, faces: layer per side */
 box:function(cx,cy,cz,sx,sy,sz,o){
  o=o||{};var hx=sx/2,hy=sy/2,hz=sz/2,b=Math.min(o.b===undefined?0.03:o.b,hx*0.98,hy*0.98,hz*0.98),tx=o.tx===undefined?1:o.tx,tz=o.tz===undefined?1:o.tz,k=this.uvs,me=this,lay=this.layer;
  function P(x,y,z){var t=(y+hy)/sy;return [cx+x*(1+(tx-1)*t),cy+y,cz+z*(1+(tz-1)*t)];}
  var ax=[[0,1,2],[1,2,0],[2,0,1]],H=[hx,hy,hz],vid={};
  /* the 8 corners each give three points, one on each touching side */
  function id(sxs,a){var key=sxs.join()+a;if(vid[key]!==undefined)return vid[key];var p=[0,0,0],n=[0,0,0];for(var i=0;i<3;i++){p[i]=sxs[i]*(i===a?H[i]:H[i]-b);n[i]=i===a?sxs[i]:0;}
   if(o.soft){for(i=0;i<3;i++)n[i]=sxs[i]*(i===a?1:o.soft);n=V.nrm(n);}
   var u=ax[a][1],w=ax[a][2],U,W;if(a===1){U=p[0];W=p[2];}else if(a===0){U=-p[2]*sxs[0];W=-p[1];}else{U=p[0]*sxs[2];W=-p[1];}
   if(o.fit){var fu=a===0?hz:hx,fv=a===1?hz:hy;U=(U/fu+1)/2/k;W=(W/fv+1)/2/k;}
   var L=o.faces&&o.faces[(a===0?(sxs[0]>0?'r':'l'):a===1?(sxs[1]>0?'t':'d'):(sxs[2]>0?'f':'b'))];me.layer=L===undefined?lay:L;
   vid[key]=me.v(P(p[0],p[1],p[2]),n,U*k,W*k);me.layer=lay;return vid[key];}
  var a,s,s1,s2;
  for(a=0;a<3;a++)for(s=-1;s<=1;s+=2){var c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(e){var q=[0,0,0];q[a]=s;q[ax[a][1]]=e[0];q[ax[a][2]]=e[1];return id(q,a);});if(s>0)me.q(c[0],c[1],c[2],c[3]);else me.q(c[3],c[2],c[1],c[0]);}
  if(b>0.001){
   for(a=0;a<3;a++)for(s1=-1;s1<=1;s1+=2)for(s2=-1;s2<=1;s2+=2){var u=ax[a][1],w=ax[a][2],A=[0,0,0],B=[0,0,0];A[u]=B[u]=s1;A[w]=B[w]=s2;A[a]=-1;B[a]=1;var q=[id(A,u),id(B,u),id(B,w),id(A,w)];if(s1*s2>0)me.q(q[3],q[2],q[1],q[0]);else me.q(q[0],q[1],q[2],q[3]);}
   for(s=-1;s<=1;s+=2)for(s1=-1;s1<=1;s1+=2)for(s2=-1;s2<=1;s2+=2){var K=[s,s1,s2];if(s*s1*s2>0)me.tri(id(K,0),id(K,1),id(K,2));else me.tri(id(K,2),id(K,1),id(K,0));}
  }
  return this;
 },
 /* a tube from a to b */
 cyl:function(a,b,r0,r1,seg,o){
  o=o||{};seg=seg||12;var d=V.nrm(V.sub(b,a)),t=Math.abs(d[1])>0.9?[1,0,0]:[0,1,0],x=V.nrm(V.crs(t,d)),y=V.crs(d,x),p0=[],p1=[],i,L=V.len(V.sub(b,a));
  for(i=0;i<=seg;i++){var g=i/seg*Math.PI*2,n=V.add(V.mul(x,Math.cos(g)),V.mul(y,Math.sin(g)));p0.push(this.v(V.add(a,V.mul(n,r0)),n,i/seg*(o.ru||1),0));p1.push(this.v(V.add(b,V.mul(n,r1)),n,i/seg*(o.ru||1),o.rv||L));}
  for(i=0;i<seg;i++)this.q(p0[i],p0[i+1],p1[i+1],p1[i]);
  if(!o.open){var c0=this.v(a,V.mul(d,-1),0.5,0.5),c1=this.v(b,d,0.5,0.5),e0=[],e1=[];for(i=0;i<=seg;i++){g=i/seg*Math.PI*2;n=V.add(V.mul(x,Math.cos(g)),V.mul(y,Math.sin(g)));e0.push(this.v(V.add(a,V.mul(n,r0)),V.mul(d,-1),0.5+Math.cos(g)/2,0.5+Math.sin(g)/2));e1.push(this.v(V.add(b,V.mul(n,r1)),d,0.5+Math.cos(g)/2,0.5+Math.sin(g)/2));}
   for(i=0;i<seg;i++){this.tri(c0,e0[i+1],e0[i]);this.tri(c1,e1[i],e1[i+1]);}}
  return this;
 },
 /* a pipe through a list of points */
 pipe:function(pts,r,seg){for(var i=0;i<pts.length-1;i++)this.cyl(pts[i],pts[i+1],r,r,seg||6,{open:i>0&&i<pts.length-2});return this;},
 /* any bent sheet: fn(u,v) gives a place; normals worked out from the neighbours */
 sheet:function(nu,nv,fn,o){
  o=o||{};var id=[],u,v,e=0.002,s=o.flip?-1:1;
  for(v=0;v<=nv;v++)for(u=0;u<=nu;u++){var a=u/nu,b=v/nv,p=fn(a,b),du=V.sub(fn(a+e,b),fn(a-e,b)),dv=V.sub(fn(a,b+e),fn(a,b-e)),n=V.mul(V.nrm(V.crs(du,dv)),s);if(o.nfix)n=o.nfix(p,n,a,b);id.push(this.v(p,n,o.uv?o.uv(a,b)[0]:a*(o.ru||1),o.uv?o.uv(a,b)[1]:b*(o.rv||1)));}
  for(v=0;v<nv;v++)for(u=0;u<nu;u++){var i=v*(nu+1)+u;if(s>0)this.q(id[i],id[i+1],id[i+nu+2],id[i+nu+1]);else this.q(id[i],id[i+nu+1],id[i+nu+2],id[i+1]);}
  return this;
 },
 ball:function(c,r,su,sv,o){r=typeof r==='number'?[r,r,r]:r;var h=o&&o.half;return this.sheet(su||14,sv||10,function(u,v){var a=u*Math.PI*2,b=v*Math.PI*(h||1);return [c[0]+r[0]*Math.sin(b)*Math.sin(a),c[1]+r[1]*Math.cos(b),c[2]+r[2]*Math.sin(b)*Math.cos(a)];},{flip:true,nfix:function(p){return V.nrm([(p[0]-c[0])/r[0]/r[0],(p[1]-c[1])/r[1]/r[1],(p[2]-c[2])/r[2]/r[2]]);},ru:o&&o.ru,rv:o&&o.rv});},
 build:function(){
  var n=this.n,ab=new ArrayBuffer(n*40),f=new Float32Array(ab),b=new Uint8Array(ab),i,j;
  for(i=0;i<n;i++){for(j=0;j<8;j++)f[i*10+j]=this.f[i*8+j];for(j=0;j<8;j++)b[i*40+32+j]=this.b[i*8+j];}
  var vao=gl.createVertexArray();gl.bindVertexArray(vao);var vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,ab,gl.STATIC_DRAW);
  attr();var ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.i),gl.STATIC_DRAW);gl.bindVertexArray(null);
  var out={vao:vao,count:this.i.length,tris:this.i.length/3};this.f=this.b=this.i=null;return out;
 }
};
function attr(){
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);
 gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,40,24);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,40,32);
 gl.enableVertexAttribArray(4);gl.vertexAttribIPointer(4,4,gl.UNSIGNED_BYTE,40,36);
}

/* ---------- shaders ---------- */
var VS=[
'#version 300 es','precision highp float;',
'layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;layout(location=3) in vec4 aC;layout(location=4) in uvec4 aB;',
'uniform mat4 uB[24];uniform mat4 uM,uVP,uSh;uniform vec3 uBend;uniform vec3 uEye;',
'out vec3 vW,vN;out vec2 vU;out vec4 vC;out vec4 vS;flat out float vL;out float vD;',
'void main(){float w=float(aB.z)/255.;mat4 m=uB[aB.x]*(1.-w)+uB[aB.y]*w;vec4 p=uM*(m*vec4(aP,1.));vec3 n=mat3(uM)*(mat3(m)*aN);',
' vS=uSh*vec4(p.xyz+n*.05,1.);float d=max(0.,p.z-uBend.z);p.y-=uBend.x*d*d;p.x+=uBend.y*d*d;',
' vW=p.xyz;vN=n;vU=aU;vC=aC;vL=float(aB.w);vD=distance(p.xyz,uEye);gl_Position=uVP*p;}'].join('\n');
var FS=[
'#version 300 es','precision highp float;precision highp sampler2DArray;precision highp sampler2DShadow;',
'in vec3 vW,vN;in vec2 vU;in vec4 vC;in vec4 vS;flat in float vL;in float vD;out vec4 o;',
'uniform sampler2DArray uT;uniform sampler2DShadow uD;uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uFog,uFogS,uRim;uniform vec4 uFogP;uniform vec4 uL[4];uniform vec3 uLC[4];uniform vec4 uTint;uniform float uShOn,uAl,uWet;',
'float shadow(){if(uShOn<.5)return 1.;vec3 s=vS.xyz/vS.w*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99||s.z>1.)return 1.;float t=0.;const float e=1./1024.;s.z-=.0012;',
' t+=texture(uD,s+vec3(-e,-e,0.));t+=texture(uD,s+vec3(e,-e,0.));t+=texture(uD,s+vec3(-e,e,0.));t+=texture(uD,s+vec3(e,e,0.));t+=texture(uD,s)*2.;',
' vec2 f=smoothstep(vec2(.5),vec2(.42),abs(s.xy-.5));return mix(1.,t/6.,f.x*f.y);}',
'void main(){vec4 t=texture(uT,vec3(vU,vL));vec3 a=vC.rgb*t.rgb*2.;a*=a;',                       /* pictures: middle grey = no change */
' vec3 n=dot(vN,vN)>1e-8?normalize(vN):vec3(0.,1.,0.);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uEye-vW);float gloss=t.a;',
' float nl=max(dot(n,uSun),0.);float sh=nl>0.?shadow():0.;vec3 c=a*(mix(uGnd,uSky,n.y*.5+.5)+uSunC*nl*sh);',
' vec3 h=normalize(uSun+v);float sp=pow(max(dot(n,h),0.),mix(14.,70.,gloss))*(.03+gloss*.55);c+=uSunC*sp*sh*nl;',
' float fr=pow(1.-max(dot(n,v),0.),3.);c+=uRim*fr*(.35+.65*max(0.,n.y*.6+.4))*(.4+a*3.)*mix(1.,.06+.30*sh,smoothstep(.93,.99,n.y));',
' for(int i=0;i<4;i++){if(uL[i].w<=0.)continue;vec3 d=uL[i].xyz-vW;float r=length(d);d/=r;float at=pow(max(0.,1.-r/uL[i].w),2.);if(at<=0.)continue;float k=max(dot(n,d),0.);vec3 hh=normalize(d+v);c+=uLC[i]*at*(a*k+pow(max(dot(n,hh),0.),24.)*(.02+gloss*.35)*k);}',
' c=mix(c,a*2.4,vC.a);c+=a*vC.a*vC.a*3.;',
' c=mix(c,uTint.rgb,uTint.a);',
' float f=1.-exp(-pow(max(0.,vD-uFogP.y)*uFogP.x,1.35));f=max(f,(1.-exp(-max(0.,vD)*uFogP.w))*exp(-max(0.,vW.y)*uFogP.z));f*=1.-vC.a*.55;',
' vec3 fd=normalize(vW-uEye);float ss=pow(max(dot(fd,uSun),0.),5.);c=mix(c,uFog+uFogS*ss,clamp(f,0.,1.));o=vec4(clamp(c,0.,24.),uAl);}'].join('\n');
var VSD=VS.replace('vS=uSh*vec4(p.xyz+n*.05,1.);','').replace('gl_Position=uVP*p','gl_Position=uSh*p').replace(/float d=max.*?d\*d;p\.x\+=uBend\.y\*d\*d;/,'').replace('out vec4 vS;','');
var FSD='#version 300 es\nprecision lowp float;void main(){}';
/* soft-edged little squares: dust, smoke, sparks, light glows */
var VSP=['#version 300 es','precision highp float;layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aQ;uniform mat4 uVP;uniform vec3 uX,uY,uBend;out vec4 vC;out vec2 vU;out float vK;',
'void main(){vec2 q=aQ.xy;float c=cos(aQ.z),s=sin(aQ.z);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*aP.w;vec3 p=aP.xyz;float d=max(0.,p.z-uBend.z);p.y-=uBend.x*d*d;p.x+=uBend.y*d*d;p+=uX*r.x+uY*r.y;vC=aC;vU=q;vK=aQ.w;gl_Position=uVP*vec4(p,1.);}'].join('\n');
var FSP=['#version 300 es','precision highp float;in vec4 vC;in vec2 vU;in float vK;out vec4 o;',
'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
'void main(){float r=length(vU);if(r>1.)discard;float a;if(vK<.5)a=pow(1.-r,1.6);else if(vK<1.5){float n=ns(vU*2.2+vC.xy*9.+vK)*.6+ns(vU*5.+7.)*.4;a=smoothstep(1.,.15,r+n*.55-.1);}else a=smoothstep(1.,.7,r);',
' o=vec4(vC.rgb*vC.a*a,(vK<.5?0.:vC.a*a));}'].join('\n');
var VSQ='#version 300 es\nprecision highp float;out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,.99999,1.);}';
/* sky for the camp and the run: colours, moon or sun, stars, thin cloud */
var FSS=['#version 300 es','precision highp float;in vec2 u;out vec4 o;uniform mat4 uIV;uniform vec4 uPr;uniform vec3 uTop,uHor,uSun,uSunC;uniform vec4 uK;',
'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
'void main(){vec3 d=normalize((uIV*vec4((u*2.-1.)*uPr.xy,-1.,0.)).xyz);float y=max(d.y+.02,0.);vec3 c=mix(uHor,uTop,pow(clamp(y*1.9,0.,1.),.55));float s=max(dot(d,uSun),0.);',
' c+=uSunC*(pow(s,6.)*.12+pow(s,40.)*.25);float disc=smoothstep(uK.y,uK.y+.0006,s);vec3 mc=uSunC*uK.z;if(uK.w>.5){mc*=.75+.35*ns(d.xy*60.);}c=mix(c,mc,disc);',
' if(uK.x>.01){vec2 g=d.xz/(abs(d.y)+.35)*70.;vec2 id=floor(g);float r=h(id);float st=step(.965,r)*smoothstep(.45,.0,length(fract(g)-.5))*smoothstep(.02,.35,d.y);c+=vec3(.8,.9,1.)*st*uK.x*(r-.955)*22.*(1.-disc);}',
' vec2 q=d.xz/(d.y+.16);float cl=ns(q*1.7+uPr.z*.012)*.6+ns(q*4.1-uPr.z*.02)*.4;c=mix(c,mix(uHor,uSunC,.10)*1.05,smoothstep(.5,.95,cl)*smoothstep(.0,.25,d.y)*uPr.w);o=vec4(c,1.);}'].join('\n');
var FSB='#version 300 es\nprecision highp float;in vec2 u;out vec4 o;uniform sampler2D uA;uniform vec4 uK;void main(){vec2 d=uK.xy;vec3 c=texture(uA,u+d).rgb+texture(uA,u-d).rgb+texture(uA,u+vec2(d.x,-d.y)).rgb+texture(uA,u+vec2(-d.x,d.y)).rgb;c*=.25;if(uK.z>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uK.z,uK.z+.5,l);}o=vec4(c*uK.w,1.);}';
/* last step: glow, film-like contrast, edges darker, night-vision look, fades */
var FSF=['#version 300 es','precision highp float;in vec2 u;out vec4 o;uniform sampler2D uA,uG;uniform vec4 uK,uN,uF;uniform vec3 uLift,uGain;',
'float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}',
'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}',
'void main(){vec2 q=u-.5;float r2=dot(q,q);vec2 uv=u;vec3 c;float ca=uK.z*r2;c.r=texture(uA,uv-q*ca).r;c.g=texture(uA,uv).g;c.b=texture(uA,uv+q*ca).b;c+=texture(uG,u).rgb*uK.x;c*=uK.w;',
' if(uN.x>0.){float l=dot(c,vec3(.35,.5,.15));l=pow(l*3.6+.018,.72);float gr=(h(u*vec2(913.,711.)+uN.y)-.5)*.16;l+=gr*(.35+l);l*=.93+.07*sin(u.y*uN.z*3.1416);vec3 g=vec3(.10,.98,.34)*l+vec3(.55,.8,.6)*pow(l,3.)*.35;vec2 e=q*vec2(uN.w,1.);float m=smoothstep(.62,.34,length(e));c=mix(c,g*(.10+.9*m)*.62,uN.x);}',
' c=aces(c);c=pow(c,vec3(1./2.2));c=c*uGain+uLift*(1.-c);float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,1.08);c*=1.-uK.y*smoothstep(.12,.62,r2*1.5);c+=(h(u*vec2(733.,517.)+uN.y)-.5)*.018;c=mix(c,uF.rgb,uF.a);o=vec4(c,1.);}'].join('\n');

var P={},tex=null,shT,shF,white=null,emptyV,partV,partB,partN=0,partD=new Float32Array(4*4*12*3000);
function prog(n,v,f){
 function s(t,src){var x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(n+': '+gl.getShaderInfoLog(x));return x;}
 var p=gl.createProgram();gl.attachShader(p,s(gl.VERTEX_SHADER,v));gl.attachShader(p,s(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(n+': '+gl.getProgramInfoLog(p));
 var u={},c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<c;i++){var a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');u[nm]=gl.getUniformLocation(p,a.name);}
 P[n]={p:p,u:u};return P[n];
}
E.prog=prog;E.P=P;
E.init=function(canvas){
 E.cv=canvas;gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
 if(!gl)return false;E.gl=gl;
 E.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
 var di=gl.getExtension('WEBGL_debug_renderer_info'),nm=di?String(gl.getParameter(di.UNMASKED_RENDERER_WEBGL)):'';E.gpu=nm;E.soft=/swiftshader|basic render|software|llvmpipe/i.test(nm);if(E.soft)E.q=0;
 prog('main',VS,FS);prog('hole',VS,FS.replace('uniform float uShOn','uniform vec3 uHole;uniform float uShOn').replace('void main(){vec4 t=','void main(){if(distance(vW.xz,uHole.xy)<uHole.z)discard;vec4 t='));prog('dep',VSD,FSD);prog('part',VSP,FSP);prog('sky',VSQ,FSS);prog('blur',VSQ,FSB);prog('fin',VSQ,FSF);
 emptyV=gl.createVertexArray();
 shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);
 partV=gl.createVertexArray();gl.bindVertexArray(partV);partB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,partB);gl.bufferData(gl.ARRAY_BUFFER,partD.byteLength/2,gl.DYNAMIC_DRAW);
 for(var i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);}
 var ix=new Uint16Array(3000*6);for(i=0;i<3000;i++){ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);}var ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);gl.bindVertexArray(null);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);E.ok=true;return true;
};
/* pictures: list of canvases, all the same size, drawn by the game itself */
E.textures=function(list,size){
 tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);var lv=Math.floor(Math.log(size)/Math.LN2)+1;gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,size,size,list.length);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 for(var i=0;i<list.length;i++)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,list[i]);
 gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 var an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
};
E.texLayer=function(i,cv,mips){gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,cv.width,cv.height,1,gl.RGBA,gl.UNSIGNED_BYTE,cv);if(mips)gl.generateMipmap(gl.TEXTURE_2D_ARRAY);};

/* ---------- picture buffers ---------- */
var B={w:0,h:0};
function mkTex(w,h,f){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,f,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);var fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t:t,f:fb,w:w,h:h};}
function rmTex(x){if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f);}}
E.size=function(w,h){
 w=Math.max(8,Math.round(w*E.scale));h=Math.max(8,Math.round(h*E.scale));var ms=E.q>=1?Math.min(4,gl.getParameter(gl.MAX_SAMPLES)):0;
 if(B.w===w&&B.h===h&&B.ms===ms)return;
 rmTex(B.main);(B.bl||[]).forEach(rmTex);if(B.rc){gl.deleteRenderbuffer(B.rc);gl.deleteFramebuffer(B.mf);}if(B.rd)gl.deleteRenderbuffer(B.rd);
 var F=E.hdr?gl.RGBA16F:gl.RGBA8;B={w:w,h:h,ms:ms};B.main=mkTex(w,h,F);B.rd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,B.rd);
 if(ms>1){gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT24,w,h);B.rc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,B.rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,F,w,h);B.mf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,B.mf);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,B.rc);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,B.rd);}
 else{gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,B.main.f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,B.rd);}
 B.bl=[];var a=w,b=h;for(var i=0;i<4;i++){a=Math.max(4,a>>1);b=Math.max(4,b>>1);B.bl.push(mkTex(a,b,F));}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
};
E.buf=function(){return B;};

/* ---------- drawing one picture ---------- */
var I=M.id(),bonesI=new Float32Array(16*24);for(var bi=0;bi<24;bi++)bonesI.set(I,bi*16);
var env=null,cam=null,list=[];
E.env={sun:[0.4,0.7,-0.5],sunC:[1,1,1],sky:[0.4,0.45,0.55],gnd:[0.2,0.2,0.18],fog:[0.5,0.5,0.5],fogS:[0,0,0],fogP:[0.006,40,0.3,0.0],rim:[0.1,0.12,0.16],lights:[],bend:[0,0,0],top:[0,0,0],hor:[0,0,0],skyK:[1,0.999,1,0],cloud:0.3,shBox:[0,0,0,20],exp:1};
E.begin=function(c){cam=c;list=[];partN=0;var a=E.cv.width/E.cv.height;c.a=a;c.pr=M.persp(c.fov,a,c.near||0.3,c.far||900);c.vw=M.look(c.eye,c.at,c.up||[0,1,0]);c.vp=M.mul(c.pr,c.vw);c.X=[c.vw[0],c.vw[4],c.vw[8]];c.Y=[c.vw[1],c.vw[5],c.vw[9]];c.Z=[c.vw[2],c.vw[6],c.vw[10]];};
/* add something to the picture. o: bones, tint, shadow (casts one), alpha */
E.draw=function(mesh,m,o){list.push({g:mesh,m:m||I,o:o||{}});};
E.part=function(x,y,z,size,r,g,b,a,rot,kind){if(partN>=3000)return;var i=partN*48,c=[-1,-1,1,-1,1,1,-1,1];for(var k=0;k<4;k++){partD[i++]=x;partD[i++]=y;partD[i++]=z;partD[i++]=size;partD[i++]=r;partD[i++]=g;partD[i++]=b;partD[i++]=a;partD[i++]=c[k*2];partD[i++]=c[k*2+1];partD[i++]=rot||0;partD[i++]=kind||0;}partN++;};
function pass(pr,items){
 var last=null;for(var i=0;i<items.length;i++){var it=items[i],o=it.o;gl.uniformMatrix4fv(pr.u.uM,false,it.m);var bn=o.bones||bonesI;if(bn!==last){gl.uniformMatrix4fv(pr.u.uB,false,bn);last=bn;}
  if(pr.u.uTint){gl.uniform4fv(pr.u.uTint,o.tint||[0,0,0,0]);gl.uniform1f(pr.u.uAl,1);}
  if(o.two)gl.disable(gl.CULL_FACE);gl.bindVertexArray(it.g.vao);gl.drawElements(gl.TRIANGLES,it.g.count,gl.UNSIGNED_INT,0);if(o.two)gl.enable(gl.CULL_FACE);}
}
E.stats={draws:0,tris:0};
E.end=function(fx){
 fx=fx||{};var e=E.env,s=e.sun=V.nrm(e.sun),bx=e.shBox,shv=null,shOn=E.q>=1&&!e.noSh;
 if(shOn){
  var c=[bx[0],bx[1],bx[2]],r=bx[3],tx=r*2/1024,vw=M.look(V.add(c,V.mul(s,60)),c,Math.abs(s[1])>0.95?[0,0,1]:[0,1,0]);
  /* keep the shadow map lined up with its own pixels so edges never shimmer */
  vw[12]=Math.round(vw[12]/tx)*tx;vw[13]=Math.round(vw[13]/tx)*tx;shv=M.mul(M.ortho(-r,r,-r,r,1,140),vw);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,1024,1024);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  var pd=P.dep;gl.useProgram(pd.p);gl.uniformMatrix4fv(pd.u.uSh,false,shv);if(pd.u.uBend)gl.uniform3f(pd.u.uBend,0,0,0);pass(pd,list.filter(function(i){return i.o.shadow;}));gl.disable(gl.POLYGON_OFFSET_FILL);
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,B.ms>1?B.mf:B.main.f);gl.viewport(0,0,B.w,B.h);gl.depthMask(true);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindVertexArray(emptyV);
 if(fx.back)fx.back();else{
  var ps=P.sky;gl.useProgram(ps.p);gl.uniformMatrix4fv(ps.u.uIV,false,M.rinv(cam.vw));var th=Math.tan(cam.fov/2);gl.uniform4f(ps.u.uPr,th*cam.a,th,E.time||0,e.cloud);gl.uniform3fv(ps.u.uTop,e.top);gl.uniform3fv(ps.u.uHor,e.hor);gl.uniform3fv(ps.u.uSun,V.nrm(e.disc||e.sun));gl.uniform3fv(ps.u.uSunC,e.discC||e.sunC);gl.uniform4fv(ps.u.uK,e.skyK);gl.drawArrays(gl.TRIANGLES,0,3);}
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
 if(list.length){
  var holes=list.filter(function(i){return i.o.hole;}),todo=[[P.main,holes.length?list.filter(function(i){return !i.o.hole;}):list]];if(holes.length)todo.push([P.hole,holes]);
  for(var pq=0;pq<todo.length;pq++){
  var pm=todo[pq][0],u=pm.u;gl.useProgram(pm.p);if(pq)gl.uniform3fv(u.uHole,todo[pq][1][0].o.hole);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.uniform1i(u.uT,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,shT);gl.uniform1i(u.uD,1);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniformMatrix4fv(u.uSh,false,shv||I);gl.uniform1f(u.uShOn,shOn?1:0);gl.uniform3fv(u.uEye,cam.eye);gl.uniform3fv(u.uBend,e.bend);gl.uniform3fv(u.uSun,s);gl.uniform3fv(u.uSunC,e.sunC);gl.uniform3fv(u.uSky,e.sky);gl.uniform3fv(u.uGnd,e.gnd);gl.uniform3fv(u.uFog,e.fog);gl.uniform3fv(u.uFogS,e.fogS);gl.uniform4fv(u.uFogP,e.fogP);gl.uniform3fv(u.uRim,e.rim);
  var lp=new Float32Array(16),lc=new Float32Array(12);for(var i=0;i<Math.min(4,e.lights.length);i++){lp.set(e.lights[i].p,i*4);lp[i*4+3]=e.lights[i].r;lc.set(e.lights[i].c,i*3);}gl.uniform4fv(u.uL,lp);gl.uniform3fv(u.uLC,lc);
  pass(pm,todo[pq][1]);}
 }
 if(fx.mid)fx.mid();
 if(partN){
  var pp=P.part;gl.useProgram(pp.p);gl.uniformMatrix4fv(pp.u.uVP,false,cam.vp);gl.uniform3fv(pp.u.uX,cam.X);gl.uniform3fv(pp.u.uY,cam.Y);gl.uniform3fv(pp.u.uBend,e.bend);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(partV);gl.bindBuffer(gl.ARRAY_BUFFER,partB);gl.bufferSubData(gl.ARRAY_BUFFER,0,partD.subarray(0,partN*48));gl.drawElements(gl.TRIANGLES,partN*6,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.disable(gl.BLEND);
 }
 if(B.ms>1){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,B.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,B.main.f);gl.blitFramebuffer(0,0,B.w,B.h,0,0,B.w,B.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);}
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(emptyV);gl.activeTexture(gl.TEXTURE0);
 var glow=E.q>=1;
 if(glow){
  var pb=P.blur;gl.useProgram(pb.p);gl.uniform1i(pb.u.uA,0);var src=B.main,i2;
  for(i2=0;i2<4;i2++){var d=B.bl[i2];gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.viewport(0,0,d.w,d.h);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform4f(pb.u.uK,1/src.w,1/src.h,i2===0?(fx.thr||0.85):0,1);gl.drawArrays(gl.TRIANGLES,0,3);src=d;}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(i2=3;i2>0;i2--){d=B.bl[i2-1];gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.viewport(0,0,d.w,d.h);gl.bindTexture(gl.TEXTURE_2D,B.bl[i2].t);gl.uniform4f(pb.u.uK,0.75/B.bl[i2].w,0.75/B.bl[i2].h,0,0.8);gl.drawArrays(gl.TRIANGLES,0,3);}gl.disable(gl.BLEND);
 }
 var pf=P.fin;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,E.cv.width,E.cv.height);gl.useProgram(pf.p);gl.uniform1i(pf.u.uA,0);gl.uniform1i(pf.u.uG,1);gl.bindTexture(gl.TEXTURE_2D,B.main.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B.bl[0].t);gl.activeTexture(gl.TEXTURE0);
 gl.uniform4f(pf.u.uK,glow?(fx.glow===undefined?0.55:fx.glow):0,fx.vig===undefined?0.55:fx.vig,fx.ca||0,e.exp);gl.uniform4f(pf.u.uN,fx.nv||0,(E.time*7.3)%10,B.h*0.5,cam.a);gl.uniform4fv(pf.u.uF,fx.fade||[0,0,0,0]);gl.uniform3fv(pf.u.uLift,fx.lift||[0.012,0.016,0.026]);gl.uniform3fv(pf.u.uGain,fx.gain||[1,1,1]);gl.drawArrays(gl.TRIANGLES,0,3);
 E.stats.draws=list.length;E.stats.parts=partN;var t=0;for(i=0;i<list.length;i++)t+=list[i].g.tris;E.stats.tris=t;
};
/* where a point of the scene lands on the page */
E.project=function(p,w,h){var m=cam.vp,x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],q=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return q<=0?null:[(x/q*0.5+0.5)*w,(0.5-y/q*0.5)*h,q];};
E.fsq=function(){gl.bindVertexArray(emptyV);gl.drawArrays(gl.TRIANGLES,0,3);};E.VSQ=VSQ;E.camera=function(){return cam;};
E.M=M;E.V=V;E.Mesh=Mesh;E.hex=hex;
/* wait until the graphics card has really done everything it was given */
E.wait=function(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));};
return E;
})();
