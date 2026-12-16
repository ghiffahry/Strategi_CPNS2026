# Publikasi dashboard ke GitHub Pages

Repo: https://github.com/ghiffahry/Strategi_CPNS2026 (branch `main`, folder `dashboard/` sebagai root). GitHub Pages aktif di https://ghiffahry.github.io/Strategi_CPNS2026/.

## Bentuk repo

Folder `dashboard/` adalah repo terpisah. Jangan jadikan repo proyek sebagai sumber Pages: folder ini memuat 32 PDF sumber dan `06_estimasi/outputs` berukuran ratusan MB.

Ukuran `dashboard/` saat ini sekitar 57 MB. File terbesar `data/skd.js` 33 MB; masih di bawah batas 100 MB per file GitHub. GitHub Pages mengirim teks terkompresi, tetapi waktu muat lokal tetap terasa.

Folder ini harus self-contained sebelum push: semua HTML, CSS, JS, bundle data, dan `.nojekyll` sudah di dalam folder. Cek cepat:

```powershell
cd dashboard
Get-ChildItem -Recurse -File | Select-Object FullName
```

Pastikan tidak ada referensi `src`/`href` `../`, skrip CDN, atau permintaan data remote pada file HTML/JS/CSS. Pemeriksaan setelah revisi: sintaks JavaScript dan struktur target tab/elemen halaman lolos pemeriksaan statis. Pratinjau visual browser untuk revisi ini belum terverifikasi; lakukan uji desktop, tablet, mobile, filter, dan pemilihan formasi sebelum publikasi.

## Pembaruan rutin

Dari folder `dashboard/`:

```powershell
git add .
git commit -m "Perbarui snapshot BKN"
git push
```

GitHub Pages men-deploy branch `main` secara otomatis. Setelah beberapa menit, buka https://ghiffahry.github.io/Strategi_CPNS2026/skd.html dan uji filter, tab, serta pencarian formasi.

## Sebelum push

Regenerasi data bila CSV sumber berubah:

```powershell
python 01_script/extract_meta_cpns.py
python 01_script/export_skd_web.py
```

Periksa lokal dengan server statis dari folder `dashboard/`:

```powershell
python -m http.server 8765
```

Lalu buka `http://127.0.0.1:8765/skd.html`.

Sebelum push, jalankan pemeriksaan konsistensi bundle data (tanpa server):

```powershell
node tools/verifikasi.mjs
```

Skrip memeriksa total BKN = jumlah baris pressure, seri tren per titik, tanggal snapshot terakhir, rasio per instansi, dan jumlah/kursi formasi. Kegagalan menghentikan proses dengan exit code 1.

## Yang tidak boleh masuk repo

- `drive-download-20261208T094601Z-1-001/` (PDF sumber).
- `06_estimasi/outputs/database_cpns.json` dan `.csv` (ratusan MB).
- `04_log/`, arsip, dan file Excel hasil build.

Data yang diunggah hanya bundle agregat di `dashboard/data/`, yang tidak memuat nama atau nomor peserta.

## Catatan data sebelum publikasi

Data per formasi Kemendikdasmen berasal dari PDF "Sebaran data CPNS KEMENDIKDASMEN - 13 Des 2026 - Updated" yang disimpan sebagai `02_data_mentah/2026_kemendikdasmen_2026-12-13.pdf`. Agregat dashboard (`dashboard/data/kemendikdasmen.js`) dibuat dengan `python 01_script/kemendikdasmen_sebaran.py` dari root proyek. Rilis ini dan rilis BGN adalah dua sumber rincian submit per formasi; instansi lain hanya tersedia agregat. Formatif: 1.165 formasi, 3.187 kursi, 22.093 submit, 9 formasi tanpa submit. Baris lengkap tersedia di halaman Rincian Formasi (`dashboard/sebaran.html?instansi=kemendikdasmen`) dalam `dashboard/data/sebaran-kemendikdasmen.js`; tautan nama instansi di panel "Submit per kebutuhan instansi" halaman Ringkasan membuka halaman ini. Panel ringkas lama di Ringkasan dihapus. Catatan kontekstual tetap tampil di halaman Analisis saat instansi Kemendikdasmen dianalisis. Kolom dan filter prodi diambil dari snapshot formasi BKN 8 Des 2026: 97 baris guru tidak mencantumkan prodi, dan baris kembar (jabatan, penempatan, serta jumlah sama) dipasangkan satu per satu dengan formasi berbeda prodi secara berurutan karena PDF tidak memisahkan submit per prodi. Total kursi per prodi sudah dicek sama dengan `data/formasi.js`.

Data per formasi Badan Gizi Nasional berasal dari PDF "13 DESEMBER BGN.pdf" yang disimpan sebagai `02_data_mentah/2026_bgn_2026-12-13.pdf`. Agregat dashboard (`dashboard/data/bgn.js`) dibuat dengan `python 01_script/bgn_sebaran.py` dari root proyek; uji parser dengan `python -m pytest 01_script/test_bgn.py`. Formatif: 509 baris rilis, 1.618 kursi, 21.660 submit, 0 baris tanpa submit. Rilis BKN 13 Des menggabungkan jenis formasi per jabatan dan unit: 509 baris cocok dengan 552 baris formasi BGN di snapshot 8 Des untuk total 1.618 kursi yang sama. Total submit 21.660 sama dengan snapshot instansi BKN 13 Des 15.00 (21.660); snapshot 15 Des 15.00 sudah mencatat 29.634 submit, jadi jangan mencampur angka 13 Des dengan agregat 15 Des. Baris lengkap tersedia di halaman Rincian Formasi (`dashboard/sebaran.html?instansi=bgn`) dalam `dashboard/data/sebaran-bgn.js`; tautan nama instansi di panel "Submit per kebutuhan instansi" halaman Ringkasan membuka halaman ini. Panel ringkas lama di Ringkasan dihapus. Catatan kontekstual tetap tampil di halaman Analisis saat instansi BGN dianalisis. Kolom dan filter prodi diambil dari snapshot formasi BKN 8 Des 2026 dan digabung per jabatan serta unit, sesuai penggabungan jenis formasi pada rilis 13 Des; total kursi per prodi sudah dicek sama dengan `data/formasi.js`.

Agregat survei mandiri pelamar BPS berasal dari `02_data_mentah/2026_survei_bps_responses.xlsx` (sheet `Form Responses 1`, 1.198 respons, 2-14 Desember 2026 08.06). Bundle `dashboard/data/survei.js` dibuat dengan `python 01_script/ekspor_survei_bps.py`; hanya agregat tanpa inisial atau baris mentah. Sampel bersifat sukarela (self-selected), hanya dua formasi BPS, dan tidak memuat skor SKD atau status seleksi, sehingga tidak bisa dipakai memprediksi cutoff atau peluang. Tampil sebagai catatan di panel "Aktivitas pada instansi" halaman Analisis ketika instansinya BPS.

Kolom "Proyeksi 21 Des" dan "Proyeksi Keketatan 21 Des" pada tabel tren memakai metode drift (random walk with drift, metode ramalan baku untuk deret kumulatif), bukan angka BKN: angka 15 Des ditambah laju rata-rata sejak 1 Des (95.415 pelamar/hari) dikali sisa 6,4 hari sampai 21 Des 23.59, sehingga proyeksi nasional 2.261.687 pelamar (selang 95% 1.796.292–2.727.081). Asumsi tenggat: seluruh pelamar yang memilih menyelesaikan submit sebelum penutupan, jadi pelamar = submit di 21 Des dan keketatan pelamar/kursi sama dengan submit/kursi. Asumsi itu tidak diverifikasi terhadap BKN; tanpa asumsi tersebut, metode drift pada seri submit sendiri menghasilkan 1.219.093 (selang 861.931–1.639.988), dan submit final berada di antara kedua angka itu. Selang 95% dihitung dari galat ramalan satu langkah dengan rumus Var = s²(h + h²/(n-1)) dan t(0,975; n-2); batas bawahnya dikunci di angka 15 Des untuk seri pelamar karena kumulatif tidak menurun. Keketatan = proyeksi dibagi kebutuhan snapshot 8 Des. Uji satu langkah memberi MAPE 3,1% (pelamar) dan 7,3% (submit) untuk metode drift; pembanding lain kalah, yaitu regresi linear 3,7%, mixed model 3,8%, Holt 5,3%, random forest 20,0%, dan gradient boosting 43,4% pada seri pelamar, karena model berbasis pohon tidak bisa mengekstrapolasi di luar rentang data latih. Metode ini mengasumsikan laju rata-rata bertahan; lonjakan akhir bisa melewati batas atas selang. Pelamar memilih sudah mencakup yang submit. Jangan menampilkannya sebagai angka resmi atau peluang lolos.

Panel "Submit per kebutuhan instansi" dan nama instansi di tabel tren tidak lagi memuat rincian inline. Keduanya bertaut ke `dashboard/instansi.html?nama=<instansi>` yang memuat `data/formasi.js` (16,9 MB) sebagai script statis. Akibatnya `index.html` tidak lagi mengunduh berkas formasi sama sekali, sedangkan halaman instansi selalu mengunduhnya. Jangan menambahkan `formasi.js` sebagai script statis di `index.html`.

## Halaman proyeksi per instansi

`dashboard/instansi.html` memuat baris formasi (jabatan, penempatan, jenjang), kursi, penimbang, proyeksi 21 Des, dan proyeksi keketatan per baris. Sumbernya `data/formasi.js` snapshot 8 Des; baris digabung per (jabatan, penempatan) sehingga 28.683 baris menjadi 25.958 penempatan. Proyeksi instansi dibagi ke baris memakai pangsa:

- BGN dan Kemendikdasmen memakai pangsa submit per formasi 13 Des (`data/sebaran-bgn.js`, `data/sebaran-kemendikdasmen.js`) yang digabung ke kunci (jabatan, penempatan). Cakupan kunci 509/509 dan 1.032/1.032; tidak ada baris yang jatuh ke pangsa kursi.
- 21 instansi lain memakai pangsa kursi karena snapshot sscasn tidak memuat submit per formasi. Ini alokasi, bukan ramalan formasi: penimbang 1,00× untuk semua baris dan keketatan semua baris sama.

Kriteria lulus penimbang berbasis 30 faktor: model per formasi hanya dipakai bila rataan total variasi (jumlah |pangsa model − pangsa aktual|) turun di kedua arah uji silang antarinstansi BGN↔Kemendikdasmen dan korelasi peringkat Spearman tidak turun. Tidak ada model yang lulus. Model wilayah hanya menurunkan total variasi (0,731 vs 0,747 dan 0,981 vs 1,026) tetapi Spearman turun 0,066 di satu arah (0,602 vs 0,668), jadi tidak dipakai. Karena itu bobot dipakai tidak ada untuk faktor per formasi; halaman mencantumkan bobot usulan sebagai penilaian, bukan estimasi. Koefisien Poisson tanpa regularisasi meledak karena kolinearitas (VIF maksimum 2,6 dengan jenjang 50,3 dan gaji −10,5), sehingga estimasi 30 faktor tidak bisa dipertanggungjawabkan dari 1.541 baris kalibrasi dan satu snapshot.

Asumsi tenggat tetap pelamar = submit di 21 Des, sesuai keputusan pada rilis ini. Item reviewer "proyeksi submit terpisah" tidak dipakai: menampilkan submit hasil drift (1.219.093) di samping pelamar (2.261.687) akan memberi dua angka submit berbeda pada satu situs tanpa dasar mana yang mengikat. Angka pembanding itu tetap dicatat di bagian sebelumnya sebagai batas bawah, bukan ditampilkan sebagai kolom.

Snapshot submit BKN terbaru dipilih otomatis dari `02_data_mentah/2026_submit_bkn_*.json` oleh `data_final.py`; saat ini 15 Desember 2026 15.00 WIB (1.653.481 pelamar, 861.931 submit, 23 instansi). Total snapshot adalah penjumlahan 23 baris transkripsi, bukan angka resmi tercetak.

Ekspor staging dari CSV sumber sudah cocok dengan cakupan bundle: 648.153 peserta, 18.022 formasi, 32 dokumen, dan 37.396 baris SKB. Histogram P/L cocok dengan jumlah nilai SKD P/L; daftar ekstrem hanya berisi skor dan TWK/TIU/TKP tanpa nomor peserta. Sebelum publikasi berikutnya, tetap bandingkan hitungan ini setelah regenerasi.
