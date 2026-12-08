# 04. Peta Kurikulum Modular Awal (PKPP Bawaslu)

Kerangka kurikulum ini bersifat **modular** (`DomainPack`). Nomor dan isi pasal spesifik akan diisi pada **Fase 0** setelah dokumen resmi JDIH (UU Pemilu & perubahannya, UU Pilkada, Perbawaslu, PKPU terkait, dan PermenPAN-RB PKPP) dikumpulkan dan diverifikasi.

---

## Tahap 1 — Fondasi Payung Hukum (`stage: "fondasi"`)

Wajib dipahami di awal karena menjadi tulang punggung seluruh tugas operasional PKPP.

| Kode Domain | Nama Domain | Konteks | Cakupan Utama (*Bedah Regulasi*) |
|---|---|---|---|
| `d01-fondasi-uu-pemilu` | **Arsitektur UU Pemilu & Kelembagaan Bawaslu** | `fondasi` | Asas pemilu, struktur kelembagaan Bawaslu (RI s.d. PTPS), tugas, wewenang, dan kewajiban pengawasan menurut UU Pemilu, serta keterkaitannya dengan UU Pilkada |

---

## Tahap 2 — Inti Tugas PKPP Ahli Pertama (`stage: "inti_jabatan"`)

Setiap unit di tahap ini wajib menerapkan pola **Legal Cascade**: `UU Pemilu → Perbawaslu → Mandat PKPP Ahli Pertama`.

| Kode Domain | Nama Domain | Konteks | Cakupan Utama & Fokus Kuis |
|---|---|---|---|
| `d02-uraian-tugas-pkpp` | **Uraian Tugas, Wewenang & Batas Jenjang PKPP** | `fondasi` | Ruang lingkup **Ahli Pertama** (identifikasi, pengolahan data, penyiapan bahan), batas tegas dengan **Ahli Muda**, kode etik ASN, serta output kerja untuk SKP/PAK |
| `d03-pencegahan-pengawasan` | **Pencegahan & Pengawasan Tahapan** | `tahapan_pemilu` | Identifikasi kerawanan, strategi pencegahan, pengawasan melekat tahapan (verifikasi, pencalonan, kampanye, pungut hitung, rekapitulasi), dan pengolahan data pengawasan |
| `d04-penanganan-pelanggaran` | **Penanganan Pelanggaran Pemilu** | `tahapan_pemilu` | Sumber informasi (Temuan vs Laporan), pemeriksaan **syarat formil & materil**, alur registrasi, kajian awal, klasifikasi jenis pelanggaran (administrasi, kode etik, pidana, hukum lainnya), dan **seluruh batas waktu (tenggat)** |
| `d05-penyelesaian-sengketa` | **Penyelesaian Sengketa Proses** | `tahapan_pemilu` | Alur permohonan sengketa proses, verifikasi berkas permohonan, jadwal mediasi dan adjudikasi, serta peran Ahli Pertama dalam penyiapan bahan sidang |
| `d06-administrasi-dokumen` | **Administrasi & Produk Kerja Pengawasan** | `fondasi` | Penyusunan **Form A** (Laporan Hasil Pengawasan), matriks inventarisasi masalah, berita acara, notulen, tata naskah dinas, dan contoh produk kerja baik vs keliru |
| `d07-data-teknologi` | **Pengolahan Data & Sistem Informasi Pengawasan** | `fondasi` | Pengelolaan data pengawasan, validasi data pemilih, dokumentasi bukti digital, dan keamanan data sensitif |

---

## Tahap 3 — Ekstensi Lingkup Kerja Operasional (`stage: "ekstensi_operasional"`)

Contoh bagaimana arsitektur modular menampung tugas nyata di luar tahapan pemilu aktif (*non-tahapan*) atau spesialisasi tertentu **tanpa mengubah UI**:

| Kode Domain | Nama Domain | Konteks | Cakupan Utama |
|---|---|---|---|
| `d08-pengawasan-pdpb` | **Pengawasan Pemutakhiran Data Pemilih Berkelanjutan (PDPB)** | `non_tahapan` | Dasar hukum PDPB, identifikasi pemilih baru / Tidak Memenuhi Syarat (TMS) / ubah elemen data, koordinasi data kependudukan, pengawasan rapat pleno rekapitulasi berkala KPU, penyusunan saran perbaikan, dan Form A khusus PDPB |
| *(masa depan)* | **Pengawasan Kampanye Digital / Medsos** | `tahapan_pemilu` | Dapat ditambahkan sebagai `DomainPack` baru saat regulasi teknis diterbitkan |
| *(masa depan)* | **Modul Kenaikan ke Ahli Muda** | `fondasi` | `DomainPack` berlabel `targetRanks: ["ahli_muda"]` yang fokus pada analisis lanjutan & telaah kajian |

---

## Prioritas Pengisian Konten (Rekomendasi MVP)

Untuk mempercepat aplikasi bisa langsung Anda pakai sehari-hari, **jangan isi semua domain sekaligus**. Mulai dari **2 paket prioritas** terlebih dahulu:
1. **`d01-fondasi-uu-pemilu`** + **`d02-uraian-tugas-pkpp`** (membentuk fondasi hukum dan batas peran Anda sebagai Ahli Pertama), ATAU
2. **`d08-pengawasan-pdpb`** jika saat ini di kantor Anda sedang fokus pada masa *non-tahapan* PDPB—sehingga aplikasi langsung terasa manfaatnya pada pekerjaan nyata harian.
