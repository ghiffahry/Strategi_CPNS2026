(()=>{
 const {META:M,fmt,fmt2,esc,norm,projectSeries}=window.CPNS,el=id=>document.getElementById(id),name=new URLSearchParams(location.search).get('nama')||'';
 const status=el('instansi-status'),content=el('instansi-content');
 const showStatus=html=>{content.hidden=true;status.hidden=false;status.innerHTML=html};
 const TREN=M.trend||{},row=(TREN.instansi||[]).find(x=>x.nama===name);
 if(!name||!row){
  showStatus('<div class="empty-icon">⌕</div><h2>Pilih instansi</h2><p>Buka proyeksi per formasi dari daftar berikut.</p><div class="saved-links">'+(TREN.instansi||[]).map(x=>'<a href="instansi.html?nama='+encodeURIComponent(x.nama)+'">'+esc(x.nama)+'</a>').join('')+'</div>');
  return;
 }
 const proj=projectSeries(row.pelamar);
 if(!proj){showStatus('<div class="empty-icon">!</div><h2>Proyeksi tidak tersedia</h2><p>Deret pelamar instansi ini belum punya cukup snapshot untuk diramal.</p>');return}
 const pressure=(M.pressure||[]).find(x=>x.instansi===name)||{},demand=Number(pressure.kebutuhan)||0;
 const raw=(window.CPNS_ROWS||[]).filter(r=>r[0]===name);
 if(!raw.length){showStatus('<div class="empty-icon">!</div><h2>Formasi tidak tersedia</h2><p>Snapshot formasi 8 Des tidak memuat baris untuk instansi ini.</p>');return}
 const groups=[],byKey=new Map();
 for(const r of raw){
  const key=(r[2]||'-')+'||'+(r[6]||'-'),kursi=Number(r[7])||0;
  if(kursi<=0)continue;
  let g=byKey.get(key);
  if(!g){g={jabatan:r[2]||'-',unit:r[6]||'-',jenjang:new Set(),kursi:0};byKey.set(key,g);groups.push(g)}
  g.kursi+=kursi;if(r[3])g.jenjang.add(r[3]);
 }
 const totalKursi=groups.reduce((a,g)=>a+g.kursi,0);
 const demandText=demand?fmt(demand):'-';
 const SEB={
  'Badan Gizi Nasional':{src:'data/sebaran-bgn.js',global:'CPNS_SEBARAN_BGN',jab:1,unit:2,submit:4,strip:true},
  'Kementerian Pendidikan Dasar dan Menengah':{src:'data/sebaran-kemendikdasmen.js',global:'CPNS_SEBARAN_KEMENDIKDASMEN',jab:1,unit:5,submit:6,strip:false}
 };
 let mode='kursi',sourceNote='';
 function allocateKursi(){for(const g of groups)g.share=g.kursi/totalKursi;mode='kursi'}
 function allocateSubmit(cfg,data){
  if(!data||!Array.isArray(data.baris)||!data.baris.length){sourceNote='Berkas submit per formasi tidak lengkap; alokasi memakai kursi.';return}
  const sub=new Map();let total=0;
  for(const b of data.baris){const key=norm(b[cfg.jab])+' @ '+norm(b[cfg.unit]),v=Number(b[cfg.submit])||0;sub.set(key,(sub.get(key)||0)+v);total+=v}
  if(!total){sourceNote='Submit per formasi kosong; alokasi memakai kursi.';return}
  let hit=0;
  for(const g of groups){const unit=cfg.strip?g.unit.split('|').slice(1).join(' - '):g.unit,v=sub.get(norm(g.jabatan)+' @ '+norm(unit));if(v!=null){g.share=v/total;hit++}}
  if(hit<groups.length*0.5){for(const g of groups)g.share=null;sourceNote='Submit per formasi tidak cocok dengan baris formasi; alokasi memakai kursi.';return}
  const known=groups.filter(g=>g.share!=null).reduce((a,g)=>a+g.share,0),rest=groups.filter(g=>g.share==null);
  if(rest.length){const left=Math.max(0,1-known),rk=rest.reduce((a,g)=>a+g.kursi,0);for(const g of rest)g.share=left*g.kursi/rk}
  mode='submit';
 }
 function boot(){
  if(mode==='kursi'&&sourceNote==='')allocateKursi();
  else if(mode!=='submit')allocateKursi();
  content.hidden=false;status.hidden=true;
  paint();
 }
 const kpi=(icon,label,value,small,cls)=>'<article class="kpi-card"><div class="kpi-top"><span class="kpi-icon '+cls+'">'+icon+'</span><span class="kpi-label">'+esc(label)+'</span></div><strong>'+value+'</strong><small>'+small+'</small></article>';
 const FACTORS=[
  [1,'Kebutuhan kursi per formasi','Offset','—','pengali','Formasi 8 Des · dipakai sebagai pengali, bukan bobot'],
  [2,'Keluasan jurusan yang memenuhi syarat','Internal','9','—','Formasi 8 Des · diuji silang, tidak lolos'],
  [3,'Jenjang pendidikan','Internal','5','—','Formasi 8 Des · diuji silang, tidak lolos'],
  [4,'Gaji dan tunjangan','Internal','7','—','Formasi 8 Des · diuji silang, tidak lolos'],
  [5,'Lokasi penempatan','Internal','8','—','Formasi 8 Des · diuji, arah tidak stabil antarinstitusi'],
  [6,'Jenis jabatan','Internal','5','—','Formasi 8 Des · belum diuji'],
  [7,'Syarat khusus','Internal','4','—','Pengumuman instansi · tidak diinput per formasi'],
  [8,'Prestise instansi','Internal','4','—','Penilaian · sama untuk semua formasi'],
  [9,'Pasokan lulusan jurusan','Eksternal','7','—','Data eksternal · belum ada'],
  [10,'Pasar kerja swasta bidang itu','Eksternal','3','—','Penilaian · tidak terukur'],
  [11,'Formasi substitusi instansi lain','Eksternal','6','—','Turunan formasi · belum diuji'],
  [12,'Persepsi ambang SKD','Eksternal','4','—','Sebaran Nilai · sama untuk semua formasi'],
  [13,'Kuota afirmasi dan prioritas','Eksternal','4','—','Formasi 8 Des · diuji silang, tidak lolos'],
  [14,'Publisitas formasi','Eksternal','4','—','Penilaian · tidak terukur'],
  [15,'Laju harian pelamar instansi','Tren','7','—','Snapshot · sama untuk semua formasi'],
  [16,'Percepatan menjelang tenggat','Tren','5','—','Snapshot · sama untuk semua formasi'],
  [17,'Rasio submit per pelamar','Tren','5','—','Snapshot · sama untuk semua formasi'],
  [18,'Pelamar per kursi instansi','Tren','5','—','Snapshot · sama untuk semua formasi'],
  [19,'Pembanding instansi 2024','Tren','4','—','Dashboard · sama untuk semua formasi'],
  [20,'Konsentrasi pelamar antarformasi','Tren','4','—','Hanya 2 instansi punya submit per formasi'],
  [21,'SKB non-CAT','Internal','3','—','Pengumuman · belum diinput'],
  [22,'Instansi atau formasi baru','Internal','2','—','Pembanding 2024 · sama untuk semua formasi'],
  [23,'Syarat bahasa (TOEFL)','Internal','3','—','Pengumuman · belum diinput'],
  [24,'Akreditasi prodi dan IPK minimum','Internal','3','—','Pengumuman · belum diinput'],
  [25,'Ikatan dinas atau masa tugas','Internal','2','—','Pengumuman · belum diinput'],
  [26,'Jarak domisili pelamar','Eksternal','3','—','Tidak ada data pelamar'],
  [27,'Tumpang tindih jadwal seleksi','Eksternal','2','—','Tidak ada data'],
  [28,'Viralitas media sosial','Eksternal','2','—','Tidak terukur'],
  [29,'Kanibalisasi antarformasi','Tren','3','—','Turunan formasi · belum diuji'],
  [30,'Pelamar ulang seleksi sebelumnya','Tren','2','—','Tidak ada data']
 ];
 function paint(){
  document.title=name+' | Proyeksi Formasi | StrategicPNS2026';
  el('instansi-title').textContent=name;
  el('instansi-copy').textContent='Proyeksi 21 Des untuk '+groups.length+' penempatan. Angka instansi dibagi ke tiap formasi memakai '+(mode==='submit'?'pangsa submit 13 Des':'pangsa kursi')+', lalu dikali proyeksi instansi.';
  el('instansi-kpis').innerHTML=
   kpi('≈','Proyeksi 21 Des',fmt(Math.round(proj.y)),'pelamar = submit · selang 95% '+fmt(Math.round(proj.lo))+'–'+fmt(Math.round(proj.hi)),'navy')+
   kpi('×','Keketatan',totalKursi?fmt2(proj.y/totalKursi):'-','pendaftar/kursi · '+demandText+' kursi','gold')+
   kpi('▤','Kursi',fmt(totalKursi),'snapshot formasi 8 Des','blue')+
   kpi('≡','Baris formasi',fmt(groups.length),fmt(raw.length)+' baris sebelum digabung','plum');
  el('penimbang-copy').textContent=(mode==='submit'
   ?'Pangsa tiap formasi memakai submit per formasi 13 Des ('+(name==='Badan Gizi Nasional'?'BGN':'Kemendikdasmen')+'), lalu diskalakan ke proyeksi instansi 21 Des. Penimbang 1,00× berarti pangsa formasi sama dengan pangsa kursinya.'
   :'Belum ada submit per formasi untuk instansi ini; data mentah sscasn 8 Des hanya memuat jumlah kursi. Pangsa = kursi/total kursi, jadi penimbang 1,00× untuk semua formasi. Ini alokasi, bukan ramalan formasi.')+(sourceNote?' '+sourceNote:'');
  el('factor-body').innerHTML=FACTORS.map(f=>'<tr><td>'+f[0]+'</td><td>'+esc(f[1])+'</td><td>'+f[2]+'</td><td>'+f[3]+'</td><td>'+f[4]+'</td><td>'+esc(f[5])+'</td></tr>').join('');
  el('factor-note').textContent='Bobot usulan adalah penilaian, bukan estimasi: faktor 2–20 berjumlah 100, faktor 21–30 sudah dinormalkan ×0,74. Kriteria lulus tidak terpenuhi, sehingga bobot dipakai tidak ada; penimbang tiap baris tetap memakai pangsa submit per formasi (BGN dan Kemendikdasmen) atau alokasi kursi (21 instansi lain).';
  el('instansi-note').textContent='Proyeksi 21 Des memakai drift: angka 15 Des ditambah laju rata-rata sejak 1 Des × 6,4 hari. Selang 95% dari galat ramalan satu langkah. Asumsi tenggat: seluruh pelamar menyelesaikan submit, jadi pelamar = submit. Jumlah proyeksi seluruh baris sama dengan proyeksi instansi sebelum pembulatan. '+(mode==='kursi'?'Karena pangsa = kursi, keketatan semua formasi sama; angka ini tidak membedakan formasi. ':'Angka per formasi mengandaikan pola submit 13 Des bertahan sampai 21 Des; pola itu tidak diuji karena hanya ada satu snapshot per formasi. ')+'Bukan angka resmi BKN dan bukan peluang lolos.';
  bind();
 }
 let page=0,view=groups.slice().sort((a,b)=>b.kursi-a.kursi||a.jabatan.localeCompare(b.jabatan,'id'));
 const size=50;
 function draw(){
  const part=view.slice(page*size,page*size+size),ratio=g=>g.share/(g.kursi/totalKursi);
  el('instansi-body').innerHTML=part.map(g=>'<tr><td><div class="job-title">'+esc(g.jabatan)+'</div></td><td>'+esc(g.unit)+'</td><td>'+esc([...g.jenjang].join('; ')||'-')+'</td><td class="qty">'+fmt(g.kursi)+'</td><td class="penimbang" title="pangsa proyeksi dibagi pangsa kursi">'+fmt2(ratio(g))+'×</td><td class="ratio-value">≈'+fmt(Math.round(proj.y*g.share))+'<small class="range">'+fmt(Math.round(proj.lo*g.share))+'–'+fmt(Math.round(proj.hi*g.share))+'</small></td><td class="ratio-value">'+fmt2(proj.y*g.share/g.kursi)+'<small class="range">pendaftar/kursi</small></td></tr>').join('');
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
 function filter(){
  const q=norm(el('i-search').value);
  view=groups.filter(g=>!q||norm(g.jabatan+' '+g.unit+' '+[...g.jenjang].join(' ')).includes(q)).sort((a,b)=>b.kursi-a.kursi||a.jabatan.localeCompare(b.jabatan,'id'));
  page=0;draw();
 }
 function bind(){
  el('i-search').addEventListener('input',filter);
  el('reset-filter').addEventListener('click',()=>{el('i-search').value='';filter();el('i-search').focus()});
  el('page-prev').addEventListener('click',()=>{if(page>0){page--;draw();scrollTo({top:0,behavior:'smooth'})}});
  el('page-next').addEventListener('click',()=>{if((page+1)*size<view.length){page++;draw();scrollTo({top:0,behavior:'smooth'})}});
  el('toggle-factors').addEventListener('click',e=>{const open=el('penimbang-body').hidden;el('penimbang-body').hidden=!open;e.currentTarget.setAttribute('aria-expanded',String(open));e.currentTarget.textContent=open?'Sembunyikan faktor':'Lihat 30 faktor'});
  draw();
 }
 const cfg=SEB[name];
 if(!cfg){allocateKursi();boot();return}
 showStatus('<div class="empty-icon">⌕</div><h2>Memuat rincian submit per formasi</h2><p>Menyiapkan submit 13 Des untuk alokasi.</p>');
 const script=document.createElement('script');
 script.src=cfg.src;
 script.onload=()=>{allocateSubmit(cfg,window[cfg.global]);if(mode!=='submit')allocateKursi();boot()};
 script.onerror=()=>{allocateKursi();sourceNote='Berkas submit per formasi gagal dimuat; alokasi memakai kursi.';boot()};
 document.head.appendChild(script);
})();
