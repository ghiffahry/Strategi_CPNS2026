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

## Yang tidak boleh masuk repo

- `drive-download-20261208T094601Z-1-001/` (PDF sumber).
- `06_estimasi/outputs/database_cpns.json` dan `.csv` (ratusan MB).
- `04_log/`, arsip, dan file Excel hasil build.

Data yang diunggah hanya bundle agregat di `dashboard/data/`, yang tidak memuat nama atau nomor peserta.

## Catatan data sebelum publikasi

Data per formasi Kemendikdasmen berasal dari PDF "Sebaran data CPNS KEMENDIKDASMEN - 13 Des 2026 - Updated" yang disimpan sebagai `02_data_mentah/2026_kemendikdasmen_2026-12-13.pdf`. Agregat dashboard (`dashboard/data/kemendikdasmen.js`) dibuat dengan `python 01_script/kemendikdasmen_sebaran.py` dari root proyek. Sumber ini satu-satunya rincian submit per formasi; instansi lain hanya tersedia agregat. Formatif: 1.165 formasi, 3.187 kursi, 22.093 submit, 9 formasi tanpa submit. Jangan mencampur angka 13 Des ini dengan agregat instansi 11 Des di panel lain.

Ekspor staging dari CSV sumber sudah cocok dengan cakupan bundle: 648.153 peserta, 18.022 formasi, 32 dokumen, dan 37.396 baris SKB. Histogram P/L cocok dengan jumlah nilai SKD P/L; daftar ekstrem hanya berisi skor dan TWK/TIU/TKP tanpa nomor peserta. Sebelum publikasi berikutnya, tetap bandingkan hitungan ini setelah regenerasi.
