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
 document.querySelectorAll('[data-submit-date]').forEach(x=>x.textContent=date(META.submitDate));
 document.querySelectorAll('[data-submit-stamp]').forEach(x=>x.textContent=shortDate(META.submitDate)+' '+META.submitTime+' WIB');
 const estResmi=(META.submitEstimasi&&META.submitEstimasi.instansiResmi)||[];
 const isEst=name=>Boolean(META.submitEstimasi)&&!estResmi.includes(name);
 const agencyPressure=name=>(META.pressure||[]).find(x=>x.instansi===name)||null;
 const saved=()=>{try{const x=JSON.parse(localStorage.getItem('cpns-shortlist')||'[]');return Array.isArray(x)?x:[]}catch{return []}};
 const toggleSaved=id=>{let ids=saved();ids=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];localStorage.setItem('cpns-shortlist',JSON.stringify(ids));window.dispatchEvent(new CustomEvent('cpns-shortlist-change',{detail:ids}));return ids.includes(id)};
 const payloadFor=r=>{const a=agencyPressure(r[0]);return {agency:r[0],type:r[1],job:r[2],degree:r[3],majors:(r[4]||'').split('|').filter(Boolean),province:r[5],unit:r[6],need:r[7],salaryMin:r[9],salaryMax:r[10],id:r[11],bkn:a?{pelamar:a.pelamar,submit:a.submit,need:a.kebutuhan,date:META.submitDate,time:META.submitTime}:null,snapshot:META.snapshot}};
 const analysisUrl=r=>'analisis.html?id='+encodeURIComponent(r[11]);
 const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.main-nav');if(menu&&nav)menu.addEventListener('click',()=>{const open=nav.classList.toggle('is-open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Tutup navigasi':'Buka navigasi')});
 const motionSwitch=document.querySelector('.p5-switch');if(motionSwitch){const root=document.documentElement,key='cpns-motion',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;let on=null;try{on=localStorage.getItem(key)}catch{}if(on!=='on'&&on!=='off')on=!reduce;const apply=()=>{root.classList.toggle('p5-static',!on);motionSwitch.setAttribute('aria-checked',String(on));motionSwitch.setAttribute('aria-label',on?'Matikan animasi gerak':'Nyalakan animasi gerak')};apply();motionSwitch.addEventListener('click',()=>{on=!on;try{localStorage.setItem(key,on?'on':'off')}catch{}apply()})}
 const bgm=document.querySelector('#bgm-audio'),soundSwitch=document.querySelector('.p5-sound-switch');if(bgm&&soundSwitch){const key='cpns-sound',vol=.2;let on=false;try{on=localStorage.getItem(key)==='on'}catch{}const apply=()=>{soundSwitch.setAttribute('aria-checked',String(on));soundSwitch.setAttribute('aria-label',on?'Matikan musik latar':'Nyalakan musik latar');if(!on){bgm.pause();return}bgm.volume=vol;const p=bgm.play();if(p&&p.catch)p.catch(()=>{if(!on)return;const kick=e=>{if(!on||(e&&e.target&&e.target.closest&&e.target.closest('.p5-sound-switch')))return;bgm.volume=vol;bgm.play().then(()=>{document.removeEventListener('pointerdown',kick);document.removeEventListener('keydown',kick)}).catch(()=>{})};document.addEventListener('pointerdown',kick);document.addEventListener('keydown',kick)})};bgm.volume=vol;apply();soundSwitch.addEventListener('click',()=>{on=!on;try{localStorage.setItem(key,on?'on':'off')}catch{}apply()})}
 const lastObserved=vals=>{let v=null;for(const x of vals||[])if(x!=null)v=x;return v};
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
 window.CPNS={fmt,fmt1,fmt2,esc,norm,date,shortDate,ratioLabel,META,EST,ROWS,agencyPressure,saved,toggleSaved,payloadFor,analysisUrl,countUp,lastObserved,isEst};
})();