/* NIGHT WATCH - its own few sounds, made the same way as the others */
(()=>{const {SR,R,B,N,white,pink,lp,bp,hp,lay,env,dec,pts,drive,norm,fade,rev,ring,modes,thump,puff,grit,creak,saw,add,gain,loop,horn,bugle}=SY;const A=(n,k,f)=>{for(let i=0;i<k;i++)SOUNDS.push([n,()=>f(i)]);};
/* changing the camera: a click and a tear of static */
A('nw:cut',3,()=>{const x=B(.34);puff(x,0,2600,.8,.004,.9);const n=white(.3);let g=0,k=1;for(let i=0;i<n.length;i++){if((i&255)===0)k=R.c(.4)?0:R.r(.4,1);g+=(k-g)*.05;n[i]*=g;}lay(x,env(bp(n,2300,.6),dec(.004,.07)),.01,.8);ring(x,.004,1180,.03,.2);return fade(norm(x,.5));});
/* the power goes: everything that hummed runs down */
A('nw:off',1,()=>{const l=3.4,x=B(l);thump(x,0,120,38,.22,1.3);modes(x,0,[140,226,360],.3,.4);puff(x,0,900,.6,.05,.8);lay(x,env(lp(add(saw(t=>104*Math.exp(-t*.9),l),saw(t=>156*Math.exp(-t*.95),l)),t=>1800*Math.exp(-t*1.4)+60),pts([[0,.7],[.2,.6],[l,0]])),.03,.5);return fade(norm(x,.9));});
A('nw:on',1,()=>{const l=2.2,x=B(l);thump(x,0,90,46,.12,1);lay(x,env(lp(add(saw(t=>104*(1-Math.exp(-t*2.6)),l),saw(t=>156*(1-Math.exp(-t*2.6)),l)),900),pts([[0,.1],[.5,.6],[l,0]])),0,.5);for(let i=0;i<5;i++)puff(x,.25+i*.17+R()*.1,2400,1,.006,.5);return fade(norm(x,.7));});
/* a body jerking faster than a body can: chopped growl, cracks, tape running backwards */
A('nw:fit',4,k=>{const l=[.7,1.1,1.6,.5][k],x=B(l+.3);const g=B(l+.2);let p=0,q=1;for(let i=0;i<g.length;i++){const t=i/SR;p+=(48+40*Math.sin(t*23)+30*N()*.2)*q/SR;if(p>=1){p-=1;q=R.r(.5,1.9);g[i]=R.r(.5,1);}}let v=add(gain(bp(g,t=>420+320*Math.sin(t*37),3),22),gain(bp(g,t=>1500+700*Math.sin(t*29),4),14),gain(bp(white(l+.2),t=>2600+1600*Math.sin(t*61),2),.35));v=drive(v,2.6);const st=.021+.008*k;for(let i=0;i<v.length;i++){const t=i/SR,n=Math.floor(t/st);v[i]*=((n*7919+k*31)%5<2?0:1)*Math.min(1,(t%st)/.002)*Math.min(1,(st-t%st)/.002);}lay(x,v,0,1);for(let i=0;i<9;i++){const t=R()*l;modes(x,t,[R.r(700,1200),R.r(1500,2500),3400],.005,.9);puff(x,t,1900,.8,.004,.8);}return fade(norm(x,.85));});
/* metal door driven shut by a motor */
A('nw:door',2,()=>{const x=B(1.7);lay(x,env(lp(add(saw(74,.42),saw(111.5,.42)),700),pts([[0,.4],[.36,1],[.42,0]])),0,.4);thump(x,.38,105,40,.16,1.7);modes(x,.38,[92,148,233,377,610,985],.26,.75);puff(x,.38,1300,.6,.03,1);grit(x,.42,.5,24,900,4200,.14);return fade(norm(x,.95));});
/* fists and bodies against the door */
A('nw:hit',3,()=>{const x=B(1.5);thump(x,0,95,36,.14,1.7);modes(x,0,[88,143,226,365,590,950],.24,.9);puff(x,0,1000,.6,.02,1);thump(x,.10,80,40,.08,.5);return fade(norm(x,1));});
/* many boots, no voices */
A('nw:boots',1,()=>{const l=2.4,x=B(l);for(let m=0;m<6;m++){const off=R()*.12,rt=.30+R()*.02;for(let t=off;t<l-.3;t+=rt+N()*.02){thump(x,t,150,74,.022,R.r(.5,.9));puff(x,t,R.r(900,1500),.8,.012,R.r(.3,.8));}}return loop(norm(x,.8),.2);});
/* six o'clock */
A('nw:six',1,()=>{const q=[[60,0,.16],[65,.18,.16],[69,.36,.16],[65,.54,.16],[69,.72,.16],[65,.90,.16],[69,1.08,.34],[65,1.46,.16],[69,1.64,.34],[72,2.02,.16],[69,2.2,.16],[65,2.38,.16],[69,2.56,.16],[65,2.74,.16],[60,2.92,.16],[65,3.1,.9]];const x=horn(bugle(q,{off:.004}),.9);return fade(norm(x,.7),.01,.3);});
/* the hour turning over, far off */
A('nw:bell',1,()=>{const x=B(5);for(const [f,d,a] of [[98,2.2,1],[196.8,1.6,.7],[235,1.5,.55],[294,1.1,.4],[392,.9,.3],[524,.6,.2],[790,.3,.12]])ring(x,.003,f,d,a);thump(x,0,160,90,.03,.5);return fade(norm(lp(x,1500),.6));});
/* a drone with something walking round inside it */
A('nw:bed',1,()=>{const l=18,x=B(l);for(const [f,a,m] of [[36.7,1,1],[38.9,.8,2],[55,.5,1],[58.3,.42,3],[77.8,.24,2],[116.5,.10,5],[123.5,.09,4],[311,.018,7],[329.6,.018,6]]){const w=Math.round(f*(l-1))/(l-1),p=R()*TAU,q=R()*TAU;for(let i=0;i<x.length;i++){const t=i/SR;x[i]+=Math.sin(t*TAU*w+p)*a*(.55+.45*Math.sin(t*TAU*m/(l-1)+q));}}lay(x,gain(bp(pink(l),t=>260+130*Math.sin(t*TAU*2/(l-1)),1.3),2.0));return norm(loop(x,1),.55);});
/* breath right behind your ear */
A('nw:ear',2,()=>{const l=2.6,x=B(l);lay(x,env(add(gain(bp(white(1.2),t=>520+240*t,3),1),gain(bp(white(1.2),1500,4),.7),gain(bp(white(1.2),t=>1240+70*Math.sin(t*17),30),1.1)),pts([[0,0],[.3,.5],[.95,1],[1.2,0]])),0,1);lay(x,env(add(gain(bp(white(1.3),t=>480-120*t,2.4),1.2),gain(bp(white(1.3),1100,3),.6)),pts([[0,0],[.08,1],[.7,.5],[1.3,0]])),1.25,1);return fade(norm(lp(x,4200),.6));});
/* the clock running the wrong way */
A('nw:back',1,()=>{const l=3,x=B(l);for(let t=0;t<l-.05;t+=mix(.22,.028,t/l)){modes(x,t,[1800,2900,4300],.004,.8);puff(x,t,3200,1,.003,.6);}lay(x,env(saw(t=>70+t*t*60,l),pts([[0,0],[l*.9,.35],[l,0]])),0,.5);return fade(norm(rev(rev(x)),.7));});
})();
