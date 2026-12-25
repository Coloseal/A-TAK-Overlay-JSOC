/* ROLL CALL - building shapes. Every corner is 32 bytes: place, bump direction, picture spot, colour + shade, surface */
const FL={D:1,VIEW:2,AT:8,TRI:16,FACE:32,CUT:64};
class MB{
 constructor(n=1024){this.cap=n;this._al(n);this.n=0;this.ix=new Uint32Array(n*3);this.k=0;this.M=[];this.m=null;this.set(0);}
 _al(n){this.buf=new ArrayBuffer(n*32);this.f=new Float32Array(this.buf);this.i8=new Int8Array(this.buf);this.u8=new Uint8Array(this.buf);}
 _gr(){const o=this.u8;this.cap*=2;this._al(this.cap);this.u8.set(o);}
 /* what the next shapes are made of: c tint, r shininess (above 1 duller), s texture size, w turn the grain, f flags, a shade */
 set(L,o={}){this.L=L;this.c=o.c||[1,1,1];const r=Math.min(255,Math.round((o.r||1)*128));this.r=r;this.fl=o.f===undefined?FL.D:o.f;this.s=(o.s||1)*(MSC[L]||1);this.w=o.w||0;this.a=o.a===undefined?1:o.a;this.uo=o.uo||0;this.vo=o.vo||0;this.cs=[Math.round(sat(this.c[0])*255),Math.round(sat(this.c[1])*255),Math.round(sat(this.c[2])*255)];return this;}
 push(m){this.M.push(this.m);this.m=this.m?M4.mul(this.m,m):m;return this;}
 pop(){this.m=this.M.pop();return this;}
 at(x,y,z,ry,s){return this.push(M4.trs([x,y,z],ry||0,s));}
 v(x,y,z,a,b,c,u,v,sh){if(this.n===this.cap)this._gr();const m=this.m;if(m){const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14],A=m[0]*a+m[4]*b+m[8]*c,B=m[1]*a+m[5]*b+m[9]*c,C=m[2]*a+m[6]*b+m[10]*c,l=Math.hypot(A,B,C)||1;x=X;y=Y;z=Z;a=A/l;b=B/l;c=C/l;}
  const i=this.n++,f=i*8,q=i*32,F=this.f,U=this.u8,N=this.i8;F[f]=x;F[f+1]=y;F[f+2]=z;N[q+12]=Math.round(a*127);N[q+13]=Math.round(b*127);N[q+14]=Math.round(c*127);F[f+4]=u;F[f+5]=v;U[q+24]=this.cs[0];U[q+25]=this.cs[1];U[q+26]=this.cs[2];U[q+27]=Math.round(sat((sh===undefined?1:sh)*this.a)*255);U[q+28]=this.L;U[q+29]=this.fl;U[q+30]=this.r;U[q+31]=0;return i;}
 t(a,b,c){if(this.k+3>this.ix.length){const o=this.ix;this.ix=new Uint32Array(o.length*2);this.ix.set(o);}const x=this.ix;x[this.k++]=a;x[this.k++]=b;x[this.k++]=c;}
 /* triangle turned to face the way its corners' bump points */
 T(a,b,c){const F=this.f,N=this.i8,p=a*8,q=b*8,r=c*8,ux=F[q]-F[p],uy=F[q+1]-F[p+1],uz=F[q+2]-F[p+2],vx=F[r]-F[p],vy=F[r+1]-F[p+1],vz=F[r+2]-F[p+2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const s=j=>N[a*32+12+j]+N[b*32+12+j]+N[c*32+12+j];if(nx*s(0)+ny*s(1)+nz*s(2)<0)this.t(a,c,b);else this.t(a,b,c);}
 Q(a,b,c,d){this.T(a,b,c);this.T(a,c,d);}
 uv(p,n){const s=this.s,ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);let u,v;if(ay>=ax&&ay>=az){u=p[0];v=p[2];}else if(ax>az){u=p[2];v=p[1];}else{u=p[0];v=p[1];}if(this.w){const t=u;u=v;v=t;}return[u*s+this.uo,v*s+this.vo];}
 /* flat four-corner sheet; uv in metres unless given */
 quad(a,b,c,d,uv,sh){const n=V.norm(V.cross(V.sub(b,a),V.sub(d,a)));const P=[a,b,c,d],I=[];for(let i=0;i<4;i++){const t=uv?uv[i]:this.uv(P[i],n);I.push(this.v(P[i][0],P[i][1],P[i][2],n[0],n[1],n[2],t[0],t[1],sh?sh[i]:1));}this.t(I[0],I[1],I[2]);this.t(I[0],I[2],I[3]);return this;}
 /* box with softened edges (b), so they catch the light; k = sides to leave out, like 'y-x+' */
 box(x0,y0,z0,x1,y1,z1,b=.004,k=''){const lo=[x0,y0,z0],hi=[x1,y1,z1];b=Math.min(b,(x1-x0)*.45,(y1-y0)*.45,(z1-z0)*.45);const X=[];const nm='xyz';
  for(let ax=0;ax<3;ax++)for(let c=0;c<8;c++){const s=[c&1,c>>1&1,c>>2&1],p=[0,0,0],n=[0,0,0];for(let j=0;j<3;j++)p[j]=j===ax?(s[j]?hi[j]:lo[j]):(s[j]?hi[j]-b:lo[j]+b);n[ax]=s[ax]?1:-1;const t=this.uv(p,n);X.push(this.v(p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1]));}
  const I=(ax,a)=>X[ax*8+a];
  for(let ax=0;ax<3;ax++)for(let s=0;s<2;s++){if(k.includes(nm[ax]+(s?'+':'-')))continue;const j=(ax+1)%3,l=(ax+2)%3,o=s<<ax,J=1<<j,K=1<<l;this.Q(I(ax,o),I(ax,o|J),I(ax,o|J|K),I(ax,o|K));}
  if(b>0){for(let ax=0;ax<3;ax++){const j=(ax+1)%3,l=(ax+2)%3,A=1<<ax;for(let s=0;s<4;s++){const o=((s&1)<<j)|((s>>1)<<l);this.Q(I(j,o),I(j,o|A),I(l,o|A),I(l,o));}}for(let c=0;c<8;c++)this.T(I(0,c),I(1,c),I(2,c));}return this;}
 /* same, given by its middle and size */
 cbox(x,y,z,w,h,d,b,k){return this.box(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2,b,k);}
 frame(a,b){const d=V.norm(V.sub(b,a)),u=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0]));return[d,u,V.cross(d,u)];}
 cyl(a,b,r0,r1=r0,seg=12,caps=3){const[d,u,w]=this.frame(a,b),L=V.dist(a,b),s=this.s,sl=(r0-r1)/(L||1);const A=[],B=[];for(let i=0;i<=seg;i++){const t=i/seg*TAU,c=Math.cos(t),n=Math.sin(t),o=[u[0]*c+w[0]*n,u[1]*c+w[1]*n,u[2]*c+w[2]*n],q=V.norm(V.mad(o,d,sl)),uu=i/seg*TAU*Math.max(r0,r1)*s;A.push(this.v(a[0]+o[0]*r0,a[1]+o[1]*r0,a[2]+o[2]*r0,q[0],q[1],q[2],uu,0));B.push(this.v(b[0]+o[0]*r1,b[1]+o[1]*r1,b[2]+o[2]*r1,q[0],q[1],q[2],uu,L*s));}
  for(let i=0;i<seg;i++)this.Q(A[i],A[i+1],B[i+1],B[i]);if(caps&1&&r0>0)this.disc(a,V.mul(d,-1),r0,seg);if(caps&2&&r1>0)this.disc(b,d,r1,seg);return this;}
 disc(p,n,r,seg=12,uv){const u=V.norm(V.cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),w=V.cross(n,u),s=this.s,at=uv&&uv.length===4;const U=(c,q)=>at?[uv[0]+(uv[2]-uv[0])*(.5+c*.5),uv[1]+(uv[3]-uv[1])*(.5-q*.5)]:[c*r*s,q*r*s];const m=U(0,0);const c0=this.v(p[0],p[1],p[2],n[0],n[1],n[2],m[0],m[1]);let l=-1;for(let i=0;i<=seg;i++){const t=i/seg*TAU,c=Math.cos(t),q=Math.sin(t),e=U(-c,q);const k=this.v(p[0]+(u[0]*c+w[0]*q)*r,p[1]+(u[1]*c+w[1]*q)*r,p[2]+(u[2]*c+w[2]*q)*r,n[0],n[1],n[2],e[0],e[1]);if(l>=0)this.T(c0,l,k);l=k;}return this;}
 /* round bar following points; r can change along it */
 tube(P,r,seg=8,caps=3){const n=P.length,R=i=>typeof r==='function'?r(i/(n-1)):r;let u=null,l=0;const rings=[];for(let i=0;i<n;i++){const d=V.norm(V.sub(P[Math.min(n-1,i+1)],P[Math.max(0,i-1)]));if(!u)u=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0]));else u=V.norm(V.mad(u,d,-V.dot(u,d)));const w=V.cross(d,u);if(i)l+=V.dist(P[i],P[i-1]);const q=[],k=R(i);for(let j=0;j<=seg;j++){const t=j/seg*TAU,c=Math.cos(t),s=Math.sin(t),o=[u[0]*c+w[0]*s,u[1]*c+w[1]*s,u[2]*c+w[2]*s];q.push(this.v(P[i][0]+o[0]*k,P[i][1]+o[1]*k,P[i][2]+o[2]*k,o[0],o[1],o[2],j/seg*TAU*k*this.s,l*this.s));}rings.push(q);if(caps&1&&i===0)this.disc(P[0],V.mul(d,-1),k,seg);if(caps&2&&i===n-1)this.disc(P[i],d,k,seg);}
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++)this.Q(rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]);return this;}
 /* turned on a lathe: [radius, height] from bottom to top, standing at p */
 lathe(p,pr,seg=16){const s=this.s,n=pr.length;let l=0;const G=[];for(let i=0;i<n;i++){const a=pr[Math.max(0,i-1)],b=pr[Math.min(n-1,i+1)];let nx=b[1]-a[1],ny=a[0]-b[0];const q=Math.hypot(nx,ny)||1;nx/=q;ny/=q;if(i)l+=Math.hypot(pr[i][0]-pr[i-1][0],pr[i][1]-pr[i-1][1]);const r=[];for(let j=0;j<=seg;j++){const t=j/seg*TAU,c=Math.cos(t),z=Math.sin(t);r.push(this.v(p[0]+c*pr[i][0],p[1]+pr[i][1],p[2]+z*pr[i][0],c*nx,ny,z*nx,j/seg*TAU*Math.max(pr[i][0],.02)*s,l*s));}G.push(r);}for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++)this.Q(G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]);return this;}
 ball(c,r,seg=12,sy=1){const P=[];const n=Math.max(4,seg>>1);for(let i=0;i<=n;i++){const t=i/n*PI;P.push([Math.sin(t)*r,-Math.cos(t)*r*sy]);}return this.lathe(c,P,seg);}
 /* a sheet with hills: f(u,v) gives a place for 0..1 x 0..1 */
 grid(f,nu,nv,two){const I=[];const P=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(f(i/nu,j/nv));const g=(i,j)=>P[clamp(j,0,nv)*(nu+1)+clamp(i,0,nu)];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=g(i,j),n=V.norm(V.cross(V.sub(g(i+1,j),g(i-1,j)),V.sub(g(i,j+1),g(i,j-1)))),t=p.length>3?[p[3],p[4]]:this.uv(p,n);I.push(this.v(p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],p[5]));}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;this.Q(I[a],I[a+1],I[a+nu+2],I[a+nu+1]);}return this;}
 /* picture from the sign sheet: r=[u0,v0,u1,v1], corners bottom-left, bottom-right, top-right, top-left */
 pic(a,b,c,d,r){return this.quad(a,b,c,d,[[r[0],r[3]],[r[2],r[3]],[r[2],r[1]],[r[0],r[1]]]);}
 add(o,m){if(!o.n)return this;const b=this.n;if(m)this.push(m);const M=this.m;while(this.n+o.n>this.cap)this._gr();this.u8.set(new Uint8Array(o.buf,0,o.n*32),b*32);if(M){const F=this.f,N=this.i8;for(let i=b;i<b+o.n;i++){const f=i*8,q=i*32,x=F[f],y=F[f+1],z=F[f+2],a=N[q+12],c=N[q+13],d=N[q+14];F[f]=M[0]*x+M[4]*y+M[8]*z+M[12];F[f+1]=M[1]*x+M[5]*y+M[9]*z+M[13];F[f+2]=M[2]*x+M[6]*y+M[10]*z+M[14];const A=M[0]*a+M[4]*c+M[8]*d,B=M[1]*a+M[5]*c+M[9]*d,C=M[2]*a+M[6]*c+M[10]*d,l=127/(Math.hypot(A,B,C)||1);N[q+12]=Math.round(A*l);N[q+13]=Math.round(B*l);N[q+14]=Math.round(C*l);}}this.n+=o.n;const fl=M&&(M[0]*(M[5]*M[10]-M[6]*M[9])-M[4]*(M[1]*M[10]-M[2]*M[9])+M[8]*(M[1]*M[6]-M[2]*M[5]))<0;for(let i=0;i<o.k;i+=3)fl?this.t(o.ix[i]+b,o.ix[i+2]+b,o.ix[i+1]+b):this.t(o.ix[i]+b,o.ix[i+1]+b,o.ix[i+2]+b);if(m)this.pop();return this;}
 bytes(){return new Uint8Array(this.buf,0,this.n*32);}
 index(){return this.n<65536?new Uint16Array(this.ix.subarray(0,this.k)):this.ix.slice(0,this.k);}
 bounds(){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9],F=this.f;for(let i=0;i<this.n;i++)for(let j=0;j<3;j++){const v=F[i*8+j];if(v<b[j])b[j]=v;if(v>b[j+3])b[j+3]=v;}return b;}
}
