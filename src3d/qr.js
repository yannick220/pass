/* QR codes : dessin et lecture, chargés seulement quand on en a besoin */
import qrcode from 'qrcode-generator';import jsQR from 'jsqr';
window.QR={svg(t){const q=qrcode(0,'M');q.addData(t);q.make();const n=q.getModuleCount();let d='';const eye=(r,c)=>(r<7&&c<7)||(r<7&&c>=n-7)||(r>=n-7&&c<7);for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c)&&!eye(r,c))d+=`<circle cx="${c+.5}" cy="${r+.5}" r=".46"/>`;
  const E=(x,y)=>`<rect x="${x+.5}" y="${y+.5}" width="6" height="6" rx="2.200" fill="none" stroke="#1D1114"/><rect x="${x+2}" y="${y+2}" width="3" height="3" rx="1.200"/>`;return `<svg viewBox="-1 -1 ${n+2} ${n+2}" fill="#1D1114" role="img" aria-label="QR code">${d}${E(0,0)}${E(n-7,0)}${E(0,n-7)}</svg>`},
  read(img){const r=jsQR(img.data,img.width,img.height,{inversionAttempts:'dontInvert'});return r&&r.data}};
