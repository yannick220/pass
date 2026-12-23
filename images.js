/* Visuels 3D calculés à l'avance (dossier img). Le téléphone lit des images : aucun calcul 3D ici.
   data-a : boucle animée, chargée seulement quand le visuel est ouvert à l'écran. data-n : version de nuit. */
(()=>{const H=document.documentElement,nuit=()=>H.dataset.theme==='dark',SC='.tk,.hero,.next,.login,.dish,.v3';
const vit=i=>{const o=i.closest('.tk,.next,.login');return !K.calm()&&!i.closest('.flou')&&(!o||o.classList.contains('open'))};
const nom=(i,a)=>{let n=a?i.dataset.a:(i.dataset.f||i.dataset.a);if(i.hasAttribute('data-n')&&nuit())n+='-nuit';return 'img/'+n+(a||i.dataset.f?'':'-fixe')+'.webp'};
const joue=i=>{const v=i.hasAttribute('data-a')&&i.isConnected&&vit(i),u=nom(i,v);if(i._u===u)return;i._u=u;if(!v){if(i.getAttribute('src')!==u)i.src=u;return}
  /* l'image fixe reste affichée tant que la boucle n'est pas prête */const p=new Image();p.decoding='async';p.onload=()=>{if(i._u===u)i.src=u};p.src=u};
const jn=i=>{const u=`img/${i.dataset.s}${nuit()?'-nuit':''}-fixe.webp`;if(i.getAttribute('src')!==u)i.src=u};
const tout=r=>{if(r.nodeType!==1)return;if(r.matches('img[data-a],img[data-f]'))joue(r);r.querySelectorAll('img[data-a],img[data-f]').forEach(joue);r.querySelectorAll('img[data-s]').forEach(jn)};
K.fixe=n=>`<img alt="" draggable="false" decoding="async" data-s="${n}" src="img/${n}${nuit()?'-nuit':''}-fixe.webp">`;
K.img=(f,{a='',n=false,c=''}={})=>`<img class="${c}" alt="" draggable="false" decoding="async" src="img/${f}${n&&nuit()?'-nuit':''}${a?'-fixe':''}.webp" ${a?`data-a="${a}"`:`data-f="${f}"`}${n?' data-n':''}>`;
new MutationObserver(L=>L.forEach(m=>m.type==='childList'?m.addedNodes.forEach(tout):m.target.matches(SC)&&tout(m.target))).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
K.vues=()=>tout(document.body);
new MutationObserver(()=>tout(document.body)).observe(H,{attributes:true,attributeFilter:['data-theme']});
/* un toucher fait rebondir l'objet */
addEventListener('pointerdown',e=>{const v=e.target.closest&&e.target.closest('.v3,.hero,.sc'),i=v&&(v.querySelector('.v3i')||v.querySelector('.rmi'));if(!i||K.calm())return;i.animate([{transform:'none'},{transform:'scale(1.05,.92)'},{transform:'scale(.97,1.04)'},{transform:'scale(1.012,.988)'},{transform:'none'}],{duration:620,easing:'ease-out'})},{passive:true})})();
