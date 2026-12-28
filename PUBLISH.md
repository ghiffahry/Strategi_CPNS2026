# Publikasi dashboard ke GitHub Pages

Repo: https://github.com/ghiffahry/Strategi_CPNS2026 (branch `main`, folder `dashboard/` sebagai root). GitHub Pages aktif di https://ghiffahry.github.io/Strategi_CPNS2026/.

## Bentuk repo

Folder `dashboard/` adalah repo terpisah. Jangan jadikan repo proyek sebagai sumber Pages: folder ini memuat 32 PDF sumber dan `06_estimasi/outputs` berukuran ratusan MB.

Ukuran `dashboard/` saat ini sekitar 59 MB. File terbesar `data/skd.js` 33 MB; masih di bawah batas 100 MB per file GitHub. GitHub Pages mengirim teks terkompresi, tetapi waktu muat lokal tetap terasa.

Folder ini harus self-contained sebelum push: semua HTML, CSS, JS, bundle data, dan `.nojekyll` sudah di dalam folder. Cek cepat:

```powershell
cd dashboard
Get-ChildItem -Recurse -File | Select-Object FullName
```

Pastikan tidak ada referensi `src`/`href` `../`, skrip CDN, atau permintaan data remote pada file HTML/JS/CSS. Pemeriksaan setelah pembaruan snapshot BKN 27 Des 2026 08.30 WIB dan kolom pelamar rumor RADAR untuk KKP: `python -m pytest 01_script` 40 lolos, `node tools/verifikasi.mjs` semua pemeriksaan lolos, sintaks JavaScript lolos, dan pratinjau browser (desktop 1280, tablet 820, mobile 390) untuk Ringkasan, Cari Formasi, Analisis, halaman instansi Kemdiktisaintek/Kementan/KKP (termasuk data resmi penutupan KKP 28 Des dan TMS), dan Rincian Formasi Kemdiktisaintek/BGN/Kemendikdasmen 87 cek 0 gagal tanpa error konsol, permintaan eksternal, maupun overflow horizontal.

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

Data per formasi Kemendikdasmen berasal dari PDF "Sebaran data CPNS KEMENDIKDASMEN - 13 Des 2026 - Updated" yang disimpan sebagai `02_data_mentah/2026_kemendikdasmen_2026-12-13.pdf`. Agregat dashboard (`dashboard/data/kemendikdasmen.js`) dibuat dengan `python 01_script/kemendikdasmen_sebaran.py` dari root proyek. Rilis ini, rilis BGN, dan PDF Kemdiktisaintek 18 Des adalah tiga sumber rincian submit per formasi; Kementerian Pertanian hanya tersedia per jabatan (PDF 19 Des) dan instansi lain hanya tersedia agregat. Formatif: 1.165 formasi, 3.187 kursi, 22.093 submit, 9 formasi tanpa submit. Baris lengkap tersedia di halaman Rincian Formasi (`dashboard/sebaran.html?instansi=kemendikdasmen`) dalam `dashboard/data/sebaran-kemendikdasmen.js`; tautan nama instansi di panel "Submit per kebutuhan instansi" halaman Ringkasan membuka halaman ini. Panel ringkas lama di Ringkasan dihapus. Catatan kontekstual tetap tampil di halaman Analisis saat instansi Kemendikdasmen dianalisis. Kolom dan filter prodi diambil dari snapshot formasi BKN 8 Des 2026: 97 baris guru tidak mencantumkan prodi, dan baris kembar (jabatan, penempatan, serta jumlah sama) dipasangkan satu per satu dengan formasi berbeda prodi secara berurutan karena PDF tidak memisahkan submit per prodi. Total kursi per prodi sudah dicek sama dengan `data/formasi.js`.

Data per formasi Badan Gizi Nasional berasal dari PDF "13 DESEMBER BGN.pdf" yang disimpan sebagai `02_data_mentah/2026_bgn_2026-12-13.pdf`. Agregat dashboard (`dashboard/data/bgn.js`) dibuat dengan `python 01_script/bgn_sebaran.py` dari root proyek; uji parser dengan `python -m pytest 01_script/test_bgn.py`. Formatif: 509 baris rilis, 1.618 kursi, 21.660 submit, 0 baris tanpa submit. Rilis BKN 13 Des menggabungkan jenis formasi per jabatan dan unit: 509 baris cocok dengan 552 baris formasi BGN di snapshot 8 Des untuk total 1.618 kursi yang sama. Total submit 21.660 sama dengan snapshot instansi BKN 13 Des 15.00 (21.660); snapshot 15 Des 15.00 sudah mencatat 29.634 submit, jadi jangan mencampur angka 13 Des dengan agregat 15 Des. Baris lengkap tersedia di halaman Rincian Formasi (`dashboard/sebaran.html?instansi=bgn`) dalam `dashboard/data/sebaran-bgn.js`; tautan nama instansi di panel "Submit per kebutuhan instansi" halaman Ringkasan membuka halaman ini. Panel ringkas lama di Ringkasan dihapus. Catatan kontekstual tetap tampil di halaman Analisis saat instansi BGN dianalisis. Kolom dan filter prodi diambil dari snapshot formasi BKN 8 Des 2026 dan digabung per jabatan serta unit, sesuai penggabungan jenis formasi pada rilis 13 Des; total kursi per prodi sudah dicek sama dengan `data/formasi.js`.

Statistik pelamar Kementerian Pertanian berasal dari PDF "STATISTIK PELAMAR CPNS KEMENTERIAN PERTANIAN / Per 19 Desember 2026" yang disimpan sebagai `02_data_mentah/2026_kementan_2026-12-19.pdf`. Agregat dashboard (`dashboard/data/kementan.js`) dibuat dengan `python 01_script/kementan_sebaran.py` dari root proyek; uji parser `python -m pytest 01_script/test_kementan.py`. PDF memuat 73 jabatan, 2.364 formasi (sama dengan kursi Kementan di snapshot formasi 8 Des), dan 103.510 submit. Snapshot BKN 19 Des 12.30 sudah mencatat Kementan 152.017 pelamar dan 106.164 submit, jadi PDF diambil lebih pagi pada 19 Des (jam pengambilan tidak tercantum). PDF hanya memuat rincian per jabatan tanpa unit, lokasi, atau jalur, sehingga tidak dipakai mengalokasikan submit per formasi; angkanya tampil sebagai catatan di halaman instansi dan Analisis.

Data per formasi Kemdiktisaintek berasal dari PDF "Data pelamar CPNS 2026 - Kemdiktisaintek (update 18 Desember 2026)" yang disimpan sebagai `02_data_mentah/2026_kemdiktisaintek_2026-12-18.pdf` (247 halaman, dibuat 19 Des 2026 20.09 WIB). Builder `python 01_script/kemdiktisaintek_sebaran.py`, uji `python -m pytest 01_script/test_kemdiktisaintek.py`. PDF memuat 7.254 baris formasi, 10.456 kursi, dan kolom "Pelamar" berjumlah 53.503 yang diperlakukan sebagai submit (bukan angka pelamar BKN): nilainya dekat submit BKN 18 Des 09.00 (53.400), jauh dari pelamar BKN 18 Des 09.00 (91.971), dan di bawah submit BKN 19 Des 12.30 (76.250). Ada 2.437 baris ber-submit 0 dan 166 baris tanpa prodi. Prodi diambil dari snapshot formasi BKN 8 Des dengan mencocokkan (jabatan, kode, lokasi, jalur) 7.254/7.254; kebutuhan per baris PDF berbeda dari snapshot 8 Des pada 361 baris (+243/-243) tetapi cocok penuh pada 5.734 grup (jabatan, lokasi, jalur) dan 118 jabatan. Agregat `dashboard/data/kemdiktisaintek.js`, baris lengkap `dashboard/data/sebaran-kemdiktisaintek.js`; halaman Rincian Formasi (`dashboard/sebaran.html?instansi=kemdiktisaintek`). Catatan kontekstual tampil di halaman Analisis saat instansi Kemdiktisaintek dianalisis, dan tautan nama instansi di Ringkasan membuka halaman Rincian Formasi.

Agregat survei mandiri pelamar BPS berasal dari `02_data_mentah/2026_survei_bps_responses.xlsx` (sheet `Form Responses 1`, 1.198 respons, 2-14 Desember 2026 08.06). Bundle `dashboard/data/survei.js` dibuat dengan `python 01_script/ekspor_survei_bps.py`; hanya agregat tanpa inisial atau baris mentah. Sampel bersifat sukarela (self-selected), hanya dua formasi BPS, dan tidak memuat skor SKD atau status seleksi, sehingga tidak bisa dipakai memprediksi cutoff atau peluang. Tampil sebagai catatan di panel "Aktivitas pada instansi" halaman Analisis ketika instansinya BPS.

Proyeksi final 27 Des (laju H-1, selang prediksi 68% lokal, dan tiga skenario) sudah dihapus dari dashboard pada 28 Des 2026. Tabel tren Ringkasan dan halaman instansi hanya memakai angka teramati snapshot BKN 27 Des 2026 08.30 WIB (3.756.237 pelamar, 3.365.170 submit); KKP memakai data resmi 28 Des 2026 (119.052 pelamar, 113.856 submit). Keketatan = angka teramati dibagi kebutuhan snapshot formasi 8 Des. Tidak ada estimasi penutupan 27 Des 23.59 karena snapshot final BKN belum tersedia; angka teramati bukan angka penutupan.

Panel "Submit per kebutuhan instansi" dan nama instansi di tabel tren tidak lagi memuat rincian inline. Keduanya bertaut ke `dashboard/instansi.html?nama=<instansi>` yang memuat `data/formasi.js` (16,9 MB) sebagai script statis. Akibatnya `index.html` tidak lagi mengunduh berkas formasi sama sekali, sedangkan halaman instansi selalu mengunduhnya. Jangan menambahkan `formasi.js` sebagai script statis di `index.html`.

## Halaman rincian per instansi

`dashboard/instansi.html` memuat baris formasi (jabatan, penempatan, jenjang), kursi, alokasi pelamar, dan keketatan per baris. Sumbernya `data/formasi.js` snapshot 8 Des; baris digabung per (jabatan, penempatan) sehingga 28.683 baris menjadi 25.958 penempatan. Total pelamar instansi yang dialokasikan adalah angka teramati BKN 27 Des 08.30 (KKP: total pelamar resmi 28 Des 2026), dibagi ke baris memakai pangsa:

- BGN dan Kemendikdasmen memakai pangsa submit per formasi 13 Des (`data/sebaran-bgn.js`, `data/sebaran-kemendikdasmen.js`) yang digabung ke kunci (jabatan, penempatan). Cakupan kunci 509/509 dan 1.032/1.032 grup. Formasi dengan submit 0 tidak diberi pangsa 0: sisanya dibagi menurut kursi (diuji di `tools/verifikasi.mjs`).
- Kemdiktisaintek memakai pangsa submit per formasi 18 Des (`data/sebaran-kemdiktisaintek.js`): 7.254 baris digabung menjadi 6.772 grup (jabatan, penempatan) dan semuanya cocok. Berbeda dari BGN/Kemendikdasmen, 2.102 grup ber-submit 0 diberi pangsa 0 karena seluruh 53.503 submit PDF terpetakan ke grup; hanya grup yang tidak ditemukan yang akan mendapat sisa pangsa menurut kursi. Grup berpangsa 0 dialokasikan 0 dan tidak dipakai sebagai penanda ketiadaan data.
- KKP memakai pangsa pelamar per formasi dari rumor RADAR (`data/sebaran-kkp.js`, dibuat `01_script/kkp_radar.py` dari `02_data_mentah/2026_kkp_radar_2026-12-21.xlsx`): 606 baris digabung menjadi 588 grup (jabatan, penempatan) dan semuanya cocok; 19 grup berpelamar 0 diberi pangsa 0. Total pelamar RADAR 63.957 setelah koreksi (10 baris pertama tercatat dalam ribuan, 7.133 berarti 7.133 pelamar, dikoreksi sesuai kolom Rasio; sebelum koreksi 41.048,931) berada di bawah pelamar resmi KKP 28 Des 2026 (119.052, submit 113.856), jadi angka kolom hanya dipakai untuk pangsa relatif per formasi. Total pelamar KKP yang dialokasikan ke formasi adalah total resmi 28 Des 2026 (119.052), bukan total RADAR. RADAR bukan rilis resmi BKN/KKP dan tidak bertanggal. Data resmi penutupan KKP 28 Des 2026 (119.052 pelamar, 113.856 submit, 5.196 belum submit, 96.920 memenuhi syarat, 6.006 TMS, 10.930 belum diverifikasi, verifikasi berkas masih berlangsung; sumber sdmao.kkp.go.id via tangkapan layar WhatsApp 28 Des 2026 14.08, file `02_data_mentah/2026_kkp_resmi_2026-12-28.{json,sumber.md,jpeg}`) dibundel `kkp_radar.py` di kunci `resmi` pada `data/sebaran-kkp.js`. Halaman instansi KKP menampilkannya di copy, KPI (menggantikan KPI BKN untuk KKP), dan catatan; angka resmi ini belum dicocokkan ke unggahan asli.
- 19 instansi lain memakai model alokasi ridge (`data/model-alokasi.js`) karena snapshot sscasn tidak memuat submit per formasi. Keketatan berbeda antarformasi menurut gaji, jenjang, keluasan jurusan, ukuran kursi, jenis, dan pulau penempatan. Ini tetap alokasi model, bukan submit teramati.

Model alokasi (`tools/kalibrasi-model.mjs`, hasil di `data/model-alokasi.js`): pangsa ∝ kursi × exp(fitur·koefisien), regresi ridge (λ=100) dari log(pangsa aktual/pangsa kursi) pada set (a) submit per formasi 2026 BGN+Kemendikdasmen. Fitur kontinu distandardisasi dalam instansi: log gaji tengah (+0,44), jenjang (+0,38), log jumlah jurusan (+0,12), log kursi relatif (+0,10), pangsa jenis umum (+0,06); pulau relatif Jawa: Sumatera -0,15, Kalimantan -0,06, Sulawesi +0,43, Bali/Nusa/Maluku +0,30, lain -0,05. Audit menemukan dua cacat versi sebelumnya: standarisasi global dan pemetaan wilayah hanya dari nama pulau, serta pemetaan jenjang case-sensitive yang membuat "Profesi" jatuh ke 0; keduanya diperbaiki. Gate lulus: CV 5-fold dalam instansi menurunkan galat median dan TV serta menaikkan Spearman di kedua instansi, dan uji antarinstansi menurunkan galat median di kedua arah. Hasil (baseline pangsa kursi → model): dalam BGN galat median 123,1%→107,6%, TV 1,026→0,803, Spearman 0,364→0,598; dalam Kemendikdasmen 98,1%→31,1%, TV 0,747→0,439, Spearman 0,667→0,907. Antarinstansi: latih Kemendikdasmen→uji BGN galat median 123,1%→47,9% tetapi TV memburuk 1,026→1,380 dan Spearman 0,364→0,424; latih BGN→uji Kemendikdasmen galat median 98,1%→91,1%, TV 0,747→0,715, Spearman 0,667→0,525. Fitur kontinu di-clamp z ke [-4,4]: tanpa clamp, gaji Kepolisian yang nyaris konstan (sd log 0,002) membuat satu formasi berpenimbang 247× dan menelan hampir semua alokasi instansi itu; dengan clamp rasio maks Kepolisian di bawah 20×. Set 2021-2024 hanya diagnostik (latih 2021→uji 2024: 115,9%→117,1%) karena memakai peserta lolos administrasi, definisi berbeda dari pelamar yang memilih submit. VIF set (a) setelah perbaikan mapping: gaji 1,43, jenjang 2,42, jumlah jurusan 1,81, semuanya di bawah 10. Panel faktor hanya menampilkan faktor model ini dengan koefisien dan tandanya; kolom bobot usulan dihapus. Konsekuensi yang harus dibaca apa adanya: koefisien jenjang positif berarti formasi berjenjang lebih tinggi diprediksi lebih banyak pelamar per kursi, mengikuti data Kemendikdasmen, bukan intuisi ukuran kolam pelamar.


Analisis per pulau dari tiga sumber (submit PDF BGN dan Kemendikdasmen 13 Des, rekap Kemenhut 17 Des 2026 dari PDF resmi casn.kehutanan.go.id): di BGN, median rasio pangsa aktual terhadap pangsa kursi per provinsi mayoritas grup adalah Sulawesi 4,31 dan Bali/Nusa Tenggara/Maluku 3,56, jauh di atas Jawa 0,40 dan Papua 0,42 (basis kursi kecil, 153 dan 115 kursi). Di Kemendikdasmen polanya landai: Sulawesi 0,72 tertinggi, Papua, Jawa, dan Sumatera sama-sama 0,43. Di Kemenhut, proporsi kursi yang berada pada formasi Belum Optimal menurut rekap resmi per satuan kerja dan kategori jabatan (Sumber: Dashboard SSCASN BKN, 17 Desember 2026) adalah Jawa 32,9%, Kalimantan 60,5%, Sumatera 60,6%, Sulawesi 64,9%, Papua 94,3%, Bali/Nusa Tenggara/Maluku 96,0%. Jadi Papua bukan yang paling sepi secara konsisten: pada rekap Kemenhut Jawa yang paling rendah proporsi Belum Optimalnya, sedangkan Papua justru dekat puncak. Halaman instansi Kemenhut memakai daftar itu (`data/optimal-kemenhut.js`, 143 satuan kerja berisi kategori Belum Optimal, seluruhnya cocok dengan segmen unit formasi; satuan kerja ditandai Belum Optimal bila minimal satu unit kerja di bawahnya Belum Optimal; dibangun ulang dengan `01_script/kemenhut_optimal.py` dari `02_data_mentah/2026_kemenhut_rekap_2026-12-17.pdf`) dengan diskon pangsa 0,5 untuk formasi bertanda Belum Optimal lalu dinormalisasi ulang, sama seperti pola penyesuaian daftar minim peminat Polri; faktor 0,5 adalah asumsi dari label kualitatif rekap, bukan angka pelamar terukur. Halaman instansi KKP memakai rumor RADAR (`data/sebaran-kkp.js`) untuk kolom pelamar per formasi: 606 baris, 588 grup (jabatan, penempatan), semuanya cocok dengan snapshot formasi 8 Des; total 63.957 pelamar setelah koreksi 10 baris pertama yang tercatat dalam ribuan (7.133 berarti 7.133 pelamar) sesuai kolom Rasio; sebelum koreksi 41.048,931, tetap di bawah pelamar resmi BKN 24 Des 13.15 WIB (108.118), jadi angka kolom hanya dipakai untuk pangsa relatif per formasi. RADAR mencatat 20 baris pelamar 0 (19 grup), sedangkan Instagram resmi @kkpgoid (16 Des 2026, https://www.instagram.com/p/DhCVvAAgtxR/) menyebut 46 formasi CPNS KKP 2026 belum memiliki pelamar di 5 unit organisasi, pendaftaran 29 November–21 Desember 2026 (sebelum perpanjangan ke 27 Desember 2026). Daftar 46 formasi per jabatan tidak dirilis di tautan itu, jadi selisih 20 vs 46 belum direkonsiliasi dan angka 46 tidak dipakai menyesuaikan pangsa.

Snapshot submit BKN terbaru dipilih otomatis dari `02_data_mentah/2026_submit_bkn_*.json` oleh `data_final.py`; saat ini 27 Desember 2026 08.30 WIB (3.756.237 pelamar, 3.365.170 submit, 23 instansi). Total snapshot adalah penjumlahan 23 baris transkripsi, bukan angka resmi tercetak. Snapshot 27 Des 08.30 ditranskrip dari tangkapan layar unggahan BKN @bkngoidofficial yang dikirim pengguna (caption "Tinggal menghitung jam aja nih. Cek lagi akunmu, pastikan sudah submit ya!..."); transkrip, catatan sumber, dan salinan gambar ada di `02_data_mentah/2026_submit_bkn_2026-12-27_0830.{json,sumber.md,jpeg}`, belum dicocokkan ke unggahan asli dan URL postingan belum dicatat. Tidak ada snapshot 26 Des 2026 di folder data. Snapshot 25 Des 10.30 (3.572.901 pelamar, 3.120.545 submit) juga ditranskrip dari tangkapan layar pengguna dan belum dicocokkan ke unggahan asli (file `02_data_mentah/2026_submit_bkn_2026-12-25_1030.{json,sumber.md,jpeg}`). Snapshot 24 Des 13.15 (3.523.588 pelamar, 3.064.348 submit) juga ditranskrip dari tangkapan layar pengguna dan belum dicocokkan ke unggahan asli (file `02_data_mentah/2026_submit_bkn_2026-12-24_1315.{json,sumber.md,jpeg}`). Snapshot 23 Des 17.00 (3.478.731 pelamar, 3.015.375 submit) juga ditranskrip dari tangkapan layar pengguna dan belum dicocokkan ke unggahan asli (file `02_data_mentah/2026_submit_bkn_2026-12-23_1700.{json,sumber.md,jpeg}`). Snapshot 22 Des 10.00 (3.381.119 pelamar, 2.912.936 submit) sudah dicek terhadap gambar sumber (hash SHA-256 identik dengan `02_data_mentah/2026_submit_bkn_2026-12-22_1000.jpeg`, 23 baris cocok), tetapi belum dicocokkan ke unggahan asli dan URL postingan belum dicatat. Snapshot 21 Des 08.00 (3.217.145 pelamar, 2.577.727 submit) belum dicocokkan ke pemberitaan. Angka 20 Des 12.30 (2.888.265 pelamar, 2.109.542 submit) sudah dicocokkan ke pemberitaan Detik.com 20 Desember 2026 yang mengutip Instagram resmi BKN @bkngoidofficial, dan 12 baris instansi yang disebut cocok semua; angka 19 Des (2.521.247 pelamar, 1.691.797 submit) juga cocok dengan Tribunnews dan Liputan6 19 Desember 2026. Perpanjangan sampai 27 Desember 2026 dicatat dari caption unggahan BKN 22 Des 2026 dan ditegaskan lagi di caption 24 Des 2026 (catatan pengguna; caption 27 Des menyebut hitungan jam tersisa; jam tutup 23.59 WIB mengikuti batas sebelumnya dan belum dikonfirmasi eksplisit).

Rencana pasca-penutupan 27 Des 2026 23.59 WIB: snapshot final BKN 27 Des 23.59 belum tersedia. Setelah ada, ambil lewat jalur yang sama (`02_data_mentah/2026_submit_bkn_2026-12-27_2359.json`, dipilih otomatis oleh `data_final.py`), jalankan ulang `web_lokal.bangun()`, lalu perbarui angka teramati. Proyeksi sudah dihapus, jadi tidak ada klaim penutupan yang perlu dibandingkan. Hitung mundur di Ringkasan masih mengarah ke 27 Desember 2026 (jam 23.59 WIB masih asumsi).

Ekspor staging dari CSV sumber sudah cocok dengan cakupan bundle: 648.153 peserta, 18.022 formasi, 32 dokumen, dan 37.396 baris SKB. Histogram P/L cocok dengan jumlah nilai SKD P/L; daftar ekstrem hanya berisi skor dan TWK/TIU/TKP tanpa nomor peserta. Sebelum publikasi berikutnya, tetap bandingkan hitungan ini setelah regenerasi.
