{
const $=i=>document.getElementById(i), saat=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
const YON=['kuzey','kuzeydoğu','doğu','güneydoğu','güney','güneybatı','batı','kuzeybatı'];
const depo={al(){try{const k=JSON.parse(localStorage.getItem('kible-konum'));return k&&isFinite(k[0])&&isFinite(k[1])?k:null}catch{return null}},koy(k){try{localStorage.setItem('kible-konum',JSON.stringify(k))}catch{}}};
let ben=null,kible=null,sapma=0,izId=null,odakla=true,map=null,kontrol,isaret,golge,cizgi,secimde=false,taslak=null,gpsVar=false;
const durum=t=>$('durum').textContent=t;

/* Harita */
if(window.L){
  map=L.map('map',{maxZoom:22,zoomControl:false,worldCopyJump:true}).setView([39,35],5);
  map.attributionControl.setPosition('topleft').setPrefix(false);
  L.control.zoom({position:'topright',zoomInTitle:'Yakınlaştır',zoomOutTitle:'Uzaklaştır'}).addTo(map);
  const E='https://server.arcgisonline.com/ArcGIS/rest/services/',z={maxZoom:22,maxNativeZoom:19},k=(y,a)=>L.tileLayer(E+y+'/MapServer/tile/{z}/{y}/{x}',{...z,attribution:a});
  const R=L.Browser.retina?1:0,uydu=()=>L.layerGroup([[17,0],[18,18-R],[19,19-R]].map(([n,m])=>L.tileLayer(E+'World_Imagery/MapServer/tile/{z}/{y}/{x}?blankTile=false',{minZoom:m,maxZoom:22+R,maxNativeZoom:n,detectRetina:true,attribution:'Uydu: Esri, Maxar, Earthstar Geographics'}))); // yakın görüntü yoksa alttaki seviye görünür
  kontrol=L.control.layers({'Uydu':L.layerGroup([uydu(),k('Reference/World_Boundaries_and_Places')]).addTo(map),'Uydu (yazısız)':uydu(),'Sokak haritası':L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{...z,attribution:'© OpenStreetMap'})},null,{position:'topright'}).addTo(map);
  L.marker(KABE,{icon:L.divIcon({className:'',html:'<div class="kabe"></div>',iconSize:[22,22]})}).addTo(map).bindTooltip('Kâbe');
  map.on('click',e=>secimde?map.panTo(e.latlng):elle(e.latlng)); map.on('move',onizle); map.on('dragstart',()=>panelAyarla(true));
}else $('map').textContent='';
function elle(ll){ gpsDurdur(); odakla=false; ll=ll.wrap(); konumAyarla(ll.lat,ll.lng,'Haritadan seçilen konum'); }
// Panelin örttüğü alanı hesaba katarak ortala
const bosluk=()=>({paddingTopLeft:[40,70],paddingBottomRight:[40,Math.min($('panel').offsetHeight,innerHeight*.6)+90]});
function ortala(z){ if(map&&ben) map.fitBounds(L.latLngBounds([ben,ben]),{...bosluk(),maxZoom:z}); }

function konumAyarla(lat,lon,kaynak){
  ben=[lat,lon]; kible=aciHesapla(ben,KABE); if(!gpsVar) sapma=manyetikSapma(lat,lon,new Date());
  const km=mesafeHesapla(ben,KABE);
  $('baslik').textContent='Kıble '+kible.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})+'° '+YON[Math.round(kible/45)%8];
  durum(kaynak+' · Kâbe '+(km<1?Math.round(km*1000)+' m':Math.round(km).toLocaleString('tr-TR')+' km'));
  if(map){
    const pts=buyukDaire(ben,KABE,Math.max(64,Math.min(512,Math.round(km/10))));
    if(cizgi){ golge.setLatLngs(pts); cizgi.setLatLngs(pts); isaret.setLatLng(ben); }
    else{
      golge=L.polyline(pts,{color:'#000',weight:7,opacity:.55,interactive:false}).addTo(map); cizgi=L.polyline(pts,{color:'#ffd84a',weight:3.5,interactive:false}).addTo(map);
      isaret=L.marker(ben,{icon:L.divIcon({className:'',html:'<div class="ben"></div>',iconSize:[20,20]}),draggable:true}).addTo(map).bindTooltip('Siz (sürükleyebilirsiniz)');
      isaret.on('dragend',()=>elle(isaret.getLatLng()));
    }
    if(odakla){ odakla=false; ortala(18); }
  }
  $('kIsaret').setAttribute('visibility','visible'); $('kIsaret').setAttribute('transform','rotate('+kible+')');
  depo.koy(ben); vakitCiz(); pusulaCiz();
}

/* İğneyle nokta seçme */
function onizle(){ if(!secimde) return; const m=map.getCenter().wrap(),n=[m.lat,m.lng],k=aciHesapla(n,KABE);
  $('secAci').textContent='Kıble '+k.toLocaleString('tr-TR',{minimumFractionDigits:1,maximumFractionDigits:1})+'° '+YON[Math.round(k/45)%8];
  taslak.setLatLngs(buyukDaire(n,KABE,128)); }
function secimAyarla(a){ secimde=a; $('secim').hidden=!a; $('nisan').toggleAttribute('hidden',!a); $('panel').hidden=a;
  if(a){ gpsDurdur(); taslak=L.polyline([],{color:'#fff',weight:3,dashArray:'8 8',interactive:false}).addTo(map); if(ben) map.setView(ben,map.getZoom(),{animate:false}); onizle(); }
  else if(taslak){ taslak.remove(); taslak=null; } }
$('bSec').onclick=()=>map?secimAyarla(true):durum('Harita yüklenemedi. İnternet bağlantınızı kontrol edin.');
$('secIptal').onclick=()=>{ secimAyarla(false); ortala(map.getZoom()); };
$('secTamam').onclick=()=>{ const m=map.getCenter(); secimAyarla(false); elle(m); ortala(map.getZoom()); };

/* Kayıtlı yerler (yalnızca bu telefonda) */
let yerler=[]; try{ const y=JSON.parse(localStorage.getItem('kible-yerler')); if(Array.isArray(y)) yerler=y.filter(x=>x&&typeof x.ad==='string'&&isFinite(x.lat)&&isFinite(x.lon)); }catch{}
function yerCiz(){ $('yerler').textContent=''; yerler.forEach((y,i)=>{ const s=document.createElement('div'),a=document.createElement('button'),x=document.createElement('button');
  a.textContent=y.ad; a.onclick=()=>{ gpsDurdur(); odakla=true; konumAyarla(y.lat,y.lon,y.ad); }; x.textContent='Sil'; x.setAttribute('aria-label',y.ad+' kaydını sil'); x.onclick=()=>{ yerler.splice(i,1); yerYaz(); }; s.append(a,x); $('yerler').append(s); }); }
function yerYaz(){ yerCiz(); try{ localStorage.setItem('kible-yerler',JSON.stringify(yerler)); return true; }catch{ return false; } }
$('kaydet').onsubmit=e=>{ e.preventDefault(); const ad=$('yerAd').value.trim(); if(!ben) return durum('Önce bir konum seçin.'); if(!ad) return $('yerAd').focus();
  yerler=yerler.filter(y=>y.ad!==ad); yerler.unshift({ad,lat:ben[0],lon:ben[1]}); durum(yerYaz()?ad+' kaydedildi.':'Bu tarayıcı kayda izin vermiyor.'); $('yerAd').value=''; $('yerAd').blur(); };
yerCiz();

function gpsDurdur(){ if(izId!==null) navigator.geolocation.clearWatch(izId); izId=null; }
function konumBul(){
  if(!navigator.geolocation) return durum('Bu tarayıcı konum vermiyor. Haritada yerinize dokunun.');
  durum('Konum alınıyor…'); gpsDurdur(); let ilk=true;
  izId=navigator.geolocation.watchPosition(p=>{ if(ilk){ odakla=true; ilk=false; } gpsVar=true; sapma=manyetikSapma(p.coords.latitude,p.coords.longitude,new Date()); konumAyarla(p.coords.latitude,p.coords.longitude,'GPS ±'+Math.round(p.coords.accuracy)+' m'); },
    e=>{ if(ilk) durum((e.code===1?'Konum izni verilmedi':'Konum alınamadı')+(ben?', son konum kullanılıyor.':'. Haritada yerinize dokunun ya da şehir arayın.')); },
    {enableHighAccuracy:true,maximumAge:5000,timeout:20000});
}
$('bKonum').onclick=konumBul;
$('bKabe').onclick=()=>map&&map.fitBounds(L.latLngBounds([KABE,KABE]),{...bosluk(),maxZoom:18});
$('bTum').onclick=()=>cizgi&&map.fitBounds(cizgi.getBounds(),bosluk());
$('bPaylas').onclick=async()=>{ const url=location.href.split('#')[0];
  try{ if(navigator.share) await navigator.share({title:'Kıble Bulucu',text:'Kıble Bulucu: İbrahim Taşcı tarafından yapılmıştır.',url}); else{ await navigator.clipboard.writeText('Kıble Bulucu: İbrahim Taşcı tarafından yapılmıştır. '+url); durum('Uygulama bağlantısı kopyalandı.'); } }catch(e){ if(e.name!=='AbortError') durum('Paylaşılamadı. Adres çubuğundaki bağlantıyı kopyalayın.'); } };

/* Yer arama (OpenStreetMap Nominatim) */
$('ara').onsubmit=async e=>{ e.preventDefault(); const q=$('q').value.trim(),s=$('sonuc'); if(!q) return;
  $('q').blur(); s.textContent='Aranıyor…';
  try{
    const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&accept-language=tr&q='+encodeURIComponent(q)); if(!r.ok) throw 0;
    const l=await r.json(); s.textContent=l.length?'':'Sonuç bulunamadı.';
    for(const y of l){ const b=document.createElement('button'); b.type='button'; b.textContent=y.display_name;
      b.onclick=()=>{ gpsDurdur(); s.textContent=''; odakla=true; konumAyarla(+y.lat,+y.lon,y.display_name.split(',')[0]); }; s.append(b); }
  }catch{ s.textContent='Arama yapılamadı. İnternet bağlantınızı kontrol edin.'; } };

/* Pusula */
$('cizgiler').innerHTML=Array.from({length:72},(_,i)=>`<path d="M0-94V${i%6?-89:-84}" stroke="#b9c9c0" stroke-width="${i%6?1:2}" transform="rotate(${i*5})"/>`).join('');
let vx=0,vy=0,yonVar=false,hizali=false,egik=false,kilit=null;
function yonDinle(e){
  let y;
  if(typeof e.webkitCompassHeading==='number'){ if(e.webkitCompassAccuracy<0) return; y=e.webkitCompassHeading; }
  else if(e.absolute&&e.alpha!==null) y=360-e.alpha; else return;
  y=rad(y+(screen.orientation?.angle??window.orientation??0)+sapma); // manyetik kuzeyden gerçek kuzeye
  const k=yonVar?.2:1; vx+=(Math.cos(y)-vx)*k; vy+=(Math.sin(y)-vy)*k; yonVar=true;
  egik=Math.abs(e.beta)>50||Math.abs(e.gamma)>50; pusulaCiz();
}
function pusulaCiz(){
  if(!yonVar) return;
  const b=mod(deg(Math.atan2(vy,vx)),360); $('gul').setAttribute('transform','rotate('+-b+')');
  if(kible===null){ $('yazi').textContent='Önce konum gerekli'; return; }
  const s=fark180(kible-b),tam=!egik&&Math.abs(s)<(hizali?5:3); // eşikte titremesin
  if(tam&&!hizali&&!$('sPusula').hidden) navigator.vibrate?.(120);
  hizali=tam; $('kadran').classList.toggle('tamam',tam);
  const m=egik?'Telefonu yere paralel tutun':tam?'Kıbleye dönüksünüz':Math.round(Math.abs(s))+'° '+(s>0?'sağa':'sola')+' dönün';
  if($('yazi').textContent!==m) $('yazi').textContent=m;
}
async function uyanik(){ try{ kilit=await navigator.wakeLock?.request('screen'); }catch{} }
let basladi=false;
async function pusulaBaslat(){
  if(basladi) return;
  try{ if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted'){ $('yazi').textContent='Pusula izni verilmedi'; return; } }
  catch{ $('yazi').textContent='Pusula açılamadı'; return; }
  if(basladi) return; basladi=true;
  addEventListener('ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation',yonDinle);
  $('bPusula').hidden=true; $('yazi').textContent='Pusula okunuyor…'; uyanik();
  setTimeout(()=>{ if(!yonVar){ $('yazi').textContent='Bu cihazda pusula yok'; $('pNot').textContent='Kadran kuzeye sabit. Haritadaki çizgiyi ya da Vakitler sekmesindeki güneş yöntemini kullanın.'; } },3000);
}
$('bPusula').onclick=pusulaBaslat;

/* Vakitler */
function vakitCiz(){
  if(!ben) return; const s=new Date(),v=gunVakitleri(s,...ben),ul=$('vakit'); ul.textContent=''; $('sonrakiUst').textContent='';
  if(!v){ $('vSonraki').textContent='Bu enlemde bugün güneş doğmuyor ya da batmıyor; vakit hesaplanamadı.'; $('gunes').textContent='Bugün hesaplanamadı.'; return; }
  let son=v.liste.find(x=>x[1]>s),i=v.liste.indexOf(son);
  if(!son){ const y=new Date(s); y.setDate(y.getDate()+1); son=gunVakitleri(y,...ben)?.liste[0]; }
  if(son){ const d=Math.ceil((son[1]-s)/6e4),h=Math.floor(d/60); $('vSonraki').textContent=son[0]+' vaktine '+(h?h+' sa ':'')+d%60+' dk'; $('sonrakiUst').textContent=$('vSonraki').textContent; }
  v.liste.forEach(([ad,t],n)=>{ const li=document.createElement('li'),a=document.createElement('span'),b=document.createElement('span'); a.textContent=ad; b.textContent=saat(t); if(n===i) li.className='sira'; li.append(a,b); ul.append(li); });
  const g=kibleSaatleri(v,...ben,kible).filter(x=>x.alt>3&&x.alt<80);
  $('gunes').textContent=g.length?g.map(x=>'Bugün '+saat(x.t)+(x.arka?' olunca gölgeniz kıbleyi gösterir.':' olunca güneş kıble yönündedir; gölgenin tam tersine dönün.')).join(' '):'Bugün güneş, kullanılabilir yükseklikte kıble doğrultusundan geçmiyor.';
}
setInterval(vakitCiz,30000);
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ vakitCiz(); if(yonVar) uyanik(); } });

/* Panel ve sekmeler */
function panelAyarla(k){ $('panel').classList.toggle('kucuk',k); $('kapat').textContent=!k?'Gizle':$('sHarita').hidden?'Aç':'Ara'; $('kapat').setAttribute('aria-expanded',String(!k)); }
$('kapat').onclick=()=>panelAyarla(!$('panel').classList.contains('kucuk'));
// Parmakla aşağı çekince kapanır, yukarı çekince açılır
let cekY=null;
$('panel').addEventListener('touchstart',e=>{ cekY=$('icerik').contains(e.target)&&$('icerik').scrollTop>0?null:e.touches[0].clientY; },{passive:true});
$('panel').addEventListener('touchend',e=>{ if(cekY===null) return; const f=e.changedTouches[0].clientY-cekY; cekY=null; if(f>40) panelAyarla(true); else if(f<-40&&!$('icerik').contains(e.target)) panelAyarla(false); });
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{ document.querySelectorAll('nav button').forEach(x=>{ x.setAttribute('aria-selected',String(x===b)); $(x.dataset.s).hidden=x!==b; }); $('hizli').hidden=b.dataset.s!=='sHarita'; panelAyarla(b.dataset.s==='sHarita'); $('icerik').scrollTop=0; if(b.dataset.s==='sPusula') pusulaBaslat(); if(b.dataset.s==='sCami') camiAc(); });
const camiAc=camiKur({$,map,kontrol,konum:()=>ben,sec:c=>{ if(secimde) return map.panTo([c.lat,c.lon]); gpsDurdur(); document.querySelector('[data-s=sHarita]').click(); odakla=true; konumAyarla(c.lat,c.lon,c.ad); }});

$('acilis').onclick=()=>$('acilis').remove(); setTimeout(()=>$('acilis')?.remove(),2500);
panelAyarla(true);
const eski=depo.al(); if(eski) konumAyarla(eski[0],eski[1],'Son konum');
konumBul();
if('serviceWorker' in navigator&&location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
}
