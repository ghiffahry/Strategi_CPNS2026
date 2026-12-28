// Cek konsistensi bundle data dashboard. Jalankan dari folder dashboard:
//   node tools/verifikasi.mjs
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const load = name => {
  const file = fileURLToPath(new URL('../data/' + name, import.meta.url));
  const context = {window: {}};
  vm.createContext(context);
  vm.runInContext(readFileSync(file, 'utf8'), context);
  return context.window;
};

const fails = [];
const check = (ok, label, detail = '') => {
  console.log((ok ? 'OK   ' : 'GAGAL') + ' ' + label + (detail ? ' · ' + detail : ''));
  if (!ok) fails.push(label);
};
const same = (a, b) => Math.abs(a - b) < 1e-9;

const {CPNS_META: M} = load('snapshot-summary.js');
const {CPNS_ROWS: R} = load('formasi.js');
check(Boolean(M && Array.isArray(M.pressure) && M.trend), 'metadata termuat');
if (!M) { console.log('\nMetadata tidak termuat.'); process.exit(1); }
const rows = Array.isArray(R) ? R : [];

const pressure = M?.pressure || [];
const trend = M?.trend || {titik: [], instansi: []};
const sum = (rows, key) => rows.reduce((a, x) => a + (Number(x[key]) || 0), 0);

check(same(sum(pressure, 'pelamar'), M.totalPelamar), 'total pelamar = jumlah pressure', sum(pressure, 'pelamar') + ' / ' + M.totalPelamar);
check(same(sum(pressure, 'submit'), M.totalSubmit), 'total submit = jumlah pressure', sum(pressure, 'submit') + ' / ' + M.totalSubmit);
check(same(sum(pressure, 'kebutuhan'), M.totalKebutuhan), 'total kebutuhan = jumlah pressure', sum(pressure, 'kebutuhan') + ' / ' + M.totalKebutuhan);
check(M.jumlahInstansiSubmit === pressure.length, 'jumlah instansi submit = baris pressure', M.jumlahInstansiSubmit + ' / ' + pressure.length);

const rasioErr = Math.max(0, ...pressure.map(x => Math.abs(x.rasio - x.pelamar / x.kebutuhan)));
const rasioSubmitErr = Math.max(0, ...pressure.map(x => Math.abs(x.rasio_submit - x.submit / x.kebutuhan)));
check(rasioErr < 1e-9, 'rasio pelamar konsisten', String(rasioErr));
check(rasioSubmitErr < 1e-9, 'rasio submit konsisten', String(rasioSubmitErr));

const titik = trend.titik || [];
check(titik.length >= 2, 'titik tren minimal dua', String(titik.length));
const stamp = p => p.tanggal + 'T' + (p.waktu || '00.00').replace('.', ':') + ':00+07:00';
check(titik.every((p, i) => i === 0 || Date.parse(stamp(titik[i - 1])) < Date.parse(stamp(p))), 'titik tren urut naik');
const last = titik[titik.length - 1];
check(last && last.tanggal === M.submitDate && (last.waktu || '') === (M.submitTime || ''), 'titik terakhir = snapshot submit', last ? stamp(last) : '-');
check(new Set(trend.instansi.map(r => r.nama)).size === trend.instansi.length, 'nama instansi tren unik');

for (let i = 0; i < titik.length; i++) {
  const p = trend.instansi.reduce((a, r) => a + (Number(r.pelamar[i]) || 0), 0);
  const s = trend.instansi.reduce((a, r) => a + (Number(r.submit[i]) || 0), 0);
  if (!same(p, titik[i].pelamar) || !same(s, titik[i].submit)) {
    check(false, 'seri tren cocok pada titik ke-' + (i + 1), p + '/' + titik[i].pelamar + ' · ' + s + '/' + titik[i].submit);
  }
}
if (!fails.some(x => x.startsWith('seri tren cocok'))) check(true, 'seri tren cocok di semua titik', titik.length + ' titik');

check(Array.isArray(R) && R.length > 0, 'bundle formasi termuat', String(rows.length));
check(rows.length === M.totalFormasi, 'jumlah baris formasi = totalFormasi', rows.length + ' / ' + M.totalFormasi);
check(same(rows.reduce((a, r) => a + (Number(r[7]) || 0), 0), M.totalKebutuhan), 'kursi formasi = total kebutuhan');
check(new Set(rows.map(r => r[11])).size === rows.length, 'id formasi unik');

const rekapProdi = (daftar, idxProdi, idxKursi) => {
  const m = new Map();
  for (const r of daftar) {
    for (const p of String(r[idxProdi] || '').split('|').filter(Boolean)) {
      m.set(p, (m.get(p) || 0) + r[idxKursi]);
    }
  }
  return m;
};
const petaSama = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
const formasiInstansi = instansi => rows.filter(r => r[0] === instansi);

const {CPNS_SEBARAN_BGN: SBGN} = load('sebaran-bgn.js');
const {CPNS_SEBARAN_KEMENDIKDASMEN: SKEM} = load('sebaran-kemendikdasmen.js');
check(Boolean(SBGN && Array.isArray(SBGN.baris)), 'bundle sebaran BGN termuat', SBGN ? String(SBGN.baris.length) : '-');
if (SBGN) {
  check(SBGN.instansi === 'Badan Gizi Nasional', 'nama instansi sebaran BGN');
  check(SBGN.kolom.length === 6 && SBGN.kolom.join(',') === 'no,jabatan,unit,alokasi,submit,prodi', 'kolom sebaran BGN');
  check(SBGN.baris.length === 509, 'jumlah baris sebaran BGN', String(SBGN.baris.length));
  check(same(SBGN.baris.reduce((a, r) => a + r[3], 0), 1618), 'kursi sebaran BGN');
  check(same(SBGN.baris.reduce((a, r) => a + r[4], 0), 21660), 'submit sebaran BGN');
  check(SBGN.baris.every((r, i) => r[0] === i + 1), 'nomor baris sebaran BGN urut');
  check(SBGN.baris.every(r => typeof r[5] === 'string' && r[5].length > 0), 'prodi sebaran BGN terisi semua baris');
  const prodiBgn = new Set(SBGN.baris.flatMap(r => r[5].split('|')));
  check(prodiBgn.size === 65, 'jumlah prodi unik sebaran BGN', String(prodiBgn.size));
  check(petaSama(rekapProdi(SBGN.baris, 5, 3), rekapProdi(formasiInstansi('Badan Gizi Nasional'), 4, 7)), 'kebutuhan prodi sebaran BGN = formasi.js');
}
check(Boolean(SKEM && Array.isArray(SKEM.baris)), 'bundle sebaran Kemendikdasmen termuat', SKEM ? String(SKEM.baris.length) : '-');
if (SKEM) {
  check(SKEM.instansi === 'Kementerian Pendidikan Dasar dan Menengah', 'nama instansi sebaran Kemendikdasmen');
  check(SKEM.kolom.length === 8 && SKEM.kolom.join(',') === 'no,jabatan,disabilitas,umum,total,penempatan,submit,prodi', 'kolom sebaran Kemendikdasmen');
  check(SKEM.baris.length === 1165, 'jumlah baris sebaran Kemendikdasmen', String(SKEM.baris.length));
  check(same(SKEM.baris.reduce((a, r) => a + r[2], 0), 64) && same(SKEM.baris.reduce((a, r) => a + r[3], 0), 3123), 'alokasi disabilitas dan umum Kemendikdasmen');
  check(same(SKEM.baris.reduce((a, r) => a + r[4], 0), 3187), 'kursi sebaran Kemendikdasmen');
  check(same(SKEM.baris.reduce((a, r) => a + r[6], 0), 22093), 'submit sebaran Kemendikdasmen');
  check(SKEM.baris.every((r, i) => r[0] === i + 1 && r[4] === r[2] + r[3]), 'nomor urut dan total baris Kemendikdasmen');
  check(SKEM.baris.filter(r => r[7]).length === 1068 && SKEM.baris.filter(r => !r[7]).length === 97, 'prodi sebaran Kemendikdasmen terisi 1068, kosong 97');
  check(SKEM.baris.filter(r => !r[7]).every(r => /^GURU/i.test(r[1])), 'baris tanpa prodi Kemendikdasmen adalah guru');
  const prodiKem = new Set(SKEM.baris.flatMap(r => r[7] ? r[7].split('|') : []));
  check(prodiKem.size === 577, 'jumlah prodi unik sebaran Kemendikdasmen', String(prodiKem.size));
  check(petaSama(rekapProdi(SKEM.baris, 7, 4), rekapProdi(formasiInstansi('Kementerian Pendidikan Dasar dan Menengah'), 4, 7)), 'kebutuhan prodi sebaran Kemendikdasmen = formasi.js');
}

const {CPNS_SEBARAN_KEMDIKTISAINTEK: SDIK} = load('sebaran-kemdiktisaintek.js');
check(Boolean(SDIK && Array.isArray(SDIK.baris)), 'bundle sebaran Kemdiktisaintek termuat', SDIK ? String(SDIK.baris.length) : '-');
if (SDIK) {
  check(SDIK.instansi === 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi', 'nama instansi sebaran Kemdiktisaintek');
  check(SDIK.kolom.length === 7 && SDIK.kolom.join(',') === 'no,jabatan,penempatan,jalur,alokasi,submit,prodi', 'kolom sebaran Kemdiktisaintek');
  check(SDIK.baris.length === 7254, 'jumlah baris sebaran Kemdiktisaintek', String(SDIK.baris.length));
  check(SDIK.baris.every((r, i) => r[0] === i + 1), 'nomor baris sebaran Kemdiktisaintek urut');
  check(same(SDIK.baris.reduce((a, r) => a + r[4], 0), 10456), 'kursi sebaran Kemdiktisaintek');
  check(same(SDIK.baris.reduce((a, r) => a + r[5], 0), 53503), 'submit sebaran Kemdiktisaintek');
  check(SDIK.baris.filter(r => r[5] === 0).length === 2437, 'baris tanpa submit Kemdiktisaintek');
  check(SDIK.baris.filter(r => r[6]).length === 7088 && SDIK.baris.filter(r => !r[6]).length === 166, 'prodi sebaran Kemdiktisaintek terisi 7088, kosong 166');
}
const {CPNS_SEBARAN_KKP: SKKP} = load('sebaran-kkp.js');
check(Boolean(SKKP && Array.isArray(SKKP.baris)), 'bundle sebaran KKP (rumor RADAR) termuat', SKKP ? String(SKKP.baris.length) : '-');
if (SKKP) {
  check(SKKP.instansi === 'Kementerian Kelautan dan Perikanan', 'nama instansi sebaran KKP');
  check(SKKP.kolom.length === 7 && SKKP.kolom.join(',') === 'no,jabatan,unit,jalur,pelamar,kebutuhan,rasio', 'kolom sebaran KKP');
  check(SKKP.baris.length === 606, 'jumlah baris sebaran KKP', String(SKKP.baris.length));
  check(SKKP.baris.every((r, i) => r[0] === i + 1), 'nomor baris sebaran KKP urut');
  check(same(SKKP.baris.reduce((a, r) => a + r[5], 0), 2132), 'kebutuhan sebaran KKP');
  check(same(SKKP.baris.reduce((a, r) => a + r[4], 0), 63957), 'pelamar sebaran KKP (rumor RADAR) berjumlah 63.957', String(SKKP.baris.reduce((a, r) => a + r[4], 0)));
  check(SKKP.baris.filter(r => r[4] === 0).length === 20, 'baris pelamar 0 sebaran KKP', String(SKKP.baris.filter(r => r[4] === 0).length));
  check(SKKP.baris.every(r => same(r[6], Math.round(r[4] / r[5] * 100) / 100)), 'rasio sebaran KKP = pelamar/kebutuhan');
  const RKKP = SKKP.resmi;
  check(Boolean(RKKP && RKKP.tanggal === '2026-12-28' && RKKP.status === 'ditutup'), 'data resmi penutupan KKP 28 Des termuat');
  if (RKKP) {
    check(RKKP.total_pelamar === 119052 && RKKP.total_submit === 113856 && RKKP.belum_submit === 5196, 'pelamar/submit/belum submit resmi KKP 28 Des');
    check(RKKP.memenuhi_syarat === 96920 && RKKP.tidak_memenuhi_syarat === 6006 && RKKP.belum_diverifikasi === 10930, 'rincian verifikasi resmi KKP 28 Des');
    check(RKKP.total_submit + RKKP.belum_submit === RKKP.total_pelamar && RKKP.memenuhi_syarat + RKKP.tidak_memenuhi_syarat + RKKP.belum_diverifikasi === RKKP.total_submit, 'penjumlahan resmi KKP 28 Des konsisten');
  }
}
const {CPNS_KEMDIKTISAINTEK: ADIK} = load('kemdiktisaintek.js');
check(Boolean(ADIK && ADIK.formasi === 7254 && ADIK.kursi === 10456 && ADIK.submit === 53503 && ADIK.tanggal === '2026-12-18'), 'agregat Kemdiktisaintek cocok', ADIK ? ADIK.formasi + '/' + ADIK.kursi + '/' + ADIK.submit : '-');
const {CPNS_KEMENTAN: AKT} = load('kementan.js');
check(Boolean(AKT && AKT.jabatan === 73 && AKT.formasi === 2364 && AKT.submit === 103510 && AKT.tanggal === '2026-12-19'), 'agregat Kementan cocok', AKT ? AKT.jabatan + '/' + AKT.formasi + '/' + AKT.submit : '-');

const PP = M.prodiPressure || [];
check(PP.length > 0, 'prodiPressure termuat', String(PP.length));
if (PP.length) {
  const rasioInst = new Map(pressure.map(x => [x.instansi, x.rasio]));
  const prodiInst = new Map(), prodiKeb = new Map();
  for (const r of rows) for (const p of String(r[4] || '').split('|').filter(Boolean)) {
    if (!prodiInst.has(p)) prodiInst.set(p, new Set());
    prodiInst.get(p).add(r[0]);
    prodiKeb.set(p, (prodiKeb.get(p) || 0) + (Number(r[7]) || 0));
  }
  const medOf = arr => { const s = [...arr].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  let err = 0;
  for (const x of PP) {
    const rats = [...(prodiInst.get(x.prodi) || [])].map(i => rasioInst.get(i)).filter(v => v != null);
    const med = rats.length ? medOf(rats) : null;
    if ((med == null) !== (x.median == null) || (med != null && Math.abs(med - x.median) > 1e-9)) err++;
    if (x.kebutuhan !== prodiKeb.get(x.prodi)) err++;
  }
  check(PP.length === prodiInst.size && err === 0, 'prodiPressure: median rasio dan kebutuhan cocok dengan formasi + pressure', PP.length + ' prodi, galat ' + err);
  check(PP.every((x, i) => i === 0 || x.median == null || PP[i - 1].median == null || PP[i - 1].median <= x.median), 'prodiPressure terurut median naik (null di akhir)');
}

// --- model alokasi, estimasi final H-1, tiga skenario proyeksi, identitas pangsa ---
const MODEL = load('model-alokasi.js').CPNS_MODEL_ALOKASI;
check(Boolean(MODEL && Array.isArray(MODEL.cv) && MODEL.cv.length), 'bundle model alokasi termuat', MODEL ? MODEL.cv.length + ' split CV' : '-');
if (MODEL) {
  const gatePass = c => c.kind === 'within' ? (c.galatModel < c.galatBaseline && c.tvModel < c.tvBaseline && c.spearModel > c.spearBaseline) : c.galatModel < c.galatBaseline;
  check(MODEL.cv.filter(c => c.gate).every(c => c.pass === gatePass(c)), 'flag pass tiap split gate = hitungan metriknya');
  const passHitung = MODEL.cv.filter(c => c.gate).every(gatePass);
  check(MODEL.pass === passHitung, 'status pass model = semua split gate lolos', 'pass=' + MODEL.pass);
  check(Number.isFinite(MODEL.vifSetA?.logGaji) && Number.isFinite(MODEL.vifSetA?.jenjangOrd), 'VIF gaji dan jenjang terhitung', 'gaji=' + MODEL.vifSetA?.logGaji + ' jenjang=' + MODEL.vifSetA?.jenjangOrd);
  check(MODEL.allocFactor?.q10 > 0 && MODEL.allocFactor.q90 > MODEL.allocFactor.q10, 'faktor galat alokasi valid', MODEL.allocFactor ? MODEL.allocFactor.q10 + '-' + MODEL.allocFactor.q90 : '-');
  if (MODEL.pass) check(Object.keys(MODEL.coef).length === MODEL.features.length, 'koefisien lengkap untuk semua fitur model');
  else check(Object.keys(MODEL.coef || {}).length === 0, 'koefisien kosong saat tidak lolos (fallback pangsa kursi)');
}
const coreCtx = {};
coreCtx.window = coreCtx;
coreCtx.document = {querySelectorAll: () => [], querySelector: () => null};
coreCtx.matchMedia = () => ({matches: true});
coreCtx.localStorage = {getItem: () => '[]', setItem: () => {}};
coreCtx.performance = performance;
coreCtx.requestAnimationFrame = () => {};
coreCtx.CustomEvent = class { constructor(t) { this.type = t; } };
vm.createContext(coreCtx);
vm.runInContext(readFileSync(fileURLToPath(new URL('../data/snapshot-summary.js', import.meta.url)), 'utf8'), coreCtx);
vm.runInContext(readFileSync(fileURLToPath(new URL('../assets/js/app-core.js', import.meta.url)), 'utf8'), coreCtx);
const CPNS = coreCtx.window.CPNS;
check(Boolean(CPNS?.projectSeries), 'projectSeries app-core termuat');
if (CPNS?.projectSeries) {
  const r0 = trend.instansi.find(r => r.pelamar.filter(v => v != null).length >= 3);
  const pr = CPNS.projectSeries(r0.pelamar);
  const xsAll = titik.map(p => Date.parse(stamp(p)));
  const obs = r0.pelamar.map((v, i) => [v, i]).filter(([v]) => v != null);
  const lastVal = obs[obs.length - 1][0];
  const x0 = (xsAll[obs[0][1]] - xsAll[obs[0][1]]) / 864e5;
  const xl = (xsAll[obs[obs.length - 1][1]] - xsAll[obs[0][1]]) / 864e5;
  const xt = (Date.parse('2026-12-27T23:59:00+07:00') - xsAll[obs[0][1]]) / 864e5;
  const yManual = lastVal + (lastVal - obs[0][0]) / (xl - x0 || 1) * (xt - xl);
  const prevVal = obs[obs.length - 2][0];
  const xp = (xsAll[obs[obs.length - 2][1]] - xsAll[obs[0][1]]) / 864e5;
  const yH1 = lastVal + Math.max(0, (lastVal - prevVal) / (xl - xp || 1)) * (xt - xl);
  check(pr.scenarios.diam.y === lastVal && pr.scenarios.diam.lo === lastVal && pr.scenarios.diam.hi === lastVal, 'skenario diam = nilai terakhir', String(lastVal));
  check(Math.abs(pr.scenarios.rata.y - yManual) < 1e-6 * Math.max(1, Math.abs(yManual)), 'skenario rata-rata = drift hitung tangan (angka layar = angka hitung)', Math.round(pr.scenarios.rata.y) + ' / ' + Math.round(yManual));
  check(Number.isFinite(pr.scenarios.terkini.y) && pr.scenarios.terkini.y >= lastVal, 'skenario terkini memakai slope dua titik terakhir', Math.round(pr.scenarios.terkini.y));
  check(pr.y === pr.scenarios.terkini.y && Math.abs(pr.y - yH1) < 1e-6 * Math.max(1, Math.abs(yH1)), 'estimasi final = laju H-1 hitung tangan (slope dua titik terakhir)', Math.round(pr.y) + ' / ' + Math.round(yH1));
  const relAtas = p => p.y > lastVal ? (p.hi - lastVal) / (p.y - lastVal) : 1;
  check(Math.abs(relAtas(pr) - relAtas(pr.scenarios.rata)) < 1e-9 && relAtas(pr) > 1, 'faktor selang lokal sama untuk skenario laju H-1 dan drift, batas atas di atas titik');
  check(pr.lo <= pr.y && pr.y <= pr.hi && pr.lo >= lastVal, 'selang estimasi final (laju H-1) membungkus titik dan tidak di bawah nilai terakhir');
  const natP = CPNS.projectSeries(titik.map(p => p.pelamar)), natS = CPNS.projectSeries(titik.map(p => p.submit));
  const lastP = titik[titik.length - 1].pelamar, lastS = titik[titik.length - 1].submit;
  check(natP.hi < 4500000 && natP.lo > lastP && natS.lo > lastS, 'selang lokal 27 Des sempit: batas atas pelamar di bawah 4,5 juta dan batas bawah di atas angka terakhir', Math.round(natP.lo) + '-' + Math.round(natP.hi) + ' / ' + Math.round(natS.lo) + '-' + Math.round(natS.hi));
  let badSubmitRange = 0;
  for (const row of trend.instansi) {
    const p = CPNS.projectSeries(row.pelamar), q = CPNS.projectSeries(row.submit);
    if (p && q && q.lo > p.hi) badSubmitRange++;
  }
  check(badSubmitRange === 0, 'batas bawah rentang submit tidak melebihi batas atas pelamar di 23 instansi', badSubmitRange);
  const trunc = r0.pelamar.slice(0, -1);
  const prBack = CPNS.projectSeries(trunc);
  const backLast = trunc.filter(v => v != null).pop();
  check(prBack.scenarios.diam.y === backLast && prBack.scenarios.rata.y >= backLast, 'uji mundur: proyeksi dari seri terpotong konsisten', 'galat satu titik terakhir ' + Math.round(Math.abs(prBack.scenarios.rata.y - lastVal) / Math.max(1, lastVal) * 100) + '%');
  // Uji mundur 23 instansi: cermin projectSeries dengan target parameter (app-core mengunci target 27 Des).
  const DAYB = 864e5, T68B = [1.819, 1.312, 1.189, 1.134, 1.104, 1.084, 1.070, 1.060, 1.053, 1.046, 1.041, 1.037, 1.034, 1.031, 1.029, 1.026, 1.024, 1.023, 1.021, 1.020];
  const msT = titik.map(p => Date.parse(stamp(p))), XSB = msT.map(t => (t - msT[0]) / DAYB);
  const projAt = (vals, cutoff, targetMs) => {
    const XTb = (targetMs - msT[0]) / DAYB, xs = [], ys = [];
    vals.forEach((v, i) => { if (v != null && i <= cutoff) { xs.push(XSB[i]); ys.push(v); } });
    const nb = xs.length; if (nb < 3) return null;
    const lb = ys[nb - 1], hb = Math.max(0, XTb - xs[nb - 1]);
    const d = (lb - ys[0]) / (xs[nb - 1] - xs[0] || 1), d2 = Math.max(0, (lb - ys[nb - 2]) / ((xs[nb - 1] - xs[nb - 2]) || 1));
    const gr = []; for (let i = nb - 1; i >= 1 && gr.length < 4; i--) { if (ys[i] > 0 && ys[i - 1] > 0 && xs[i] > xs[i - 1]) gr.push(Math.log(ys[i] / ys[i - 1]) / (xs[i] - xs[i - 1])); }
    const kb = gr.length, gb = kb ? gr.reduce((a, b) => a + b, 0) / kb : 0, sdb = kb >= 2 ? Math.sqrt(gr.reduce((s, v) => s + (v - gb) * (v - gb), 0) / (kb - 1)) : 0;
    const fb = (T68B[Math.max(0, kb - 2)] || 1.037) * sdb * hb;
    const band = (y, rate) => { const inc = Math.max(0, y - lb); return {y, lo: lb + inc * Math.exp(-fb), hi: lb + inc * Math.exp(fb), rate, days: hb}; };
    return {rata: band(lb + d * hb, d), terkini: band(lb + d2 * hb, d2), diam: {y: lb, lo: lb, hi: lb}};
  };
  const mapeBack = (key, step) => {
    const L = titik.length - 1, c = L - step, err = {rata: [], terkini: [], diam: []};
    let cover = 0, coverT = 0, n = 0;
    for (const row of trend.instansi) {
      const actual = row[key][L], p = projAt(row[key], c, msT[L]);
      if (actual == null || !p) continue;
      n++;
      for (const k of ['rata', 'terkini', 'diam']) err[k].push(Math.abs(p[k].y - actual) / actual);
      if (actual >= p.rata.lo && actual <= p.rata.hi) cover++;
      if (actual >= p.terkini.lo && actual <= p.terkini.hi) coverT++;
    }
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const out = {n, cover, coverT};
    for (const k in err) out[k] = mean(err[k]);
    return out;
  };
  for (const key of ['pelamar', 'submit']) {
    const b1 = mapeBack(key, 1);
    check(b1.n === 23 && b1.rata < 0.2 && b1.terkini < 0.15, 'uji mundur 1 langkah ' + key + ' 23 instansi: MAPE drift < 20%, laju H-1 < 15%', 'laju H-1 ' + (b1.terkini * 100).toFixed(1) + '% drift ' + (b1.rata * 100).toFixed(1) + '% diam ' + (b1.diam * 100).toFixed(1) + '% selang drift ' + b1.cover + '/' + b1.n + ' selang H-1 ' + b1.coverT + '/' + b1.n);
    check(Math.min(b1.rata, b1.terkini) < b1.diam, 'uji mundur 1 langkah ' + key + ': laju berbasis drift/H-1 lebih akurat dari diam', 'drift ' + (b1.rata * 100).toFixed(1) + '% H-1 ' + (b1.terkini * 100).toFixed(1) + '% vs diam ' + (b1.diam * 100).toFixed(1) + '%');
    const b2 = mapeBack(key, 2);
    check(b2.n === 23, 'uji mundur 2 langkah ' + key + ': 23 instansi teruji (cakupan dicatat, bukan klaim presisi)', 'laju H-1 ' + (b2.terkini * 100).toFixed(1) + '% drift ' + (b2.rata * 100).toFixed(1) + '% selang drift ' + b2.cover + '/' + b2.n + ' selang H-1 ' + b2.coverT + '/' + b2.n);
  }
  // identitas pangsa: jumlah proyeksi formasi = proyeksi instansi; tidak ada pangsa 0 dari submit 0
  const jenOrd = s => { const u = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); return /S 3|DOKTOR/.test(u) ? 5 : /S 2/.test(u) ? 4 : /PROFESI/.test(u) ? 4 : /DIPLOMA IV/.test(u) ? 3 : /DIPLOMA III/.test(u) ? 2 : /S 1|SARJANA/.test(u) ? 3 : /SLTA/.test(u) ? 1 : 0; };
  const ISLANDS_T = {sumatera: ['ACEH', 'SUMATERA UTARA', 'SUMATERA BARAT', 'RIAU', 'KEPULAUAN RIAU', 'JAMBI', 'SUMATERA SELATAN', 'KEPULAUAN BANGKA BELITUNG', 'BENGKULU', 'LAMPUNG'], jawa: ['DKI JAKARTA', 'JAWA BARAT', 'BANTEN', 'JAWA TENGAH', 'DAERAH ISTIMEWA YOGYAKARTA', 'DI YOGYAKARTA', 'JAWA TIMUR'], kalimantan: ['KALIMANTAN BARAT', 'KALIMANTAN TENGAH', 'KALIMANTAN SELATAN', 'KALIMANTAN TIMUR', 'KALIMANTAN UTARA'], sulawesi: ['SULAWESI UTARA', 'GORONTALO', 'SULAWESI TENGAH', 'SULAWESI BARAT', 'SULAWESI SELATAN', 'SULAWESI TENGGARA'], timur: ['BALI', 'NUSA TENGGARA BARAT', 'NUSA TENGGARA TIMUR', 'MALUKU', 'MALUKU UTARA'], papua: ['PAPUA', 'PAPUA BARAT', 'PAPUA SELATAN', 'PAPUA TENGAH', 'PAPUA PEGUNUNGAN', 'PAPUA BARAT DAYA']};
  const islandOfT = s => { const u = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); for (const k in ISLANDS_T) if (ISLANDS_T[k].some(p => u.includes(p) || p.includes(u))) return k; return /PAPUA/.test(u) ? 'papua' : 'lainnya'; };
  const groupsOf = instansi => {
    const m = new Map();
    for (const r of rows.filter(x => x[0] === instansi)) {
      const k = (r[2] || '-') + '||' + (r[6] || '-'), kursi = Number(r[7]) || 0;
      if (!m.has(k)) m.set(k, {jabatan: r[2], unit: r[6], kursi: 0, prov: new Map(), gajiW: 0, gajiK: 0, jenjangOrd: 0, nJur: 0, umumK: 0});
      const g = m.get(k);
      g.kursi += kursi;
      if (r[5]) g.prov.set(r[5], (g.prov.get(r[5]) || 0) + kursi);
      const gm = r[9] && r[10] ? (Number(r[9]) + Number(r[10])) / 2 : NaN;
      if (Number.isFinite(gm)) { g.gajiW += gm * kursi; g.gajiK += kursi; }
      g.jenjangOrd = Math.max(g.jenjangOrd, jenOrd(r[3]));
      g.nJur = Math.max(g.nJur, String(r[4] || '').split('|').filter(Boolean).length);
      if (r[1] === 'UMUM') g.umumK += kursi;
    }
    return [...m.values()].filter(g => g.kursi > 0);
  };
  const sharesModel = gs => {
    const meanLog = gs.reduce((a, g) => a + Math.log(Math.max(1, g.kursi)), 0) / gs.length;
    const raw = gs.map(g => {
      const provMaj = [...g.prov.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
      const isl = islandOfT(provMaj);
      const x = {logGaji: g.gajiK ? Math.log(g.gajiW / g.gajiK) : NaN, jenjangOrd: g.jenjangOrd, logJur: Math.log1p(g.nJur), logKursiC: Math.log(Math.max(1, g.kursi)) - meanLog, umumShare: g.kursi ? g.umumK / g.kursi : 0};
      for (const r of ['sumatera', 'kalimantan', 'sulawesi', 'timur', 'lainnya']) x['isl_' + r] = isl === r ? 1 : 0;
      return x;
    });
    const stats = {};
    for (const f of MODEL.cont) { const vals = raw.map(x => x[f]).filter(Number.isFinite); const mean = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : 0; const sd = vals.length > 1 ? Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length) || 1 : 1; stats[f] = {mean, sd}; }
    let Z = 0;
    const w = gs.map((g, i) => { const x = raw[i]; const eta = (MODEL.intercept || 0) + MODEL.features.reduce((a, f) => a + (MODEL.coef[f] || 0) * (MODEL.cont.includes(f) ? (Number.isFinite(x[f]) ? Math.max(-4, Math.min(4, (x[f] - stats[f].mean) / stats[f].sd)) : 0) : (x[f] || 0)), 0); const ww = g.kursi * Math.exp(Math.max(-20, Math.min(20, eta))); Z += ww; return ww; });
    return gs.map((g, i) => ({...g, share: Z ? w[i] / Z : 0}));
  };
  const normKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  const sharesSubmit = (instansi, data, jabI, unitI, subI, strip) => {
    const sub = new Map(); let tot = 0;
    for (const b of data.baris) { const k = normKey(b[jabI]) + ' @ ' + normKey(b[unitI]), v = Number(b[subI]) || 0; sub.set(k, (sub.get(k) || 0) + v); tot += v; }
    const gs = groupsOf(instansi).map(g => { const v = sub.get(normKey(g.jabatan) + ' @ ' + normKey(strip ? g.unit.split('|').slice(1).join(' - ') : g.unit)); return {...g, share: v > 0 ? v / tot : null, submitObs: v != null ? v : null}; });
    const known = gs.filter(g => g.share != null).reduce((a, g) => a + g.share, 0);
    const rest = gs.filter(g => g.share == null), rk = rest.reduce((a, g) => a + g.kursi, 0);
    for (const g of rest) g.share = Math.max(0, 1 - known) * g.kursi / rk;
    return gs;
  };
  const ujiPangsa = (label, gs, totalY) => {
    const s1 = gs.reduce((a, g) => a + g.share, 0);
    check(Math.abs(s1 - 1) < 1e-9, label + ': pangsa berjumlah 1', String(s1));
    check(Math.abs(gs.reduce((a, g) => a + totalY * g.share, 0) - totalY) < 1e-6 * Math.max(1, totalY), label + ': jumlah proyeksi formasi = proyeksi instansi');
    check(gs.every(g => g.share > 0 || g.submitObs === 0), label + ': tidak ada formasi berpangsa 0 kecuali submit PDF 0');
  };
  if (SBGN) { const gs = sharesSubmit('Badan Gizi Nasional', SBGN, 1, 2, 4, true); ujiPangsa('BGN pangsa submit', gs, CPNS.projectSeries(trend.instansi.find(r => r.nama === 'Badan Gizi Nasional').pelamar).y); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 21660), 'BGN kolom submit PDF 13 Des berjumlah submit rilis', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0) / gs.reduce((a, g) => a + g.kursi, 0), 21660 / 1618), 'BGN keketatan PDF tertimbang = submit/kursi rilis'); }
  if (SKEM) { const gs = sharesSubmit('Kementerian Pendidikan Dasar dan Menengah', SKEM, 1, 5, 6, false); ujiPangsa('Kemendikdasmen pangsa submit', gs, CPNS.projectSeries(trend.instansi.find(r => r.nama === 'Kementerian Pendidikan Dasar dan Menengah').pelamar).y); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 22093), 'Kemendikdasmen kolom submit PDF 13 Des berjumlah submit rilis', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0) / gs.reduce((a, g) => a + g.kursi, 0), 22093 / 3187), 'Kemendikdasmen keketatan PDF tertimbang = submit/kursi rilis'); }
  if (SDIK) { const gs = sharesSubmit('Kementerian Pendidikan Tinggi, Sains, dan Teknologi', SDIK, 1, 2, 5, false); ujiPangsa('Kemdiktisaintek pangsa submit', gs, CPNS.projectSeries(trend.instansi.find(r => r.nama === 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi').pelamar).y); check(gs.filter(g => g.submitObs === 0).length === 2102 && gs.filter(g => g.share === 0).length === 2102, 'Kemdiktisaintek grup submit PDF 0 berpangsa 0 · 2102', String(gs.filter(g => g.share === 0).length)); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 53503), 'Kemdiktisaintek kolom submit PDF 18 Des berjumlah submit PDF', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0) / gs.reduce((a, g) => a + g.kursi, 0), 53503 / 10456), 'Kemdiktisaintek keketatan PDF tertimbang = submit/kursi rilis'); }
  if (SKKP) { const gs = sharesSubmit('Kementerian Kelautan dan Perikanan', SKKP, 1, 2, 4, false); ujiPangsa('KKP pangsa pelamar rumor', gs, CPNS.projectSeries(trend.instansi.find(r => r.nama === 'Kementerian Kelautan dan Perikanan').pelamar).y); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 63957), 'KKP kolom pelamar RADAR berjumlah 63.957', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(gs.filter(g => g.submitObs === 0).length === 19, 'KKP grup pelamar RADAR 0 berpangsa 0 · 19', String(gs.filter(g => g.submitObs === 0).length)); }
  const lain = pressure.map(x => x.instansi).find(x => x !== 'Badan Gizi Nasional' && x !== 'Kementerian Pendidikan Dasar dan Menengah' && x !== 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi' && x !== 'Kementerian Kelautan dan Perikanan');
  if (lain) {
    const gs = groupsOf(lain), tk = gs.reduce((a, g) => a + g.kursi, 0);
    const gsMode = MODEL.pass ? sharesModel(gs) : gs.map(g => ({...g, share: g.kursi / tk}));
    ujiPangsa(lain + (MODEL.pass ? ' pangsa model' : ' pangsa kursi'), gsMode, CPNS.projectSeries(trend.instansi.find(r => r.nama === lain).pelamar).y);
    const penimbang = gsMode.map(g => g.share / (g.kursi / tk));
    check(Math.max(...penimbang) - Math.min(...penimbang) > 0.01, lain + ': rasio pangsa thd kursi antarformasi berbeda-beda', Math.min(...penimbang).toFixed(2) + 'x-' + Math.max(...penimbang).toFixed(2) + 'x');
  }
  if (MODEL.pass) {
    const pol = sharesModel(groupsOf('Kepolisian Negara')), tkp = pol.reduce((a, g) => a + g.kursi, 0);
    const penPol = pol.map(g => g.share / (g.kursi / tkp));
    check(Math.max(...penPol) < 20, 'Kepolisian: rasio pangsa maks wajar setelah clamp z (regresi dulu 247x)', Math.max(...penPol).toFixed(1) + 'x');
    const MINPOL = load('minim-peminat-polri.js').CPNS_MINIM_POLRI;
    check(Array.isArray(MINPOL) && MINPOL.length === 34, 'daftar minim peminat Polri termuat 34 satker', MINPOL ? String(MINPOL.length) : '-');
    const flagOf = g => {
      const segs = String(g.unit).split('|').map(normKey), jab = normKey(g.jabatan);
      return MINPOL.some(en => {
        const key = normKey(en.satker.replace(/\s*POLRI\s*$/i, ''));
        return segs.some(s => s === key || s.startsWith(key + ' ')) && en.jabatan.some(j => { const nj = normKey(j); return jab === nj || jab.startsWith(nj + ' ') || nj.startsWith(jab + ' '); });
      });
    };
    const polDiskon = sharesModel(groupsOf('Kepolisian Negara')).map(g => ({...g, flagMin: flagOf(g)})).map(g => ({...g, share: g.share * (g.flagMin ? 0.5 : 1)}));
    const zp = polDiskon.reduce((a, g) => a + g.share, 0);
    for (const g of polDiskon) g.share /= zp;
    const nFlag = polDiskon.filter(g => g.flagMin).length;
    check(nFlag > 0, 'formasi Polri minim peminat terdeteksi pada grup', String(nFlag));
    check(polDiskon.some(g => g.flagMin && /LEMDIKLAT/i.test(g.unit) && /Dosen Lektor/i.test(g.jabatan)), 'STIK Lemdiklat Dosen Lektor bertanda minim peminat');
    check(polDiskon.every(g => g.share > 0) && same(polDiskon.reduce((a, g) => a + g.share, 0), 1), 'pangsa Polri sesudah diskon separuh tetap berjumlah 1');
    const HUT = load('optimal-kemenhut.js').CPNS_OPTIMAL_KEMENHUT;
    check(Array.isArray(HUT) && HUT.length >= 140, 'rekap Kemenhut termuat (' + (HUT ? HUT.length : 0) + ' satker berisi Belum Optimal)');
    const hutSegs = new Set();
    for (const r of rows.filter(r => r[0] === 'Kementerian Kehutanan')) for (const s of String(r[6] || '').split('|')) hutSegs.add(normKey(s));
    const hutCocok = (HUT || []).filter(en => [normKey(en.satker), normKey(en.satker).replace(' BESAR ', ' '), normKey(en.satker).replace('BALAI BESAR ', 'BALAI ')].some(v => hutSegs.has(v))).length;
    check(Boolean(HUT) && hutCocok === HUT.length, 'semua satker rekap Kemenhut cocok dengan segmen unit formasi', hutCocok + '/' + (HUT ? HUT.length : 0));
    const hutCat = jab => {
      const j = normKey(jab);
      if (j.includes('POLISI KEHUTANAN')) return j.includes('AHLI PERTAMA') ? 'PA' : j.includes('TERAMPIL') ? 'PT' : 'PP';
      if (j.includes('MANGGALA AGNI')) return j.includes('TERAMPIL') ? 'MT' : 'MP';
      if (j.includes('PENYULUH KEHUTANAN')) return j.includes('AHLI PERTAMA') ? 'NA' : j.includes('TERAMPIL') ? 'NT' : 'NP';
      if (j.includes('PENGENDALI EKOSISTEM HUTAN')) return j.includes('AHLI PERTAMA') ? 'EA' : j.includes('TERAMPIL') ? 'ET' : 'EP';
      if (j.includes('PELATIH DAN PERAWAT SATWA')) return 'PL';
      return 'LN';
    };
    const hutFlag = g => {
      const segs = String(g.unit).split('|').map(normKey), cat = hutCat(g.jabatan);
      return HUT.some(en => {
        if (!en.belum.includes(cat)) return false;
        const variants = [normKey(en.satker), normKey(en.satker).replace(' BESAR ', ' '), normKey(en.satker).replace('BALAI BESAR ', 'BALAI ')];
        return segs.some(s => variants.includes(s));
      });
    };
    const hutGs = groupsOf('Kementerian Kehutanan').map(g => ({...g, flagBelum: hutFlag(g)}));
    check(hutGs.filter(g => g.flagBelum).length > 500, 'formasi Kemenhut Belum Optimal terdeteksi pada grup', String(hutGs.filter(g => g.flagBelum).length));
    check(hutGs.some(g => g.flagBelum && /LORENTZ/i.test(g.unit) && hutCat(g.jabatan) === 'PP'), 'BTN Lorentz Polisi Pemula bertanda Belum Optimal');
    const hutDiskon = sharesModel(hutGs).map(g => ({...g, share: g.flagBelum ? g.share * 0.5 : g.share}));
    const zh = hutDiskon.reduce((a, g) => a + g.share, 0);
    for (const g of hutDiskon) g.share /= zh;
    check(hutDiskon.every(g => g.share > 0) && same(hutDiskon.reduce((a, g) => a + g.share, 0), 1), 'pangsa Kemenhut sesudah diskon separuh tetap berjumlah 1');
    const perIsland = {};
    for (const g of hutGs) {
      const provMaj = [...g.prov.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
      const isl = islandOfT(provMaj);
      perIsland[isl] ||= {k: 0, bk: 0};
      perIsland[isl].k += g.kursi;
      if (g.flagBelum) perIsland[isl].bk += g.kursi;
    }
    const boShare = isl => perIsland[isl] ? perIsland[isl].bk / perIsland[isl].k : NaN;
    check(boShare('jawa') < boShare('papua') && boShare('papua') < boShare('timur'), 'pola pulau Kemenhut: kursi Belum Optimal Jawa < Papua < Timur', 'Jawa ' + (boShare('jawa') * 100).toFixed(1) + '% Papua ' + (boShare('papua') * 100).toFixed(1) + '% Timur ' + (boShare('timur') * 100).toFixed(1) + '%');
  }
}

console.log(fails.length ? '\n' + fails.length + ' pemeriksaan gagal.' : '\nSemua pemeriksaan lolos.');
process.exit(fails.length ? 1 : 0);
