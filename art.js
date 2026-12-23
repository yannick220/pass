const {$,$$,esc,store,calm,clamp,Spring,POP,SOFT,from,gulp,shake,roll,snd,buzz,rect,sheet,icon,toast,burst,ring,fly,moment,confirm}=K;
/* Illustrations de itok : portes, pièces, clés, maison */
const DC=[['#2F67F6','#1E4BC4'],['#FFB82E','#E09408'],['#FF6F51','#DB4E31'],['#12A983','#0B8465'],['#8B5CF6','#6B3FD4']];
const dc=h=>DC[(h.id-1)%DC.length];
/* La pièce : des meubles en images, posés selon les équipements. u = une unité de décor */
const IT=(n,x,y,w,s=1)=>`<span class="it" style="--x:${x};--y:${y};--w:${(w*s).toFixed(3)}">${K.img(n,{a:n,n:true})}</span>`;
const room=(h,porte)=>{const t=h.tags.join(' ').toLowerCase(),has=x=>t.includes(x),co=has('colocation'),li=has('lave-linge'),ba=has('balcon'),ve=has('vélo');
  const F=(x,y,s)=>`<span class="it mid" style="--x:${x};--y:${y};--w:${(3.1*s).toFixed(3)}">${K.fixe('fenetre')}</span>`;
  const L=`<span class="it" style="--x:${porte?1.5:3.1};--y:${porte?0:.12};--w:${porte?3.9:4.5}"><i class="glow"></i>${K.fixe('lampe')}</span>`;
  const P=porte?[F(-.35,4,.9),L,co?IT('table',-.35,0,3.4,.92):IT('lit',-.35,0,4.4,.84),li?IT('linge',1.3,-.3,2.7,.7):ba?IT('plante',1.4,-.3,2.7,.72):ve?IT('velo',.3,-.35,3.4,.72):'']
    :[F(-1.35,2.95,.96),L,ve&&li?IT('velo',1.35,2.15,3.4,.55):'',co?IT('table',-1.5,0,3.4,1.12):IT('lit',-1.45,0,4.4,1.06),li?IT('linge',1.65,-.05,2.7,1):'',ba?IT('plante',1.75,-.12,2.7,1.08):'',ve&&!li?IT('velo',ba?.6:1.3,-.15,3.4,1):''];
  return `<span class="room ${porte?'pt':''}" style="${css(h)}" aria-hidden="true">${porte?'':'<i class="mur"></i><i class="sol"></i>'}<span class="rmi">${P.join('')}</span></span>`};
const keySvg=(c,s='')=>`<span class="key3" aria-hidden="true">${K.img('cle'+(c==='#fff'?'ffffff':c.slice(1).toLowerCase()),{})}${s!==''?`<b class="${String(s).length>2?'p':''}">${s}</b>`:''}</span>`;
/* Maison du passeport : une fenêtre par rubrique, allumée quand elle est remplie */
const WIN=[[25.93, 36.8, 14.17, 13.37], [42.43, 36.97, 14.36, 13.37], [59.32, 37.15, 14.56, 13.55], [25.93, 54.69, 14.17, 13.37], [42.43, 55.04, 14.36, 13.37], [59.32, 55.38, 14.56, 13.37]];
const house=on=>`<span class="house">${K.img('maison0',{n:true})}${WIN.map(([x,y,w,h],i)=>`<i class="win ${on[i]?'on':''}" data-w="${i}" style="--i:${i};left:${x}%;top:${y}%;width:${w}%;height:${h}%">${on[i]?`<span style="width:${(1e4/w).toFixed(2)}%;height:${(1e4/h).toFixed(2)}%;left:${(-x*100/w).toFixed(2)}%;top:${(-y*100/h).toFixed(2)}%">${K.img('maison1',{n:true})}</span>`:''}</i>`).join('')}<i class="smk"></i><i class="smk s2"></i></span>`;
const BITS=['<circle cx="8" cy="8" r="6.500"/><path d="M11 13.500l2.500-2.500 9 9-2.500 2.500-2-2-1.800 1.800-2.200-2.200 1.800-1.800z"/>','<path d="M6 22V10a6 6 0 0 1 12 0v12z"/>','<path d="M3 12L12 3.500 21 12v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'];
