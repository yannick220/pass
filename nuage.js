/* Le nuage : comptes et données partagées (Firebase). L'appli continue de travailler sur « st » comme avant ;
   ce module compare ce qui a changé, l'envoie, écoute ce que font les autres et remet « st » à jour.
   Les droits ne sont pas décidés ici mais par les règles du serveur (firestore.rules). */
const NU=(()=>{
  const APP=document.documentElement.dataset.app==='alca'?'alca':'pass',AL=APP==='alca',local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const on=!local||localStorage.getItem('nuage')==='1';
  const CONF={apiKey:'AIzaSyCtwsybnkgXd4mDCylYJ_d1mkRv0j8aRYU',authDomain:'lycee-hotelier.firebaseapp.com',projectId:'lycee-hotelier',storageBucket:'lycee-hotelier.firebasestorage.app',messagingSenderId:'307526406939',appId:'1:307526406939:web:ed6bc20da25eac615d79be'};
  const O={on,chef:false,actif:false};if(!on)return O;
  /* les exemples n'existent que hors ligne */if(AL)BASE.length=0;else HOMES.length=0;
  /* l'état privé des autres n'arrive jamais ici ; le peu qu'on sait d'eux reste en mémoire */
  const AUT={},get0=store.get.bind(store),set0=store.set.bind(store),del0=store.del.bind(store);let U=null,F,auth,db;
  const autre=k=>{const m=/^u\.([^.]+)\./.exec(k);return m&&m[1]!==U};
  store.get=(k,d)=>autre(k)?(AUT[k]?structuredClone(AUT[k]):d):get0(k,d);store.set=(k,v)=>{if(autre(k)){if(AUT[k])AUT[k]=v}else set0(k,v)};store.del=k=>autre(k)?delete AUT[k]:del0(k);
  const vide=()=>{Object.keys(localStorage).filter(k=>k.startsWith(APP+'.')&&!/\.(prefs|3d|lastRole|nu)$/.test(k)).forEach(k=>localStorage.removeItem(k));for(const k in AUT)delete AUT[k]};
  /* anciens comptes d'essai, gardés sur le téléphone avant la mise en ligne */if(!get0('nu')){vide();set0('nu',1);base=undefined}
  let pret=null;
  O.pret=()=>pret||(pret=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='firebase.js';s.onload=ok;s.onerror=()=>{pret=null;s.remove();ko(Error('réseau'))};document.head.append(s)}).then(()=>{F=window.FB;const app=F.initializeApp(CONF);auth=F.initializeAuth(app,{persistence:[F.indexedDBLocalPersistence,F.browserLocalPersistence]});
    if(local)F.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});db=F.initializeFirestore(app,local?{localCache:F.memoryLocalCache(),ignoreUndefinedProperties:true}:{localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()}),ignoreUndefinedProperties:true});if(local)F.connectFirestoreEmulator(db,'127.0.0.1',8085);auth.languageCode='fr';
    return new Promise(r=>{const stop=F.onAuthStateChanged(auth,u=>{stop();U=u?u.uid:null;r()})})}));
  const R=(...p)=>F.doc(db,p.join('/')),lis=async(...p)=>{try{const d=await F.getDoc(R(...p));return d.exists()?propre(d.data(),1):null}catch(e){if(e.code==='permission-denied')return null;throw e}};
  /* Tout ce qui vient du serveur a pu être écrit par n'importe quel compte : aucun texte ne doit pouvoir devenir du code dans la page.
     Au premier niveau d'un document, « j » est du JSON : il est nettoyé à sa lecture, par P */
  const FORME={photo:/^data:image\/[\w.+-]+;base64,[\w+/=]+$/,col:/^#[\da-f]{3,8}$/i,art:/^[\w-]+$/,kind:/^[\w-]+$/},SIGNE={'<':'‹','>':'›','"':'”'},net=t=>t.replace(/[<>"]/g,c=>SIGNE[c]);
  const propre=(x,doc,k)=>typeof x==='string'?(doc&&k==='j'?x:Object.hasOwn(FORME,k??'')?(FORME[k].test(x)?x:undefined):net(x)):Array.isArray(x)?x.map(y=>propre(y)):x&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype?Object.fromEntries(Object.entries(x).map(([a,b])=>[net(a),propre(b,doc===1?2:0,a)])):x;
  const J=JSON.stringify,P=t=>{try{return propre(JSON.parse(t))}catch(_){return null}},id=k=>k.slice(2),K_=()=>'u:'+U,tri=o=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,tri(o[k])])):Array.isArray(o)?o.map(tri):o,cle=o=>J(tri(o));
  O.nid=()=>Date.now()*1000+Math.floor(Math.random()*1000);O.uid=()=>U;

  /* ---------- Comptes ---------- */
  const MSG={'auth/email-already-in-use':'Un compte existe déjà avec cette adresse','auth/invalid-email':'Adresse e-mail à vérifier','auth/weak-password':'Mot de passe trop simple','auth/invalid-credential':'Adresse ou mot de passe incorrect','auth/wrong-password':'Adresse ou mot de passe incorrect','auth/user-not-found':'Adresse ou mot de passe incorrect','auth/too-many-requests':'Trop d’essais, réessaie dans quelques minutes','auth/network-request-failed':'Pas de connexion internet','auth/user-disabled':'Ce compte est bloqué'};
  O.erreur=e=>MSG[e&&e.code]||(e&&e.message==='réseau'?MSG['auth/network-request-failed']:'Impossible pour le moment, réessaie');
  O.inscris=async(mail,pw)=>{await O.pret();const c=await F.createUserWithEmailAndPassword(auth,mail,pw);U=c.user.uid;F.sendEmailVerification(c.user).catch(()=>{});return U};
  O.connecte=async(mail,pw)=>{await O.pret();const c=await F.signInWithEmailAndPassword(auth,mail,pw);U=c.user.uid;return U};
  O.oubli=async mail=>{await O.pret();await F.sendPasswordResetEmail(auth,mail)};
  O.sors=async()=>{O.stop();try{await pousse()}catch(_){}if(auth)await F.signOut(auth).catch(()=>{});vide();U=null};
  /* administrateur : c'est le serveur qui le dit */
  O.estChef=async()=>{try{await auth.currentUser.reload();await auth.currentUser.getIdToken(true);await F.getDoc(R('chef','x'));O.chef=true}catch(_){O.chef=false}return O.chef};
  O.adresseVerifiee=()=>!!(auth&&auth.currentUser&&auth.currentUser.emailVerified);O.renvoie=()=>F.sendEmailVerification(auth.currentUser);

  /* ce que l'appli doit savoir avant d'ouvrir : mon profil, mes informations, mon état dans ce rôle */
  O.charge=async role=>{const[p,v,e]=await Promise.all([lis('profils',U),lis('prives',U),lis('etats',U,'r',APP+'_'+role)]),b=get0('base')||baseSeed();b.users=b.users||{};
    if(p||v)b.users[U]={...(b.users[U]||{}),first:(p||{}).first||'',photo:(p&&p.photo)||undefined,cls:(p||{}).cls||'',org:((p||{}).pro||{}).org,types:((p||{}).pro||{}).types,...((v&&P(v.j))||{})};set0('base',b);base=b;if(e)set0('u.'+U+'.'+role,P(e.j));return{profil:p,etat:!!e}};

  /* ---------- Correspondance entre « st » et les documents ---------- */
  /* position publique : à environ 250 m près */const arr=p=>[Math.round(p[0]/.0022)*.0022,Math.round(p[1]/.0032)*.0032];
  const D={},CHARGE={},docs=c=>[...(D[c]||new Map)].map(([i,d])=>({i,...d})),/* une fiche illisible ou au numéro faux est ignorée */fiches=c=>docs(c).filter(d=>{const x=P(d.j);return x&&typeof x.id==='number'&&String(x.id)===d.i}),eleveOK=()=>{const v=(D.verifs||new Map).get(U);return!!v&&v.ok===true&&Date.now()<v.fin};O.eleve=eleveOK;
  const fusion=(L,neuf)=>{/* on met à jour les objets en place : une fiche ouverte garde le bon */const M=new Map(L.map(x=>[String(x.id),x]));return neuf.map(n=>{const x=M.get(String(n.id));if(!x)return n;for(const k in x)if(!(k in n))delete x[k];return Object.assign(x,n)})};
  const moiRole=()=>st.role,ETAT_NON=['role'],etat=()=>{const u={};for(const k in st)if(!ETAT_NON.includes(k)&&!BK.includes(k))u[k]=st[k];return u};
  const fiche=()=>{const u=user();return{first:u.first,last:(u.last||'')[0]||'',age:age(u.birth),cls:u.cls||'',bio:u.bio||'',cau:AL?undefined:cauOf(u)}};
  const membres=c=>(c.members||[c]).map(m=>id(m.k)),sansOk=c=>{const x=structuredClone(c);delete x.ok;(x.members||[]).forEach(m=>delete m.ok);return x};
  /* le CV joint à ma candidature */O.cv=()=>{const m=st.me||{},p=person(K_());return{...(mineur(ageDe(K_()))?{min:true}:{}),first:m.first||'',last:(m.last||'')[0]||'',city:m.city||'',school:m.school||'',cls:m.cls||'',exp:m.exp||[],past:((p.cv||[])[1]||[]).slice(0,20)}};
  const E={
    profils:{pack(){const u=st.users[U];if(!u||!u.first)return{};const o={first:u.first,ini:(u.last||'')[0]||'',photo:u.photo||null,cls:u.cls||'',['r_'+APP]:O.roles||[moiRole()]};if(AL){o.n=moiRole()==='student'?Object.values(st.apps).filter(x=>x==='ok').length:(D.profils&&D.profils.get(U)||{}).n||0;if(st.pro)o.pro={org:st.pro.org||'',types:st.pro.types||[],city:st.pro.city||''}}return{[U]:o}},fus:true},
    prives:{pack(){const u=st.users[U];return u&&u.first?{[U]:{j:J({last:u.last||'',birth:u.birth||'',school:u.school||'',bio:u.bio||'',cau:u.cau,bloc:u.bloc&&u.bloc.length?u.bloc:undefined,rg:u.rg,code:u.code||'',mail:auth.currentUser&&auth.currentUser.email||''})}}:{}}},
    etats:{pack:()=>({[`${U}/r/${APP}_${moiRole()}`]:{j:J(etat())}})},
    codes:{pack(){const u=st.users[U];return u&&u.code?{[u.code]:{u:U}}:{}}},
    liens:{pack(){const o={};st.links.forEach(([a,b])=>{const k=[id(a),id(b)].sort(),i=k.join('_');o[i]={k,by:((D.liens||new Map).get(i)||{by:U}).by,ok:true}});(st.reqs||[]).forEach(r=>{const k=[id(r.a),id(r.b)].sort();o[k.join('_')]={k,by:id(r.a),ok:false}});return o},sup:true,
      unpack(){const L=docs('liens');st.links=L.filter(l=>l.ok).map(l=>['u:'+l.k[0],'u:'+l.k[1]]);st.reqs=L.filter(l=>!l.ok).map(l=>({a:'u:'+l.by,b:'u:'+l.k.find(x=>x!==l.by)}))}},
    msgs:{pack(){const o={};for(const c in st.chats)st.chats[c].forEach(m=>{if(id(m.f)!==U)return;if(!m.i)m.i=O.nid()+'_'+U.slice(0,6);o[m.i]={app:APP,c,part:c.split('|').map(id),f:m.f,t:m.t||'',d:m.d,x:(AL?m.j:m.h)??null}});return o},
      unpack(){const C={};docs('msgs').filter(m=>m.app===APP).sort((a,b)=>a.d-b.d).forEach(m=>{(C[m.c]=C[m.c]||[]).push({i:m.i,f:m.f,t:m.t,d:m.d,...(m.x!=null?{[AL?'j':'h']:m.x}:{})})});st.chats=C}},
    mails:{pack(){const o={};(st.mails||[]).forEach(m=>{if(O.chef||m.u===U)o[String(m.id)]={u:m.u,app:APP,d:m.d,lu:!!m.lu,j:J({...m,lu:undefined})}});return o},get sup(){return O.chef},unpack(){if(O.chef)st.mails=docs('mails').filter(m=>m.app===APP).map(m=>({...P(m.j),lu:m.lu?1:undefined})).sort((a,b)=>a.d-b.d)}},
    verifs:{pack(){if(!O.chef)return{};const o={},a=annee(),e=st.eleves||{ok:{},no:{}},fin=new Date(+a.slice(5),7,31).getTime();Object.keys(st.users).forEach(u=>{const v=(D.verifs||new Map).get(u);if(e.no[u]===a)o[u]={ok:false,an:a,man:true,fin:0,c:''};else if(e.ok[u]===a)o[u]=v&&v.ok&&v.an===a?v:{ok:true,an:a,man:true,fin,c:(trouve(st.users[u]).e||{}).c||''}});return o},get sup(){return O.chef},
      unpack(){const e=st.eleves=Object.assign({ans:{},ok:{},no:{}},st.eleves);e.ok={};e.no={};docs('verifs').forEach(v=>{if(v.ok)e.ok[v.i]=v.an;else e.no[v.i]=v.an;if(v.c&&st.users[v.i])st.users[v.i].cls=v.c})}},
    listes:{pack(){if(!O.chef)return{};const o={};for(const a in(st.eleves||{}).ans||{})if(st.eleves.ans[a].length)o[a]={j:J(st.eleves.ans[a])};return o},get sup(){return O.chef},unpack(){if(!O.chef)return;const e=st.eleves=Object.assign({ans:{},ok:{},no:{}},st.eleves);e.ans={};docs('listes').forEach(l=>e.ans[l.i]=P(l.j)||[])}}
  };
  if(AL)Object.assign(E,{
    config:{pack:()=>O.chef&&st.mdl?{alca_mdl:{j:J(st.mdl)}}:{},unpack(){const c=(D.config||new Map).get('alca_mdl');st.mdl=Object.assign({list:[],ok:{},no:{}},c&&P(c.j))}},
    annonces:{pack(){const o={};st.ads.forEach(a=>{if(a.sim||!(a.own===U||O.chef))return;const{cand,ct,...x}=a;if(ct!==undefined)(st.cts=st.cts||{})[a.id]=ct;o[String(a.id)]={own:a.own,j:J(x)}});return o},sup:true,peut:i=>{const d=(D.annonces||new Map).get(i);return O.chef||(d&&d.own===U)},
      unpack(){const S=st.ads.filter(a=>a.sim),V=new Map(st.ads.map(a=>[String(a.id),a.cand||[]]));st.ads=[...fusion(st.ads,fiches('annonces').map(d=>({...P(d.j),own:d.own,cand:V.get(d.i)||[],...((st.cts||{})[d.i]!==undefined?{ct:st.cts[d.i]}:{})}))),...S];st.extra=st.ads.map(({cand,ct,...a})=>structuredClone(a));st.closed=[]}},
    cands:{pack(){const o={};st.ads.forEach(a=>!a.sim&&(a.cand||[]).forEach(c=>{const i=a.id+'_'+(c.team||id(c.k)),m=membres(c),v=(D.cands||new Map).get(i);if(!v&&!m.includes(U))return;o[i]={ad:String(a.id),own:v?v.own:a.own,host:v?v.host:U,part:m,tm:c.team||null,oks:(c.members||[c]).filter(x=>x.ok).map(x=>id(x.k)),j:J(sansOk(c))}}));return o},sup:true,peut:i=>{const d=(D.cands||new Map).get(i);return O.chef||(d&&(d.host===U||d.own===U||(d.part.length===1&&d.part[0]===U)))},
      unpack(){const C={};docs('cands').forEach(d=>{const c=P(d.j);if(!c)return;const M=c.members||[c];M.forEach(m=>{m.ok=d.oks.includes(id(m.k));if(m.me&&id(m.k)!==U){const w=st.users[id(m.k)]||{};if((w.last||'').length<2)st.users[id(m.k)]={...w,first:m.me.first,last:m.me.last};AUT[`u.${id(m.k)}.student`]={apps:{},out:{},me:m.me}}});c._i=d.i;(C[d.ad]=C[d.ad]||[]).push(c)});
        st.ads.forEach(a=>{if(a.sim)return;const vieux=new Map((a.cand||[]).map(c=>[c.team||c.k,c]));a.cand=(C[a.id]||[]).map(c=>{delete c._i;const x=vieux.get(c.team||c.k);if(!x)return c;if(c.members&&x.members){const M=new Map(x.members.map(m=>[m.k,m]));c.members=c.members.map(m=>M.has(m.k)?Object.assign(M.get(m.k),m):m)}for(const k in x)if(!(k in c))delete x[k];return Object.assign(x,c)})})}},
    equipes:{pack(){const o={};for(const i in st.teams){const t=st.teams[i];o[i]={host:id(t.host),part:t.seats.map(s=>id(s.k)),oui:t.seats.filter(s=>s.s!=='wait').map(s=>id(s.k)),j:J({id:t.id,job:t.job,tog:t.tog,sent:!!t.sent,fi:{...(t.fi||{}),...(t.seats.some(s=>s.k===K_()&&s.s!=='wait')?{[U]:O.cv()}:{})}})}}return o},sup:true,peut:i=>{const d=(D.equipes||new Map).get(i);return O.chef||(d&&d.host===U)},
      unpack(){const o={};docs('equipes').forEach(d=>{const n={...P(d.j),host:'u:'+d.host,seats:d.part.map(p=>({k:'u:'+p,s:p===d.host?'host':d.oui.includes(p)?'yes':'wait'}))},v=st.teams[d.i];o[d.i]=v?Object.assign(v,n):n});/* une équipe en préparation et pas encore partie reste */st.teams=o}}
  });else Object.assign(E,{
    logements:{pack(){const o={};st.homes.forEach(h=>{/* une simulation reste sur l'appareil de l'administrateur */if(h.sim)return;const moi=h.own===K_()||h.by===K_();if(!moi&&!O.chef&&!h._rep)return;const{adr,pos,dpos,ct,_rep,...x}=h,p=pos&&(adr?arr(pos):pos);if(p){x.pos=p;x.dpos=p}/* « une adresse existe » : tant qu'on ne l'a pas reçue, on ne calcule ni n'écrit rien à sa place */x.adrx=!!(adr||h.adrx);if(ct!==undefined)(st.cts=st.cts||{})[h.id]=ct;
        o[String(h.id)]={own:h.own?id(h.own):null,by:h.by?id(h.by):null,ok:!!h.ok,vis:h.live!==false&&!!accord(h),pick:h.pick?id(h.pick):null,preuve:h.code||'',j:J(x)}});return o},sup:true,peut:i=>{const d=(D.logements||new Map).get(i);return O.chef||(d&&(d.own===U||(d.by===U&&!d.own)))},
      unpack(){const A=D.adresses||new Map,S=st.homes.filter(h=>h.sim);st.homes=fusion(st.homes,fiches('logements').map(d=>{const h={...P(d.j),own:d.own?'u:'+d.own:null,by:d.by?'u:'+d.by:null,ok:d.ok,pick:d.pick?'u:'+d.pick:null},a=A.get(d.i),x=a&&P(a.j);if(x)Object.assign(h,x);if((st.cts||{})[d.i]!==undefined)h.ct=st.cts[d.i];return h})).concat(S);st.closed=[]}},
    adresses:{pack(){const o={};st.homes.forEach(h=>{if(!(h.own===K_()||h.by===K_())||!(h.adr||h.pos)||(h.adrx&&!h.adr))return;const L=new Set([h.own,h.by].filter(Boolean).map(id));/* un seul décide de qui lit l'adresse : le propriétaire dès qu'il est là ; le relais ne fait qu'ajouter */if(h.own&&h.own!==K_())((D.adresses&&D.adresses.get(String(h.id))||{}).lu||[]).forEach(x=>L.add(x));else if(h.pick){L.add(id(h.pick));const d=st.doss.find(d=>d.h===h.id&&d.k===h.pick);((d&&d.m)||[]).forEach(k=>L.add(id(k)))}o[String(h.id)]={lu:[...L].sort(),j:J({adr:h.adr,pos:h.pos,dpos:h.dpos})}});return o},sup:true,peut:i=>{const d=(D.adresses||new Map).get(i);return O.chef||(d&&d.lu.includes(U))}},
    codes_log:{pack(){const o={};st.homes.forEach(h=>{if(h.by!==K_()||h.own||h.live===false||!h.code)return;const{adr,pos,dpos,...x}=h;x.adrx=!!adr;if(pos)x.pos=x.dpos=adr?arr(pos):pos;o[h.code]={h:String(h.id),by:U,j:J({...x,qui:{first:user().first,last:(user().last||'')[0]||''}})}});return o}},
    dossiers:{pack(){const o={};st.doss.forEach(d=>{const h=home(d.h);if(h&&h.sim)return;const i=d.h+'_'+id(d.k),v=(D.dossiers||new Map).get(i);if(!v&&d.k!==K_())return;const part=[d.k,...(d.m||[])].map(id),g=h&&grpOf(h,d.k);let x=v&&P(v.j);if(!x){x={t:d.t,crit:st.crit,g:{[U]:fiche()}};if(g)Object.assign(x.g,Object.fromEntries((d.m||[]).map(k=>[id(k),(g.fi||{})[id(k)]||{first:person(k).first,last:''}])))}
        o[i]={h:String(d.h),u:id(d.k),own:v?v.own:h&&h.own?id(h.own):null,g:v?v.g:d.m&&d.m.length&&g?String(g.id):null,part,j:J(x)}});return o},sup:true,peut:i=>{const d=(D.dossiers||new Map).get(i);return O.chef||(d&&(d.u===U||d.own===U))},
      unpack(){const S=st.doss.filter(d=>(home(d.h)||{}).sim);st.doss=docs('dossiers').map(d=>{const x=P(d.j)||{g:{}},m=d.part.filter(p=>p!==d.u).map(p=>'u:'+p);for(const p in x.g)if(p!==U){const w=st.users[p]||{},f={...x.g[p]};if((w.last||'').length>1){delete f.first;delete f.last}st.users[p]={...w,...f};AUT[`u.${p}.seeker`]={...(p===d.u?{crit:x.crit}:{crit:blank.seeker().crit}),saved:{},out:[]}}return{h:+d.h,k:'u:'+d.u,t:x.t,...(m.length?{m}:{})}}).concat(S)}},
    groupes:{pack(){const o={};grps().forEach(g=>{const fi={...(g.fi||{})};if(gens(g).includes(K_())&&(g.host===K_()||g.m.some(x=>x.k===K_()&&x.ok)))fi[U]=fiche();o[String(g.id)]={host:id(g.host),part:gens(g).map(id),oui:[id(g.host),...g.m.filter(x=>x.ok).map(x=>id(x.k))],j:J({id:g.id,h:g.h,sent:!!g.sent,fi})}});return o},sup:true,peut:i=>{const d=(D.groupes||new Map).get(i);return O.chef||(d&&d.host===U)},
      unpack(){st.grp=fusion(grps(),docs('groupes').map(d=>({...P(d.j),host:'u:'+d.host,m:d.part.filter(p=>p!==d.host).map(p=>({k:'u:'+p,ok:d.oui.includes(p)}))})))}},
    questions:{pack(){const o={};for(const h in st.qa)if(!(home(h)||{}).sim)st.qa[h].forEach(m=>{if(id(m.f)!==U)return;if(!m.i)m.i=O.nid()+'_'+U.slice(0,6);o[m.i]={h:String(h),f:U,t:m.t,d:m.d}});return o},unpack(){const Q={};for(const h in st.qa)if((home(h)||{}).sim)Q[h]=st.qa[h];docs('questions').sort((a,b)=>a.d-b.d).forEach(m=>(Q[m.h]=Q[m.h]||[]).push({i:m.i,f:'u:'+m.f,t:m.t,d:m.d}));st.qa=Q}}
  });

  /* ---------- Envoi : seulement ce qui a changé ---------- */
  let connu={},file=Promise.resolve(),enCours=0;
  const pousse=()=>{if(!O.actif||!ses||ses.uid!==U)return file;const L=[];
    for(const c in E){const e=E[c];if(e.pack===undefined||(connu[c]===undefined))continue;let n;try{n=e.pack()}catch(x){console.error('nuage',c,x);continue}
      for(const i in n){const s=cle(n[i]);if(connu[c][i]!==s){L.push({c,i,v:n[i],f:e.fus});connu[c][i]=s}}
      if(e.sup)for(const i in connu[c])if(!(i in n)){if(!e.peut||e.peut(i))L.push({c,i});delete connu[c][i]}}
    if(!L.length)return file;enCours++;
    /* un envoi groupé quand des documents dépendent l'un de l'autre, sinon un par un : un refus n'emporte pas le reste */
    const lie=L.filter(x=>['logements','adresses','codes_log'].includes(x.c)&&x.v),seul=L.filter(x=>!lie.includes(x)),ref=x=>R(x.c,...x.i.split('/')),T=[];
    if(lie.length){const b=F.writeBatch(db);lie.forEach(x=>b.set(ref(x),x.v));T.push(b.commit().catch(e=>refus_(lie[0],e)))}
    const ecris=x=>(x.v?F.setDoc(ref(x),x.v,x.f?{merge:true}:{}):F.deleteDoc(ref(x))).catch(e=>refus_(x,e)).then(()=>{/* parti chez l'administrateur : on ne le garde pas, sinon il repartirait à la prochaine ouverture */if(x.c==='mails'&&!O.chef&&st&&st.mails){st.mails=st.mails.filter(m=>String(m.id)!==x.i);save()}});
    /* l'équipe avant sa candidature, le groupe avant son dossier */const av=seul.filter(x=>['equipes','groupes'].includes(x.c)&&x.v),ap=seul.filter(x=>!av.includes(x));av.forEach(x=>T.push(ecris(x)));ap.forEach(x=>T.push(ecris(x)));
    if(L.some(x=>x.c==='listes'))T.push(eleves_());
    return file=Promise.all([file,...T]).finally(()=>enCours--)};
  const refus_=(x,e)=>{O.refus=(O.refus||[]).concat([[x.c,x.i,e.code||String(e)]]);console.warn('nuage : refusé',x.c,x.i,e.code);/* on ne renvoie pas ce qui est refusé : la version du serveur reprend sa place */if(e.code==='permission-denied'&&['cands','dossiers','annonces','logements'].includes(x.c))toast('Refusé par le serveur','x');plan()};
  O.pousse=()=>{pousse()};O.fini=async()=>{await pousse();await file};
  /* liste du lycée → empreintes, seules consultées à l'inscription */
  const emp=async(l,f,b,a)=>{const n=[...mots(l),'|',...mots(f),'|',b].join(' ');return a+'_'+hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lh:'+n)))};
  /* le jour des 16 ans : le serveur refuse une candidature avant */const seize=b=>{const[y,m,d]=b.split('-').map(Number);return new Date(y+16,m-1,d).getTime()};
  async function eleves_(){const V=new Map((await F.getDocs(F.collection(db,'eleves'))).docs.map(d=>[d.id,cle(d.data())])),N=new Map;for(const a in st.eleves.ans){const fin=new Date(+a.slice(5),7,31).getTime();for(const e of st.eleves.ans[a])if(e.l&&e.b)N.set(await emp(e.l,e.f,e.b,a),{an:a,fin,c:e.c||'',s:seize(e.b)})}
    const T=[...[...N].filter(([i,v])=>V.get(i)!==cle(v)),...[...V.keys()].filter(i=>!N.has(i)).map(i=>[i,null])];for(let i=0;i<T.length;i+=400){const b=F.writeBatch(db);T.slice(i,i+400).forEach(([k,v])=>v?b.set(R('eleves',k),v):b.delete(R('eleves',k)));await b.commit()}O.nbEleves=N.size}
  /* l'élève demande sa validation : le serveur répond oui ou non, sans jamais montrer la liste */
  O.reclame=async()=>{const u=st.users[U];if(!u||!u.first||!u.last||!u.birth||eleveOK())return eleveOK();const a=annee(),k=await emp(u.last,u.first,u.birth,a);if(st.essai===k)return false;const e=await lis('essais',U);
    if(!(e&&e.cle===k)){if(e&&e.n>=6)return false;try{await F.setDoc(R('essais',U),{cle:k,n:e?e.n+1:1})}catch(_){return false}}
    st.essai=k;save();try{const p=await lis('pris',k);if(!p)await F.setDoc(R('pris',k),{u:U});const x=await lis('eleves',k);if(!x)return false;await F.setDoc(R('verifs',U),{ok:true,an:x.an,fin:x.fin,c:x.c,cle:k});return true}catch(_){return false}};

  /* ---------- Écoute ---------- */
  let subs=[],t=0,sale=false;const vus=new Set;
  const plan=()=>{clearTimeout(t);t=setTimeout(recois,90)};O.plan=plan;
  const suis=(c,...qs)=>{const M=qs.map(()=>new Map);let n=0;const vu=new Set;qs.forEach((q,k)=>{subs.push(F.onSnapshot(q,s=>{M[k]=new Map(s.docs.map(d=>[d.id,propre(d.data(),1)]));vu.add(k);D[c]=new Map(M.flatMap(m=>[...m]));if(vu.size===qs.length)CHARGE[c]=true;plan()},e=>{console.warn('nuage : écoute',c,e.code);vu.add(k);if(vu.size===qs.length)CHARGE[c]=true;plan()}))})};
  const un=(c,i)=>{const k=c+'/'+i;if(vus.has(k))return;vus.add(k);subs.push(F.onSnapshot(R(c,i),s=>{(D[c]=D[c]||new Map);s.exists()?D[c].set(i,propre(s.data(),1)):D[c].delete(i);if(i===U)CHARGE[c]=true;plan()},()=>{if(i===U)CHARGE[c]=true}))};
  O.ecoute=async()=>{O.stop();O.actif=true;const C=c=>F.collection(db,c),W=F.where,q=F.query;await O.estChef();if(!ses||ses.uid!==U)return;if(st.users[U]){st.users[U].admin=O.chef||undefined}
    O.roles=[...new Set([...(((await lis('profils',U).catch(()=>0))||{})['r_'+APP]||[]),moiRole()])];if(!ses||ses.uid!==U)return;
    connu={profils:{},prives:{},etats:{},codes:{},...(O.chef?{}:{mails:{}})};const v=st.users[U];if(v&&v.code&&await lis('codes',v.code).catch(()=>0))connu.codes[v.code]=cle({u:U});
    un('verifs',U);suis('liens',q(C('liens'),W('k','array-contains',U)));suis('msgs',q(C('msgs'),W('part','array-contains',U)));
    if(O.chef){suis('prives',C('prives'));suis('profils',C('profils'));suis('verifs',C('verifs'));suis('listes',C('listes'));suis('mails',C('mails'))}
    if(AL){suis('config',C('config'));suis('annonces',C('annonces'));if(O.chef){suis('cands',C('cands'));suis('equipes',C('equipes'))}else{suis('cands',q(C('cands'),W('part','array-contains',U)),q(C('cands'),W('own','==',U)));suis('equipes',q(C('equipes'),W('part','array-contains',U)))}}
    else{if(O.chef){suis('logements',C('logements'));suis('dossiers',C('dossiers'));suis('groupes',C('groupes'));suis('adresses',C('adresses'))}else{suis('logements',q(C('logements'),W('vis','==',true)),q(C('logements'),W('own','==',U)),q(C('logements'),W('by','==',U)));suis('dossiers',q(C('dossiers'),W('part','array-contains',U)),q(C('dossiers'),W('own','==',U)));suis('groupes',q(C('groupes'),W('part','array-contains',U)));suis('adresses',q(C('adresses'),W('lu','array-contains',U)))}suis('questions',C('questions'))}
    suis('notifs',q(C('notifs'),W('a','==',U)));
    ((st.users[U]||{}).bloc||[]).forEach(u=>O.barre(u,true));O.pousse();if(moiRole()===ROLE_E&&!O.chef)O.reclame().then(ok=>{if(ok){(st.notes=st.notes||[]).push('Ton inscription est validée');plan()}});if(moiRole()==='giver')O.reclame()};
  O.stop=()=>{O.actif=false;subs.forEach(f=>f());subs=[];vus.clear();clearTimeout(t);connu={};for(const c in D)delete D[c];for(const c in CHARGE)delete CHARGE[c]};

  /* les personnes dont on a besoin : amis, interlocuteurs, candidats, propriétaires */
  const gens_=()=>{const S=new Set;const a=k=>k&&k!==U&&S.add(k);docs('liens').forEach(l=>l.k.forEach(a));docs('msgs').forEach(m=>m.part.forEach(a));docs('cands').forEach(c=>c.part.forEach(a));docs('equipes').forEach(c=>c.part.forEach(a));docs('annonces').forEach(c=>a(c.own));docs('logements').forEach(c=>{a(c.own);a(c.by)});docs('dossiers').forEach(c=>c.part.forEach(a));docs('groupes').forEach(c=>c.part.forEach(a));docs('questions').forEach(c=>a(c.f));return S};
  const profils_=()=>{docs('profils').forEach(p=>{if(p.i===U)return;const v=O.chef&&D.prives&&D.prives.get(p.i),w=v&&P(v.j);st.users[p.i]={...(st.users[p.i]||{}),first:p.first,last:w?w.last:p.ini,photo:p.photo||undefined,cls:p.cls||(st.users[p.i]||{}).cls||'',...(w?{birth:w.birth,school:w.school}:{})};
      const r=p['r_'+APP]||[];if(AL){const a=AUT[`u.${p.i}.student`];if(r.includes('student')||a)AUT[`u.${p.i}.student`]={out:{},me:{cls:p.cls,school:'',city:'',exp:[],past:[]},...(a||{}),apps:Object.fromEntries(Array.from({length:p.n||0},(_,k)=>['_'+k,'ok']))};if(p.pro)AUT[`u.${p.i}.pro`]={pro:{...p.pro,name:''}}}
      else r.forEach(x=>AUT[`u.${p.i}.${x}`]=AUT[`u.${p.i}.${x}`]||(x==='seeker'?{...blank.seeker()}:{}))});
    if(O.chef&&CHARGE.profils)for(const u in st.users)if(u!==U&&!D.profils.has(u))delete st.users[u]};

  /* chez l'administrateur : ceux qui se sont inscrits avant l'arrivée de la liste sont validés tout seuls, sauf si l'identité sert déjà */
  const VUE=new Set,meme=(a,b)=>mots(a.last+' '+a.first).join()===mots(b.last+' '+b.first).join()&&a.birth===b.birth;
  function autoValide(){if(!O.chef||!CHARGE.verifs||!CHARGE.prives||!CHARGE.profils||!CHARGE.listes)return;const a=annee(),e=st.eleves,n=annuaire().length;if(!n)return;for(const u in st.users){const x=st.users[u];if(u===U||e.ok[u]===a||e.no[u]===a||!x.birth)continue;const k=[u,x.last,x.first,x.birth,n].join('|');if(VUE.has(k))continue;VUE.add(k);if(trouve(x).ok&&!Object.keys(st.users).some(o=>o!==u&&e.ok[o]===a&&meme(st.users[o],x))){e.ok[u]=a;O.dis('u:'+u,'Ton inscription est validée')}}}
  function recois(){if(!O.actif||!ses||ses.uid!==U)return;pousse();if(!O.chef){gens_().forEach(u=>{un('profils',u);if(!AL&&docs('dossiers').some(d=>d.part.includes(u)||0))un('verifs',u)});if(!AL)amis().forEach(k=>un('verifs',id(k)))}
    profils_();
    for(const c in E)if(E[c].unpack&&CHARGE[c]){E[c].unpack();if(connu[c]===undefined)connu[c]={}}
    /* ce qui vient d'arriver est connu : on ne le renvoie pas */for(const c in E)if(E[c].unpack&&CHARGE[c]){const n=E[c].pack();connu[c]=Object.fromEntries(Object.entries(n).map(([i,v])=>[i,cle(v)]))}
    /* seule l'adresse suit : quand le propriétaire ou la personne choisie change, ceux qui peuvent la lire changent aussi */if(!AL&&CHARGE.adresses){const n=E.adresses.pack();connu.adresses={};for(const i in n){const d=D.adresses.get(i);if(d&&cle(d.lu)===cle(n[i].lu))connu.adresses[i]=cle(n[i])}}if(!AL&&connu.codes_log===undefined)connu.codes_log={};
    if(O.chef&&st.users[U])st.users[U].admin=true;docs('notifs').forEach(n=>{F.deleteDoc(R('notifs',n.i)).catch(()=>{});D.notifs.delete(n.i);if(!n.app||n.app===APP)(st.notes=st.notes||[]).push(n.t)});
    autoValide();try{AL?suiteAlca():suiteItok()}catch(e){console.error('nuage : suite',e)}
    save();sale=true;peint();document.dispatchEvent(new Event('nuage'));document.dispatchEvent(new Event('amis'))}
  /* l'écran ne se redessine que lorsqu'aucune fiche n'est ouverte */
  const peint=()=>{if(!sale||!TB||!ses)return;avatar();badge();if(typeof pastilles==='function')pastilles();if(K.sheets.some(s=>!s.dead)||$('.moment')||(deck_()&&deck_().busy))return;sale=false;if(AL){if(deck){deck.sync(deck.cur,true);deck.cards.forEach(c=>{const j=pool().find(x=>x.id===c.j.id);if(j&&c.v!==(c.v=J([j.title,j.pay,j.s,j.e,j.n,j.iso])))c.el.innerHTML=deck.html(j)})}else TB.refresh();consSync()}else{if(road)road.sync();TB.refresh();if(typeof consSync==='function')consSync()}if(O.news)O.news()};
  const deck_=()=>typeof deck!=='undefined'?deck:null;setInterval(()=>sale&&peint(),500);O.peint=()=>{sale=true;peint()};

  /* ---------- Conséquences : chacun déduit son propre état des documents partagés ---------- */
  const dis=t=>(st.notes=st.notes||[]).push(t);
  function suiteAlca(){const me=K_();
    if(st.role==='student'){if(!CHARGE.annonces||!CHARGE.cands)return;const mien={};st.ads.forEach(a=>(a.cand||[]).forEach(c=>(c.members||[c]).forEach(m=>{if(m.k===me)mien[a.id]=m})));const S=st.sui=st.sui||{};
      for(const i in mien){const ok=mien[i].ok,a=adOf(i);if(a&&fini(a)){if(ok!==(st.apps[i]==='ok'))suisAbsence(st,a,ok);continue}if(ok&&st.apps[i]!=='ok'){const n=validateIn(st,i,me);st.news=[+i,n]}else if(!ok&&!['sent','ok'].includes(st.apps[i])){st.apps[i]='sent';delete st.out[i]}}
      for(const i in st.apps){const a=adOf(i);if(!a){if((st.done||[]).some(x=>x.id==i)){delete st.apps[i];continue}if(['sent','ok'].includes(st.apps[i])&&S[i]&&S[i].f>Date.now())dis('Annonce supprimée : '+S[i].t);delete st.apps[i];delete S[i]}
        else{if(!mien[i]&&['sent','ok'].includes(st.apps[i])&&!fini(a)&&!enCours){st.apps[i]='like'}if(S[i]&&a.pay>S[i].p&&st.apps[i]!=='like')dis(`${a.title} : ${a.pay} € / h`);S[i]={t:a.title,p:a.pay,f:dateOf(a).getTime()+a.e*6e4}}}
      for(const i in st.out)if(!adOf(i))delete st.out[i];
      if(CHARGE.equipes)st.invites=Object.values(st.teams).filter(t=>!t.sent&&t.seats.some(s=>s.k===me&&s.s==='wait')).map(t=>t.id)}
    else if(CHARGE.cands&&CHARGE.annonces){const V=st.okv||{},N={};st.ads.filter(a=>a.own===U).forEach(a=>flat(a).forEach(m=>{if(m.ok)N[a.id+'|'+m.k]=[person(m.k).name,a.title]}));for(const k in V)if(!N[k]&&adOf(k.split('|')[0])&&!fini(adOf(k.split('|')[0])))dis(`${V[k][0]} n’est plus disponible : ${V[k][1]}`);st.okv=N}}
  function suiteItok(){const me=K_();if(!CHARGE.logements)return;const S=st.sui=st.sui||{},nom=h=>h.type+', '+h.zone;
    if(st.role==='seeker'){if(!CHARGE.dossiers||!CHARGE.groupes)return;const D_=new Set(st.doss.filter(d=>d.k===me||(d.m||[]).includes(me)).map(d=>d.h));
      D_.forEach(h=>{if(!home(h))return;if(st.saved[h]!=='sent'){if(st.saved[h]&&st.doss.some(d=>d.h===h&&d.k!==me))dis('Dossier commun envoyé : '+nom(home(h)));st.saved[h]='sent';st.out=st.out.filter(i=>i!==h)}});
      for(const i in st.saved){const h=home(i);if(!h){if(S[i]&&st.saved[i]==='sent')dis('Logement retiré : '+S[i].t);delete st.saved[i];delete S[i];continue}if(h.sim)continue;if(st.saved[i]==='sent'&&!D_.has(h.id)&&!h.pick&&!enCours)st.saved[i]='match';if(S[i]&&S[i].sd&&!h.sd)dis(`${nom(h)} : libre le ${dt(h.date)}`);S[i]={t:nom(h),sd:!!h.sd};
        if(aMoi(h)&&st.gagne!==h.id){st.gagne=h.id;st.news=h.id}}
      st.out=st.out.filter(home);const G=st.sg||{},N={};grps().forEach(g=>{const h=home(g.h);if(!h)return;const o=gens(g).filter(k=>k===g.host||g.m.some(x=>x.k===k&&x.ok));N[g.id]={h:nom(h),o,g:gens(g),host:g.host,noms:Object.fromEntries(gens(g).map(k=>[k,person(k).first]))};const v=G[g.id];if(v){o.filter(k=>k!==me&&!v.o.includes(k)).forEach(k=>dis(`${person(k).first} est d’accord : ${nom(h)}`));v.g.filter(k=>k!==me&&!gens(g).includes(k)).forEach(k=>dis(v.o.includes(k)?`${v.noms[k]} ne loue plus avec toi : ${nom(h)}`:`${v.noms[k]} ne peut pas louer avec toi : ${nom(h)}`))}});
      for(const i in G)if(!N[i]&&G[i].host!==me&&G[i].o.includes(me)&&!enCours)dis(`${G[i].noms[G[i].host]} a retiré le dossier commun : ${G[i].h}`);st.sg=N}
    else if(st.role==='giver'){st.homes.filter(h=>h.by===me).forEach(h=>{const v=S[h.id];if(v){if(!v.own&&h.own)dis(`Le propriétaire est d’accord : ${nom(h)}, est en ligne`);if(!v.ref&&h.refus)dis(`Le propriétaire n’est pas d’accord pour ${nom(h)}`)}S[h.id]={own:!!h.own,ref:!!h.refus}})}}

  /* ---------- Recherches ponctuelles ---------- */
  O.parCode=async c=>{const d=await lis('codes',c);if(!d)return null;const p=await lis('profils',d.u);if(p){(D.profils=D.profils||new Map).set(d.u,p);profils_()}return'u:'+d.u};
  O.logementParCode=async c=>{const d=await lis('codes_log',c),x=d&&P(d.j);if(!x)return null;let h=st.homes.find(h=>h.id===x.id);if(h)return h;st.users[d.by]={...(st.users[d.by]||{}),...x.qui};h={...x,own:null,by:'u:'+d.by};delete h.qui;return h};
  O.repond=(h)=>{h._rep=1;if(!st.homes.includes(h))st.homes.push(h)};
  O.dis=(k,t)=>{if(id(k)===U)return;if(O.chef)F.setDoc(R('notifs',O.nid()+'_'+id(k).slice(0,6)),{a:id(k),app:APP,t}).catch(()=>{})};
  /* bloquer : le serveur refuse alors ses messages et ses demandes */
  O.barre=(u,on)=>{const r=R('blocs',U+'_'+u);(on?F.setDoc(r,{a:U,b:u}):F.deleteDoc(r)).catch(e=>console.warn('nuage : blocage',e.code))};
  /* suppression : mes données d'abord, mon compte ensuite */
  O.efface=async pw=>{const u=auth.currentUser;await F.reauthenticateWithCredential(u,F.EmailAuthProvider.credential(u.email,pw));O.stop();const T=[],q=(c,...w)=>F.getDocs(F.query(F.collection(db,c),F.where(...w))).then(s=>s.docs.map(d=>d.ref)).catch(()=>[]);
    for(const[c,...w]of[['liens','k','array-contains',U],['annonces','own','==',U],['cands','host','==',U],['equipes','host','==',U],['logements','own','==',U],['logements','by','==',U],['adresses','lu','array-contains',U],['dossiers','u','==',U],['groupes','host','==',U],['questions','f','==',U],['blocs','a','==',U],['pris','u','==',U]])T.push(...await q(c,...(c==='cands'||c==='equipes'||c==='groupes'?['part','array-contains',U]:c==='dossiers'?['part','array-contains',U]:w)));
    /* mes messages, dans les deux applis */const ms=await F.getDocs(F.query(F.collection(db,'msgs'),F.where('part','array-contains',U))).then(s=>s.docs.filter(d=>d.data().f.slice(2)===U).map(d=>d.ref)).catch(()=>[]);T.push(...ms);
    const p=await lis('prives',U),code=p&&(P(p.j)||{}).code;await Promise.all(T.map(r=>F.deleteDoc(r).catch(()=>{})));for(const r of['alca_student','alca_pro','pass_seeker','pass_giver','pass_owner'])await F.deleteDoc(R('etats',U,'r',r)).catch(()=>{});if(code)await F.deleteDoc(R('codes',code)).catch(()=>{});await F.deleteDoc(R('verifs',U)).catch(()=>{});await F.deleteDoc(R('prives',U)).catch(()=>{});await F.deleteDoc(R('profils',U)).catch(()=>{});await F.deleteUser(u);vide();U=null};
  O.bloque=async u=>{await F.setDoc(R('bloques',u),{d:Date.now()});for(const c of['profils','prives','verifs'])await F.deleteDoc(R(c,u)).catch(()=>{});for(const[c,ch]of[['annonces','own'],['logements','own'],['cands','host'],['dossiers','u']])(await F.getDocs(F.query(F.collection(db,c),F.where(ch,'==',u)))).docs.forEach(d=>F.deleteDoc(d.ref).catch(()=>{}))};
  O._={D,E,CHARGE,connu:()=>connu,R:()=>R,F:()=>F,db:()=>db};
  return O})();
