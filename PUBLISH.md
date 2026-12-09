# Publikasi dashboard ke GitHub Pages

Repo proyek ini belum punya `.git` dan `gh` CLI tidak terpasang. Langkah di bawah belum dijalankan.

## Bentuk repo

Publikasikan folder `dashboard/` sebagai repo terpisah. Jangan jadikan repo proyek sebagai sumber Pages: folder ini memuat 32 PDF sumber dan `06_estimasi/outputs` berukuran ratusan MB.

Ukuran `dashboard/` saat ini 47,5 MB. File terbesar `data/skd.js` 24,0 MB; masih di bawah batas 100 MB per file GitHub. GitHub Pages mengirim teks terkompresi, tetapi waktu muat lokal tetap terasa.

Folder ini harus self-contained sebelum push: semua HTML, CSS, JS, bundle data, dan `.nojekyll` sudah di dalam folder. Cek cepat:

```powershell
cd dashboard
Get-ChildItem -Recurse -File | Select-Object FullName
```

Pastikan tidak ada referensi `src`/`href` `../`, skrip CDN, atau permintaan data remote pada file HTML/JS/CSS. Pemeriksaan setelah revisi: sintaks JavaScript dan struktur target tab/elemen halaman lolos pemeriksaan statis. Pratinjau visual browser untuk revisi ini belum terverifikasi; lakukan uji desktop, tablet, mobile, filter, dan pemilihan formasi sebelum publikasi.

## Langkah

1. Buat repo kosong di GitHub, misalnya `strategic-pns2026`.
2. Dari folder `dashboard/`:

```powershell
git init
git add .
git commit -m "Dashboard formasi dan sebaran nilai CPNS"
git branch -M main
git remote add origin https://github.com/<akun>/<repo>.git
git push -u origin main
```

Sertakan file `.nojekyll` (sudah ada di folder). Langkah ini belum dijalankan.

3. GitHub > Settings > Pages > Source: Deploy from a branch > Branch `main`, folder `/ (root)`.
4. Buka `https://<akun>.github.io/<repo>/skd.html` dan uji filter, tab, serta pencarian formasi.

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

Jangan regenerasi `data/skd.js` langsung dari CSV estimasi tanpa pemeriksaan jumlah baris dan cakupan SKD/SKB/status. Bundle dashboard yang ada memuat data historis lebih lengkap daripada keluaran ekspor mentah yang sempat diperiksa. Validasi sumber dan hasil generator terlebih dahulu agar publikasi tidak mengganti data lengkap dengan hasil parsial.
