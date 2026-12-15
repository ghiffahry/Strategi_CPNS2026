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

console.log(fails.length ? '\n' + fails.length + ' pemeriksaan gagal.' : '\nSemua pemeriksaan lolos.');
process.exit(fails.length ? 1 : 0);
