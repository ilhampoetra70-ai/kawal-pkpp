# 01. Arsitektur Sistem & Struktur Proyek

Dokumen ini menetapkan arsitektur teknis **Kawal PKPP** agar berjalan ringan di *desktop* maupun *smartphone*, mendukung penggunaan *offline* saat pengawasan lapangan, dan mudah dikembangkan tanpa merombak antarmuka.

---

## 1. Pilihan Stack Teknis (Pragmatis & Tahan Lama)

| Lapisan | Pilihan Utama | Alasan |
|---|---|---|
| **Runtime & Build** | **Vite + React 19 + TypeScript** | Sangat ringan, kompilasi cepat, mudah dikemas sebagai PWA, tanpa kerumitan SSR saat dipakai lokal/offline |
| **PWA & Offline** | **vite-plugin-pwa (Workbox)** | Dapat di-install di HP & Desktop, seluruh konten regulasi dan aset berjalan tanpa koneksi internet |
| **Styling & Tema** | **Tailwind CSS + CSS Variables** | Token warna `Kertas` & `Malam` langsung bersumber dari `schemas/design-tokens.json` via atribut `data-theme` |
| **Penyimpanan Lokal** | **IndexedDB (Dexie.js)** | Menyimpan progres belajar, riwayat jawaban, jadwal *spaced repetition* flashcard, catatan Form A, dan preferensi baca |
| **Pencarian Regulasi** | **MiniSearch / FlexSearch (Fase 1–2)** | Pencarian instan *full-text* pada registri pasal secara lokal, gratis, nol halusinasi |
| **Backend Opsional** | **Supabase (Fase 3–4)** | Autentikasi, sinkronisasi lintas perangkat (HP ↔ Laptop), pembaruan paket konten, dan *endpoint* RAG berpagar di fase lanjut |
| **Validasi Konten** | **TypeScript + Zod (Build Script)** | Menjamin seluruh file JSON regulasi & kurikulum valid, tidak ada rujukan pasal putus, dan kepatuhan standar STE100 |

---

## 2. Arsitektur Tingkat Tinggi

```mermaid
flowchart TB
    subgraph Pipeline["Content Pipeline (Offline / Git)"]
        JDIH["PDF Resmi JDIH\n(UU Pemilu, Perbawaslu, PermenPAN-RB)"]
        Extract["Ekstraksi Pasal &\nDraft STE100-ID"]
        Verify["Review & Verifikasi Hukum"]
        Validator["scripts/validate-content.ts\n(Cek ID, Impact Tracking, STE100)"]
        Bundle["Static Content Bundle\n(content/*.json + Search Index)"]
        JDIH --> Extract --> Verify --> Validator --> Bundle
    end

    subgraph App["Kawal PKPP PWA (Desktop & Smartphone)"]
        UI["UI Layer\n4 Tab + Mode Fokus + 2 Tema"]
        Engine["Learning & Retention Engine\n(Gate, Weak-Point, SM-2 Cap, 3-Bar Progress)"]
        Search["Grounded Search Engine\n(Fase 1: Lokal · Fase 4: RAG)"]
        IDB[("IndexedDB / Dexie\nProgres, Flashcard State, Catatan")]

        UI <--> Engine
        UI <--> Search
        Engine <--> IDB
        Bundle --> Engine
        Bundle --> Search
    end

    subgraph Cloud["Sinkronisasi Opsional (Fase 3+)"]
        Supa[("Supabase Auth & Postgres")]
    end

    IDB -. "Sync lintas perangkat" .-> Supa
```

---

## 3. Struktur Direktori Proyek (Target Penuh)

Folder `docs/`, `schemas/`, dan `content/` sudah dibuat sekarang sebagai fondasi. Saat tahap koding dimulai, kode aplikasi masuk ke `src/` dan `scripts/`.

```text
d:\Aplikasi Drilling Jabatan PKPP\
├── docs/                                # Dokumentasi arsitektur, data, pipeline, kurikulum
│   ├── 01-arsitektur-sistem-dan-proyek.md
│   ├── 02-arsitektur-data-dan-regulasi.md
│   ├── 03-content-pipeline-dan-ste100.md
│   └── 04-peta-kurikulum-awal.md
├── schemas/                             # Kontrak data & token desain (shared: app + validator)
│   ├── types.ts                         # Tipe TypeScript seluruh entitas & user state
│   └── design-tokens.json               # Palet Kertas & Malam, tipografi, emphasis, motion
├── content/                             # Sumber data modular (dipisah total dari UI)
│   ├── README.md
│   ├── regulations/                     # Registri regulasi (Single Source of Truth)
│   │   ├── uu-7-2017-pemilu.json        # (Akan diisi dari teks resmi JDIH)
│   │   ├── permenpan-pkpp.json          # (Akan diisi dari teks resmi JDIH)
│   │   └── ...
│   ├── domains/                         # Domain Pack modular (bisa ditambah kapan saja)
│   │   ├── d01-fondasi-uu-pemilu.json
│   │   ├── d02-uraian-tugas-pkpp.json
│   │   ├── ...
│   │   └── d08-pengawasan-pdpb.json     # Contoh ekstensi Non-Tahapan (PDPB)
│   ├── checklists/                      # Template checklist dokumen kerja (Form A, dll.)
│   │   └── form-a-pengawasan.json
│   └── updates/                         # Log perubahan regulasi (Delta Update)
│       └── changelog.json
├── scripts/                             # (Fase 1) Alat bantu pipeline & validasi konten
│   ├── validate-content.ts              # Cek schema, broken clauseId, impact tracking
│   └── build-search-index.ts            # Bangun indeks pencarian regulasi lokal
└── src/                                 # (Fase 1) Kode aplikasi PWA
    ├── app/                             # Router, layout shell (4 tab mobile / left rail desktop)
    ├── styles/                          # CSS variables dari design-tokens.json
    ├── core/                            # Mesin murni (tanpa dependensi React, mudah dites)
    │   ├── curriculum.ts                # Resolver urutan unit, soft gate, status tuntas
    │   ├── evaluator.ts                 # Skor domain, 3-bar progress, syarat Uji Jenjang
    │   ├── spaced-repetition.ts         # Jadwal flashcard (Lupa/Ragu/Ingat) + daily cap
    │   ├── impact-tracker.ts            # Deteksi aturan berubah & kartu Delta Update
    │   └── markup-parser.ts             # Parser highlight aman [[deadline:...]], [[term:...]], [[exception:...]]
    ├── storage/                         # Adapter IndexedDB (Dexie) + adapter sync opsional
    ├── features/
    │   ├── today/                       # Tab 1: Hari Ini (1 fokus utama + ulasan)
    │   ├── learn/                       # Tab 2: Kurikulum terarah + filter konteks kerja
    │   ├── study-mode/                  # Mode Fokus penuh (tanpa tab bar/XP/streak)
    │   │   ├── deep-dive/               # Bedah Regulasi + Legal Cascade + Panel Aa
    │   │   ├── quiz/                    # Kuis Analitis + Cek Tuntas + Uji Jenjang
    │   │   ├── case-sim/                # Simulasi Kasus Bercabang + Berkas Bukti
    │   │   └── flashcard/               # Flashcard Retensi
    │   ├── work-tools/                  # Tab 3: Checklist Dokumen & Tanya Regulasi
    │   └── progress/                    # Tab 4: 3-Bar Progres, Titik Lemah, Lencana, Pengaturan
    └── components/                      # Komponen UI dasar (BottomSheet, CitationChip, StampSeal)
```

---

## 4. Kontrak Antarmuka & Mode Fokus

Agar hasil implementasi konsisten dengan desain Google Stitch:

1. **Tata Letak Responsif:**
   - *Smartphone (`< 768px`):* 4 tab di bawah (`Hari Ini`, `Belajar`, `Alat Kerja`, `Progres`). Referensi pasal, contoh benar/salah, dan panel `Aa` **selalu dibuka lewat *bottom sheet*** agar teks utama tetap lega.
   - *Desktop (`>= 768px`):* 4 tab berpindah menjadi *left rail* ramping di kiri. Lebar kolom baca *Bedah Regulasi* dikunci maksimal `68ch` (~680px) supaya tetap nyaman dibaca panjang; referensi pasal boleh terbuka di panel samping kanan.
2. **Aturan Mode Fokus (`study-mode/`):**
   - Menyembunyikan navigasi utama, penghitung XP, dan *streak*.
   - Hanya menampilkan tombol keluar (`×`), garis progres tipis, dan konten belajar.
   - *Timer* **hanya aktif** pada `Uji Kenaikan Jenjang` (dan mode simulasi berwaktu bila dipilih manual).
3. **Tema & Aksesibilitas:**
   - Hanya **2 tema resmi**: `kertas` (default) dan `malam`, ditambah opsi `ikuti perangkat` (`prefers-color-scheme`), 3 skala huruf bacaan (`sm`, `md`, `lg`), serta dukungan `prefers-reduced-motion` (`Kurangi gerakan`).
   - Seluruh ikon memakai vektor garis tipis `1.5px` (SVG monokrom). Stempel SVG kustom hanya dipakai untuk **jenjang/lencana** dan **penanda tuntas unit/kasus**.

---

## 5. Prinsip Keamanan & Privasi Data Kerja

- **Tidak ada data perkara nyata** di dalam aplikasi maupun basis data konten. Semua simulasi kasus bersifat fiktif atau anonim penuh.
- **Catatan Checklist Dokumen** (mis. catatan sementara saat mengecek Form A di tab *Alat Kerja*) disimpan **hanya di perangkat lokal pengguna (IndexedDB)** secara default, tidak otomatis dikirim ke server pihak ketiga.
- **Tanya Regulasi Fase 1–2 berjalan 100% lokal.** Jika Fase 4 mengaktifkan chatbot RAG berbasis API eksternal, tampilkan peringatan jelas agar pengguna tidak mengetikkan nama terlapor, NIK, atau detail perkara rahasia.
