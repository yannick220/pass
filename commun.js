/* Fonctions partagées par alca et itok : comptes, photo, amis, QR codes, notifications, réglages.
   Elles s'appuient sur ce que chaque appli définit (st, ses, person, meK, start…) et ne s'exécutent qu'à l'appel. */

/* ---------- État et comptes ---------- */
const ukey=(u,r)=>'u.'+u+'.'+r;
const readU=(u,r)=>store.get(ukey(u,r));
const load=()=>{base=store.get('base',base);st={...base,...readU(ses.uid,ses.role),role:ses.role}};
const save=()=>{const b={},u={};for(const k in st)if(k!=='role')(BK.includes(k)?b:u)[k]=st[k];base=b;store.set('base',b);if(ses)store.set(ukey(ses.uid,ses.role),u);if(NU.on)NU.pousse()};
const user=()=>st.users[ses.uid]||{};
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function digest(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:150000},k,256))}
/* code personnel : sans 0, O, 1, I pour éviter les confusions */
const newCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c;do{c=[...crypto.getRandomValues(new Uint8Array(6))].map(x=>A[x%32]).join('')}while(Object.values(base.users).some(u=>u.code===c));return c};
const sn=(f,l)=>(f+' '+(l?l[0].toUpperCase()+'.':'')).trim();
const pic=(p,cls='',css='')=>`<span class="dot ${cls}" style="background:${hue(p.name)};${css}">${p.photo?`<img src="${p.photo}" alt="">`:esc(initials(p.name))}</span>`;
const age=b=>{if(!b)return null;const d=new Date(b+'T00:00'),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a>=0&&a<120?a:null};
/* inscription dès 15 ans : avant, il faudrait aussi l'accord d'un parent */
const ageKo=b=>{const a=age(b);return a==null?'Date de naissance à vérifier':a<15?'Inscription possible à partir de 15 ans':''};
const isoToday=()=>{const x=new Date();return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};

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
const G=(k,h)=>`<div class="gx" data-g="${k}"><div>${h}</div></div>`;
/* mot de passe perdu : un lien arrive par e-mail */
function oubli(m=''){sheet(`<h2 data-in>Mot de passe oublié</h2><form novalidate><label class="field" data-in><span>Adresse e-mail</span><input id="om" type="email" inputmode="email" autocapitalize="none" autocomplete="email" value="${esc(m)}"></label><div class="foot"><button class="btn pri wide press big">Recevoir le lien</button></div></form>`,{init(el,S){$('form',el).onsubmit=async e=>{e.preventDefault();const i=$('#om',el),x=i.value.trim(),b=$('.btn',el);if(!/^\S+@\S+\.\S+$/.test(x))return shake(i),toast('Adresse e-mail à vérifier','x');b.disabled=true;try{await NU.oubli(x)}catch(e){if(e.code!=='auth/user-not-found'){b.disabled=false;return toast(NU.erreur(e),'x')}}S.close();snd.pop();toast('Regarde tes e-mails, et les indésirables','send')}}})}
function wipe(){if(NU.on)return sheet(`<h2 data-in>Supprimer ton compte ?</h2><p class="copy" data-in>Ton profil, tes annonces, tes demandes et tes amis seront effacés d’alca et d’itok.</p><form><label class="field" data-in style="margin-top:18px"><span>Mot de passe</span><input id="wp" type="password" autocomplete="current-password"></label><div class="foot"><button type="button" class="btn press" id="wn">Annuler</button><button class="btn pri grow press">Supprimer</button></div></form>`,{init(el,S){$('#wn',el).onclick=()=>S.close();$('form',el).onsubmit=async e=>{e.preventDefault();const b=$('.pri',el);b.disabled=true;try{await NU.efface($('#wp',el).value)}catch(e){b.disabled=false;return toast(NU.erreur(e),'x')}ses=null;base=baseSeed();store.del('session');K.closeAll();setTimeout(login,calm()?0:320)}}});confirm('Supprimer ton compte et ses données ?','Supprimer',()=>{wipeUser(ses.uid);ses=null;store.del('session');K.closeAll();setTimeout(login,calm()?0:320)})}

/* ---------- Amis et messages ---------- */
/* Les amis, comme sur Picti : on s'ajoute par code, l'autre accepte */
const amis=(k=meK())=>st.links.filter(l=>l.includes(k)).map(l=>l[0]===k?l[1]:l[0]);
const reqIn=()=>(st.reqs||[]).filter(r=>r.b===meK()&&!cut(r.a)).map(r=>r.a);
const reqOut=()=>(st.reqs||[]).filter(r=>r.a===meK()).map(r=>r.b);
const link=(a,b)=>{st.reqs=st.reqs.filter(r=>!((r.a===a&&r.b===b)||(r.a===b&&r.b===a)));if(!amis(a).includes(b))st.links.push([a,b]);save()};
const invUrl=()=>PAGE+'?ami='+user().code;
const codeFrom=t=>{const m=/[?&#]ami=([A-Za-z0-9]+)/.exec(t);return(m?m[1]:t.trim().split('/').pop()).toUpperCase()};
async function invite(){try{if(navigator.share)return await navigator.share({text:invText()});await navigator.clipboard.writeText(invText());toast('Invitation copiée')}catch(_){}}
async function addByCode(raw){const c=codeFrom(raw||''),bad=t=>{snd.drop();buzz([20,40,20]);toast(t,'x');return false};if(c.length!==6)return bad('Le code a 6 caractères');const k=NU.on?await NU.parCode(c).catch(()=>null):byCode(c);if(k===meK())return bad('C’est ton propre code');if(k&&cut(k))return bad('Tu as bloqué cette personne');if(!k)return bad('Code introuvable');if(amis().includes(k))return bad('Vous êtes déjà amis');if(reqIn().includes(k)){link(k,meK());snd.win();toast('Vous êtes amis !','people')}else{if(!reqOut().includes(k))st.reqs.push({a:meK(),b:k});save();snd.pop();buzz(10);toast('Demande envoyée','send')}redraw();return true}
const redraw=()=>document.dispatchEvent(new Event('amis'));
const ck=(a,b)=>[a,b].sort().join('|');
const msgs=k=>(st.chats||{})[ck(meK(),k)]||[];
const lastM=k=>msgs(k).slice(-1)[0];
const unread=k=>{const m=lastM(k);return!!m&&m.f!==meK()&&m.d>((st.read||{})[k]||0)};
const chatB=k=>`<button class="rnd press" style="background:var(--sheet);width:48px;height:48px" data-c="${esc(k)}" aria-label="Écrire">${icon('chat')}${unread(k)?'<i class="pip nw"></i>':''}</button>`;
/* glisser vers la gauche : la croix grandit dans l'espace libéré */
function swipe(h,onTap,onDel){const r=$('.row',h),x=$('.del',h);let d=null,o=0;const W=68,sp=new Spring(0,v=>{r.style.transform=`translateX(${v}px)`;x.style.transform=`scale(${clamp(-v/W,0,1.12)})`},{k:300,z:.55});h._fold=()=>{o=0;sp.to(0)};
  r.addEventListener('pointerdown',e=>{if(!e.target.closest('[data-c]'))d={x:e.clientX,y:e.clientY,s:sp.x}});r.addEventListener('pointermove',e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.on){if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy))return;d.on=1;try{r.setPointerCapture(e.pointerId)}catch(_){}$$('.swp',h.parentElement).forEach(z=>z!==h&&z._fold())}sp.set(clamp(d.s+dx,-W*1.2,0))});
  const up=()=>{if(!d)return;const a=d;d=null;if(a.on){r._dr=1;setTimeout(()=>r._dr=0,60);o=-sp.x>W/2?1:0;sp.to(o?-W:0);o&&buzz(6)}};r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);r.onclick=e=>{if(r._dr||e.target.closest('[data-c]'))return;o?h._fold():onTap()};x.onclick=onDel}
function friends(done){if(!user().code){st.users[ses.uid].code=newCode();save()}sheet(`<div class="hd2" data-in><h2>Amis</h2><button class="rnd fill press" id="ad" aria-label="Ajouter un ami">${icon('padd')}</button></div><div class="fp"></div>`,{onclose(){done&&done();if(TB){avatar();if(TB.id==='moi')TB.refresh()}},init(el){friendsPane($('.fp',el));$('#ad',el).onclick=e=>{gulp(e.currentTarget,.2);addFriend()}}})}

/* ---------- Ajouter : mon code, son QR, scanner, contacts ---------- */
const needQR=()=>qrP||(qrP=new Promise((ok,no)=>{if(window.QR)return ok();const s=document.createElement('script');s.src='qr.js';s.onload=ok;s.onerror=()=>{qrP=null;no()};document.head.append(s)}));
function addFriend(){sheet(`<h2 data-in>Ajouter</h2><div class="fc" data-in><div class="fci"><button class="fr" aria-label="Mon code, toucher pour afficher le QR code"><b>${user().code}</b><span class="inv">Inviter</span><span class="q">${icon('qr')}</span></button><button class="bk" aria-label="Revenir au code"></button></div></div><div class="tri3" data-in><button class="press" id="sc"><i>${icon('qr')}</i>Scanner</button><button class="press" id="co"><i>${icon('pad')}</i>Code</button><button class="press" id="ct"><i>${icon('book')}</i>Contacts</button></div>`,{init(el,S){const fc=$('.fc',el);
    const flip=()=>needQR().then(()=>{const b=$('.bk',el);if(!b.innerHTML)b.innerHTML=QR.svg(invUrl());fc.classList.toggle('on');snd.pop();buzz(8)}).catch(()=>toast('QR code indisponible','x'));$('.fr',el).onclick=e=>e.target.closest('.inv')?invite():flip();$('.bk',el).onclick=flip;
    $('#sc',el).onclick=()=>{S.close();setTimeout(scan,calm()?0:260)};$('#co',el).onclick=()=>askCode();
    $('#ct',el).onclick=async()=>{if(!(navigator.contacts&&navigator.contacts.select))return invite();try{const r=await navigator.contacts.select(['name','tel'],{multiple:true}),t=r.flatMap(c=>(c.tel||[]).slice(0,1));if(t.length)location.href='sms:'+t.map(x=>x.replace(/[^+\d]/g,'')).join(',')+'?body='+encodeURIComponent(invText())}catch(_){}}}})}
function askCode(v=''){sheet(`<h2 data-in>Code ami</h2><form><label class="field" data-in><input id="cc" value="${esc(v)}" placeholder="Ex. K7QX2M" aria-label="Code ami" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" style="font-size:24px;font-weight:900;letter-spacing:.1em;text-align:center;height:70px;border-radius:35px"></label><button class="btn pri wide press big" data-in>Ajouter</button></form>`,{init(el,S){setTimeout(()=>$('#cc',el).focus(),calm()?0:420);$('form',el).onsubmit=e=>{e.preventDefault();addByCode($('#cc',el).value).then(ok=>ok?S.close():shake($('#cc',el)))}}})}
function scan(){let stm=null,dead=false;sheet(`<h2 data-in style="text-align:center">Scanner</h2><div class="scn" data-pop><video playsinline muted autoplay></video><i></i></div>`,{onclose(){dead=true;stm&&stm.getTracks().forEach(t=>t.stop())},async init(el,S){const v=$('video',el);try{await needQR();stm=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});if(dead)return stm.getTracks().forEach(t=>t.stop());v.srcObject=stm;await v.play()}catch(e){if(!dead){S.close();toast(e&&e.name==='NotAllowedError'?'Autorise l’appareil photo':'Appareil photo indisponible','cam')}return}
    const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});const look=()=>{if(dead)return;if(v.videoWidth){const n=Math.min(v.videoWidth,v.videoHeight);/* trois tailles : de près, un QR trop net se lit mieux réduit */let t=null;for(const z of[480,320,220]){c.width=c.height=Math.min(z,n);g.imageSmoothingQuality='high';g.drawImage(v,(v.videoWidth-n)/2,(v.videoHeight-n)/2,n,n,0,0,c.width,c.height);t=QR.read(g.getImageData(0,0,c.width,c.height));if(t)break}if(t){dead=true;buzz([15,30,15]);gulp($('.scn',el),.12);setTimeout(()=>{S.close();addByCode(t)},calm()?0:240);return}}setTimeout(look,160)};look()}})}

/* ---------- Profil et notifications ---------- */
/* Haut du profil : réglages à gauche, amis puis messages à droite. Les pastilles rouges comptent les nouveautés. */
const pastille=(b,n)=>{if(!b)return;let e=$('.pip',b);if(!n)return e&&e.remove();if(!e){e=document.createElement('i');e.className='pip';b.append(e);gulp(e,.4)}e.textContent=n};
function hautProfil(v,am,plus){const h=v.previousElementSibling;if(h)h.classList.add('cache');$('.who',v).insertAdjacentHTML('beforeend',`<div class="pb l">${plus?`<button class="rnd soft press" id="${plus[0]}" aria-label="${plus[1]}">${plus[2]}</button>`:''}<button class="rnd soft press" id="pa" aria-label="Paramètres">${icon('gear')}</button></div><div class="pb r">${am?`<button class="rnd soft press" id="am" aria-label="Mes amis">${icon('people')}</button>`:''}<button class="rnd soft press" id="ibx" aria-label="Mes messages">${icon('chat')}</button></div>`);
  const on=(i,f)=>{const b=$('#'+i,v);if(b)b.onclick=()=>{gulp(b,.2);f()}};on('pa',params);on('am',()=>friends());on('ibx',inbox);plus&&on(plus[0],plus[3]);pastilles();adminBtn()}
function pastilles(){pastille($$('#am').pop(),reqIn().length);pastille($$('#ibx').pop(),nbMsgs());$$('.stat[data-s]').forEach(b=>pastille(b,neufs(b.dataset.s).length))}
const infos=()=>(st.nots||[]).filter(n=>n.i);
const infosLues=()=>{(st.nots||[]).forEach(n=>n.lu=1);save()};
/* les trois boutons de statut : la liste s'ouvre dessous, avec ce qui est neuf depuis la dernière ouverture */
function volets(v,P,row,vide,open){const O=$('#ls',v),B=$$('[data-s]',v),ouvre=(k,vite)=>{B.forEach(b=>{const on=b.dataset.s===k;b.classList.toggle('on',on);b.setAttribute('aria-expanded',on)});if(k){if(!vite){v._n=neufs(k);vuS(k)}const N=v._n||[];$('.stack',O).innerHTML=[...P[k]].sort((a,b)=>N.includes(String(b.id))-N.includes(String(a.id))).map(x=>row(x,k,N.includes(String(x.id)))).join('')||`<div class="none">${vide[k]}</div>`;$$('[data-id]',O).forEach(b=>b.onclick=()=>open(b.dataset.id));if(!vite){$$('.stack>*',O).forEach((e,i)=>from(e,{transform:'translateY(-16px)'},{delay:i*45}));pastilles();avatar();setTimeout(()=>{const f=$('.stack>*',O);f&&v._o===k&&f.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'})},calm()?0:430)}}v._o=k;O.inert=!k;O.classList.toggle('on',!!k)};
  ouvre(v._o,true);B.forEach(b=>b.onclick=()=>{snd.pop();buzz(5);gulp(b,.12);ouvre(v._o===b.dataset.s?null:b.dataset.s)})}
const notif=(d,o)=>{d.nots=[{d:Date.now(),...o},...(d.nots||[])].slice(0,40)};
/* st.vu : ce qui a déjà été montré, par statut */
const neufs=k=>{const L=SUIVI[k];if(!L||!ses)return[];const S=(st.vu||{})[k]||[];return L().map(x=>String(x.id)).filter(i=>!S.includes(i))};
const vuS=k=>{if(!SUIVI[k])return;st.vu={...(st.vu||{}),[k]:SUIVI[k]().map(x=>String(x.id))};save()};
/* première fois : l'existant n'est pas une nouveauté, sauf ce qui vient d'être annoncé */
const vuInit=neuf=>{if(st.vu)return;st.vu={};Object.keys(SUIVI).forEach(k=>st.vu[k]=SUIVI[k]().map(x=>String(x.id)).filter(i=>i!==String(neuf)))};

/* ---------- Administrateur ---------- */
const isAdmin=()=>!!user().admin;
const adminTaken=()=>Object.values(base.users).some(u=>u.admin);
/* cinq touches rapides */
function five(el,f){let n=0,t=0;el.addEventListener('click',()=>{const k=performance.now();n=k-t<450?n+1:1;t=k;if(n===5){n=0;f()}})}
/* le raccourci, à côté des paramètres, seulement pour l'administrateur */
function adminBtn(){const p=$$('#pa').pop();if(!p||!isAdmin()||$('#adm',p.parentElement))return;p.parentElement.insertAdjacentHTML('beforeend',`<button class="rnd soft press" id="adm" aria-label="Administration">${icon('shield')}</button>`);$('#adm',p.parentElement).onclick=e=>{gulp(e.currentTarget,.2);admin()};adminPip()}
const newMails=()=>(st.mails||[]).filter(m=>!m.lu).length;
const wide=()=>innerWidth>=1000&&!!ses&&isAdmin();
const pane=(html,o={})=>{if(!HOST)return sheet(html,o);HOST.innerHTML=html;HOST.scrollTop=0;const c={close(){}};o.init&&o.init(HOST,c);return c};

/* ---------- Petits outils et réglages ---------- */
const plural=(n,w)=>n+' '+w+(n>1?'s':'');
const initials=n=>n.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const avBig=()=>{const u=user();return `<button class="av press" id="pg" aria-label="Changer ma photo" data-pop>${u.photo?`<img src="${u.photo}" alt="">`:`<b>${esc(initials((u.first||'')+' '+(u.last||'')))}</b>`}</button><button class="avp press" tabindex="-1" aria-hidden="true" onclick="photoPick()">${icon('cam')}</button>`};
const F=(id,l,v,x='')=>`<label class="field" data-in><span>${l}</span><input id="${id}" value="${esc(v)}" ${x}></label>`;
const pick=(box,cb)=>$$('.chip',box).forEach(b=>b.onclick=()=>{$$('.chip',box).forEach(x=>x.classList.toggle('on',x===b));snd.pop();gulp(b,.12);cb(b.textContent)});
function contact(){let su='',gr='';sheet(`<h2 data-in>Écrire à l’administrateur</h2><form><div class="h3" data-in>C’est à propos de</div><div class="chips" data-in id="su">${SUJETS.map(t=>`<button type="button" class="chip press">${t}</button>`).join('')}</div>${G('gr',`<div class="h3">Est-ce bloquant ?</div><div class="chips" id="gr">${['Oui','Un peu','Non'].map(t=>`<button type="button" class="chip press">${t}</button>`).join('')}</div>`)}<label class="field" data-in style="margin-top:20px"><span>Message</span><textarea id="ms" maxlength="800"></textarea></label><div class="foot"><button class="btn pri wide press big">${icon('send')}Envoyer</button></div></form>`,{init(el,S){pick($('#su',el),t=>{su=t;const g=$('.gx',el),on=t==='Un problème';g.classList.toggle('on',on);g.inert=!on});$('.gx',el).inert=true;pick($('#gr',el),t=>gr=t);
  $('form',el).onsubmit=e=>{e.preventDefault();const t=$('#ms',el).value.trim();if(!su)return shake($('#su',el)),toast('Choisis un sujet','x');if(!t)return shake($('#ms',el)),toast('Écris ton message','x');(st.mails=st.mails||[]).push({id:NU.on?NU.nid():Date.now(),u:ses.uid,r:st.role,s:su,g:su==='Un problème'?gr:'',t,d:Date.now()});save();S.close();snd.pop();buzz(10);avatar();adminPip();toast('Message envoyé','send')}}})}
function params(){sheet(`<h2 data-in>Paramètres</h2><div id="ap"></div><div class="stack" data-in style="margin-top:22px"><button class="btn wide press big" id="wa">${icon('chat')}Écrire à l’administrateur</button>${RGB()}<button class="btn wide press big" id="lo">Se déconnecter</button><button class="btn wide press big" id="wi" style="background:none;color:var(--accent-ink)">Supprimer mon compte</button></div>`,{init(el){K.settings($('#ap',el));rgBind(el);$('#wa',el).onclick=contact;$('#lo',el).onclick=logout;$('#wi',el).onclick=wipe}})}
