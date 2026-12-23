/* Comptes de itok. Prototype sans serveur : tout reste sur l'appareil, le mot de passe n'est jamais gardé en clair. */
const blank={seeker:()=>({crit:{budget:550,max:20,arrive:'2027-08-25',kind:'Studio',prio:['Meublé']},saved:{},out:[],news:null}),giver:()=>({}),owner:()=>({})};
const baseSeed=()=>({v:3,homes:[],doss:[],qa:{},links:[],reqs:[],chats:{},users:{},eleves:{ans:{},ok:{},no:{}},mails:[],closed:[],grp:[]});
const ukey=(u,r)=>'u.'+u+'.'+r,BK=Object.keys(baseSeed()),ROLES=['seeker','giver','owner'];
let base=store.get('base');if(!base||base.v!==3){base=baseSeed();store.set('base',base);store.del('state')}
const readU=(u,r)=>store.get(ukey(u,r));
let ses=store.get('session'),st={...base,...blank.seeker()};
const load=()=>{base=store.get('base',base);st={...base,...readU(ses.uid,ses.role),role:ses.role}};
const save=()=>{const b={},u={};for(const k in st)if(k!=='role')(BK.includes(k)?b:u)[k]=st[k];base=b;store.set('base',b);if(ses)store.set(ukey(ses.uid,ses.role),u)};
const meK=()=>'u:'+ses.uid,user=()=>st.users[ses.uid]||{};
/* modifie la recherche de quelqu'un, connecté ou non */
const seekOf=k=>ses&&ses.role==='seeker'&&k===meK()?st:readU(k.slice(2),'seeker');
const withSeeker=(k,f)=>{const d=seekOf(k);if(!d)return;f(d);d===st?save():store.set(ukey(k.slice(2),'seeker'),d)};

/* ---------- Mot de passe : empreinte salée ---------- */
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function digest(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:150000},k,256))}

/* code personnel : sans 0, O, 1, I pour éviter les confusions */
const newCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c;do{c=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>A[x%32]).join('')}while(Object.values(base.users).some(u=>u.code===c));return c};
/* ---------- Personnes ---------- */
const initials=n=>n.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase(),hue=n=>['#2F67F6','#E08A00','#E4573A','#0F9474','#7A4AE0'][[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%5];
const sn=(f,l)=>(f+' '+(l?l[0].toUpperCase()+'.':'')).trim();
function person(k){const u=st.users[k.slice(2)]||{first:'Compte supprimé',last:''};return{k,name:sn(u.first,u.last),first:u.first,photo:u.photo,cls:u.cls||u.school||'',age:age(u.birth),cau:cauOf(u),bio:u.bio||''}}
const pic=(p,cls='',css='')=>`<span class="dot ${cls}" style="background:${hue(p.name)};${css}">${p.photo?`<img src="${p.photo}" alt="">`:esc(initials(p.name))}</span>`;
const avBig=()=>{const u=user();return `<button class="av press" id="pg" aria-label="Changer ma photo" data-pop>${u.photo?`<img src="${u.photo}" alt="">`:`<b>${esc(initials((u.first||'')+' '+(u.last||'')))}</b>`}</button><button class="avp press" tabindex="-1" aria-hidden="true" onclick="photoPick()">${icon('cam')}</button>`};
const F=(id,l,v,x='')=>`<label class="field" data-in><span>${l}</span><input id="${id}" value="${esc(v)}" ${x}></label>`;
const pick=(box,cb)=>$$('.chip',box).forEach(b=>b.onclick=()=>{$$('.chip',box).forEach(x=>x.classList.toggle('on',x===b));snd.pop();gulp(b,.12);cb(b.textContent)});
const age=b=>{if(!b)return null;const d=new Date(b+'T00:00'),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a>=0&&a<120?a:null};
const isoToday=()=>{const x=new Date();return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
/* le bouton de profil devient la photo */
function avatar(){const b=TB&&TB.btn('moi');if(!b)return;const p=user().photo,h=p?`<img src="${p}" alt="">`:icon('user');if(b._h!==h){const f=b._h!=null;b._h=h;b.innerHTML=h;if(f)gulp(b,.3)}let e=$('.pip',$('.top'));pastilles();const n=nbNotifs()+(user().admin?attente().length+newMails():0);if(!n&&e)e.remove();if(n){if(!e){e=document.createElement('i');e.className='pip onlead';e.style.fontStyle='normal';$('.top').append(e);gulp(e,.5)}e.textContent=n}}

/* ---------- Photo : choisir, recadrer ---------- */
function photoPick(){const file=cam=>{const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.capture='user';i.onchange=()=>i.files[0]&&crop(i.files[0]);i.click()},has=user().photo;
  sheet(`<div class="stack"><button class="btn pri wide press big" id="c" data-in>${icon('cam')}Prendre une photo</button><button class="btn wide press big" id="g" data-in>Choisir une photo</button>${has?'<button class="btn wide press big" id="d" data-in>Retirer la photo</button>':''}</div>`,{init(el,S){
    $('#c',el).onclick=()=>{if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){S.close();setTimeout(()=>selfie(()=>file(true)),calm()?0:260)}else{file(true);S.close()}};$('#g',el).onclick=()=>{file();S.close()};if(has)$('#d',el).onclick=()=>{delete st.users[ses.uid].photo;save();S.close();snd.drop();TB.refresh();avatar()}}})}
/* appareil photo dans l'appli : cadre rond, déclencheur, retournement */
function selfie(fallback){let stm=null,face='user',dead=false;const stop=()=>stm&&stm.getTracks().forEach(t=>t.stop());
  sheet(`<div class="cam" data-pop><video playsinline muted autoplay></video><i></i></div><div class="shoot"><span></span><button class="trig press" id="t" aria-label="Prendre la photo" disabled></button><button class="rnd soft press" id="f" aria-label="Changer de caméra">${icon('flip')}</button></div>`,{onclose(){dead=true;stop()},init(el,S){const v=$('video',el),t=$('#t',el);
    const open=async()=>{stop();t.disabled=true;try{stm=await navigator.mediaDevices.getUserMedia({video:{facingMode:face,width:{ideal:1280},height:{ideal:1280}},audio:false});if(dead)return stop();v.srcObject=stm;v.style.transform=face==='user'?'scaleX(-1)':'';await v.play().catch(()=>{});t.disabled=false}catch(e){if(dead)return;S.close();toast(e&&e.name==='NotAllowedError'?'Autorise l’appareil photo':'Appareil photo indisponible','cam');if(!e||e.name!=='NotAllowedError')fallback()}};open();
    $('#f',el).onclick=e=>{face=face==='user'?'environment':'user';e.currentTarget.animate(calm()?[]:[{transform:'none'},{transform:'rotate(-180deg)'}],{duration:420,easing:POP.e});snd.pop();open()};
    t.onclick=()=>{if(!v.videoWidth)return;const n=Math.min(v.videoWidth,v.videoHeight),c=document.createElement('canvas');c.width=c.height=Math.min(1200,n);const g=c.getContext('2d');if(face==='user'){g.translate(c.width,0);g.scale(-1,1)}g.drawImage(v,(v.videoWidth-n)/2,(v.videoHeight-n)/2,n,n,0,0,c.width,c.height);snd.key();buzz(25);const fl=$('.cam i',el);fl.animate([{opacity:1},{opacity:0}],{duration:420});v.pause();c.toBlob(b=>{setTimeout(()=>{S.close();setTimeout(()=>crop(b),calm()?0:260)},calm()?0:260)},'image/jpeg',.92)}}})}
async function crop(file){let im;try{im=await createImageBitmap(file)}catch(_){toast('Image illisible','x');return}
  const N=280;let z=1,x=0,y=0;const s0=N/Math.min(im.width,im.height);
  sheet(`<h2 data-in>Recadrer</h2><div class="crop nodrag" data-pop><canvas width="${N*2}" height="${N*2}"></canvas></div><div id="z" data-in style="margin-top:20px"></div><div class="foot"><button class="btn pri wide press big" id="ok">Utiliser</button></div>`,{init(el,S){const c=$('canvas',el),g=c.getContext('2d');
    const draw=(g,n)=>{const k=n/N,s=s0*z,w=im.width*s,h=im.height*s;x=clamp(x,-(w-N)/2,(w-N)/2);y=clamp(y,-(h-N)/2,(h-N)/2);g.clearRect(0,0,n,n);g.imageSmoothingQuality='high';g.drawImage(im,(N/2+x-w/2)*k,(N/2+y-h/2)*k,w*k,h*k)};draw(g,N*2);
    const P=new Map;let pd=0;c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);pd=0});c.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;if(P.size===1){x+=e.clientX-o[0];y+=e.clientY-o[1]}P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)z=clamp(z*d/pd,1,4);pd=d}draw(g,N*2)});['pointerup','pointercancel'].forEach(n=>c.addEventListener(n,e=>{P.delete(e.pointerId);pd=0}));
    $('#z',el).append(K.slider({min:100,max:400,val:100,label:'Zoom',fmt:v=>'×'+(v/100).toFixed(1).replace('.',','),on:v=>{z=v/100;draw(g,N*2)}}));
    $('#ok',el).onclick=()=>{const o=document.createElement('canvas');o.width=o.height=320;const q=o.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,320,320);const X=x,Y=y;draw(q,320);x=X;y=Y;q.globalCompositeOperation='destination-over';q.fillStyle='#fff';q.fillRect(0,0,320,320);st.users[ses.uid].photo=o.toDataURL('image/jpeg',.84);save();S.close();snd.pop();TB.refresh();setTimeout(()=>{avatar();const i=$('#pg img');i&&from(i,{transform:'scale(.3) rotate(-30deg)'},{ease:POP})},calm()?0:320)}}})}

/* ---------- Connexion ---------- */
const G=(k,h)=>`<div class="gx" data-g="${k}"><div>${h}</div></div>`;
function login(){K.closeAll();consOpen();if(road)road.ro.disconnect();road=null;TB=null;$('.stage').innerHTML='';let role=store.get('lastRole','seeker'),neu=!Object.keys(base.users).length,need=null,adm=/[?&]admin/.test(location.search);
  const L=document.createElement('section');L.className='login';L.innerHTML=`<div class="lg-top"><div class="lg-in">${LOGO()}</div></div><form class="lg-card" novalidate><div id="r"></div><div id="more">${G('nm',`<div class="duo">${F('ln','Nom','','autocomplete="family-name"')}${F('fn','Prénom','','autocomplete="given-name"')}</div><div class="chips aid" id="aid"></div>`)}${G('bd',F('bd','Date de naissance','',`type="date" max="${isoToday()}" autocomplete="bday"`))}</div>
    <label class="field"><span>Identifiant</span><input id="uid" autocomplete="username" autocapitalize="none" spellcheck="false"></label><label class="field"><span>Mot de passe</span><input id="pw" type="password"></label><p class="err" role="alert"></p>
    <button class="btn pri wide press big" id="ok"></button><div class="lg-alt"><button type="button" class="press" id="sw"></button></div></form>`;$('.app').append(L);
  const f=$('form',L),err=t=>{$('.err',L).textContent=t;if(t){shake($('.lg-card',L));buzz([20,40,20]);snd.drop()}};
  /* la carte grandit d'un seul mouvement : les champs communs restent en place et gardent leur saisie */
  const card=$('.lg-card',L),top=$('.lg-top',L),lab=(e,t)=>{if(e.textContent===t)return;const f=e.textContent;e.textContent=t;if(f)e.animate(calm()?[]:[{opacity:.15},{opacity:1}],{duration:320})};
  const fit0=()=>{card.style.flex='none';const m=$('#more',L).offsetHeight;L._b=card.offsetHeight-m;card.style.flex='';L._h=Math.max(130,L.clientHeight-L._b);top.style.height=L._h+'px'};
  const draw=a=>{L.classList.toggle('neu',neu);$('#aid',L).hidden=!(role!=='owner');const on={or:neu&&role==='pro',nm:neu,bd:!!need||(neu&&role!=='owner')};if(need)on.nm=on.or=false;let h=0;$$('.gx',L).forEach(g=>{const o=!!on[g.dataset.g];g.classList.toggle('on',o);g.inert=!o;if(o)h+=g.firstElementChild.scrollHeight});
    const vis=clamp(L.clientHeight-L._b-h,Math.min(118,L._h),L._h);card.style.marginTop=vis-L._h+'px';$('.lg-in',L).style.transform=`scale(${(vis/L._h).toFixed(3)})`;
    lab($('#ok',L),adm?(neu?'Créer l’accès administrateur':'Entrer en administrateur'):neu?'Créer mon compte':'Se connecter');lab($('#sw',L),neu?'J’ai déjà un compte':'Créer un compte');$('#pw',L).autocomplete=neu?'new-password':'current-password';err('')};
  $('#r',L).append(K.seg([['seeker','Je cherche'],['giver','Relais'],['owner','Proprio']],role,v=>{role=v;need=null;draw(neu)},'Je me connecte en tant que'));fit0();L.classList.add('still');draw();requestAnimationFrame(()=>requestAnimationFrame(()=>L.classList.remove('still')));
  five(top,()=>{adm=!adm;buzz([12,40,12]);adm?snd.win():snd.drop();L.classList.toggle('ad',adm);toque(L);draw()});
  aide($('#ln',L),$('#fn',L),$('#aid',L),()=>0);new MutationObserver(()=>{const h=$('#aid',L).offsetHeight;if(L._z!==h){L._z=h;const t=$('.err',L).textContent;draw(true);$('.err',L).textContent=t}}).observe($('#aid',L),{childList:true});
  $('#sw',L).onclick=()=>{neu=!neu;need=null;snd.pop();draw(true)};
  const enter2=u=>{if(adm){base.users[u].admin=true;store.set('base',base)}ses={uid:u,role};store.set('session',ses);store.set('lastRole',role);if(!readU(u,role))store.set(ukey(u,role),blank[role]());load();
    document.activeElement&&document.activeElement.blur();snd.key();buzz([10,30,10]);L.classList.add('open','bye');toque(L);setTimeout(()=>{start();if(adm)setTimeout(admin,calm()?0:1000);if(calm())return L.remove();L.animate([{transform:'none'},{transform:'translateY(-105%)'}],{duration:560,easing:'cubic-bezier(.6,0,.2,1)',fill:'forwards'}).onfinish=()=>L.remove()},calm()?0:900)};
  f.onsubmit=async e=>{e.preventDefault();const v=i=>{const x=$('#'+i,L),g=x&&x.closest('.gx');return x&&(!g||g.classList.contains('on'))?x.value.trim():''},u=v('uid').toLowerCase(),pw=$('#pw',L).value;base=store.get('base',base);if(!u||!pw)return err('Identifiant et mot de passe requis');if(!window.crypto||!crypto.subtle)return err('Connexion sécurisée indisponible ici');const w=Object.hasOwn(base.users,u)?base.users[u]:null,b=$('#ok',L);
    if(adm&&neu&&adminTaken())return err('Accès déjà attribué');if(neu){if(!/^[a-z0-9._@-]{3,60}$/.test(u))return err('Identifiant : 3 caractères minimum, sans espace');if(w)return err('Cet identifiant est déjà pris');if(pw.length<8)return err('Mot de passe : 8 caractères minimum');if(!v('fn')||!v('ln'))return err('Prénom et nom requis');if(role!=='owner'&&!v('bd'))return err('Date de naissance requise');if(role!=='owner'&&age(v('bd'))==null)return err('Date de naissance à vérifier');
      b.disabled=true;const salt=hex(crypto.getRandomValues(new Uint8Array(16)));base.users[u]={code:newCode(),first:v('fn'),last:v('ln'),birth:v('bd'),cls:role!=='owner'?(trouve({last:v('ln'),first:v('fn'),birth:v('bd')}).e||{}).c||'':'',salt,hash:await digest(pw,salt)};store.set('base',base);return enter2(u)}
    if(!w||!w.hash){b.disabled=true;await digest(pw,'x');b.disabled=false;return err('Identifiant ou mot de passe incorrect')}b.disabled=true;const ok=await digest(pw,w.salt)===w.hash;b.disabled=false;if(!ok||(adm&&!w.admin&&adminTaken()))return err('Identifiant ou mot de passe incorrect');
    /* il cherche ou il part : la date de naissance est demandée avant d'entrer */if(role!=='owner'&&!w.birth){if(!need){need=u;draw(true);return err('Il manque ta date de naissance')}if(age(v('bd'))==null)return err('Date de naissance à vérifier');w.birth=v('bd');store.set('base',base)}enter2(u)};
  $$('.lg-card>.field,.gx.on .field,#ok,.lg-alt,#r',L).forEach((e,i)=>from(e,{transform:'translateY(60px)'},{delay:120+i*50}))}
function logout(){save();ses=null;store.del('session');K.closeAll();setTimeout(login,calm()?0:320)}
function wipe(){confirm('Supprimer ton compte et ses données ?','Supprimer',()=>{wipeUser(ses.uid);ses=null;store.del('session');K.closeAll();setTimeout(login,calm()?0:320)})}
function wipeUser(u){const k='u:'+u;for(const c in st.chats)if(c.split('|').includes(k))delete st.chats[c];
  /* un logement transmis puis confirmé reste chez son propriétaire, et inversement */st.homes=st.homes.filter(h=>{if(h.own!==k&&h.by!==k)return true;if(h.own===k){h.own=null;h.ok=false}if(h.by===k)h.by=null;return h.own||h.by});st.homes.forEach(h=>{if(h.pick===k)h.pick=null});
  const live=homes().map(h=>h.id);st.doss=st.doss.filter(d=>d.k!==k&&live.includes(d.h));for(const i in st.qa){st.qa[i]=st.qa[i].filter(m=>m.f!==k);if(!live.includes(+i))delete st.qa[i]}st.links=st.links.filter(l=>!l.includes(k));st.reqs=st.reqs.filter(r=>r.a!==k&&r.b!==k);st.grp=grps().filter(g=>g.host!==k&&live.includes(g.h));st.grp.forEach(g=>g.m=g.m.filter(x=>x.k!==k));st.grp=st.grp.filter(g=>g.m.length);st.doss.forEach(d=>{if(d.m)d.m=d.m.filter(x=>x!==k)});delete st.users[u];if(st.eleves){delete st.eleves.ok[u];delete st.eleves.no[u]}save();ROLES.forEach(r=>store.del(ukey(u,r)));}
