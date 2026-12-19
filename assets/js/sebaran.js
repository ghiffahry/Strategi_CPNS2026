(()=>{
 const {fmt,fmt2,esc,norm,date}=window.CPNS,el=id=>document.getElementById(id),params=new URLSearchParams(location.search);
 const CONFIG={bgn:{src:'data/sebaran-bgn.js',global:'CPNS_SEBARAN_BGN'},kemendikdasmen:{src:'data/sebaran-kemendikdasmen.js',global:'CPNS_SEBARAN_KEMENDIKDASMEN'},kemdiktisaintek:{src:'data/sebaran-kemdiktisaintek.js',global:'CPNS_SEBARAN_KEMDIKTISAINTEK'}};
 const key=(params.get('instansi')||'').toLowerCase(),cfg=CONFIG[key],status=el('sebaran-status'),content=el('sebaran-content');
 function showStatus(html){content.hidden=true;status.hidden=false;status.innerHTML=html}
 if(!cfg){
  showStatus('<div class="empty-icon">⌕</div><h2>Pilih instansi</h2><p>Rincian submit per formasi tersedia untuk Kemendikdasmen, Badan Gizi Nasional, dan Kemdiktisaintek.</p><div class="saved-links"><a href="sebaran.html?instansi=kemendikdasmen">Kemendikdasmen</a><a href="sebaran.html?instansi=bgn">Badan Gizi Nasional</a><a href="sebaran.html?instansi=kemdiktisaintek">Kemdiktisaintek</a></div>');
  return;
 }
 const script=document.createElement('script');
 script.src=cfg.src;
 script.onload=()=>{const data=window[cfg.global];if(!data||!Array.isArray(data.baris)){showStatus('<div class="empty-icon">!</div><h2>Data rincian tidak lengkap</h2><p>Berkas rincian instansi gagal dibaca. Muat ulang halaman.</p>');return}init(data,key)};
 script.onerror=()=>showStatus('<div class="empty-icon">!</div><h2>Data rincian gagal dimuat</h2><p>Periksa koneksi lalu muat ulang halaman.</p>');
 document.head.append(script);

 function kelompokBgn(unit){const atas=String(unit||'').split(' - ')[0].trim();for(const kelas of ['KPPG Kelas I','KPPG Kelas II'])if(atas.startsWith(kelas+' '))return kelas;return atas||'Tanpa unit'}
 function kelompokKem(penempatan){const bagian=String(penempatan||'').split('|').map(x=>x.trim()).filter(Boolean);return bagian[1]||bagian[0]||'Tanpa unit'}
 function formatPenempatan(penempatan){return String(penempatan||'').split('|').map(x=>x.trim()).filter(Boolean).join(' · ')}
 function init(data,key){
  const isBgn=key==='bgn',isDik=key==='kemdiktisaintek';
  const rows=data.baris.map(r=>{
   if(isBgn){const [no,jabatan,unit,alokasi,submit,prodi]=r;return {no,jabatan,unit,kelompok:kelompokBgn(unit),alokasi,submit,prodi:String(prodi||''),rasio:alokasi?submit/alokasi:0}}
   if(isDik){const [no,jabatan,penempatan,jalur,alokasi,submit,prodi]=r;return {no,jabatan,penempatan,jalur,kelompok:kelompokKem(penempatan),alokasi,submit,prodi:String(prodi||''),rasio:alokasi?submit/alokasi:0}}
   const [no,jabatan,disabilitas,umum,total,penempatan,submit,prodi]=r;
   return {no,jabatan,disabilitas,umum,penempatan,kelompok:kelompokKem(penempatan),alokasi:total,submit,prodi:String(prodi||''),rasio:total?submit/total:0};
  });
  const totalKursi=rows.reduce((a,r)=>a+r.alokasi,0),totalSubmit=rows.reduce((a,r)=>a+r.submit,0);
  document.title='Rincian '+data.instansi+' | StrategicPNS2026';
  el('sebaran-title').textContent=data.instansi;
  const rilis=data.rilis||'Rilis BKN';
  if(el('sebaran-source'))el('sebaran-source').textContent=rilis;
  el('sebaran-date').textContent=date(data.tanggal);
  el('sebaran-copy').textContent=rilis+' '+date(data.tanggal)+': '+fmt(rows.length)+' baris formasi, '+fmt(totalKursi)+' kursi, '+fmt(totalSubmit)+' submit. Seluruh baris ditampilkan tanpa diringkas per unit; gunakan pencarian, filter unit, filter prodi, dan urutan untuk membaca.';
  el('sebaran-info').textContent=data.catatan||'';
  el('sebaran-table').setAttribute('aria-label','Rincian submit per formasi '+data.instansi);
  const columns=isBgn?['No','Jabatan','Unit penempatan','Prodi','Kursi','Submit','Keketatan (1 : X)']:isDik?['No','Jabatan','Penempatan','Jalur','Prodi','Kursi','Submit','Keketatan (1 : X)']:['No','Jabatan','Penempatan','Prodi','Disabilitas','Umum','Kursi','Submit','Keketatan (1 : X)'];
  const colKeys=isBgn?['no','jabatan','unit','prodi','kursi','submit','ket']:isDik?['no','jabatan','unit','jalur','prodi','kursi','submit','ket']:['no','jabatan','unit','prodi','disabilitas','umum','kursi','submit','ket'];
  el('sebaran-head').innerHTML='<tr>'+columns.map((c,i)=>'<th scope="col" data-key="'+colKeys[i]+'">'+esc(c)+'</th>').join('')+'</tr>';
  let sortState={key:'no',dir:1};
  const sortVal={no:r=>r.no,jabatan:r=>r.jabatan,unit:r=>r.unit||r.penempatan,jalur:r=>r.jalur||'',prodi:r=>r.prodi,kursi:r=>r.alokasi,submit:r=>r.submit,ket:r=>r.rasio,disabilitas:r=>r.disabilitas,umum:r=>r.umum};
  function syncSortUI(){
   document.querySelectorAll('#sebaran-table thead th[data-key]').forEach(th=>{
    const on=th.dataset.key===sortState.key;
    th.classList.toggle('sort-active',on);
    const a=th.querySelector('.sort-arrow');if(a)a.textContent=on?(sortState.dir>0?'▲':'▼'):'↕';
   });
   const presets={'no:1':'no','ket:-1':'ratio-desc','ket:1':'ratio-asc','submit:-1':'submit-desc','kursi:-1':'kursi-desc'};
   el('s-sort').value=presets[sortState.key+':'+sortState.dir]||'custom';
  }
  document.querySelectorAll('#sebaran-table thead th[data-key]').forEach(th=>{
   th.classList.add('sortable');th.title='Klik untuk mengurutkan kolom ini';
   const sp=document.createElement('span');sp.className='sort-arrow';sp.textContent='↕';th.appendChild(sp);
   th.addEventListener('click',()=>{
    const k=th.dataset.key;
    if(sortState.key===k)sortState.dir*=-1;
    else sortState={key:k,dir:['jabatan','unit','jalur','prodi'].includes(k)?1:-1};
    syncSortUI();render();
   });
  });
  const units=[...new Set(rows.map(r=>r.kelompok))].sort((a,b)=>a.localeCompare(b,'id'));
  el('s-unit').innerHTML='<option value="">Semua unit</option>'+units.map(u=>'<option value="'+esc(u)+'">'+esc(u)+'</option>').join('');
  const programStudi=[...new Set(rows.flatMap(r=>r.prodi?r.prodi.split('|'):[]))].sort((a,b)=>a.localeCompare(b,'id'));
  el('s-prodi').innerHTML='<option value="">Semua prodi</option>'+programStudi.map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('');
  if(params.has('q'))el('s-search').value=params.get('q');
  const unitParam=params.get('unit');if(unitParam&&units.includes(unitParam))el('s-unit').value=unitParam;
  const prodiParam=params.get('prodi');if(prodiParam&&programStudi.includes(prodiParam))el('s-prodi').value=prodiParam;
  const sortParam=params.get('sort');
  if(sortParam&&sortParam.includes(':')){const [k,d]=sortParam.split(':');if(sortVal[k])sortState={key:k,dir:Number(d)<0?-1:1}}
  else if(sortParam&&[...el('s-sort').options].some(o=>o.value===sortParam)){el('s-sort').value=sortParam;const presets={'no':['no',1],'ratio-desc':['ket',-1],'ratio-asc':['ket',1],'submit-desc':['submit',-1],'kursi-desc':['kursi',-1]};if(presets[sortParam])sortState={key:presets[sortParam][0],dir:presets[sortParam][1]}}
  syncSortUI();
  let filtered=[];
  function currentList(){
   const q=norm(el('s-search').value),unit=el('s-unit').value,prodi=el('s-prodi').value;
   const list=rows.filter(r=>(!unit||r.kelompok===unit)&&(!prodi||(r.prodi?r.prodi.split('|').includes(prodi):false))&&(!q||norm([r.no,r.jabatan,r.kelompok,r.unit||r.penempatan,r.jalur||'',r.prodi].join(' ')).includes(q)));
   const val=sortVal[sortState.key]||sortVal.no;
   list.sort((a,b)=>{const av=val(a),bv=val(b);let c=typeof av==='string'?av.localeCompare(bv,'id'):av-bv;return c!==0?c*sortState.dir:(a.no-b.no)});
   return list;
  }
  function render(){
   filtered=currentList();
   const kursi=filtered.reduce((a,r)=>a+r.alokasi,0),submit=filtered.reduce((a,r)=>a+r.submit,0);
   el('result-count').textContent=fmt(filtered.length);
   el('result-totals').textContent=fmt(kursi)+' / '+fmt(submit);
   el('result-context').textContent=filtered.length===rows.length?('Semua '+fmt(rows.length)+' baris rilis ditampilkan; total '+fmt(kursi)+' kursi dan '+fmt(submit)+' submit.'):('Dari '+fmt(rows.length)+' baris rilis; menampilkan '+fmt(filtered.length)+' baris dengan '+fmt(kursi)+' kursi dan '+fmt(submit)+' submit.');
   el('page-label').textContent=fmt(filtered.length)+' dari '+fmt(rows.length)+' baris';
   el('no-results').hidden=filtered.length>0;
   const prodiCell=r=>'<td><div class="sebaran-prodi'+(r.prodi?'':' is-empty')+'">'+(r.prodi?esc(r.prodi.split('|').join(', ')):'Tidak dicantumkan')+'</div></td>';
   el('sebaran-body').innerHTML=filtered.map(r=>isBgn
    ? '<tr><td>'+fmt(r.no)+'</td><td><div class="job-title">'+esc(r.jabatan)+'</div></td><td>'+esc(r.unit)+'</td>'+prodiCell(r)+'<td class="qty">'+fmt(r.alokasi)+'</td><td>'+fmt(r.submit)+'</td><td class="ratio-value">1 : '+fmt2(r.rasio)+'</td></tr>'
    : isDik
    ? '<tr><td>'+fmt(r.no)+'</td><td><div class="job-title">'+esc(r.jabatan)+'</div></td><td>'+esc(formatPenempatan(r.penempatan))+'</td><td>'+esc(r.jalur)+'</td>'+prodiCell(r)+'<td class="qty">'+fmt(r.alokasi)+'</td><td>'+fmt(r.submit)+'</td><td class="ratio-value">1 : '+fmt2(r.rasio)+'</td></tr>'
    : '<tr><td>'+fmt(r.no)+'</td><td><div class="job-title">'+esc(r.jabatan)+'</div></td><td>'+esc(formatPenempatan(r.penempatan))+'</td>'+prodiCell(r)+'<td>'+fmt(r.disabilitas)+'</td><td>'+fmt(r.umum)+'</td><td class="qty">'+fmt(r.alokasi)+'</td><td>'+fmt(r.submit)+'</td><td class="ratio-value">1 : '+fmt2(r.rasio)+'</td></tr>'
   ).join('');
   const p=new URLSearchParams();p.set('instansi',key);
   if(el('s-search').value)p.set('q',el('s-search').value);
   if(el('s-unit').value)p.set('unit',el('s-unit').value);
   if(el('s-prodi').value)p.set('prodi',el('s-prodi').value);
   if(el('s-sort').value==='custom')p.set('sort',sortState.key+':'+sortState.dir);
   else if(el('s-sort').value!=='no')p.set('sort',el('s-sort').value);
   history.replaceState(null,'',location.pathname+'?'+p+location.hash);
  }
  let timer;
  el('s-search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(render,120)});
  for(const id of ['s-unit','s-prodi'])el(id).addEventListener('change',render);
  el('s-sort').addEventListener('change',()=>{
   const presets={'no':['no',1],'ratio-desc':['ket',-1],'ratio-asc':['ket',1],'submit-desc':['submit',-1],'kursi-desc':['kursi',-1]};
   const pr=presets[el('s-sort').value];
   if(pr){sortState={key:pr[0],dir:pr[1]};syncSortUI()}
   render();
  });
  el('reset-filters').addEventListener('click',()=>{el('s-search').value='';el('s-unit').value='';el('s-prodi').value='';sortState={key:'no',dir:1};el('s-sort').value='no';syncSortUI();render();el('s-search').focus()});
  el('export-csv').addEventListener('click',()=>{
   if(!filtered.length)return;
   const cell=v=>{v=v==null?'':String(v);return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
   const head=isBgn?['No','Jabatan','Unit Penempatan','Prodi','Kursi','Submit','Rasio Keketatan (1:X)']:isDik?['No','Jabatan','Penempatan','Jalur','Prodi','Kursi','Submit','Rasio Keketatan (1:X)']:['No','Jabatan','Penempatan','Prodi','Disabilitas','Umum','Kursi','Submit','Rasio Keketatan (1:X)'];
   const lines=[head].concat(filtered.map(r=>isBgn?[r.no,r.jabatan,r.unit,r.prodi,r.alokasi,r.submit,fmt2(r.rasio)]:isDik?[r.no,r.jabatan,formatPenempatan(r.penempatan),r.jalur,r.prodi,r.alokasi,r.submit,fmt2(r.rasio)]:[r.no,r.jabatan,formatPenempatan(r.penempatan),r.prodi,r.disabilitas,r.umum,r.alokasi,r.submit,fmt2(r.rasio)]));
   const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
   a.href=url;a.download='sebaran-'+key+'-'+String(data.tanggal).slice(0,10)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   const b=el('export-csv');b.textContent=fmt(filtered.length)+' baris diunduh';setTimeout(()=>{b.textContent='Unduh CSV'},1400);
  });
  status.hidden=true;content.hidden=false;
  render();
 }
})();
