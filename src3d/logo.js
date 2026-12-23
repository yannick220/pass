import {THREE,go,stage3,arch,puff,clay,add,ball,G,actors} from './moteur.js';
window.LOGO3=async(size,open,o={})=>{if(!window._ok){await go();window._ok=true}
  const R=window.G3.R;R.setSize(size,size,false);R.setScissorTest(false);R.setViewport(0,0,size,size);
  if(!window._sc){const s=stage3({floor:false,k:1,q:3.4});s.environmentIntensity=.62;s.key.intensity=2.3;s.key.shadow.mapSize.set(2048,2048);s.key.shadow.radius=9;const g=G();s.add(g);
    const W=2.5,H=3.05,t=.36,hole=arch(W-2*t,H-t*1.72,.2,THREE.Path,t*.72);
    const white=new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.34,clearcoat:.7,clearcoatRoughness:.2,envMapIntensity:.55}),leafM=new THREE.MeshPhysicalMaterial({color:'#A9C6FF',roughness:.36,clearcoat:.7,clearcoatRoughness:.2,envMapIntensity:.5}),sun=new THREE.MeshBasicMaterial({color:'#FFC233',toneMapped:false}),gold=new THREE.MeshPhysicalMaterial({color:'#FFB21E',roughness:.2,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.8});
    add(g,puff(arch(W,H,.42),.62,.17,hole),white,0,0,-.31);
    add(g,puff(arch(W-.5,H-.4,.3,THREE.Shape,.12),.12,.05),sun,0,.06,-.42,{cast:false});
    const hinge=G();g.add(hinge);hinge.position.set(-(W/2-t)+.03,0,.02);const lw=W-2*t-.07,leaf=add(hinge,puff(arch(lw,H-t*1.72-.07,.18,THREE.Shape,t*.72+.02),.22,.07),leafM,lw/2,0,-.08);const kn=add(hinge,ball(.17),gold,lw-.3,1.28,.27);add(hinge,ball(.1),gold,lw-.3,1.28,.14);
    const L=new THREE.PointLight('#FFC44D',0,6);L.position.set(.1,1.3,.1);g.add(L);g.position.y=-H/2;window._sc={s,g,hinge,L}}
  const{s,g,hinge,L}=window._sc;hinge.rotation.y=-open*1.12;L.intensity=open*4;g.rotation.set(0,0,0);const p=new THREE.Group();g.parent.remove(g);p.add(g);s.add(p);p.rotation.set(.06,(o.ry??-.34),0);
  const c=new THREE.PerspectiveCamera(24,1,.1,60);c.position.set(0,.1,o.z||9.6);c.lookAt(0,0,0);R.setClearColor(0,0);R.clear();R.render(s,c);s.remove(p);s.add(g);return R.domElement.toDataURL('image/png')};
