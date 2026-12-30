(()=>{
 const {META:M,fmt,fmt1,fmt2,esc,norm,lastObserved,date,shortDate,isEst}=window.CPNS,MODEL=window.CPNS_MODEL_ALOKASI||{},RESMI=window.CPNS_RESMI_INSTANSI||{},el=id=>document.getElementById(id),name=new URLSearchParams(location.search).get('nama')||'';
 const status=el('instansi-status'),content=el('instansi-content');
 const showStatus=html=>{content.hidden=true;status.hidden=false;status.innerHTML=html};
 const TREN=M.trend||{},row=(TREN.instansi||[]).find(x=>x.nama===name);
 if(!name||!row){
  showStatus('<div class="empty-icon">⌕</div><h2>Pilih instansi</h2><p>Buka rincian per formasi dari daftar berikut.</p><div class="saved-links">'+(TREN.instansi||[]).map(x=>'<a href="instansi.html?nama='+encodeURIComponent(x.nama)+'">'+esc(x.nama)+'</a>').join('')+'</div>');
  return;
 }
 const obsP=lastObserved(row.pelamar),obsS=lastObserved(row.submit);
 if(obsP==null){showStatus('<div class="empty-icon">!</div><h2>Data tidak tersedia</h2><p>Deret pelamar instansi ini tidak memuat angka snapshot BKN.</p>');return}
 const stamp=shortDate(M.submitDate)+' '+M.submitTime+' WIB';
 const ISLANDS={sumatera:['ACEH','SUMATERA UTARA','SUMATERA BARAT','RIAU','KEPULAUAN RIAU','JAMBI','SUMATERA SELATAN','KEPULAUAN BANGKA BELITUNG','BENGKULU','LAMPUNG'],jawa:['DKI JAKARTA','JAWA BARAT','BANTEN','JAWA TENGAH','DAERAH ISTIMEWA YOGYAKARTA','DI YOGYAKARTA','JAWA TIMUR'],kalimantan:['KALIMANTAN BARAT','KALIMANTAN TENGAH','KALIMANTAN SELATAN','KALIMANTAN TIMUR','KALIMANTAN UTARA'],sulawesi:['SULAWESI UTARA','GORONTALO','SULAWESI TENGAH','SULAWESI BARAT','SULAWESI SELATAN','SULAWESI TENGGARA'],timur:['BALI','NUSA TENGGARA BARAT','NUSA TENGGARA TIMUR','MALUKU','MALUKU UTARA'],papua:['PAPUA','PAPUA BARAT','PAPUA SELATAN','PAPUA TENGAH','PAPUA PEGUNUNGAN','PAPUA BARAT DAYA']};
 const islandOf=s=>{const u=norm(s);for(const k in ISLANDS)if(ISLANDS[k].some(p=>u.includes(p)||p.includes(u)))return k;return /PAPUA/.test(u)?'papua':'lainnya'};
 const jenOrd=s=>{const u=norm(s);return /S 3|DOKTOR/.test(u)?5:/S 2/.test(u)?4:/PROFESI/.test(u)?4:/DIPLOMA IV/.test(u)?3:/DIPLOMA III/.test(u)?2:/S 1|SARJANA/.test(u)?3:/SLTA/.test(u)?1:0};
 const pressure=(M.pressure||[]).find(x=>x.instansi===name)||{},demand=Number(pressure.kebutuhan)||0;
 const raw=(window.CPNS_ROWS||[]).filter(r=>r[0]===name);
 if(!raw.length){showStatus('<div class="empty-icon">!</div><h2>Formasi tidak tersedia</h2><p>Snapshot formasi 8 Des tidak memuat baris untuk instansi ini.</p>');return}
 const groups=[],byKey=new Map();
 for(const r of raw){
  const key=(r[2]||'-')+'||'+(r[6]||'-'),kursi=Number(r[7])||0;
  if(kursi<=0)continue;
  let g=byKey.get(key);
  if(!g){g={jabatan:r[2]||'-',unit:r[6]||'-',jenjang:new Set(),kursi:0,prov:new Map(),umumK:0,prodiSet:new Set(),submitObs:null,gajiW:0,gajiK:0,jenjangOrd:0,nJur:0};byKey.set(key,g);groups.push(g)}
  g.kursi+=kursi;if(r[3])g.jenjang.add(r[3]);if(r[5])g.prov.set(r[5],(g.prov.get(r[5])||0)+kursi);if(r[1]==='UMUM')g.umumK+=kursi;for(const p of String(r[4]||'').split('|').filter(Boolean))g.prodiSet.add(p);{const gm=r[9]&&r[10]?(Number(r[9])+Number(r[10]))/2:NaN;if(Number.isFinite(gm)){g.gajiW+=gm*kursi;g.gajiK+=kursi}g.jenjangOrd=Math.max(g.jenjangOrd,jenOrd(r[3]));g.nJur=Math.max(g.nJur,String(r[4]||'').split('|').filter(Boolean).length)}
 }
 const totalKursi=groups.reduce((a,g)=>a+g.kursi,0);
 const demandText=demand?fmt(demand):'-';
 const SEB={
  'Badan Gizi Nasional':{src:'data/sebaran-bgn.js',global:'CPNS_SEBARAN_BGN',jab:1,unit:2,submit:4,strip:true,tanggal:'2026-12-13',sumber:'PDF BKN',label:'BGN'},
  'Kementerian Pendidikan Dasar dan Menengah':{src:'data/sebaran-kemendikdasmen.js',global:'CPNS_SEBARAN_KEMENDIKDASMEN',jab:1,unit:5,submit:6,strip:false,tanggal:'2026-12-13',sumber:'PDF BKN',label:'Kemendikdasmen'},
  'Kementerian Pendidikan Tinggi, Sains, dan Teknologi':{src:'data/sebaran-kemdiktisaintek.js',global:'CPNS_SEBARAN_KEMDIKTISAINTEK',jab:1,unit:2,submit:5,strip:false,tanggal:'2026-12-18',sumber:'PDF Kemdiktisaintek',label:'Kemdiktisaintek'},
  'Kementerian Kelautan dan Perikanan':{src:'data/sebaran-kkp.js',global:'CPNS_SEBARAN_KKP',jab:1,unit:2,submit:4,strip:false,tanggal:'',sumber:'RADAR + radarcpns.cv',label:'KKP',jenis:'pelamar'}
 };
 const cfg=SEB[name],jenisPelamar=Boolean(cfg&&cfg.jenis==='pelamar'),resmiMs=RESMI[name]||null,msAktif=Boolean(resmiMs&&resmiMs.memenuhi_syarat!=null);
 let mode='kursi',sourceNote='',resmi=null,sourceTotal=0;
 let resmiAktif=false,baseP=obsP;
 function allocateKursi(){for(const g of groups)g.share=g.kursi/totalKursi;mode='kursi'}
 function allocateModel(){
   const feats=MODEL.features||[],cont=MODEL.cont||[],meanLog=groups.reduce((a,g)=>a+Math.log(Math.max(1,g.kursi)),0)/groups.length;
   const raw=groups.map(g=>{
    const prov=[...g.prov.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'',isl=islandOf(prov);
    const x={logGaji:g.gajiK?Math.log(g.gajiW/g.gajiK):NaN,jenjangOrd:g.jenjangOrd,logJur:Math.log1p(g.nJur),logKursiC:Math.log(Math.max(1,g.kursi))-meanLog,umumShare:g.kursi?g.umumK/g.kursi:0};
    for(const r of['sumatera','kalimantan','sulawesi','timur','lainnya'])x['isl_'+r]=isl===r?1:0;
    return x});
   const stats={};
   for(const f of cont){const vals=raw.map(x=>x[f]).filter(Number.isFinite);const mean=vals.length?vals.reduce((a,v)=>a+v,0)/vals.length:0;const sd=vals.length>1?Math.sqrt(vals.reduce((a,v)=>a+(v-mean)**2,0)/vals.length)||1:1;stats[f]={mean,sd}}
   let Z=0;const w=groups.map((g,i)=>{
    const x=raw[i],eta=(MODEL.intercept||0)+feats.reduce((a,f)=>{const v=cont.includes(f)?(Number.isFinite(x[f])?Math.max(-4,Math.min(4,(x[f]-stats[f].mean)/stats[f].sd)):0):(x[f]||0);return a+(MODEL.coef[f]||0)*v},0);
    const ww=g.kursi*Math.exp(Math.max(-20,Math.min(20,eta)));Z+=ww;return ww});
   groups.forEach((g,i)=>g.share=Z?w[i]/Z:g.kursi/totalKursi);mode='model';
  }
 // Penyesuaian Polri: formasi pada daftar resmi "minim peminat" pangsa modelnya diturunkan separuh (faktor 0,5), lalu dinormalisasi ulang. Faktor ini asumsi dari label kualitatif, bukan angka pelamar terukur.
 let minimHit=0;
 function applyMinimPolri(){
  const list=window.CPNS_MINIM_POLRI||[];
  if(name!=='Kepolisian Negara'||!list.length)return;
  for(const g of groups){
   const segs=g.unit.split('|').map(norm),jab=norm(g.jabatan);
   const flagged=list.some(en=>{
    const key=norm(en.satker.replace(/\s*POLRI\s*$/i,''));
    const satkerOk=segs.some(s=>s===key||s.startsWith(key+' '));
    return satkerOk&&en.jabatan.some(j=>{const nj=norm(j);return jab===nj||jab.startsWith(nj+' ')||nj.startsWith(jab+' ')});
   });
   if(flagged){g.flagMin=true;g.share*=0.5;minimHit++}
  }
  if(minimHit){const z=groups.reduce((a,g)=>a+g.share,0);if(z>0)for(const g of groups)g.share/=z}
 }
 // Penyesuaian Kemenhut: formasi pada rekap resmi yang berstatus Belum Optimal (pelamar belum memenuhi kebutuhan) pangsa modelnya diturunkan separuh (faktor 0,5), lalu dinormalisasi ulang.
 let hutHit=0;
 function hutCat(jab){
  const j=norm(jab);
  if(j.includes('POLISI KEHUTANAN'))return j.includes('AHLI PERTAMA')?'PA':j.includes('TERAMPIL')?'PT':'PP';
  if(j.includes('MANGGALA AGNI'))return j.includes('TERAMPIL')?'MT':'MP';
  if(j.includes('PENYULUH KEHUTANAN'))return j.includes('AHLI PERTAMA')?'NA':j.includes('TERAMPIL')?'NT':'NP';
  if(j.includes('PENGENDALI EKOSISTEM HUTAN'))return j.includes('AHLI PERTAMA')?'EA':j.includes('TERAMPIL')?'ET':'EP';
  if(j.includes('PELATIH DAN PERAWAT SATWA'))return 'PL';
  return 'LN';
 }
 function applyOptimalKemenhut(){
  const list=window.CPNS_OPTIMAL_KEMENHUT||[];
  if(name!=='Kementerian Kehutanan'||!list.length)return;
  for(const g of groups){
   const segs=g.unit.split('|').map(norm),cat=hutCat(g.jabatan);
   const flagged=list.some(en=>{
    if(!en.belum.includes(cat))return false;
    const variants=[norm(en.satker),norm(en.satker).replace(' BESAR ',' '),norm(en.satker).replace('BALAI BESAR ','BALAI ')];
    return segs.some(s=>variants.includes(s));
   });
   if(flagged){g.flagBelum=true;g.share*=0.5;hutHit++}
  }
  if(hutHit){const z=groups.reduce((a,g)=>a+g.share,0);if(z>0)for(const g of groups)g.share/=z}
 }
 function allocateSubmit(cfg,data){
  if(!data||!Array.isArray(data.baris)||!data.baris.length){sourceNote='Berkas submit per formasi tidak lengkap; alokasi tidak memakai submit per formasi.';return}
  const sub=new Map();let total=0;
  for(const b of data.baris){const key=norm(b[cfg.jab])+' @ '+norm(b[cfg.unit]),v=Number(b[cfg.submit])||0;sub.set(key,(sub.get(key)||0)+v);total+=v}
  if(!total){sourceNote='Submit per formasi kosong; alokasi tidak memakai submit per formasi.';return}
  sourceTotal=total;
  let hit=0;
  for(const g of groups){const unit=cfg.strip?g.unit.split('|').slice(1).join(' - '):g.unit,v=sub.get(norm(g.jabatan)+' @ '+norm(unit));if(v!=null)g.submitObs=v;if(v>0){g.share=v/total;hit++}}
  if(hit<groups.length*0.5){for(const g of groups)g.share=null;sourceNote='Submit per formasi tidak cocok dengan baris formasi; alokasi tidak memakai submit per formasi.';return}
  const known=groups.filter(g=>g.share!=null).reduce((a,g)=>a+g.share,0),rest=groups.filter(g=>g.share==null);
  if(rest.length){const left=Math.max(0,1-known),rk=rest.reduce((a,g)=>a+g.kursi,0);for(const g of rest)g.share=left*g.kursi/rk}
  mode='submit';
 }
 function boot(){
  if(mode!=='submit'){if(MODEL.pass)allocateModel();else allocateKursi()}
  else if(false){}
  applyMinimPolri();
  applyOptimalKemenhut();
  content.hidden=false;status.hidden=true;
  paint();
 }
 const kpi=(icon,label,value,small,cls)=>'<article class="kpi-card"><div class="kpi-top"><span class="kpi-icon '+cls+'">'+icon+'</span><span class="kpi-label">'+esc(label)+'</span></div><strong>'+value+'</strong><small>'+small+'</small></article>';
 const factorRows=()=>{
  const rows=[[1,'Kursi formasi (offset)','pengali','Dipakai: pangsa sebanding kursi, lalu dinormalisasi per instansi']];
  if(MODEL.pass&&(MODEL.features||[]).length){
   MODEL.features.forEach((f,i)=>{const c=MODEL.coef[f]||0;rows.push([i+2,MODEL.featureLabels[f]||f,(c>=0?'+':'')+c.toFixed(2),c>0?'menaikkan pangsa relatif terhadap kursi':'menurunkan pangsa relatif terhadap kursi'])});
  }else{
   rows.push([2,'Model faktor per formasi (ridge, fitur lokasi/ukuran/jenis)','—','Tidak dipakai: tidak lolos gate uji silang (lihat catatan faktor)']);
  }
  return rows;
 };
 function paint(){
  document.title=name+' | Rincian Formasi Instansi | StrategicPNS2026';
  el('instansi-title').textContent=name;
  const thSub=document.querySelector('.instansi-table thead th[data-key="submitPdf"]'),thKet=document.querySelector('.instansi-table thead th[data-key="ketPdf"]'),thAlloc=document.querySelector('.instansi-table thead th[data-key="proj"]'),thKetAll=document.querySelector('.instansi-table thead th[data-key="ket"]');
  if(cfg&&thSub){const tgl=cfg.tanggal?' '+shortDate(cfg.tanggal):'';thSub.textContent=(jenisPelamar?'Pelamar':'Submit')+tgl+' ('+cfg.sumber+')';thKet.textContent='Keketatan'+tgl+' ('+cfg.sumber+')'}
  resmiAktif=Boolean(resmi&&resmi.status==='ditutup');
  baseP=resmiAktif?Number(resmi.total_pelamar):msAktif?Number(resmiMs.memenuhi_syarat):obsP;
  const estAktif=isEst(name);
  const titik=(M.trend&&M.trend.titik)||[],prevPt=titik.length>1?titik[titik.length-2]:null,prevLabel=prevPt?shortDate(prevPt.tanggal)+' '+prevPt.waktu+' WIB':'snapshot BKN sebelumnya';
  const resmiMsLabel=msAktif?shortDate(resmiMs.tanggal)+' '+resmiMs.waktu_wib+' WIB':'';
  const baseLabel=msAktif?'data resmi SSCASN '+resmiMsLabel:resmiAktif?'final KKP 27 Des 2026 23.59.59 WIB':(estAktif?'estimasi titik BKN '+stamp:'BKN '+stamp);
  const baseKet=msAktif?'data resmi SSCASN '+resmiMsLabel:resmiAktif?'data resmi final penutupan KKP 27 Des 2026 23.59.59 WIB':(estAktif?'estimasi titik BKN '+stamp+' (proporsi BKN '+prevLabel+' diskalakan ke total nasional '+shortDate(M.submitDate)+' '+M.submitTime+' WIB untuk 22 instansi non-KKP, bukan angka resmi BKN per instansi)':'snapshot BKN terakhir '+stamp);
  {const st=document.querySelector('.intro-stamp');if(st){const a=st.querySelector('span'),b=st.querySelector('strong');if(a)a.textContent=msAktif?'Data resmi SSCASN':resmiAktif?'Penutupan KKP':(estAktif?'Estimasi titik BKN':'Snapshot BKN');if(b)b.textContent=msAktif?resmiMsLabel:resmiAktif?'27 Des 2026 23.59.59':shortDate(M.submitDate)+' '+M.submitTime+' WIB'}}
  if(thAlloc)thAlloc.textContent=msAktif?'Estimasi MS '+shortDate(resmiMs.tanggal)+' (alokasi)':resmiAktif?'Pelamar final 27 Des 23.59 (alokasi)':(estAktif?'Estimasi pelamar ':'Pelamar ')+shortDate(M.submitDate)+' (alokasi)';
  if(thKetAll)thKetAll.textContent=msAktif?'Keketatan MS '+shortDate(resmiMs.tanggal)+' (alokasi)':resmiAktif?'Keketatan final 27 Des 23.59 (alokasi)':(estAktif?'Estimasi keketatan ':'Keketatan ')+shortDate(M.submitDate)+' (alokasi)';
  {const tableCopy=el('instansi-table-copy');if(tableCopy&&msAktif)tableCopy.innerHTML='Angka alokasi MS per formasi = pangsa formasi x total MS resmi '+resmiMsLabel+' ('+fmt(resmiMs.memenuhi_syarat)+' MS), bukan pelamar dan bukan TMS; angka per formasi adalah estimasi alokasi, bukan angka resmi per formasi. <span class="table-hint">Geser tabel ke samping untuk kolom lain.</span>'}
  el('instansi-copy').textContent=(resmiAktif?'Pendaftaran CPNS KKP resmi ditutup 27 Des 2026 23.59.59 WIB (diumumkan 28 Des 2026): '+fmt(resmi.total_pelamar)+' pelamar, '+fmt(resmi.total_submit)+' submit, '+fmt(resmi.tidak_memenuhi_syarat)+' TMS, '+fmt(resmi.memenuhi_syarat)+' memenuhi syarat, '+fmt(resmi.belum_diverifikasi)+' belum diverifikasi. ':'')+'Angka pelamar dan submit mengikuti '+baseKet+' ('+fmt(baseP)+' pelamar, '+fmt(resmiAktif?Number(resmi.total_submit):(obsS!=null?obsS:obsP))+' submit), bukan proyeksi. Alokasi untuk '+groups.length+' penempatan memakai '+(mode==='submit'?(jenisPelamar?'pangsa pelamar per formasi ('+cfg.sumber+')':'pangsa submit '+shortDate(cfg.tanggal)+' ('+cfg.sumber+')'):mode==='model'?'model alokasi yang lolos uji silang':'pangsa kursi (model tidak lolos uji silang)')+', dikali total pelamar '+baseLabel+'.';
  if(msAktif)el('instansi-copy').textContent='Data resmi SSCASN '+resmiMsLabel+': '+(resmiMs.total_pelamar!=null?fmt(resmiMs.total_pelamar)+' pendaftar, ':'')+fmt(resmiMs.total_submit)+' submit, '+fmt(resmiMs.memenuhi_syarat)+' MS, '+fmt(resmiMs.tidak_memenuhi_syarat)+' TMS, '+fmt(resmiMs.belum_diverifikasi)+' belum diverifikasi'+(resmiMs.total_pelamar==null?' (total pelamar resmi belum dirilis; estimasi titik BKN '+stamp+': '+fmt(obsP)+' pelamar)':'')+'. Keketatan dihitung dari MS (bukan pelamar atau TMS): '+fmt(resmiMs.memenuhi_syarat)+' MS / '+fmt(totalKursi)+' kursi. Alokasi untuk '+groups.length+' penempatan memakai '+(mode==='model'?'model alokasi yang lolos uji silang':'pangsa kursi (model tidak lolos uji silang)')+', dikali total MS resmi '+resmiMsLabel+' ('+fmt(resmiMs.memenuhi_syarat)+' MS).';
  el('instansi-kpis').innerHTML=resmiAktif
   ?kpi('≈','Pelamar final KKP 27 Des 23.59.59',fmt(resmi.total_pelamar),fmt(resmi.belum_submit)+' belum submit · angka penutupan resmi KKP 27 Des 2026 23.59.59 WIB (sdmao.kkp.go.id), diumumkan 28 Des · BKN 27 Des 08.30 '+fmt(obsP),'navy')+
    kpi('⊂','Verifikasi berkas KKP (final 27 Des)',fmt(resmi.memenuhi_syarat)+' MS · '+fmt(resmi.tidak_memenuhi_syarat)+' TMS','belum diverifikasi '+fmt(resmi.belum_diverifikasi)+' · 85% memenuhi syarat, 5% TMS, 10% belum diverifikasi dari '+fmt(resmi.total_submit)+' submit · proses verifikasi masih berlangsung','blue')+
    kpi('×','Keketatan (final 27 Des 23.59)',totalKursi?fmt2(resmi.total_pelamar/totalKursi):'-','pelamar final/kursi · '+demandText+' kursi','gold')+
    kpi('▤','Kursi',fmt(totalKursi),'snapshot formasi 8 Des · '+fmt(groups.length)+' penempatan dari '+fmt(raw.length)+' baris','blue')
   :kpi('≈',(estAktif?'Estimasi pelamar ':'Pelamar BKN ')+shortDate(M.submitDate),fmt(obsP),(estAktif?'estimasi titik BKN '+stamp+' · proporsi BKN '+prevLabel+', bukan angka resmi per instansi':'snapshot BKN '+stamp+' · bukan proyeksi'),'navy')+
    kpi('⊂',(estAktif?'Estimasi submit ':'Submit BKN ')+shortDate(M.submitDate),fmt(obsS!=null?obsS:obsP),(estAktif?'estimasi titik · ':'snapshot BKN '+stamp)+(obsP&&obsS!=null?fmt1(obsS/obsP*100)+'% dari pelamar':''),'blue')+
    kpi('×',(estAktif?'Estimasi keketatan':'Keketatan'),totalKursi?fmt2(obsP/totalKursi):'-',(estAktif?'estimasi pelamar/kursi · ':'pelamar BKN/kursi · ')+demandText+' kursi','gold')+
    kpi('▤','Kursi',fmt(totalKursi),'snapshot formasi 8 Des · '+fmt(groups.length)+' penempatan dari '+fmt(raw.length)+' baris','blue');
  if(msAktif){const o=el('i-sort')&&el('i-sort').querySelector('option[value="proj-desc"]');if(o)o.textContent='MS terbanyak (alokasi)'}
  if(msAktif)el('instansi-kpis').innerHTML=
   kpi('≈',resmiMs.total_pelamar!=null?'Pelamar resmi '+shortDate(resmiMs.tanggal)+' '+resmiMs.waktu_wib:'Submit resmi '+shortDate(resmiMs.tanggal)+' '+resmiMs.waktu_wib,resmiMs.total_pelamar!=null?fmt(resmiMs.total_pelamar):fmt(resmiMs.total_submit),resmiMs.total_pelamar!=null?fmt(resmiMs.belum_submit)+' belum submit · '+fmt(resmiMs.total_submit)+' submit · SSCASN '+resmiMsLabel+' · belum dicocokkan ke unggahan asli':'total pelamar resmi belum dirilis · estimasi titik BKN '+stamp+': '+fmt(obsP)+' pelamar · SSCASN '+resmiMsLabel+' · belum dicocokkan ke unggahan asli','navy')+
   kpi('⊂','Verifikasi berkas SSCASN '+shortDate(resmiMs.tanggal)+' '+resmiMs.waktu_wib,fmt(resmiMs.memenuhi_syarat)+' MS · '+fmt(resmiMs.tidak_memenuhi_syarat)+' TMS','belum diverifikasi '+fmt(resmiMs.belum_diverifikasi)+' · '+fmt1(resmiMs.memenuhi_syarat/resmiMs.total_submit*100)+'% MS, '+fmt1(resmiMs.tidak_memenuhi_syarat/resmiMs.total_submit*100)+'% TMS, '+fmt1(resmiMs.belum_diverifikasi/resmiMs.total_submit*100)+'% belum diverifikasi dari '+fmt(resmiMs.total_submit)+' submit','blue')+
   kpi('×','Keketatan MS '+shortDate(resmiMs.tanggal)+' '+resmiMs.waktu_wib,totalKursi?fmt2(resmiMs.memenuhi_syarat/totalKursi):'-','MS/kursi · '+demandText+' kursi · bukan pelamar/TMS','gold')+
   kpi('▤','Kursi',fmt(totalKursi),'snapshot formasi 8 Des · '+fmt(groups.length)+' penempatan dari '+fmt(raw.length)+' baris','blue');
  el('penimbang-copy').textContent=(mode==='submit'
   ?(jenisPelamar?'Pangsa tiap formasi memakai pelamar per formasi dari '+cfg.sumber+' ('+cfg.label+'; RADAR tanpa tanggal rilis, radarcpns.cv 30 Des 2026 untuk 31 formasi Statistisi Ahli Pertama KKP), lalu dikalikan total pelamar '+baseLabel+' ('+fmt(baseP)+'). Total kolom '+fmt(sourceTotal)+' pelamar berada di bawah pelamar '+(resmiAktif?'final 27 Des 23.59 ('+fmt(baseP)+')':'resmi '+shortDate(M.submitDate)+' '+M.submitTime+' ('+fmt(pressure.pelamar)+')')+', jadi angka hanya untuk pangsa relatif. Formasi dengan pangsa pelamar lebih besar dari pangsa kursinya memperoleh keketatan lebih tinggi.':'Pangsa tiap formasi memakai submit per formasi '+shortDate(cfg.tanggal)+' ('+cfg.label+', '+cfg.sumber+'), lalu dikalikan total pelamar '+baseLabel+' ('+fmt(baseP)+'). Formasi dengan pangsa submit lebih besar dari pangsa kursinya memperoleh keketatan lebih tinggi.')
   :(mode==='model'?'Pangsa tiap formasi memakai model alokasi yang lolos uji silang (kursi × exp(fitur·koefisien), dinormalisasi). Keketatan tiap formasi berbeda menurut gaji, jenjang, keluasan jurusan, dan pulau penempatannya.':'Belum ada submit per formasi untuk instansi ini, dan model alokasi ridge tidak lolos uji silang (galat median pangsa tidak turun minimal sepertiga dari pangsa kursi), jadi model tidak diterapkan. Pangsa = kursi/total kursi untuk semua formasi: angka ini tidak membedakan formasi.'))+(sourceNote?' '+sourceNote:'');
  if(msAktif)el('penimbang-copy').textContent=(mode==='model'?'Pangsa tiap formasi memakai model alokasi yang lolos uji silang (kursi × exp(fitur·koefisien), dinormalisasi).':'Belum ada pangsa per formasi untuk instansi ini, dan model alokasi ridge tidak lolos uji silang, jadi pangsa = kursi/total kursi. Angka ini tidak membedakan formasi.')+' Alokasi memakai total MS resmi '+resmiMsLabel+' ('+fmt(resmiMs.memenuhi_syarat)+' MS), bukan total pelamar; formasi dengan pangsa lebih besar dari pangsa kursinya memperoleh keketatan MS lebih tinggi.'+(sourceNote?' '+sourceNote:'');
  el('factor-body').innerHTML=factorRows().map(f=>'<tr><td>'+f[0]+'</td><td>'+esc(f[1])+'</td><td>'+esc(f[2])+'</td><td>'+esc(f[3])+'</td></tr>').join('');
  el('factor-note').textContent='Hanya faktor dari model yang lolos yang ditampilkan dengan koefisien; tidak ada bobot usulan. Gate lulus: semua split gate di data/model-alokasi.js harus lolos (within: galat median dan TV turun serta Spearman naik; antarinstansi: galat median turun). Hasil gate: '+((MODEL.cv||[]).filter(c=>c.gate).map(c=>c.split+': galat median '+fmt1(c.galatBaseline*100)+'%→'+fmt1(c.galatModel*100)+'%, TV '+fmt2(c.tvBaseline)+'→'+fmt2(c.tvModel)+(c.kind==='within'?', Spearman '+fmt2(c.spearBaseline)+'→'+fmt2(c.spearModel):'')).join('; '))+'. Set 2021–2024 hanya diagnostik dan tidak dipakai karena definisinya berbeda. VIF set 2026 (gaji, jenjang, lokasi, dst.): '+Object.entries(MODEL.vifSetA||{}).map(([k,v])=>k+' '+fmt2(v)).join(', ')+'. Sumber angka: data/model-alokasi.js, dibuat tools/kalibrasi-model.mjs.';
  el('instansi-note').textContent='Angka pelamar dan submit halaman ini adalah '+(resmiAktif?'angka final penutupan resmi KKP 27 Des 2026 23.59.59 WIB (diumumkan 28 Des 2026)':(estAktif?'estimasi titik BKN '+stamp+' (total nasional BKN '+stamp+'; rincian 22 instansi non-KKP dibagi sebanding proporsi BKN '+prevLabel+', tanpa selang, bukan angka resmi BKN per instansi)':'angka teramati snapshot BKN '+stamp))+' ('+fmt(baseP)+' pelamar, '+fmt(resmiAktif?Number(resmi.total_submit):(obsS!=null?obsS:obsP))+' submit), bukan proyeksi. '+(mode==='submit'?(jenisPelamar?'Pangsa tiap formasi memakai pelamar per formasi dari '+cfg.sumber+' ('+cfg.label+'; RADAR tanpa tanggal rilis, radarcpns.cv 30 Des 2026 untuk 31 formasi Statistisi Ahli Pertama KKP), lalu dikalikan total pelamar '+baseLabel+' ('+fmt(baseP)+'). Total kolom '+fmt(sourceTotal)+' pelamar berada di bawah pelamar '+(resmiAktif?'final 27 Des 23.59 ('+fmt(baseP)+')':'BKN '+stamp+' ('+fmt(pressure.pelamar)+')')+', jadi angka hanya untuk pangsa relatif. Formasi dengan pangsa pelamar lebih besar dari pangsa kursinya memperoleh keketatan lebih tinggi. ':'Pangsa tiap formasi memakai submit per formasi '+shortDate(cfg.tanggal)+' ('+cfg.label+', '+cfg.sumber+'), lalu dikalikan total pelamar '+baseLabel+' ('+fmt(baseP)+'). Formasi dengan pangsa submit lebih besar dari pangsa kursinya memperoleh keketatan lebih tinggi. '):(mode==='model'?'Pangsa tiap formasi memakai model alokasi yang lolos uji silang (kursi × exp(fitur·koefisien), dinormalisasi). Keketatan tiap formasi berbeda menurut gaji, jenjang, keluasan jurusan, dan pulau penempatannya. ':'Belum ada submit per formasi untuk instansi ini, dan model alokasi ridge tidak lolos uji silang (galat median pangsa tidak turun minimal sepertiga dari pangsa kursi), jadi model tidak diterapkan. Pangsa = kursi/total kursi untuk semua formasi: angka ini tidak membedakan formasi. '))+(sourceNote?' '+sourceNote:'')+'Kolom Pelamar/Submit PDF adalah angka asli sumber per formasi, bukan angka BKN terbaru. Angka alokasi per formasi memakai pangsa formasi dikali total pelamar instansi, sehingga hanya perkiraan alokasi, bukan angka resmi BKN per formasi dan bukan peluang lolos.';
  if(msAktif){
   const allocMode=mode==='model'?'model alokasi yang lolos uji silang':'pangsa kursi (model tidak lolos uji silang)';
   el('instansi-note').textContent='Angka resmi level instansi dari SSCASN '+resmiMsLabel+' (data pengguna; belum dicocokkan ke unggahan asli): '+(resmiMs.total_formasi!=null?'Total Formasi '+fmt(resmiMs.total_formasi)+' (sama dengan '+fmt(totalKursi)+' kursi kebutuhan), ':'')+(resmiMs.total_pelamar!=null?fmt(resmiMs.total_pelamar)+' pendaftar, ':'total pelamar resmi belum dirilis, ')+fmt(resmiMs.total_submit)+' submit'+(resmiMs.belum_submit!=null?' ('+fmt(resmiMs.belum_submit)+' belum submit)':'')+', '+fmt(resmiMs.memenuhi_syarat)+' memenuhi syarat (MS), '+fmt(resmiMs.tidak_memenuhi_syarat)+' tidak memenuhi syarat (TMS), dan '+fmt(resmiMs.belum_diverifikasi)+' belum diverifikasi; '+fmt(resmiMs.memenuhi_syarat)+' + '+fmt(resmiMs.tidak_memenuhi_syarat)+' + '+fmt(resmiMs.belum_diverifikasi)+' = '+fmt(resmiMs.total_submit)+' submit. Keketatan halaman ini dihitung dari MS/kursi ('+fmt(resmiMs.memenuhi_syarat)+' / '+demandText+' = '+(totalKursi?fmt2(resmiMs.memenuhi_syarat/totalKursi):'-')+'x), bukan dari pelamar atau TMS; TMS tidak ikut bersaing. Rincian resmi MS per formasi tidak tersedia, jadi alokasi MS per formasi memakai '+allocMode+' dikali total MS '+fmt(resmiMs.memenuhi_syarat)+' ('+shortDate(resmiMs.tanggal)+'); angka per formasi adalah estimasi alokasi, bukan angka resmi per formasi. Angka BKN '+stamp+' untuk instansi ini adalah estimasi titik '+fmt(obsP)+' pelamar dan '+fmt(obsS!=null?obsS:obsP)+' submit, tidak dipakai untuk keketatan MS.';
  }
  if(hutHit)el('instansi-note').textContent+=' Formasi bertanda Belum optimal berasal dari rekap resmi Kemenhut per satuan kerja (Optimal berarti pelamar sudah memenuhi kebutuhan formasi): pangsa modelnya diturunkan separuh (faktor 0,5) lalu dinormalisasi ulang ke total instansi; '+fmt(hutHit)+' formasi disesuaikan. Faktor 0,5 adalah asumsi penyesuaian dari label kualitatif rekap, bukan angka pelamar terukur.';
  if(minimHit)el('instansi-note').textContent+=' Formasi bertanda minim peminat berasal dari daftar resmi Polri (periode pendaftaran awal): pangsa modelnya diturunkan separuh (faktor 0,5) lalu dinormalisasi ulang ke total instansi; '+fmt(minimHit)+' formasi disesuaikan. Faktor 0,5 adalah asumsi penyesuaian dari label kualitatif, bukan angka pelamar terukur.';
  // Info KKP: kolom pelamar memakai RADAR + radarcpns.cv 30 Des 2026 (31 formasi Statistisi Ahli Pertama); Instagram @kkpgoid 16 Des 2026 menyebut 46 formasi tanpa pelamar, sedangkan RADAR mencatat 20 baris pelamar 0.
  if(name==='Kementerian Kelautan dan Perikanan'){
   if(resmiAktif)el('instansi-note').textContent+=' Pendaftaran CPNS Kementerian Kelautan dan Perikanan T.A 2026 resmi ditutup 27 Des 2026 23.59.59 WIB; angka final penutupan: '+fmt(resmi.total_pelamar)+' pelamar, '+fmt(resmi.total_submit)+' submit ('+fmt(resmi.belum_submit)+' belum submit), memenuhi syarat '+fmt(resmi.memenuhi_syarat)+', tidak memenuhi syarat (TMS) '+fmt(resmi.tidak_memenuhi_syarat)+', dan belum diverifikasi '+fmt(resmi.belum_diverifikasi)+'; proses verifikasi berkas masih berlangsung. Angka resmi level instansi dari unggahan Biro SDM Aparatur dan Organisasi KKP (sdmao.kkp.go.id) yang diumumkan 28 Des 2026 (gambar mencantumkan "per tanggal 28 Desember 2026"; pengguna memastikan data ditarik 27 Des 23.59.59 WIB karena 28 Des tidak ada submit lagi), ditranskrip manual dari tangkapan layar 28 Des 2026 14.08 WIB dan belum dicocokkan ke unggahan asli; angka ini bukan bagian seri BKN, dan rincian resmi per formasi tidak tersedia sehingga alokasi pelamar per formasi memakai pangsa RADAR + radarcpns.cv dikali total pelamar final 27 Des 23.59.59 ('+fmt(resmi.total_pelamar)+').';
   el('instansi-note').textContent+=' Kolom Pelamar halaman ini berasal dari RADAR (RADAR.xlsx, bukan rilis resmi BKN) yang diperbarui dengan data submit radarcpns.cv 30 Des 2026 untuk 31 formasi Statistisi Ahli Pertama KKP (612 submit, 32 kursi, semua jalur UMUM; sebelumnya 399 pelamar pada RADAR): total '+fmt(sourceTotal)+' pelamar untuk 606 formasi (10 baris pertama RADAR tercatat dalam ribuan, 7.133 berarti 7.133 pelamar, dikoreksi sesuai kolom Rasio; 575 baris lain tetap data RADAR), hanya dipakai untuk pangsa relatif; alokasi per formasi memakai total pelamar '+baseLabel+' ('+fmt(baseP)+'). RADAR mencatat 20 baris pelamar 0 dari 606, sedangkan Instagram resmi @kkpgoid (16 Des 2026) menyebut 46 formasi CPNS KKP 2026 belum memiliki pelamar di 5 unit organisasi (pengelolaan kelautan, pengawasan perikanan, pengendalian mutu, dukungan teknis), dengan periode pendaftaran 29 November-21 Desember 2026 (sebelum perpanjangan). Daftar 46 formasi resmi tidak dirilis, jadi selisih 20 vs 46 belum direkonsiliasi; keketatan instansi '+(resmiAktif?'final 27 Des 23.59.59':'BKN 27 Des')+' ≈'+fmt2(baseP/totalKursi)+' pelamar/kursi.';
  }
  if(name==='Kementerian Pendidikan Tinggi, Sains, dan Teknologi')el('instansi-note').textContent+=' Kolom Pelamar pada PDF Kemdiktisaintek (data 18 Des, 53.503 submit) diperlakukan sebagai submit, bukan angka pelamar BKN; 361 baris kuota PDF bergeser dari snapshot formasi 8 Des (+243/-243) dengan total per jabatan tetap 10.456.';
  if(name==='Kementerian Pertanian'&&window.CPNS_KEMENTAN){const K=window.CPNS_KEMENTAN;el('instansi-note').textContent+=' PDF statistik pelamar Kementerian Pertanian per '+date(K.tanggal)+' mencatat '+fmt(K.jabatan)+' jabatan, '+fmt(K.formasi)+' formasi, dan '+fmt(K.submit)+' submit. PDF hanya memuat rincian per jabatan (tanpa unit, lokasi, atau jalur), jadi tidak dipakai mengalokasikan submit per formasi; estimasi titik '+stamp+' untuk instansi ini: '+fmt(pressure.pelamar)+' pelamar, '+fmt(pressure.submit)+' submit.'}
  bind();
 }
 let page=0,view=groups.slice().sort((a,b)=>b.kursi-a.kursi||a.jabatan.localeCompare(b.jabatan,'id'));
 const size=50;
 function draw(){
  const part=view.slice(page*size,page*size+size);
  el('instansi-body').innerHTML=part.map(g=>'<tr><td><div class="job-title">'+esc(g.jabatan)+'</div>'+(g.flagMin?'<div class="subtext">Minim peminat (info resmi Polri)</div>':'')+(g.flagBelum?'<div class="subtext">Belum optimal (rekap Kemenhut)</div>':'')+'</td><td>'+esc(g.unit)+'</td><td>'+esc([...g.jenjang].join('; ')||'-')+'</td><td class="qty">'+fmt(g.kursi)+'</td><td class="qty">'+(g.submitObs!=null?fmt(g.submitObs):'—')+'</td><td class="qty">'+(g.submitObs!=null?fmt2(g.submitObs/g.kursi)+'×':'—')+'</td><td class="ratio-value">≈'+fmt(Math.round(baseP*g.share))+'</td><td class="ratio-value">'+fmt2(baseP*g.share/g.kursi)+'<small class="range">'+(msAktif?'MS/kursi':'pendaftar/kursi')+'</small></td></tr>').join('');
  const pages=Math.max(1,Math.ceil(view.length/size));
  page=Math.min(page,pages-1);
  el('result-count').textContent=fmt(view.length);
  el('result-kursi').textContent=fmt(view.reduce((a,g)=>a+g.kursi,0));
  el('result-context').textContent='Dari '+fmt(groups.length)+' penempatan dan '+fmt(raw.length)+' baris formasi.';
  el('page-status').textContent='Halaman '+(page+1)+' dari '+pages;
  el('page-label').textContent=(page*size+1)+'–'+Math.min(view.length,(page+1)*size)+' dari '+view.length;
  el('page-prev').disabled=page===0;el('page-next').disabled=page>=pages-1;
  el('no-results').hidden=view.length>0;el('instansi-body').hidden=view.length===0;
 }
 let sortState={key:'kursi',dir:-1};
 const sortVal={jabatan:g=>g.jabatan,unit:g=>g.unit,jenjang:g=>[...g.jenjang].join('; '),kursi:g=>g.kursi,submitPdf:g=>g.submitObs,ketPdf:g=>g.submitObs!=null?g.submitObs/g.kursi:null,proj:g=>g.share,ket:g=>g.share/g.kursi};
 function applySort(list){
  const val=sortVal[sortState.key]||sortVal.kursi;
  return list.sort((a,b)=>{
   const av=val(a),bv=val(b);
   if(av==null&&bv==null)return 0;
   if(av==null)return 1;
   if(bv==null)return -1;
   let c=typeof av==='string'?av.localeCompare(bv,'id'):av-bv;
   if(c===0)c=b.kursi-a.kursi||a.jabatan.localeCompare(b.jabatan,'id');
   return c*sortState.dir});
 }
 function syncSortUI(){
  document.querySelectorAll('.instansi-table thead th[data-key]').forEach(th=>{
   const on=th.dataset.key===sortState.key;
   th.classList.toggle('sort-active',on);
   const a=th.querySelector('.sort-arrow');if(a)a.textContent=on?(sortState.dir>0?'▲':'▼'):'↕';
  });
  const preset=sortState.key+'-'+(sortState.dir<0?'desc':'asc');
  const sel=el('i-sort');
  sel.value=[...sel.options].some(o=>o.value===preset)?preset:preset==='jabatan-asc'?'jabatan':'custom';
 }
 function filter(){
  const q=norm(el('i-search').value),prodi=el('i-prodi').value;
  const nMin=Number(el('i-need-min').value)||0,nMaxRaw=el('i-need-max').value,nMax=nMaxRaw===''?Infinity:Number(nMaxRaw);
  view=groups.filter(g=>(!q||norm(g.jabatan+' '+g.unit+' '+[...g.jenjang].join(' ')+' '+[...g.prodiSet].join(' ')).includes(q))&&(!prodi||g.prodiSet.has(prodi))&&g.kursi>=nMin&&g.kursi<=nMax);
  applySort(view);
  page=0;draw();
 }
 function bind(){
  const ps=el('i-prodi');
  if(ps.options.length<=1){const all=[...new Set(groups.flatMap(g=>[...g.prodiSet]))].sort((a,b)=>a.localeCompare(b,'id'));ps.innerHTML='<option value="">Semua prodi</option>'+all.map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('')}
  el('i-search').addEventListener('input',filter);
  el('i-prodi').addEventListener('change',filter);
  el('i-sort').addEventListener('change',()=>{
   const v=el('i-sort').value;
   const map={'kursi-desc':['kursi',-1],'ket-desc':['ket',-1],'ket-asc':['ket',1],'proj-desc':['proj',-1],'jabatan':['jabatan',1]};
   if(map[v]){sortState={key:map[v][0],dir:map[v][1]};syncSortUI()}
   filter();
  });
  document.querySelectorAll('.instansi-table thead th[data-key]').forEach(th=>{
   th.classList.add('sortable');th.title='Klik untuk mengurutkan kolom ini';
   const sp=document.createElement('span');sp.className='sort-arrow';sp.textContent='↕';th.appendChild(sp);
   th.addEventListener('click',()=>{
    const key=th.dataset.key;
    if(sortState.key===key)sortState.dir*=-1;
    else sortState={key,dir:['jabatan','unit','jenjang'].includes(key)?1:-1};
    syncSortUI();filter();
   });
  });
  syncSortUI();
  el('i-need-min').addEventListener('input',filter);
  el('i-need-max').addEventListener('input',filter);
  el('reset-filter').addEventListener('click',()=>{el('i-search').value='';el('i-prodi').value='';sortState={key:'kursi',dir:-1};el('i-sort').value='kursi-desc';syncSortUI();el('i-need-min').value='';el('i-need-max').value='';filter();el('i-search').focus()});
  el('page-prev').addEventListener('click',()=>{if(page>0){page--;draw();scrollTo({top:0,behavior:'smooth'})}});
  el('page-next').addEventListener('click',()=>{if((page+1)*size<view.length){page++;draw();scrollTo({top:0,behavior:'smooth'})}});
  el('toggle-factors').addEventListener('click',e=>{const open=el('penimbang-body').hidden;el('penimbang-body').hidden=!open;e.currentTarget.setAttribute('aria-expanded',String(open));e.currentTarget.textContent=open?'Sembunyikan faktor':'Lihat faktor'});
  draw();
 }
 if(!cfg){allocateKursi();boot();return}
 showStatus('<div class="empty-icon">⌕</div><h2>Memuat rincian '+(jenisPelamar?'pelamar':'submit')+' per formasi</h2><p>Menyiapkan '+(jenisPelamar?'pelamar':'submit '+shortDate(cfg.tanggal))+' ('+cfg.sumber+') untuk alokasi.</p>');
 const script=document.createElement('script');
 script.src=cfg.src;
 script.onload=()=>{resmi=(window[cfg.global]||{}).resmi||null;allocateSubmit(cfg,window[cfg.global]);if(mode!=='submit')allocateKursi();boot()};
 script.onerror=()=>{allocateKursi();sourceNote='Berkas submit per formasi gagal dimuat; alokasi tidak memakai submit per formasi.';boot()};
 document.head.appendChild(script);
})();
