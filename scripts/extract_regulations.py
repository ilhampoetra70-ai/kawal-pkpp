"""
Ekstraktor umum PDF regulasi resmi Indonesia (JDIH) ke format JSON
sesuai kontrak schemas/types.ts.

Menangani:
- Peraturan standar (Pasal 1, Pasal 2, ...) dengan pelacakan judul BAB otomatis
- Peraturan perubahan (Pasal I, Pasal II) agar isi perubahan utuh verbatim
- Pembersihan nomor halaman, watermark JDIH, dan pemotongan sebelum bagian Penutup/Lampiran
"""

import json
import os
import re
import pypdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCES_DIR = os.path.join(ROOT, "sources")
OUT_DIR = os.path.join(ROOT, "content", "regulations")

STOPWORDS = {
    "yang", "dan", "atau", "dalam", "pada", "untuk", "dengan", "dari", "oleh",
    "sebagai", "sebagaimana", "dimaksud", "ayat", "pasal", "huruf", "angka",
    "adalah", "yaitu", "tersebut", "dapat", "harus", "wajib", "tidak", "atas",
    "sesuai", "ketentuan", "peraturan", "perundang", "undangan", "nomor", "tahun",
    "tentang", "bahwa", "agar", "setiap", "secara", "paling", "lebih", "lain",
    "antara", "meliputi", "melakukan", "dilakukan", "dilaksanakan", "terdiri",
    "setelah", "sebelum", "apabila", "dalam", "hal", "bagi", "ke", "di", "ini",
    "itu", "akan", "telah", "belum", "serta", "maupun", "bukan", "hanya",
}

WATERMARK_PATTERNS = [
    re.compile(r"(?i)^https?://\S+$"),
    re.compile(r"(?i)^(www\.)?(jdih\.|peraturan\.)\S+$"),
    re.compile(r"(?i)^\.id/?$"),
    re.compile(r"^-\s*\d+\s*-$"),
    re.compile(r"^_{3,}$"),
    re.compile(r"^\d{4},\s*No\.\s*\d+(?:\s*-\d+-)?$"),
]

DOCS = [
    {
        "pdf": "02-uu-7-2017-pemilu.pdf",
        "out": "uu-7-2017-pemilu.json",
        "mode": "numbered",
        "id": "uu-7-2017-pemilu",
        "shortTitle": "UU No. 7 Tahun 2017 (Pemilu)",
        "officialTitle": "Undang-Undang Republik Indonesia Nomor 7 Tahun 2017 tentang Pemilihan Umum",
        "layer": "uu_pemilu",
        "number": "7",
        "year": 2017,
        "effectiveDate": "2017-08-16",
        "status": "diubah",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/37644/uu-no-7-tahun-2017",
        "notes": "Batang tubuh UU No. 7 Tahun 2017 (LN 2017 No. 182). Diubah sebagian oleh UU No. 7 Tahun 2023 (Penetapan Perppu No. 1 Tahun 2022) dan sejumlah Putusan MK.",
    },
    {
        "pdf": "03-perbawaslu-7-2022-penanganan-pelanggaran.pdf",
        "out": "perbawaslu-7-2022-penanganan-pelanggaran.json",
        "mode": "numbered",
        "id": "perbawaslu-7-2022",
        "shortTitle": "Perbawaslu No. 7 Tahun 2022 (Penanganan Pelanggaran)",
        "officialTitle": "Peraturan Badan Pengawas Pemilihan Umum Republik Indonesia Nomor 7 Tahun 2022 tentang Penanganan Temuan dan Laporan Pelanggaran Pemilihan Umum",
        "layer": "perbawaslu",
        "number": "7",
        "year": 2022,
        "effectiveDate": "2022-10-20",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/254617/peraturan-bawaslu-no-7-tahun-2022",
        "notes": "Pedoman utama penanganan temuan dan laporan pelanggaran Pemilu. Mencabut Perbawaslu 7/2018 dan Perbawaslu 4/2019.",
    },
    {
        "pdf": "04-perbawaslu-1-2025-pengawasan-pdpb.pdf",
        "out": "perbawaslu-1-2025-pengawasan-pdpb.json",
        "mode": "numbered",
        "id": "perbawaslu-1-2025",
        "shortTitle": "Perbawaslu No. 1 Tahun 2025 (Pengawasan PDPB)",
        "officialTitle": "Peraturan Badan Pengawas Pemilihan Umum Republik Indonesia Nomor 1 Tahun 2025 tentang Pengawasan Pemutakhiran Data Pemilih Berkelanjutan",
        "layer": "perbawaslu",
        "number": "1",
        "year": 2025,
        "effectiveDate": "2025-09-01",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/328882/peraturan-bawaslu-no-1-tahun-2025",
        "notes": "Pedoman pengawasan Pemutakhiran Data Pemilih Berkelanjutan (PDPB) pada masa non-tahapan.",
    },
    {
        "pdf": "05-pkpu-1-2025-pdpb.pdf",
        "out": "pkpu-1-2025-pdpb.json",
        "mode": "numbered",
        "id": "pkpu-1-2025",
        "shortTitle": "PKPU No. 1 Tahun 2025 (PDPB)",
        "officialTitle": "Peraturan Komisi Pemilihan Umum Nomor 1 Tahun 2025 tentang Pemutakhiran Data Pemilih Berkelanjutan",
        "layer": "pkpu",
        "number": "1",
        "year": 2025,
        "effectiveDate": "2025-03-19",
        "status": "diubah",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/316785/peraturan-kpu-no-1-tahun-2025",
        "notes": "Diubah sebagian oleh PKPU No. 1 Tahun 2026 (lihat pkpu-1-2026-perubahan-pdpb.json). Mencabut PKPU No. 6 Tahun 2021.",
    },
    {
        "pdf": "06-uu-7-2023-perubahan-uu-pemilu.pdf",
        "out": "uu-7-2023-perubahan-uu-pemilu.json",
        "mode": "numbered",
        "id": "uu-7-2023-pemilu",
        "shortTitle": "UU No. 7 Tahun 2023 (Perubahan UU Pemilu)",
        "officialTitle": "Undang-Undang Republik Indonesia Nomor 7 Tahun 2023 tentang Penetapan Peraturan Pemerintah Pengganti Undang-Undang Nomor 1 Tahun 2022 tentang Perubahan atas Undang-Undang Nomor 7 Tahun 2017 tentang Pemilihan Umum Menjadi Undang-Undang",
        "layer": "uu_pemilu",
        "number": "7",
        "year": 2023,
        "effectiveDate": "2023-05-04",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/249312/uu-no-7-tahun-2023-penetapan-peraturan-pemerintah-pengganti-undang-undang-nomor",
        "notes": "Menetapkan Perppu No. 1 Tahun 2022 menjadi UU. Catatan: lapisan teks PDF sumber mengandung OCR ringan; verifikasi manual wajib sebelum dipakai pada soal.",
    },
    {
        "pdf": "07-pkpu-1-2026-perubahan-pdpb.pdf",
        "out": "pkpu-1-2026-perubahan-pdpb.json",
        "mode": "roman",
        "id": "pkpu-1-2026",
        "shortTitle": "PKPU No. 1 Tahun 2026 (Perubahan PDPB)",
        "officialTitle": "Peraturan Komisi Pemilihan Umum Nomor 1 Tahun 2026 tentang Perubahan atas Peraturan Komisi Pemilihan Umum Nomor 1 Tahun 2025 tentang Pemutakhiran Data Pemilih Berkelanjutan",
        "layer": "pkpu",
        "number": "1",
        "year": 2026,
        "effectiveDate": "2026-07-01",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/354327/peraturan-kpu-no-1-tahun-2026",
        "notes": "Mengubah sebagian ketentuan PKPU No. 1 Tahun 2025 tentang PDPB (BN 2026 No. 470).",
    },
    {
        "pdf": "08-perbawaslu-5-2022-pengawasan-pemilu.pdf",
        "out": "perbawaslu-5-2022-pengawasan-pemilu.json",
        "mode": "numbered",
        "id": "perbawaslu-5-2022",
        "shortTitle": "Perbawaslu No. 5 Tahun 2022 (Pengawasan Pemilu)",
        "officialTitle": "Peraturan Badan Pengawas Pemilihan Umum Republik Indonesia Nomor 5 Tahun 2022 tentang Pengawasan Penyelenggaraan Pemilihan Umum",
        "layer": "perbawaslu",
        "number": "5",
        "year": 2022,
        "effectiveDate": "2022-10-12",
        "status": "diubah",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/254603/peraturan-bawaslu-no-5-tahun-2022",
        "notes": "Diubah sebagian oleh Perbawaslu No. 2 Tahun 2024 (lihat perbawaslu-2-2024-perubahan-pengawasan-pemilu.json). Mencabut Perbawaslu 21/2018.",
    },
    {
        "pdf": "09-perbawaslu-8-2022-pelanggaran-administratif.pdf",
        "out": "perbawaslu-8-2022-pelanggaran-administratif.json",
        "mode": "numbered",
        "id": "perbawaslu-8-2022",
        "shortTitle": "Perbawaslu No. 8 Tahun 2022 (Pelanggaran Administratif)",
        "officialTitle": "Peraturan Badan Pengawas Pemilihan Umum Republik Indonesia Nomor 8 Tahun 2022 tentang Penyelesaian Pelanggaran Administratif Pemilihan Umum",
        "layer": "perbawaslu",
        "number": "8",
        "year": 2022,
        "effectiveDate": "2022-10-20",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/263970/peraturan-bawaslu-no-8-tahun-2022",
        "notes": "Pedoman penyelesaian pelanggaran administratif Pemilu (BN 2022 No. 1074). Mencabut Perbawaslu 8/2018.",
    },
    {
        "pdf": "10-perbawaslu-9-2022-sengketa-proses.pdf",
        "out": "perbawaslu-9-2022-sengketa-proses.json",
        "mode": "numbered",
        "id": "perbawaslu-9-2022",
        "shortTitle": "Perbawaslu No. 9 Tahun 2022 (Sengketa Proses)",
        "officialTitle": "Peraturan Badan Pengawas Pemilihan Umum Republik Indonesia Nomor 9 Tahun 2022 tentang Tata Cara Penyelesaian Sengketa Proses Pemilihan Umum",
        "layer": "perbawaslu",
        "number": "9",
        "year": 2022,
        "effectiveDate": "2022-10-20",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/263972/peraturan-bawaslu-no-9-tahun-2022",
        "notes": "Pedoman penyelesaian sengketa proses Pemilu. Mencabut Perbawaslu 18/2017 beserta perubahannya.",
    },
    {
        "pdf": "11-perbawaslu-2-2024-perubahan-pengawasan-pemilu.pdf",
        "out": "perbawaslu-2-2024-perubahan-pengawasan-pemilu.json",
        "mode": "roman",
        "id": "perbawaslu-2-2024",
        "shortTitle": "Perbawaslu No. 2 Tahun 2024 (Perubahan Pengawasan Pemilu)",
        "officialTitle": "Peraturan Badan Pengawas Pemilihan Umum Republik Indonesia Nomor 2 Tahun 2024 tentang Perubahan atas Peraturan Badan Pengawas Pemilihan Umum Nomor 5 Tahun 2022 tentang Pengawasan Penyelenggaraan Pemilihan Umum",
        "layer": "perbawaslu",
        "number": "2",
        "year": 2024,
        "effectiveDate": "2024-02-01",
        "status": "berlaku",
        "sourceUrl": "https://peraturan.bpk.go.id/Details/294172/peraturan-bawaslu-no-2-tahun-2024",
        "notes": "Mengubah sebagian ketentuan Perbawaslu No. 5 Tahun 2022 tentang Pengawasan Penyelenggaraan Pemilihan Umum.",
    },
]


def is_watermark(line: str) -> bool:
    for pat in WATERMARK_PATTERNS:
        if pat.match(line):
            return True
    return False


def clean_text_block(raw: str) -> str:
    lines = []
    for line in raw.splitlines():
        s = line.strip()
        if not s or is_watermark(s):
            continue
        # Hapus fragmen watermark di awal baris seperti ".id/ "
        s = re.sub(r"^\.id/\s*", "", s)
        if not s:
            continue
        lines.append(s)

    # Potong jika bertemu penutup resmi sebelum Lampiran
    cleaned = []
    for s in lines:
        if re.match(r"^(Agar setiap orang mengetahuinya|Ditetapkan di Jakarta)", s):
            break
        cleaned.append(s)

    item_start = re.compile(r"^(\(\d+\)|[a-z]\.|\d+\.|Pasal\s+\d+[A-Z]?)\s*")
    merged = []
    for s in cleaned:
        if not merged:
            merged.append(s)
        elif item_start.match(s):
            merged.append("\n" + s)
        elif merged[-1].endswith("-"):
            merged[-1] = merged[-1] + s
        else:
            merged[-1] = merged[-1] + " " + s

    text = "".join(merged)
    text = re.sub(r"\s*\b\d{4},\s*No\.\s*\d+\s*-\d+-", "", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"perundang-\s+undangan", "perundang-undangan", text)
    return text.strip()


def strip_trailing_structure(text: str) -> str:
    # Hapus judul BAB / Bagian / Paragraf / BUKU yang menempel di ekor teks sebelum Pasal berikutnya
    m = re.search(
        r"(?:\n|\s)+(BUKU\s+[A-Z]+|BAB\s+[IVXLC]+|Bagian\s+Ke[a-z]+|Paragraf\s+\d+)\b.*$",
        text,
        re.DOTALL,
    )
    if m:
        return text[: m.start()].strip()
    return text.strip()


def extract_keywords(text: str, limit: int = 8):
    words = re.findall(r"[a-zA-Z]{4,}", text.lower())
    freq = {}
    for w in words:
        if w in STOPWORDS:
            continue
        freq[w] = freq.get(w, 0) + 1
    ranked = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))
    return [w for w, _ in ranked[:limit]]


def make_ste_summary(text: str) -> str:
    flat = re.sub(r"\s+", " ", text).strip()
    if flat.startswith("Dalam Peraturan") or flat.startswith("Dalam Undang-Undang"):
        return (flat[:175].rsplit(" ", 1)[0] + "...") if len(flat) > 175 else flat
    m = re.search(
        r"^(.{35,190}?(?<!\b[a-z])(?<!\b\d)(?<!\bNo)(?<!\bHuruf)[\.\;])(?:\s|$)",
        flat,
    )
    if m:
        return m.group(1).strip()
    return (flat[:175].rsplit(" ", 1)[0] + "...") if len(flat) > 175 else flat


def build_bab_index(body: str):
    """Peta posisi karakter -> judul BAB terdekat untuk mengisi sectionTitle."""
    babs = []
    for m in re.finditer(
        r"(?m)^\s*(BAB\s+[IVXLC]+)\s*\n\s*([A-Z0-9 ,/\-\(\)]+(?:\n\s*[A-Z0-9 ,/\-\(\)]+)?)",
        body,
    ):
        raw_title = f"{m.group(1)}: {m.group(2)}"
        raw_title = re.split(r"\n\s*(?:Pasal|Bagian|Paragraf)\b", raw_title)[0]
        raw_title = re.split(r"\b(?:Pasal|Bagian|Paragraf)\b", raw_title)[0]
        title = re.sub(r"\s+", " ", raw_title).strip(" ,:-")
        title = re.sub(r"\s+[A-Z]$", "", title)
        babs.append((m.start(), title))
    return babs


def find_bab_for_pos(babs, pos: int) -> str:
    current = ""
    for bpos, title in babs:
        if bpos <= pos:
            current = title
        else:
            break
    return current


def extract_document(spec: dict):
    pdf_path = os.path.join(SOURCES_DIR, spec["pdf"])
    reader = pypdf.PdfReader(pdf_path)
    full_text = "\n".join((p.extract_text() or "") for p in reader.pages)

    # Mulai dari "MEMUTUSKAN:" agar bagian Menimbang/Mengingat tidak ikut terpecah
    dec_idx = full_text.find("MEMUTUSKAN")
    body = full_text[dec_idx:] if dec_idx != -1 else full_text

    # Potong keras sebelum "Agar setiap orang mengetahuinya" agar Lampiran/Formulir tidak ikut terpecah sebagai Pasal
    end_m = re.search(r"Agar\s+setiap\s+orang\s+mengetahuinya", body)
    if end_m:
        body = body[: end_m.start()]

    babs = build_bab_index(body)

    if spec["mode"] == "roman":
        pattern = re.compile(r"(?m)^\s*Pasal\s+(I|II|III|IV|V)\s*$")
    else:
        pattern = re.compile(r"(?m)^\s*Pasal\s+(\d+[A-Z]?)\s*$")

    matches = list(pattern.finditer(body))
    clauses = []
    seen_ids = set()

    for i, m in enumerate(matches):
        label_num = m.group(1)
        clause_id = f"{spec['id']}:p{label_num.lower()}"
        if clause_id in seen_ids:
            # Hindari duplikasi bila teks menyebut "Pasal X" di baris terpisah dalam kutipan/lampiran
            continue
        seen_ids.add(clause_id)

        chunk_start = m.end()
        chunk_end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        raw_chunk = body[chunk_start:chunk_end]
        cleaned = clean_text_block(raw_chunk)
        if spec["mode"] == "numbered":
            cleaned = strip_trailing_structure(cleaned)

        sec_title = find_bab_for_pos(babs, m.start()) or f"Pasal {label_num}"

        clauses.append(
            {
                "id": clause_id,
                "documentId": spec["id"],
                "articleLabel": f"Pasal {label_num}",
                "sectionTitle": sec_title,
                "verbatimText": cleaned,
                "steSummary": make_ste_summary(cleaned),
                "keywords": extract_keywords(cleaned),
                "effectiveDate": spec["effectiveDate"],
                "status": "berlaku" if spec["status"] == "berlaku" else "berlaku",
            }
        )

    doc = {
        "id": spec["id"],
        "shortTitle": spec["shortTitle"],
        "officialTitle": spec["officialTitle"],
        "layer": spec["layer"],
        "number": spec["number"],
        "year": spec["year"],
        "effectiveDate": spec["effectiveDate"],
        "status": spec["status"],
        "sourceUrl": spec["sourceUrl"],
        "verificationStatus": "draft",
        "notes": spec["notes"],
        "clauses": clauses,
    }

    out_path = os.path.join(OUT_DIR, spec["out"])
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)

    return spec["out"], len(clauses), len(reader.pages)


def main():
    for spec in DOCS:
        out_name, count, pages = extract_document(spec)
        print(f"OK: {out_name:<48} | {count:>4} pasal | {pages:>3} hlm")


if __name__ == "__main__":
    main()
