(()=>{
 const {ROWS:R,META:M,fmt,fmt2,esc,norm,analysisUrl,saved,toggleSaved,date,lastObserved}=window.CPNS,el=id=>document.getElementById(id),size=40;let page=0,filtered=[],lastCount=null;
 const dropdown=(id,values,label)=>{const e=el(id),opts=[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'));e.innerHTML='<option value="">'+label+'</option>'+opts.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')};
 dropdown('f-agency',R.map(r=>r[0]),'Semua instansi');dropdown('f-province',R.map(r=>r[5]),'Semua lokasi');dropdown('f-degree',R.map(r=>r[3]),'Semua jenjang');dropdown('f-type',R.map(r=>r[1]),'Semua jenis');el('formasi-snapshot').textContent=date(M.snapshot);
 let sortState={key:'need',dir:-1};
 const sortVal={jabatan:r=>r[2]||'',instansi:r=>r[0]||'',lokasi:r=>((r[5]||'')+' '+(r[6]||'')),prodi:r=>r[4]||'',jenis:r=>r[1]||'',need:r=>Number(r[7])||0,salary:r=>r[10]==null?null:Number(r[10]),ket:r=>ketById.get(r[11])??null};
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
 // Keketatan 28 Des (alokasi pelamar BKN 28 Des 07.30: estimasi titik untuk 22 instansi non-KKP, KKP memakai total final resmi 27 Des 23.59.59) per baris formasi: sama dengan halaman instansi (grup jabatan+penempatan, pangsa submit PDF untuk BGN/Kemendikdasmen/Kemdiktisaintek, model untuk lain, diskon minim Polri untuk Kepolisian), lalu dibagi kursi grup.
 const ketById=new Map();
 {
  const MODEL=window.CPNS_MODEL_ALOKASI||{},trendRow=n=>((M.trend||{}).instansi||[]).find(x=>x.nama===n);
  const ISL={sumatera:['ACEH','SUMATERA UTARA','SUMATERA BARAT','RIAU','KEPULAUAN RIAU','JAMBI','SUMATERA SELATAN','KEPULAUAN BANGKA BELITUNG','BENGKULU','LAMPUNG'],jawa:['DKI JAKARTA','JAWA BARAT','BANTEN','JAWA TENGAH','DAERAH ISTIMEWA YOGYAKARTA','DI YOGYAKARTA','JAWA TIMUR'],kalimantan:['KALIMANTAN BARAT','KALIMANTAN TENGAH','KALIMANTAN SELATAN','KALIMANTAN TIMUR','KALIMANTAN UTARA'],sulawesi:['SULAWESI UTARA','GORONTALO','SULAWESI TENGAH','SULAWESI BARAT','SULAWESI SELATAN','SULAWESI TENGGARA'],timur:['BALI','NUSA TENGGARA BARAT','NUSA TENGGARA TIMUR','MALUKU','MALUKU UTARA'],papua:['PAPUA','PAPUA BARAT','PAPUA SELATAN','PAPUA TENGAH','PAPUA PEGUNUNGAN','PAPUA BARAT DAYA']};
  const islandOf=s=>{const u=norm(s);for(const k in ISL)if(ISL[k].some(p=>u.includes(p)||p.includes(u)))return k;return /PAPUA/.test(u)?'papua':'lainnya'};
  const jenOrd=s=>{const u=norm(s);return /S 3|DOKTOR/.test(u)?5:/S 2/.test(u)?4:/PROFESI/.test(u)?4:/DIPLOMA IV/.test(u)?3:/DIPLOMA III/.test(u)?2:/S 1|SARJANA/.test(u)?3:/SLTA/.test(u)?1:0};
  const SEB={'Badan Gizi Nasional':{data:window.CPNS_SEBARAN_BGN,jab:1,unit:2,submit:4,strip:true},'Kementerian Pendidikan Dasar dan Menengah':{data:window.CPNS_SEBARAN_KEMENDIKDASMEN,jab:1,unit:5,submit:6,strip:false},'Kementerian Pendidikan Tinggi, Sains, dan Teknologi':{data:window.CPNS_SEBARAN_KEMDIKTISAINTEK,jab:1,unit:2,submit:5,strip:false},'Kementerian Kelautan dan Perikanan':{data:window.CPNS_SEBARAN_KKP,jab:1,unit:2,submit:4,strip:false}};
  const minimList=window.CPNS_MINIM_POLRI||[];
  const byAgency=new Map();
  for(const r of R){
   const key=norm(r[2])+'||'+norm(r[6]);
   if(!byAgency.has(r[0]))byAgency.set(r[0],new Map());
   const am=byAgency.get(r[0]);
   if(!am.has(key))am.set(key,{jabatan:r[2],unit:r[6],kursi:0,prov:new Map(),gajiW:0,gajiK:0,jenjangOrd:0,nJur:0,umumK:0,rows:[]});
   const g=am.get(key),kursi=Number(r[7])||0;
   g.kursi+=kursi;g.rows.push(r);
   if(r[5])g.prov.set(r[5],(g.prov.get(r[5])||0)+kursi);
   const gm=r[9]&&r[10]?(Number(r[9])+Number(r[10]))/2:NaN;
   if(Number.isFinite(gm)){g.gajiW+=gm*kursi;g.gajiK+=kursi}
   g.jenjangOrd=Math.max(g.jenjangOrd,jenOrd(r[3]));g.nJur=Math.max(g.nJur,String(r[4]||'').split('|').filter(Boolean).length);if(r[1]==='UMUM')g.umumK+=kursi;
  }
  for(const [instansi,am] of byAgency){
   const gs=[...am.values()].filter(g=>g.kursi>0);if(!gs.length)continue;
   const totK=gs.reduce((a,g)=>a+g.kursi,0);
   let shares=null;
   const cfg=SEB[instansi];
   if(cfg&&cfg.data&&Array.isArray(cfg.data.baris)){
    const sub=new Map();let tot=0;
    for(const b of cfg.data.baris){const kk=norm(b[cfg.jab])+' @ '+norm(b[cfg.unit]),v=Number(b[cfg.submit])||0;sub.set(kk,(sub.get(kk)||0)+v);tot+=v}
    if(tot){
     let hit=0;
     const sh=gs.map(g=>{const unit=cfg.strip?g.unit.split('|').slice(1).join(' - '):g.unit,v=sub.get(norm(g.jabatan)+' @ '+norm(unit));if(v>0){hit++;return v/tot}return null});
     if(hit>=gs.length*0.5){
      const known=sh.reduce((a,v)=>a+(v||0),0),restIdx=sh.map((v,i)=>v==null?i:-1).filter(i=>i>=0),rk=restIdx.reduce((a,i)=>a+gs[i].kursi,0);
      for(const i of restIdx)sh[i]=rk?Math.max(0,1-known)*gs[i].kursi/rk:0;
      shares=sh;
     }
    }
   }
   if(!shares&&MODEL.pass&&MODEL.features){
    const cont=MODEL.cont||[],meanLog=gs.reduce((a,g)=>a+Math.log(Math.max(1,g.kursi)),0)/gs.length;
    const raw=gs.map(g=>{
     const prov=[...g.prov.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||'',isl=islandOf(prov);
     const x={logGaji:g.gajiK?Math.log(g.gajiW/g.gajiK):NaN,jenjangOrd:g.jenjangOrd,logJur:Math.log1p(g.nJur),logKursiC:Math.log(Math.max(1,g.kursi))-meanLog,umumShare:g.kursi?g.umumK/g.kursi:0};
     for(const rr of['sumatera','kalimantan','sulawesi','timur','lainnya'])x['isl_'+rr]=isl===rr?1:0;
     return x});
    const stats={};
    for(const f of cont){const vals=raw.map(x=>x[f]).filter(Number.isFinite);const mean=vals.length?vals.reduce((a,v)=>a+v,0)/vals.length:0;const sd=vals.length>1?Math.sqrt(vals.reduce((a,v)=>a+(v-mean)**2,0)/vals.length)||1:1;stats[f]={mean,sd}}
    let Z=0;
    const w=gs.map((g,i)=>{const x=raw[i],eta=(MODEL.intercept||0)+MODEL.features.reduce((a,f)=>a+(MODEL.coef[f]||0)*(cont.includes(f)?(Number.isFinite(x[f])?Math.max(-4,Math.min(4,(x[f]-stats[f].mean)/stats[f].sd)):0):(x[f]||0)),0);const ww=g.kursi*Math.exp(Math.max(-20,Math.min(20,eta)));Z+=ww;return ww});
    shares=gs.map((g,i)=>Z?w[i]/Z:g.kursi/totK);
   }
   if(!shares)shares=gs.map(g=>g.kursi/totK);
   if(instansi==='Kepolisian Negara'&&minimList.length){
    let hit=0;
    gs.forEach((g,i)=>{
     const segs=g.unit.split('|').map(norm),jab=norm(g.jabatan);
     const flagged=minimList.some(en=>{const key=norm(en.satker.replace(/\s*POLRI\s*$/i,''));return segs.some(s=>s===key||s.startsWith(key+' '))&&en.jabatan.some(j=>{const nj=norm(j);return jab===nj||jab.startsWith(nj+' ')||nj.startsWith(jab+' ')})});
     if(flagged){shares[i]*=0.5;hit++}
    });
    if(hit){const z=shares.reduce((a,v)=>a+v,0);if(z>0)shares=shares.map(v=>v/z)}
   }
   const trow=trendRow(instansi),rResmi=cfg&&cfg.data&&cfg.data.resmi&&cfg.data.resmi.status==='ditutup'?cfg.data.resmi:null;
   const totalP=rResmi?Number(rResmi.total_pelamar):(trow&&lastObserved?lastObserved(trow.pelamar):null);
   gs.forEach((g,i)=>{const ket=totalP&&g.kursi?totalP*shares[i]/g.kursi:null;for(const r of g.rows)ketById.set(r[11],ket)});
  }
 }
 const controls=['f-search','f-agency','f-province','f-degree','f-type','f-major','f-sort','f-need-min','f-need-max','f-ket-min','f-ket-max'],filterKey='cpns-formasi-filters';try{const savedFilters=JSON.parse(localStorage.getItem(filterKey)||'{}');for(const id of controls)if(savedFilters[id]!=null)el(id).value=savedFilters[id]}catch{}
 const urlKeys={'f-search':'q','f-agency':'agency','f-province':'province','f-degree':'degree','f-type':'type','f-major':'major','f-sort':'sort'},usp=new URLSearchParams(location.search);
 for(const id of controls)if(usp.has(urlKeys[id]))el(id).value=usp.get(urlKeys[id]);
 {const sp=usp.get('sort');if(sp&&sp.includes(':')){const [k,d]=sp.split(':');if(sortVal[k]){sortState={key:k,dir:Number(d)<0?-1:1};el('f-sort').value='custom'}}else if(presetMap[el('f-sort').value]){const pr=presetMap[el('f-sort').value];sortState={key:pr[0],dir:pr[1]}}}
 page=Math.max(0,parseInt(usp.get('page'),10)||0);
 function run(){const q=norm(el('f-search').value),major=norm(el('f-major').value),agency=el('f-agency').value,province=el('f-province').value,degree=el('f-degree').value,type=el('f-type').value;
  const nMin=Number(el('f-need-min').value)||0,nMaxRaw=el('f-need-max').value,nMax=nMaxRaw===''?Infinity:Number(nMaxRaw);
  const ketMinRaw=el('f-ket-min').value,ketMaxRaw=el('f-ket-max').value,ketMin=ketMinRaw===''?0:Number(ketMinRaw),ketMax=ketMaxRaw===''?Infinity:Number(ketMaxRaw),hasKet=ketMinRaw!==''||ketMaxRaw!=='';
  filtered=R.filter(r=>(!q||norm([r[0],r[1],r[2],r[3],r[4],r[5],r[6],r[8]].join(' ')).includes(q))&&(!agency||r[0]===agency)&&(!province||r[5]===province)&&(!degree||r[3]===degree)&&(!type||r[1]===type)&&(!major||norm(r[4]+' '+r[8]).includes(major))&&(Number(r[7])||0)>=nMin&&(Number(r[7])||0)<=nMax&&(!hasKet||(ketById.get(r[11])!=null&&ketById.get(r[11])>=ketMin&&ketById.get(r[11])<=ketMax)));
  const val=sortVal[sortState.key]||sortVal.need;
  filtered.sort((a,b)=>{const av=val(a),bv=val(b);if(av==null&&bv==null)return 0;if(av==null)return 1;if(bv==null)return -1;const c=typeof av==='string'?av.localeCompare(bv,'id'):av-bv;return c*sortState.dir});
  page=Math.min(page,Math.max(0,Math.ceil(filtered.length/size)-1));render()}
 function render(){const start=page*size,part=filtered.slice(start,start+size),body=el('formation-body');el('result-count').textContent=fmt(filtered.length);el('result-needs').textContent=fmt(filtered.reduce((a,r)=>a+(Number(r[7])||0),0));el('result-context').textContent='Dari '+fmt(R.length)+' formasi · '+fmt(new Set(filtered.map(r=>r[0])).size)+' instansi pada hasil ini';el('no-results').hidden=filtered.length>0;el('page-label').textContent=filtered.length?fmt(start+1)+' sampai '+fmt(Math.min(start+size,filtered.length))+' dari '+fmt(filtered.length):'Tidak ada hasil';el('page-status').textContent='Halaman '+fmt(page+1)+' dari '+fmt(Math.max(1,Math.ceil(filtered.length/size)));el('page-prev').disabled=page===0;el('page-next').disabled=(page+1)*size>=filtered.length;const count=filtered.length;if(lastCount!=null&&count!==lastCount)for(const id of ['result-count','page-label']){const n=el(id);n.classList.remove('flash-count');void n.offsetWidth;n.classList.add('flash-count')}lastCount=count;
  const p=new URLSearchParams();for(const id of controls){const v=el(id).value;if(v&&!(id==='f-sort'&&v==='need'))p.set(urlKeys[id],id==='f-sort'&&v==='custom'?sortState.key+':'+sortState.dir:v)}if(page)p.set('page',String(page));history.replaceState(null,'',location.pathname+(p.toString()?'?'+p:'')+location.hash);
 body.innerHTML=part.map(r=>{const majors=(r[4]||'').split('|').filter(Boolean),id=esc(r[11]),on=saved().includes(r[11]),salary=r[9]==null||r[10]==null?'Tidak dicantumkan':'Rp '+fmt(r[9])+' sampai Rp '+fmt(r[10]),ket=ketById.get(r[11]);return '<tr><td><div class="job-title">'+esc(r[2])+'</div><div class="subtext">'+esc(r[3])+'</div></td><td>'+esc(r[0])+'</td><td>'+esc(r[5]||'Tidak dicantumkan')+'<div class="subtext">'+esc(r[6])+'</div></td><td><div class="major-preview">'+majors.slice(0,3).map(x=>'<span class="major-chip">'+esc(x)+'</span>').join('')+(majors.length>3?'<span class="major-chip">+'+(majors.length-3)+'</span>':'')+'</div></td><td>'+esc(r[1])+'</td><td class="qty">'+fmt(r[7])+'</td><td class="qty">'+(ket==null?'—':fmt2(ket)+'×')+'</td><td>'+salary+'</td><td class="actions-cell"><button class="save-button" type="button" data-save="'+id+'" aria-pressed="'+on+'">'+(on?'Tersimpan':'Simpan')+'</button><a class="analyze-link" href="'+analysisUrl(r)+'">Analisis</a></td></tr>'}).join('')}
 let filterTimer;for(const id of controls){el(id).addEventListener((id==='f-search'||id==='f-major'||id.startsWith('f-need')||id.startsWith('f-ket'))?'input':'change',()=>{if(id==='f-sort'&&presetMap[el('f-sort').value]){const pr=presetMap[el('f-sort').value];sortState={key:pr[0],dir:pr[1]};syncSortUI()}page=0;try{localStorage.setItem(filterKey,JSON.stringify(Object.fromEntries(controls.map(key=>[key,el(key).value]))))}catch{}if((id==='f-search'||id==='f-major'||id.startsWith('f-need')||id.startsWith('f-ket'))){clearTimeout(filterTimer);filterTimer=setTimeout(run,120)}else run()})}
 el('reset-filters').addEventListener('click',()=>{for(const id of controls)el(id).value='';el('f-sort').value='need';sortState={key:'need',dir:-1};syncSortUI();localStorage.removeItem(filterKey);page=0;run();el('f-search').focus()});el('page-prev').addEventListener('click',()=>{if(page>0){page--;render();window.scrollTo({top:0,behavior:'smooth'})}});el('page-next').addEventListener('click',()=>{if((page+1)*size<filtered.length){page++;render();window.scrollTo({top:0,behavior:'smooth'})}});
 el('export-csv').addEventListener('click',()=>{if(!filtered.length)return;const n=filtered.length,head=['Jabatan','Instansi','Jenis formasi','Jenjang','Lokasi','Unit kerja','Program studi','Kebutuhan','Keketatan 28 Des (alokasi)','Gaji minimum','Gaji maksimum'],cell=v=>{v=v==null?'':String(v);return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},lines=[head].concat(filtered.map(r=>[r[2],r[0],r[1],r[3],r[5],r[6],(r[4]||'').replace(/\|/g,', '),r[7],ketById.get(r[11])==null?'':fmt2(ketById.get(r[11])),r[9],r[10]])).map(row=>row.map(cell).join(';')),url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='formasi-cpns-'+String(M.snapshot).slice(0,10)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);const b=el('export-csv');b.textContent=fmt(n)+' baris diunduh';setTimeout(()=>{b.textContent='Unduh CSV'},1400)});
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