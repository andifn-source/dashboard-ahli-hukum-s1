# Dashboard Ahli Hukum S1 — Versi 2 (Siap Vercel & Klik 2x Lokal)

Struktur file **100% datar (tanpa subfolder)** sehingga anti-gagal saat di-upload lewat web GitHub maupun dibuka langsung dengan klik 2x `index.html`.

## Daftar File (9 File Utama)
- `index.html` — Halaman utama dashboard (PWA)
- `database-hukum.js` — 5.423 entri basis data hukum
- `app.js` — Logika pencarian, filter, grafik, bookmark, ekspor CSV, dan PWA
- `manifest.json` — Konfigurasi aplikasi PWA (Android/iOS/Desktop)
- `sw.js` — Service Worker untuk mode offline di Vercel
- `vercel.json` — Konfigurasi keamanan & cache Vercel
- `icon-192.png`, `icon-512.png`, `icon.svg` — Ikon aplikasi

## Cara Deploy ke Vercel
1. Ekstrak ZIP ini.
2. Pilih semua file di dalam folder (`Ctrl + A`) lalu upload ke repository GitHub Anda.
3. Import repository di Vercel (`Framework Preset: Other`) lalu klik **Deploy**.
