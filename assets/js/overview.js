(()=>{
 const {META:M,fmt,fmt1,fmt2,esc,date,ratioLabel,countUp}=window.CPNS,el=id=>document.getElementById(id);
 const needs=Number(M.totalKebutuhan)||0,formasi=Number(M.totalFormasi)||0,apps=Number(M.totalPelamar)||0,submit=Number(M.totalSubmit)||0;
 const motionOff=matchMedia('(prefers-reduced-motion: reduce)').matches;
 el('snapshot-date').textContent=date(M.submitDate);el('snapshot-source').textContent='BKN · '+M.submitTime+' WIB · '+M.jumlahInstansiSubmit+' instansi';
 countUp(el('metric-rows'),formasi,fmt,0);countUp(el('metric-needs'),needs,fmt,70);countUp(el('metric-applicants'),apps,fmt,140);countUp(el('metric-submit'),submit,fmt,210);
 const conv=apps?submit/apps*100:null;if(conv==null)el('metric-conversion').textContent='-';else countUp(el('metric-conversion'),conv,v=>fmt1(v)+'%',280);
 const hist=M.history||{};el('snapshot-history').textContent='Perubahan dari snapshot sebelumnya: '+fmt(hist.baru||0)+' baru · '+fmt(hist.berubah||0)+' berubah';const changeNodes=[[el('changed-new'),hist.baru||0],[el('changed-updated'),hist.berubah||0],[el('changed-removed'),hist.hilang||0]];changeNodes.forEach(([n,v])=>n.textContent=fmt(v));if(!motionOff){const runChange=()=>changeNodes.forEach(([n,v],i)=>countUp(n,v,fmt,i*60)),box=el('changed-new').closest('.snapshot-panel');if('IntersectionObserver' in window&&box){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();runChange()}},{threshold:.25});io.observe(box)}else runChange()}el('change-caption').textContent='Dibanding '+(hist.previous||'snapshot sebelumnya')+'.';
 const pressure=[...(M.pressure||[])].sort((a,b)=>(b.rasio_submit||0)-(a.rasio_submit||0));const pRoot=el('pressure-list');let showAll=false;
 const trendBy=Object.fromEntries((((M.trend||{}).instansi)||[]).map(r=>[r.nama,r.pelamar]));
 const spark=vals=>{const v=(vals||[]).filter(x=>x!=null);if(v.length<2)return '';const mi=Math.min(...v),ma=Math.max(...v),n=v.length,pts=v.map((x,i)=>{const px=i/(n-1)*60,py=ma===mi?8:16-(x-mi)/(ma-mi)*14;return px.toFixed(1)+','+py.toFixed(1)}).join(' ');return '<svg class="spark" viewBox="0 0 60 16" role="img" aria-label="Tren pelamar '+v.length+' snapshot"><title>Tren pelamar '+v.length+' snapshot</title><polyline points="'+pts+'" fill="none" stroke="#2d6596" stroke-width="1.4" stroke-linejoin="round"/></svg>'};
 let sorotName=null,sorotLock=false;
 function applySorot(){const on=!!sorotName,p=el('pressure-list'),svg=el('scatter-svg');if(p){const hasRow=on&&[...p.querySelectorAll('.pressure-item')].some(x=>x.dataset.agency===sorotName);p.classList.toggle('has-sorot',hasRow);p.querySelectorAll('.pressure-item').forEach(x=>x.classList.toggle('is-sorot',on&&x.dataset.agency===sorotName));p.querySelectorAll('.pressure-link').forEach(b=>{if(sorotLock&&b.dataset.agency===sorotName)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}if(svg){svg.classList.toggle('has-sorot',on);svg.querySelectorAll('.scatter-point').forEach(x=>x.classList.toggle('is-sorot',on&&x.dataset.agency===sorotName))}}
 function sorot(name){sorotName=name;applySorot()}
 function clearSorot(){if(sorotLock)return;sorotName=null;applySorot()}
 function lockSorot(name){sorotLock=true;sorot(name)}
 function unlockSorot(){sorotLock=false;sorotName=null;applySorot()}
 function drawPressure(){const list=showAll?pressure:pressure.slice(0,8),max=Math.max(...pressure.map(x=>x.rasio_submit||0),1);pRoot.innerHTML=list.map((x,i)=>{const ratio=x.kebutuhan?x.submit/x.kebutuhan:null,appRatio=x.kebutuhan?x.pelamar/x.kebutuhan:null,conv=x.pelamar?x.submit/x.pelamar*100:null,w=Math.max(3,Math.min(100,(ratio||0)/max*100));return '<div class="pressure-item" data-agency="'+esc(x.instansi)+'"><div class="pressure-row"><div><button type="button" class="pressure-name pressure-link" data-agency="'+esc(x.instansi)+'" aria-expanded="false" aria-controls="pressure-detail-'+i+'">'+esc(x.instansi)+'</button><div class="mini-track"><span data-width="'+w+'%"></span></div>'+spark(trendBy[x.instansi])+'</div><div class="pressure-stats"><span>Pelamar<strong>'+fmt(x.pelamar)+'</strong></span><span>Submit<strong>'+fmt(x.submit)+'</strong></span></div><div class="pressure-ratio">'+(ratio==null?'-':fmt2(ratio)+'×')+'<small>submit/kebutuhan '+ratioLabel+'</small><small>'+ (appRatio==null?'':fmt2(appRatio)+'× pelamar '+ratioLabel)+'</small><small>'+(conv==null?'':'konversi '+fmt1(conv)+'%')+'</small></div></div><div class="pressure-detail" id="pressure-detail-'+i+'" role="region" aria-label="Rincian formasi '+esc(x.instansi)+'" hidden></div></div>'}).join('');requestAnimationFrame(()=>pRoot.querySelectorAll('[data-width]').forEach(x=>x.style.width=x.dataset.width));applySorot()}
 let formasiRowsPromise;
 function loadFormasiRows(){if(window.CPNS_ROWS&&window.CPNS_ROWS.length)return Promise.resolve(window.CPNS_ROWS);if(!formasiRowsPromise)formasiRowsPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='data/formasi.js';script.onload=()=>window.CPNS_ROWS?resolve(window.CPNS_ROWS):reject(new Error('data formasi kosong'));script.onerror=()=>{formasiRowsPromise=null;reject(new Error('gagal memuat data formasi'))};document.head.appendChild(script)});return formasiRowsPromise}
 function fillJob(box,rows){const sorted=[...rows].sort((a,b)=>(Number(b[7])||0)-(Number(a[7])||0)),shown=sorted.slice(0,200);box.innerHTML=shown.map(r=>'<div class="detail-row"><span>'+esc(r[6]||'-')+(r[1]&&r[1]!=='UMUM'?'<small>'+esc(r[1].toLowerCase())+'</small>':'')+'</span><span>'+esc(r[5]||'-')+'</span><strong>'+fmt(r[7])+'</strong></div>').join('')+(sorted.length>200?'<p class="detail-caption">Menampilkan 200 dari '+fmt(sorted.length)+' formasi, diurutkan menurut kursi.</p>':'')}
 function renderAgencyDetail(pane,rows){const total=rows.reduce((sum,r)=>sum+(Number(r[7])||0),0),groups=new Map();for(const r of rows){const key=r[2],g=groups.get(key)||{jabatan:key,rows:[],kursi:0};g.rows.push(r);g.kursi+=Number(r[7])||0;groups.set(key,g)}const list=[...groups.values()].sort((a,b)=>b.kursi-a.kursi);pane.innerHTML='<p class="detail-caption">'+fmt(rows.length)+' formasi, '+fmt(total)+' kursi. Snapshot formasi '+date(M.snapshot)+'. Klik jabatan untuk melihat kebutuhan per formasi.</p><div class="detail-groups">'+list.map(g=>'<details class="detail-job"><summary><span>'+esc(g.jabatan)+'</span><span>'+fmt(g.rows.length)+' formasi · '+fmt(g.kursi)+' kursi</span></summary><div class="detail-body"></div></details>').join('')+'</div>';pane.querySelectorAll('.detail-job').forEach((node,i)=>node.addEventListener('toggle',()=>{if(!node.open||node.dataset.filled)return;node.dataset.filled='1';fillJob(node.querySelector('.detail-body'),list[i].rows)}))}
 pRoot.addEventListener('click',async e=>{const btn=e.target.closest('.pressure-link');if(!btn)return;lockSorot(btn.dataset.agency);const pane=btn.closest('.pressure-item').querySelector('.pressure-detail'),open=pane.hidden;pane.hidden=!open;btn.setAttribute('aria-expanded',String(open));if(!open||pane.dataset.loaded)return;pane.dataset.loaded='1';pane.innerHTML='<p class="detail-caption">Memuat rincian formasi…</p>';try{const rows=await loadFormasiRows();renderAgencyDetail(pane,rows.filter(r=>r[0]===btn.dataset.agency))}catch{pane.dataset.loaded='';pane.innerHTML='<p class="detail-caption">Rincian formasi gagal dimuat. Muat ulang halaman lalu coba lagi.</p>'}});
 pRoot.addEventListener('mouseover',e=>{const it=e.target.closest('.pressure-item');if(it&&!sorotLock)sorot(it.dataset.agency)});
 pRoot.addEventListener('mouseout',e=>{const it=e.target.closest('.pressure-item');if(!it||it.contains(e.relatedTarget))return;clearSorot()});
 pRoot.addEventListener('focusin',e=>{const it=e.target.closest('.pressure-item');if(it&&!sorotLock)sorot(it.dataset.agency)});
 pRoot.addEventListener('focusout',e=>{const it=e.target.closest('.pressure-item');if(!it||it.contains(e.relatedTarget))return;clearSorot()});
 addEventListener('keydown',e=>{if(e.key==='Escape')unlockSorot()});
 drawPressure();el('pressure-toggle').addEventListener('click',e=>{showAll=!showAll;e.currentTarget.setAttribute('aria-expanded',String(showAll));e.currentTarget.textContent=showAll?'Tampilkan lebih sedikit':'Lihat '+pressure.length+' instansi';drawPressure()});
 const hData=M.historical2024||{},hRows=(hData.instansi||[]).filter(x=>x.pendaftar!=null&&x.formasi>0).sort((a,b)=>(b.pendaftar/b.formasi)-(a.pendaftar/a.formasi));let hAll=false;
 function drawHistory(){const rows=hAll?hRows:hRows.slice(0,8);el('history-body').innerHTML=rows.map(x=>'<tr><td>'+esc(x.nama_2024||x.nama_2026)+'</td><td>'+fmt(x.formasi)+'</td><td>'+fmt(x.pendaftar)+'</td><td class="ratio-value">'+fmt2(x.pendaftar/x.formasi)+'×</td></tr>').join('')||'<tr><td colspan="4">Data 2024 tidak tersedia.</td></tr>';el('history-toggle').hidden=hRows.length<=8;el('history-toggle').textContent=hAll?'Tampilkan lebih sedikit':'Lihat semua pembanding ('+hRows.length+')'}
 drawHistory();el('history-toggle').addEventListener('click',e=>{hAll=!hAll;e.currentTarget.setAttribute('aria-expanded',String(hAll));drawHistory()});
 const KEM=window.CPNS_KEMENDIKDASMEN;
 if(KEM){
  el('kemendikdasmen-panel').hidden=false;
  el('kem-caption').textContent='Sebaran submit per formasi, '+date(KEM.tanggal)+'; rilis terpisah dari snapshot instansi '+date(M.submitDate)+'.';
  el('kem-stats').innerHTML=[['Formasi',fmt(KEM.formasi)],['Kursi',fmt(KEM.kursi)],['Submit',fmt(KEM.submit)],['Formasi tanpa submit',fmt(KEM.tanpaSubmit)]].map(x=>'<div class="explore-stat"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join('');
  el('kem-unit-body').innerHTML=(KEM.unit||[]).map(u=>'<tr><td>'+esc(u.nama)+'</td><td>'+fmt(u.formasi)+'</td><td>'+fmt(u.kursi)+'</td><td>'+fmt(u.submit)+'</td><td class="ratio-value">'+(u.kursi?fmt2(u.submit/u.kursi)+'×':'-')+'</td></tr>').join('');
  const s=KEM.statistik||{},st=(KEM.statistisi||[])[0],top=(KEM.teratas||[])[0],notes=['Median '+fmt(s.median)+' submit per formasi; p90 '+fmt(s.p90)+'.'];
  if(top)notes.push('Terpadat: '+top.jabatan+' '+fmt(top.submit)+' submit untuk '+fmt(top.kursi)+' kursi.');
  if(st)notes.push('Formasi '+st.jabatan+' di '+st.unit.split('|').slice(2).map(x=>x.trim()).join(' - ')+' '+fmt(st.submit)+' submit untuk '+fmt(st.kursi)+' kursi.');
  notes.push('Submit per formasi bukan peluang lolos.');
  el('kem-note').textContent=notes.join(' ');
 }
 const BGN=window.CPNS_BGN;
 if(BGN){
  el('bgn-panel').hidden=false;
  el('bgn-caption').textContent='Sebaran submit per formasi, '+date(BGN.tanggal)+'; rilis BKN menggabungkan jenis formasi per jabatan dan unit, terpisah dari snapshot instansi '+date(M.submitDate)+'.';
  el('bgn-stats').innerHTML=[['Baris rilis',fmt(BGN.formasi)],['Kursi',fmt(BGN.kursi)],['Submit',fmt(BGN.submit)],['Tanpa submit',fmt(BGN.tanpaSubmit)]].map(x=>'<div class="explore-stat"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join('');
  el('bgn-unit-body').innerHTML=(BGN.unit||[]).map(u=>'<tr><td>'+esc(u.nama)+'</td><td>'+fmt(u.formasi)+'</td><td>'+fmt(u.kursi)+'</td><td>'+fmt(u.submit)+'</td><td class="ratio-value">'+(u.kursi?fmt2(u.submit/u.kursi)+'×':'-')+'</td></tr>').join('');
  const s=BGN.statistik||{},top=(BGN.teratas||[])[0],notes=['Median '+fmt(s.median)+' submit per formasi; p90 '+fmt(s.p90)+'.'];
  if(top)notes.push('Terpadat: '+top.jabatan+' di '+top.unit.split(' - ')[0]+', '+fmt(top.submit)+' submit untuk '+fmt(top.kursi)+' kursi.');
  notes.push('Submit per formasi bukan peluang lolos.');
  el('bgn-note').textContent=notes.join(' ');
 }
 const TREN=M.trend;const tPanel=document.querySelector('.trend-panel');
 if(!TREN||!TREN.titik||TREN.titik.length<2){tPanel.hidden=true}else{
  const pts=TREN.titik,ts=pts.map(p=>Date.parse(p.tanggal+'T'+(p.waktu||'00.00').replace('.',':')+':00+07:00'));
  const W=640,R=616,TOP=24,BOTTOM=396;
  const short=s=>new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'}).format(new Date(s+'T00:00:00+07:00'));
  const series=name=>{const row=TREN.instansi.find(x=>x.nama===name);return row?{pelamar:row.pelamar,submit:row.submit}:{pelamar:pts.map(p=>p.pelamar),submit:pts.map(p=>p.submit)}};
  const LAST=ts[ts.length-1],FIRST=ts[0],TARGET=Date.parse('2026-12-21T23:59:00+07:00'),projK=(TARGET-LAST)/(LAST-FIRST),lastP=pts[pts.length-1].pelamar,firstP=pts[0].pelamar,projNasional=Math.round(lastP+(lastP-firstP)*projK);
  const prevPt=pts[pts.length-2],lastPt=pts[pts.length-1],deltaText=(d,base)=>(d>=0?'+':'')+fmt(d)+(base?' ('+(d>=0?'+':'')+fmt1(d/base*100)+'%)':'')+' sejak '+short(prevPt.tanggal);
  [['metric-applicants-delta',lastPt.pelamar-prevPt.pelamar,prevPt.pelamar],['metric-submit-delta',lastPt.submit-prevPt.submit,prevPt.submit]].forEach(([nodeId,d,base])=>{const node=el(nodeId);if(!node)return;node.textContent=deltaText(d,base);node.hidden=false;if(d<0)node.classList.add('neg')});
  el('trend-select').innerHTML=['<option value="">Nasional</option>'].concat(TREN.instansi.filter(r=>r.pelamar.filter(v=>v!=null).length>1).map(r=>'<option>'+esc(r.nama)+'</option>')).join('');
  el('trend-head').innerHTML=['Instansi'].concat(pts.map(p=>short(p.tanggal))).concat(['Delta '+short(pts[pts.length-2].tanggal)+'→'+short(pts[pts.length-1].tanggal),'Pertumbuhan','Proyeksi 21 Des']).map(v=>'<th>'+esc(v)+'</th>').join('');
  const svg=el('trend-svg');
  let trendRevealed=motionOff;
  let hideTip=()=>{};
  document.addEventListener('click',e=>{if(!e.target.closest('#trend-svg'))hideTip()});
  function draw(){
   const s=series(el('trend-select').value),label=el('trend-select').value||'Nasional';
   const firstI=s.pelamar.findIndex(v=>v!=null);let lastI=s.pelamar.length-1;while(lastI>=0&&s.pelamar[lastI]==null)lastI--;
   const projP=firstI>=0&&lastI>firstI?s.pelamar[lastI]+(s.pelamar[lastI]-s.pelamar[firstI])*projK:null;
   const slots=projP!=null?pts.length:pts.length-1;
   const L=svg.clientWidth<420?92:70,x=i=>L+i/slots*(R-L);
   const line=(vals,y)=>{let d='',open=false;vals.forEach((v,i)=>{if(v==null){open=false;return}d+=(open?' L ':' M ')+x(i).toFixed(1)+' '+y(v).toFixed(1);open=true});return d.trim()};
   const peak=Math.max(1,...s.pelamar.filter(v=>v!=null),...s.submit.filter(v=>v!=null),projP||0),scale=peak*1.1;
   const y=v=>BOTTOM-(v/scale)*(BOTTOM-TOP);
   const fs=(640/(svg.clientWidth||640)*10).toFixed(1);
   const rp=(640/(svg.clientWidth||640)*5).toFixed(1),rh=(640/(svg.clientWidth||640)*22).toFixed(1),sw=(640/(svg.clientWidth||640)*1.5).toFixed(1);
   const point=(v,i,color)=>v==null?'':'<circle class="trend-point" data-i="'+i+'" cx="'+x(i)+'" cy="'+y(v)+'" r="'+rp+'" fill="'+color+'" stroke="#fff" stroke-width="'+sw+'"/>';
   const hit=i=>'<rect class="trend-hit" data-i="'+i+'" x="'+(x(i)-rh)+'" y="'+TOP+'" width="'+(rh*2)+'" height="'+(BOTTOM-TOP)+'" fill="transparent" pointer-events="all" tabindex="0" role="img" aria-label="'+esc(short(pts[i].tanggal)+' '+pts[i].waktu+' WIB: '+(s.pelamar[i]==null?'-':fmt(s.pelamar[i]))+' pelamar, '+(s.submit[i]==null?'-':fmt(s.submit[i]))+' submit')+'"/>';
   const ghost=projP==null?'':'<path class="trend-line trend-proj" d="M'+x(lastI).toFixed(1)+' '+y(s.pelamar[lastI]).toFixed(1)+' L'+x(pts.length).toFixed(1)+' '+y(projP).toFixed(1)+'" fill="none" stroke="#6f7d90" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/><circle class="trend-proj-point" cx="'+x(pts.length).toFixed(1)+'" cy="'+y(projP).toFixed(1)+'" r="'+rp+'" fill="#fff" stroke="#6f7d90" stroke-width="'+sw+'"/>';
   svg.innerHTML='<line x1="'+L+'" y1="'+BOTTOM+'" x2="'+R+'" y2="'+BOTTOM+'" stroke="#dce5ef"/><line x1="'+L+'" y1="'+TOP+'" x2="'+L+'" y2="'+BOTTOM+'" stroke="#dce5ef"/>'+[0,.5,1].map(f=>'<line x1="'+L+'" y1="'+y(peak*f)+'" x2="'+R+'" y2="'+y(peak*f)+'" stroke="#eef2f7"/><text x="'+(L-6)+'" y="'+(y(peak*f)+3)+'" text-anchor="end" font-size="'+fs+'" fill="#6f7d90">'+fmt(peak*f)+'</text>').join('')+'<path class="trend-line" d="'+line(s.pelamar,y)+'" fill="none" stroke="#2d6596" stroke-width="2.5"/><path class="trend-line trend-dash" d="'+line(s.submit,y)+'" fill="none" stroke="#28785b" stroke-width="2.5"/>'+ghost+s.pelamar.map((v,i)=>point(v,i,'#2d6596')).join('')+s.submit.map((v,i)=>point(v,i,'#28785b')).join('')+pts.map((p,i)=>hit(i)).join('');
   if(!trendRevealed){svg.querySelectorAll('.trend-line:not(.trend-dash):not(.trend-proj)').forEach(p=>{const len=p.getTotalLength();p.style.transition='none';p.style.strokeDasharray=len;p.style.strokeDashoffset=len;p.getBoundingClientRect();p.style.transition=''});svg.querySelectorAll('.trend-dash,.trend-proj').forEach(p=>{p.style.transition='none';p.style.opacity=0;p.getBoundingClientRect();p.style.transition=''})}
   const tip=el('trend-tip'),chart=el('trend-chart');
   hideTip=()=>{tip.hidden=true;svg.querySelectorAll('.trend-point').forEach(p=>p.setAttribute('r',rp))};
   const showTip=i=>{const sv=s.pelamar[i],bv=s.submit[i],anchor=sv!=null?sv:bv;
    tip.innerHTML='<div class="trend-tip-date">'+esc(short(pts[i].tanggal))+' '+esc(pts[i].waktu)+' WIB</div>'+'<div><i class="trend-swatch swatch-pelamar"></i>Pelamar <strong>'+(sv==null?'-':fmt(sv))+'</strong></div>'+'<div><i class="trend-swatch swatch-submit"></i>Submit <strong>'+(bv==null?'-':fmt(bv))+'</strong></div>';
    tip.hidden=false;
    svg.querySelectorAll('.trend-point[data-i="'+i+'"]').forEach(p=>p.setAttribute('r',(rp*1.6).toFixed(1)));
    const cr=chart.getBoundingClientRect(),sr=svg.getBoundingClientRect(),scale=sr.width/640;
    const px=sr.left-cr.left+x(i)*scale,py=sr.top-cr.top+y(anchor)*scale,tw=tip.offsetWidth,th=tip.offsetHeight;
    tip.style.left=Math.min(Math.max(px,tw/2+4),Math.max(tw/2+4,cr.width-tw/2-4))+'px';
    if(py-th-8<0){tip.style.transform='translate(-50%,0)';tip.style.top=(py+14)+'px'}
    else{tip.style.transform='translate(-50%,-100%)';tip.style.top=(py-8)+'px'}
   };
   svg.querySelectorAll('.trend-hit').forEach(h=>{const i=+(h.getAttribute('data-i'));
    h.addEventListener('mouseenter',()=>showTip(i));h.addEventListener('mouseleave',hideTip);
    h.addEventListener('focus',()=>showTip(i));h.addEventListener('blur',hideTip);
    h.addEventListener('click',e=>{e.stopPropagation();showTip(i)});
   });
   el('trend-xlabels').innerHTML=pts.map((p,i)=>'<span style="left:'+(x(i)/W*100).toFixed(2)+'%">'+esc(short(p.tanggal))+'</span>').join('')+(projP==null?'':'<span class="proj-x" style="left:'+(x(pts.length)/W*100).toFixed(2)+'%">21 Des</span>');
   svg.setAttribute('aria-label','Tren '+label+' dari '+pts.map(p=>short(p.tanggal)).join(', ')+(projP==null?'':', proyeksi 21 Des '+fmt(projP)+' pelamar'));
  }
  const rows=TREN.instansi.filter(r=>r.pelamar.every(v=>v!=null)).map(r=>{const last=r.pelamar.length-1,prev=last-1;return {nama:r.nama,vals:r.pelamar,delta:r.pelamar[last]-r.pelamar[prev],proj:r.pelamar[last]+(r.pelamar[last]-r.pelamar[0])*projK}}).sort((a,b)=>b.delta-a.delta);
  let showAll=false;
  function drawRows(){const list=showAll?rows:rows.slice(0,8);el('trend-body').innerHTML=list.map(r=>'<tr><td>'+esc(r.nama)+'</td>'+r.vals.map(v=>'<td>'+fmt(v)+'</td>').join('')+'<td class="ratio-value">'+(r.delta>=0?'+':'')+fmt(r.delta)+'</td><td class="ratio-value">'+(r.vals[r.vals.length-2]?fmt1(r.delta/r.vals[r.vals.length-2]*100)+'%':'-')+'</td><td class="ratio-value">\u2248'+fmt(Math.round(r.proj))+'</td></tr>').join('');el('trend-toggle').hidden=rows.length<=8;el('trend-toggle').textContent=showAll?'Tampilkan lebih sedikit':'Lihat semua '+rows.length+' instansi';el('trend-toggle').setAttribute('aria-expanded',String(showAll))}
  el('trend-toggle').addEventListener('click',()=>{showAll=!showAll;drawRows()});
  el('trend-select').addEventListener('change',draw);
  addEventListener('resize',draw);
  el('trend-note').textContent='Kumulatif pelamar memilih, bukan laju harian. Proyeksi 21 Des = angka '+short(pts[pts.length-1].tanggal)+' + total kenaikan sejak '+short(pts[0].tanggal)+' × '+projK.toFixed(2).replace('.',',')+'; dengan asumsi laju rata-rata sejak '+short(pts[0].tanggal)+' bertahan, bukan angka BKN. Proyeksi nasional sekitar '+fmt(projNasional)+' pelamar. Total nasional '+short(pts[pts.length-1].tanggal)+' mencakup '+pts[pts.length-1].instansi+' instansi; satu instansi baru belum punya pembanding sehingga tidak masuk tabel.';
  draw();drawRows();
  if(!motionOff){
   const reveal=()=>{svg.querySelectorAll('.trend-line:not(.trend-dash):not(.trend-proj)').forEach(p=>p.style.strokeDashoffset=0);svg.querySelectorAll('.trend-dash,.trend-proj').forEach(p=>p.style.opacity=1);trendRevealed=true};
   if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();reveal()}},{threshold:.2});io.observe(el('trend-chart'))}else reveal();
  }
 }
 const scatterSvg=el('scatter-svg'),scatterTip=el('scatter-tip'),scatterBox=el('scatter-chart'),scatterLegend=el('scatter-legend');
 if(scatterSvg){
  const SP=pressure.filter(x=>x.kebutuhan>0&&x.rasio!=null&&x.rasio_submit!=null).sort((a,b)=>(b.formasi||0)-(a.formasi||0));
  const medianOf=values=>{const s=[...values].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
  const medX=medianOf(SP.map(x=>x.rasio)),medY=medianOf(SP.map(x=>x.rasio_submit));
  const maxF=Math.max(1,...SP.map(x=>Number(x.formasi)||0)),minF=Math.min(...SP.map(x=>Number(x.formasi)||0));
  const QUAD=[{label:'pelamar tinggi · submit tinggi',color:'#a34444',fill:'rgba(163,68,68,.06)'},{label:'pelamar tinggi · submit rendah',color:'#e2b640',fill:'rgba(226,182,64,.11)'},{label:'pelamar rendah · submit tinggi',color:'#2d6596',fill:'rgba(45,101,150,.07)'},{label:'pelamar rendah · submit rendah',color:'#28785b',fill:'rgba(40,120,91,.06)'}];
  const quadOf=x=>x.rasio>=medX?(x.rasio_submit>=medY?0:1):(x.rasio_submit>=medY?2:3);
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches,HIGHLIGHT='Badan Pusat Statistik';
  let scatterW=600,scatterAnimated=false,tipNode=null;
  function scatterGeometry(){
   const W=Math.max(300,Math.min(720,scatterBox.clientWidth||600));
   const H=Math.round(Math.max(300,Math.min(430,W*0.66)));
   const pad={l:W<420?42:52,r:14,t:24,b:42};
   return {W,H,pad};
  }
  function openAgency(name){
   scatterTip.hidden=true;
   let btn=[...pRoot.querySelectorAll('.pressure-link')].find(b=>b.dataset.agency===name);
   if(!btn){showAll=true;drawPressure();el('pressure-toggle').textContent='Tampilkan lebih sedikit';el('pressure-toggle').setAttribute('aria-expanded','true');btn=[...pRoot.querySelectorAll('.pressure-link')].find(b=>b.dataset.agency===name)}
   if(!btn)return;
   if(btn.getAttribute('aria-expanded')!=='true')btn.click();
   btn.scrollIntoView({block:'center',behavior:reduceMotion?'auto':'smooth'});lockSorot(name);
  }
  function showScatterTip(node){
   const i=+node.dataset.i,d=SP[i],core=node.querySelector('.scatter-core');
   const konv=d.pelamar?d.submit/d.pelamar*100:null;
   scatterTip.innerHTML='<strong>'+esc(d.instansi)+'</strong>'+'<div>'+fmt(d.kebutuhan)+' kursi · '+fmt(d.formasi)+' formasi</div>'+'<div>'+fmt(d.pelamar)+' pelamar · '+fmt2(d.rasio)+'× per kursi</div>'+'<div>'+fmt(d.submit)+' submit · '+fmt2(d.rasio_submit)+'× per kursi</div>'+(konv==null?'':'<div>Submit dari pelamar '+fmt1(konv)+'%</div>')+'<div class="tip-hint">Klik untuk rincian formasi</div>';
   const t=/translate\(([-\d.]+),([-\d.]+)\)/.exec(node.getAttribute('transform')),scale=(scatterSvg.getBoundingClientRect().width||scatterW)/scatterW;
   scatterTip.hidden=false;
   const w=scatterTip.offsetWidth,cx=t[1]*scale;
   scatterTip.style.left=Math.min(Math.max(cx-w/2,2),scatterBox.clientWidth-w-2)+'px';
   scatterTip.style.top=(t[2]*scale-(+core.dataset.r)*scale-7)+'px';
   tipNode=node;
  }
  function hideScatterTip(){scatterTip.hidden=true;tipNode=null}
  function animateScatter(){
   if(reduceMotion)return;
   const nodes=[...scatterSvg.querySelectorAll('.scatter-point')],t0=performance.now(),dur=460,step=22,total=dur+nodes.length*step;
   nodes.forEach(n=>{n.querySelector('.scatter-core').setAttribute('r','0');n.querySelector('.scatter-halo').setAttribute('r','0')});
   const frame=now=>{for(let i=0;i<nodes.length;i++){const p=Math.min(1,Math.max(0,(now-t0-i*step)/dur)),e=1-Math.pow(1-p,3),core=nodes[i].querySelector('.scatter-core'),halo=nodes[i].querySelector('.scatter-halo');core.setAttribute('r',(+core.dataset.r*e).toFixed(2));halo.setAttribute('r',(+halo.dataset.halo*e).toFixed(2))}if(now-t0<total)requestAnimationFrame(frame)};
   requestAnimationFrame(frame);
  }
  function drawScatter(){
   const {W,H,pad}=scatterGeometry();scatterW=W;
   const lx=Math.log10,dom=vals=>{const lo=lx(Math.min(...vals)),hi=lx(Math.max(...vals)),pad=Math.max((hi-lo)*.08,.03);return [lo-pad,hi+pad]},ticksOf=(lo,hi)=>{const out=[];for(let k=Math.floor(lo);k<=Math.ceil(hi);k++)for(const m of [1,3]){const v=m*Math.pow(10,k);if(lx(v)>=lo&&lx(v)<=hi)out.push(v)}return out.length?out:[Math.pow(10,Math.round((lo+hi)/2))]};
   const xd=dom(SP.map(d=>d.rasio)),yd=dom(SP.map(d=>d.rasio_submit)),xlo=xd[0],xhi=xd[1],ylo=yd[0],yhi=yd[1];
   const X=v=>pad.l+(lx(v)-xlo)/(xhi-xlo)*(W-pad.l-pad.r);
   const Y=v=>H-pad.b-(lx(v)-ylo)/(yhi-ylo)*(H-pad.t-pad.b);
   const midX=X(medX),midY=Y(medY),radius=k=>3+16*Math.sqrt((Number(k)||0)/maxF);
   const counts=[0,0,0,0];for(const x of SP)counts[quadOf(x)]++;
   const qrects='<rect x="'+pad.l+'" y="'+pad.t+'" width="'+(midX-pad.l)+'" height="'+(midY-pad.t)+'" fill="'+QUAD[2].fill+'"/><rect x="'+midX+'" y="'+pad.t+'" width="'+(W-pad.r-midX)+'" height="'+(midY-pad.t)+'" fill="'+QUAD[0].fill+'"/><rect x="'+pad.l+'" y="'+midY+'" width="'+(midX-pad.l)+'" height="'+(H-pad.b-midY)+'" fill="'+QUAD[3].fill+'"/><rect x="'+midX+'" y="'+midY+'" width="'+(W-pad.r-midX)+'" height="'+(H-pad.b-midY)+'" fill="'+QUAD[1].fill+'"/>';
   const ticksX=ticksOf(xlo,xhi).map(v=>'<line class="scatter-grid scatter-fade" x1="'+X(v)+'" y1="'+pad.t+'" x2="'+X(v)+'" y2="'+(H-pad.b)+'"/><text class="scatter-tick scatter-fade" x="'+X(v)+'" y="'+(H-pad.b+14)+'" text-anchor="middle">'+fmt(v)+'×</text>').join('');
   const ticksY=ticksOf(ylo,yhi).map(v=>'<line class="scatter-grid scatter-fade" x1="'+pad.l+'" y1="'+Y(v)+'" x2="'+(W-pad.r)+'" y2="'+Y(v)+'"/><text class="scatter-tick scatter-fade" x="'+(pad.l-6)+'" y="'+(Y(v)+3)+'" text-anchor="end">'+fmt(v)+'×</text>').join('');
   const bubbles=SP.map((d,i)=>{
    const r=radius(d.formasi),hr=Math.max(r+4,12),q=quadOf(d),isH=d.instansi===HIGHLIGHT;
    const label=d.instansi+': '+fmt(d.pelamar)+' pelamar, '+fmt(d.submit)+' submit, '+fmt(d.kebutuhan)+' kursi, '+fmt(d.formasi)+' formasi';
    return '<g class="scatter-point" transform="translate('+X(d.rasio).toFixed(1)+','+Y(d.rasio_submit).toFixed(1)+')" tabindex="0" role="button" data-i="'+i+'" data-agency="'+esc(d.instansi)+'" aria-label="'+esc(label)+'"><circle class="scatter-halo" r="'+hr.toFixed(1)+'" data-halo="'+hr.toFixed(1)+'"'+(isH?' stroke="#102d4f" stroke-opacity=".45" stroke-width="1.5"':'')+'/><circle class="scatter-core" r="'+r.toFixed(1)+'" data-r="'+r.toFixed(1)+'" fill="'+QUAD[q].color+'" fill-opacity=".92" stroke="#fff" stroke-width="1.4"/>'+(isH?'<text class="scatter-bps" text-anchor="middle" y="'+(-r-7).toFixed(1)+'">BPS</text>':'')+'</g>';
   }).join('');
   scatterSvg.setAttribute('viewBox','0 0 '+W+' '+H);
   scatterSvg.setAttribute('aria-label','Peta keketatan '+SP.length+' instansi: sumbu datar pelamar per kursi, sumbu tegak submit per kursi, ukuran gelembung jumlah formasi.');
   scatterSvg.innerHTML=qrects+ticksX+ticksY+'<line class="scatter-median scatter-fade" x1="'+midX+'" y1="'+pad.t+'" x2="'+midX+'" y2="'+(H-pad.b)+'"/><line class="scatter-median scatter-fade" x1="'+pad.l+'" y1="'+midY+'" x2="'+(W-pad.r)+'" y2="'+midY+'"/><line class="scatter-axis" x1="'+pad.l+'" y1="'+pad.t+'" x2="'+pad.l+'" y2="'+(H-pad.b)+'"/><line class="scatter-axis" x1="'+pad.l+'" y1="'+(H-pad.b)+'" x2="'+(W-pad.r)+'" y2="'+(H-pad.b)+'"/>'+'<text class="scatter-median-label scatter-fade" x="'+(midX+4)+'" y="'+(pad.t-8)+'">median '+fmt2(medX)+'×</text>'+'<text class="scatter-median-label scatter-fade" x="'+(pad.l+4)+'" y="'+(midY-5)+'">median '+fmt2(medY)+'×</text>'+bubbles+'<text class="scatter-axis-title scatter-fade" x="'+((pad.l+W-pad.r)/2)+'" y="'+(H-6)+'" text-anchor="middle">Pelamar per kursi (skala log)</text><text class="scatter-axis-title scatter-fade" transform="translate(11,'+((pad.t+H-pad.b)/2)+') rotate(-90)" text-anchor="middle">Submit per kursi</text>';
   scatterLegend.innerHTML=QUAD.map((q,i)=>'<span><i class="scatter-dot" style="background:'+q.color+'"></i>'+esc(q.label)+' ('+counts[i]+')</span>').join('')+'<span class="scatter-size">Ukuran gelembung = jumlah formasi '+fmt(minF)+' sampai '+fmt(maxF)+'</span>';
   scatterSvg.querySelectorAll('.scatter-point').forEach(node=>{
    const i=+node.dataset.i;
    node.addEventListener('mouseenter',()=>{showScatterTip(node);if(!sorotLock)sorot(SP[i].instansi)});
    node.addEventListener('mouseleave',()=>{hideScatterTip();clearSorot()});
    node.addEventListener('focus',()=>{showScatterTip(node);if(!sorotLock)sorot(SP[i].instansi)});
    node.addEventListener('blur',()=>{hideScatterTip();clearSorot()});
    node.addEventListener('click',e=>{e.stopPropagation();openAgency(SP[i].instansi)});
    node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openAgency(SP[i].instansi)}});
   });
   if(scatterAnimated)scatterSvg.classList.add('in');
  }
  document.addEventListener('click',e=>{if(!e.target.closest('#scatter-svg'))hideScatterTip()});
  addEventListener('resize',()=>{hideScatterTip();drawScatter()});
  drawScatter();
  if('IntersectionObserver' in window){
   const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();scatterSvg.classList.add('in');if(!scatterAnimated){scatterAnimated=true;animateScatter()}}},{threshold:.2});
   io.observe(scatterBox);
  }else{scatterSvg.classList.add('in');scatterAnimated=true;animateScatter()}
 }
 const target=Date.parse('2026-12-21T00:00:00+07:00'),parts=()=>{const n=Date.now(),t=Math.max(0,Math.floor((target-n)/1000));return {done:n>=target,d:Math.floor(t/86400),h:Math.floor(t%86400/3600),m:Math.floor(t%3600/60),s:t%60}};let timer;
 function countdown(){const x=parts();el('cd-days').textContent=String(x.d).padStart(2,'0');el('cd-hours').textContent=String(x.h).padStart(2,'0');el('cd-minutes').textContent=String(x.m).padStart(2,'0');el('cd-seconds').textContent=String(x.s).padStart(2,'0');el('cd-status').textContent=x.done?'Waktu target telah lewat.':'';if(x.done&&timer)clearInterval(timer)}countdown();if(!parts().done)timer=setInterval(countdown,1000);
})();