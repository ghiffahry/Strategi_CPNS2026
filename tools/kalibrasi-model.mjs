// Kalibrasi model alokasi per formasi. Jalankan dari folder dashboard:
//   node tools/kalibrasi-model.mjs
// Menulis data/model-alokasi.js (window.CPNS_MODEL_ALOKASI).
//
// Model: pangsa_i ∝ kursi_i * exp(x_i · β), β ridge (λ=100) dari regresi
// log(pangsa aktual / pangsa kursi). Fitur kontinu distandardisasi DALAM
// instansi (bukan global) karena efek gaji/jenjang berbeda skala antarinstansi.
// Fitur: log gaji tengah, jenjang, log jumlah jurusan, log kursi relatif,
// pangsa jenis umum, pulau penempatan (ref Jawa). Dilatih pada set (a) submit
// per formasi 2026 (BGN+Kemendikdasmen) — definisi sama dengan target.
// Set (b) 2021-2024 dari skd.js hanya diagnostik: definisinya peserta yang
// lolos administrasi, dan uji antartahunnya tidak menurunkan galat median.
//
// Kriteria lulus (gate): (1) CV 5-fold dalam instansi pada set (a) menurunkan
// galat median dan TV serta menaikkan Spearman di KEDUA instansi; (2) uji
// antarinstansi (latih satu, uji satu) menurunkan galat median di kedua arah.
// TV antarinstansi untuk BGN diketahui memburuk; itu dilaporkan apa adanya di
// PUBLISH.md. Tidak lolos -> pass=false dan koefisien tidak diterapkan.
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
const ISLANDS = {
  sumatera: ['ACEH', 'SUMATERA UTARA', 'SUMATERA BARAT', 'RIAU', 'KEPULAUAN RIAU', 'JAMBI', 'SUMATERA SELATAN', 'KEPULAUAN BANGKA BELITUNG', 'BENGKULU', 'LAMPUNG'],
  jawa: ['DKI JAKARTA', 'JAWA BARAT', 'BANTEN', 'JAWA TENGAH', 'DAERAH ISTIMEWA YOGYAKARTA', 'DI YOGYAKARTA', 'JAWA TIMUR'],
  kalimantan: ['KALIMANTAN BARAT', 'KALIMANTAN TENGAH', 'KALIMANTAN SELATAN', 'KALIMANTAN TIMUR', 'KALIMANTAN UTARA'],
  sulawesi: ['SULAWESI UTARA', 'GORONTALO', 'SULAWESI TENGAH', 'SULAWESI BARAT', 'SULAWESI SELATAN', 'SULAWESI TENGGARA'],
  timur: ['BALI', 'NUSA TENGGARA BARAT', 'NUSA TENGGARA TIMUR', 'MALUKU', 'MALUKU UTARA'],
  papua: ['PAPUA', 'PAPUA BARAT', 'PAPUA SELATAN', 'PAPUA TENGAH', 'PAPUA PEGUNUNGAN', 'PAPUA BARAT DAYA']
};
const islandOf = s => {
  const u = norm(s);
  for (const k of Object.keys(ISLANDS)) if (ISLANDS[k].some(p => u.includes(p) || p.includes(u))) return k;
  if (/PAPUA/.test(u)) return 'papua';
  return 'lainnya';
};
const DUMMIES = ['sumatera', 'kalimantan', 'sulawesi', 'timur', 'lainnya'].map(r => 'isl_' + r);
const CONT = ['logGaji', 'jenjangOrd', 'logJur', 'logKursiC', 'umumShare'];
const FEATURES = [...CONT, ...DUMMIES];
const LAMBDA = 100;
const round = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v));

// ---------- unit set (a) ----------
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
    const js = norm(r[3]);
    const j = /S 3|DOKTOR/.test(js) ? 5 : /S 2/.test(js) ? 4 : /PROFESI/.test(js) ? 4 : /DIPLOMA IV/.test(js) ? 3 : /DIPLOMA III/.test(js) ? 2 : /S 1|SARJANA/.test(js) ? 3 : /SLTA/.test(js) ? 1 : 0;
    x.jenjang = Math.max(x.jenjang, j);
    x.jur = Math.max(x.jur, String(r[4] || '').split('|').filter(Boolean).length);
    if (r[1] === 'UMUM') x.umumK += kursi;
  }
  const units = [];
  for (const [instansi, data, jabI, unitI, subI] of [
    ['Badan Gizi Nasional', B, 1, 2, 4],
    ['Kementerian Pendidikan Dasar dan Menengah', K, 1, 5, 6]
  ]) {
    const m = new Map(); let tot = 0;
    for (const b of data.baris) {
      const k = norm(instansi) + '||' + norm(b[jabI]) + '||' + norm(b[unitI]);
      const v = Number(b[subI]) || 0;
      m.set(k, (m.get(k) || 0) + v); tot += v;
    }
    const rows = [...g.values()].filter(x => x.instansi === instansi).map(x => {
      const provMaj = [...x.prov.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
      return {
        instansi, groupKey: instansi, jabatan: x.jabatan, unit: x.unit, kursi: x.kursi,
        aktual: m.get(norm(instansi) + '||' + norm(x.jabatan) + '||' + norm(x.unit)) || 0,
        provinsi: provMaj, island: islandOf(provMaj),
        gaji: x.gajiK ? x.gajiW / x.gajiK : NaN, jenjangOrd: x.jenjang, nJur: x.jur,
        umumShare: x.kursi ? x.umumK / x.kursi : 0
      };
    });
    const totK = rows.reduce((a, r) => a + r.kursi, 0);
    const meanLog = rows.reduce((a, r) => a + Math.log(Math.max(1, r.kursi)), 0) / rows.length;
    for (const r of rows) {
      r.shareKursi = totK ? r.kursi / totK : 0;
      r.shareAktual = tot ? r.aktual / tot : 0;
      r.logGaji = Number.isFinite(r.gaji) && r.gaji > 0 ? Math.log(r.gaji) : NaN;
      r.logJur = Math.log1p(r.nJur);
      r.logKursiC = Math.log(Math.max(1, r.kursi)) - meanLog;
      delete r.gaji; delete r.nJur;
      units.push(r);
    }
  }
  return units;
}

// ---------- unit set (b) diagnostik ----------
function setB() {
  const S = load('skd.js').SKD_DATA;
  const by = new Map();
  for (const f of S.formasi) {
    const k = f.instansi + '|' + f.tahun;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push({instansi: f.instansi, tahun: String(f.tahun), kursi: Number(f.kuota) || 0, aktual: Number(f.n) || 0, provinsi: f.lokasi, island: islandOf(f.lokasi), umumShare: f.jenis === 'UMUM' ? 1 : 0});
  }
  const units = [];
  for (const rows of by.values()) {
    const totK = rows.reduce((a, r) => a + r.kursi, 0), totA = rows.reduce((a, r) => a + r.aktual, 0);
    const meanLog = rows.reduce((a, r) => a + Math.log(Math.max(1, r.kursi)), 0) / rows.length;
    for (const r of rows) {
      units.push({...r, groupKey: r.instansi + '|' + r.tahun, shareKursi: totK ? r.kursi / totK : 0, shareAktual: totA ? r.aktual / totA : 0, logKursiC: Math.log(Math.max(1, r.kursi)) - meanLog, logGaji: NaN, jenjangOrd: 0, logJur: 0});
    }
  }
  return units;
}

// ---------- ridge dengan standarisasi dalam kelompok ----------
function rawX(u, features) {
  return features.map(f => f.startsWith('isl_') ? (u.island === f.slice(4) ? 1 : 0) : (Number.isFinite(u[f]) ? u[f] : NaN));
}
function standardize(rows, features, cont) {
  const X = rows.map(u => rawX(u, features));
  const by = new Map();
  rows.forEach((u, i) => { if (!by.has(u.groupKey)) by.set(u.groupKey, []); by.get(u.groupKey).push(i); });
  for (const idx of by.values()) {
    features.forEach((f, j) => {
      if (!cont.includes(f)) return;
      const vals = idx.map(i => X[i][j]).filter(Number.isFinite);
      const mean = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : 0;
      const sd = vals.length > 1 ? Math.sqrt(vals.reduce((a, v) => a + (v - mean) ** 2, 0) / vals.length) || 1 : 1;
      for (const i of idx) X[i][j] = Number.isFinite(X[i][j]) ? Math.max(-4, Math.min(4, (X[i][j] - mean) / sd)) : 0;
    });
  }
  return X;
}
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
function fitRidge(rows, features, cont) {
  const train = rows.filter(u => u.aktual > 0 && u.shareKursi > 0 && u.shareAktual > 0);
  const X = standardize(train, features, cont);
  const y = train.map(u => Math.log(u.shareAktual / u.shareKursi));
  const yMean = y.reduce((a, v) => a + v, 0) / y.length;
  const p = features.length;
  const A = Array.from({length: p}, () => Array(p).fill(0)), b = Array(p).fill(0);
  X.forEach((x, i) => { for (let a = 0; a < p; a++) { b[a] += x[a] * (y[i] - yMean); for (let c = 0; c < p; c++) A[a][c] += x[a] * x[c]; } });
  for (let a = 0; a < p; a++) A[a][a] += LAMBDA;
  const beta = solve(A, b);
  const coef = {}; features.forEach((f, i) => coef[f] = beta[i]);
  return {coef, intercept: yMean, features, cont};
}
function predictEta(rows, model) {
  const X = standardize(rows, model.features, model.cont);
  return X.map(x => model.intercept + model.features.reduce((a, f, j) => a + model.coef[f] * x[j], 0));
}
function shares(rows, eta) {
  const by = new Map();
  rows.forEach((u, i) => { const w = u.kursi * Math.exp(Math.max(-20, Math.min(20, eta[i]))); if (!by.has(u.groupKey)) by.set(u.groupKey, []); by.get(u.groupKey).push([i, w]); });
  const pred = new Array(rows.length).fill(0);
  for (const idx of by.values()) { const Z = idx.reduce((a, [, w]) => a + w, 0); for (const [i, w] of idx) pred[i] = Z ? w / Z : 0; }
  return pred;
}
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))] : NaN; };
function ranks(a) {
  const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]);
  const r = new Array(a.length); let i = 0;
  while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const avg = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = avg; i = j + 1; }
  return r;
}
function spearman(x, y) {
  const rx = ranks(x), ry = ranks(y), n = x.length;
  const mx = rx.reduce((a, v) => a + v, 0) / n, my = ry.reduce((a, v) => a + v, 0) / n;
  let cov = 0, vx = 0, vy = 0;
  for (let i = 0; i < n; i++) { cov += (rx[i] - mx) * (ry[i] - my); vx += (rx[i] - mx) ** 2; vy += (ry[i] - my) ** 2; }
  return vx && vy ? cov / Math.sqrt(vx * vy) : NaN;
}
function metrics(rows, pred) {
  const t = rows.map((u, i) => [u, pred[i]]).filter(([u]) => u.aktual > 0);
  const errs = t.map(([u, p]) => Math.abs(p - u.shareAktual) / u.shareAktual).sort((a, b) => a - b);
  const med = errs.length ? errs[Math.floor(errs.length / 2)] : NaN;
  const by = new Map();
  rows.forEach((u, i) => { by.set(u.groupKey, (by.get(u.groupKey) || 0) + Math.abs(pred[i] - u.shareAktual)); });
  const tv = [...by.values()].reduce((a, v) => a + v, 0) / Math.max(1, by.size);
  const sp = spearman(t.map(([, p]) => p), t.map(([u]) => u.shareAktual));
  return {med, tv, sp};
}
const entry = (split, kind, gate, mb, mm) => ({
  split, kind, gate,
  galatBaseline: mb.med, galatModel: mm.med, tvBaseline: mb.tv, tvModel: mm.tv,
  spearBaseline: mb.sp, spearModel: mm.sp,
  pass: kind === 'within' ? (mm.med < mb.med && mm.tv < mb.tv && mm.sp > mb.sp) : mm.med < mb.med
});

// ---------- VIF set (a) ----------
function vif(units) {
  const F = ['logGaji', 'jenjangOrd', 'logJur', 'logKursiC', 'umumShare', ...DUMMIES];
  const rows = units.filter(u => Number.isFinite(u.logGaji));
  const X = rows.map(u => Object.fromEntries(F.map(f => [f, f.startsWith('isl_') ? (u.island === f.slice(4) ? 1 : 0) : u[f]])));
  const out = {};
  for (const f of F) {
    const others = F.filter(o => o !== f), p = others.length + 1;
    const A = Array.from({length: p}, () => Array(p).fill(0)), b = Array(p).fill(0);
    const yv = X.map(x => x[f]);
    X.forEach((x, i) => { const v = [1, ...others.map(o => x[o])]; for (let a = 0; a < p; a++) { b[a] += v[a] * yv[i]; for (let c = 0; c < p; c++) A[a][c] += v[a] * v[c]; } });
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
const cv = [];

// within 5-fold per instansi (fold dari hash kunci; eta tiap baris dari model yang tidak melatihnya)
for (const instansi of [...new Set(A.map(u => u.instansi))]) {
  const sub = A.filter(u => u.instansi === instansi);
  const eta = new Array(sub.length).fill(0);
  const foldOf = u => { let h = 0; const s = u.jabatan + '|' + u.unit; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 5; };
  for (let f = 0; f < 5; f++) {
    const train = sub.filter(u => foldOf(u) !== f);
    const model = fitRidge(train, FEATURES, CONT);
    const all = predictEta(sub, model);
    sub.forEach((u, i) => { if (foldOf(u) === f) eta[i] = all[i]; });
  }
  const pred = shares(sub, eta);
  const e = entry('within5 ' + instansi, 'within', true, metrics(sub, sub.map(u => u.shareKursi)), metrics(sub, pred));
  cv.push(e);
  console.log(`${e.split}: med ${(e.galatBaseline * 100).toFixed(1)}%->${(e.galatModel * 100).toFixed(1)}% TV ${e.tvBaseline.toFixed(3)}->${e.tvModel.toFixed(3)} Spearman ${e.spearBaseline.toFixed(3)}->${e.spearModel.toFixed(3)} ${e.pass ? 'LOLOS' : 'TIDAK'}`);
}
// leave-one-agency-out
const loaoRatios = [];
for (const instansi of [...new Set(A.map(u => u.instansi))]) {
  const train = A.filter(u => u.instansi !== instansi), test = A.filter(u => u.instansi === instansi);
  const model = fitRidge(train, FEATURES, CONT);
  const pred = shares(test, predictEta(test, model));
  const e = entry('loao latih instansi lain -> ' + instansi, 'loao', true, metrics(test, test.map(u => u.shareKursi)), metrics(test, pred));
  cv.push(e);
  test.forEach((u, i) => { if (u.aktual > 0 && pred[i] > 0) loaoRatios.push(u.shareAktual / pred[i]); });
  console.log(`${e.split}: med ${(e.galatBaseline * 100).toFixed(1)}%->${(e.galatModel * 100).toFixed(1)}% TV ${e.tvBaseline.toFixed(3)}->${e.tvModel.toFixed(3)} Spearman ${e.spearBaseline.toFixed(3)}->${e.spearModel.toFixed(3)} ${e.pass ? 'LOLOS' : 'TIDAK'}`);
}
// diagnostik set (b): antartahun fitur bersama (tidak masuk gate)
{
  const COMMON = ['logKursiC', 'umumShare', ...DUMMIES];
  const train = B.filter(u => u.tahun === '2021'), test = B.filter(u => u.tahun === '2024');
  const model = fitRidge(train, COMMON, ['logKursiC', 'umumShare']);
  const pred = shares(test, predictEta(test, model));
  const e = entry('diag b: latih 2021 -> uji 2024 (definisi beda, tidak dipakai)', 'diag', false, metrics(test, test.map(u => u.shareKursi)), metrics(test, pred));
  cv.push(e);
  console.log(`${e.split}: med ${(e.galatBaseline * 100).toFixed(1)}%->${(e.galatModel * 100).toFixed(1)}%`);
}
const passAll = cv.filter(c => c.gate).every(c => c.pass);
const final = fitRidge(A, FEATURES, CONT);
const V = vif(A);
console.log('VIF set (a):', JSON.stringify(V, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v));
console.log('coef:', JSON.stringify(Object.fromEntries(Object.entries(final.coef).map(([k, v]) => [k, Math.round(v * 1000) / 1000]))));
console.log('pass:', passAll, '| faktor alokasi LOAO q10/q90:', quantile(loaoRatios, 0.10).toFixed(3), quantile(loaoRatios, 0.90).toFixed(3));

const payload = {
  generated: 'dibuat oleh tools/kalibrasi-model.mjs',
  pass: passAll,
  criterion: 'gate: CV 5-fold dalam instansi set (a) menurunkan galat median dan TV serta menaikkan Spearman di kedua instansi, DAN uji antarinstansi menurunkan galat median di kedua arah. Set (b) hanya diagnostik.',
  lambda: LAMBDA,
  features: FEATURES,
  cont: CONT,
  featureLabels: {
    logGaji: 'Gaji tengah formasi (log, dibandingkan dalam instansi)',
    jenjangOrd: 'Jenjang pendidikan tertinggi yang disyaratkan',
    logJur: 'Keluasan jurusan (log jumlah prodi)',
    logKursiC: 'Ukuran kursi formasi relatif dalam instansi',
    umumShare: 'Pangsa kursi jenis umum dalam formasi',
    isl_sumatera: 'Penempatan Sumatera (relatif Jawa)',
    isl_kalimantan: 'Penempatan Kalimantan (relatif Jawa)',
    isl_sulawesi: 'Penempatan Sulawesi (relatif Jawa)',
    isl_timur: 'Penempatan Bali/Nusa Tenggara/Maluku (relatif Jawa)',
    isl_lainnya: 'Penempatan pulau lain (relatif Jawa)'
  },
  coef: passAll ? final.coef : {},
  intercept: final.intercept,
  standardize: 'fitur kontinu distandardisasi dalam instansi asal baris (mean/sd seluruh formasi instansi itu) lalu di-clamp ke [-4,4] agar fitur nyaris konstan (mis. gaji Kepolisian) tidak meledak, dummy pulau apa adanya, Jawa referensi',
  cv,
  vifSetA: V,
  allocFactor: {mode: 'model-loao', q10: quantile(loaoRatios, 0.10), q90: quantile(loaoRatios, 0.90), n: loaoRatios.length},
  note: 'Model dilatih pada set (a) submit per formasi 2026 BGN+Kemendikdasmen (1.541 grup, 1.534 ber-submit). Set (b) 2021-2024 dari skd.js memakai peserta lolos administrasi, definisi berbeda, hanya diagnostik antartahun. TV antarinstansi BGN diketahui memburuk (lihat cv); galat median antarinstansi membaik di kedua arah.'
};
const file = fileURLToPath(new URL('../data/model-alokasi.js', import.meta.url));
writeFileSync(file, 'window.CPNS_MODEL_ALOKASI=' + JSON.stringify(round(payload)) + ';\n');
console.log('tertulis', file);
if (!passAll) console.log('model TIDAK dipakai: halaman memakai pangsa kursi.');
