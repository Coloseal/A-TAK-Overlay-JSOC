/* ROLL CALL - words and bars on the glass, menus, settings */
const $=s=>document.querySelector(s);
const UI=(()=>{const T={};let subT=0,tipT=0,goalT=0,popT=0,last={};const el={};const E=k=>el[k]||(el[k]=$('#'+k));
 const cls=(k,c,on)=>{const q=k+c;if(last[q]!==on){last[q]=on;E(k).classList.toggle(c,on);}};
 const txt=(sel,v)=>{const e=$(sel);if(e.textContent!==v)e.textContent=v;};
 function goal(t,n,m){if(!t){cls('goal','on',false);goalT=0;UI.goalText='';return;}UI.goalText=t+(m?'  '+n+' / '+m:'');txt('#goal span',t);txt('#goal em',m?n+' / '+m:'');cls('goal','on',true);goalT=6.5;}
 function sub(who,t,s=99,pa){if(!t){cls('sub','on',false);subT=0;return;}if(!G.set.sub&&!pa)return;txt('#sub b',who||'');txt('#sub span',t);cls('sub','pa',!!pa);cls('sub','on',true);subT=s;}
 function tip(h,s=5){if(!h){cls('tip','on',false);tipT=0;return;}if(E('tip').innerHTML!==h)E('tip').innerHTML=h;cls('tip','on',true);tipT=s;}
 function pop(a,b,s=4.5){txt('#pop small',a);txt('#pop span',b);cls('pop','on',true);popT=s;}
 function note(t,b){txt('#note h3',t);txt('#note .p span',b);cls('note','on',true);}
 function pad(sy,dg,bad){if(!sy){cls('pad','on',false);return;}const f=(q,a)=>{const e=$(q),h=a.map(v=>'<span>'+v+'</span>').join('');if(e.innerHTML!==h)e.innerHTML=h;};f('#pad .sy',sy);f('#pad .dg',dg);$('#pad .dg').className='dg'+(bad?' bad':'');cls('pad','on',true);}
 function closeNote(){cls('note','on',false);}
 function card(a,b,c){txt('#card small',a);txt('#card h2',b);txt('#card p',c||'');cls('card','on',true);}
 function noCard(){cls('card','on',false);}
 let blk=0;function black(v){if(Math.abs(v-blk)>.004||(v===0&&blk!==0)||(v===1&&blk!==1)){blk=v;E('blk').style.opacity=v;}}
 function dead(t){if(t===null){cls('dead','on',false);return;}cls('dead','on',true);E('dead').textContent=t;}
 function scr(n){for(const k of ['title','pause','chap','opt'])cls(k,'on',k===n);UI.open=n||null;}
 function buttons(sel,L){const b=$(sel);b.textContent='';for(const [t,f,off] of L){const e=document.createElement('button');e.textContent=t;if(off)e.disabled=true;e.onmouseenter=()=>SND.play('key',{v:.10});e.onclick=()=>{SND.wake();SND.play('switch',{v:.4});f();};b.appendChild(e);}}
 function hud(dt){const P=G.P,play=G.state==='play';subT-=dt;tipT-=dt;popT-=dt;goalT-=dt;if(subT<=0)cls('sub','on',false);if(tipT<=0)cls('tip','on',false);if(popT<=0)cls('pop','on',false);const tab=G.tab>.5;if(goalT<=0&&!tab)cls('goal','on',false);else if(tab&&UI.goalText)cls('goal','on',true);
  const p=play&&!P.dead?G.prompt:null;cls('dot','on',!!p);E('dot').style.display=play&&!P.dead&&!G.noHands?'':'none';cls('pr','on',!!p);if(p){txt('#pr span',p.label);txt('#pr u',p.isHold?'HOLD E':'E');$('#pr i').style.height=(p.hold*100).toFixed(0)+'%';}
  const sb=play&&!P.dead&&(P.stam<.985||P.air<.985||P.holding);cls('bars','on',sb);if(sb){$('#bars .s').style.transform='scaleX('+P.stam.toFixed(3)+')';$('#bars .s').style.opacity=P.stam<.985?(P.tired?.4:.85):0;$('#bars .a').style.transform='scaleX('+Math.max(0,P.air).toFixed(3)+')';$('#bars .a').style.opacity=P.air<.985||P.holding?.85:0;}}
 /* the objective set while the screen was still black */
 function again(){if(UI.goalText){cls('goal','on',true);goalT=6.5;}}
 function wipe(){sub();tip();goal();cls('pop','on',false);closeNote();pad();dead(null);UI.goalText='';}
 return {goal,again,sub,tip,pop,pad,note,closeNote,card,noCard,black,dead,scr,buttons,hud,wipe,cls,E,open:null,goalText:''};})();
