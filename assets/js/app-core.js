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
 // diam = nilai terakhir tinggal skenario pembanding. Batas bawah selang dari galat ramalan satu langkah drift (dikunci di nilai terakhir);
 // batas atas dipotong ke margin proporsional setara plafon nasional 4,5 juta (asumsi domain pengguna), bukan dari rumus drift.
 const batasAtas=4.5e6,rasioAtas=(()=>{const pt=((META.trend||{}).titik)||[];if(pt.length<2)return 0;const ms=pt.map(p=>Date.parse(p.tanggal+'T'+(p.waktu||'00.00').replace('.',':')+':00+07:00')),DAY=864e5,xt=(Date.parse('2026-12-27T23:59:00+07:00')-ms[0])/DAY,xl=(ms[pt.length-1]-ms[0])/DAY,xp=(ms[pt.length-2]-ms[0])/DAY,last=pt[pt.length-1].pelamar,prev=pt[pt.length-2].pelamar,y=last+Math.max(0,(last-prev)/((xl-xp)||1))*(xt-xl);return y>0?Math.max(0,batasAtas/y-1):0})();
 const projectSeries=vals=>{if(!Array.isArray(vals))return null;const pts=((META.trend||{}).titik)||[];if(pts.length<3)return null;const DAY=864e5,ms=pts.map(p=>Date.parse(p.tanggal+'T'+(p.waktu||'00.00').replace('.',':')+':00+07:00')),XS=ms.map(t=>(t-ms[0])/DAY),XT=(Date.parse('2026-12-27T23:59:00+07:00')-ms[0])/DAY,T975=[12.706,4.303,3.182,2.776,2.571,2.447,2.365,2.306,2.262,2.228,2.201,2.179],xs=[],ys=[];vals.forEach((v,i)=>{if(v!=null&&i<XS.length){xs.push(XS[i]);ys.push(v)}});const n=xs.length;if(n<3)return null;const last=ys[n-1],h=Math.max(0,XT-xs[n-1]),t=T975[n-3]||2.086;const d=(last-ys[0])/(xs[n-1]-xs[0]||1),se=(()=>{let sse=0;for(let i=1;i<n;i++)sse+=Math.pow(ys[i]-ys[i-1]-d*(xs[i]-xs[i-1]),2);return Math.sqrt(sse/(n-2))*Math.sqrt(h+h*h/(n-1))})(),d2=Math.max(0,(last-ys[n-2])/((xs[n-1]-xs[n-2])||1)),yH1=last+d2*h,capW=yH1*rasioAtas,band=(y,rate)=>({y,lo:Math.max(y-t*se,last),hi:Math.min(y+t*se,y+capW),rate,days:h}),rata=band(last+d*h,d),terkini=band(yH1,d2),diam={y:last,lo:last,hi:last,rate:0,days:h};return {...terkini,last,scenarios:{rata,terkini,diam}}};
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