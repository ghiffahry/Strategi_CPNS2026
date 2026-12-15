(() => {
  const D = window.SKD_DATA;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const C = window.CPNS || {};
  const fmt = C.fmt || (n => n == null || !Number.isFinite(+n) ? '-' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(+n));
  const fmt1 = C.fmt1 || (n => n == null || !Number.isFinite(+n) ? '-' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(+n));
  const fmt2 = C.fmt2 || (n => n == null || !Number.isFinite(+n) ? '-' : new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(+n));
  const esc = C.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const norm = C.norm || (s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim());

  if (!D) {
    document.querySelectorAll('.tab-panel').forEach(p => p.hidden = false);
    const box = $('skd-hist');
    if (box) box.innerHTML = '<div class="empty-state compact-empty">Data skd.js gagal dimuat. Jalankan python 01_script/export_skd_web.py lalu muat ulang.</div>';
    return;
  }

  const CATS = ['lolos', 'ambang', 'tidak', 'hadir'];
  const CAT_LABEL = { lolos: 'P/L (lolos)', ambang: 'P (status P)', tidak: 'TL / TMS', hadir: 'TH (tanpa nilai)' };
  const CAT_COLOR = { lolos: '#28785b', ambang: '#2d6596', tidak: '#a34444', hadir: '#8b98a8' };
  const BINS = D.meta.bins;
  const NB = BINS.n;

  const kategori = s => {
    s = String(s || '').toUpperCase();
    if (s.startsWith('P/L') || s.startsWith('LULUSAN')) return 'lolos';
    if (s === 'P') return 'ambang';
    if (s === 'TH' || s.startsWith('P/TH')) return 'hadir';
    return 'tidak';
  };

  const F = { tahun: '', instansi: '', jenis: '', cat: '' };
  const state = { tab: 'skd', cacheKey: '', cache: null, formasiId: '' };

  const matchGroup = g =>
    (!F.tahun || g.tahun === F.tahun) &&
    (!F.instansi || g.instansi === F.instansi) &&
    (!F.jenis || g.jenis === F.jenis) &&
    (!F.cat || g.cat === F.cat);

  const groups = () => D.groups.filter(matchGroup);
  const filesHavingSkaB = () => D.files.filter(f => f.skb > 0);
  const formasiRows = () => D.formasi.filter(f =>
    (!F.tahun || f.tahun === F.tahun) && (!F.instansi || f.instansi === F.instansi) && (!F.jenis || f.jenis === F.jenis));

  function quantile(xs, p) {
    const n = xs.length;
    if (!n) return null;
    const k = (n - 1) * p, lo = Math.floor(k), hi = Math.ceil(k);
    return lo === hi ? xs[lo] : xs[lo] + (xs[hi] - xs[lo]) * (k - lo);
  }
  function stat(xs) {
    if (!xs || !xs.length) return null;
    const n = xs.length, mean = xs.reduce((a, b) => a + b, 0) / n;
    return { n, min: xs[0], p25: quantile(xs, .25), med: quantile(xs, .5), p75: quantile(xs, .75), max: xs[n - 1], mean };
  }
  const merge = arrs => {
    let out = [];
    for (const a of arrs) if (a && a.length) out = out.concat(a);
    return out.sort((a, b) => a - b);
  };

  function current() {
    const key = F.tahun + '|' + F.instansi + '|' + F.jenis + '|' + F.cat;
    if (state.cacheKey !== key) {
      const gs = groups();
      const vals = merge(gs.map(g => g.vals));
      state.cache = { key, gs, vals, st: stat(vals) };
      state.cacheKey = key;
    }
    return state.cache;
  }

  function empty(node, msg) {
    node.innerHTML = '<div class="empty-state compact-empty">' + esc(msg || 'Tidak ada data pada filter ini.') + '</div>';
  }
  function kpi(node, items) {
    node.innerHTML = items.map(i =>
      '<article class="kpi-card"><div class="kpi-top"><span class="kpi-label">' + esc(i.label) + '</span></div>' +
      '<strong class="kpi-value">' + esc(i.value) + '</strong>' +
      (i.sub ? '<span class="subtext">' + esc(i.sub) + '</span>' : '') + '</article>').join('');
  }
  function legend(node, cats) {
    node.innerHTML = (cats || CATS).map(c => '<span><i class="legend-dot" style="background:' + CAT_COLOR[c] + '"></i>' + esc(CAT_LABEL[c]) + '</span>').join('');
  }

  /* ---------- gambar ---------- */

  function histSvg(container, gs) {
    const counts = {}; CATS.forEach(c => counts[c] = new Array(NB).fill(0));
    let max = 0;
    for (const g of gs) {
      if (!g.vals.length) continue;
      const c = counts[g.cat] || counts.tidak;
      for (const v of g.vals) {
        const b = Math.min(NB - 1, Math.max(0, Math.floor((v - BINS.min) / BINS.step)));
        c[b]++;
      }
    }
    const totals = new Array(NB).fill(0);
    CATS.forEach(c => counts[c].forEach((v, i) => totals[i] += v));
    max = Math.max(1, ...totals);
    const W = 680, H = 300, L = 48, R = 12, T = 12, B = 30;
    const pw = W - L - R, ph = H - T - B, bw = pw / NB;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Histogram SKD total">';
    for (let k = 0; k <= 4; k++) {
      const y = T + ph - ph * k / 4, val = Math.round(max * k / 4);
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#e1e7ee"/>';
      s += '<text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + fmt(val) + '</text>';
    }
    for (let i = 0; i < NB; i++) {
      let y = T + ph;
      for (const c of CATS) {
        const v = counts[c][i];
        if (!v) continue;
        const h = ph * v / max;
        y -= h;
        s += '<rect x="' + (L + i * bw) + '" y="' + y + '" width="' + Math.max(0.5, bw - 0.6) + '" height="' + h + '" fill="' + CAT_COLOR[c] + '"><title>' + (BINS.min + i * BINS.step) + '-' + (BINS.min + (i + 1) * BINS.step - 1) + ': ' + fmt(v) + '</title></rect>';
      }
    }
    for (let v = 0; v <= 550; v += 50) {
      const x = L + (v - BINS.min) / (BINS.max - BINS.min) * pw;
      s += '<text x="' + x + '" y="' + (H - 10) + '" text-anchor="middle">' + v + '</text>';
    }
    s += '<text x="' + (L + pw / 2) + '" y="' + (H - 1) + '" text-anchor="middle">SKD total</text></svg>';
    container.innerHTML = s;
  }

  function ecdfSvg(container, vals) {
    if (!vals.length) return empty(container);
    const W = 680, H = 300, L = 48, R = 12, T = 12, B = 30, pw = W - L - R, ph = H - T - B;
    const step = Math.max(1, Math.floor(vals.length / 700));
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="ECDF SKD total">';
    for (let k = 0; k <= 4; k++) {
      const y = T + ph - ph * k / 4;
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="#e1e7ee"/>';
      s += '<text x="' + (L - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + (k * 25) + '%</text>';
    }
    let path = '';
    for (let i = 0; i < vals.length; i += step) {
      const x = L + Math.min(1, Math.max(0, (vals[i] - BINS.min) / (BINS.max - BINS.min))) * pw;
      const y = T + ph - ph * ((i + 1) / vals.length);
      path += (path ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    const med = quantile(vals, .5);
    s += '<path d="' + path + '" fill="none" stroke="#2d6596" stroke-width="2"/>';
    if (med != null) {
      const x = L + med / BINS.max * pw;
      s += '<line x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="#e2b640" stroke-dasharray="4 3"/>';
      s += '<text x="' + (x + 4) + '" y="' + (T + 12) + '">median ' + fmt1(med) + '</text>';
    }
    for (let v = 0; v <= 550; v += 50) {
      const x = L + v / BINS.max * pw;
      s += '<text x="' + x + '" y="' + (H - 10) + '" text-anchor="middle">' + v + '</text>';
    }
    s += '</svg>';
    container.innerHTML = s;
  }

  function boxSvg(container, gs) {
    const by = new Map();
    for (const g of gs) {
      if (!g.vals.length) continue;
      const e = by.get(g.instansi) || { n: 0, arrs: [] };
      e.n += g.vals.length; e.arrs.push(g.vals); by.set(g.instansi, e);
    }
    const top = [...by.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 12);
    if (!top.length) return empty(container);
    const rows = top.map(([name, e]) => { const xs = merge(e.arrs); return { name, st: stat(xs), n: xs.length }; });
    const W = 700, H = rows.length * 30 + 46, L = 150, R = 16, T = 8, B = 30, pw = W - L - R, ph = H - T - B;
    const x = v => L + Math.min(1, Math.max(0, v / BINS.max)) * pw;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Sebaran SKD per instansi">';
    for (let v = 0; v <= 500; v += 100) {
      s += '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="#eef2f7"/>';
      s += '<text x="' + x(v) + '" y="' + (H - 10) + '" text-anchor="middle">' + v + '</text>';
    }
    rows.forEach((r, i) => {
      const y = T + i * 30 + 15;
      const st = r.st;
      const label = r.name.length > 24 ? r.name.slice(0, 23) + '…' : r.name;
      s += '<text x="' + (L - 8) + '" y="' + (y + 3) + '" text-anchor="end">' + esc(label) + '</text>';
      s += '<line x1="' + x(st.min) + '" x2="' + x(st.max) + '" y1="' + y + '" y2="' + y + '" stroke="#b9c7d6"/>';
      s += '<rect x="' + x(st.p25) + '" y="' + (y - 7) + '" width="' + Math.max(1, x(st.p75) - x(st.p25)) + '" height="14" rx="3" fill="#eaf2fa" stroke="#2d6596"/>';
      s += '<line x1="' + x(st.med) + '" x2="' + x(st.med) + '" y1="' + (y - 7) + '" y2="' + (y + 7) + '" stroke="#163b63" stroke-width="2"/>';
      s += '<circle cx="' + x(st.mean) + '" cy="' + y + '" r="2.2" fill="#e2b640"/>';
      s += '<title>' + esc(r.name) + ': n=' + fmt(r.n) + ', median=' + fmt1(st.med) + '</title>';
    });
    s += '</svg><p class="skd-note">Garis = median, kotak = p25-p75, titik kuning = rata-rata.</p>';
    container.innerHTML = s;
  }

  function canvasScatter(container, pts, opt) {
    if (!pts.length) return empty(container);
    const w = Math.max(320, container.clientWidth || 640), h = opt.height || 320;
    container.innerHTML = '';
    const cv = document.createElement('canvas');
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', (opt.ylabel || 'Y') + ' vs ' + (opt.xlabel || 'X') + ', ' + pts.length + ' titik');
    const dpr = window.devicePixelRatio || 1;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const L = 52, R = 14, T = 12, B = 34, pw = w - L - R, ph = h - T - B;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e1e7ee'; ctx.lineWidth = 1;
    ctx.fillStyle = '#6f7d90'; ctx.font = '10px Segoe UI, sans-serif';
    const xr = opt.xr, yr = opt.yr;
    const xp = opt.xlog ? v => L + (Math.log10(Math.max(1, v)) / Math.log10(xr[1] + 1)) * pw : v => L + (v - xr[0]) / (xr[1] - xr[0]) * pw;
    const yp = opt.ylog ? v => T + ph - (Math.log10(Math.max(1, v)) / Math.log10(yr[1] + 1)) * ph : v => T + ph - (v - yr[0]) / (yr[1] - yr[0]) * ph;
    for (let k = 0; k <= 4; k++) {
      const y = T + ph * k / 4;
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w - R, y); ctx.stroke();
      const val = opt.ylog ? Math.pow(10, Math.log10(yr[1] + 1) * (1 - k / 4)) - 1 : yr[0] + (yr[1] - yr[0]) * (1 - k / 4);
      ctx.textAlign = 'right'; ctx.fillText(fmt(val), L - 6, y + 3);
      const x = L + pw * k / 4;
      ctx.beginPath(); ctx.moveTo(x, T); ctx.lineTo(x, T + ph); ctx.stroke();
      const xv = opt.xlog ? Math.pow(10, Math.log10(xr[1] + 1) * k / 4) - 1 : xr[0] + (xr[1] - xr[0]) * k / 4;
      ctx.textAlign = 'center'; ctx.fillText(fmt(xv), x, h - 12);
    }
    ctx.textAlign = 'center';
    ctx.fillText(opt.xlabel || '', L + pw / 2, h - 1);
    ctx.save(); ctx.translate(11, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(opt.ylabel || '', 0, 0); ctx.restore();
    const alpha = pts.length > 5000 ? 0.22 : 0.5;
    for (const p of pts) {
      const x = xp(p.x), y = yp(p.y);
      if (x < L || x > w - R || y < T || y > T + ph) continue;
      ctx.fillStyle = p.c ? p.c : 'rgba(45,101,150,' + alpha + ')';
      if (p.c) ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(x, y, opt.r || 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    container.appendChild(cv);
  }

  /* ---------- panel 1 ---------- */

  function renderSkd() {
    const { gs, vals, st } = current();
    $('skd-caption').textContent = 'Filter aktif: ' + (F.tahun || 'semua tahun') + ', ' + (F.instansi || 'semua instansi') + ', ' + (F.jenis || 'semua jenis') + ', ' + (F.cat ? CAT_LABEL[F.cat] : 'semua status') + '.';
    if (!vals.length) {
      kpi($('skd-kpis'), [{ label: 'Peserta dengan SKD', value: '0' }]);
      ['skd-hist', 'skd-ecdf', 'skd-box'].forEach(id => empty($(id)));
      $('skd-hist-legend').innerHTML = '';
      return;
    }
    kpi($('skd-kpis'), [
      { label: 'Peserta dengan SKD', value: fmt(vals.length) },
      { label: 'Median', value: fmt1(st.med) },
      { label: 'P25 - P75', value: fmt1(st.p25) + ' - ' + fmt1(st.p75) },
      { label: 'Minimum - maksimum', value: fmt(st.min) + ' - ' + fmt(st.max) },
      { label: 'Rata-rata', value: fmt1(st.mean) },
    ]);
    histSvg($('skd-hist'), gs);
    legend($('skd-hist-legend'));
    ecdfSvg($('skd-ecdf'), vals);
    boxSvg($('skd-box'), gs);
  }

  /* ---------- panel 2 ---------- */

  function renderKompetisi() {
    const rows = formasiRows();
    const withKuota = rows.filter(f => f.kuota > 0);
    const ratios = withKuota.filter(f => f.n > 0).map(f => f.n / f.kuota).sort((a, b) => a - b);
    const cut = rows.map(f => f.pl_skd && f.pl_skd.min).filter(v => v != null).sort((a, b) => a - b);
    const tightF = withKuota.filter(f => f.n > 0).sort((a, b) => b.n / b.kuota - a.n / a.kuota)[0];
    const openF = withKuota.filter(f => f.n > 0).sort((a, b) => a.n / a.kuota - b.n / b.kuota)[0];
    kpi($('komp-kpis'), [
      { label: 'Formasi', value: fmt(rows.length), sub: fmt(withKuota.length) + ' dengan kuota' },
      { label: 'Peserta', value: fmt(rows.reduce((a, f) => a + f.n, 0)) },
      { label: 'Median rasio', value: fmt1(quantile(ratios, .5)) + 'x', sub: 'peserta per kuota' },
      { label: 'Rasio p90', value: fmt1(quantile(ratios, .9)) + 'x' },
      { label: 'Median SKD terendah P/L', value: fmt1(quantile(cut, .5)), sub: fmt(cut.length) + ' formasi ber-P/L' },
      { label: 'Paling ketat', value: tightF ? fmt1(tightF.n / tightF.kuota) + 'x' : '-', sub: esc(tightF ? tightF.jabatan || '(tanpa jabatan)' : '-') },
      { label: 'Paling tidak ketat', value: openF ? fmt1(openF.n / openF.kuota) + 'x' : '-', sub: esc(openF ? openF.jabatan || '(tanpa jabatan)' : '-') },
    ]);
    const pts = withKuota.filter(f => f.n > 0).map(f => ({ x: f.kuota, y: f.n }));
    const maxK = Math.max(1, ...pts.map(p => p.x)), maxN = Math.max(1, ...pts.map(p => p.y));
    canvasScatter($('komp-scatter'), pts, { xr: [1, maxK], yr: [1, maxN], xlog: true, ylog: true, xlabel: 'kuota (log)', ylabel: 'peserta (log)', r: 1.8, height: 340 });
    const top = withKuota.filter(f => f.n >= 5).map(f => ({ ...f, ratio: f.n / f.kuota })).sort((a, b) => b.ratio - a.ratio).slice(0, 10);
    $('komp-top').innerHTML = top.length ? top.map(f =>
      '<div class="hbar"><span class="label">' + esc(f.jabatan || '(tanpa jabatan)') + ' · ' + esc(f.instansi) + '</span>' +
      '<span class="val">' + fmt1(f.ratio) + 'x</span>' +
      '<div class="track"><div class="fill" style="width:' + Math.min(100, f.ratio / top[0].ratio * 100) + '%"></div></div></div>').join('')
      : '<div class="empty-state compact-empty">Tidak ada formasi dengan peserta minimal 5.</div>';
    $('komp-top').innerHTML += '<p class="skd-note">Rasio = peserta / kuota pada data. Bukan peluang lolos. SKD terendah P/L diambil dari status dokumen: pada dokumen SKD berarti lolos passing grade dan berhak ikut SKB, pada dokumen integrasi berarti lolos seleksi akhir.</p>';
    const list = withKuota.filter(f => f.n > 0).sort((a, b) => b.n / b.kuota - a.n / a.kuota).slice(0, 30);
    $('komp-body').innerHTML = list.map(f =>
      '<tr><td>' + esc(f.instansi) + '</td><td>' + esc(f.jabatan) + '</td><td>' + esc(f.lokasi) + '</td><td>' + esc(f.jenis) + '</td>' +
      '<td class="num">' + fmt(f.kuota) + '</td><td class="num">' + fmt(f.n) + '</td><td class="num">' + fmt1(f.n / f.kuota) + 'x</td>' +
      '<td class="num">' + fmt1(f.pl_skd && f.pl_skd.min) + '</td><td class="num">' + fmt(f.pl_n) + '</td>' +
      '<td class="num">' + fmt1(f.skd && f.skd.med) + '</td><td class="num">' + fmt1(f.skd && f.skd.p25) + '</td><td class="num">' + fmt1(f.skd && f.skd.p75) + '</td>' +
      '<td class="num">' + fmt(f.cat.lolos) + '</td></tr>').join('') || '<tr><td colspan="13">Tidak ada formasi pada filter ini.</td></tr>';
  }

  /* ---------- panel 3 ---------- */

  function renderSkb() {
    const pts = D.scatter.filter(p =>
      p[0] != null && p[1] != null &&
      (!F.instansi || p[2] === F.instansi) &&
      (!F.tahun || p[4] === F.tahun) &&
      (!F.cat || kategori(p[3]) === F.cat));
    const skd = pts.map(p => p[0]).sort((a, b) => a - b), skb = pts.map(p => p[1]).sort((a, b) => a - b);
    const ms = quantile(skd, .5), mb = quantile(skb, .5);
    kpi($('skb-kpis'), [
      { label: 'Peserta dengan SKB', value: fmt(pts.length), sub: 'dari ' + filesHavingSkaB().length + ' dokumen' },
      { label: 'Median SKD', value: fmt1(ms) },
      { label: 'Median SKB', value: fmt1(mb) },
      { label: 'Rentang SKD', value: fmt1(quantile(skd, 0)) + ' - ' + fmt1(quantile(skd, 1)) },
      { label: 'Rentang SKB', value: fmt1(quantile(skb, 0)) + ' - ' + fmt1(quantile(skb, 1)) },
    ]);
    $('skb-caption').textContent = pts.length
      ? 'Sebaran marginal SKD dan SKB pada ' + fmt(pts.length) + ' peserta yang memiliki kedua nilai. Grafik membandingkan distribusi masing-masing nilai, bukan hubungan antarvariabel.'
      : 'Tidak ada peserta dengan SKB pada filter ini.';
    distributionSvg($('skb-scatter'), skd, { min: 0, max: 550, step: 10, label: 'SKD total', color: '#2d6596' });
    distributionSvg($('skb-extra'), skb, { min: 0, max: 100, step: 5, label: 'SKB', color: '#b58a18' });
    const files = D.files.filter(f => f.skb > 0).sort((a, b) => b.skb - a.skb);
    $('skb-files').innerHTML = files.length
      ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>Dokumen</th><th class="num">Peserta</th><th class="num">Punya SKB</th></tr></thead><tbody>' +
        files.map(f => '<tr><td>' + esc(f.file) + '<br><small>' + esc(f.instansi) + ' · ' + esc(f.tahun) + '</small></td><td class="num">' + fmt(f.peserta) + '</td><td class="num">' + fmt(f.skb) + '</td></tr>').join('') +
        '</tbody></table></div>' : '<div class="empty-state compact-empty">Tidak ada dokumen dengan nilai SKB.</div>';
  }

  /* ---------- panel 4 ---------- */

  function renderLulus() {
    const gs = groups();
    const by = new Map();
    let tot = 0;
    for (const g of gs) {
      const e = by.get(g.instansi) || { n: 0, cat: { lolos: 0, ambang: 0, tidak: 0, hadir: 0 } };
      e.n += g.n; e.cat[g.cat] += g.n; by.set(g.instansi, e); tot += g.n;
    }
    const rows = [...by.entries()].filter(([, e]) => e.n > 0).sort((a, b) => b[1].n - a[1].n);
    const sum = c => rows.reduce((a, [, e]) => a + e.cat[c], 0);
    kpi($('lulus-kpis'), [
      { label: 'Peserta', value: fmt(tot) },
      { label: 'Lolos / P-L', value: fmt(sum('lolos')), sub: fmt1(tot ? sum('lolos') / tot * 100 : 0) + '% dari peserta' },
      { label: 'Status P', value: fmt(sum('ambang')) },
      { label: 'Tidak lolos', value: fmt(sum('tidak')), sub: 'TL dan TMS' },
      { label: 'Tanpa nilai', value: fmt(sum('hadir')), sub: 'status TH' },
    ]);
    const top = rows.slice(0, 12);
    $('lulus-bars').innerHTML = top.map(([name, e]) => {
      const seg = CATS.map(c => e.cat[c] ? '<span class="cat-' + c + '" style="width:' + (e.cat[c] / e.n * 100) + '%" title="' + esc(CAT_LABEL[c]) + ': ' + fmt(e.cat[c]) + '"></span>' : '').join('');
      return '<div class="stacked-row"><span class="name" title="' + esc(name) + '">' + esc(name) + '</span><div class="stacked-bar">' + seg + '</div><span class="val">' + fmt1(e.cat.lolos / e.n * 100) + '%</span></div>';
    }).join('') || '<div class="empty-state compact-empty">Tidak ada data.</div>';
    legend($('lulus-legend'));
    $('lulus-body').innerHTML = rows.slice(0, 30).map(([name, e]) =>
      '<tr><td>' + esc(name) + '</td><td class="num">' + fmt(e.n) + '</td><td class="num">' + fmt(e.cat.lolos) + '</td><td class="num">' + fmt(e.cat.ambang) + '</td><td class="num">' + fmt(e.cat.tidak) + '</td><td class="num">' + fmt(e.cat.hadir) + '</td><td class="num">' + fmt1(e.cat.lolos / e.n * 100) + '%</td></tr>').join('')
      || '<tr><td colspan="7">Tidak ada data.</td></tr>';
    const inst = F.instansi && D.instansi.find(i => i.nama === F.instansi);
    if (inst) {
      const st = Object.entries(inst.status || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
      $('lulus-exact').innerHTML = st.length
        ? '<div class="table-scroll"><table class="data-table"><thead><tr><th>Status tercetak</th><th class="num">Jumlah</th></tr></thead><tbody>' +
          st.map(([k, v]) => '<tr><td>' + esc(k || '(kosong)') + '</td><td class="num">' + fmt(v) + '</td></tr>').join('') + '</tbody></table></div><p class="skd-note">Rincian untuk ' + esc(inst.nama) + ' mencakup semua tahun pada data, bukan hanya filter tahun aktif.</p>'
        : '<div class="empty-state compact-empty">Status tidak tersedia.</div>';
    } else {
      $('lulus-exact').innerHTML = '<div class="empty-state compact-empty">Pilih satu instansi pada filter global untuk melihat status yang tercetak persis.</div>';
    }
  }

  /* ---------- panel 6 ---------- */

  function distributionSvg(container, vals, opt) {
    if (!vals.length) return empty(container, 'Belum ada nilai untuk filter ini.');
    const n = Math.ceil((opt.max - opt.min) / opt.step), counts = new Array(n).fill(0);
    vals.forEach(v => { const b = Math.max(0, Math.min(n - 1, Math.floor((v - opt.min) / opt.step))); counts[b]++; });
    const max = Math.max(1, ...counts), W = 680, H = 280, L = 48, R = 12, T = 14, B = 36, pw = W-L-R, ph = H-T-B, bw = pw/n;
    let s = '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Distribusi '+esc(opt.label)+'">';
    for(let k=0;k<=4;k++){const y=T+ph-ph*k/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" stroke="#e1e7ee"/><text x="'+(L-6)+'" y="'+(y+3)+'" text-anchor="end">'+fmt1(max*k/4)+'</text>';}
    counts.forEach((v,i)=>{const h=ph*v/max;s+='<rect x="'+(L+i*bw)+'" y="'+(T+ph-h)+'" width="'+Math.max(1,bw-1)+'" height="'+h+'" rx="2" fill="'+opt.color+'" opacity=".78"><title>'+opt.label+' '+(opt.min+i*opt.step)+'–'+(opt.min+(i+1)*opt.step-1)+': '+fmt(v)+' peserta</title></rect>';});
    const ticks=opt.max===100?[0,20,40,60,80,100]:[0,100,200,300,400,500];
    ticks.forEach(v=>{const x=L+(v-opt.min)/(opt.max-opt.min)*pw;s+='<text x="'+x+'" y="'+(H-12)+'" text-anchor="middle">'+v+'</text>';});
    s+='<text x="'+(L+pw/2)+'" y="'+(H-1)+'" text-anchor="middle">'+esc(opt.label)+'</text></svg>';
    container.innerHTML=s;
  }

  function comparisonHistSvg(container, selected, pl, national) {
    const bins = D.meta.bins, n=bins.n, W=760, H=320, L=58, R=14, T=16, B=38, pw=W-L-R, ph=H-T-B;
    const series=[
      {label:'Formasi terpilih · semua',values:selected,color:'#2d6596'},
      {label:'Formasi terpilih · P/L',values:pl,color:'#28785b'},
      {label:'Nasional · jabatan sama',values:national,color:'#d0a12d'},
    ].map(x=>({...x,total:x.values.reduce((a,v)=>a+v,0)||1}));
    const max=Math.max(.01,...series.flatMap(q=>q.values.map(x=>x/q.total*100)));
    let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Histogram nilai SKD semua peserta dan peserta P/L pada formasi terpilih dibanding nasional">';
    for(let k=0;k<=4;k++){const y=T+ph-ph*k/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" stroke="#e1e7ee"/><text x="'+(L-7)+'" y="'+(y+3)+'" text-anchor="end">'+fmt1(max*k/4)+'%</text>';}
    const bw=pw/n, bar=bw/3.15;
    for(let i=0;i<n;i++){const x=L+i*bw;series.forEach((q,j)=>{const count=q.values[i]||0,h=ph*(count/q.total*100)/max;s+='<rect x="'+(x+j*bar)+'" y="'+(T+ph-h)+'" width="'+Math.max(.7,bar-.45)+'" height="'+h+'" fill="'+q.color+'" opacity=".84"><title>'+q.label+', '+(bins.min+i*bins.step)+'–'+(bins.min+(i+1)*bins.step-1)+': '+fmt(count)+' peserta ('+fmt1(count/q.total*100)+'%)</title></rect>';});}
    for(let v=0;v<=500;v+=50){const x=L+(v-bins.min)/(bins.max-bins.min)*pw;s+='<text x="'+x+'" y="'+(H-13)+'" text-anchor="middle">'+v+'</text>';}
    s+='</svg>';container.innerHTML=s;
  }

  function formationHistSvg(container, all, pl) {
    const bins=D.meta.bins,n=bins.n,W=720,H=270,L=54,R=12,T=14,B=36,pw=W-L-R,ph=H-T-B;
    const sets=[
      {name:'Semua nilai SKD',values:all,color:'#2d6596'},
      {name:'Nilai SKD P/L',values:pl,color:'#28785b'},
    ].map(x=>({...x,total:x.values.reduce((a,v)=>a+v,0)||1}));
    const max=Math.max(.01,...sets.flatMap(q=>q.values.map(v=>v/q.total*100)));
    let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Histogram nilai SKD formasi terpilih dan subset P/L">';
    for(let k=0;k<=4;k++){const y=T+ph-ph*k/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y+'" y2="'+y+'" stroke="#e1e7ee"/><text x="'+(L-7)+'" y="'+(y+3)+'" text-anchor="end">'+fmt1(max*k/4)+'%</text>';}
    const bw=pw/n,bar=bw/2.2;
    for(let i=0;i<n;i++){const x=L+i*bw;sets.forEach((q,j)=>{const count=q.values[i]||0,h=ph*(count/q.total*100)/max;s+='<rect x="'+(x+j*bar)+'" y="'+(T+ph-h)+'" width="'+Math.max(.8,bar-.5)+'" height="'+h+'" fill="'+q.color+'" opacity=".84"><title>'+q.name+', '+(bins.min+i*bins.step)+'–'+(bins.min+(i+1)*bins.step-1)+': '+fmt(count)+' peserta ('+fmt1(count/q.total*100)+'%)</title></rect>';});}
    for(let v=0;v<=500;v+=50){const x=L+(v-bins.min)/(bins.max-bins.min)*pw;s+='<text x="'+x+'" y="'+(H-13)+'" text-anchor="middle">'+v+'</text>';}
    s+='<text x="'+(L+pw/2)+'" y="'+(H-1)+'" text-anchor="middle">SKD total</text></svg>';container.innerHTML=s;
  }

  function renderJabatan() {
    const query=norm($('fx-search').value), year=$('fx-year').value, agency=$('fx-instansi').value;
    let rows=D.formasi.filter(f=>(!year||f.tahun===year)&&(!agency||f.instansi===agency)&&(!query||norm(f.jabatan).includes(query))).sort((a,b)=>b.n-a.n);
    $('fx-count').textContent=fmt(rows.length)+' formasi cocok'+(rows.length>35?' · menampilkan 35 hasil dengan peserta terbanyak':'')+'. Cari nama jabatan, lalu pilih baris untuk melihat statistik dan distribusinya.';
    $('fx-results').innerHTML=rows.slice(0,35).map(f=>'<button class="formation-result" type="button" data-id="'+esc(f.id)+'"><strong>'+esc(f.jabatan||'(jabatan tidak tercantum)')+'</strong><span>'+esc(f.instansi)+' · '+esc(f.tahun)+' · '+esc(f.lokasi||'lokasi tidak tercantum')+' · '+esc(f.jenis||'jenis tidak tercantum')+'</span><small>'+fmt(f.n)+' peserta · kuota '+fmt(f.kuota)+'</small></button>').join('')||'<div class="empty-state compact-empty">Tidak ada formasi yang cocok.</div>';
    $('fx-results').querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',()=>{state.formasiId=b.dataset.id;renderSelectedFormation();}));
    if(!state.formasiId||!D.formasi.some(f=>f.id===state.formasiId)||!rows.some(f=>f.id===state.formasiId)) state.formasiId='';
    renderSelectedFormation();
  }

  function renderSelectedFormation() {
    const f=D.formasi.find(x=>x.id===state.formasiId), detail=$('fx-detail');
    document.querySelectorAll('.formation-result').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===state.formasiId)));
    if(!f){detail.innerHTML='<div class="empty-state compact-empty">Pilih formasi dari daftar untuk melihat ringkasan.</div>';kpi($('fx-national'),[]);$('fx-national-caption').textContent='';empty($('fx-chart'),'Pilih formasi untuk membandingkan dengan jabatan yang sama secara nasional.');return;}
    const same=D.formasi.filter(x=>x.jabatan===f.jabatan&&x.tahun===f.tahun&&x.jenis===f.jenis);
    const nationalHist=new Array(D.meta.bins.n).fill(0);same.forEach(x=>(x.hist||[]).forEach((v,i)=>nationalHist[i]+=v));
    const hist=f.hist||new Array(D.meta.bins.n).fill(0), plHist=f.pl_hist||new Array(D.meta.bins.n).fill(0);
    const natN=same.reduce((a,x)=>a+x.n,0), natQuota=same.reduce((a,x)=>a+x.kuota,0), natPass=same.reduce((a,x)=>a+x.pl_n,0), natInst=new Set(same.map(x=>x.instansi)).size;
    const skdN=same.reduce((a,x)=>a+(x.skd?.n||0),0), skbN=same.reduce((a,x)=>a+(x.skb?.n||0),0);
    const cat=f.cat||{};
    const extremeTable=(title,items)=>'<section class="pl-extremes-card"><h4>'+title+'</h4><div class="table-scroll"><table class="data-table"><thead><tr><th>#</th><th>SKD</th><th>TWK</th><th>TIU</th><th>TKP</th></tr></thead><tbody>'+((items||[]).map((x,i)=>'<tr><td>'+(i+1)+'</td><td class="num">'+fmt1(x.skd)+'</td><td class="num">'+fmt1(x.twk)+'</td><td class="num">'+fmt1(x.tiu)+'</td><td class="num">'+fmt1(x.tkp)+'</td></tr>').join('')||'<tr><td colspan="5">Tidak ada nilai P/L yang tercatat.</td></tr>')+'</tbody></table></div></section>';
    $('fx-detail').innerHTML='<div class="formation-detail-head"><div><p class="eyebrow">Formasi terpilih</p><h3>'+esc(f.jabatan||'(jabatan tidak tercantum)')+'</h3><p>'+esc(f.instansi)+' · '+esc(f.tahun)+' · '+esc(f.lokasi||'lokasi tidak tercantum')+' · '+esc(f.jenis||'jenis tidak tercantum')+'</p></div><small>Kuota '+fmt(f.kuota)+'</small></div><div class="formation-metrics">'+[
      ['Peserta',fmt(f.n),'pada baris sumber ini'],['Median SKD',fmt1(f.skd&&f.skd.med),fmt1(f.skd&&f.skd.p25)+'–'+fmt1(f.skd&&f.skd.p75)+' P25–P75'],['Status peserta',fmt((cat.lolos||0)+(cat.ambang||0)+(cat.tidak||0)+(cat.hadir||0)),fmt(cat.lolos||0)+' P/L · '+fmt(cat.ambang||0)+' P · '+fmt(cat.tidak||0)+' TL/TMS · '+fmt(cat.hadir||0)+' TH'],['Rasio peserta/kuota',fmt1(f.kuota?f.n/f.kuota:null)+'x','bukan peluang lolos']
    ].map(m=>'<div class="formation-metric"><span>'+m[0]+'</span><strong>'+m[1]+'</strong><small>'+m[2]+'</small></div>').join('')+'</div><div class="formation-histogram"><div class="skd-chart-head"><strong>Histogram SKD formasi ini</strong><span>bin 10 poin · proporsi dalam tiap kelompok</span></div><div class="formation-hist-summary"><div><span>Peserta dengan SKD</span><strong>'+fmt(f.skd&&f.skd.n)+'</strong><small>median '+fmt1(f.skd&&f.skd.med)+'</small></div><div><span>Nilai SKD P/L</span><strong>'+fmt(f.pl_skd&&f.pl_skd.n)+'</strong><small>'+((f.stage==='skb')?'status tahap integrasi':'status tahap SKD')+'</small></div><div><span>Rentang SKD P/L</span><strong>'+fmt1(f.pl_skd&&f.pl_skd.min)+'–'+fmt1(f.pl_skd&&f.pl_skd.max)+'</strong><small>median '+fmt1(f.pl_skd&&f.pl_skd.med)+'</small></div><div><span>SKD tertinggi non-P/L</span><strong>'+fmt1(f.nonpl_max)+'</strong><small>di antara peserta non-P/L bernilai</small></div></div><div id="fx-formation-hist"></div><div class="chart-legend"><span><i class="legend-dot" style="background:#2d6596"></i>Semua peserta formasi</span><span><i class="legend-dot" style="background:#28785b"></i>Peserta P/L</span></div></div><div class="pl-component-grid">'+[
      ['TWK',f.pl_twk],['TIU',f.pl_tiu],['TKP',f.pl_tkp]
    ].map(([name,st])=>'<div class="pl-component-card"><span>'+name+' · peserta P/L</span><strong>'+fmt1(st&&st.med)+'</strong><small>'+(st?fmt1(st.p25)+'–'+fmt1(st.p75)+' P25–P75 · n='+fmt(st.n):'komponen tidak tersedia')+'</small></div>').join('')+'</div><div class="pl-extremes-grid">'+extremeTable('3 SKD tertinggi · P/L',f.pl_top)+extremeTable('3 SKD terendah · P/L',f.pl_bottom)+'</div><p class="skd-note">Daftar diurutkan berdasarkan SKD total; tabel menampilkan komponennya tanpa nomor peserta. Nilai yang tidak tercatat ditampilkan sebagai tanda pisah.'+(f.pl_skd&&f.pl_skd.n<6?' Jumlah nilai P/L kurang dari enam, sehingga sebagian peserta dapat muncul di kedua daftar.':'')+' Sumber: '+esc(f.file)+' · halaman '+esc((f.id||'').split('|').pop())+'.</p>';
    formationHistSvg($('fx-formation-hist'),hist,plHist);
    kpi($('fx-national'),[
      {label:'Instansi dengan jabatan ini',value:fmt(natInst),sub:'nasional · '+f.tahun+' · '+f.jenis},
      {label:'Peserta',value:fmt(natN),sub:fmt(skdN)+' memiliki SKD'},
      {label:'Kuota',value:fmt(natQuota)},
      {label:'Median SKD nasional',value:'≈ '+fmt1(nationalQuantile(nationalHist, .5)),sub:'estimasi dari bin 10 poin'},
      {label:'P/L tercatat',value:fmt(natPass),sub:fmt1(natN?natPass/natN*100:0)+'% pada kategori sumber'},
      {label:'Memiliki SKB',value:fmt(skbN),sub:'agregat baris yang berisi nilai SKB'},
    ]);
    comparisonHistSvg($('fx-chart'),hist,plHist,nationalHist);
    $('fx-national-caption').textContent='Pembanding nasional: jabatan sama, tahun '+f.tahun+', jenis '+f.jenis+'; '+fmt(same.length)+' baris formasi di '+fmt(natInst)+' instansi. Frekuensi ditampilkan sebagai persentase agar ukuran formasi dapat dibandingkan.';
  }

  function nationalQuantile(hist,p){
    const total=hist.reduce((a,x)=>a+x,0);if(!total)return null;const target=total*p;let acc=0;for(let i=0;i<hist.length;i++){if(acc+hist[i]>=target)return D.meta.bins.min+i*D.meta.bins.step+D.meta.bins.step/2;acc+=hist[i];}return D.meta.bins.max;
  }

  /* ---------- panel 7 ---------- */

  function renderKualitas() {
    const files = [...D.files].sort((a, b) => b.peserta - a.peserta || a.file.localeCompare(b.file));
    const tot = files.reduce((a, f) => a + f.peserta, 0);
    const noSkd = files.reduce((a, f) => a + Math.max(0, f.peserta - f.skd), 0);
    kpi($('kualitas-kpis'), [
      { label: 'Dokumen', value: fmt(files.length) },
      { label: 'Peserta', value: fmt(tot) },
      { label: 'Dokumen dengan SKB', value: fmt(files.filter(f => f.skb > 0).length) },
      { label: 'Dokumen tanpa peserta', value: fmt(files.filter(f => f.peserta === 0).length) },
      { label: 'Peserta tanpa SKD', value: fmt(noSkd) },
      { label: 'File kembar', value: fmt(files.filter(f => f.dup).length), sub: 'baris identik dengan file lain' },
    ]);
    const pct = (a, b) => b ? a / b * 100 : 0;
    const cover = (v, label) => '<div class="cover-cell">' + fmt1(v) + '%<div class="cover-track"><div class="cover-fill" style="width:' + Math.min(100, v) + '%"></div></div><small>' + label + '</small></div>';
    $('kualitas-body').innerHTML = files.map(f => {
      const stage = f.peserta === 0 ? '<span class="stage-badge stage-none">Tanpa peserta</span>' : f.skb > 0 ? '<span class="stage-badge stage-final">SKD + SKB</span>' : '<span class="stage-badge stage-skd">SKD</span>';
      return '<tr><td>' + esc(f.file) + '<br><small>' + esc(f.instansi) + '</small></td><td>' + esc(f.tahun) + '</td>' +
        '<td class="num">' + fmt(f.peserta) + '</td><td class="num">' + fmt(f.n_formasi) + '</td>' +
        '<td>' + stage + (f.dup ? ' <span class="stage-badge stage-none">Kembar</span>' : '') + '</td>' +
        '<td class="num">' + cover(pct(f.skd, f.peserta), fmt(f.skd) + '/' + fmt(f.peserta)) + '</td>' +
        '<td class="num">' + cover(pct(f.skb, f.peserta), fmt(f.skb) + '/' + fmt(f.peserta)) + '</td>' +
        '<td class="num">' + cover(pct(f.status, f.peserta), fmt(f.status) + '/' + fmt(f.peserta)) + '</td>' +
        '<td class="num">' + cover(pct(f.kuota, f.peserta), fmt(f.kuota) + '/' + fmt(f.peserta)) + '</td>' +
        '</tr>';
    }).join('');
  }

  /* ---------- panel 8 ---------- */

  function renderTahun() {
    const sel = $('tahun-instansi');
    if (!sel.options.length) {
      const byInst = new Map();
      for (const r of D.tahun) {
        const s = byInst.get(r.instansi) || new Set();
        s.add(r.tahun); byInst.set(r.instansi, s);
      }
      const names = [...byInst.entries()].filter(([, s]) => s.size >= 2).map(([n]) => n).sort();
      sel.innerHTML = names.map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
    }
    const name = sel.value || sel.options[0] && sel.options[0].value;
    if (!name) { empty($('tahun-box'), 'Tidak ada instansi dengan dua tahun.'); return; }
    const rows = D.tahun.filter(r => r.instansi === name).sort((a, b) => a.tahun.localeCompare(b.tahun));
    const W = 680, H = 340, L = 48, R = 14, T = 14, B = 34, pw = W - L - R, ph = H - T - B;
    const y = v => T + ph - Math.min(1, Math.max(0, v / 550)) * ph;
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Kotak SKD per tahun">';
    for (let v = 0; v <= 500; v += 100) {
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e1e7ee"/>';
      s += '<text x="' + (L - 6) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + '</text>';
    }
    const bw = pw / Math.max(1, rows.length) * 0.42;
    rows.forEach((r, i) => {
      const cx = L + pw * (i + 0.5) / rows.length;
      const st = r.skd;
      if (!st) return;
      s += '<line x1="' + cx + '" x2="' + cx + '" y1="' + y(st.min) + '" y2="' + y(st.max) + '" stroke="#b9c7d6"/>';
      s += '<rect x="' + (cx - bw) + '" y="' + y(st.p75) + '" width="' + bw * 2 + '" height="' + Math.max(1, y(st.p25) - y(st.p75)) + '" rx="3" fill="#eaf2fa" stroke="#2d6596"/>';
      s += '<line x1="' + (cx - bw) + '" x2="' + (cx + bw) + '" y1="' + y(st.med) + '" y2="' + y(st.med) + '" stroke="#163b63" stroke-width="2"/>';
      s += '<circle cx="' + cx + '" cy="' + y(st.mean) + '" r="2.5" fill="#e2b640"/>';
      s += '<text x="' + cx.toString() + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(r.tahun + ' (n=' + fmt(r.n) + ')') + '</text>';
    });
    s += '</svg><p class="skd-note">Kotak p25-p75, garis median, titik rata-rata. Skala 0-550.</p>';
    $('tahun-box').innerHTML = s;
    const maxN = Math.max(1, ...rows.map(r => r.n));
    $('tahun-bars').innerHTML = rows.map(r => {
      const pass = r.n ? r.cat.lolos / r.n * 100 : 0;
      return '<div class="hbar"><span class="label">' + esc(r.tahun) + ' · n=' + fmt(r.n) + '</span><span class="val">' + fmt1(pass) + '%</span><div class="track"><div class="fill" style="width:' + Math.min(100, pass) + '%;background:#28785b"></div></div></div>' +
        '<p class="skd-note">' + fmt(r.cat.lolos) + ' berstatus P/L dari ' + fmt(r.n) + ' peserta pada ' + esc(r.tahun) + '.</p>';
    }).join('');
    $('tahun-body').innerHTML = rows.map(r =>
      '<tr><td>' + esc(r.instansi) + '</td><td>' + esc(r.tahun) + '</td><td class="num">' + fmt(r.n) + '</td><td class="num">' + fmt1(r.skd && r.skd.med) + '</td><td class="num">' + fmt1(r.skd && r.skd.p25) + '</td><td class="num">' + fmt1(r.skd && r.skd.p75) + '</td><td class="num">' + fmt(r.cat.lolos) + '</td><td class="num">' + fmt1(r.n ? r.cat.lolos / r.n * 100 : 0) + '%</td></tr>').join('');
    const note = $('panel-tahun').querySelector('.panel-heading p:not(.eyebrow)');
    if (note && rows.length) note.textContent = 'Perbandingan deskriptif ' + name + ': ' + rows.map(r => r.tahun + ' n=' + fmt(r.n) + ', median=' + fmt1(r.skd && r.skd.med)).join('; ') + '. Komposisi formasi dan tingkat kesulitan berbeda, jadi bukan efek sebab-akibat.';
  }

  /* ---------- kontrol ---------- */

  const RENDER = { skd: renderSkd, kompetisi: renderKompetisi, skb: renderSkb, lulus: renderLulus, jabatan: renderJabatan, kualitas: renderKualitas, tahun: renderTahun };

  const tabsBox = document.querySelector('.skd-tabs'), tabInk = document.createElement('span');
  tabInk.className = 'tab-ink';
  if (tabsBox) tabsBox.append(tabInk);
  function moveInk() {
    if (!tabsBox) return;
    const all = [...tabsBox.querySelectorAll('[role="tab"]')];
    const active = tabsBox.querySelector('[role="tab"][aria-selected="true"]');
    if (!active || !all.length) return;
    const single = all.every(t => t.offsetTop === all[0].offsetTop);
    tabsBox.classList.toggle('has-ink', single);
    if (!single) return;
    const b = active.getBoundingClientRect(), box = tabsBox.getBoundingClientRect();
    tabInk.style.width = b.width + 'px';
    tabInk.style.height = b.height + 'px';
    tabInk.style.transform = 'translate(' + (b.left - box.left + tabsBox.scrollLeft) + 'px,' + (b.top - box.top + tabsBox.scrollTop) + 'px)';
  }
 function setTab(name) {
    state.tab = name;
    document.querySelectorAll('.skd-tabs [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    moveInk();
    document.querySelectorAll('.tab-panel').forEach(p => p.hidden = p.id !== 'panel-' + name);
    render(name);
    const tab = document.getElementById('tab-' + name);
    if (tab && document.activeElement !== tab) tab.focus({ preventScroll: true });
  }

  function render(name) {
    try { RENDER[name](); }
    catch (e) { console.error(e); }
  }

  function updateSummary() {
    const gs = groups();
    const n = gs.reduce((a, g) => a + g.n, 0);
    const rows = formasiRows().length;
    $('filter-summary').textContent = fmt(n) + ' peserta dan ' + fmt(rows) + ' formasi pada filter ini. Total dataset: ' + fmt(filesHavingSkaB().length) + ' dokumen ber-SKB.';
  }

  function onFilterChange() {
    state.cacheKey = '';
    updateSummary();
    render(state.tab);
  }

  function init() {
    const tahun = D.meta.tahun;
    const inst = D.instansi.map(i => i.nama).sort();
    const jenis = D.meta.jenis;
    $('f-tahun').innerHTML = '<option value="">Semua tahun</option>' + tahun.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('');
    $('f-instansi').innerHTML = '<option value="">Semua instansi</option>' + inst.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('');
    $('f-jenis').innerHTML = '<option value="">Semua jenis</option>' + jenis.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('');
    $('f-cat').innerHTML = '<option value="">Semua status</option>' + CATS.map(c => '<option value="' + c + '">' + esc(CAT_LABEL[c]) + '</option>').join('');
    $('fx-year').innerHTML = '<option value="">Semua tahun</option>' + tahun.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('');
    $('fx-instansi').innerHTML = '<option value="">Semua instansi</option>' + inst.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('');
    const stamp = $('skd-stamp');
    if (stamp) stamp.textContent = fmt(D.meta.peserta) + ' peserta · ' + fmt(D.meta.files) + ' dokumen · dibuat ' + D.meta.generated;
    $('f-tahun').addEventListener('change', e => { F.tahun = e.target.value; onFilterChange(); });
    $('f-instansi').addEventListener('change', e => { F.instansi = e.target.value; onFilterChange(); });
    $('f-jenis').addEventListener('change', e => { F.jenis = e.target.value; onFilterChange(); });
    $('f-cat').addEventListener('change', e => { F.cat = e.target.value; onFilterChange(); });
    $('filter-reset').addEventListener('click', () => {
      F.tahun = F.instansi = F.jenis = F.cat = '';
      ['f-tahun', 'f-instansi', 'f-jenis', 'f-cat'].forEach(id => $(id).value = '');
      onFilterChange();
    });
    const tabs = [...document.querySelectorAll('.skd-tabs [role="tab"]')];
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => setTab(b.dataset.tab));
      b.addEventListener('keydown', e => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (!next) return;
        e.preventDefault();
        setTab(next.dataset.tab);
      });
    });
    let t1;
    $('fx-search').addEventListener('input', () => { clearTimeout(t1); t1 = setTimeout(() => renderJabatan(), 180); });
    $('fx-year').addEventListener('change', renderJabatan);
    $('fx-instansi').addEventListener('change', renderJabatan);
    $('tahun-instansi').addEventListener('change', renderTahun);
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { render(state.tab); moveInk(); }, 200); });
    addEventListener('load', moveInk);
    updateSummary();
    render('skd');
    requestAnimationFrame(moveInk);
  }

  init();
})();
