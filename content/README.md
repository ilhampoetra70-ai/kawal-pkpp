# Folder Konten Modular (`content/`)

Seluruh bahan hukum, kurikulum, soal, simulasi kasus, flashcard, dan checklist dokumen disimpan di folder ini agar **terpisah total dari kode UI**.

## Struktur Subfolder

- `regulations/` — **Registri Pasal (Single Source of Truth).** Satu file JSON per dokumen peraturan resmi.
- `domains/` — **Domain Pack Modular.** Satu file JSON per domain kurikulum (termasuk modul ekstensi seperti PDPB).
- `checklists/` — **Checklist Dokumen Kerja** (Form A pengawasan, Form A PDPB, dll.).
- `updates/` — **Log Perubahan Regulasi (*Delta Update*)** untuk memicu kartu *"Aturan Diperbarui"* saat regulasi berubah.

## Konvensi Penamaan ID

| Entitas | Pola ID | Contoh |
|---|---|---|
| Dokumen Regulasi | `<jenis>-<nomor>-<tahun>-<singkatan>` | `uu-7-2017-pemilu`, `permenpan-pkpp` |
| Pasal / Ayat | `<documentId>:p<pasal>[-a<ayat>]` | `uu-7-2017-pemilu:p101`, `perbawaslu-xx:p13-a1` |
| Domain Pack | `d<urutan>-<slug>` | `d01-fondasi-uu-pemilu`, `d08-pengawasan-pdpb` |
| Unit Belajar | `<kodeDomain>-u<urutan>-<slug>` | `d04-u01-syarat-formil` |
| Flashcard | `fc-<unitId>-<urutan>` | `fc-d04-u01-01` |

## Status Berkas `_template-*.json`

> [!WARNING]
> Semua file berawalan `_template-` saat ini berstatus `"verificationStatus": "placeholder_template"`. Berkas tersebut hanya menunjukkan **bentuk skema JSON yang benar**. Sebelum aplikasi dirilis untuk belajar nyata, ganti isinya dengan teks pasal dan tenggat yang **terverifikasi langsung dari dokumen resmi JDIH**.
