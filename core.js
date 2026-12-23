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
const I={qr:'<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><path d="M14 14h1M19.500 14v2M14 19.500h2M19.500 19.500v.1"/>',pad:'<path d="M6 6v.1M12 6v.1M18 6v.1M6 12v.1M12 12v.1M18 12v.1M12 18v.1" stroke-width="4"/>',book:'<rect x="5" y="3.500" width="14" height="17" rx="4.500"/><circle cx="12" cy="10" r="2.300"/><path d="M8.500 16.500c.6-1.800 1.900-2.600 3.500-2.600s2.900.8 3.500 2.600"/>',padd:'<circle cx="9.500" cy="8.500" r="3.800"/><path d="M2.800 19.800c.7-3.700 3.200-5.500 6.700-5.500s6 1.800 6.700 5.500M19 6.500v6M16 9.500h6"/>',flip:'<path d="M5 10a7.500 7.500 0 0 1 13-3l1.500 1.700M19.500 4.500v4.300h-4.300M19 14a7.500 7.500 0 0 1-13 3l-1.500-1.700M4.500 19.500v-4.300h4.300"/>',up:'<path d="M4 17l5.500-6 4 3.500L20 7M14.500 7H20v5.500"/>',pen:'<path d="M5 19l1-4.500L15.500 5a2.500 2.500 0 0 1 3.500 3.500L9.500 18z"/>',cam:'<path d="M4 9.500A2.500 2.500 0 0 1 6.500 7H8l1.500-2.500h5L16 7h1.500A2.500 2.500 0 0 1 20 9.500v7a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500z"/><circle cx="12" cy="12.800" r="3.200"/>',down:'<path d="M12 4.500v14M5.500 12.500L12 19l6.500-6.500"/>',pin:'<path d="M12 21.500c4.200-4.300 7-7.600 7-11.200a7 7 0 1 0-14 0c0 3.600 2.800 6.900 7 11.200z"/><circle cx="12" cy="10.300" r="2.500"/>',heart:'<path d="M12 20s-8-4.700-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.300 12 20 12 20z"/>',check:'<path d="M5 12.5l4.6 4.6L19 7.5"/>',x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',filter:'<path d="M4 7.5h7M17 7.5h3M4 16.5h3M13 16.5h7"/><circle cx="14" cy="7.5" r="2.8"/><circle cx="10" cy="16.5" r="2.8"/>',gear:'<circle cx="12" cy="12" r="2.900"/><path d="M10.21 5.54L10.48 3.13L13.52 3.13L13.79 5.54L15.30 6.17L17.20 4.65L19.35 6.80L17.83 8.70L18.46 10.21L20.87 10.48L20.87 13.52L18.46 13.79L17.83 15.30L19.35 17.20L17.20 19.35L15.30 17.83L13.79 18.46L13.52 20.87L10.48 20.87L10.21 18.46L8.70 17.83L6.80 19.35L4.65 17.20L6.17 15.30L5.54 13.79L3.13 13.52L3.13 10.48L5.54 10.21L6.17 8.70L4.65 6.80L6.80 4.65L8.70 6.17z"/>',
  notif:'<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',plus:'<path d="M12 5v14M5 12h14"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>',bell:'<path d="M4 17.500a8 8 0 0 1 16 0zM12 9.500V6.500M9.500 5.500h5M3 20.500h18"/>',cal:'<rect x="3.500" y="5" width="17" height="15.500" rx="5"/><path d="M8 3v4M16 3v4M8 13.500l2.700 2.700 5.300-5"/>',
  send:'<path d="M4.500 12H19M12.500 5.500L19 12l-6.500 6.500"/>',back:'<path d="M9 5L4 10l5 5M4.500 10H14a6 6 0 0 1 0 12h-2" transform="translate(0 -2)"/>',box:'<rect x="3.500" y="4" width="17" height="5" rx="2.500"/><path d="M5 9v7.500a3.500 3.500 0 0 0 3.500 3.500h7a3.500 3.500 0 0 0 3.500-3.500V9M10 13.500h4"/>',
  chat:'<path d="M20.500 11.500a8 8 0 0 1-8.500 7.500 9.500 9.500 0 0 1-3.300-.6L4 20l1.300-3.900a7 7 0 0 1-1.800-4.600A8 8 0 0 1 12 4a8 8 0 0 1 8.500 7.500z"/>',door:'<path d="M5.500 21V10.500a6.500 6.500 0 0 1 13 0V21M3 21h18M14.800 14v.1"/>',key:'<circle cx="8" cy="8" r="4.500"/><path d="M11.300 11.300L20 20M16 16l2.500-2.500"/>',
  tune:'<path d="M4 7.500h16M4 16.500h16"/><circle cx="9" cy="7.500" r="2.800" fill="currentColor"/><circle cx="15.500" cy="16.500" r="2.800" fill="currentColor"/>',home:'<path d="M4 11.500L12 4.500l8 7V17a3.500 3.500 0 0 1-3.500 3.500h-9A3.500 3.500 0 0 1 4 17zM12 15.500v5"/>',card:'<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8.500 10h7M8.500 14h4"/>',people:'<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.6-3.600 3-5.300 6.500-5.300s5.900 1.700 6.500 5.300M16 5.300a3.500 3.500 0 0 1 0 6.400M18.300 14.800c1.800.8 2.900 2.300 3.200 4.700"/>',
  play:'<path d="M8 5.500l10 6.500-10 6.500z" fill="currentColor"/>',shield:'<path d="M12 3.500l7 2.500v5.500c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/><path d="M9 12l2.200 2.200L15.300 10"/>'};
const icon=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;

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
