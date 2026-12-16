(()=>{
 const {ROWS:R,META:M,fmt,esc,norm,analysisUrl,saved,toggleSaved,date}=window.CPNS,el=id=>document.getElementById(id),size=40;let page=0,filtered=[],lastCount=null;
 const dropdown=(id,values,label)=>{const e=el(id),opts=[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'));e.innerHTML='<option value="">'+label+'</option>'+opts.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')};
 dropdown('f-agency',R.map(r=>r[0]),'Semua instansi');dropdown('f-province',R.map(r=>r[5]),'Semua lokasi');dropdown('f-degree',R.map(r=>r[3]),'Semua jenjang');dropdown('f-type',R.map(r=>r[1]),'Semua jenis');el('formasi-snapshot').textContent=date(M.snapshot);
 let sortState={key:'need',dir:-1};
 const sortVal={jabatan:r=>r[2]||'',instansi:r=>r[0]||'',lokasi:r=>((r[5]||'')+' '+(r[6]||'')),prodi:r=>r[4]||'',jenis:r=>r[1]||'',need:r=>Number(r[7])||0,salary:r=>r[10]==null?null:Number(r[10])};
 const presetMap={'need':['need',-1],'salary':['salary',-1],'agency':['instansi',1]};
 function syncSortUI(){
  document.querySelectorAll('.formation-table thead th[data-key]').forEach(th=>{
   const on=th.dataset.key===sortState.key;
   th.classList.toggle('sort-active',on);
   const a=th.querySelector('.sort-arrow');if(a)a.textContent=on?(sortState.dir>0?'▲':'▼'):'↕';
  });
  const rev={'need:-1':'need','salary:-1':'salary','instansi:1':'agency'};
  el('f-sort').value=rev[sortState.key+':'+sortState.dir]||'custom';
 }
 const controls=['f-search','f-agency','f-province','f-degree','f-type','f-major','f-sort'],filterKey='cpns-formasi-filters';try{const savedFilters=JSON.parse(localStorage.getItem(filterKey)||'{}');for(const id of controls)if(savedFilters[id]!=null)el(id).value=savedFilters[id]}catch{}
 const urlKeys={'f-search':'q','f-agency':'agency','f-province':'province','f-degree':'degree','f-type':'type','f-major':'major','f-sort':'sort'},usp=new URLSearchParams(location.search);
 for(const id of controls)if(usp.has(urlKeys[id]))el(id).value=usp.get(urlKeys[id]);
 {const sp=usp.get('sort');if(sp&&sp.includes(':')){const [k,d]=sp.split(':');if(sortVal[k]){sortState={key:k,dir:Number(d)<0?-1:1};el('f-sort').value='custom'}}else if(presetMap[el('f-sort').value]){const pr=presetMap[el('f-sort').value];sortState={key:pr[0],dir:pr[1]}}}
 page=Math.max(0,parseInt(usp.get('page'),10)||0);
 function run(){const q=norm(el('f-search').value),major=norm(el('f-major').value),agency=el('f-agency').value,province=el('f-province').value,degree=el('f-degree').value,type=el('f-type').value;
  filtered=R.filter(r=>(!q||norm([r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[8]].join(' ')).includes(q))&&(!agency||r[0]===agency)&&(!province||r[5]===province)&&(!degree||r[3]===degree)&&(!type||r[1]===type)&&(!major||norm(r[4]+' '+r[8]).includes(major)));
  const val=sortVal[sortState.key]||sortVal.need;
  filtered.sort((a,b)=>{const av=val(a),bv=val(b);if(av==null&&bv==null)return 0;if(av==null)return 1;if(bv==null)return -1;const c=typeof av==='string'?av.localeCompare(bv,'id'):av-bv;return c*sortState.dir});
  page=Math.min(page,Math.max(0,Math.ceil(filtered.length/size)-1));render()}
 function render(){const start=page*size,part=filtered.slice(start,start+size),body=el('formation-body');el('result-count').textContent=fmt(filtered.length);el('result-needs').textContent=fmt(filtered.reduce((a,r)=>a+(Number(r[7])||0),0));el('result-context').textContent='Dari '+fmt(R.length)+' formasi · '+fmt(new Set(filtered.map(r=>r[0])).size)+' instansi pada hasil ini';el('no-results').hidden=filtered.length>0;el('page-label').textContent=filtered.length?fmt(start+1)+' sampai '+fmt(Math.min(start+size,filtered.length))+' dari '+fmt(filtered.length):'Tidak ada hasil';el('page-status').textContent='Halaman '+fmt(page+1)+' dari '+fmt(Math.max(1,Math.ceil(filtered.length/size)));el('page-prev').disabled=page===0;el('page-next').disabled=(page+1)*size>=filtered.length;const count=filtered.length;if(lastCount!=null&&count!==lastCount)for(const id of ['result-count','page-label']){const n=el(id);n.classList.remove('flash-count');void n.offsetWidth;n.classList.add('flash-count')}lastCount=count;
  const p=new URLSearchParams();for(const id of controls){const v=el(id).value;if(v&&!(id==='f-sort'&&v==='need'))p.set(urlKeys[id],id==='f-sort'&&v==='custom'?sortState.key+':'+sortState.dir:v)}if(page)p.set('page',String(page));history.replaceState(null,'',location.pathname+(p.toString()?'?'+p:'')+location.hash);
 body.innerHTML=part.map(r=>{const majors=(r[4]||'').split('|').filter(Boolean),id=esc(r[11]),on=saved().includes(r[11]),salary=r[9]==null||r[10]==null?'Tidak dicantumkan':'Rp '+fmt(r[9])+' sampai Rp '+fmt(r[10]);return '<tr><td><div class="job-title">'+esc(r[2])+'</div><div class="subtext">'+esc(r[3])+'</div></td><td>'+esc(r[0])+'</td><td>'+esc(r[5]||'Tidak dicantumkan')+'<div class="subtext">'+esc(r[6])+'</div></td><td><div class="major-preview">'+majors.slice(0,3).map(x=>'<span class="major-chip">'+esc(x)+'</span>').join('')+(majors.length>3?'<span class="major-chip">+'+(majors.length-3)+'</span>':'')+'</div></td><td>'+esc(r[1])+'</td><td class="qty">'+fmt(r[7])+'</td><td>'+salary+'</td><td class="actions-cell"><button class="save-button" type="button" data-save="'+id+'" aria-pressed="'+on+'">'+(on?'Tersimpan':'Simpan')+'</button><a class="analyze-link" href="'+analysisUrl(r)+'">Analisis</a></td></tr>'}).join('')}
 let filterTimer;for(const id of controls){el(id).addEventListener(id==='f-search'||id==='f-major'?'input':'change',()=>{if(id==='f-sort'&&presetMap[el('f-sort').value]){const pr=presetMap[el('f-sort').value];sortState={key:pr[0],dir:pr[1]};syncSortUI()}page=0;try{localStorage.setItem(filterKey,JSON.stringify(Object.fromEntries(controls.map(key=>[key,el(key).value]))))}catch{}if(id==='f-search'||id==='f-major'){clearTimeout(filterTimer);filterTimer=setTimeout(run,120)}else run()})}
 el('reset-filters').addEventListener('click',()=>{for(const id of controls)el(id).value='';el('f-sort').value='need';sortState={key:'need',dir:-1};syncSortUI();localStorage.removeItem(filterKey);page=0;run();el('f-search').focus()});el('page-prev').addEventListener('click',()=>{if(page>0){page--;render();window.scrollTo({top:0,behavior:'smooth'})}});el('page-next').addEventListener('click',()=>{if((page+1)*size<filtered.length){page++;render();window.scrollTo({top:0,behavior:'smooth'})}});
 el('export-csv').addEventListener('click',()=>{if(!filtered.length)return;const n=filtered.length,head=['Jabatan','Instansi','Jenis formasi','Jenjang','Lokasi','Unit kerja','Program studi','Kebutuhan','Gaji minimum','Gaji maksimum'],cell=v=>{v=v==null?'':String(v);return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},lines=[head].concat(filtered.map(r=>[r[2],r[0],r[1],r[3],r[5],r[6],(r[4]||'').replace(/\|/g,', '),r[7],r[9],r[10]])).map(row=>row.map(cell).join(';')),url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='formasi-cpns-'+String(M.snapshot).slice(0,10)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);const b=el('export-csv');b.textContent=fmt(n)+' baris diunduh';setTimeout(()=>{b.textContent='Unduh CSV'},1400)});
 el('formation-body').addEventListener('click',e=>{const b=e.target.closest('[data-save]');if(!b)return;const on=toggleSaved(b.dataset.save);b.setAttribute('aria-pressed',String(on));b.textContent=on?'Tersimpan':'Simpan'});window.addEventListener('cpns-shortlist-change',render);
 document.querySelectorAll('.formation-table thead th[data-key]').forEach(th=>{
  th.classList.add('sortable');th.title='Klik untuk mengurutkan kolom ini';
  const sp=document.createElement('span');sp.className='sort-arrow';sp.textContent='↕';th.appendChild(sp);
  th.addEventListener('click',()=>{
   const k=th.dataset.key;
   if(sortState.key===k)sortState.dir*=-1;
   else sortState={key:k,dir:['jabatan','instansi','lokasi','prodi','jenis'].includes(k)?1:-1};
   syncSortUI();page=0;run();
  });
 });
 syncSortUI();run();
})();