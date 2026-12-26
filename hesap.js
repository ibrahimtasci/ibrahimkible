/* ---- Hesaplar (haritadan ve internetten bağımsız) ---- */
const KABE=[21.422487,39.826206], rad=d=>d*Math.PI/180, deg=r=>r*180/Math.PI, mod=(a,n)=>((a%n)+n)%n, fark180=a=>mod(a+180,360)-180;

function aciHesapla(a,b){ // büyük daire başlangıç açısı, gerçek kuzeyden
  const f1=rad(a[0]),f2=rad(b[0]),dl=rad(b[1]-a[1]);
  return mod(deg(Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))),360);
}
function mesafeHesapla(a,b){
  const f1=rad(a[0]),f2=rad(b[0]),h=Math.sin((f2-f1)/2)**2+Math.cos(f1)*Math.cos(f2)*Math.sin(rad(b[1]-a[1])/2)**2;
  return 2*6371.0088*Math.asin(Math.min(1,Math.sqrt(h)));
}
function buyukDaire(a,b,n){
  const f1=rad(a[0]),l1=rad(a[1]),f2=rad(b[0]),l2=rad(b[1]),d=mesafeHesapla(a,b)/6371.0088;
  if(d<1e-9) return [a,b];
  const pts=[]; let on=null;
  for(let i=0;i<=n;i++){
    const t=i/n,A=Math.sin((1-t)*d)/Math.sin(d),B=Math.sin(t*d)/Math.sin(d);
    const x=A*Math.cos(f1)*Math.cos(l1)+B*Math.cos(f2)*Math.cos(l2),y=A*Math.cos(f1)*Math.sin(l1)+B*Math.cos(f2)*Math.sin(l2),z=A*Math.sin(f1)+B*Math.sin(f2);
    let lon=deg(Math.atan2(y,x)); if(on!==null) lon=on+fark180(lon-on);
    on=lon; pts.push([deg(Math.atan2(z,Math.hypot(x,y))),lon]);
  }
  return pts;
}

// Manyetik sapma: Dünya Manyetik Modeli WMM2025 (2030'a kadar geçerli)
const WMM={"g":[0,-29351.8,-1410.8,-2556.6,2951.1,1649.3,1361,-2404.1,1243.8,453.6,895,799.5,55.7,-281.1,12.1,-233.2,368.9,187.2,-138.7,-142,20.9,64.4,63.8,76.9,-115.7,-40.9,14.9,-60.7,79.5,-77,-8.8,59.3,15.8,2.5,-11.1,14.2,23.2,10.8,-17.5,2,-21.7,16.9,15,-16.8,0.9,4.6,7.8,3,-0.2,-2.5,-13.1,2.4,8.6,-8.7,-12.9,-1.3,-6.4,0.2,2,-1,-0.6,-0.9,1.5,0.9,-2.7,-3.9,2.9,-1.5,-2.5,2.4,-0.6,-0.1,-0.6,-0.1,1.1,-1,-0.2,2.6,-2,-0.2,0.3,1.2,-1.3,0.6,0.6,0.5,-0.1,-0.4,-0.2,-1.3,-0.7],"h":[0,0,4545.4,0,-3133.6,-815.1,0,-56.6,237.5,-549.5,0,278.6,-133.9,212,-375.6,0,45.4,220.2,-122.9,43,106.1,0,-18.4,16.8,48.8,-59.8,10.9,72.7,0,-48.9,-14.4,-1,23.4,-7.4,-25.1,-2.3,0,7.1,-12.6,11.4,-9.7,12.7,0.7,-5.2,3.9,0,-24.8,12.2,8.3,-3.3,-5.2,7.2,-0.6,0.8,10,0,3.3,0,2.4,5.3,-9.1,0.4,-4.2,-3.8,0.9,-9.1,0,0,2.9,-0.6,0.2,0.5,-0.3,-1.2,-1.7,-2.9,-1.8,-2.3,0,-1.3,0.7,1,-1.4,0,0.6,-0.1,0.8,0.1,-1,0.1,0.2],"gt":[0,12,9.7,-11.6,-5.2,-8,-1.3,-4.2,0.4,-15.6,-1.6,-2.4,-6,5.6,-7,0.6,1.4,0,0.6,2.2,0.9,-0.2,-0.4,0.9,1.2,-0.9,0.3,0.9,0,-0.1,-0.1,0.5,-0.1,-0.8,-0.8,0.8,-0.1,0.2,0,0.5,-0.1,0.3,0.2,0,0.2,0,-0.1,0.1,0.3,-0.3,0,0.3,-0.1,0.1,-0.1,0.1,0,0.1,0.1,0,-0.3,0,-0.1,-0.1,0,0,0,0,0,0,0,-0.1,0,0,-0.1,-0.1,-0.1,-0.1,0,0,0,0,0,0,0.1,0,0,0,-0.1,0,-0.1],"ht":[0,0,-21.5,0,-27.7,-12.1,0,4,-0.3,-4.1,0,-1.1,4.1,1.6,-4.4,0,-0.5,2.2,0.4,1.7,1.9,0,0.3,-1.6,-0.4,0.9,0.7,0.9,0,0.6,0.5,-0.8,0,-1,0.6,-0.2,0,-0.2,0.5,-0.4,0.4,-0.5,-0.6,0.3,0.2,0,-0.3,0.3,-0.3,0.3,0.2,-0.1,-0.2,0.4,0.1,0,0,0,-0.2,0.1,-0.1,0.1,0,-0.1,0.2,0,0,0,0.1,0,0.1,0,0,0.1,0,0,0,0,0,0,0,-0.1,0.1,0,0,0,0,0,0,0,-0.1]};
function manyetikSapma(lat,lon,tarih){
  const dt=(+tarih-Date.UTC(2025,0,1))/31557600000,f=rad(lat),l=rad(lon),a=6378.137,b=6356.7523142;
  const N=a*a/Math.hypot(a*Math.cos(f),b*Math.sin(f)),p=N*Math.cos(f),q=N*(b*b)/(a*a)*Math.sin(f),r=Math.hypot(p,q),fg=Math.atan2(q,p);
  const c=Math.sin(fg),s=Math.max(1e-6,Math.cos(fg)),P=[[1]],D=[[0]];
  let X=0,Y=0,Z=0;
  for(let n=1,i=1;n<=12;n++){
    P[n]=[];D[n]=[];
    const k=(6371.2/r)**(n+2);
    for(let m=0;m<=n;m++,i++){
      if(m===n){ const w=n===1?1:Math.sqrt((2*n-1)/(2*n)); P[n][n]=w*s*P[n-1][n-1]; D[n][n]=w*(s*D[n-1][n-1]+c*P[n-1][n-1]); }
      else{ const w=Math.sqrt(n*n-m*m),u=Math.sqrt((n-1)**2-m*m),p2=m<=n-2?P[n-2][m]:0,d2=m<=n-2?D[n-2][m]:0;
        P[n][m]=((2*n-1)*c*P[n-1][m]-u*p2)/w; D[n][m]=((2*n-1)*(c*D[n-1][m]-s*P[n-1][m])-u*d2)/w; }
      const g=WMM.g[i]+dt*WMM.gt[i],h=WMM.h[i]+dt*WMM.ht[i],C=Math.cos(m*l),S=Math.sin(m*l);
      X+=k*(g*C+h*S)*D[n][m]; Y+=k*m*(g*S-h*C)*P[n][m]/s; Z-=k*(n+1)*(g*C+h*S)*P[n][m];
    }
  }
  const e=fg-f; return deg(Math.atan2(Y,X*Math.cos(e)-Z*Math.sin(e)));
}

// Güneşin konumu (açıklık, saat açısı, yükseklik, azimut)
function gunes(ms,lat,lon){
  const d=ms/864e5-10957.5,g=rad(357.529+.98560028*d),L=rad(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g)),e=rad(23.439-3.6e-7*d);
  const dec=Math.asin(Math.sin(e)*Math.sin(L)),ra=deg(Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)));
  const H=fark180(280.46061837+360.98564736629*d+lon-ra),h=rad(H),f=rad(lat);
  return {dec,H,alt:deg(Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(h))),
    az:mod(deg(Math.atan2(Math.sin(h),Math.cos(h)*Math.sin(f)-Math.tan(dec)*Math.cos(f)))+180,360)};
}
const SAAT=36e5/15.0410686;
function gunVakitleri(gun,lat,lon){
  const f=rad(lat); let ogle=Date.UTC(gun.getFullYear(),gun.getMonth(),gun.getDate(),12)-lon/15*36e5;
  for(let i=0;i<4;i++) ogle-=gunes(ogle,lat,lon).H*SAAT;
  const an=(alt,yon)=>{ let t=ogle;
    for(let i=0;i<6;i++){ const g=gunes(t,lat,lon),a=typeof alt==='function'?alt(g.dec):alt,c=(Math.sin(rad(a))-Math.sin(f)*Math.sin(g.dec))/(Math.cos(f)*Math.cos(g.dec));
      if(Math.abs(c)>1) return NaN; t+=fark180(yon*deg(Math.acos(c))-g.H)*SAAT; } return t; };
  const dogus=an(-.8333,-1),batis=an(-.8333,1);
  if(isNaN(dogus)||isNaN(batis)) return null;
  const yari=(864e5-(batis-dogus))/2; // yüksek enlemde gece yarısı sınırı
  let imsak=an(-18,-1),yatsi=an(-17,1);
  if(!(imsak>dogus-yari)) imsak=dogus-yari;
  if(!(yatsi<batis+yari)) yatsi=batis+yari;
  const ikindi=an(dec=>deg(Math.atan(1/(1+Math.tan(Math.abs(f-dec))))),1),dk=6e4;
  return {dogus,batis,liste:[['İmsak',imsak],['Güneş',dogus-7*dk],['Öğle',ogle+5*dk],['İkindi',ikindi+4*dk],['Akşam',batis+7*dk],['Yatsı',yatsi]]};
}
// Güneşin kıble yönünde (0) ve tam arkasında (180) olduğu anlar
function kibleSaatleri(v,lat,lon,kible){
  const out=[];
  for(const ek of [0,180]){ let on=null;
    for(let t=v.dogus;t<=v.batis;t+=6e4){ const x=fark180(gunes(t,lat,lon).az-kible-ek);
      if(on!==null&&Math.abs(x)<90&&Math.abs(on)<90&&(on<0)!==(x<0)) out.push({t:t-6e4*Math.abs(x)/(Math.abs(x)+Math.abs(on)),arka:ek===180,alt:gunes(t,lat,lon).alt});
      on=x; } }
  return out.sort((a,b)=>a.t-b.t);
}
