(()=>{
 const fmt=n=>n==null||!Number.isFinite(Number(n))?'-':new Intl.NumberFormat('id-ID',{maximumFractionDigits:0}).format(Number(n));
 const fmt1=n=>n==null||!Number.isFinite(Number(n))?'-':new Intl.NumberFormat('id-ID',{maximumFractionDigits:1}).format(Number(n));
 const fmt2=n=>n==null||!Number.isFinite(Number(n))?'-':new Intl.NumberFormat('id-ID',{minimumFractionDigits:1,maximumFractionDigits:2}).format(Number(n));
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
 const META=window.CPNS_META||{},EST=window.CPNS_ESTIMASI||{},ROWS=window.CPNS_ROWS||[];
 const date=s=>{if(!s)return 'Tanggal tidak tersedia';const d=new Date(String(s).slice(0,10)+'T00:00:00+07:00');return new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(d)};
 const shortDate=s=>{if(!s)return '';const d=new Date(String(s).slice(0,10)+'T00:00:00+07:00');return new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'}).format(d).replace(/\./g,'')};
 const motionOff=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const countUp=(node,value,format,delay)=>{if(!node)return;const target=Number(value)||0;if(motionOff){node.textContent=format(target);return}const dur=700,start=performance.now()+(delay||0),tick=now=>{const p=Math.min(1,Math.max(0,(now-start)/dur)),e=1-Math.pow(1-p,3);node.textContent=format(target*e);if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)};
 const submitShort=shortDate(META.submitDate),formasiShort=shortDate(META.snapshot),ratioLabel='('+(submitShort===formasiShort?formasiShort:submitShort+'/'+formasiShort)+')';
 document.querySelectorAll('[data-ratio-date]').forEach(x=>x.textContent=ratioLabel);
 document.querySelectorAll('[data-formasi-date]').forEach(x=>x.textContent=date(META.snapshot));
 document.querySelectorAll('[data-submit-stamp]').forEach(x=>x.textContent=shortDate(META.submitDate)+' '+META.submitTime+' WIB');
 const agencyPressure=name=>(META.pressure||[]).find(x=>x.instansi===name)||null;
 const saved=()=>{try{const x=JSON.parse(localStorage.getItem('cpns-shortlist')||'[]');return Array.isArray(x)?x:[]}catch{return []}};
 const toggleSaved=id=>{let ids=saved();ids=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];localStorage.setItem('cpns-shortlist',JSON.stringify(ids));window.dispatchEvent(new CustomEvent('cpns-shortlist-change',{detail:ids}));return ids.includes(id)};
 const payloadFor=r=>{const a=agencyPressure(r[0]);return {agency:r[0],type:r[1],job:r[2],degree:r[3],majors:(r[4]||'').split('|').filter(Boolean),province:r[5],unit:r[6],need:r[7],salaryMin:r[9],salaryMax:r[10],id:r[11],bkn:a?{pelamar:a.pelamar,submit:a.submit,need:a.kebutuhan,date:META.submitDate,time:META.submitTime}:null,snapshot:META.snapshot}};
 const analysisUrl=r=>'analisis.html?id='+encodeURIComponent(r[11]);
 const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.main-nav');if(menu&&nav)menu.addEventListener('click',()=>{const open=nav.classList.toggle('is-open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Tutup navigasi':'Buka navigasi')});
 // Estimasi final 27 Des memakai laju H-1 (slope dua titik terakhir); rata-rata = drift seluruh seri dan
 // diam = nilai terakhir tinggal skenario pembanding. Selang prediksi 68% lokal memakai simpangan baku laju
 // pertumbuhan log harian 4 interval terakhir (t dua sisi, df 3) sebagai faktor pada kenaikan dari nilai
 // terakhir, tanpa plafon domain.
 const T68=[1.819,1.312,1.189,1.134,1.104,1.084,1.070,1.060,1.053,1.046,1.041,1.037,1.034,1.031,1.029,1.026,1.024,1.023,1.021,1.020];
 const projectSeries=vals=>{if(!Array.isArray(vals))return null;const pts=((META.trend||{}).titik)||[];if(pts.length<3)return null;const DAY=864e5,ms=pts.map(p=>Date.parse(p.tanggal+'T'+(p.waktu||'00.00').replace('.',':')+':00+07:00')),XS=ms.map(t=>(t-ms[0])/DAY),XT=(Date.parse('2026-12-27T23:59:00+07:00')-ms[0])/DAY,xs=[],ys=[];vals.forEach((v,i)=>{if(v!=null&&i<XS.length){xs.push(XS[i]);ys.push(v)}});const n=xs.length;if(n<3)return null;const last=ys[n-1],h=Math.max(0,XT-xs[n-1]),d=(last-ys[0])/(xs[n-1]-xs[0]||1),d2=Math.max(0,(last-ys[n-2])/((xs[n-1]-xs[n-2])||1)),gr=[];for(let i=n-1;i>=1&&gr.length<4;i--){if(ys[i]>0&&ys[i-1]>0&&xs[i]>xs[i-1])gr.push(Math.log(ys[i]/ys[i-1])/(xs[i]-xs[i-1]))}const k=gr.length,sd=k>=2?(g=>Math.sqrt(gr.reduce((s,v)=>s+(v-g)*(v-g),0)/(k-1)))(gr.reduce((s,v)=>s+v,0)/k):0,f=(T68[Math.max(0,k-2)]||1.037)*sd*h,band=(y,rate)=>{const inc=Math.max(0,y-last);return {y,lo:last+inc*Math.exp(-f),hi:last+inc*Math.exp(f),rate,days:h}},yH1=last+d2*h,rata=band(last+d*h,d),terkini=band(yH1,d2),diam={y:last,lo:last,hi:last,rate:0,days:h};return {...terkini,last,scenarios:{rata,terkini,diam}}};
 // Sorter DOM generik untuk tabel statis (data-dom-sort): klik header mengurut baris yang sedang tampil.
 document.querySelectorAll('table[data-dom-sort]').forEach(tbl=>{
  const ths=[...tbl.querySelectorAll('thead th')];if(!ths.length)return;
  let active=-1,dir=1;
  ths.forEach((th,i)=>{
   th.classList.add('sortable');th.setAttribute('title','Klik untuk mengurutkan kolom ini');
   const sp=document.createElement('span');sp.className='sort-arrow';sp.textContent='↕';th.appendChild(sp);
   th.addEventListener('click',()=>{
    dir=(active===i)?-dir:1;active=i;
    ths.forEach((x,j)=>{x.classList.toggle('sort-active',j===i);const a=x.querySelector('.sort-arrow');if(a)a.textContent=j===i?(dir>0?'▲':'▼'):'↕'});
    const tb=tbl.tBodies[0];if(!tb)return;
    const num=v=>{const n=parseFloat(String(v).replace(/[^0-9.,-]/g,'').replace(',','.'));return Number.isFinite(n)?n:NaN};
    const rows=[...tb.rows];
    rows.sort((a,b)=>{const av=a.cells[i]?.innerText||'',bv=b.cells[i]?.innerText||'';const na=num(av),nb=num(bv);const c=(Number.isFinite(na)&&Number.isFinite(nb))?na-nb:av.localeCompare(bv,'id');return c*dir});
    rows.forEach(r=>tb.appendChild(r));
   });
  });
 });
 window.CPNS={fmt,fmt1,fmt2,esc,norm,date,shortDate,ratioLabel,META,EST,ROWS,agencyPressure,saved,toggleSaved,payloadFor,analysisUrl,countUp,projectSeries};
})();