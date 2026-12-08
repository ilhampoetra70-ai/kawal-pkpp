# Kawal PKPP — Blueprint Arsitektur & Struktur Proyek

Aplikasi belajar terarah, simulasi kasus, alat retensi, dan alat bantu kerja berbasis PWA (*desktop* & *smartphone*) untuk PNS Jabatan Fungsional **Penata Kelola Pengawasan Pemilihan Umum (PKPP)** di Bawaslu.

## Prinsip Inti

1. **Belajar Mendalam Dulu, Baru Drilling:** Setiap unit dimulai dari *Bedah Regulasi* (*Deep Dive*) berbasis hierarki hukum (`UU Pemilu → Perbawaslu → PermenPAN-RB PKPP`) sebelum masuk ke kuis analitis dan simulasi kasus.
2. **Fokus & Minim Distraksi:** Navigasi hanya 4 tab (`Hari Ini`, `Belajar`, `Alat Kerja`, `Progres`). Sesi belajar aktif masuk **Mode Fokus** penuh (tanpa tab bar, XP, streak, maupun timer).
3. **Mesin Terpisah dari Konten (*Data-Driven*):** Seluruh regulasi, kurikulum, soal, kasus, flashcard, dan checklist disimpan sebagai paket data modular. Penambahan lingkup kerja baru (misalnya **PDPB**) atau revisi Perbawaslu dilakukan di lapisan data tanpa merombak kode UI.
4. **Satu Sumber Kebenaran Regulasi (*Single Source of Truth*):** Konten tidak menuliskan bunyi pasal secara lepas, melainkan merujuk `clauseId` pada registri regulasi yang memiliki versi, status berlaku, dan pelacakan dampak (*impact tracking*).
5. **Teks UI Efektif (ASD-STE100-ID):** Antarmuka ringkas, aktif, konsisten istilah, dengan sistem penekanan bacaan terstruktur (*tenggat*, *istilah kunci*, *pengecualian*) dan dua tema nyaman baca (`Kertas` dan `Malam`).

## Peta Dokumen Blueprint

| Dokumen | Isi |
|---|---|
| [docs/01-arsitektur-sistem-dan-proyek.md](docs/01-arsitektur-sistem-dan-proyek.md) | Stack teknis PWA *offline-first*, struktur direktori proyek, arsitektur layar & tema |
| [docs/02-arsitektur-data-dan-regulasi.md](docs/02-arsitektur-data-dan-regulasi.md) | Model data (ERD), versioning regulasi, *impact tracking*, *delta update*, modularitas domain (termasuk PDPB), evaluasi 3 lapis, flashcard retensi, dan progres 3 bar |
| [docs/03-content-pipeline-dan-ste100.md](docs/03-content-pipeline-dan-ste100.md) | Alur produksi konten dari PDF JDIH resmi ke aplikasi, aturan validasi otomatis, dan pedoman gaya ASD-STE100-ID |
| [docs/04-peta-kurikulum-awal.md](docs/04-peta-kurikulum-awal.md) | Kerangka kurikulum berjenjang dari Fondasi UU Pemilu, Tugas PKPP Ahli Pertama, hingga ekstensi Non-Tahapan (PDPB) |
| [schemas/types.ts](schemas/types.ts) | Definisi tipe TypeScript lengkap untuk seluruh entitas data & state pengguna |
| [schemas/design-tokens.json](schemas/design-tokens.json) | Token warna tema `Kertas` & `Malam`, tipografi, penekanan bacaan, dan aturan gerak |
| [content/README.md](content/README.md) | Konvensi penamaan ID dan templat JSON untuk regulasi, domain pack, ekstensi PDPB, dan checklist Form A |

## Tahap Implementasi Berikutnya

1. **Fase 0 — Pengumpulan Sumber Resmi:** Kumpulkan dokumen PDF resmi dari JDIH (UU Pemilu & perubahannya, Perbawaslu terkait, PKPU/Perbawaslu PDPB, dan PermenPAN-RB jabatan PKPP) untuk menggantikan file `_template-*.json`.
2. **Fase 1 — Fondasi Aplikasi & Validator:** Inisialisasi proyek Vite + React + TypeScript + PWA, terapkan `design-tokens.json`, dan bangun skrip `validate-content` untuk mengecek integritas `clauseId`.
3. **Fase 2 — MVP Pribadi:** Implementasikan 4 tab, Mode Fokus (`Bedah Regulasi`, `Kuis`, `Kasus`, `Flashcard`), penyimpanan lokal IndexedDB, pencarian regulasi offline, dan 1–2 domain nyata pertama.
4. **Fase 3 — Skala & Sinkronisasi:** Tambahkan Checklist dokumen lanjutan, sinkronisasi cloud opsional (Supabase), dan opsi tanya-jawab regulasi berbasis RAG yang terikat kutipan pasal.
