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

console.log(fails.length ? '\n' + fails.length + ' pemeriksaan gagal.' : '\nSemua pemeriksaan lolos.');
process.exit(fails.length ? 1 : 0);
