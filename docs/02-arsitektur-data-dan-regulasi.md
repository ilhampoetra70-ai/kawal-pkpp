# 02. Arsitektur Data, Versioning Regulasi & Mesin Belajar

Dokumen ini merinci skema data **Kawal PKPP** agar tahan terhadap dua perubahan besar di masa depan:
1. **Perubahan regulasi** (revisi Perbawaslu, perubahan UU Pemilu, atau Putusan MK).
2. **Ekspansi lingkup kerja PKPP** (penambahan modul baru seperti **Pemutakhiran Data Pemilih Berkelanjutan / PDPB**).

Kontrak tipe lengkapnya tersedia di [schemas/types.ts](../schemas/types.ts).

---

## 1. Diagram Relasi Data (ERD)

```mermaid
erDiagram
    REGULATION_DOCUMENT ||--o{ REGULATION_CLAUSE : memuat
    REGULATION_CLAUSE ||--o| REGULATION_CLAUSE : "supersededBy (revisi)"

    DOMAIN_PACK ||--o{ STUDY_UNIT : berisi
    DOMAIN_PACK ||--o| MODULE_MASTERY_CHECK : memiliki
    DOMAIN_PACK }o--o{ REGULATION_CLAUSE : merujuk

    STUDY_UNIT ||--|| DEEP_DIVE_LECTURE : "tahap 1 (wajib)"
    STUDY_UNIT ||--o{ QUIZ_QUESTION : "tahap 2"
    STUDY_UNIT ||--o{ CASE_SCENARIO : "tahap 3"
    STUDY_UNIT ||--o{ FLASHCARD_ITEM : "retensi"

    DEEP_DIVE_LECTURE }o--o{ REGULATION_CLAUSE : mengutip
    QUIZ_QUESTION }o--o{ REGULATION_CLAUSE : merujuk
    CASE_SCENARIO }o--o{ REGULATION_CLAUSE : merujuk
    FLASHCARD_ITEM }o--o{ REGULATION_CLAUSE : merujuk

    DOCUMENT_CHECKLIST ||--o{ CHECKLIST_ITEM : berisi
    CHECKLIST_ITEM }o--o{ REGULATION_CLAUSE : merujuk

    USER_PROFILE ||--o{ USER_UNIT_PROGRESS : mencatat
    USER_PROFILE ||--o{ USER_FLASHCARD_STATE : menjadwalkan
    USER_PROFILE ||--o{ USER_QUIZ_ATTEMPT : menyimpan
    USER_PROFILE ||--o{ USER_RANK_EXAM_ATTEMPT : menyimpan
```

---

## 2. Single Source of Truth Regulasi & Pelacakan Dampak

### A. Pemisahan Registri Pasal
Bunyi pasal **hanya ditulis di satu tempat**: `content/regulations/*.json`.
Setiap dokumen regulasi memuat daftar `RegulationClause` dengan ID deterministik, contoh pola:
- `uu-7-2017:p101` (UU No. 7 Tahun 2017 Pasal 101)
- `perbawaslu-x-2024:p13-a1` (Perbawaslu X Tahun 2024 Pasal 13 ayat 1)
- `permenpan-pkpp:p7-a2` (PermenPAN-RB Jabatan PKPP Pasal 7 ayat 2)

Setiap pasal wajib memiliki metadata siklus hidup:
- `status`: `"berlaku"` | `"diubah"` | `"dicabut"` | `"ditafsirkan_mk"`
- `effectiveDate`: tanggal mulai berlaku (`YYYY-MM-DD`)
- `supersededByClauseId`: ID pasal pengganti (jika diubah/dicabut)
- `changeSummary`: ringkasan 1–2 kalimat gaya STE100 tentang apa yang berubah
- `sourceUrl` & `verifiedBy` & `verifiedAt`: jejak verifikasi dari JDIH resmi

### B. Mekanisme *Impact Tracking* (Saat Regulasi Berubah)
Karena setiap bagian *Bedah Regulasi*, *Kuis*, *Kasus*, *Flashcard*, dan *Checklist* menyimpan array `clauseIds: string[]`, saat satu pasal berubah status menjadi `"diubah"` atau `"dicabut"`:

1. Skrip `validate-content.ts` memindai seluruh `content/domains/` dan `content/checklists/`.
2. Skrip langsung mengeluarkan **Laporan Dampak** (daftar ID unit, soal, kasus, flashcard, dan item checklist yang merujuk pasal lama tersebut).
3. Konten yang terdampak tidak boleh dipublikasikan sebelum diperbarui ke `supersededByClauseId` dan dinaikkan `contentVersion`-nya.

### C. Pembaruan Delta (*Delta Update*) di Sisi Pengguna
Jika pengguna **sudah menuntaskan** suatu unit pada `contentVersion: 1`, lalu regulasi berubah sehingga unit naik ke `contentVersion: 2`:
- Progres dan jenjang pengguna **tidak dihapus**.
- Sistem membaca `RegulationDeltaNotice` (lama vs baru) dan menaruh 1 kartu ringkas **"Aturan Diperbarui"** di tab *Hari Ini*.
- Flashcard yang terkait pasal lama otomatis dijadwalkan ulang ke antrean ulasan terdekat dengan isi terbaru.

---

## 3. Arsitektur *Domain Pack* Modular (Termasuk Ekstensi PDPB)

Kurikulum **tidak di-hardcode** sebagai "7 domain tetap". Setiap domain adalah 1 paket mandiri (`DomainPack`) yang membawa metadata lengkap:

| Field Penting | Fungsi | Contoh Nilai |
|---|---|---|
| `id` | Kunci unik permanen | `d01-fondasi-uu-pemilu`, `d08-pengawasan-pdpb` |
| `stage` | Urutan pedagogis | `fondasi` \| `inti_jabatan` \| `ekstensi_operasional` |
| `workContext` | Konteks waktu kerja Bawaslu | `fondasi` \| `non_tahapan` \| `tahapan_pemilu` |
| `targetRanks` | Jenjang jabatan terkait | `["ahli_pertama"]`, `["ahli_pertama", "ahli_muda"]` |
| `isCoreForRank` | Apakah wajib untuk Uji Jenjang | `true` (inti) atau `false` (opsional/ekstensi seperti PDPB bila baru ditambah) |
| `prerequisiteDomainIds` | Rekomendasi urutan belajar | `["d01-fondasi-uu-pemilu"]` |

**Dampak nyata saat menambah lingkup kerja baru (contoh: PDPB):**
1. Cukup tambahkan regulasi terkait (PKPU & Perbawaslu tentang PDPB) ke `content/regulations/`.
2. Tambahkan 1 file paket `content/domains/d08-pengawasan-pdpb.json` dengan `workContext: "non_tahapan"`.
3. (Opsional) Tambahkan `content/checklists/form-a-pdpb.json`.
4. Seluruh layar (`Hari Ini`, `Belajar` dengan filter *Non-Tahapan*, `Bedah Regulasi`, `Kuis`, `Kasus`, `Flashcard`, `Progres`, dan `Alat Kerja`) **otomatis mengenali modul baru tanpa menyentuh 1 baris pun kode UI**.

---

## 4. Struktur *Bedah Regulasi* (*Deep Dive*) & Penekanan Bacaan

Setiap `StudyUnit` memiliki 1 `DeepDiveLecture` wajib sebagai pintu masuk sebelum kuis unit.

### A. Rantai Hierarki Hukum (*Legal Cascade*)
Setiap *Deep Dive* dipecah ke dalam 3 lapisan berurutan (bisa ditandai opsional jika unit khusus fondasi):
1. `uu_pemilu` — Payung hukum (UU Pemilu / UU Pilkada): norma pokok, kewenangan Bawaslu, batas waktu utama.
2. `perbawaslu` — Aturan pelaksana: prosedur teknis, syarat formil-materil, tata cara pengawasan/penanganan.
3. `permenpan_pkpp` — Mandat jabatan: peran spesifik **PKPP Ahli Pertama**, keluaran dokumen, dan batas wewenang terhadap **Ahli Muda**.

### B. Markup Penekanan Semantik (Anti-Monoton & Aman)
Alih-alih menulis HTML mentah (`<b>`, `<span style=...>`), teks narasi memakai **sintaks penekanan terstruktur** yang diparse aman oleh `markup-parser.ts`:

| Sintaks di JSON | Arti Semantik | Tampilan Tema `Kertas` | Tampilan Tema `Malam` |
|---|---|---|---|
| `[[deadline:7 hari]]` | Tenggat & angka hukum | Tebal tabular + latar `#EFE4C8` | Tebal tabular + latar `#3A301D`, teks `#F0D28C` |
| `[[term:syarat formil]]` | Istilah & subjek wewenang | Semibold `#1B2230` | Semibold `#ECE7DC` |
| `[[exception:kecuali]]` | Pengecualian & larangan | Semibold + garis bawah `#A63D2F` | Semibold + garis bawah `#D46A5B` |

Aturan otomatis di validator: **maksimal 15% kata per paragraf** boleh diberi penekanan agar tidak kehilangan fokus.

---

## 5. Mesin Evaluasi 3 Lapis, Retensi Flashcard & Progres 3 Bar

### A. Evaluasi 3 Lapis
1. **Kuis Unit (`unit_quiz`):** Terbuka setelah *Bedah Regulasi* ditandai selesai (atau dilewati melalui hasil *Tes Diagnostik Awal*). Tanpa timer. Setiap soal salah otomatis memicu masuknya kartu terkait ke antrean Flashcard.
2. **Cek Tuntas Modul (`module_check`):** Berada di akhir setiap `DomainPack`. Tanpa petunjuk buka pasal saat menjawab. *Soft gate*:
   - Skor `>= 80%` → status domain menjadi **`Tuntas`**.
   - Skor `< 80%` → status tetap **`Belum Tuntas`** dan domain naik prioritas di daftar *Titik Lemah*. Pengguna tetap diperbolehkan membuka domain lain bila mendesak untuk tugas kantor.
3. **Uji Kenaikan Jenjang (`rank_exam`):** *Hard gate* menuju jenjang berikutnya (mis. `Ahli Pertama → Ahli Muda`).
   - Syarat membuka: (1) Semua domain `isCoreForRank` berstatus `Tuntas`, (2) Penguasaan tiap domain inti `>= 75%`, (3) Target XP konsistensi tercapai.
   - Format: 25–30 soal lintas domain + 2 kasus terpadu, **menggunakan timer**.
   - Syarat lulus: skor total `>= 80%` **dan** tidak ada satu pun domain inti di bawah `65%`.
   - Jika belum lulus: XP tidak dikurangi. Sistem membuat **`RemedialPack`** otomatis yang hanya berisi bagian *Bedah Regulasi* & soal pada `clauseIds` yang salah; tombol ujian ulang terbuka setelah paket remedial selesai.

### B. Mesin Flashcard Retensi (*Spaced Repetition* Anti-Utang)
- **Pemicu otomatis:** Kartu terbuka (*unlocked*) hanya setelah `DeepDiveLecture` unit induknya selesai, ditambah kartu otomatis dari soal kuis yang dijawab salah.
- **Algoritma ringan (SM-2 adaptif 3 tombol):**
  - `lupa`: reset interval ke **1 hari** (muncul lagi besok), faktor kemudahan turun.
  - `ragu`: interval pendek (**1–3 hari**), faktor kemudahan tetap/sedikit turun.
  - `ingat`: interval naik bertahap (**1 → 3 → 7 → 21 → 45 hari**), kartu mencapai status `matang` saat interval `>= 21 hari`.
- **Batas harian (*Daily Cap*):** Default **10 kartu/hari** (dapat diatur 10–15). Jika kartu jatuh tempo melebihi batas (misalnya setelah dinas luar beberapa hari), sistem memilih berdasarkan urutan prioritas:
  1. Kartu dari domain dengan akurasi terendah (*Titik Lemah*),
  2. Kartu yang baru saja diubah regulasinya (*Delta Update*),
  3. Kartu yang paling lama tertunda.

### C. Formula Progres 3 Bar (Tab *Progres*)
1. **Bar 1 — Syarat Kenaikan Jenjang:** 3 sub-bar independen (`Domain inti tuntas`, `Domain >= 75%`, `XP terkumpul`). XP dibobot pada **penguasaan** (menyelesaikan *Deep Dive*, menuntaskan domain, menaikkan skor titik lemah, menyelesaikan kasus tanpa pelanggaran SOP), dan dibatasi (*diminishing returns*) untuk pengulangan soal yang sudah 100% dikuasai agar tidak bisa *grinding*.
2. **Bar 2 — Penguasaan per Domain:** Menghitung rata-rata tertimbang antara skor *Cek Tuntas Modul* terbaru (60%), akurasi *Kuis & Kasus* terkini (25%), dan retensi *Flashcard* domain terkait (15%). Garis patokan di **80%**.
3. **Bar 3 — Daya Ingat (Retensi):** Rasio sederhana seluruh kartu yang sudah terbuka ke dalam 3 segmen: `Kuat (interval >= 21h)` · `Dipelajari (interval 1–20h)` · `Jatuh tempo hari ini`.
