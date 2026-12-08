# 03. Content Pipeline & Pedoman Teks ASD-STE100-ID

Dokumen ini menjelaskan cara mengubah dokumen hukum resmi menjadi konten aplikasi yang **akurat secara hukum**, **mendalam di bagian Bedah Regulasi**, dan **ringkas di seluruh UI**.

---

## 1. Alur Produksi Konten (*Content Pipeline*)

AI Agent berperan di tahap persiapan draf—**bukan** sebagai sumber kebenaran hukum tanpa verifikasi.

```mermaid
flowchart LR
    S1["1. Ambil PDF Resmi\n(JDIH Bawaslu, KPU,\nKemenPAN-RB, peraturan.go.id)"]
    S2["2. Ekstrak Pasal\nke content/regulations/\n(verbatim + metadata)"]
    S3["3. Susun Draf Modul\n(Bedah Regulasi, Kuis,\nKasus, Flashcard, Form A)"]
    S4["4. Verifikasi Hukum\n(Cek angka, tenggat,\npengecualian oleh Pengguna)"]
    S5["5. Validasi Otomatis\n(validate-content.ts)"]
    S6["6. Rilis ke Aplikasi\n(+ Delta Update bila revisi)"]

    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

### Rincian Tiap Tahap
1. **Sumber Wajib Resmi:** Hanya gunakan dokumen dari JDIH Bawaslu (`jdih.bawaslu.go.id`), JDIH KemenPAN-RB (`jdih.menpan.go.id`), JDIH KPU (`jdih.kpu.go.id`), atau `peraturan.go.id`. Jangan mengambil bunyi pasal dari artikel blog atau ringkasan media.
2. **Ekstraksi ke Registri:** Salin teks pasal persis (*verbatim*), nomor dokumen, tahun, tanggal berlaku, dan tautan JDIH ke file di `content/regulations/`. Tandai awal dengan `verificationStatus: "draft"`.
3. **Penyusunan Draf Konten (dapat dibantu AI Agent):**
   - Susun *Bedah Regulasi* mengikuti rantai `UU Pemilu → Perbawaslu → PermenPAN-RB PKPP`.
   - Beri tanda penekanan semantik (`[[deadline:...]]`, `[[term:...]]`, `[[exception:...]]`).
   - Turunkan soal analitis (fokus pada pengecualian, tenggat, dan batas wewenang Ahli Pertama vs Muda), 1–2 simulasi kasus fiktif, dan flashcard atomik dari poin yang ditekankan.
4. **Verifikasi Pengguna (Wajib sebelum rilis):** Periksa setiap angka tenggat, kewenangan, dan pengecualian langsung terhadap dokumen asli. Ubah status menjadi `verificationStatus: "verified"`.
5. **Validasi Otomatis (`scripts/validate-content.ts`):**
   - **Validasi Skema:** Memastikan seluruh file JSON sesuai kontrak `schemas/types.ts`.
   - **Validasi Referensi:** Gagal build jika ada `clauseId` yang tidak ditemukan di `content/regulations/`.
   - **Deteksi Dampak Regulasi:** Peringatan keras jika ada soal/materi aktif yang masih merujuk pasal berstatus `diubah` atau `dicabut`.
   - **Audit Gaya & Fokus:**
     - Peringatan jika teks tombol UI melebihi 3 kata atau kalimat instruksi melebihi 15 kata.
     - Peringatan jika porsi penekanan (`[[...]]`) melebihi 15% kata dalam satu paragraf.
     - Peringatan jika `verificationStatus !== "verified"` saat mode rilis produksi.

---

## 2. Pedoman Penulisan ASD-STE100 Versi Bahasa Indonesia

Prinsip ini diterapkan pada dua lapisan dengan takaran berbeda:
- **Lapisan UI (menu, tombol, umpan balik, flashcard):** Ketat dan ultra-ringkas agar hemat ruang layar HP.
- **Lapisan Materi (*Bedah Regulasi*):** Substansi dan nuansa hukum tetap lengkap, tetapi ditulis dengan struktur langsung tanpa kalimat berbelit.

### Aturan Inti
1. **Satu gagasan per kalimat.** Hindari kalimat majemuk bertingkat yang menyembunyikan pengecualian di tengah paragraf.
2. **Gunakan kalimat aktif dan imperatif untuk instruksi.**
   - *Hindari:* "Kelengkapan syarat formil laporan perlu dilakukan verifikasi oleh petugas terlebih dahulu."
   - *Gunakan:* "Verifikasi kelengkapan **syarat formil** laporan lebih dulu."
3. **Hapus kata pengisi dan basa-basi.**
   - Dilarang memakai: *"Yuk"*, *"Semangat"*, *"Silakan"*, *"Ayo"*, *"dengan mudah"*, *"secara efektif"*, tanda seru berlebihan (`!`).
4. **Batas panjang ketat:**
   - Label tombol: **1–3 kata** (`Mulai sesi`, `Lanjut baca`, `Buka pasal`, `Periksa jawaban`).
   - Instruksi/prompt: **maks. 12 kata**.
   - Pilihan jawaban kuis: **1 baris ringkas** bila memungkinkan, struktur gramatikal sejajar antaropsi A–D.
   - Umpan balik kuis: **maks. 2 kalimat pendek** + chip rujukan pasal.
   - Flashcard: **1 fakta atomik per kartu** (maks. 20 kata per sisi).
5. **Istilah hukum resmi tidak boleh diganti sinonim.** Pertahankan persis istilah baku undang-undang: *Temuan*, *Laporan*, *Syarat formil*, *Syarat materil*, *Form A*, *Ahli Pertama*, *Ahli Muda*, *PDPB*.

### Kamus Kata Kerja Konsisten (UI Glossary)

| Konteks | Kata Resmi | Jangan Campur Dengan |
|---|---|---|
| Memulai materi/sesi | `Mulai` / `Lanjut` | Kerjakan, Jalankan, Masuk |
| Membaca Bedah Regulasi | `Baca` | Pelajari, Lihat materi |
| Membuka teks pasal / contoh | `Buka` | Cek, Intip, Tampilkan |
| Mengulas flashcard / titik lemah | `Ulas` / `Latih` | Review, Ulangi |
| Memeriksa jawaban kuis | `Periksa jawaban` | Submit, Kirim, Cek hasil |
| Menyimpan checklist lokal | `Simpan catatan` | Rekam, Arsipkan |
| Tidak ada hasil pencarian | `Tidak ditemukan di dokumen sumber.` | Data kosong, Maaf hasil tidak ada |

---

## 3. Aturan Pembaruan Saat Ada Regulasi Baru

Saat muncul Perbawaslu revisi atau perubahan aturan:
1. Tambahkan dokumen/pasal baru di `content/regulations/` dengan `status: "berlaku"`.
2. Ubah pasal lama menjadi `status: "diubah"` (atau `"dicabut"`), isi `supersededByClauseId` dan `changeSummary`.
3. Jalankan `validate-content.ts` untuk memperoleh daftar otomatis semua unit, kuis, kasus, flashcard, dan checklist yang terdampak.
4. Perbarui item terdampak, naikkan `contentVersion`, dan catat 1 entri ringkas di `content/updates/changelog.json` agar aplikasi memunculkan kartu **Aturan Diperbarui** bagi pengguna.
