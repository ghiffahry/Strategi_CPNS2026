(()=>{
 const {META:M,fmt,fmt1,fmt2,esc,date,ratioLabel}=window.CPNS,el=id=>document.getElementById(id);
 const needs=Number(M.totalKebutuhan)||0,formasi=Number(M.totalFormasi)||0,apps=Number(M.totalPelamar)||0,submit=Number(M.totalSubmit)||0;
 el('snapshot-date').textContent=date(M.submitDate);el('snapshot-source').textContent='BKN · '+M.submitTime+' WIB · '+M.jumlahInstansiSubmit+' instansi';
 el('metric-rows').textContent=fmt(formasi);el('metric-needs').textContent=fmt(needs);el('metric-applicants').textContent=fmt(apps);el('metric-submit').textContent=fmt(submit);el('metric-conversion').textContent=apps?fmt1(submit/apps*100)+'%':'-';
 const hist=M.history||{};el('snapshot-history').textContent='Perubahan dari snapshot sebelumnya: '+fmt(hist.baru||0)+' baru · '+fmt(hist.berubah||0)+' berubah';el('changed-new').textContent=fmt(hist.baru||0);el('changed-updated').textContent=fmt(hist.berubah||0);el('changed-removed').textContent=fmt(hist.hilang||0);el('change-caption').textContent='Dibanding '+(hist.previous||'snapshot sebelumnya')+'.';
 const pressure=[...(M.pressure||[])].sort((a,b)=>(b.rasio_submit||0)-(a.rasio_submit||0));const pRoot=el('pressure-list');let showAll=false;
 function drawPressure(){const list=showAll?pressure:pressure.slice(0,8),max=Math.max(...pressure.map(x=>x.rasio_submit||0),1);pRoot.innerHTML=list.map((x,i)=>{const ratio=x.kebutuhan?x.submit/x.kebutuhan:null,appRatio=x.kebutuhan?x.pelamar/x.kebutuhan:null,w=Math.max(3,Math.min(100,(ratio||0)/max*100));return '<div class="pressure-item"><div class="pressure-row"><div><button type="button" class="pressure-name pressure-link" data-agency="'+esc(x.instansi)+'" aria-expanded="false" aria-controls="pressure-detail-'+i+'">'+esc(x.instansi)+'</button><div class="mini-track"><span data-width="'+w+'%"></span></div></div><div class="pressure-stats"><span>Pelamar<strong>'+fmt(x.pelamar)+'</strong></span><span>Submit<strong>'+fmt(x.submit)+'</strong></span></div><div class="pressure-ratio">'+(ratio==null?'-':fmt2(ratio)+'×')+'<small>submit/kebutuhan '+ratioLabel+'</small><small>'+ (appRatio==null?'':fmt2(appRatio)+'× pelamar '+ratioLabel)+'</small></div></div><div class="pressure-detail" id="pressure-detail-'+i+'" role="region" aria-label="Rincian formasi '+esc(x.instansi)+'" hidden></div></div>'}).join('');requestAnimationFrame(()=>pRoot.querySelectorAll('[data-width]').forEach(x=>x.style.width=x.dataset.width))}
 let formasiRowsPromise;
 function loadFormasiRows(){if(window.CPNS_ROWS&&window.CPNS_ROWS.length)return Promise.resolve(window.CPNS_ROWS);if(!formasiRowsPromise)formasiRowsPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='data/formasi.js';script.onload=()=>window.CPNS_ROWS?resolve(window.CPNS_ROWS):reject(new Error('data formasi kosong'));script.onerror=()=>{formasiRowsPromise=null;reject(new Error('gagal memuat data formasi'))};document.head.appendChild(script)});return formasiRowsPromise}
 function fillJob(box,rows){const sorted=[...rows].sort((a,b)=>(Number(b[7])||0)-(Number(a[7])||0)),shown=sorted.slice(0,200);box.innerHTML=shown.map(r=>'<div class="detail-row"><span>'+esc(r[6]||'-')+(r[1]&&r[1]!=='UMUM'?'<small>'+esc(r[1].toLowerCase())+'</small>':'')+'</span><span>'+esc(r[5]||'-')+'</span><strong>'+fmt(r[7])+'</strong></div>').join('')+(sorted.length>200?'<p class="detail-caption">Menampilkan 200 dari '+fmt(sorted.length)+' formasi, diurutkan menurut kursi.</p>':'')}
 function renderAgencyDetail(pane,rows){const total=rows.reduce((sum,r)=>sum+(Number(r[7])||0),0),groups=new Map();for(const r of rows){const key=r[2],g=groups.get(key)||{jabatan:key,rows:[],kursi:0};g.rows.push(r);g.kursi+=Number(r[7])||0;groups.set(key,g)}const list=[...groups.values()].sort((a,b)=>b.kursi-a.kursi);pane.innerHTML='<p class="detail-caption">'+fmt(rows.length)+' formasi, '+fmt(total)+' kursi. Snapshot formasi '+date(M.snapshot)+'. Klik jabatan untuk melihat kebutuhan per formasi.</p><div class="detail-groups">'+list.map(g=>'<details class="detail-job"><summary><span>'+esc(g.jabatan)+'</span><span>'+fmt(g.rows.length)+' formasi · '+fmt(g.kursi)+' kursi</span></summary><div class="detail-body"></div></details>').join('')+'</div>';pane.querySelectorAll('.detail-job').forEach((node,i)=>node.addEventListener('toggle',()=>{if(!node.open||node.dataset.filled)return;node.dataset.filled='1';fillJob(node.querySelector('.detail-body'),list[i].rows)}))}
 pRoot.addEventListener('click',async e=>{const btn=e.target.closest('.pressure-link');if(!btn)return;const pane=btn.closest('.pressure-item').querySelector('.pressure-detail'),open=pane.hidden;pane.hidden=!open;btn.setAttribute('aria-expanded',String(open));if(!open||pane.dataset.loaded)return;pane.dataset.loaded='1';pane.innerHTML='<p class="detail-caption">Memuat rincian formasi…</p>';try{const rows=await loadFormasiRows();renderAgencyDetail(pane,rows.filter(r=>r[0]===btn.dataset.agency))}catch{pane.dataset.loaded='';pane.innerHTML='<p class="detail-caption">Rincian formasi gagal dimuat. Muat ulang halaman lalu coba lagi.</p>'}});
 drawPressure();el('pressure-toggle').addEventListener('click',e=>{showAll=!showAll;e.currentTarget.setAttribute('aria-expanded',String(showAll));e.currentTarget.textContent=showAll?'Tampilkan lebih sedikit':'Lihat '+pressure.length+' instansi';drawPressure()});
 const hData=M.historical2024||{},hRows=(hData.instansi||[]).filter(x=>x.pendaftar!=null&&x.formasi>0).sort((a,b)=>(b.pendaftar/b.formasi)-(a.pendaftar/a.formasi));let hAll=false;
 function drawHistory(){const rows=hAll?hRows:hRows.slice(0,8);el('history-body').innerHTML=rows.map(x=>'<tr><td>'+esc(x.nama_2024||x.nama_2026)+'</td><td>'+fmt(x.formasi)+'</td><td>'+fmt(x.pendaftar)+'</td><td class="ratio-value">'+fmt2(x.pendaftar/x.formasi)+'×</td></tr>').join('')||'<tr><td colspan="4">Data 2024 tidak tersedia.</td></tr>';el('history-toggle').hidden=hRows.length<=8;el('history-toggle').textContent=hAll?'Tampilkan lebih sedikit':'Lihat semua pembanding ('+hRows.length+')'}
 drawHistory();el('history-toggle').addEventListener('click',e=>{hAll=!hAll;e.currentTarget.setAttribute('aria-expanded',String(hAll));drawHistory()});
 const KEM=window.CPNS_KEMENDIKDASMEN;
 if(KEM){
  el('kemendikdasmen-panel').hidden=false;
  el('kem-caption').textContent='Sebaran submit per formasi, '+date(KEM.tanggal)+'. Satu-satunya instansi dalam data yang diolah yang merilis rincian per formasi; instansi lain hanya agregat.';
  el('kem-stats').innerHTML=[['Formasi',fmt(KEM.formasi)],['Kursi',fmt(KEM.kursi)],['Submit',fmt(KEM.submit)],['Formasi tanpa submit',fmt(KEM.tanpaSubmit)]].map(x=>'<div class="explore-stat"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join('');
  el('kem-unit-body').innerHTML=(KEM.unit||[]).map(u=>'<tr><td>'+esc(u.nama)+'</td><td>'+fmt(u.formasi)+'</td><td>'+fmt(u.kursi)+'</td><td>'+fmt(u.submit)+'</td><td class="ratio-value">'+(u.kursi?fmt2(u.submit/u.kursi)+'×':'-')+'</td></tr>').join('');
  const s=KEM.statistik||{},st=(KEM.statistisi||[])[0],top=(KEM.teratas||[])[0],notes=['Median '+fmt(s.median)+' submit per formasi; p90 '+fmt(s.p90)+'.'];
  if(top)notes.push('Terpadat: '+top.jabatan+' '+fmt(top.submit)+' submit untuk '+fmt(top.kursi)+' kursi.');
  if(st)notes.push('Formasi '+st.jabatan+' di '+st.unit.split('|').slice(2).map(x=>x.trim()).join(' - ')+' '+fmt(st.submit)+' submit untuk '+fmt(st.kursi)+' kursi.');
  notes.push('Submit per formasi bukan peluang lolos.');
  el('kem-note').textContent=notes.join(' ');
 }
 const TREN=M.trend;const tPanel=document.querySelector('.trend-panel');
 if(!TREN||!TREN.titik||TREN.titik.length<2){tPanel.hidden=true}else{
  const pts=TREN.titik,ts=pts.map(p=>Date.parse(p.tanggal+'T'+(p.waktu||'00.00').replace('.',':')+':00+07:00'));
  const W=640,R=616,TOP=24,BOTTOM=200;
  const short=s=>new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'}).format(new Date(s+'T00:00:00+07:00'));
  const series=name=>{const row=TREN.instansi.find(x=>x.nama===name);return row?{pelamar:row.pelamar,submit:row.submit}:{pelamar:pts.map(p=>p.pelamar),submit:pts.map(p=>p.submit)}};
  el('trend-select').innerHTML=['<option value="">Nasional</option>'].concat(TREN.instansi.filter(r=>r.pelamar.filter(v=>v!=null).length>1).map(r=>'<option>'+esc(r.nama)+'</option>')).join('');
  el('trend-head').innerHTML=['Instansi'].concat(pts.map(p=>short(p.tanggal))).concat(['Delta '+short(pts[pts.length-2].tanggal)+'→'+short(pts[pts.length-1].tanggal),'Pertumbuhan']).map(v=>'<th>'+esc(v)+'</th>').join('');
  const svg=el('trend-svg');
  let hideTip=()=>{};
  document.addEventListener('click',e=>{if(!e.target.closest('#trend-svg'))hideTip()});
  function draw(){
   const s=series(el('trend-select').value),label=el('trend-select').value||'Nasional';
   const L=svg.clientWidth<420?92:48,x=i=>L+(ts[i]-ts[0])/(ts[ts.length-1]-ts[0])*(R-L);
   const line=(vals,y)=>{let d='',open=false;vals.forEach((v,i)=>{if(v==null){open=false;return}d+=(open?' L ':' M ')+x(i).toFixed(1)+' '+y(v).toFixed(1);open=true});return d.trim()};
   const peak=Math.max(1,...s.pelamar.filter(v=>v!=null),...s.submit.filter(v=>v!=null)),scale=peak*1.1;
   const y=v=>BOTTOM-(v/scale)*(BOTTOM-TOP);
   const fs=(640/(svg.clientWidth||640)*10).toFixed(1);
   const rp=(640/(svg.clientWidth||640)*5).toFixed(1),rh=(640/(svg.clientWidth||640)*22).toFixed(1),sw=(640/(svg.clientWidth||640)*1.5).toFixed(1);
   const point=(v,i,color)=>v==null?'':'<circle class="trend-point" data-i="'+i+'" cx="'+x(i)+'" cy="'+y(v)+'" r="'+rp+'" fill="'+color+'" stroke="#fff" stroke-width="'+sw+'"/>';
   const hit=i=>'<rect class="trend-hit" data-i="'+i+'" x="'+(x(i)-rh)+'" y="'+TOP+'" width="'+(rh*2)+'" height="'+(BOTTOM-TOP)+'" fill="transparent" pointer-events="all" tabindex="0" role="img" aria-label="'+esc(short(pts[i].tanggal)+' '+pts[i].waktu+' WIB: '+(s.pelamar[i]==null?'-':fmt(s.pelamar[i]))+' pelamar, '+(s.submit[i]==null?'-':fmt(s.submit[i]))+' submit')+'"/>';
   svg.innerHTML='<line x1="'+L+'" y1="'+BOTTOM+'" x2="'+R+'" y2="'+BOTTOM+'" stroke="#dce5ef"/><line x1="'+L+'" y1="'+TOP+'" x2="'+L+'" y2="'+BOTTOM+'" stroke="#dce5ef"/>'+[0,.5,1].map(f=>'<line x1="'+L+'" y1="'+y(peak*f)+'" x2="'+R+'" y2="'+y(peak*f)+'" stroke="#eef2f7"/><text x="'+(L-6)+'" y="'+(y(peak*f)+3)+'" text-anchor="end" font-size="'+fs+'" fill="#6f7d90">'+fmt(peak*f)+'</text>').join('')+'<path d="'+line(s.pelamar,y)+'" fill="none" stroke="#2d6596" stroke-width="2.5"/><path d="'+line(s.submit,y)+'" fill="none" stroke="#28785b" stroke-width="2.5"/>'+s.pelamar.map((v,i)=>point(v,i,'#2d6596')).join('')+s.submit.map((v,i)=>point(v,i,'#28785b')).join('')+pts.map((p,i)=>hit(i)).join('');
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
   el('trend-xlabels').innerHTML=pts.map((p,i)=>'<span style="left:'+(x(i)/W*100).toFixed(2)+'%">'+esc(short(p.tanggal))+'</span>').join('');
   svg.setAttribute('aria-label','Tren '+label+' dari '+pts.map(p=>short(p.tanggal)).join(', '));
  }
  const rows=TREN.instansi.filter(r=>r.pelamar.every(v=>v!=null)).map(r=>{const last=r.pelamar.length-1,prev=last-1;return {nama:r.nama,vals:r.pelamar,delta:r.pelamar[last]-r.pelamar[prev]}}).sort((a,b)=>b.delta-a.delta);
  let showAll=false;
  function drawRows(){const list=showAll?rows:rows.slice(0,8);el('trend-body').innerHTML=list.map(r=>'<tr><td>'+esc(r.nama)+'</td>'+r.vals.map(v=>'<td>'+fmt(v)+'</td>').join('')+'<td class="ratio-value">'+(r.delta>=0?'+':'')+fmt(r.delta)+'</td><td class="ratio-value">'+(r.vals[r.vals.length-2]?fmt1(r.delta/r.vals[r.vals.length-2]*100)+'%':'-')+'</td></tr>').join('');el('trend-toggle').hidden=rows.length<=8;el('trend-toggle').textContent=showAll?'Tampilkan lebih sedikit':'Lihat semua '+rows.length+' instansi';el('trend-toggle').setAttribute('aria-expanded',String(showAll))}
  el('trend-toggle').addEventListener('click',()=>{showAll=!showAll;drawRows()});
  el('trend-select').addEventListener('change',draw);
  addEventListener('resize',draw);
  el('trend-caption').textContent='Agregat tingkat instansi. Titik: '+pts.map(p=>short(p.tanggal)+' '+p.waktu+' WIB').join(', ')+'.';
  el('trend-note').textContent='Kumulatif pelamar memilih, bukan laju harian. Total nasional '+short(pts[pts.length-1].tanggal)+' mencakup '+pts[pts.length-1].instansi+' instansi; satu instansi baru belum punya pembanding sehingga tidak masuk tabel.';
  draw();drawRows();
 }
 const target=Date.parse('2026-12-21T00:00:00+07:00'),parts=()=>{const n=Date.now(),t=Math.max(0,Math.floor((target-n)/1000));return {done:n>=target,d:Math.floor(t/86400),h:Math.floor(t%86400/3600),m:Math.floor(t%3600/60),s:t%60}};let timer;
 function countdown(){const x=parts();el('cd-days').textContent=String(x.d).padStart(2,'0');el('cd-hours').textContent=String(x.h).padStart(2,'0');el('cd-minutes').textContent=String(x.m).padStart(2,'0');el('cd-seconds').textContent=String(x.s).padStart(2,'0');el('cd-status').textContent=x.done?'Waktu target telah lewat.':'';if(x.done&&timer)clearInterval(timer)}countdown();if(!parts().done)timer=setInterval(countdown,1000);
})();