/* Moteur commun : ressorts physiques, panneaux, barre liquide, thèmes, sons.
   Aucune dépendance. Expose window.K */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NS=document.documentElement.dataset.app;
const store={get(k,d){try{const v=localStorage.getItem(NS+'.'+k);return v?JSON.parse(v):d}catch(_){return d}},set(k,v){try{localStorage.setItem(NS+'.'+k,JSON.stringify(v))}catch(_){}},del(k){try{localStorage.removeItem(NS+'.'+k)}catch(_){}}};
const prefs=Object.assign({theme:'auto',sound:true,buzz:true,calm:false},store.get('prefs',{}));
/* l'économie de batterie d'Android demande aussi « moins de mouvement » : seul le réglage de l'appli décide */
const calm=()=>{const c=!!prefs.calm,d=document.documentElement;if(c!==('calm'in d.dataset))c?d.dataset.calm='':delete d.dataset.calm;return c};calm();
const app=()=>$('.app'),stage=()=>$('.stage');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wait=ms=>new Promise(r=>setTimeout(r,calm()?Math.min(ms,60):ms));

/* ---------- Ressorts ---------- */
const live=new Set();let raf=0,last=0;
function tick(now){const dt=Math.min(.12,Math.max(.001,(now-last)/1000));last=now;for(const s of [...live])s.step(dt);raf=live.size?requestAnimationFrame(tick):0}
class Spring{
  constructor(x,cb,o={}){this.x=this.t=x;this.v=0;this.cb=cb;this.k=o.k||260;this.z=o.z||.62;this.eps=o.eps||.2}
  to(t,o={}){this.t=t;if(o.v!=null)this.v=o.v;if(o.k)this.k=o.k;if(o.z)this.z=o.z;this.done=o.done;
    if(calm()){this.x=t;this.v=0;live.delete(this);this.cb(t);const d=this.done;this.done=null;d&&d();return this}
    live.add(this);if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}return this}
  set(x){this.x=this.t=x;this.v=0;this.done=null;live.delete(this);this.cb(x);return this}
  kick(v){return this.to(this.t,{v:this.v+v})}
  step(dt){const c=2*Math.sqrt(this.k)*this.z,q=Math.max(4,Math.ceil(dt/.008)),h=dt/q;for(let i=0;i<q;i++){this.v+=(-this.k*(this.x-this.t)-c*this.v)*h;this.x+=this.v*h}
    if(Math.abs(this.x-this.t)<this.eps&&Math.abs(this.v)<this.eps*30){this.x=this.t;this.v=0;live.delete(this);this.cb(this.x);const d=this.done;this.done=null;d&&d();return}
    this.cb(this.x)}
}
/* Corps : un élément dont x, y, rotation, échelle et opacité ont chacun leur ressort */
class Body{
  constructor(el,init={},o={}){this.el=el;const d={x:0,y:0,r:0,s:1,o:1,...init};this.p={};
    for(const n in d)this.p[n]=new Spring(d[n],()=>this.draw(),{...o,eps:n==='s'||n==='o'?.002:n==='r'?.05:.2});this.draw()}
  draw(){const p=this.p;if(!p.o)return;this.el.style.transform=`translate3d(${p.x.x.toFixed(2)}px,${p.y.x.toFixed(2)}px,0) rotate(${p.r.x.toFixed(2)}deg) scale(${Math.max(0,p.s.x).toFixed(4)})`;this.el.style.opacity=clamp(p.o.x,0,1)}
  to(t,o={}){let n=Object.keys(t).length;for(const k in t)this.p[k].to(t[k],{...o,v:o.v&&o.v[k],done:()=>{if(--n===0&&o.done)o.done()}});return this}
  set(t){for(const k in t)this.p[k].set(t[k]);return this}
}
/* Les mêmes ressorts, échantillonnés pour CSS et WAAPI */
function ease(k,z){const pts=[];let x=0,v=0,T=0;const c=2*Math.sqrt(k)*z,h=1/240;let still=0;
  while(T<2){v+=(-k*(x-1)-c*v)*h;x+=v*h;T+=h;pts.push(x);still=Math.abs(x-1)<.002&&Math.abs(v)<.02?still+1:0;if(still>8)break}
  const n=36,out=[0];for(let i=1;i<n;i++)out.push(+pts[Math.floor(i/n*(pts.length-1))].toFixed(4));out.push(1);
  const e=`linear(${out.join(',')})`;return CSS.supports('transition-timing-function',e)?{e,d:T*1000}:{e:'cubic-bezier(.3,1.5,.5,1)',d:620}}
const POP=ease(330,.42),SOFT=ease(210,.7),WOB=ease(420,.24);
{const r=document.documentElement.style;r.setProperty('--pop',POP.e);r.setProperty('--pop-d',POP.d+'ms');r.setProperty('--soft',SOFT.e);r.setProperty('--soft-d',SOFT.d+'ms')}
const from=(el,f,o={})=>{if(!el||calm())return;const E=o.ease||SOFT;return el.animate([f,{transform:'none',opacity:1}].map((k,i)=>i?k:{opacity:0,...k}),{duration:E.d*(o.slow||1),delay:o.delay||0,easing:E.e,fill:'backwards'})};
function enter(root,d=0){$$('[data-in]',root).forEach((e,i)=>from(e,{transform:'translateY(54px) scale(.94)'},{delay:d+Math.min(i,9)*48}));
  $$('[data-pop]',root).forEach((e,i)=>from(e,{transform:'scale(.2) rotate(-14deg)'},{delay:d+120+Math.min(i,12)*45,ease:POP}))}
const gulp=(el,p=.24)=>el&&!calm()&&el.animate([{transform:'scale(1)'},{transform:`scale(${1+p},${1-p*.7})`,offset:.18},{transform:`scale(${1-p*.4},${1+p*.6})`,offset:.42},{transform:`scale(${1+p*.2},${1-p*.15})`,offset:.68},{transform:'scale(1)'}],{duration:620,easing:'ease-out'});
const shake=el=>el&&!calm()&&el.animate([0,-9,8,-6,4,-2,0].map(x=>({translate:x+'px',rotate:x/6+'deg'})),{duration:460});
function roll(el,to,o={}){if(!el)return;const f=o.fmt||(n=>Math.round(n)),a=o.from||0;if(calm()){el.textContent=f(to);return}
  const s=new Spring(a,x=>el.textContent=f(x),{k:o.k||60,z:1,eps:Math.max(.01,Math.abs(to-a)/400)});el.textContent=f(a);setTimeout(()=>s.to(to),o.delay||0)}

/* ---------- Appui ---------- */
let held=null;const rel=()=>{if(held){held.classList.remove('dn');held=null}};
addEventListener('pointerdown',e=>{const b=e.target.closest('.press,.tog');if(b){held=b;b.classList.add('dn')}},true);
['pointerup','pointercancel','scroll','dragend'].forEach(n=>addEventListener(n,rel,true));

/* ---------- Sons et vibrations ---------- */
let ac;const note=(f,t=0,d=.16,type='sine',g=.12,slide)=>{if(!prefs.sound)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
  const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,n);if(slide)o.frequency.exponentialRampToValueAtTime(slide,n+d);
  a.gain.setValueAtTime(0,n);a.gain.linearRampToValueAtTime(g,n+.008);a.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(a).connect(ac.destination);o.start(n);o.stop(n+d+.02)}catch(_){}};
const snd={pop:()=>note(420,0,.11,'sine',.1,760),drop:()=>note(520,0,.16,'sine',.1,190),bell:()=>{note(2093,0,.9,'sine',.1);note(4186,0,.5,'sine',.035);note(2093,.16,1.1,'sine',.07)},
  key:()=>{note(1400,0,.04,'square',.03);note(900,.07,.05,'square',.03);note(180,.16,.14,'triangle',.16)},win:()=>[523,659,784,1047].forEach((f,i)=>note(f,i*.09,.4,'triangle',.11))};
const buzz=p=>{if(prefs.buzz&&navigator.vibrate)try{navigator.vibrate(p)}catch(_){}};

/* ---------- Thème ---------- */
const dk=matchMedia('(prefers-color-scheme:dark)');
const applyTheme=()=>{const d=prefs.theme==='dark'||(prefs.theme==='auto'&&dk.matches);document.documentElement.dataset.theme=d?'dark':'light';const m=$('meta[name=theme-color]');if(m)m.content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()};
dk.addEventListener('change',applyTheme);
function setTheme(t,at){prefs.theme=t;store.set('prefs',prefs);
  if(!document.startViewTransition||calm()){applyTheme();return}
  const x=at?at.x:innerWidth/2,y=at?at.y:0,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  document.startViewTransition(applyTheme).ready.then(()=>document.documentElement.animate({clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:620,easing:'cubic-bezier(.5,0,.1,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})}

/* ---------- Repères dans l'appli ---------- */
const rect=el=>{const a=app().getBoundingClientRect(),r=el.getBoundingClientRect();return{x:r.left-a.left,y:r.top-a.top,w:r.width,h:r.height,cx:r.left-a.left+r.width/2,cy:r.top-a.top+r.height/2}};

/* ---------- Panneaux ---------- */
const sheets=[];
/* l'écran du dessous devient flou, et ses boucles animées se mettent en pause */
function floute(){const L=sheets.filter(x=>!x.dead),U=new Set(L.map(x=>x.under?x.under.el:stage()));[stage(),...$$('.sheet')].forEach(n=>n&&n.classList.toggle('flou',U.has(n)));K.vues&&K.vues()}
function sheet(html,o={}){
  const A=app(),sh=document.createElement('button');sh.className='shade';sh.setAttribute('aria-label','Fermer');
  const el=document.createElement('section');el.className='sheet '+(o.top?'from-top ':'')+(o.cls||'');el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.tabIndex=-1;
  el.innerHTML=`<div class="grab"></div><div class="sheet-in">${html}</div>`;
  const z=100+sheets.length*10;sh.style.zIndex=z;el.style.zIndex=z+1;A.append(sh,el);const lvl=sheets.filter(x=>!x.dead).length,born=performance.now();/* hauteur selon le contenu, 5/6 de l'écran précédent au plus */el.style.maxHeight=`calc(${Math.max(45,100*Math.pow(5/6,lvl+1)).toFixed(2)}% + 60px)`;
  const S={el,sh,o,y:0,depth:0,under:[...sheets].reverse().find(x=>!x.dead)||null};sheets.push(S);
  const H=()=>el.offsetHeight-60||1;
  S.draw=()=>{el.style.transform=`translate3d(0,${(o.top?-S.y:S.y).toFixed(1)}px,0) scale(${1-S.depth*.06})`};
  const sp=S.sp=new Spring(H()+70,y=>{S.y=y;S.draw();const p=clamp(1-y/H(),0,1);sh.style.opacity=p;
    if(S.under){S.under.depth=p;S.under.draw()}else{const g=stage();g.style.transform=p?`translateY(${p*(o.top?46:14)}px) scale(${1-p*.07})`:'';g.style.borderRadius=p?p*54+'px':''}},{k:230,z:.74});
  S.sp.set(H()+70);
  /* glissement confié au compositeur : il reste fluide même si le téléphone est occupé à dessiner autre chose */
  let run=[];const nodes=()=>{const u=S.under?S.under.el:stage();return[el,sh,u]},snap=n=>({transform:n.style.transform||'none',opacity:n.style.opacity||1});
  S.halt=()=>{if(!run.length)return;const m=new DOMMatrix(getComputedStyle(el).transform);run.forEach(a=>{a.onfinish=null;a.cancel()});run=[];sp.set(o.top?-m.m42:m.m42)};
  S.glide=(to,{d=560,e='cubic-bezier(.2,1.02,.3,1)',done}={})=>{S.halt();const N=nodes(),A=N.map(snap);sp.set(to);if(calm()||!el.isConnected){done&&done();return}const B=N.map(snap);window.K&&(K.still=performance.now()+d+40);
    run=N.map((n,i)=>n.animate(i===1?[{opacity:A[i].opacity},{opacity:B[i].opacity}]:[{transform:A[i].transform},{transform:B[i].transform}],{duration:d,easing:e,fill:'both'}));const mine=run;run[0].onfinish=()=>{mine.forEach(a=>a.cancel());if(run===mine)run=[];done&&done()}};
  S.close=(v=0)=>{if(S.dead)return;S.dead=true;floute();sh.style.pointerEvents=el.style.pointerEvents='none';const left=clamp(1-Math.max(0,S.y)/H(),.35,1);S.glide(H()+70,{d:Math.round((v>900?240:340)*left),e:v>300?'cubic-bezier(.25,.6,.6,1)':'cubic-bezier(.45,.05,.75,.6)',done:()=>{sheets.splice(sheets.indexOf(S),1);el.remove();sh.remove();o.onclose&&o.onclose()}})};
  /* le toucher qui vient d'ouvrir le panneau ne doit pas le refermer */sh.onclick=()=>performance.now()-born>450&&S.close();
  /* tirer vers le bas pour fermer */
  let d=null;const body=$('.sheet-in',el);
  const start=(y,grab)=>{if(!S.dead)S.halt();if(o.top)y=-y;d={y0:y,ly:y,t:performance.now(),v:0,grab,on:grab}};
  const mv=(y,e)=>{if(!d||S.dead)return;if(o.top)y=-y;const dy=y-d.y0;if(!d.on){if(dy>7&&(o.top?body.scrollTop+body.clientHeight>=body.scrollHeight-1:body.scrollTop<=0)){d.on=true;d.y0=y}else{if(Math.abs(dy)>7)d=null;return}}
    if(e.cancelable)e.preventDefault();const n=performance.now();d.v=d.v*.6+.4*(y-d.ly)/Math.max(1,n-d.t)*1000;d.ly=y;d.t=n;const q=y-d.y0;sp.set(q>0?q:q*.16)};
  const end=()=>{if(!d)return;const a=d;d=null;if(!a.on||S.dead)return;if(performance.now()-a.t>80)a.v=0;if(sp.x>H()*.32||a.v>700)S.close(a.v);else S.glide(0,{d:380})};
  el.addEventListener('touchstart',e=>{if(e.target.closest('.sld,.nodrag,input,textarea'))return;start(e.touches[0].clientY,!!e.target.closest('.grab'))},{passive:true});
  el.addEventListener('touchmove',e=>mv(e.touches[0].clientY,e),{passive:false});el.addEventListener('touchend',end);el.addEventListener('touchcancel',end);
  $('.grab',el).addEventListener('mousedown',e=>{start(e.clientY,true);const m=x=>mv(x.clientY,x),u=()=>{end();removeEventListener('mousemove',m);removeEventListener('mouseup',u)};addEventListener('mousemove',m);addEventListener('mouseup',u)});
  o.init&&o.init(el,S);sp.set(H()+70);S.glide(0);setTimeout(floute,calm()?0:260);enter(el,70);el.focus({preventScroll:true});buzz(6);return S}
/* appui long sur une ligne : elle se décolle et suit le doigt ; lâchée hors du panneau, elle repart */
function pluck(row,o){let t=0,g=null,d=null,hot=false;const sh=row.closest('.sheet'),A=app();
  const lift=()=>{if(!d||!row.isConnected)return;if(o.can&&!o.can()){d=null;shake(row);return}const r=rect(row);g=row.cloneNode(true);const cs=$$('canvas',row);$$('canvas',g).forEach((k,i)=>cs[i].width&&k.getContext('2d').drawImage(cs[i],0,0));g.className='row lifted';g.removeAttribute('data-in');g.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px`;A.append(g);row.style.opacity=.18;buzz(18);snd.pop();g.animate(calm()?[]:[{scale:1},{scale:1.07,offset:.5},{scale:1.04}],{duration:260,fill:'forwards',easing:'ease-out'});row._drag=1;put()};
  const put=()=>{const x=d.x-d.x0,y=d.y-d.y0,b=sh?sh.getBoundingClientRect():null,a=A.getBoundingClientRect(),h=Math.abs(x)>a.width*.36||d.x<a.left+22||d.x>a.right-22||(b&&(o.top?d.y>b.bottom:d.y<b.top));g.style.transform=`translate3d(${x}px,${y}px,0) rotate(${clamp(x*.035,-9,9)}deg)`;if(h!==hot){hot=h;buzz(h?12:5);g.classList.toggle('hot',h);sh&&sh.classList.toggle('let',h)}};
  const down=(x,y)=>{clearTimeout(t);d={x0:x,y0:y,x,y};t=setTimeout(lift,380)};
  const move=(x,y,e)=>{if(!d)return;d.x=x;d.y=y;if(!g){if(Math.hypot(x-d.x0,y-d.y0)>9){clearTimeout(t);d=null}return}if(e.cancelable)e.preventDefault();e.stopPropagation();put()};
  const home=()=>{const G=g;g=null;const f=()=>{G.remove();row.style.opacity=''};if(calm())return f();G.animate([{transform:G.style.transform},{transform:'none'}],{duration:340,easing:POP.e}).onfinish=f;G.style.transform='none'};
  const gone=()=>{const G=g;g=null;const a=A.getBoundingClientRect(),r=rect(G),h=row.offsetHeight;snd.drop();if(calm()){G.remove();return o.out()}G.animate([{transform:G.style.transform,opacity:1},{transform:`translate(${a.width/2-r.cx+(d0.x-d0.x0)}px,${a.height*.42-r.cy+(d0.y-d0.y0)}px) scale(.35)`,opacity:0}],{duration:380,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'}).onfinish=()=>G.remove();row.style.minHeight=0;row.style.overflow='hidden';row.animate([{height:h+'px',paddingTop:'12px',paddingBottom:'12px'},{height:0,paddingTop:0,paddingBottom:0}],{duration:260,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>o.out()};
  let d0=null;const up=ok=>{clearTimeout(t);if(!d)return;d0=d;d=null;if(!g)return;setTimeout(()=>row._drag=0,80);const h=hot&&ok;hot=false;sh&&sh.classList.remove('let');if(!h)return home();const q=o.ask&&o.ask();if(q){home();return confirm(q[0],q[1],o.out)}gone()};
  row.classList.add('plk');row.addEventListener('touchstart',e=>{if(e.touches.length>1){up(false);return}down(e.touches[0].clientX,e.touches[0].clientY)},{passive:true});row.addEventListener('touchmove',e=>move(e.touches[0].clientX,e.touches[0].clientY,e),{passive:false});row.addEventListener('touchend',e=>{if(g&&e.cancelable)e.preventDefault();up(true)});row.addEventListener('touchcancel',()=>up(false));
  row.addEventListener('mousedown',e=>{if(e.button)return;down(e.clientX,e.clientY);const m=x=>move(x.clientX,x.clientY,x),u=()=>{up(true);removeEventListener('mousemove',m);removeEventListener('mouseup',u)};addEventListener('mousemove',m);addEventListener('mouseup',u)});
  row.addEventListener('contextmenu',e=>e.preventDefault());row.addEventListener('dragstart',e=>e.preventDefault());row.addEventListener('click',e=>{if(row._drag){e.preventDefault();e.stopImmediatePropagation()}},true)}
const closeAll=()=>[...sheets].reverse().forEach(s=>s.close());
addEventListener('keydown',e=>{if(e.key==='Escape')back()});
let onBack=()=>false;
function back(){const m=$('.moment');if(m&&m._close){m._close();return true}const s=[...sheets].reverse().find(s=>!s.dead);if(s){s.close();return true}return onBack()}
/* Bouton retour d'Android : ferme le panneau au lieu de quitter */
try{history.replaceState({k:0},'');history.pushState({k:1},'');addEventListener('popstate',()=>{if(back())history.pushState({k:1},'');else history.back()})}catch(_){}

/* ---------- Tache liquide (barre du bas, sélecteurs) ---------- */
function liquid(box,btns,i0){let blob=$('.blob',box);if(!blob){blob=document.createElement('i');blob.className='blob';box.prepend(blob)}
  const W=()=>{blob.style.left=L.x+'px';blob.style.width=Math.max(20,R.x-L.x)+'px'};
  const L=new Spring(0,()=>R&&W(),{k:300,z:.7});let R=null;R=new Spring(0,W,{k:300,z:.7});let cur=-1;
  const go=(i,now)=>{const b=btns[i];if(!b)return;const a=b.offsetLeft,z=a+b.offsetWidth;btns.forEach((x,j)=>x.classList.toggle('on',j===i));
    if(now||cur<0){L.set(a);R.set(z)}else{const right=i>cur;L.to(a,{k:right?170:460,z:.72});R.to(z,{k:right?460:170,z:.72})}cur=i};
  go(i0,true);return{go,re:()=>go(cur,true)}}
function seg(opts,val,cb,label=''){const el=document.createElement('div');el.className='seg nodrag';el.setAttribute('role','group');if(label)el.setAttribute('aria-label',label);
  el.innerHTML=opts.map(o=>`<button type="button" data-v="${o[0]}">${o[1]}</button>`).join('');const bs=$$('button',el);let lq;
  requestAnimationFrame(()=>lq=liquid(el,bs,Math.max(0,opts.findIndex(o=>o[0]===val))));
  bs.forEach((b,i)=>b.onclick=e=>{lq.go(i);snd.pop();buzz(5);cb(b.dataset.v,{x:e.clientX||rect(b).cx,y:e.clientY||rect(b).cy})});return el}
function slider(o){const el=document.createElement('div');el.className='sld';el.innerHTML=`<div class="tr"><div class="fl"></div></div><input type="range" min="${o.min}" max="${o.max}" step="${o.step||1}" value="${o.val}" aria-label="${esc(o.label)}"><div class="th"></div>`;
  const inp=$('input',el),fl=$('.fl',el),th=$('.th',el);let lx=0;
  const pos=p=>{const w=el.offsetWidth-76;return 38+p*w};
  const sp=new Spring(0,p=>{const x=pos(p),t=clamp((x-lx)*3.2,-26,26);lx=x;fl.style.width=x+'px';th.style.transform=`translateX(${x}px) translateX(-50%) rotate(${t.toFixed(1)}deg)`},{k:520,z:.5,eps:.001});
  const p=()=>(inp.value-o.min)/(o.max-o.min);const txt=()=>{th.textContent=o.fmt(+inp.value);inp.setAttribute('aria-valuetext',th.textContent)};
  txt();requestAnimationFrame(()=>{lx=pos(p());sp.set(0);sp.to(p(),{k:140,z:.6})});inp.oninput=()=>{txt();sp.to(p(),{k:520,z:.5});o.on(+inp.value)};inp.onchange=()=>{buzz(5);sp.to(p());o.end&&o.end(+inp.value)};return el}
function toggle(on,cb,label){const b=document.createElement('button');b.className='tog'+(on?' on':'');b.setAttribute('role','switch');b.setAttribute('aria-checked',on);b.setAttribute('aria-label',label);b.onclick=()=>{on=!on;b.classList.toggle('on',on);b.setAttribute('aria-checked',on);snd.pop();buzz(5);cb(on)};return b}

/* ---------- Ossature : la même dans toutes les applis ----------
   en haut à droite, les paramètres · en haut, ce qu'on écarte · au centre, une seule chose · en bas, ce qu'on garde */
/* tirer un bouton : l'écran sort et suit le doigt */
function tug(b,open,down){let d=null;const st=(x,y)=>{d={x,y,ly:y,t:performance.now(),v:0}};
  const mv=(x,y,e)=>{if(!d)return;const q=(y-d.y)*(down?1:-1);if(!d.s){if(Math.abs(x-d.x)>14&&Math.abs(x-d.x)>Math.abs(q)){d=null;return}if(q<9)return;d.s=open();if(!d.s){d=null;return}d.H=d.s.el.offsetHeight-60;d.s.halt();d.y=y}
    if(e.cancelable)e.preventDefault();const n=performance.now(),w=(y-d.y)*(down?1:-1);d.v=d.v*.6+.4*((y-d.ly)*(down?1:-1))/Math.max(1,n-d.t)*1000;d.ly=y;d.t=n;const p=d.H-w*1.15-26;d.s.sp.set(p>0?p:p*.12)};
  const end=()=>{const a=d;d=null;if(!a||!a.s||a.s.dead)return;b._tug=1;setTimeout(()=>b._tug=0,60);if(performance.now()-a.t>90)a.v=0;a.v<-350||(a.s.sp.x>a.H*.72&&a.v<350)?a.s.close():a.s.glide(0,{d:420})};
  b.addEventListener('touchstart',e=>st(e.touches[0].clientX,e.touches[0].clientY),{passive:true});b.addEventListener('touchmove',e=>mv(e.touches[0].clientX,e.touches[0].clientY,e),{passive:false});b.addEventListener('touchend',end);b.addEventListener('touchcancel',end);
  b.addEventListener('mousedown',e=>{st(e.clientX,e.clientY);const m=x=>mv(x.clientX,x.clientY,x),u=()=>{end();removeEventListener('mousemove',m);removeEventListener('mouseup',u)};addEventListener('mousemove',m);addEventListener('mouseup',u)});
  b.addEventListener('click',e=>{if(b._tug){e.preventDefault();e.stopImmediatePropagation()}},true)}
function shell(o){const st=stage(),P=o.panes||{},bin=o.bin&&P[o.bin],dk=o.dock;
  st.innerHTML=`<div class="veil" ${o.veil===false?'style="opacity:0"':''}></div><header class="top">${(o.lead||[]).map(t=>`<button class="rnd press lead" data-tool="${t.id}" aria-label="${t.label}">${icon(t.icon)}</button>`).join('')}${o.word?`<button class="word press" id="logo" aria-label="${o.word}">${o.word}</button>`:''}${bin?`<button class="bin press" data-t="${o.bin}" aria-label="${bin.title}">${icon('x')}<span>${bin.title}</span></button>`:''}<div class="tools">${o.tools.map(t=>`<button class="rnd press" data-tool="${t.id}" aria-label="${t.label}">${icon(t.icon)}</button>`).join('')}</div></header><main class="view ${o.scroll?'scroll':''}" data-v="${o.main}"></main><footer class="dockbar">${dk?`<button class="dock press big" data-t="${dk.id}">${icon(dk.icon)}<b>${dk.label}</b><span class="th3"></span></button>`:''}${o.extra?`<button class="dk2 press" aria-label="${o.extra.label}">${icon(o.extra.icon)}</button>`:''}</footer>`;
  const v=$('.view',st),op={};const T={get id(){const s=[...sheets].reverse().find(s=>!s.dead&&s.pane);return s?s.pane:o.main},view:v,btn:id=>$(`[data-t="${id}"]`,st)||$(`[data-tool="${id}"]`,st),
    refresh(){o.render(v);for(const s of sheets)if(s.pane&&!s.dead){const b=$('.sheet-in',s.el),y=b.scrollTop;P[s.pane].render($('.pane',s.el));b.scrollTop=y}},
    badge(id,n,th){const b=T.btn(id);if(!b)return;let e=$('.n',b);const was=e?+e.textContent:0;if(!n&&e)e.remove();if(n){if(!e){e=document.createElement('em');e.className='n';b.append(e)}e.textContent=n;if(n!==was)gulp(e,.5)}b.classList.toggle('zero',!n);const t=$('.th3',b);if(t&&th!=null&&t._h!==th){t._h=th;t.innerHTML=th;if(n>was)from(t.firstElementChild,{transform:'scale(.2)'},{ease:POP})}},
    pull(id,p){const b=T.btn(id);if(b){b.classList.toggle('hot',p>.75);b.style.transform=p?`scale(${1+clamp(p,0,1)*(id===o.bin?.35:.07)})`:''}},
    go(id){if(id===o.main||id===0){closeAll();return}if(T.id===id)return;const q=P[id];if(!q)return;const s=sheet(`<h2 data-in>${q.title}</h2><div class="pane" data-v="${id}"></div>`,{top:q.top,cls:'tall',init:el=>q.render($('.pane',el))});s.pane=id;snd.pop();return s}};
  $$('[data-t]',st).forEach(b=>{b.onclick=()=>T.go(b.dataset.t);tug(b,()=>T.go(b.dataset.t),b.dataset.t===o.bin)});$$('[data-tool]',st).forEach(b=>{const t=[...(o.lead||[]),...o.tools].find(x=>x.id===b.dataset.tool);b.onclick=()=>t.fn?t.fn():T.go(t.id)});if(o.extra)$('.dk2',st).onclick=o.extra.fn;
  o.render(v);enter(v,200);from($('.dockbar',st),{transform:'translateY(130px)'},{delay:200,ease:POP});from($('.top',st),{transform:'translateY(-90px)'},{delay:120});return T}

/* ---------- Notification ---------- */
let tEl,tSp,tT;
function toast(msg,ic='check'){if(!tEl){tEl=document.createElement('div');tEl.className='toast';tEl.setAttribute('role','status');app().append(tEl);tSp=new Spring(-140,y=>tEl.style.transform=`translate(-50%,${y}px) scale(${clamp(1+y/600,.7,1.06)},${clamp(1-y/500,.94,1.2)})`,{k:300,z:.5})}
  tEl.innerHTML=`<i>${icon(ic)}</i><span>${esc(msg)}</span>`;from($('i',tEl),{transform:'scale(0) rotate(-90deg)'},{delay:120,ease:POP});tSp.to(0,{k:300,z:.5});clearTimeout(tT);tT=setTimeout(()=>tSp.to(-140,{k:220,z:1}),2300)}

/* ---------- Éclats, vols, grands moments ---------- */
function burst(x,y,o={}){if(calm())return;const sh=o.shapes||[],co=o.colors||['#fff'],n=o.n||34,box=o.box||app();
  for(let i=0;i<n;i++){const p=document.createElement('i');p.className='bit';const s=9+Math.random()*13,c=co[i%co.length],f=i%3===0&&sh.length?sh[(i/3|0)%sh.length]:null;
    if(f){p.innerHTML=`<svg viewBox="0 0 24 24" width="${s*2}" height="${s*2}" fill="${c}">${f}</svg>`}else p.style.cssText=`width:${s}px;height:${i%2?s:s*2.1}px;border-radius:${s}px;background:${c}`;
    box.append(p);const a=Math.random()*6.283,d=(o.r||110)+Math.random()*(o.r||110)*1.5,dx=Math.cos(a)*d,dy=Math.sin(a)*d-90,r=Math.random()*720-360,b=`translate(${x}px,${y}px) translate(-50%,-50%) `;
    p.animate([{transform:b+'scale(.2)',opacity:1,easing:'cubic-bezier(.1,.7,.3,1)'},{transform:b+`translate(${dx}px,${dy}px) rotate(${r*.6}deg)`,opacity:1,offset:.4,easing:'cubic-bezier(.5,0,.9,.6)'},{transform:b+`translate(${dx*1.2}px,${dy+300+Math.random()*140}px) rotate(${r}deg) scale(.7)`,opacity:0}],{duration:1300+Math.random()*700,fill:'forwards'}).onfinish=()=>p.remove()}}
function ring(x,y,c='#fff',box){if(calm())return;for(let i=0;i<2;i++){const p=document.createElement('i');p.className='bit';p.style.cssText=`width:120px;height:120px;border-radius:50%;border:12px solid ${c}`;(box||app()).append(p);const b=`translate(${x-60}px,${y-60}px) `;p.animate([{transform:b+'scale(.2)',opacity:.9},{transform:b+'scale(4)',opacity:0}],{duration:850,delay:i*140,easing:'cubic-bezier(.1,.6,.3,1)',fill:'both'}).onfinish=()=>p.remove()}}
/* Un élément vole en cloche vers une cible, qui l'avale */
function fly(node,a,b,o={}){return new Promise(res=>{const el=document.createElement('div');el.className='fly';el.append(node);el.style.cssText=`left:0;top:0;width:${a.w}px;height:${a.h}px`;if(calm()){res();return}app().append(el);
  const s1=o.end||Math.min(b.w/a.w,.2),x0=a.cx-a.w/2,y0=a.cy-a.h/2,x1=b.cx-a.w/2,y1=b.cy-a.h/2,up=o.up||120,K=[];for(let i=0;i<=14;i++){const t=i/14,u=1-t;K.push({transform:`translate(${x0+(x1-x0)*t}px,${u*u*y0+2*u*t*(Math.min(y0,y1)-up)+t*t*y1}px) rotate(${(o.spin||0)*t}deg) scale(${1+(s1-1)*Math.pow(t,.8)})`})}
  el.animate(K,{duration:o.d||560,easing:'cubic-bezier(.45,.05,.75,.7)',fill:'forwards'}).onfinish=()=>{el.remove();res()}})}
function moment(html,o={}){const m=document.createElement('section');m.className='moment '+(o.cls||'');m.setAttribute('role','dialog');m.tabIndex=-1;m.innerHTML=html;app().append(m);const W=app().offsetWidth,H=app().offsetHeight,x=o.x??W/2,y=o.y??H/2,R=Math.hypot(W,H);
  if(!calm())m.animate([{clipPath:`circle(0 at ${x}px ${y}px)`},{clipPath:`circle(${R}px at ${x}px ${y}px)`}],{duration:620,easing:'cubic-bezier(.6,0,.15,1)'});
  m._close=cb=>{if(m._dead)return;m._dead=true;const end=()=>{m.remove();o.onclose&&o.onclose();typeof cb==='function'&&cb()};if(calm())return end();m.animate([{clipPath:`circle(${R}px at ${x}px ${H-50}px)`},{clipPath:`circle(0 at ${x}px ${H-50}px)`}],{duration:460,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'}).onfinish=end};
  enter(m,260);$$('[data-close]',m).forEach(b=>b.onclick=()=>m._close());m.focus({preventScroll:true});o.init&&o.init(m);return m}
function splash(word,o={}){const s=document.createElement('div');s.className='splash';s.innerHTML=`${o.pre||''}<b>${[...word].map(c=>`<i>${c}</i>`).join('')}</b>`;app().append(s);/* l'écran posé par la page dès le premier affichage */const av=$('.avant');av&&av.remove();if(calm()){s.remove();return Promise.resolve()}
  $$('i',s).forEach((e,i)=>from(e,{transform:`translateY(130px) rotate(${i%2?24:-24}deg)`},{delay:(o.delay||80)+i*70,ease:POP}));
  o.init&&o.init(s);return new Promise(r=>setTimeout(()=>{const H=app().offsetHeight,W=app().offsetWidth;r();s.animate([{clipPath:`circle(${H}px at 50% 50%)`},{clipPath:`circle(0 at 50% 50%)`}],{duration:520,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'}).onfinish=()=>s.remove()},o.time||950))}

/* ---------- Icônes ---------- */
/* icônes pleines : Phosphor Icons, licence MIT */
const I={qr:'<path d="M120,56v48a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V56A16,16,0,0,1,56,40h48A16,16,0,0,1,120,56Zm-16,80H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm96-96H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40ZM144,184a8,8,0,0,0,8-8V144a8,8,0,0,0-16,0v32A8,8,0,0,0,144,184Zm64-32H184v-8a8,8,0,0,0-16,0v56H144a8,8,0,0,0,0,16h32a8,8,0,0,0,8-8V168h24a8,8,0,0,0,0-16Zm0,32a8,8,0,0,0-8,8v16a8,8,0,0,0,16,0V192A8,8,0,0,0,208,184Z"/>',
  pad:'<path d="M200,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V40A16,16,0,0,0,200,24ZM80,164a12,12,0,1,1,12-12A12,12,0,0,1,80,164Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,80,124Zm0-40A12,12,0,1,1,92,72,12,12,0,0,1,80,84Zm48,120a12,12,0,1,1,12-12A12,12,0,0,1,128,204Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,128,164Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,128,124Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,128,84Zm48,80a12,12,0,1,1,12-12A12,12,0,0,1,176,164Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,176,124Zm0-40a12,12,0,1,1,12-12A12,12,0,0,1,176,84Z"/>',
  book:'<path d="M160,112a24,24,0,1,1-24-24A24,24,0,0,1,160,112Zm64-72V216a16,16,0,0,1-16,16H64a16,16,0,0,1-16-16V192H32a8,8,0,0,1,0-16H48V136H32a8,8,0,0,1,0-16H48V80H32a8,8,0,0,1,0-16H48V40A16,16,0,0,1,64,24H208A16,16,0,0,1,224,40ZM190.4,163.2A67.88,67.88,0,0,0,163,141.51a40,40,0,1,0-53.94,0A67.88,67.88,0,0,0,81.6,163.2a8,8,0,1,0,12.8,9.6,52,52,0,0,1,83.2,0,8,8,0,1,0,12.8-9.6Z"/>',
  school:'<path d="M176,207.24a119,119,0,0,0,16-7.73V240a8,8,0,0,1-16,0Zm11.76-88.43-56-29.87a8,8,0,0,0-7.52,14.12L171,128l17-9.06Zm64-29.87-120-64a8,8,0,0,0-7.52,0l-120,64a8,8,0,0,0,0,14.12L32,117.87v48.42a15.91,15.91,0,0,0,4.06,10.65C49.16,191.53,78.51,216,128,216a130,130,0,0,0,48-8.76V130.67L171,128l-43,22.93L43.83,106l0,0L25,96,128,41.07,231,96l-18.78,10-.06,0L188,118.94a8,8,0,0,1,4,6.93v73.64a115.63,115.63,0,0,0,27.94-22.57A15.91,15.91,0,0,0,224,166.29V117.87l27.76-14.81a8,8,0,0,0,0-14.12Z"/>',
  padd:'<path d="M256,136a8,8,0,0,1-8,8H232v16a8,8,0,0,1-16,0V144H200a8,8,0,0,1,0-16h16V112a8,8,0,0,1,16,0v16h16A8,8,0,0,1,256,136ZM144,157.68a68,68,0,1,0-71.9,0c-20.65,6.76-39.23,19.39-54.17,37.17A8,8,0,0,0,24,208H192a8,8,0,0,0,6.13-13.15C183.18,177.07,164.6,164.44,144,157.68Z"/>',
  flip:'<path d="M208,56H180.28L166.65,35.56A8,8,0,0,0,160,32H96a8,8,0,0,0-6.65,3.56L75.71,56H48A24,24,0,0,0,24,80V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V80A24,24,0,0,0,208,56ZM156.81,166.4A48.21,48.21,0,0,1,96,163.77V168a8,8,0,0,1-16,0V144a8,8,0,0,1,8-8h24a8,8,0,0,1,0,16h-5.15a32.12,32.12,0,0,0,40.34,1.61,8,8,0,0,1,9.62,12.79ZM176,120a8,8,0,0,1-8,8H144a8,8,0,0,1,0-16h5.15a32.12,32.12,0,0,0-40.34-1.61A8,8,0,0,1,99.19,97.6,48.21,48.21,0,0,1,160,100.23V96a8,8,0,0,1,16,0Z"/>',
  up:'<path d="M240,56v64a8,8,0,0,1-13.66,5.66L200,99.31l-58.34,58.35a8,8,0,0,1-11.32,0L96,123.31,29.66,189.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0L136,140.69,188.69,88,162.34,61.66A8,8,0,0,1,168,48h64A8,8,0,0,1,240,56Z"/>',
  pen:'<path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM192,108.68,147.31,64l24-24L216,84.68Z"/>',
  cam:'<path d="M208,56H180.28L166.65,35.56A8,8,0,0,0,160,32H96a8,8,0,0,0-6.65,3.56L75.71,56H48A24,24,0,0,0,24,80V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V80A24,24,0,0,0,208,56Zm-44,76a36,36,0,1,1-36-36A36,36,0,0,1,164,132Z"/>',
  down:'<path d="M229.66,141.66l-96,96a8,8,0,0,1-11.32,0l-96-96A8,8,0,0,1,32,128H72V48A16,16,0,0,1,88,32h80a16,16,0,0,1,16,16v80h40a8,8,0,0,1,5.66,13.66Z"/>',
  pin:'<path d="M128,16a88.1,88.1,0,0,0-88,88c0,75.3,80,132.17,83.41,134.55a8,8,0,0,0,9.18,0C136,236.17,216,179.3,216,104A88.1,88.1,0,0,0,128,16Zm0,56a32,32,0,1,1-32,32A32,32,0,0,1,128,72Z"/>',
  heart:'<path d="M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z"/>',
  check:'<path d="M243.31,90.91l-128.4,128.4a16,16,0,0,1-22.62,0l-71.62-72a16,16,0,0,1,0-22.61l20-20a16,16,0,0,1,22.58,0L104,144.22l96.76-95.57a16,16,0,0,1,22.59,0l19.95,19.54A16,16,0,0,1,243.31,90.91Z"/>',
  x:'<path d="M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z"/>',
  search:'<path d="M168,112a56,56,0,1,1-56-56A56,56,0,0,1,168,112Zm61.66,117.66a8,8,0,0,1-11.32,0l-50.06-50.07a88,88,0,1,1,11.32-11.31l50.06,50.06A8,8,0,0,1,229.66,229.66ZM112,184a72,72,0,1,0-72-72A72.08,72.08,0,0,0,112,184Z"/>',
  filter:'<path d="M32,80a8,8,0,0,1,8-8H77.17a28,28,0,0,1,53.66,0H216a8,8,0,0,1,0,16H130.83a28,28,0,0,1-53.66,0H40A8,8,0,0,1,32,80Zm184,88H194.83a28,28,0,0,0-53.66,0H40a8,8,0,0,0,0,16H141.17a28,28,0,0,0,53.66,0H216a8,8,0,0,0,0-16Z"/>',
  gear:'<path d="M237.94,107.21a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A111.92,111.92,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.63a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z"/>',
  notif:'<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216Z"/>',
  clock:'<path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm56,112H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48a8,8,0,0,1,0,16Z"/>',
  plus:'<path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"/>',
  user:'<path d="M230.93,220a8,8,0,0,1-6.93,4H32a8,8,0,0,1-6.92-12c15.23-26.33,38.7-45.21,66.09-54.16a72,72,0,1,1,73.66,0c27.39,8.95,50.86,27.83,66.09,54.16A8,8,0,0,1,230.93,220Z"/>',
  bell:'<path d="M16,176a8,8,0,0,1,8-8h8V152a96.12,96.12,0,0,1,88-95.66V40H104a8,8,0,0,1,0-16h48a8,8,0,0,1,0,16H136V56.34A96.12,96.12,0,0,1,224,152v16h8a8,8,0,0,1,0,16H24A8,8,0,0,1,16,176Zm216,24H24a8,8,0,0,0,0,16H232a8,8,0,0,0,0-16Z"/>',
  cal:'<path d="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM169.66,133.66l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35a8,8,0,0,1,11.32,11.32ZM48,80V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80Z"/>',
  send:'<path d="M240,127.89a16,16,0,0,1-8.18,14L63.9,237.9A16.15,16.15,0,0,1,56,240a16,16,0,0,1-15-21.33l27-79.95A4,4,0,0,1,71.72,136H144a8,8,0,0,0,8-8.53,8.19,8.19,0,0,0-8.26-7.47h-72a4,4,0,0,1-3.79-2.72l-27-79.94A16,16,0,0,1,63.84,18.07l168,95.89A16,16,0,0,1,240,127.89Z"/>',
  back:'<path d="M232,200a8,8,0,0,1-16,0,88.1,88.1,0,0,0-88-88H88v40a8,8,0,0,1-13.66,5.66l-48-48a8,8,0,0,1,0-11.32l48-48A8,8,0,0,1,88,56V96h40A104.11,104.11,0,0,1,232,200Z"/>',
  box:'<path d="M224,48H32A16,16,0,0,0,16,64V88a16,16,0,0,0,16,16v88a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V104a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48Zm-72,96H104a8,8,0,0,1,0-16h48a8,8,0,0,1,0,16Zm72-56H32V64H224V88Z"/>',
  chat:'<path d="M232,128A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Z"/>',
  door:'<path d="M232,216H208V40a16,16,0,0,0-16-16H64A16,16,0,0,0,48,40V216H24a8,8,0,0,0,0,16H232a8,8,0,0,0,0-16Zm-64,0H64V40H168Zm-40-84a12,12,0,1,1,12,12A12,12,0,0,1,128,132Z"/>',
  key:'<path d="M216.57,39.43A80,80,0,0,0,83.91,120.78L28.69,176A15.86,15.86,0,0,0,24,187.31V216a16,16,0,0,0,16,16H72a8,8,0,0,0,8-8V208H96a8,8,0,0,0,8-8V184h16a8,8,0,0,0,5.66-2.34l9.56-9.57A79.73,79.73,0,0,0,160,176h.1A80,80,0,0,0,216.57,39.43ZM180,92a16,16,0,1,1,16-16A16,16,0,0,1,180,92Z"/>',
  tune:'<path d="M136,120v96a8,8,0,0,1-16,0V120a8,8,0,0,1,16,0Zm64,72a8,8,0,0,0-8,8v16a8,8,0,0,0,16,0V200A8,8,0,0,0,200,192Zm24-48H208V40a8,8,0,0,0-16,0V144H176a8,8,0,0,0-8,8v16a8,8,0,0,0,8,8h48a8,8,0,0,0,8-8V152A8,8,0,0,0,224,144ZM56,160a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V168A8,8,0,0,0,56,160Zm24-48H64V40a8,8,0,0,0-16,0v72H32a8,8,0,0,0-8,8v16a8,8,0,0,0,8,8H80a8,8,0,0,0,8-8V120A8,8,0,0,0,80,112Zm72-48H136V40a8,8,0,0,0-16,0V64H104a8,8,0,0,0-8,8V88a8,8,0,0,0,8,8h48a8,8,0,0,0,8-8V72A8,8,0,0,0,152,64Z"/>',
  home:'<path d="M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z"/>',
  card:'<path d="M112,120a16,16,0,1,1-16-16A16,16,0,0,1,112,120ZM232,56V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56ZM135.75,166a39.76,39.76,0,0,0-17.19-23.34,32,32,0,1,0-45.12,0A39.84,39.84,0,0,0,56.25,166a8,8,0,0,0,15.5,4c2.64-10.25,13.06-18,24.25-18s21.62,7.73,24.25,18a8,8,0,1,0,15.5-4ZM200,144a8,8,0,0,0-8-8H152a8,8,0,0,0,0,16h40A8,8,0,0,0,200,144Zm0-32a8,8,0,0,0-8-8H152a8,8,0,0,0,0,16h40A8,8,0,0,0,200,112Z"/>',
  people:'<path d="M164.47,195.63a8,8,0,0,1-6.7,12.37H10.23a8,8,0,0,1-6.7-12.37,95.83,95.83,0,0,1,47.22-37.71,60,60,0,1,1,66.5,0A95.83,95.83,0,0,1,164.47,195.63Zm87.91-.15a95.87,95.87,0,0,0-47.13-37.56A60,60,0,0,0,144.7,54.59a4,4,0,0,0-1.33,6A75.83,75.83,0,0,1,147,150.53a4,4,0,0,0,1.07,5.53,112.32,112.32,0,0,1,29.85,30.83,23.92,23.92,0,0,1,3.65,16.47,4,4,0,0,0,3.95,4.64h60.3a8,8,0,0,0,7.73-5.93A8.22,8.22,0,0,0,252.38,195.48Z"/>',
  play:'<path d="M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z"/>',
  shield:'<path d="M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-34.32,69.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z"/>'};
const icon=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 256 256" aria-hidden="true">${I[n]||''}</svg>`;

/* ---------- Réglages ---------- */
/* bloc apparence, sons, vibrations */
function settings(box){const el=document.createElement('div');el.innerHTML=`<div data-in id="sTheme"></div><div data-in style="margin-top:14px"><div class="set">Sons<span id="sSnd"></span></div><div class="set">Vibrations<span id="sBuz"></span></div><div class="set">Animations calmes<span id="sCalm"></span></div></div>`;box.append(el);
    $('#sTheme',el).append(seg([['light','Clair'],['dark','Sombre'],['auto','Auto']],prefs.theme,(v,at)=>setTheme(v,at),'Thème'));
    const P=(k)=>v=>{prefs[k]=v;store.set('prefs',prefs);if(k==='calm')document.body.classList.toggle('calm',v)};
    $('#sSnd',el).append(toggle(prefs.sound,P('sound'),'Sons'));$('#sBuz',el).append(toggle(prefs.buzz,P('buzz'),'Vibrations'));$('#sCalm',el).append(toggle(prefs.calm,P('calm'),'Animations calmes'))}
function confirm(title,yes,cb){sheet(`<h2 data-in style="font-size:25px;padding-right:20px">${esc(title)}</h2><div class="duo" data-in><button class="btn press" id="no">Annuler</button><button class="btn pri press" id="ok">${esc(yes)}</button></div>`,{init(el,S){$('#no',el).onclick=()=>S.close();$('#ok',el).onclick=()=>{S.close();setTimeout(cb,calm()?0:260)}}})}

applyTheme();if(prefs.calm)document.body.classList.add('calm');
window.K={$,$$,esc,store,prefs,calm,clamp,wait,Spring,Body,POP,SOFT,WOB,from,enter,gulp,shake,roll,snd,buzz,setTheme,rect,sheet,sheets,closeAll,back,liquid,seg,slider,toggle,shell,toast,burst,ring,fly,moment,splash,icon,settings,confirm,pluck,app,stage};
})();
