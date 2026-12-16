// Kalibrasi model alokasi per formasi. Jalankan dari folder dashboard:
//   node tools/kalibrasi-model.mjs
// Menulis data/model-alokasi.js (window.CPNS_MODEL_ALOKASI).
//
// Model: pangsa_i ∝ kursi_i * exp(x_i · β), β ridge (λ=100) dari regresi
// log(pangsa aktual / pangsa kursi) pada fitur terstandarisasi.
// Fitur bersama kedua set kalibrasi: log kursi terpusat per kelompok,
// wilayah penempatan, jenis UMUM. Gaji/jenjang/jurusan hanya ada di set (a)
// 2026, jadi hanya dipakai untuk laporan VIF, bukan model terapan.
// Kriteria lulus: median galat relatif pangsa model <= 2/3 baseline pangsa
// kursi pada semua split uji silang. Tidak lolos -> pass=false, halaman
// instansi memakai pangsa kursi (label jujur), koefisien tidak diterapkan.
import {readFileSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const load = name => {
  const file = fileURLToPath(new URL('../data/' + name, import.meta.url));
  const context = {window: {}};
  vm.createContext(context);
  vm.runInContext(readFileSync(file, 'utf8'), context);
  return context.window;
};
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const regionOf = s => {
  const u = norm(s);
  if (/JAWA/.test(u)) return 'jawa';
  if (/SUMATERA|SUMATRA/.test(u)) return 'sumatera';
  if (/KALIMANTAN/.test(u)) return 'kalimantan';
  if (/SULAWESI/.test(u)) return 'sulawesi';
  if (/PAPUA/.test(u)) return 'papua';
  if (/BALI|NUSA|MALUKU/.test(u)) return 'timur';
  return 'lainnya';
};
const REGIONS = ['sumatera', 'kalimantan', 'sulawesi', 'papua', 'timur', 'lainnya'];
const FEATURES = ['logKursiC', ...REGIONS.map(r => 'reg_' + r), 'isUmum'];
const LAMBDA = 100;
const round = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));

// ---------- kelompok per formasi ----------
function makeUnits(set, groupKey, instansi, tahun, rows) {
  const totKursi = rows.reduce((a, r) => a + r.kursi, 0);
  const totAktual = rows.reduce((a, r) => a + r.aktual, 0);
  const meanLog = rows.reduce((a, r) => a + Math.log(Math.max(1, r.kursi)), 0) / rows.length;
  return rows.map(r => ({
    set, groupKey, instansi, tahun, kursi: r.kursi, aktual: r.aktual,
    region: r.region, isUmum: r.isUmum,
    shareKursi: totKursi ? r.kursi / totKursi : 0,
    shareAktual: totAktual ? r.aktual / totAktual : 0,
    logKursiC: Math.log(Math.max(1, r.kursi)) - meanLog,
    gaji: r.gaji ?? NaN, jenjangOrd: r.jenjangOrd ?? NaN, logJur: r.logJur ?? NaN,
    x: {}
  }));
}
function xOf(u) {
  const x = {logKursiC: u.logKursiC, isUmum: u.isUmum ? 1 : 0};
  for (const r of REGIONS) x['reg_' + r] = u.region === r ? 1 : 0;
  return x;
}

// set (a): submit per formasi 2026, BGN + Kemendikdasmen (13 Des)
function setA() {
  const F = load('formasi.js').CPNS_ROWS;
  const B = load('sebaran-bgn.js').CPNS_SEBARAN_BGN;
  const K = load('sebaran-kemendikdasmen.js').CPNS_SEBARAN_KEMENDIKDASMEN;
  const fUnit = r => r[0] === 'Badan Gizi Nasional' ? r[6].split('|').slice(1).join(' - ') : r[6];
  const g = new Map();
  for (const r of F) {
    if (r[0] !== 'Badan Gizi Nasional' && r[0] !== 'Kementerian Pendidikan Dasar dan Menengah') continue;
    const k = norm(r[0]) + '||' + norm(r[2]) + '||' + norm(fUnit(r));
    if (!g.has(k)) g.set(k, {instansi: r[0], jabatan: r[2], unit: fUnit(r), kursi: 0, prov: new Map(), gajiW: 0, gajiK: 0, jenjang: 0, jur: 0, umumK: 0});
    const x = g.get(k), kursi = Number(r[7]) || 0;
    x.kursi += kursi;
    x.prov.set(r[5], (x.prov.get(r[5]) || 0) + kursi);
    const gm = r[9] && r[10] ? (Number(r[9]) + Number(r[10])) / 2 : NaN;
    if (Number.isFinite(gm)) { x.gajiW += gm * kursi; x.gajiK += kursi; }
    const j = /S-3|DOKTOR/.test(r[3]) ? 5 : /S-2/.test(r[3]) ? 4 : /PROFESI/.test(r[3]) ? 4 : /DIPLOMA IV|S-1|SARJANA/.test(r[3]) ? 3 : /DIPLOMA III/.test(r[3]) ? 2 : /SLTA/.test(r[3]) ? 1 : 0;
    x.jenjang = Math.max(x.jenjang, j);
    x.jur = Math.max(x.jur, String(r[4] || '').split('|').filter(Boolean).length);
    if (r[1] === 'UMUM') x.umumK += kursi;
  }
  const sub = (instansi, data, jabI, unitI, subI) => {
    const m = new Map(); let tot = 0;
    for (const b of data.baris) {
      const k = norm(instansi) + '||' + norm(b[jabI]) + '||' + norm(b[unitI]);
      const v = Number(b[subI]) || 0;
      m.set(k, (m.get(k) || 0) + v); tot += v;
    }
    return m;
  };
  const units = [];
  for (const [instansi, data, jabI, unitI, subI] of [
    ['Badan Gizi Nasional', B, 1, 2, 4],
    ['Kementerian Pendidikan Dasar dan Menengah', K, 1, 5, 6]
  ]) {
    const m = sub(instansi, data, jabI, unitI, subI);
    const rows = [...g.values()].filter(x => x.instansi === instansi).map(x => ({
      kursi: x.kursi,
      aktual: m.get(norm(instansi) + '||' + norm(x.jabatan) + '||' + norm(x.unit)) || 0,
      region: regionOf([...x.prov.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || ''),
      isUmum: x.kursi > 0 && x.umumK / x.kursi > 0.5,
      gaji: x.gajiK ? x.gajiW / x.gajiK : NaN,
      jenjangOrd: x.jenjang,
      logJur: Math.log1p(x.jur)
    }));
    units.push(...makeUnits('a', instansi, instansi, '2026', rows));
  }
  return units;
}

// set (b): peserta per kuota 2021-2024 dari skd.js (peserta = lolos administrasi)
function setB() {
  const S = load('skd.js').SKD_DATA;
  const by = new Map();
  for (const f of S.formasi) {
    const k = f.instansi + '|' + f.tahun;
    if (!by.has(k)) by.set(k, {instansi: f.instansi, tahun: String(f.tahun), rows: []});
    by.get(k).rows.push({kursi: Number(f.kuota) || 0, aktual: Number(f.n) || 0, region: regionOf(f.lokasi), isUmum: f.jenis === 'UMUM'});
  }
  const units = [];
  for (const {instansi, tahun, rows} of by.values()) units.push(...makeUnits('b', instansi + '|' + tahun, instansi, tahun, rows));
  return units;
}

// ---------- ridge ----------
function solve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let j = c; j <= n; j++) M[c][j] /= d;
    for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c]; for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j]; }
  }
  return M.map(row => row[n]);
}
function fitRidge(rows) {
  const train = rows.filter(u => u.aktual > 0 && u.shareKursi > 0);
  const mean = {}, sd = {};
  for (const f of FEATURES) {
    const vals = train.map(u => xOf(u)[f]);
    mean[f] = vals.reduce((a, v) => a + v, 0) / vals.length;
    sd[f] = Math.sqrt(vals.reduce((a, v) => a + (v - mean[f]) ** 2, 0) / vals.length) || 1;
  }
  const y = train.map(u => Math.log(u.shareAktual / u.shareKursi));
  const yMean = y.reduce((a, v) => a + v, 0) / y.length;
  const p = FEATURES.length;
  const A = Array.from({length: p}, () => Array(p).fill(0)), b = Array(p).fill(0);
  train.forEach((u, i) => {
    const x = FEATURES.map(f => (xOf(u)[f] - mean[f]) / sd[f]);
    for (let a = 0; a < p; a++) { b[a] += x[a] * (y[i] - yMean); for (let c = 0; c < p; c++) A[a][c] += x[a] * x[c]; }
  });
  for (let a = 0; a < p; a++) A[a][a] += LAMBDA;
  const beta = solve(A, b);
  const coef = {}; FEATURES.forEach((f, i) => coef[f] = beta[i]);
  return {coef, mean, sd, intercept: yMean};
}
function predictShares(rows, model) {
  const byGroup = new Map();
  for (const u of rows) { if (!byGroup.has(u.groupKey)) byGroup.set(u.groupKey, []); byGroup.get(u.groupKey).push(u); }
  const pred = new Map();
  for (const grp of byGroup.values()) {
    let Z = 0; const w = grp.map(u => {
      const x = xOf(u);
      const eta = model.intercept + FEATURES.reduce((a, f) => a + model.coef[f] * (x[f] - model.mean[f]) / model.sd[f], 0);
      const ww = u.kursi * Math.exp(Math.max(-20, Math.min(20, eta)));
      Z += ww; return ww;
    });
    grp.forEach((u, i) => pred.set(u, Z ? w[i] / Z : 0));
  }
  return pred;
}
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))] : NaN; };
function errs(rows, predOf) {
  return rows.filter(u => u.aktual > 0 && u.shareAktual > 0).map(u => Math.abs(predOf(u) - u.shareAktual) / u.shareAktual);
}

// ---------- VIF set (a): gaji, jenjang, lokasi, dst. ----------
function vif(units) {
  const F = ['logGaji', 'jenjangOrd', 'logKursiC', 'logJur', 'isUmum', ...REGIONS.map(r => 'reg_' + r)];
  const rows = units.filter(u => Number.isFinite(u.gaji) && u.gaji > 0);
  const X = rows.map(u => ({logGaji: Math.log(u.gaji), jenjangOrd: u.jenjangOrd, logKursiC: u.logKursiC, logJur: u.logJur, isUmum: u.isUmum ? 1 : 0, ...Object.fromEntries(REGIONS.map(r => ['reg_' + r, u.region === r ? 1 : 0]))}));
  const out = {};
  for (const f of F) {
    const others = F.filter(o => o !== f), p = others.length + 1;
    const A = Array.from({length: p}, () => Array(p).fill(0)), b = Array(p).fill(0);
    const yv = X.map(x => x[f]);
    X.forEach((x, i) => {
      const v = [1, ...others.map(o => x[o])];
      for (let a = 0; a < p; a++) { b[a] += v[a] * yv[i]; for (let c = 0; c < p; c++) A[a][c] += v[a] * v[c]; }
    });
    for (let a = 1; a < p; a++) A[a][a] += 1e-8;
    const beta = solve(A, b);
    const yMean = yv.reduce((a, v) => a + v, 0) / yv.length;
    let sse = 0, sst = 0;
    X.forEach((x, i) => { const yh = beta[0] + others.reduce((a, o, j) => a + beta[j + 1] * x[o], 0); sse += (yv[i] - yh) ** 2; sst += (yv[i] - yMean) ** 2; });
    const r2 = sst ? 1 - sse / sst : 0;
    out[f] = r2 >= 1 ? Infinity : 1 / (1 - r2);
  }
  return out;
}

// ---------- jalankan ----------
const A = setA(), B = setB();
console.log('set (a) unit:', A.length, 'aktual>0:', A.filter(u => u.aktual > 0).length);
console.log('set (b) unit:', B.length, 'aktual>0:', B.filter(u => u.aktual > 0).length);

const splits = [
  {nama: 'a: latih Kemendikdasmen -> uji BGN', train: A.filter(u => u.instansi === 'Kementerian Pendidikan Dasar dan Menengah'), test: A.filter(u => u.instansi === 'Badan Gizi Nasional')},
  {nama: 'a: latih BGN -> uji Kemendikdasmen', train: A.filter(u => u.instansi === 'Badan Gizi Nasional'), test: A.filter(u => u.instansi === 'Kementerian Pendidikan Dasar dan Menengah')},
  {nama: 'b: latih 2021 -> uji 2024', train: B.filter(u => u.tahun === '2021'), test: B.filter(u => u.tahun === '2024')},
  {nama: 'b: latih 2024 -> uji 2021', train: B.filter(u => u.tahun === '2024'), test: B.filter(u => u.tahun === '2021')},
  {nama: 'transfer: latih b -> uji a', train: B, test: A}
];
const holdoutRatiosModel = [], holdoutRatiosKursi = [];
const cv = [];
for (const s of splits) {
  const model = fitRidge(s.train);
  const pred = predictShares(s.test, model);
  const eBase = median(errs(s.test, u => u.shareKursi));
  const eModel = median(errs(s.test, u => pred.get(u) || 0));
  const pass = eModel <= (2 / 3) * eBase;
  cv.push({split: s.nama, nUji: s.test.filter(u => u.aktual > 0).length, galatBaseline: eBase, galatModel: eModel, rasio: eBase ? eModel / eBase : NaN, pass});
  console.log(`${s.nama}: baseline ${(eBase * 100).toFixed(1)}% model ${(eModel * 100).toFixed(1)}% -> ${pass ? 'LOLOS' : 'TIDAK'}`);
  if (!s.nama.startsWith('transfer')) {
    for (const u of s.test) {
      if (u.aktual <= 0) continue;
      if (pred.get(u) > 0) holdoutRatiosModel.push(u.shareAktual / pred.get(u));
      if (u.shareKursi > 0) holdoutRatiosKursi.push(u.shareAktual / u.shareKursi);
    }
  }
}
const passAll = cv.every(c => c.pass);
const ratios = passAll ? holdoutRatiosModel : holdoutRatiosKursi;
const final = fitRidge([...A, ...B]);
const V = vif(A);
console.log('VIF set (a):', JSON.stringify(V, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v));
console.log('pass:', passAll, '| faktor alokasi q10/q90:', quantile(ratios, 0.10).toFixed(3), quantile(ratios, 0.90).toFixed(3));

const payload = {
  generated: 'dibuat oleh tools/kalibrasi-model.mjs',
  pass: passAll,
  criterion: 'median galat relatif pangsa model <= 2/3 baseline pangsa kursi pada semua split uji silang (a antarinstansi, b antartahun, transfer b->a)',
  lambda: LAMBDA,
  features: FEATURES,
  featureLabels: {logKursiC: 'Ukuran kursi formasi (log, terpusat dalam instansi)', reg_sumatera: 'Penempatan Sumatera', reg_kalimantan: 'Penempatan Kalimantan', reg_sulawesi: 'Penempatan Sulawesi', reg_papua: 'Penempatan Papua', reg_timur: 'Penempatan Bali/Nusa Tenggara/Maluku', reg_lainnya: 'Penempatan wilayah lain (nama provinsi tidak memuat nama pulau)', isUmum: 'Jenis umum (bukan afirmasi/disabilitas)'},
  coef: passAll ? final.coef : {},
  stats: {mean: final.mean, sd: final.sd},
  intercept: final.intercept,
  cv,
  vifSetA: V,
  allocFactor: {mode: passAll ? 'model' : 'kursi', q10: quantile(ratios, 0.10), q90: quantile(ratios, 0.90), n: ratios.length},
  note: 'Set (a): submit per formasi 2026 BGN+Kemendikdasmen 13 Des. Set (b): peserta (lolos administrasi) per kuota 2021-2024 dari skd.js. Definisi beda, tidak dibandingkan langsung; transfer b->a hanya uji diagnostik. Gaji, jenjang, jumlah jurusan hanya ada di set (a) dan hanya dilaporkan VIF-nya.'
};
const file = fileURLToPath(new URL('../data/model-alokasi.js', import.meta.url));
writeFileSync(file, 'window.CPNS_MODEL_ALOKASI=' + JSON.stringify(round(payload)) + ';\n');
console.log('tertulis', file);
if (!passAll) console.log('model TIDAK dipakai: halaman memakai pangsa kursi, label tidak membedakan formasi.');
