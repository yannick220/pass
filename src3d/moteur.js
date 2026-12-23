/* Moteur 3D : un seul rendu WebGL partagé, recopié dans chaque emplacement.
   Tout <svg data-g3="acteur:param"> est remplacé par sa version 3D ; sans WebGL, le dessin reste. */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
export {THREE};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},TAU=Math.PI*2;
export const dark=()=>document.documentElement.dataset.theme==='dark';
/* ressort autonome */
export class Sp{constructor(x=0,k=120,z=.4){this.x=this.t=x;this.v=0;this.k=k;this.z=z}step(dt){const c=2*Math.sqrt(this.k)*this.z,q=Math.max(3,Math.ceil(dt/.008));for(let i=0;i<q;i++){const h=dt/q;this.v+=(-this.k*(this.x-this.t)-c*this.v)*h;this.x+=this.v*h}return this.x}get still(){return Math.abs(this.x-this.t)<.002&&Math.abs(this.v)<.01}}

let R=null,env=null;
/* ---------- Matières ---------- */
const cache={};const memo=(k,f)=>cache[k]||(cache[k]=f());
export const clay=(c,o={})=>memo('c'+c+JSON.stringify(o),()=>new THREE.MeshPhysicalMaterial({color:c,roughness:.42,clearcoat:.55,clearcoatRoughness:.28,envMapIntensity:.5,...o}));
export const metal=(c='#F1ECEF',r=.17)=>memo('m'+c+r,()=>new THREE.MeshPhysicalMaterial({color:c,metalness:1,roughness:r,envMap:env,envMapIntensity:1}));
export const glass=(c='#ffffff',o=.26)=>memo('g'+c+o,()=>new THREE.MeshPhysicalMaterial({color:c,transparent:true,opacity:o,roughness:.05,clearcoat:1,clearcoatRoughness:.04,envMap:env,envMapIntensity:.9,depthWrite:false,side:THREE.DoubleSide}));
export const juice=(c,o=.92)=>new THREE.MeshPhysicalMaterial({color:c,transparent:o<1,opacity:o,roughness:.12,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.9,side:THREE.DoubleSide});
export const soap=()=>memo('soap',()=>new THREE.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.34,roughness:.02,clearcoat:1,iridescence:1,iridescenceIOR:1.5,iridescenceThicknessRange:[180,620],envMap:env,envMapIntensity:1.6,depthWrite:false}));

/* ---------- Formes ---------- */
export const V=(x,y,z=0)=>new THREE.Vector3(x,y,z),G=()=>new THREE.Group();
export const add=(p,geo,mat,x=0,y=0,z=0,o={})=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=o.cast!==false&&!mat.transparent;m.receiveShadow=o.recv!==false;if(o.r)m.rotation.set(...o.r);if(o.s)m.scale.set(...(Array.isArray(o.s)?o.s:[o.s,o.s,o.s]));p.add(m);return m};
export const tour=(pts,soft=true,n=48)=>{const P=pts.map(p=>new THREE.Vector2(p[0],p[1]));return new THREE.LatheGeometry(soft?new THREE.SplineCurve(P).getPoints(P.length*7).map(v=>new THREE.Vector2(Math.max(0,v.x),v.y)):P,n)};
export const box=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,6,Math.min(r,w/2-.001,h/2-.001,d/2-.001));
export const ball=(r=1)=>new THREE.SphereGeometry(r,36,24),pill=(r,l)=>new THREE.CapsuleGeometry(r,l,8,20);
export const tube=(pts,r,n=40)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,12);
export const rod=(p,a,b,r,mat)=>{const A=V(...a),B=V(...b),m=add(p,pill(r,A.distanceTo(B)),mat);m.position.copy(A).lerp(B,.5);m.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return m};
/* masse organique dont la surface ondule */
export function blob(r,mat,det=9){const g=mergeVertices(new THREE.IcosahedronGeometry(1,det).deleteAttribute('uv').deleteAttribute('normal'));const base=g.attributes.position.array.slice();const m=new THREE.Mesh(g,mat);g.computeVertexNormals();m.scale.setScalar(r);m.wob=(t,a=.12,f=1.7)=>{const p=g.attributes.position.array;for(let i=0;i<p.length;i+=3){const x=base[i],y=base[i+1],z=base[i+2],d=1+a*(Math.sin(x*f*1.6+t)+Math.sin(y*f*1.9-t*1.2+1.3)+Math.sin(z*f*1.4+t*.8+2.6))/2.2;p[i]=x*d;p[i+1]=y*d;p[i+2]=z*d}g.attributes.position.needsUpdate=true;g.computeVertexNormals()};return m}
export function label(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';draw(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new THREE.MeshBasicMaterial({map:t,transparent:true,toneMapped:false})}
export const font=(x,px,w=900)=>{x.font=`${w} ${px}px MA`;try{x.letterSpacing=-px*.05+'px'}catch(_){}};
export function arch(w,h,rb,S=THREE.Shape,b=0){const r=w/2,s=new S();s.moveTo(-r+rb,b);s.lineTo(r-rb,b);s.quadraticCurveTo(r,b,r,b+rb);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,b+rb);s.quadraticCurveTo(-r,b,-r+rb,b);return s}
export const puff=(s,d,b,hole)=>{if(hole)s.holes.push(hole);const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:6,curveSegments:40});g.translate(0,0,b);return g};

/* ---------- Scène type : lumières douces et ombre au sol ---------- */

export function stage3(o={}){const s=new THREE.Scene();s.environment=env;const k=o.k||1,key=new THREE.DirectionalLight('#fff',2);key.position.set(-3.5*k,8*k,6.5*k);key.castShadow=true;key.shadow.mapSize.set(1024,1024);const q=o.q||4.5*k;Object.assign(key.shadow.camera,{left:-q,right:q,top:q,bottom:-q,near:.1*k,far:26*k});key.shadow.radius=7;key.shadow.bias=-.0006;key.shadow.normalBias=.03*k;
  const fill=new THREE.HemisphereLight('#fff','#cdb9c2',.3);s.add(key,key.target,fill);if(o.floor!==false){const f=new THREE.Mesh(new THREE.PlaneGeometry(60*k,60*k),new THREE.ShadowMaterial({opacity:o.shade||.24}));f.rotation.x=-Math.PI/2;f.receiveShadow=true;f.position.y=o.fy||0;s.add(f);s.floor=f}s.key=key;s.fill=fill;s.environmentIntensity=.42;return s}

/* ---------- Emplacements ---------- */
const slots=new Set(),A={};export const actors=A;
export const ptr={x:0,y:0,vx:0,vy:0,down:false};let gx=0,gy=0;
export const make=(n,f)=>A[n]=f;
const made={};const actor=k=>made[k]||(made[k]=A[k.split(':')[0]](...k.split(':').slice(1)));
let lite=false,tour3=0,pause=0,essai=8000,acc=0,raf=0,last=0,T=0,slow=0,dpr=1,io;
class Slot{
  constructor(svg){this.svg=svg;this.k=svg.dataset.g3;this.still='still'in svg.dataset;this.el=document.createElement('canvas');this.el.className='g3 '+(svg.dataset.fit||'');this.el.setAttribute('aria-hidden','true');this.c=this.el.getContext('2d');this.host=svg.parentElement;svg.after(this.el);
    this.open=new Sp(0,70,.62);this.rx=new Sp(0,55,.32);this.ry=new Sp(0,55,.32);this.j=new Sp(0,190,.16);this.t0=T;this.vis=true;this.mem={};if(!this.still)io.observe(this.el)}
  get top(){const K=window.K,s=K&&[...K.sheets].reverse().find(x=>!x.dead),m=document.querySelector('.moment');if(m&&!m._dead)return m.contains(this.el);return !s||s.el.contains(this.el)}
  want(){if(!this.done&&!(this.el.clientWidth&&this.el.clientHeight))return false;if(this.still)return!this.done;if(!this.vis||!this.el.isConnected)return false;const op=!!this.el.closest('.open');this.open.t=op||this.svg.dataset.open==='1'?1:0;const bg=this.el.closest('.tk')&&!op;if(!this.done)return true;if(this.stale)return true;if(!this.top)return false;return!(bg&&this.open.still)}
  draw(dt){const w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h)return;const a=actor(this.k),d=this.still?Math.max(dpr,2):dpr,W=Math.min(2048,Math.round(w*d)),H=Math.min(2048,Math.round(h*d));if(this.el.width!==W||this.el.height!==H){this.el.width=W;this.el.height=H}
    const calm=window.K&&K.calm();this.open.t=this.still?1:this.open.t;if(calm||this.still){this.open.x=this.open.t;this.open.v=0}else{this.rx.t=clamp(-gx*.28+ptr.x*.22,-.5,.5);this.ry.t=clamp(gy*.14+ptr.y*.1,-.2,.2);this.open.step(dt);this.rx.step(dt);this.ry.step(dt);this.j.step(dt)}
    a.pose(this,calm||this.still?.9:T-this.t0,dt,w,h);const cam=a.camera;const s=R.getSize(sz);if(s.x<W||s.y<H)R.setSize(Math.max(s.x,W),Math.max(s.y,H),false);const Y=R.getSize(sz).y;R.setViewport(0,0,W,H);R.setScissor(0,0,W,H);R.setScissorTest(true);if(cam.aspect!==w/h){cam.aspect=w/h;cam.updateProjectionMatrix()}
    R.render(a.scene,cam);this.c.clearRect(0,0,W,H);this.c.drawImage(R.domElement,0,Y-H,W,H,0,0,W,H);if(!this.done){this.done=true;if(!this.seen){this.seen=1;if(!calm)this.el.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'})}this.svg.style.opacity=0;this.svg.classList.add('g3off');this.host.classList.add('g3on')}this.stale=false}
}
const sz=new THREE.Vector2();
function frame(now){/* la 3D attend que les panneaux aient fini de glisser */if(window.K&&K.still>now){last=now;pause=3;/* sauf la première image d'un nouvel emplacement, pour qu'il n'arrive pas vide */for(const s of slots)if(!s.done&&s.el.isConnected&&s.want()){try{s.draw(0)}catch(_){}break}raf=requestAnimationFrame(frame);return}const raw=Math.min(300,now-last);tour3++;const saute=lite&&tour3%2;acc+=clamp((now-last)/1000,.001,.1);const dt=saute?0:acc;if(!saute)acc=0;last=now;if(saute){raf=requestAnimationFrame(frame);return}T+=dt;ptr.vx*=.9;ptr.vy*=.9;let n=0,neuf=0;
  for(const s of slots){if(!s.el.isConnected){slots.delete(s);io.unobserve(s.el);continue}if(s.want()){/* une seule scène nouvelle par image, sans la compter comme une lenteur */if(!s.done){if(neuf&&s.still)continue;neuf=1;pause=4}try{s.draw(dt)}catch(e){console.error(e);slots.delete(s);s.el.remove();s.svg.style.opacity='';s.svg.classList.add('flat');s.host.classList.add('g3flat');s.host.classList.remove('g3on')}n++}}
  /* appareil lent : on baisse la finesse, puis la cadence de la 3D, jamais celle des gestes */
  if(pause)pause--;else if(n&&!lite){slow=slow*.94+raw*.06;if(slow>27&&dpr>1){dpr=Math.max(1,dpr-.25);slow=16}else if(slow>60&&dpr<=1){lite=true;slow=30;R.shadowMap.enabled=false;/* on retente plus tard : un ralentissement passager ne doit pas brider l'animation */setTimeout(()=>{lite=false;slow=30;pause=10},essai);essai=Math.min(120000,essai*2)}}
  raf=requestAnimationFrame(frame)}
const mount=r=>{(r.matches&&r.matches('svg[data-g3]')?[r]:[]).concat(r.querySelectorAll?[...r.querySelectorAll('svg[data-g3]')]:[]).forEach(s=>{if(s._g3||s.closest('.kk')||s.closest('.fly'))return;if(s.classList.contains('g3off')){return}s._g3=1;slots.add(new Slot(s))})};
export async function go(){
  try{const c=document.createElement('canvas');R=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})}catch(_){document.documentElement.classList.remove('g3w');return false}
  R.setPixelRatio(1);R.setClearColor(0,0);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.02;
  const pm=new THREE.PMREMGenerator(R);env=pm.fromScene(new RoomEnvironment(),.04).texture;dpr=Math.min(2,devicePixelRatio||1);
  await Promise.race([Promise.all([document.fonts.load('900 60px MA'),document.fonts.load('800 60px MA')]).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
  io=new IntersectionObserver(es=>es.forEach(e=>{for(const s of slots)if(s.el===e.target)s.vis=e.isIntersecting}));
  const P=e=>{const a=document.querySelector('.app').getBoundingClientRect(),x=((e.clientX-a.left)/a.width-.5)*2,y=((e.clientY-a.top)/a.height-.5)*2;ptr.vx+=x-ptr.x;ptr.vy+=y-ptr.y;ptr.x=x;ptr.y=y};
  addEventListener('pointermove',P,{passive:true});addEventListener('pointerdown',e=>{ptr.x=((e.clientX-innerWidth/2)/220);P(e);ptr.down=true;for(const s of slots){if(s.still||!s.vis)continue;const r=s.el.getBoundingClientRect();if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)s.j.v+=2.6}},{passive:true});
  const U=()=>{ptr.down=false;setTimeout(()=>{if(!ptr.down&&matchMedia('(hover:none)').matches){ptr.x=ptr.y=0}},120)};addEventListener('pointerup',U);addEventListener('pointercancel',U);
  /* inclinaison du téléphone, là où elle est disponible sans demande */
  if(window.DeviceOrientationEvent&&!DeviceOrientationEvent.requestPermission)addEventListener('deviceorientation',e=>{if(e.gamma==null)return;gx=clamp(e.gamma/35,-1,1);gy=clamp(((e.beta||45)-45)/45,-1,1)});
  R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();for(const s of slots)s.done&&(s.stale=true)});
  R.domElement.addEventListener('webglcontextrestored',()=>setTimeout(()=>{env=pm.fromScene(new RoomEnvironment(),.04).texture;for(const k in made)made[k].scene.environment=env;for(const s of slots){s.stale=true;if(s.still)s.done=false}},60));
  new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>n.nodeType===1&&mount(n)))).observe(document.body,{childList:true,subtree:true});
  new MutationObserver(()=>slots.forEach(s=>{s.stale=true;if(s.still)s.done=false})).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  mount(document.body);last=performance.now();raf=requestAnimationFrame(frame);window.G3={slots,R,A,THREE,stop(){cancelAnimationFrame(raf)},get dpr(){return dpr},get lite(){return lite}};return true}
