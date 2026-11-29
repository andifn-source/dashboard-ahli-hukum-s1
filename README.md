# Dashboard Ahli Hukum S1 — Aplikasi Web (PWA) di Vercel

Aplikasi web publik & **Progressive Web App (PWA)** berbasis **5.423 entri** database hukum S1:
- **1.400 Prinsip & Asas Hukum** (Pidana, Keperdataan, Tata Negara)
- **3.025 Kamus Istilah Hukum** (6 bidang spesialis + bahasa asal)
- **478 Sumber Peraturan & Yurisprudensi** (UU, Putusan MK, UU Keperdataan, PERMA, Yurisprudensi)
- **440 Pasal Tafsiran KUHP Baru** (UU No. 1 Tahun 2023)
- **Analisis Perkara & Habits** (25 Komponen Rumus, 15 Checklist Interaktif, 20 Tahap Habits, 10 Legal Thinking Matrix, 10 Habits Wajib)

## Fitur Aplikasi
- **Akses Publik Multi-Pengguna**: Siapa saja bisa mengakses melalui link Vercel; bookmark, checklist, dan catatan analisis tersimpan aman di masing-masing perangkat pengguna (`localStorage`).
- **Installable App (PWA)**: Dapat diinstal langsung ke layar utama Android, iPhone/iPad, maupun Desktop Windows/Mac melalui tombol **Install App** atau menu browser.
- **Mode Offline**: Didukung Service Worker (`sw.js`) yang menyimpan aset & database JSON di cache perangkat.
- **Tombol Bagikan & Ekspor CSV**: Mudah dibagikan ke grup kuliah dan diekspor ke Excel/CSV.

## Cara Deploy ke Vercel (Gratis)
1. Ekstrak folder project ini.
2. Upload seluruh isi folder ke repository **GitHub** baru.
3. Buka [vercel.com](https://vercel.com), login dengan GitHub, klik **Add New → Project**.
4. Pilih repository Anda, biarkan Framework Preset = **Other**, lalu klik **Deploy**.
5. Tunggu ~15 detik hingga tautan `https://nama-project.vercel.app` aktif dan siap dibagikan!

## Menjalankan Secara Lokal
Karena aplikasi memuat `data/database-hukum.json` via `fetch`, jalankan dengan server lokal:
```bash
npx serve .
```
Lalu buka `http://localhost:3000` di browser.
