/* Haut du profil : réglages à gauche, amis puis messages à droite. Les pastilles rouges comptent les nouveautés. */
const pastille=(b,n)=>{if(!b)return;let e=$('.pip',b);if(!n)return e&&e.remove();if(!e){e=document.createElement('i');e.className='pip';b.append(e);gulp(e,.4)}e.textContent=n};
function hautProfil(v,am){const h=v.previousElementSibling;if(h)h.classList.add('cache');$('.who',v).insertAdjacentHTML('beforeend',`<div class="pb l"><button class="rnd soft press" id="pa" aria-label="Paramètres">${icon('gear')}</button></div><div class="pb r">${am?`<button class="rnd soft press" id="am" aria-label="Mes amis">${icon('people')}</button>`:''}<button class="rnd soft press" id="ibx" aria-label="Mes messages">${icon('chat')}</button></div>`);
  const on=(i,f)=>{const b=$('#'+i,v);if(b)b.onclick=()=>{gulp(b,.2);f()}};on('pa',params);on('am',()=>friends());on('ibx',inbox);pastilles();adminBtn()}
function pastilles(){pastille($('#am'),reqIn().length);pastille($('#ibx'),nbMsgs());$$('.stat[data-s]').forEach(b=>pastille(b,neufs(b.dataset.s).length))}
/* infos de l'appli (annonce supprimée, partenaire…) : gardées avec les messages */
const infos=()=>(st.nots||[]).filter(n=>n.i),infosLues=()=>{(st.nots||[]).forEach(n=>n.lu=1);save()};
const infoRow=n=>`<div class="row" data-in><span class="dot">${icon('notif')}</span><span class="tx"><b>itok</b><small>${esc(n.t)}</small></span>${n.lu?'':'<i class="pip nw st"></i>'}</div>`;
/* les trois boutons de statut : la liste s'ouvre dessous, avec ce qui est neuf depuis la dernière ouverture */
function volets(v,P,row,vide,open){const O=$('#ls',v),B=$$('[data-s]',v),ouvre=(k,vite)=>{B.forEach(b=>{const on=b.dataset.s===k;b.classList.toggle('on',on);b.setAttribute('aria-expanded',on)});if(k){if(!vite){v._n=neufs(k);vuS(k)}const N=v._n||[];$('.stack',O).innerHTML=[...P[k]].sort((a,b)=>N.includes(String(b.id))-N.includes(String(a.id))).map(x=>row(x,k,N.includes(String(x.id)))).join('')||`<div class="none">${vide[k]}</div>`;$$('[data-id]',O).forEach(b=>b.onclick=()=>open(b.dataset.id));if(!vite){$$('.stack>*',O).forEach((e,i)=>from(e,{transform:'translateY(-16px)'},{delay:i*45}));pastilles();avatar();setTimeout(()=>{const f=$('.stack>*',O);f&&v._o===k&&f.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'})},calm()?0:430)}}v._o=k;O.inert=!k;O.classList.toggle('on',!!k)};
  ouvre(v._o,true);B.forEach(b=>b.onclick=()=>{snd.pop();buzz(5);gulp(b,.12);ouvre(v._o===b.dataset.s?null:b.dataset.s)})}
const notif=(d,o)=>{d.nots=[{d:Date.now(),...o},...(d.nots||[])].slice(0,40)};
/* st.vu : ce qui a déjà été montré, par statut */
const neufs=k=>{const L=SUIVI[k];if(!L||!ses)return[];const S=(st.vu||{})[k]||[];return L().map(x=>String(x.id)).filter(i=>!S.includes(i))};
const vuS=k=>{if(!SUIVI[k])return;st.vu={...(st.vu||{}),[k]:SUIVI[k]().map(x=>String(x.id))};save()};
/* première fois : l'existant n'est pas une nouveauté, sauf ce qui vient d'être annoncé */
const vuInit=neuf=>{if(st.vu)return;st.vu={};Object.keys(SUIVI).forEach(k=>st.vu[k]=SUIVI[k]().map(x=>String(x.id)).filter(i=>i!==String(neuf)))};
const SUIVI={won:()=>st.role==='seeker'?keys().filter(h=>stat(h.id)==='won'):[]};
/* ---------- Messages ---------- */
const convs=()=>talks().filter(lastM).sort((a,b)=>lastM(b).d-lastM(a).d),lastT=m=>m.h?'Un logement':m.t;
const nbMsgs=()=>convs().filter(unread).length+infos().filter(n=>!n.lu).length;
const nbNotifs=()=>ses?reqIn().length+nbMsgs()+neufs('won').length:0;
function inbox(){sheet('<h2 data-in>Messages</h2><div id="ib"></div>',{onclose(){if(TB&&ses){infosLues();avatar();TB.refresh()}},init(el){const draw=()=>{if(!el.isConnected&&el._i)return;el._i=1;$('#ib',el).innerHTML=`<div class="stack">${infos().filter(n=>!n.lu).map(infoRow).join('')}${convs().map(k=>{const m=lastM(k),u=unread(k),h=(msgs(k).filter(x=>x.h).pop()||{}).h,H=h&&home(h);return `<button class="row press big" data-in data-k="${esc(k)}">${pic(person(k))}<span class="tx"><b>${esc(person(k).name)}</b>${H?`<small style="color:var(--accent-ink)">${esc(H.type)}, ${esc(H.zone)}</small>`:''}<small class="one" ${u?'style="color:var(--ink);font-weight:800"':''}>${m.f===meK()?'Toi : ':''}${esc(lastT(m))}</small></span>${u?'<i class="pip nw st"></i>':''}</button>`}).join('')}${infos().filter(n=>n.lu).map(infoRow).join('')}</div>`;if(!$('.row',el))$('#ib',el).innerHTML='<div class="none" data-in>Aucun message</div>';$$('[data-k]',el).forEach(b=>b.onclick=()=>talk(b.dataset.k,draw))};draw()}})}
