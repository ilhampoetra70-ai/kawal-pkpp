"""
Ekstraktor PermenPAN-RB No. 10 Tahun 2026 (Jabatan Fungsional PKPP)
dari PDF resmi JDIH BPK ke content/regulations/permenpan-rb-10-2026-pkpp.json
sesuai kontrak schemas/types.ts.
"""

import json
import os
import re
import pypdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF_PATH = os.path.join(ROOT, "sources", "01-permenpan-rb-10-2026-pkpp.pdf")
OUT_PATH = os.path.join(ROOT, "content", "regulations", "permenpan-rb-10-2026-pkpp.json")

SECTION_TITLES = {
    1: "Ketentuan Umum (Definisi)",
    2: "Status Jabatan Karier PNS",
    3: "Kedudukan dan Tanggung Jawab PKPP",
    4: "Klasifikasi dan Rumpun Jabatan",
    5: "Kategori Keahlian dan Jenjang Jabatan",
    6: "Jenjang Pangkat PKPP",
    7: "Tugas Jabatan dan Ruang Lingkup Kegiatan per Jenjang",
    8: "Indikator dan Pedoman Perhitungan Kebutuhan PNS",
    9: "Jalur Pengangkatan Jabatan Fungsional PKPP",
    10: "Persyaratan Pengangkatan Pertama",
    11: "Persyaratan Perpindahan dari Jabatan Lain",
    12: "Persyaratan Promosi dan Kenaikan Jenjang",
    13: "Mekanisme Penetapan Pengangkatan",
    14: "Pemberhentian dan Pengangkatan Kembali",
    15: "Pengelolaan Kinerja dan Konversi Angka Kredit",
    16: "Pengembangan dan Standar Kompetensi",
    17: "Kenaikan Pangkat dan Kenaikan Pangkat Istimewa",
    18: "Instansi Pembina (Sekretariat Jenderal Bawaslu)",
    19: "Organisasi Profesi Jabatan Fungsional PKPP",
    20: "Ketentuan Peralihan Peraturan Pelaksanaan",
    21: "Pencabutan PermenPAN-RB Nomor 41 Tahun 2022",
    22: "Tanggal Mulai Berlaku",
}

STE_SUMMARIES = {
    1: "Menetapkan definisi istilah baku Jabatan Fungsional PKPP, Bawaslu, Kesekretariatan Bawaslu, Ekspektasi Kinerja, dan Angka Kredit.",
    2: "Menetapkan Jabatan Fungsional PKPP sebagai jabatan karier PNS.",
    3: "PKPP berkedudukan sebagai pelaksana teknis fungsional pada Kesekretariatan Bawaslu dan bertanggung jawab langsung kepada pimpinan unit.",
    4: "Jabatan Fungsional PKPP masuk dalam klasifikasi rumpun jabatan manajemen.",
    5: "Jabatan Fungsional PKPP termasuk kategori keahlian dengan 4 jenjang: Ahli Pertama, Ahli Muda, Ahli Madya, dan Ahli Utama.",
    6: "Jenjang pangkat Jabatan Fungsional PKPP mengikuti ketentuan peraturan perundang-undangan.",
    7: "Mengatur 4 ruang lingkup pengawasan pemilu serta batas tugas spesifik tiap jenjang dari Ahli Pertama hingga Ahli Utama.",
    8: "Penetapan kebutuhan PKPP dihitung berdasarkan 6 indikator dan pedoman dari Sekjen Bawaslu dengan persetujuan Menteri.",
    9: "Pengangkatan PKPP dilakukan melalui pengangkatan pertama, perpindahan dari jabatan lain, dan promosi.",
    10: "Mengatur syarat pengangkatan pertama dari CPNS, termasuk ijazah minimal S-1/D-IV untuk Ahli Pertama dan S-3 untuk Ahli Muda.",
    11: "Mengatur syarat perpindahan dari jabatan lain, pengalaman minimal 2 tahun, batas usia, dan perpindahan antarjabatan fungsional.",
    12: "Mengatur syarat promosi ke/dari PKPP serta promosi kenaikan jenjang yang mewajibkan Angka Kredit Kumulatif dan lulus uji kompetensi.",
    13: "Pengangkatan Ahli Pertama hingga Madya ditetapkan PPK atas usulan PyB; Ahli Utama ditetapkan Presiden.",
    14: "Mengatur 6 alasan pemberhentian dari Jabatan Fungsional PKPP serta syarat pengangkatan kembali.",
    15: "Mengatur 4 tahap pengelolaan kinerja, konversi predikat kinerja ke Angka Kredit, dan tambahan 25% untuk ijazah lebih tinggi atau daerah khusus.",
    16: "PKPP wajib mengembangkan kompetensi berkelanjutan dan memenuhi standar kompetensi teknis, manajerial, dan sosial kultural.",
    17: "Mengatur syarat kenaikan pangkat reguler, kenaikan pangkat saat lowongan jenjang belum tersedia, dan kenaikan pangkat istimewa.",
    18: "Menetapkan Sekretariat Jenderal Bawaslu sebagai Instansi Pembina PKPP beserta 19 tugas pembinaannya.",
    19: "PKPP wajib memiliki dan menjadi anggota organisasi profesi yang dibentuk paling lama 5 tahun sejak peraturan diundangkan.",
    20: "Ketentuan pelaksanaan PermenPAN-RB Nomor 41 Tahun 2022 tetap berlaku sepanjang tidak bertentangan dengan peraturan ini.",
    21: "Mencabut dan menyatakan tidak berlaku PermenPAN-RB Nomor 41 Tahun 2022.",
    22: "Peraturan Menteri ini mulai berlaku pada tanggal diundangkan (8 Juli 2026).",
}

KEYWORDS = {
    1: ["definisi", "pkpp", "bawaslu", "kesekretariatan bawaslu", "ekspektasi kinerja", "angka kredit"],
    2: ["jabatan karier", "pns", "pkpp"],
    3: ["kedudukan", "tanggung jawab", "kesekretariatan bawaslu", "pelaksana teknis fungsional"],
    4: ["klasifikasi", "rumpun manajemen"],
    5: ["kategori keahlian", "jenjang jabatan", "ahli pertama", "ahli muda", "ahli madya", "ahli utama"],
    6: ["jenjang pangkat", "pkpp"],
    7: ["tugas jabatan", "ruang lingkup", "pencegahan", "pengawasan tahapan", "penanganan pelanggaran", "sengketa proses", "ahli pertama", "ahli muda", "ahli madya", "ahli utama", "identifikasi", "pengolahan data", "penyiapan bahan"],
    8: ["kebutuhan pns", "indeks kerawanan", "pedoman formasi", "sekjen bawaslu"],
    9: ["pengangkatan", "pengangkatan pertama", "perpindahan", "promosi"],
    10: ["pengangkatan pertama", "cpns", "syarat ijazah", "s-1", "d-iv", "s-3"],
    11: ["perpindahan jabatan", "uji kompetensi", "pengalaman 2 tahun", "batas usia"],
    12: ["promosi", "kenaikan jenjang", "angka kredit kumulatif", "uji kompetensi", "predikat kinerja"],
    13: ["mekanisme pengangkatan", "ppk", "pyb", "presiden"],
    14: ["pemberhentian", "tugas belajar 6 bulan", "pengangkatan kembali"],
    15: ["pengelolaan kinerja", "angka kredit", "konversi", "tambahan 25%", "daerah 3t"],
    16: ["pengembangan kompetensi", "kompetensi teknis", "manajerial", "sosial kultural"],
    17: ["kenaikan pangkat", "kenaikan pangkat istimewa", "angka kredit kumulatif"],
    18: ["instansi pembina", "sekretariat jenderal bawaslu", "uji kompetensi", "kurikulum pelatihan"],
    19: ["organisasi profesi", "5 tahun", "keanggotaan"],
    20: ["ketentuan peralihan", "permenpan 41 tahun 2022"],
    21: ["pencabutan", "permenpan 41 tahun 2022"],
    22: ["mulai berlaku", "tanggal diundangkan"],
}


def clean_article_text(raw: str) -> str:
    # Hapus marker nomor halaman seperti "- 4 -" dan baris BAB/Bagian yang menempel di akhir pasal
    lines = []
    for line in raw.splitlines():
        s = line.strip()
        if not s:
            continue
        if re.match(r"^-\s*\d+\s*-$", s):
            continue
        lines.append(s)

    # Potong bagian penutup setelah "Agar setiap orang mengetahuinya" (khusus Pasal 22)
    cleaned_lines = []
    for s in lines:
        if s.startswith("Agar setiap orang mengetahuinya"):
            break
        cleaned_lines.append(s)

    # Gabungkan baris yang terpotong secara alami, namun pertahankan baris baru untuk item ayat/huruf/angka
    merged = []
    item_start = re.compile(r"^(\(\d+\)|[a-z]\.|\d+\.)\s+")
    for s in cleaned_lines:
        if not merged:
            merged.append(s)
        elif item_start.match(s):
            merged.append("\n" + s)
        elif merged[-1].endswith("-"):
            # Sambung kata terpenggal (mis. "perundang-\nundangan" -> "perundang-undangan")
            merged[-1] = merged[-1] + s
        else:
            merged[-1] = merged[-1] + " " + s

    text = "".join(merged)
    # Rapikan spasi ganda
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"perundang-\s+undangan", "perundang-undangan", text)
    return text.strip()


def strip_trailing_bab_header(text: str) -> str:
    # Hapus judul BAB / Bagian yang terbawa sebelum Pasal berikutnya
    m = re.search(r"\s+(BAB\s+[IVX]+|Bagian\s+(Kesatu|Kedua|Ketiga|Keempat))\b.*$", text, re.DOTALL)
    if m:
        return text[: m.start()].strip()
    return text.strip()


def main():
    reader = pypdf.PdfReader(PDF_PATH)
    full_text = "\n".join((p.extract_text() or "") for p in reader.pages)

    # Mulai dari "BAB I"
    start_idx = full_text.find("BAB I")
    if start_idx == -1:
        raise RuntimeError("BAB I tidak ditemukan di PDF.")
    body = full_text[start_idx:]

    # Pecah berdasarkan "Pasal <angka>" di awal baris
    matches = list(re.finditer(r"(?m)^\s*Pasal\s+(\d+)\s*$", body))
    if len(matches) != 22:
        raise RuntimeError(f"Jumlah pasal terdeteksi {len(matches)}, seharusnya 22.")

    clauses = []
    for i, m in enumerate(matches):
        num = int(m.group(1))
        chunk_start = m.end()
        chunk_end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        raw_chunk = body[chunk_start:chunk_end]
        cleaned = strip_trailing_bab_header(clean_article_text(raw_chunk))

        clauses.append(
            {
                "id": f"permenpan-10-2026:p{num}",
                "documentId": "permenpan-10-2026",
                "articleLabel": f"Pasal {num}",
                "sectionTitle": SECTION_TITLES[num],
                "verbatimText": cleaned,
                "steSummary": STE_SUMMARIES[num],
                "keywords": KEYWORDS[num],
                "effectiveDate": "2026-07-08",
                "status": "berlaku",
            }
        )

    doc = {
        "id": "permenpan-10-2026",
        "shortTitle": "PermenPAN-RB No. 10 Tahun 2026 (PKPP)",
        "officialTitle": "Peraturan Menteri Pendayagunaan Aparatur Negara dan Reformasi Birokrasi Republik Indonesia Nomor 10 Tahun 2026 tentang Jabatan Fungsional Penata Kelola Pengawasan Pemilihan Umum",
        "layer": "permenpan_pkpp",
        "number": "10",
        "year": 2026,
        "effectiveDate": "2026-07-08",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/351341/permen-panrb-no-10-tahun-2026",
        "verificationStatus": "draft",
        "notes": "Diekstrak verbatim dari sources/01-permenpan-rb-10-2026-pkpp.pdf (ditetapkan 6 Juli 2026, diundangkan 8 Juli 2026, BN 2026 No. 455). Mencabut PermenPAN-RB No. 41 Tahun 2022 (Pasal 21). Ubah verificationStatus ke 'verified' setelah ditinjau pengguna.",
        "clauses": clauses,
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)

    print(f"OK: {len(clauses)} pasal diekstrak ke {OUT_PATH}")


if __name__ == "__main__":
    main()
