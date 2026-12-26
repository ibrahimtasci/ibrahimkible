// Cami bul: seçili noktaya yakın camileri OpenStreetMap'ten (Overpass) getirir
function camiKur({$,map,konum,sec}){
  const SUNUCU=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
  const YON=['kuzeyde','kuzeydoğuda','doğuda','güneydoğuda','güneyde','güneybatıda','batıda','kuzeybatıda'];
  const IKON='<div class="cami"><svg viewBox="0 0 24 24"><path d="M12 2c3 3 6 4.5 6 8H6c0-3.5 3-5 6-8zM4 11h16v10h-5v-3a3 3 0 0 0-6 0v3H4z"/></svg></div>';
  const katman=map&&L.layerGroup().addTo(map); let liste=[],merkez=null,sira=0;
  const mesafe=k=>k<1?Math.round(k*100)*10+' m':k.toLocaleString('tr-TR',{maximumFractionDigits:1})+' km';
  async function sor(yaricap,[lat,lon]){
    const q=`[out:json][timeout:20];nwr["amenity"="place_of_worship"]["religion"="muslim"](around:${yaricap},${lat.toFixed(4)},${lon.toFixed(4)});out center tags;`;
    for(const u of SUNUCU) try{
      const r=await fetch(u,{method:'POST',body:new URLSearchParams({data:q}),signal:AbortSignal.timeout(15000)}); if(!r.ok) continue;
      const j=await r.json(); if(j.remark&&!j.elements.length) continue;
      return j.elements.map(e=>{ const a=e.lat??e.center?.lat,b=e.lon??e.center?.lon; return {lat:a,lon:b,ad:e.tags?.['name:tr']||e.tags?.name||'Adsız cami',km:mesafeHesapla([lat,lon],[a,b])}; }).filter(c=>isFinite(c.km));
    }catch{}
    throw 0;
  }
  async function bul(){
    const k=konum(); if(!k){ $('camiDurum').textContent='Önce konum gerekli. Harita sekmesinde konum izni verin ya da nokta seçin.'; return; }
    const no=++sira; merkez=k; liste=[]; $('camiListe').textContent=''; katman?.clearLayers();
    $('camiGoogle').href='https://www.google.com/maps/search/cami/@'+k[0].toFixed(5)+','+k[1].toFixed(5)+',15z'; $('camiMuftu').href='https://www.google.com/maps/search/'+encodeURIComponent('müftülük')+'/@'+k[0].toFixed(5)+','+k[1].toFixed(5)+',13z';
    $('camiDurum').textContent='Camiler aranıyor…';
    try{
      let s=await sor(2000,k); if(s.length<5&&no===sira) s=await sor(10000,k);
      if(no!==sira) return;
      liste=s.sort((a,b)=>a.km-b.km).slice(0,25); ciz();
    }catch{ if(no===sira) $('camiDurum').textContent='Cami listesi alınamadı. Yeniden deneyin ya da Google Haritalar’da arayın.'; }
  }
  function ciz(){
    $('camiDurum').textContent=liste.length?'En yakın '+liste.length+' cami':'10 km içinde kayıtlı cami bulunamadı. Google Haritalar’da arayabilirsiniz.';
    for(const c of liste){
      const li=document.createElement('li'),b=document.createElement('button'),s=document.createElement('small'),a=document.createElement('a');
      b.textContent=c.ad; s.textContent=mesafe(c.km)+' '+YON[Math.round(aciHesapla(merkez,[c.lat,c.lon])/45)%8]; b.append(s); b.onclick=()=>sec(c);
      a.className='git'; a.textContent='Yol tarifi'; a.target='_blank'; a.rel='noopener'; a.href='https://www.google.com/maps/dir/?api=1&destination='+c.lat+','+c.lon; a.setAttribute('aria-label',c.ad+' için yol tarifi');
      li.append(b,a); $('camiListe').append(li);
      if(katman){ const y=document.createElement('span'); y.textContent=c.ad; L.marker([c.lat,c.lon],{icon:L.divIcon({className:'',html:IKON,iconSize:[30,30]}),alt:c.ad}).addTo(katman).bindTooltip(y).on('click',()=>sec(c)); }
    }
  }
  $('camiYenile').onclick=bul;
  // Sekme açılınca: liste yoksa ya da başka bir yere geçildiyse yeniden ara
  return ()=>{ const k=konum(); if(!merkez||!liste.length||(k&&mesafeHesapla(k,merkez)>.5&&!liste.some(c=>c.lat===k[0]&&c.lon===k[1]))) bul(); };
}
