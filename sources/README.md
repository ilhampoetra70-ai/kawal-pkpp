# Indeks Sumber Regulasi — Fase 0 (Selesai)

Diunduh dan diekstrak pada **2026-12-07** dari portal JDIH resmi (`peraturan.bpk.go.id` dan `peraturan.go.id`). Seluruh berkas PDF sudah diverifikasi judul, lapisan teks, dan status perubahannya, lalu diekstrak *verbatim* ke `content/regulations/` (**11 dokumen, 921 pasal**, seluruhnya lolos `scripts/validate_regulations.py`).

## Daftar Dokumen Terunduh & Terekstrak

| # | Berkas PDF (`sources/`) | Berkas JSON (`content/regulations/`) | Pasal | Status BPK | Catatan Perubahan |
|---|---|---|---:|---|---|
| 01 | `01-permenpan-rb-10-2026-pkpp.pdf` | `permenpan-rb-10-2026-pkpp.json` | 22 | **Berlaku** | Mencabut PermenPAN-RB 41/2022 (Pasal 21). Pola baru berbasis ruang lingkup & ekspektasi kinerja (Pasal 7). |
| 02 | `02-uu-7-2017-pemilu.pdf` | `uu-7-2017-pemilu.json` | 573 | **Diubah sebagian** | Diubah oleh UU 7/2023 (berkas 06) dan sejumlah Putusan MK. |
| 03 | `03-perbawaslu-7-2022-penanganan-pelanggaran.pdf` | `perbawaslu-7-2022-penanganan-pelanggaran.json` | 64 | **Berlaku** | Mencabut Perbawaslu 7/2018 & 4/2019. |
| 04 | `04-perbawaslu-1-2025-pengawasan-pdpb.pdf` | `perbawaslu-1-2025-pengawasan-pdpb.json` | 16 | **Berlaku** | Pedoman utama pengawasan PDPB (non-tahapan). |
| 05 | `05-pkpu-1-2025-pdpb.pdf` | `pkpu-1-2025-pdpb.json` | 43 | **Diubah sebagian** | Diubah oleh PKPU 1/2026 (berkas 07). Mencabut PKPU 6/2021. |
| 06 | `06-uu-7-2023-perubahan-uu-pemilu.pdf` | `uu-7-2023-perubahan-uu-pemilu.json` | 2 | **Berlaku** | Menetapkan Perppu 1/2022 (perubahan UU 7/2017). PDF sumber ber-OCR ringan; verifikasi manual wajib. |
| 07 | `07-pkpu-1-2026-perubahan-pdpb.pdf` | `pkpu-1-2026-perubahan-pdpb.json` | 2 | **Berlaku** | Perubahan atas PKPU 1/2025 tentang PDPB. |
| 08 | `08-perbawaslu-5-2022-pengawasan-pemilu.pdf` | `perbawaslu-5-2022-pengawasan-pemilu.json` | 24 | **Diubah sebagian** | Diubah oleh Perbawaslu 2/2024 (berkas 11). Mencabut Perbawaslu 21/2018. |
| 09 | `09-perbawaslu-8-2022-pelanggaran-administratif.pdf` | `perbawaslu-8-2022-pelanggaran-administratif.json` | 76 | **Berlaku** | Penyelesaian pelanggaran administratif Pemilu. Mencabut Perbawaslu 8/2018. |
| 10 | `10-perbawaslu-9-2022-sengketa-proses.pdf` | `perbawaslu-9-2022-sengketa-proses.json` | 97 | **Berlaku** | Tata cara penyelesaian sengketa proses Pemilu. Mencabut Perbawaslu 18/2017 beserta perubahannya. |
| 11 | `11-perbawaslu-2-2024-perubahan-pengawasan-pemilu.pdf` | `perbawaslu-2-2024-perubahan-pengawasan-pemilu.json` | 2 | **Berlaku** | Perubahan atas Perbawaslu 5/2022 tentang Pengawasan Penyelenggaraan Pemilu. |
| 13 | `13-peraturan-dkpp-2-2017-kode-etik.pdf` | `peraturan-dkpp-2-2017-kode-etik.json` | 26 | **Berlaku** | Kode Etik & Pedoman Perilaku Penyelenggara Pemilu (sumber primer DKPP RI, 2017). |

## Literatur Pengayaan (Non-Regulasi)

| # | Berkas PDF (`sources/`) | Berkas JSON (`content/regulations/`) | Kutipan | Jenis | Catatan Sumber |
|---|---|---|---:|---|---|
| 12 | `12-dkpp-2019-filsafat-pemilu.pdf` | `dkpp-2019-filsafat-pemilu.json` | 14 | **Literatur DKPP** | *Filsafat Pemilu* — Prof. Dr. Teguh Prasetyo, S.H., M.Si (Penerbit Nusa Media & DKPP RI, Cetakan I Nov 2018, ISBN 978-602-6913-67-8). Materi pengayaan di luar jalur inti kenaikan jenjang. |

## Catatan Verifikasi

- Seluruh JSON saat ini berstatus `verificationStatus: "draft"` agar Anda dapat meninjau pasal yang dipakai sebelum ditandai `"verified"`.
- Khusus regulasi **Pilkada** (UU No. 10 Tahun 2016 dan Perbawaslu No. 9 Tahun 2024) dapat ditambahkan belakangan sebagai paket tambahan (*extension*) sesuai kebutuhan kerja, karena arsitektur registri sudah modular.
