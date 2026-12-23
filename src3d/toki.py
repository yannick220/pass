import asyncio,sys,os,math
sys.argv=[sys.argv[0]]+sys.argv[1:]
src=open('alca.py').read().split('async def main')[0];exec(src)
F=25
MP={'lit':3.7,'table':3.14,'fenetre':0,'lampe':0,'linge':2.4,'plante':4.83,'velo':6.98}
async def main():
  test='test' in sys.argv;portes='portes' in sys.argv
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page();g.on('pageerror',lambda e:print('ERR',e));await g.goto('http://localhost:8123/rendu/toki.html');await g.wait_for_function('window.G3',timeout=60000)
    E=lambda f,*a:g.evaluate(f'(a)=>{f}(...a)',list(a))
    fix=[(f'{n}{"-nuit" if q else ""}-fixe','meuble',(n,1.0,320,q)) for n in MP for q in(False,True)]
    fix+=[(f'cadre{i}','porte',(i,'cadre',760)) for i in range(5)]+[(f'battant{i}','porte',(i,'battant',760)) for i in range(5)]+[('decor%d%s'%(i,'-nuit' if q else ''),'arbre',(i,q,360 if i<3 else 240)) for i in range(4) for q in(False,True)]
    fix+=[('maison%d%s'%(o,'-nuit' if q else ''),'maison',(o,q,760)) for o in(0,1) for q in(False,True)]
    COL=['#2F67F6','#FFB82E','#FF6F51','#12A983','#8B5CF6','#ffffff'];fix+=[('cle'+c[1:].lower(),'cle',(c if c!='#ffffff' else '#fff',460)) for c in COL]
    if test:
      sh=Image.new('RGBA',(8*170,6*170),(120,150,230,255))
      for i,(n,f,a) in enumerate(fix):
        x=im(await E(f,*a));x.thumbnail((168,168));sh.alpha_composite(x,((i%8)*170,(i//8)*170))
      sh.save('/tmp/planche2.png');return
    if portes:fix=[x for x in fix if x[0].startswith('battant')]
    for n,f,a in fix:im(await E(f,*a)).save(f'toki/{n}.webp',quality=86,method=6)
    for n,P in ({} if portes else MP).items():
      if not P:continue
      k=round(P*F)
      for q in(False,True):
        L=[im(await E('meuble',n,i/F,320,q)) for i in range(k+X)];O=boucle(L,k);s=n+('-nuit' if q else '');O[0].save(f'toki/{s}.webp',save_all=True,append_images=O[1:],duration=40,loop=0,quality=66,alpha_quality=70,method=4);print(s,k,os.path.getsize(f'toki/{s}.webp')//1024,flush=True)
asyncio.run(main())
