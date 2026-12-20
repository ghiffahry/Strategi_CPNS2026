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

Pastikan tidak ada referensi `src`/`href` `../`, skrip CDN, atau permintaan data remote pada file HTML/JS/CSS. Pemeriksaan setelah revisi estimasi final laju H-1 (20 Des 2026): `python -m pytest 01_script` 35 lolos, `node tools/verifikasi.mjs` semua pemeriksaan lolos, sintaks JavaScript lolos, dan pratinjau browser (desktop 1280, tablet 820, mobile 390) untuk Ringkasan, Cari Formasi, Analisis, halaman instansi Kemdiktisaintek/Kementan, dan Rincian Formasi Kemdiktisaintek/BGN/Kemendikdasmen 70 cek 0 gagal tanpa error konsol, permintaan eksternal, maupun overflow horizontal.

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

Kolom "Estimasi final 21 Des" dan "Keketatan estimasi final 21 Des" pada tabel tren memakai laju H-1 (slope dua titik terakhir, 19 Des 12.30 ke 20 Des 12.30), bukan angka BKN dan bukan drift rata-rata: angka 20 Des ditambah laju H-1 (367.018 pelamar/hari; submit 417.745/hari) dikali sisa 1,48 hari sampai 21 Des 23.59, sehingga estimasi final nasional 3.430.891 pelamar (selang 95% 2.888.265–5.219.164) dan 2.727.166 submit (selang 2.109.542–5.096.387). Dua skenario pembanding tetap dihitung dan ditampilkan di tabel/kpi: rata-rata (drift seluruh seri: pelamar 3.088.718, selang 2.888.265–3.525.866; submit 2.267.676, selang 2.109.542–2.814.617) dan diam (nilai snapshot terakhir: 2.888.265 pelamar, 2.109.542 submit). Submit tidak ditampilkan sebagai titik pelamar = submit. Rentang submit memakai batas bawah estimasi seri submit sendiri 2.109.542 sebagai batas bawah dan batas atas estimasi pelamar 5.219.164 sebagai batas atas, karena submit tidak bisa melebihi pelamar. Selang 95% dihitung dari galat ramalan satu langkah dengan rumus Var = s²(h + h²/(n-1)) dan t(0,975; n-2); batas bawahnya dikunci di angka 20 Des untuk seri pelamar karena kumulatif tidak menurun. Selang laju H-1 jauh lebih lebar daripada selang drift (batas atas 5,2 juta pelamar) karena residu historis terhadap slope H-1 besar; batas atas itu batas galat, bukan ramalan titik. Keketatan = estimasi dibagi kebutuhan snapshot 8 Des. Uji mundur audit (latih sampai snapshot kedua terakhir, prediksi snapshot terakhir, 23 instansi): MAPE laju H-1 2,3% pelamar dan 4,1% submit; drift 7,3% dan 15,1%; diam 11,6% dan 19,5%; selang 95% laju H-1 mencakup 23/23 instansi pelamar dan submit, sedangkan selang drift 21/23 pelamar dan 15/23 submit. Uji dua langkah (latih sampai 18 Des, prediksi 20 Des): laju H-1 7,0% pelamar dan 16,1% submit, drift 13,9% dan 29,6%, diam 22,4% dan 37,3%; selang drift 6/23 pelamar dan 0/23 submit, selang H-1 23/23. Cakupan 23/23 laju H-1 konsisten dengan selang yang sangat lebar dan bukan bukti presisi titik. Angka pembanding lama (regresi linear 3,7%, mixed model 3,8%, Holt 5,3%, random forest 20,0%, gradient boosting 43,4% pada seri pelamar) berasal dari audit sebelum titik 18 Des dan tidak dihitung ulang, jadi klaim bahwa metode ini mengalahkan semua pembanding tidak dipertahankan di sini. Metode laju H-1 mengasumsikan laju 19→20 Des bertahan sampai penutupan; bila laju melambat atau melonjak, titik dan selang bisa meleset. Pelamar memilih sudah mencakup yang submit. Jangan menampilkannya sebagai angka resmi atau peluang lolos. Audit horizon 2,8 hari (latih sampai 15 Des, prediksi 18 Des) tetap dicatat sebagai peringatan: drift 11,4% pelamar dan 25,2% submit, laju terkini 2,5% dan 10,6%, selang drift hanya mencakup 14/23 pelamar dan 2/23 submit; horizon dekat tenggat membuat ekstrapolasi slope dua titik terakhir makin berisiko.

Panel "Submit per kebutuhan instansi" dan nama instansi di tabel tren tidak lagi memuat rincian inline. Keduanya bertaut ke `dashboard/instansi.html?nama=<instansi>` yang memuat `data/formasi.js` (16,9 MB) sebagai script statis. Akibatnya `index.html` tidak lagi mengunduh berkas formasi sama sekali, sedangkan halaman instansi selalu mengunduhnya. Jangan menambahkan `formasi.js` sebagai script statis di `index.html`.

## Halaman proyeksi per instansi

`dashboard/instansi.html` memuat baris formasi (jabatan, penempatan, jenjang), kursi, estimasi final 21 Des (laju H-1), dan keketatan estimasi final per baris. Sumbernya `data/formasi.js` snapshot 8 Des; baris digabung per (jabatan, penempatan) sehingga 28.683 baris menjadi 25.958 penempatan. Proyeksi instansi dibagi ke baris memakai pangsa:

- BGN dan Kemendikdasmen memakai pangsa submit per formasi 13 Des (`data/sebaran-bgn.js`, `data/sebaran-kemendikdasmen.js`) yang digabung ke kunci (jabatan, penempatan). Cakupan kunci 509/509 dan 1.032/1.032 grup. Formasi dengan submit 0 tidak diberi pangsa 0: sisanya dibagi menurut kursi (diuji di `tools/verifikasi.mjs`).
- Kemdiktisaintek memakai pangsa submit per formasi 18 Des (`data/sebaran-kemdiktisaintek.js`): 7.254 baris digabung menjadi 6.772 grup (jabatan, penempatan) dan semuanya cocok. Berbeda dari BGN/Kemendikdasmen, 2.102 grup ber-submit 0 diberi pangsa 0 karena seluruh 53.503 submit PDF terpetakan ke grup; hanya grup yang tidak ditemukan yang akan mendapat sisa pangsa menurut kursi. Grup berpangsa 0 diproyeksikan 0 dan tidak dipakai sebagai penanda ketiadaan data.
- 20 instansi lain memakai model alokasi ridge (`data/model-alokasi.js`) karena snapshot sscasn tidak memuat submit per formasi. Keketatan berbeda antarformasi menurut gaji, jenjang, keluasan jurusan, ukuran kursi, jenis, dan pulau penempatan. Ini tetap alokasi model, bukan submit teramati: rentang per formasi memakai faktor galat antarinstansi yang lebar (kuantil 10-90% 0,150×-3,553×).

Model alokasi (`tools/kalibrasi-model.mjs`, hasil di `data/model-alokasi.js`): pangsa ∝ kursi × exp(fitur·koefisien), regresi ridge (λ=100) dari log(pangsa aktual/pangsa kursi) pada set (a) submit per formasi 2026 BGN+Kemendikdasmen. Fitur kontinu distandardisasi dalam instansi: log gaji tengah (+0,44), jenjang (+0,38), log jumlah jurusan (+0,12), log kursi relatif (+0,10), pangsa jenis umum (+0,06); pulau relatif Jawa: Sumatera -0,15, Kalimantan -0,06, Sulawesi +0,43, Bali/Nusa/Maluku +0,30, lain -0,05. Audit menemukan dua cacat versi sebelumnya: standarisasi global dan pemetaan wilayah hanya dari nama pulau, serta pemetaan jenjang case-sensitive yang membuat "Profesi" jatuh ke 0; keduanya diperbaiki. Gate lulus: CV 5-fold dalam instansi menurunkan galat median dan TV serta menaikkan Spearman di kedua instansi, dan uji antarinstansi menurunkan galat median di kedua arah. Hasil (baseline pangsa kursi → model): dalam BGN galat median 123,1%→107,6%, TV 1,026→0,803, Spearman 0,364→0,598; dalam Kemendikdasmen 98,1%→31,1%, TV 0,747→0,439, Spearman 0,667→0,907. Antarinstansi: latih Kemendikdasmen→uji BGN galat median 123,1%→47,9% tetapi TV memburuk 1,026→1,380 dan Spearman 0,364→0,424; latih BGN→uji Kemendikdasmen galat median 98,1%→91,1%, TV 0,747→0,715, Spearman 0,667→0,525. Fitur kontinu di-clamp z ke [-4,4]: tanpa clamp, gaji Kepolisian yang nyaris konstan (sd log 0,002) membuat satu formasi berpenimbang 247× dan menelan hampir semua proyeksi instansi itu; dengan clamp rasio maks Kepolisian di bawah 20×. Set 2021-2024 hanya diagnostik (latih 2021→uji 2024: 115,9%→117,1%) karena memakai peserta lolos administrasi, definisi berbeda dari pelamar yang memilih submit. VIF set (a) setelah perbaikan mapping: gaji 1,43, jenjang 2,42, jumlah jurusan 1,81, semuanya di bawah 10. Panel faktor hanya menampilkan faktor model ini dengan koefisien dan tandanya; kolom bobot usulan dihapus. Selang per formasi menggabungkan selang estimasi instansi dengan galat alokasi antarinstansi empiris (kuantil 10–90% rasio pangsa aktual/prediksi: 0,150×-3,553×), sehingga rentang per formasi jauh dan itu memang keadaan datanya. Konsekuensi yang harus dibaca apa adanya: koefisien jenjang positif berarti formasi berjenjang lebih tinggi diprediksi lebih banyak pelamar per kursi, mengikuti data Kemendikdasmen, bukan intuisi ukuran kolam pelamar.

Submit ditampilkan sebagai rentang, bukan titik: batas bawah dari estimasi seri submit sendiri (laju H-1: 2.727.166, selang 2.109.542–5.096.387) dan batas atas dari batas atas estimasi pelamar. Keputusan lama "pelamar = submit" sebagai titik tunggal digantikan keputusan ini; angka estimasi H-1 submit 2.727.166 tetap menjadi dasar batas bawah.

Analisis per pulau dari tiga sumber (submit PDF BGN dan Kemendikdasmen 13 Des, rekap Kemenhut 17 Des 2026 dari PDF resmi casn.kehutanan.go.id): di BGN, median rasio pangsa aktual terhadap pangsa kursi per provinsi mayoritas grup adalah Sulawesi 4,31 dan Bali/Nusa Tenggara/Maluku 3,56, jauh di atas Jawa 0,40 dan Papua 0,42 (basis kursi kecil, 153 dan 115 kursi). Di Kemendikdasmen polanya landai: Sulawesi 0,72 tertinggi, Papua, Jawa, dan Sumatera sama-sama 0,43. Di Kemenhut, proporsi kursi yang berada pada formasi Belum Optimal menurut rekap resmi per satuan kerja dan kategori jabatan (Sumber: Dashboard SSCASN BKN, 17 Desember 2026) adalah Jawa 32,9%, Kalimantan 60,5%, Sumatera 60,6%, Sulawesi 64,9%, Papua 94,3%, Bali/Nusa Tenggara/Maluku 96,0%. Jadi Papua bukan yang paling sepi secara konsisten: pada rekap Kemenhut Jawa yang paling rendah proporsi Belum Optimalnya, sedangkan Papua justru dekat puncak. Halaman instansi Kemenhut memakai daftar itu (`data/optimal-kemenhut.js`, 143 satuan kerja berisi kategori Belum Optimal, seluruhnya cocok dengan segmen unit formasi; satuan kerja ditandai Belum Optimal bila minimal satu unit kerja di bawahnya Belum Optimal; dibangun ulang dengan `01_script/kemenhut_optimal.py` dari `02_data_mentah/2026_kemenhut_rekap_2026-12-17.pdf`) dengan diskon pangsa 0,5 untuk formasi bertanda Belum Optimal lalu dinormalisasi ulang, sama seperti pola penyesuaian daftar minim peminat Polri; faktor 0,5 adalah asumsi dari label kualitatif rekap, bukan angka pelamar terukur. Halaman instansi KKP menampilkan informasi dari Instagram resmi @kkpgoid (16 Des 2026, https://www.instagram.com/p/DhCVvAAgtxR/): 46 formasi CPNS KKP 2026 belum memiliki pelamar di 5 unit organisasi, pendaftaran 29 November–21 Desember 2026. Daftar formasi per jabatan tidak dirilis di tautan itu dan tidak ada di snapshot BKN, jadi informasi ini hanya catatan dan tidak menyesuaikan pangsa; angka 46 belum diverifikasi terhadap data pelamar.

Snapshot submit BKN terbaru dipilih otomatis dari `02_data_mentah/2026_submit_bkn_*.json` oleh `data_final.py`; saat ini 20 Desember 2026 12.30 WIB (2.888.265 pelamar, 2.109.542 submit, 23 instansi). Total snapshot adalah penjumlahan 23 baris transkripsi, bukan angka resmi tercetak. Angka 20 Des sudah dicocokkan ke pemberitaan Detik.com 20 Desember 2026 yang mengutip Instagram resmi BKN @bkngoidofficial: total 2.888.265 pelamar dan 2.109.542 submit cocok, dan 12 baris instansi yang disebut (10 terendah: BIN 8.525/3.398, Kemlu 11.569/7.496, Kejaksaan 14.332/10.102, Polri 22.418/13.880, BSSN 25.083/8.943, Kemendukbangga/BKKN 36.813/27.913, Kemenag 48.461/39.710, Kemenkeu 66.842/49.301, BPK 67.984/46.383, Kemenkes 71.489/53.496; dua tertinggi submit: Kemenhut 330.405, Imipas 274.343) cocok semua. Transkripsi gambar belum diarsipkan di disk dan belum dicocokkan langsung ke unggahan Instagram atau halaman resmi BKN. Jam tutup pendaftaran 21 Desember 2026 23.59 WIB mengikuti postingan Instagram BKN dan pemberitaan media (mis. Radar Solo, 17 Des 2026).

Rencana pasca-penutupan 21 Des 2026 23.59 WIB: ambil snapshot final lewat jalur yang sama (`02_data_mentah/2026_submit_bkn_2026-12-21_*.json`), jalankan ulang `web_lokal.bangun()`, lalu bandingkan angka final pelamar dan submit terhadap estimasi final laju H-1 serta dua skenario pembanding (rata-rata, diam) dan cakupan selang 95% di 23 instansi. Catat hasilnya di bagian ini. Label sudah diganti dari "Proyeksi 21 Des" menjadi "Estimasi final 21 Des (laju H-1)" di Ringkasan, halaman instansi, Cari Formasi, dan header CSV; hitung mundur tetap mengarah ke 21 Desember 2026 karena itu jam penutupan. Setelah angka final ada, putuskan apakah estimasi diganti angka final atau target digeser.

Ekspor staging dari CSV sumber sudah cocok dengan cakupan bundle: 648.153 peserta, 18.022 formasi, 32 dokumen, dan 37.396 baris SKB. Histogram P/L cocok dengan jumlah nilai SKD P/L; daftar ekstrem hanya berisi skor dan TWK/TIU/TKP tanpa nomor peserta. Sebelum publikasi berikutnya, tetap bandingkan hitungan ini setelah regenerasi.
