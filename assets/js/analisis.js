(async()=>{
 const C=window.CPNS,{META:M,fmt,fmt1,fmt2,esc,norm,agencyPressure,saved,toggleSaved,analysisUrl,date,ratioLabel,countUp,isEst}=C;
 const el=id=>document.getElementById(id),params=new URLSearchParams(location.search),id=params.get('id');
 const compareAction=document.querySelector('.intro-actions a[href="#compare"]');
 function showEmpty(message=''){
  el('analysis-empty').hidden=false;el('analysis-main').hidden=true;
  if(compareAction)compareAction.hidden=true;
  const error=el('analysis-load-error');error.textContent=message;error.hidden=!message;
 }
 function loadBundle(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error('Gagal memuat '+src));document.head.append(script)})}
 const hasContext=Boolean(id||saved().length||params.get('f'));
 if(!hasContext){showEmpty();return}
 el('analysis-empty').hidden=false;el('analysis-main').hidden=true;
 el('analysis-empty').querySelector('h2').textContent='Menyiapkan analisis';
 el('analysis-empty').querySelector('p').textContent='Memuat data formasi dan lulusan…';
 try{await Promise.all(['data/estimasi.js','data/lulusan-riwayat.js','data/formasi.js'].map(loadBundle))}
 catch{showEmpty('Data analisis gagal dimuat. Periksa koneksi lalu muat ulang halaman.');return}
 const R=window.CPNS_ROWS||[],yearsData=window.CPNS_LULUSAN_RIWAYAT,estimate=window.CPNS_ESTIMASI;
 if(!R.length||!estimate?.meta||!Array.isArray(estimate.prodi)||!yearsData||!Array.isArray(yearsData.rows)){showEmpty('Berkas data analisis tidak lengkap. Periksa koneksi lalu muat ulang halaman.');return}
 C.ROWS=R;C.EST=estimate;
 const yearMap=window.CPNS_ESTIMASI_BY_YEAR||{[String(C.EST.meta.tahun_lulusan)]:C.EST},latest=Object.keys(yearMap).sort((a,b)=>Number(a)-Number(b)).pop(),E=yearMap[params.get('year')]||yearMap[latest]||C.EST;
 let f=null;try{const row=id?R.find(x=>x[11]===id):R.find(x=>saved().includes(x[11]));f=row?C.payloadFor(row):JSON.parse(params.get('f')||'null')}catch{}
 if(!f||!Array.isArray(f.majors)){
  showEmpty(id?'Formasi tidak ditemukan pada snapshot ini. Cari ulang dari halaman Cari Formasi.':'');
  const rows=saved().map(key=>R.find(row=>row[11]===key)).filter(Boolean);
  el('saved-links').innerHTML=rows.slice(0,8).map(row=>'<a href="'+analysisUrl(row)+'">'+esc(row[2])+' · '+esc(row[0])+'</a>').join('');return;
 }
 el('analysis-empty').hidden=true;el('analysis-main').hidden=false;
 if(compareAction)compareAction.hidden=false;
 const salary=f.salaryMin!=null&&f.salaryMax!=null?'Rp '+fmt(f.salaryMin)+' sampai Rp '+fmt(f.salaryMax):'Tidak dicantumkan';
 el('selected-formation').innerHTML='<div class="formation-head"><div><p class="eyebrow">Formasi terpilih</p><h2>'+esc(f.job)+'</h2><p>'+esc(f.agency)+' · '+esc(f.type)+' · '+esc(f.unit)+'</p></div><div class="formation-actions"><span class="need-pill">'+fmt(f.need)+' kebutuhan</span><button class="button button-secondary" id="save-current" type="button">Simpan formasi</button></div></div><div class="formation-details"><div><span>Lokasi</span><strong>'+esc(f.province||'Tidak diketahui')+'</strong></div><div><span>Kualifikasi</span><strong>'+esc(f.degree||'Tidak tersedia')+'</strong></div><div><span>Rentang gaji</span><strong>'+esc(salary)+'</strong></div></div>';
 const qualification=norm(f.degree),levels=[];
 if(/DIPLOMA IV|D IV|D4/.test(qualification))levels.push('D4');
 if(/DIPLOMA III|D III|D3/.test(qualification))levels.push('D3');
 if(/DIPLOMA II|D II|D2/.test(qualification))levels.push('D2');
 if(/DIPLOMA I|D I |D1/.test(qualification))levels.push('D1');
 if(/S 1|S1|SARJANA/.test(qualification))levels.push('S1');
 if(/S 2|S2|MAGISTER/.test(qualification))levels.push('S2','S2 Terapan');
 if(/S 3|S3|DOKTOR/.test(qualification))levels.push('S3');
 if(!levels.length)levels.push(...new Set(E.prodi.map(row=>row.jenjang)));
 const accepted=new Set(f.majors.map(norm)),byMajor=new Map();
 E.prodi.forEach((row,index)=>{
  if(!accepted.has(norm(row.prodi))||!levels.includes(row.jenjang))return;
  const key=norm(row.prodi);if(!byMajor.has(key))byMajor.set(key,{name:row.prodi,indices:[]});byMajor.get(key).indices.push(index);
 });
 const majorOptions=[...new Set(f.majors)].map(name=>byMajor.get(norm(name))||{name,indices:[]}).sort((a,b)=>a.name.localeCompare(b.name,'id'));
 const availableMajorCount=majorOptions.filter(row=>row.indices.length).length;
 const provinceIndex=new Map(E.provinsi.map((row,index)=>[norm(row.nama),index]));
 const provinceSelect=el('analysis-province');
 provinceSelect.innerHTML=E.provinsi.map((row,index)=>'<option value="'+index+'">'+esc(row.nama)+'</option>').join('');
 const initialProvince=provinceIndex.get(norm(f.province));if(initialProvince!=null)provinceSelect.value=String(initialProvince);
 const provParam=Number(params.get('prov'));if(params.has('prov')&&Number.isInteger(provParam)&&provParam>=0&&provParam<E.provinsi.length)provinceSelect.value=String(provParam);
 const yearValues=(yearsData?.years||[]).map(Number).filter(Number.isFinite).sort((a,b)=>a-b);
 const startSelect=el('year-start'),endSelect=el('year-end');
 for(const select of [startSelect,endSelect])select.innerHTML=yearValues.map(year=>'<option value="'+year+'">'+year+'</option>').join('');
 if(yearValues.length){startSelect.value=String(yearValues[0]);endSelect.value=String(yearValues[yearValues.length-1])}
 if(params.has('from')&&yearValues.includes(Number(params.get('from'))))startSelect.value=params.get('from');
 if(params.has('to')&&yearValues.includes(Number(params.get('to'))))endSelect.value=params.get('to');
 const filterList=el('major-filter-list');
 filterList.innerHTML=majorOptions.map((row,index)=>'<label class="major-filter-item '+(row.indices.length?'':'unavailable')+'"><input type="checkbox" value="'+index+'" '+(row.indices.length?'checked':'disabled')+'><span>'+esc(row.name)+'</span><small>'+esc(row.indices.length?row.indices.map(i=>E.prodi[i].jenjang).join(' / '):'Data belum tersedia')+'</small></label>').join('');
 const majParam=params.get('maj');
 if(majParam!=null){const want=new Set(majParam.split(',').map(Number));filterList.querySelectorAll('input').forEach(input=>{if(!input.disabled)input.checked=want.has(Number(input.value))})}
 const historyLookup=new Map();
 if(yearsData?.rows)for(const row of yearsData.rows){const key=row[0]+'|'+row[1];historyLookup.set(key,row.slice(2))}
 const estimateBand=Number(E.meta.pita||0.15),pAgency=agencyPressure(f.agency);
 function datasetNote(){
  const S=window.CPNS_SURVEI_BPS,K=window.CPNS_KEMENDIKDASMEN,B=window.CPNS_BGN,D=window.CPNS_KEMDIKTISAINTEK,T=window.CPNS_KEMENTAN,box=el('dataset-note');
  let teks='';
  if(f.agency==='Badan Pusat Statistik'&&S){
   teks='Survei mandiri pelamar BPS 2026: '+fmt(S.n)+' respons ('+fmt(S.formasi[0].n)+' Statistisi, '+fmt(S.formasi[1].n)+' Pranata Komputer), '+fmt(S.statistika)+' dari S-1 Statistika. Jawa Barat '+fmt(S.jawaBarat)+', Bangka Belitung '+fmt(S.bangkaBelitung)+'. Sampel sukarela sampai '+date(S.cutoff)+', bukan acak; tanpa skor SKD atau status seleksi.';
  }else if(f.agency==='Kementerian Pendidikan Dasar dan Menengah'&&K){
   const units=K.unit||[],s=K.statistik||{},st=(K.statistisi||[])[0];
   const padat=[...units].sort((a,b)=>b.submit/b.kursi-a.submit/a.kursi)[0];
   const longgar=[...units].filter(u=>u.kursi>=20).sort((a,b)=>a.submit/a.kursi-b.submit/b.kursi)[0];
   const notes=['Rilis BKN '+date(K.tanggal)+': '+fmt(K.formasi)+' formasi, '+fmt(K.kursi)+' kursi, '+fmt(K.submit)+' submit, '+fmt(K.tanpaSubmit)+' formasi tanpa submit.','Median '+fmt(s.median)+' submit per formasi.'];
   if(padat)notes.push('Unit terpadat '+padat.nama+' '+fmt2(padat.submit/padat.kursi)+'x.');
   if(longgar)notes.push('Terlonggar '+longgar.nama+' '+fmt2(longgar.submit/longgar.kursi)+'x.');
   if(st)notes.push('Formasi Statistisi Ahli Pertama '+fmt(st.kursi)+' kursi, '+fmt(st.submit)+' submit.');
   notes.push('Submit per formasi, bukan peluang lolos.');
   teks=notes.join(' ');
  }else if(f.agency==='Badan Gizi Nasional'&&B){
   const units=B.unit||[],s=B.statistik||{},top=(B.teratas||[])[0];
   const padat=[...units].sort((a,b)=>b.submit/b.kursi-a.submit/a.kursi)[0];
   const longgar=[...units].filter(u=>u.kursi>=20).sort((a,b)=>a.submit/a.kursi-b.submit/b.kursi)[0];
   const notes=['Rilis BKN '+date(B.tanggal)+': '+fmt(B.formasi)+' baris formasi, '+fmt(B.kursi)+' kursi, '+fmt(B.submit)+' submit.','Median '+fmt(s.median)+' submit per formasi.'];
   if(padat)notes.push('Kelompok terpadat '+padat.nama+' '+fmt2(padat.submit/padat.kursi)+'x.');
   if(longgar)notes.push('Terlonggar '+longgar.nama+' '+fmt2(longgar.submit/longgar.kursi)+'x.');
   if(top)notes.push('Terpadat per formasi '+top.jabatan+' di '+top.unit.split(' - ')[0]+': '+fmt(top.submit)+' submit untuk '+fmt(top.kursi)+' kursi.');
   notes.push('Submit per formasi, bukan peluang lolos.');
   teks=notes.join(' ');
  }else if(f.agency==='Kementerian Pendidikan Tinggi, Sains, dan Teknologi'&&D){
   const units=D.unit||[],s=D.statistik||{};
   const padat=[...units].sort((a,b)=>b.submit/b.kursi-a.submit/a.kursi)[0];
   const longgar=[...units].filter(u=>u.kursi>=20).sort((a,b)=>a.submit/a.kursi-b.submit/b.kursi)[0];
   const notes=['PDF Kemdiktisaintek '+date(D.tanggal)+': '+fmt(D.formasi)+' baris formasi, '+fmt(D.kursi)+' kursi, '+fmt(D.submit)+' submit (kolom Pelamar PDF diperlakukan sebagai submit), '+fmt(D.tanpaSubmit)+' baris tanpa submit.','Median '+fmt(s.median)+' submit per baris.'];
   if(padat)notes.push('Unit terpadat '+padat.nama+' '+fmt2(padat.submit/padat.kursi)+'x.');
   if(longgar)notes.push('Terlonggar '+longgar.nama+' '+fmt2(longgar.submit/longgar.kursi)+'x.');
   notes.push('Submit per formasi, bukan peluang lolos.');
   teks=notes.join(' ');
  }else if(f.agency==='Kementerian Pertanian'&&T){
   teks='PDF Kementerian Pertanian '+date(T.tanggal)+': '+fmt(T.jabatan)+' jabatan, '+fmt(T.formasi)+' formasi, '+fmt(T.submit)+' submit. PDF hanya memuat rincian per jabatan tanpa unit, lokasi, atau jalur, jadi tidak dipakai untuk submit per formasi.';
  }
  box.hidden=!teks;box.textContent=teks;
 }
 function selectedMajorOptions(){return majorOptions.filter((row,index)=>row.indices.length&&filterList.querySelectorAll('input')[index]?.checked)}
 let kpiAnimated=false;
 function render(){
  const from=Number(startSelect.value),to=Number(endSelect.value),province=Number(provinceSelect.value),selected=selectedMajorOptions(),years=yearValues.filter(year=>year>=from&&year<=to),first=yearValues.indexOf(years[0]),last=yearValues.indexOf(years[years.length-1]);
  let sum=0,available=0;const byProgram=[];
  for(const major of selected){let total=0,found=false;for(const index of major.indices){const values=historyLookup.get(province+'|'+index);if(!values)continue;found=true;for(let i=first;i<=last;i++)total+=(Number(values[i])||0)/(yearsData.scale||10)}if(found){sum+=total;available++;byProgram.push({name:major.name,total})}}
  byProgram.sort((a,b)=>b.total-a.total);
  const need=Number(f.need)||0,low=sum*(1-estimateBand),high=sum*(1+estimateBand),ratio=need?sum/need:null;
  const caption=from+'–'+to+' · '+E.provinsi[province].nama+' · '+available+' prodi memiliki data';
  el('history-range-caption').textContent=caption;
  el('major-filter-caption').textContent=selected.length+' prodi dipilih · '+availableMajorCount+' dari '+majorOptions.length+' tersedia pada data';
  el('toggle-majors').textContent=selected.length===availableMajorCount?'Kosongkan':'Pilih semua';
  el('comparison-caption').textContent='Proksi lulusan '+caption.toLowerCase()+'. Kebutuhan pembanding: '+fmt(need)+' kursi pada formasi ini.';
  const u=new URLSearchParams(location.search);u.set('prov',String(province));u.set('from',String(from));u.set('to',String(to));if(selected.length===availableMajorCount)u.delete('maj');else u.set('maj',selected.map(row=>String(majorOptions.indexOf(row))).join(','));history.replaceState(null,'',location.pathname+'?'+u+location.hash);
  const cards=[
   ['Kebutuhan formasi',fmt(need),'Kursi pada jabatan, instansi, dan lokasi terpilih'],
   ['Prodi dihitung',fmt(selected.length),availableMajorCount+' dari '+majorOptions.length+' prodi formasi tersedia pada data'],
   ['Proksi lulusan terdata',selected.length?fmt(Math.round(sum)):'Pilih setidaknya satu prodi',selected.length?fmt(Math.round(low))+' sampai '+fmt(Math.round(high))+' dengan rentang ±'+fmt1(estimateBand*100)+'%':'Tidak ada prodi yang dipilih'],
   ['Pasokan lulusan per kebutuhan',ratio==null?'Tidak tersedia':fmt2(ratio)+' : 1',ratio==null?'Kebutuhan formasi tidak tersedia':'Proksi lulusan, bukan rasio pelamar; '+from+'–'+to+' di provinsi kampus terpilih']
  ];
  el('analysis-kpis').innerHTML=cards.map(card=>'<article class="kpi-card"><span class="kpi-label">'+esc(card[0])+'</span><strong>'+esc(card[1])+'</strong><small>'+esc(card[2])+'</small></article>').join('');if(!kpiAnimated){kpiAnimated=true;el('analysis-kpis').querySelectorAll('.kpi-card>strong').forEach((node,i)=>{const raw=node.textContent.trim();if(/^\d[\d.]*$/.test(raw))countUp(node,Number(raw.replace(/\./g,'')),v=>fmt(Math.round(v)),i*60)})}
  const max=Math.max(1,...byProgram.map(row=>row.total));
  el('ratio-chart').innerHTML=byProgram.length?byProgram.map(row=>'<div class="graduate-row"><div class="graduate-head"><span>'+esc(row.name)+'</span><strong>'+fmt(Math.round(row.total))+'</strong></div><div class="ratio-track"><div class="ratio-fill local" data-width="'+Math.max(1,Math.min(100,row.total/max*100))+'%"></div></div><small>'+esc(fmt2(need?row.total/need:0))+' proksi lulusan per kebutuhan formasi</small></div>').join(''):'<div class="empty-state compact-empty">Tidak ada estimasi untuk kombinasi prodi, jenjang, provinsi, dan tahun ini.</div>';
  requestAnimationFrame(()=>el('ratio-chart').querySelectorAll('[data-width]').forEach(node=>node.style.width=node.dataset.width));
  const a=pAgency;
  if(a){const completion=a.pelamar?a.submit/a.pelamar*100:null,appNeed=a.kebutuhan?a.pelamar/a.kebutuhan:null,subNeed=a.kebutuhan?a.submit/a.kebutuhan:null,est=isEst(f.agency),resmiKkp=Boolean(M.submitEstimasi)&&!est;
   el('bkn-caption').textContent=(resmiKkp?'Angka final resmi KKP 27 Des 2026 23.59.59 WIB (diumumkan 28 Des 2026)':est?'Estimasi titik BKN '+M.submitDate+(M.submitTime?' pukul '+M.submitTime+' WIB':'')+' (rincian non-KKP dibagi sebanding proporsi BKN 27 Des 08.30; bukan angka resmi BKN per instansi)':'Snapshot BKN '+M.submitDate+(M.submitTime?' pukul '+M.submitTime+' WIB':''))+'. Kebutuhan memakai snapshot formasi '+date(M.snapshot)+'. Angka berlaku di tingkat instansi.';
   el('agency-kpis').innerHTML=[[(est?'Estimasi pelamar':'Pelamar nasional'),fmt(a.pelamar)],[(est?'Estimasi sudah submit':'Sudah submit nasional'),fmt(a.submit)+' ('+(completion==null?'tidak tersedia':fmt1(completion)+'% dari pelamar')+')'],['Kebutuhan formasi '+date(M.snapshot),fmt(a.kebutuhan)],['Pelamar / kebutuhan instansi '+ratioLabel,(appNeed==null?'Tidak tersedia':fmt2(appNeed)+' : 1')+' · submit '+(subNeed==null?'tidak tersedia':fmt2(subNeed)+' : 1')]].map(row=>'<div class="agency-stat"><strong>'+esc(row[1])+'</strong><span>'+esc(row[0])+'</span></div>').join('');
   el('bkn-submit-note').textContent=(est?'Estimasi titik: ':resmiKkp?'Final 27 Des 23.59.59: ':'')+'sudah submit ke '+f.agency+' secara nasional: '+fmt(a.submit)+' dari '+fmt(a.pelamar)+' pelamar. Angka ini bukan submit khusus formasi atau provinsi yang dipilih.';
  }else{el('bkn-caption').textContent='Tidak ada ringkasan pelamar BKN untuk instansi ini.';el('agency-kpis').innerHTML='<div class="agency-stat"><strong>Tidak tersedia</strong><span>Ringkasan instansi</span></div>';el('bkn-submit-note').textContent='Data pelamar dan submit BKN untuk instansi ini tidak tersedia.'}
  datasetNote();
 }
 const saveBtn=el('save-current'),isSaved=saved().includes(f.id);saveBtn.textContent=isSaved?'Tersimpan':'Simpan formasi';saveBtn.setAttribute('aria-pressed',String(isSaved));saveBtn.addEventListener('click',()=>{const on=toggleSaved(f.id);justAdded=on?f.id:null;saveBtn.textContent=on?'Tersimpan':'Simpan formasi';saveBtn.setAttribute('aria-pressed',String(on));renderShortlist()});
 provinceSelect.addEventListener('change',render);startSelect.addEventListener('change',()=>{if(Number(startSelect.value)>Number(endSelect.value))endSelect.value=startSelect.value;render()});endSelect.addEventListener('change',()=>{if(Number(endSelect.value)<Number(startSelect.value))startSelect.value=endSelect.value;render()});
 filterList.addEventListener('change',render);el('toggle-majors').addEventListener('click',()=>{const selectAll=selectedMajorOptions().length!==availableMajorCount;filterList.querySelectorAll('input').forEach(input=>{if(!input.disabled)input.checked=selectAll});render()});
 let compareSelected=[];try{compareSelected=JSON.parse(sessionStorage.getItem('cpns-compare-selection')||'[]')}catch{}
 let justAdded=null;
 function renderShortlist(){const rows=saved().map(key=>R.find(row=>row[11]===key)).filter(Boolean);compareSelected=compareSelected.filter(key=>rows.some(row=>row[11]===key)).slice(0,4);sessionStorage.setItem('cpns-compare-selection',JSON.stringify(compareSelected));
  el('shortlist-body').innerHTML=rows.map(row=>{const a=agencyPressure(row[0]),app=a&&a.kebutuhan?a.pelamar/a.kebutuhan:null,submit=a&&a.kebutuhan?a.submit/a.kebutuhan:null,salary=row[9]!=null&&row[10]!=null?'Rp '+fmt(row[9])+' sampai Rp '+fmt(row[10]):'Tidak dicantumkan',checked=compareSelected.includes(row[11]);return '<tr'+(justAdded===row[11]?' class="is-new"':'')+'><td><input type="checkbox" class="compare-check" data-id="'+esc(row[11])+'" aria-label="Pilih '+esc(row[2])+' untuk dibandingkan" '+(checked?'checked':'')+' '+(!checked&&compareSelected.length>=4?'disabled':'')+'></td><td>'+esc(row[2])+'<div class="subtext"><a class="inline-link" href="'+analysisUrl(row)+'">Analisis</a></div></td><td>'+esc(row[0])+'</td><td>'+esc(row[5])+'</td><td class="qty">'+fmt(row[7])+'</td><td>'+(app==null?'Tidak tersedia':fmt2(app)+' : 1')+'</td><td>'+(submit==null?'Tidak tersedia':fmt2(submit)+' : 1')+'</td><td>'+salary+'</td></tr>'}).join('');
  el('shortlist-empty').hidden=rows.length>0;el('shortlist-caption').textContent=rows.length+' formasi tersimpan · pilih maksimal empat untuk dibandingkan.';el('clear-shortlist').hidden=rows.length===0;
  const selected=compareSelected.map(key=>rows.find(row=>row[11]===key)).filter(Boolean),box=el('compare-selection');box.hidden=selected.length<2;el('compare-count').textContent=selected.length+' pilihan dibandingkan';
  const metrics=[['Instansi',row=>row[0]],['Jabatan',row=>row[2]],['Lokasi',row=>row[5]],['Kualifikasi',row=>row[3]],['Kebutuhan formasi',row=>fmt(row[7])+' kursi'],['Pelamar per kebutuhan instansi '+ratioLabel,row=>{const a=agencyPressure(row[0]);return a&&a.kebutuhan?fmt2(a.pelamar/a.kebutuhan)+' : 1':'Tidak tersedia'}],['Submit per kebutuhan instansi '+ratioLabel,row=>{const a=agencyPressure(row[0]);return a&&a.kebutuhan?fmt2(a.submit/a.kebutuhan)+' : 1':'Tidak tersedia'}],['Rentang gaji',row=>row[9]!=null&&row[10]!=null?'Rp '+fmt(row[9])+' sampai Rp '+fmt(row[10]):'Tidak dicantumkan']];
  el('compare-grid').innerHTML=selected.length<2?'':'<table class="compare-matrix"><thead><tr><th>Metrik</th>'+selected.map((row,index)=>'<th>Opsi '+(index+1)+'<small>'+esc(row[2])+'</small></th>').join('')+'</tr></thead><tbody>'+metrics.map(([label,get])=>'<tr><th>'+esc(label)+'</th>'+selected.map(row=>'<td>'+esc(get(row))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';justAdded=null;
 }
 el('shortlist-body').addEventListener('change',event=>{const input=event.target.closest('.compare-check');if(!input)return;if(input.checked){if(compareSelected.length>=4){input.checked=false;return}compareSelected.push(input.dataset.id)}else compareSelected=compareSelected.filter(key=>key!==input.dataset.id);sessionStorage.setItem('cpns-compare-selection',JSON.stringify(compareSelected));renderShortlist()});
 el('clear-shortlist').addEventListener('click',()=>{localStorage.removeItem('cpns-shortlist');window.dispatchEvent(new CustomEvent('cpns-shortlist-change'));renderShortlist()});window.addEventListener('cpns-shortlist-change',renderShortlist);renderShortlist();render();
 const degrees=[...new Set(E.prodi.map(row=>row.jenjang))].sort((a,b)=>a.localeCompare(b,'id')),degreeSelect=el('explore-degree'),majorSelect=el('explore-major'),provinceExplore=el('explore-province');
 degreeSelect.innerHTML=degrees.map(value=>'<option>'+esc(value)+'</option>').join('');provinceExplore.innerHTML=E.provinsi.map((row,index)=>'<option value="'+index+'">'+esc(row.nama)+'</option>').join('');
 function drawExplore(){const majors=E.prodi.filter(row=>row.jenjang===degreeSelect.value),index=E.prodi.indexOf(majors.find(row=>row.prodi===majorSelect.value)),record=E.prodi[index],province=Number(provinceExplore.value),entry=E.prov_prodi.find(row=>row[0]===index&&row[1]===province),need=entry?entry[2]:null,graduates=entry?entry[3]:null;el('explore-results').innerHTML=[['Lulusan prodi 2025',record?fmt(record.lulusan):'Tidak tersedia'],['Kebutuhan terkait nasional',record?fmt(record.kebutuhan):'Tidak tersedia'],['Lulusan per kebutuhan',record&&record.kebutuhan?fmt2(record.lulusan/record.kebutuhan)+' : 1':'Tidak tersedia'],['Lulusan di provinsi kampus',graduates==null?'Tidak tersedia':fmt(graduates)]].map(row=>'<div class="explore-stat"><span>'+esc(row[0])+'</span><strong>'+esc(row[1])+'</strong></div>').join('')+'<p class="panel-copy">'+(need==null?'Tidak ada pencatatan kebutuhan untuk prodi ini di provinsi terpilih.':'Data memetakan '+fmt(need)+' kebutuhan terkait pada snapshot.')+'</p>'}
 function loadExploreMajors(){const options=[...new Set(E.prodi.filter(row=>row.jenjang===degreeSelect.value).map(row=>row.prodi))].sort((a,b)=>a.localeCompare(b,'id'));majorSelect.innerHTML=options.map(value=>'<option>'+esc(value)+'</option>').join('');drawExplore()}
 degreeSelect.addEventListener('change',loadExploreMajors);majorSelect.addEventListener('change',drawExplore);provinceExplore.addEventListener('change',drawExplore);loadExploreMajors();
})();