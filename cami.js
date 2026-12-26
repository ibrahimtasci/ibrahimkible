// Camiler: Türkiye listesi camiler/ klasöründen, yurt dışı canlı olarak OpenStreetMap'ten (Overpass) gelir
function camiKur({$,map,kontrol,konum,sec}){
  const SUNUCU=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
  const YON=['kuzeyde','kuzeydoğuda','doğuda','güneydoğuda','güneyde','güneybatıda','batıda','kuzeybatıda'];
  const IKON='<div class="cami"><svg viewBox="0 0 24 24"><path d="M12 2c3 3 6 4.5 6 8H6c0-3.5 3-5 6-8zM4 11h16v10h-5v-3a3 3 0 0 0-6 0v3H4z"/></svg></div>';
  const katman=map&&L.layerGroup().addTo(map); let liste=[],merkez=null,sira=0;
  // Türkiye listesi 1 derecelik parçalar hâlinde; yalnız gereken parça iner
  const parca={}; let ozetSoz=null;
  const json=async y=>{ const r=await fetch('camiler/'+y+'.json'); if(!r.ok) throw 0; return r.json(); };
  const ozet=()=>ozetSoz??=json('ozet').catch(e=>{ ozetSoz=null; throw e; });
  async function alan(g,b,k,d){ // güney, batı, kuzey, doğu
    const o=await ozet(),soz=[];
    for(let i=Math.floor(g);i<=k;i++) for(let j=Math.floor(b);j<=d;j++){ const a=i+'_'+j; if(o.hucre[a]) soz.push(parca[a]??=json(a).then(l=>l.map(([x,y,ad])=>({lat:x/1e5,lon:y/1e5,ad:ad||'Adsız cami'}))).catch(e=>{ delete parca[a]; throw e; })); }
    return (await Promise.all(soz)).flat().filter(c=>c.lat>=g&&c.lat<=k&&c.lon>=b&&c.lon<=d);
  }
  async function yakin([lat,lon]){ const e=.0905,f=e/Math.cos(rad(lat)); return (await alan(lat-e,lon-f,lat+e,lon+f)).map(c=>({...c,km:mesafeHesapla([lat,lon],[c.lat,c.lon])})).filter(c=>c.km<=10); }
  const isaretle=(c,g)=>{ const y=document.createElement('span'); y.textContent=c.ad; return L.marker([c.lat,c.lon],{icon:L.divIcon({className:'',html:IKON,iconSize:[30,30]}),alt:c.ad}).addTo(g).bindTooltip(y).on('click',()=>sec(c)); };
  // Haritada görünen bütün camiler: yaklaşınca simge, biraz uzaktan nokta
  const tumu=map&&L.layerGroup().addTo(map),tuval=map&&L.canvas({padding:.2,tolerance:8}); let cizSira=0;
  async function haritaCiz(){
    const no=++cizSira,z=map.getZoom(); if(z<12||!map.hasLayer(tumu)){ tumu.clearLayers(); return; }
    const s=map.getBounds().pad(.1); let l; try{ l=await alan(s.getSouth(),s.getWest(),s.getNorth(),s.getEast()); }catch{ return; }
    if(no!==cizSira) return; tumu.clearLayers();
    for(const c of l) if(z>=15) isaretle(c,tumu);
      else{ const y=document.createElement('span'); y.textContent=c.ad; L.circleMarker([c.lat,c.lon],{renderer:tuval,radius:z>13?6:4,color:'#0d0b08',weight:2,fillColor:'#e6c566',fillOpacity:1,bubblingMouseEvents:false}).addTo(tumu).bindTooltip(y).on('click',()=>sec(c)); }
  }
  if(map){ kontrol.addOverlay(tumu,'Camiler'); map.on('moveend',haritaCiz); tumu.on('add',haritaCiz); haritaCiz(); }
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
      let s=await yakin(k).catch(()=>[]),canli=!s.length;
      if(canli&&no===sira){ s=await sor(2000,k); if(s.length<5&&no===sira) s=await sor(10000,k); }
      if(no!==sira) return;
      liste=s.sort((a,b)=>a.km-b.km).slice(0,25); ciz(canli);
    }catch{ if(no===sira) $('camiDurum').textContent='Cami listesi alınamadı. Yeniden deneyin ya da Google Haritalar’da arayın.'; }
  }
  function ciz(canli){
    $('camiDurum').textContent=liste.length?'En yakın '+liste.length+' cami':'10 km içinde kayıtlı cami bulunamadı. Google Haritalar’da arayabilirsiniz.';
    for(const c of liste){
      const li=document.createElement('li'),b=document.createElement('button'),s=document.createElement('small'),a=document.createElement('a');
      b.textContent=c.ad; s.textContent=mesafe(c.km)+' '+YON[Math.round(aciHesapla(merkez,[c.lat,c.lon])/45)%8]; b.append(s); b.onclick=()=>sec(c);
      a.className='git'; a.textContent='Yol tarifi'; a.target='_blank'; a.rel='noopener'; a.href='https://www.google.com/maps/dir/?api=1&destination='+c.lat+','+c.lon; a.setAttribute('aria-label',c.ad+' için yol tarifi');
      li.append(b,a); $('camiListe').append(li);
      if(katman&&canli) isaretle(c,katman);
    }
  }
  $('camiYenile').onclick=bul;
  const toplamYaz=()=>ozet().then(o=>{ $('camiToplam').textContent='Türkiye genelinde '+o.toplam.toLocaleString('tr-TR')+' cami kayıtlı. Haritayı yaklaştırınca hepsi görünür, camiye dokununca kıble çizgisi oradan başlar.'; }).catch(()=>{});
  // Sekme açılınca: liste yoksa ya da başka bir yere geçildiyse yeniden ara
  return ()=>{ toplamYaz(); const k=konum(); if(!merkez||!liste.length||(k&&mesafeHesapla(k,merkez)>.5&&!liste.some(c=>c.lat===k[0]&&c.lon===k[1]))) bul(); };
}
