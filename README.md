# Dashboard lokal formasi CPNS 2026

Mulai dari `index.html`, lalu gunakan navigasi Ringkasan, Cari Formasi, Analisis, dan Sebaran Nilai.

Halaman menggunakan aset CSS/JavaScript bersama dan data pada folder `data/`. Buka berkas HTML langsung atau jalankan server statis lokal.

Halaman Analisis memakai rekonstruksi lulusan per provinsi dan prodi 2013-2026 dari snapshot estimasi terbaru. Nilainya merupakan proksi berkeyakinan rendah, bukan data alumni aktual atau alumni unik. Generator membuat bundle terkompresi di `data/lulusan-riwayat.js`.

Halaman Sebaran Nilai memakai hasil ekstraksi 32 dokumen SKD/SKB pada `06_estimasi/outputs/database_cpns.csv`. Bundle `data/skd.js` dibuat oleh `01_script/export_skd_web.py` dan memuat agregat per instansi, formasi, jabatan, kelompok filter, 37.396 baris SKB, statistik dan histogram P/L per formasi, tiga skor P/L tertinggi/terendah beserta komponennya, serta penanda file kembar. Nama dan nomor peserta tidak disimpan.

Backend pembaruan berada di `../01_script`; refresh melalui `../perbarui.bat`. Urutan regenerasi data nilai: `python 01_script/extract_meta_cpns.py`, lalu `python 01_script/export_skd_web.py`.

Sebelum mengganti bundle, jalankan generator dan cocokkan jumlah peserta, formasi, cakupan SKD/SKB, serta jumlah bin histogram P/L dengan keluaran sebelumnya. Bundle berisi agregat dan skor komponen teratas/terbawah tanpa identitas peserta.


Panel Sebaran Nilai menyediakan penjelajah formasi per instansi: kartu SKD/SKB/status, statistik TWK/TIU/TKP khusus P/L, dan tabel tiga skor SKD P/L tertinggi serta terendah (tanpa nomor peserta). Histogram membandingkan semua skor formasi, P/L formasi, dan agregat nasional untuk jabatan, tahun, serta jenis kebutuhan yang sama. Distribusi nasional SKB per jabatan tidak tersedia, sehingga tidak ditaksir. Plot korelasi dihilangkan; SKD dan SKB ditampilkan sebagai distribusi terpisah.
