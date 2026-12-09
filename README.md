# Dashboard lokal formasi CPNS 2026

Mulai dari `index.html`, lalu gunakan navigasi Ringkasan, Cari Formasi, Analisis, dan Sebaran Nilai.

Halaman menggunakan aset CSS/JavaScript bersama dan data pada folder `data/`. Buka berkas HTML langsung atau jalankan server statis lokal.

Halaman Analisis memakai rekonstruksi lulusan per provinsi dan prodi 2013-2026 dari snapshot estimasi terbaru. Nilainya merupakan proksi berkeyakinan rendah, bukan data alumni aktual atau alumni unik. Generator membuat bundle terkompresi di `data/lulusan-riwayat.js`.

Halaman Sebaran Nilai memakai hasil ekstraksi 32 dokumen SKD/SKB pada `06_estimasi/outputs/database_cpns.csv`. Bundle `data/skd.js` dibuat oleh `01_script/export_skd_web.py` dan memuat agregat per instansi, formasi, jabatan, kelompok filter, sampel komponen 20.000 peserta, 37.396 baris SKB, cutoff P/L per formasi, serta penanda file kembar. Nama dan nomor peserta tidak disimpan.

Backend pembaruan berada di `../01_script`; refresh melalui `../perbarui.bat`. Urutan regenerasi data nilai: `python 01_script/extract_meta_cpns.py`, lalu `python 01_script/export_skd_web.py`.

Catatan regenerasi nilai: `data/skd.js` adalah bundle yang sudah disiapkan untuk dashboard. Jangan menimpa bundle tersebut dari CSV estimasi sebelum hasil ekstraksi SKD/SKB dan status kelulusan di sumber diverifikasi kembali; bundle UI memuat rekaman historis lebih lengkap daripada hasil ekspor mentah yang sempat tersedia. Setelah pipeline sumber konsisten, barulah jalankan generator dan bandingkan jumlah baris/kelengkapan sebelum mengganti bundle.


Panel Sebaran Nilai menyediakan penjelajah formasi per instansi: kartu ringkasan SKD/SKB/status dan histogram SKD dibanding agregat nasional pada jabatan, tahun, dan jenis kebutuhan yang sama. Distribusi nasional SKB per jabatan tidak tersedia pada data sumber, sehingga tidak ditaksir. Plot korelasi komponen dihilangkan; distribusi SKD dan SKB ditampilkan terpisah.
