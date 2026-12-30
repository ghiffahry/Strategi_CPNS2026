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
check(pressure.every(x => x.submit <= x.pelamar && x.pelamar >= 0), 'submit <= pelamar tiap instansi');
const resmiEst = M.submitEstimasi ? (M.submitEstimasi.instansiResmi || []) : [];
if (M.submitEstimasi) {
  check(M.submitDate === '2026-12-28' && M.submitTime === '07.30', 'snapshot submit 28 Des 07.30', M.submitDate + ' ' + M.submitTime);
  check(M.totalPelamar === 3900143 && M.totalSubmit === 3635414 && M.totalPelamar - M.totalSubmit === 264729, 'total nasional BKN 28 Des 07.30', M.totalPelamar + '/' + M.totalSubmit);
  check(resmiEst.length === 1 && resmiEst[0] === 'Kementerian Kelautan dan Perikanan', 'instansi resmi = KKP', resmiEst.join(', ') || '-');
  const kp = pressure.find(x => x.instansi === 'Kementerian Kelautan dan Perikanan');
  check(Boolean(kp && kp.pelamar === 119052 && kp.submit === 113856), 'KKP memakai angka final resmi 27 Des 23.59.59', kp ? kp.pelamar + '/' + kp.submit : '-');
  check(Boolean(last && last.estimasi === true && JSON.stringify(last.resmi || []) === JSON.stringify(resmiEst)), 'titik tren terakhir ditandai estimasi + instansi resmi');
  check(trend.instansi.every(r => r.pelamar.length === titik.length && r.submit.length === titik.length), 'panjang seri tren instansi = jumlah titik');
  const byName = new Map(pressure.map(x => [x.instansi, x]));
  const mismatch = trend.instansi.filter(r => { const p = byName.get(r.nama); return !p || p.pelamar !== r.pelamar[r.pelamar.length - 1] || p.submit !== r.submit[r.submit.length - 1]; });
  check(mismatch.length === 0, 'titik tren 28 Des = pressure per instansi', mismatch.map(r => r.nama).join(', ') || 'cocok');
  const kpRow = trend.instansi.find(r => r.nama === 'Kementerian Kelautan dan Perikanan');
  check(Boolean(kpRow && kpRow.pelamar[kpRow.pelamar.length - 1] === 119052 && kpRow.submit[kpRow.submit.length - 1] === 113856), 'seri tren KKP 28 Des = angka final resmi');
  check(trend.instansi.every(r => r.pelamar[r.pelamar.length - 1] > 0), 'pelamar 28 Des tiap instansi > 0');
}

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
check(Boolean(SKKP && Array.isArray(SKKP.baris)), 'bundle sebaran KKP (RADAR + radarcpns.cv) termuat', SKKP ? String(SKKP.baris.length) : '-');
if (SKKP) {
  check(SKKP.instansi === 'Kementerian Kelautan dan Perikanan', 'nama instansi sebaran KKP');
  check(SKKP.kolom.length === 7 && SKKP.kolom.join(',') === 'no,jabatan,unit,jalur,pelamar,kebutuhan,rasio', 'kolom sebaran KKP');
  check(SKKP.baris.length === 606, 'jumlah baris sebaran KKP', String(SKKP.baris.length));
  check(SKKP.baris.every((r, i) => r[0] === i + 1), 'nomor baris sebaran KKP urut');
  check(same(SKKP.baris.reduce((a, r) => a + r[5], 0), 2132), 'kebutuhan sebaran KKP');
  check(same(SKKP.baris.reduce((a, r) => a + r[4], 0), 64170), 'pelamar sebaran KKP (RADAR + radarcpns.cv) berjumlah 64.170', String(SKKP.baris.reduce((a, r) => a + r[4], 0)));
  check(SKKP.baris.filter(r => r[4] === 0).length === 20, 'baris pelamar 0 sebaran KKP', String(SKKP.baris.filter(r => r[4] === 0).length));
  const statKkp = SKKP.baris.filter(r => r[1] === 'Statistisi Ahli Pertama');
  check(statKkp.length === 31 && same(statKkp.reduce((a, r) => a + r[4], 0), 612) && same(statKkp.reduce((a, r) => a + r[5], 0), 32), '31 baris Statistisi Ahli Pertama = 612 submit, 32 kursi', statKkp.length + ' baris, ' + statKkp.reduce((a, r) => a + r[4], 0) + ' submit');
  const stat150 = SKKP.baris.find(r => r[0] === 150);
  check(Boolean(stat150 && stat150[4] === 106 && stat150[5] === 2 && stat150[6] === 53), 'baris RADAR 150 Statistisi = 106 submit / 2 kursi (53,00)');
  check(SKKP.baris.every(r => same(r[6], Math.round(r[4] / r[5] * 100) / 100)), 'rasio sebaran KKP = pelamar/kebutuhan');
  const RKKP = SKKP.resmi;
  check(Boolean(RKKP && RKKP.tanggal === '2026-12-27' && RKKP.waktu_wib === '23.59.59' && RKKP.pengumuman_tanggal === '2026-12-28' && RKKP.status === 'ditutup'), 'data resmi penutupan KKP 27 Des 23.59.59 termuat (diumumkan 28 Des)');
  if (RKKP) {
    check(RKKP.total_pelamar === 119052 && RKKP.total_submit === 113856 && RKKP.belum_submit === 5196, 'pelamar/submit/belum submit resmi KKP 27 Des 23.59.59');
    check(RKKP.memenuhi_syarat === 96920 && RKKP.tidak_memenuhi_syarat === 6006 && RKKP.belum_diverifikasi === 10930, 'rincian verifikasi resmi KKP 27 Des 23.59.59');
    check(RKKP.total_submit + RKKP.belum_submit === RKKP.total_pelamar && RKKP.memenuhi_syarat + RKKP.tidak_memenuhi_syarat + RKKP.belum_diverifikasi === RKKP.total_submit, 'penjumlahan resmi KKP 27 Des 23.59.59 konsisten');
  }
}
const {CPNS_RESMI_INSTANSI: RINST} = load('resmi-instansi.js');
check(Boolean(RINST && RINST['Kementerian Koperasi'] && RINST['Kementerian Imigrasi dan Pemasyarakatan']), 'data resmi Kemenkop dan Kemenimipas termuat');
if (RINST) {
  const kop = RINST['Kementerian Koperasi'], imi = RINST['Kementerian Imigrasi dan Pemasyarakatan'];
  const pkop = pressure.find(x => x.instansi === 'Kementerian Koperasi');
  const pimi = pressure.find(x => x.instansi === 'Kementerian Imigrasi dan Pemasyarakatan');
  check(Boolean(kop && kop.tanggal === '2026-12-28' && kop.waktu_wib === '01.00' && kop.total_formasi === 986 && kop.total_instansi === 1), 'identitas resmi Kemenkop 28 Des 01.00', kop ? kop.tanggal + ' ' + kop.waktu_wib + ' · ' + kop.total_formasi + ' formasi' : '-');
  check(Boolean(kop && kop.total_pelamar === 119747 && kop.total_submit === 112584 && kop.belum_submit === 7163), 'pelamar/submit/belum submit resmi Kemenkop');
  check(Boolean(kop && kop.memenuhi_syarat === 98498 && kop.tidak_memenuhi_syarat === 7406 && kop.belum_diverifikasi === 6680), 'rincian verifikasi resmi Kemenkop');
  check(Boolean(kop && kop.total_submit + kop.belum_submit === kop.total_pelamar && kop.memenuhi_syarat + kop.tidak_memenuhi_syarat + kop.belum_diverifikasi === kop.total_submit), 'penjumlahan resmi Kemenkop konsisten');
  check(Boolean(kop && pkop && kop.total_formasi === pkop.kebutuhan), 'kebutuhan Kemenkop = total formasi resmi 986', pkop ? String(pkop.kebutuhan) : '-');
  check(Boolean(kop && pkop && pkop.kebutuhan > 0 && Math.abs(kop.memenuhi_syarat / pkop.kebutuhan - 98498 / 986) < 1e-9), 'keketatan MS Kemenkop = 98.498 / 986');
  check(Boolean(imi && imi.tanggal === '2026-12-29' && imi.waktu_wib === '14.30'), 'identitas resmi Kemenimipas 29 Des 14.30', imi ? imi.tanggal + ' ' + imi.waktu_wib : '-');
  check(Boolean(imi && imi.total_submit === 477629 && imi.memenuhi_syarat === 343199 && imi.tidak_memenuhi_syarat === 129802 && imi.belum_diverifikasi === 4628), 'rincian resmi Kemenimipas');
  check(Boolean(imi && imi.memenuhi_syarat + imi.tidak_memenuhi_syarat + imi.belum_diverifikasi === imi.total_submit), 'penjumlahan resmi Kemenimipas konsisten');
  check(Boolean(imi && !('total_pelamar' in imi) && !('belum_submit' in imi)), 'Kemenimipas tidak mengarang total pelamar/belum submit');
  check(Boolean(pimi && pimi.kebutuhan === 10629), 'kebutuhan Kemenimipas = 10.629', pimi ? String(pimi.kebutuhan) : '-');
  check(Boolean(imi && pimi && pimi.kebutuhan > 0 && Math.abs(imi.memenuhi_syarat / pimi.kebutuhan - 343199 / 10629) < 1e-9), 'keketatan MS Kemenimipas = 343.199 / 10.629');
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

// --- model alokasi, helper observasi terakhir, identitas pangsa ---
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
check(typeof CPNS?.lastObserved === 'function', 'lastObserved app-core termuat');
check(!('projectSeries' in (CPNS || {})), 'projectSeries sudah dihapus dari app-core (tanpa proyeksi 27 Des)');
if (typeof CPNS?.lastObserved === 'function') {
  check(CPNS.lastObserved([null, 5, null, 9, null]) === 9 && CPNS.lastObserved([null]) === null, 'lastObserved mengambil nilai teramati terakhir');
}
// identitas pangsa: jumlah alokasi formasi = total pelamar instansi; tidak ada pangsa 0 dari submit 0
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
  const lastPelamar = n => CPNS.lastObserved(trend.instansi.find(r => r.nama === n)?.pelamar);
  const ujiPangsa = (label, gs, totalY) => {
    const s1 = gs.reduce((a, g) => a + g.share, 0);
    check(Math.abs(s1 - 1) < 1e-9, label + ': pangsa berjumlah 1', String(s1));
    check(Math.abs(gs.reduce((a, g) => a + totalY * g.share, 0) - totalY) < 1e-6 * Math.max(1, totalY), label + ': jumlah alokasi formasi = total pelamar instansi');
    check(gs.every(g => g.share > 0 || g.submitObs === 0), label + ': tidak ada formasi berpangsa 0 kecuali submit PDF 0');
  };
  if (SBGN) { const gs = sharesSubmit('Badan Gizi Nasional', SBGN, 1, 2, 4, true); ujiPangsa('BGN pangsa submit', gs, lastPelamar('Badan Gizi Nasional')); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 21660), 'BGN kolom submit PDF 13 Des berjumlah submit rilis', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0) / gs.reduce((a, g) => a + g.kursi, 0), 21660 / 1618), 'BGN keketatan PDF tertimbang = submit/kursi rilis'); }
  if (SKEM) { const gs = sharesSubmit('Kementerian Pendidikan Dasar dan Menengah', SKEM, 1, 5, 6, false); ujiPangsa('Kemendikdasmen pangsa submit', gs, lastPelamar('Kementerian Pendidikan Dasar dan Menengah')); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 22093), 'Kemendikdasmen kolom submit PDF 13 Des berjumlah submit rilis', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0) / gs.reduce((a, g) => a + g.kursi, 0), 22093 / 3187), 'Kemendikdasmen keketatan PDF tertimbang = submit/kursi rilis'); }
  if (SDIK) { const gs = sharesSubmit('Kementerian Pendidikan Tinggi, Sains, dan Teknologi', SDIK, 1, 2, 5, false); ujiPangsa('Kemdiktisaintek pangsa submit', gs, lastPelamar('Kementerian Pendidikan Tinggi, Sains, dan Teknologi')); check(gs.filter(g => g.submitObs === 0).length === 2102 && gs.filter(g => g.share === 0).length === 2102, 'Kemdiktisaintek grup submit PDF 0 berpangsa 0 · 2102', String(gs.filter(g => g.share === 0).length)); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 53503), 'Kemdiktisaintek kolom submit PDF 18 Des berjumlah submit PDF', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0) / gs.reduce((a, g) => a + g.kursi, 0), 53503 / 10456), 'Kemdiktisaintek keketatan PDF tertimbang = submit/kursi rilis'); }
  if (SKKP) { const gs = sharesSubmit('Kementerian Kelautan dan Perikanan', SKKP, 1, 2, 4, false); ujiPangsa('KKP pangsa pelamar RADAR + radarcpns.cv', gs, (SKKP?.resmi?.total_pelamar || lastPelamar('Kementerian Kelautan dan Perikanan'))); check(same(gs.reduce((a, g) => a + (g.submitObs || 0), 0), 64170), 'KKP kolom pelamar RADAR + radarcpns.cv berjumlah 64.170', String(gs.reduce((a, g) => a + (g.submitObs || 0), 0))); check(gs.filter(g => g.submitObs === 0).length === 19, 'KKP grup pelamar RADAR 0 berpangsa 0 · 19', String(gs.filter(g => g.submitObs === 0).length)); }
  const lain = pressure.map(x => x.instansi).find(x => x !== 'Badan Gizi Nasional' && x !== 'Kementerian Pendidikan Dasar dan Menengah' && x !== 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi' && x !== 'Kementerian Kelautan dan Perikanan');
  if (lain) {
    const gs = groupsOf(lain), tk = gs.reduce((a, g) => a + g.kursi, 0);
    const gsMode = MODEL.pass ? sharesModel(gs) : gs.map(g => ({...g, share: g.kursi / tk}));
    ujiPangsa(lain + (MODEL.pass ? ' pangsa model' : ' pangsa kursi'), gsMode, lastPelamar(lain));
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

console.log(fails.length ? '\n' + fails.length + ' pemeriksaan gagal.' : '\nSemua pemeriksaan lolos.');
process.exit(fails.length ? 1 : 0);
