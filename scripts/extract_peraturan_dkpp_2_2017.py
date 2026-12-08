"""
Ekstraktor resmi Peraturan DKPP RI Nomor 2 Tahun 2017 tentang Kode Etik dan
Pedoman Perilaku Penyelenggara Pemilihan Umum (26 Pasal, 6 BAB) ke
content/regulations/peraturan-dkpp-2-2017-kode-etik.json.
"""

import json
import os
import re
from pypdf import PdfReader

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF_PATH = os.path.join(ROOT, "sources", "13-peraturan-dkpp-2-2017-kode-etik.pdf")
OUT_PATH = os.path.join(ROOT, "content", "regulations", "peraturan-dkpp-2-2017-kode-etik.json")

STOPWORDS = {
    "yang", "dan", "atau", "dalam", "pada", "untuk", "dengan", "dari", "oleh",
    "sebagai", "sebagaimana", "dimaksud", "ayat", "pasal", "huruf", "angka",
    "adalah", "yaitu", "tersebut", "dapat", "harus", "wajib", "tidak", "atas",
    "sesuai", "ketentuan", "peraturan", "perundang", "undangan", "nomor", "tahun",
    "tentang", "bahwa", "agar", "setiap", "secara", "paling", "lebih", "lain",
    "antara", "meliputi", "melakukan", "dilakukan", "dilaksanakan", "terdiri",
    "dalam", "hal", "bagi", "ke", "di", "ini", "itu", "akan", "telah", "serta",
    "pemilu", "penyelenggara", "pemilihan", "umum", "penyelenggaraan",
}


def clean_text(raw: str) -> str:
    lines = []
    for line in raw.splitlines():
        s = line.strip()
        if not s:
            continue
        if re.match(r"^-\s*\d+\s*-$", s):
            continue
        lines.append(s)
    return "\n".join(lines)


def summarize_clause(text: str) -> str:
    # Ambil kalimat pertama non-kosong setelah kepala pasal
    flat = re.sub(r"\s+", " ", text).strip()
    parts = re.split(r"(?<=\.)\s+", flat)
    for p in parts:
        if len(p) > 25:
            return p[:220] + ("..." if len(p) > 220 else "")
    return flat[:200]


def extract_keywords(text: str) -> list[str]:
    words = re.findall(r"[a-zA-Z]{4,}", text.lower())
    seen: list[str] = []
    for w in words:
        if w in STOPWORDS or w in seen:
            continue
        seen.append(w)
        if len(seen) >= 7:
            break
    return seen


def main() -> None:
    reader = PdfReader(PDF_PATH)
    pages_text = [clean_text(p.extract_text() or "") for p in reader.pages]
    full_text = "\n".join(pages_text)

    # Potong bagian pembuka sebelum BAB I dan penutup setelah Pasal 26
    start_idx = full_text.find("BAB I")
    end_idx = full_text.find("Agar setiap orang mengetahuinya")
    if start_idx == -1 or end_idx == -1:
        raise ValueError("Batas BAB I atau penutup tidak ditemukan di PDF Peraturan DKPP 2/2017")
    body = full_text[start_idx:end_idx].strip()

    lines = body.splitlines()
    bab_map: dict[int, str] = {}
    current_bab = ""
    i = 0
    pasal_blocks: list[tuple[int, str, str]] = []

    pasal_re = re.compile(r"^Pasal\s+(\d+)\s*$")
    bab_re = re.compile(r"^BAB\s+[IVXLC]+\s*$")

    current_num: int | None = None
    current_bab_label = ""
    buf: list[str] = []

    while i < len(lines):
        line = lines[i].strip()
        if bab_re.match(line):
            # Gabungkan judul BAB pada baris berikutnya
            title_parts = [line]
            j = i + 1
            while j < len(lines) and not pasal_re.match(lines[j].strip()) and not bab_re.match(lines[j].strip()):
                nxt = lines[j].strip()
                if nxt:
                    title_parts.append(nxt)
                if len(title_parts) >= 3 or nxt.endswith("PEMILU"):
                    j += 1
                    break
                j += 1
            current_bab = f"{title_parts[0]}: {' '.join(title_parts[1:])}".strip(": ")
            i = j
            continue

        m = pasal_re.match(line)
        if m:
            if current_num is not None and buf:
                pasal_blocks.append((current_num, current_bab_label, "\n".join(buf).strip()))
            current_num = int(m.group(1))
            current_bab_label = current_bab
            buf = [line]
            i += 1
            continue

        if current_num is not None:
            buf.append(line)
        i += 1

    if current_num is not None and buf:
        pasal_blocks.append((current_num, current_bab_label, "\n".join(buf).strip()))

    clauses = []
    for num, bab_title, raw_block in pasal_blocks:
        # Rapikan pemenggalan baris di tengah kalimat
        cleaned_lines = []
        for ln in raw_block.splitlines():
            s = re.sub(r"[ \t]{2,}", " ", ln).strip()
            cleaned_lines.append(s)
        verbatim = "\n".join(cleaned_lines)
        # Perbaiki penempelan spasi yang kadang muncul di PDF ("PenyelenggaraPemilu" -> biarkan verbatim minimal, hanya rapikan spasi berlebih)
        clauses.append({
            "id": f"peraturan-dkpp-2-2017:p{num}",
            "documentId": "peraturan-dkpp-2-2017",
            "articleLabel": f"Pasal {num}",
            "sectionTitle": bab_title or "Peraturan DKPP No. 2 Tahun 2017",
            "verbatimText": verbatim,
            "steSummary": summarize_clause(verbatim),
            "keywords": extract_keywords(verbatim),
            "effectiveDate": "2017-09-28",
            "status": "berlaku",
        })

    doc = {
        "id": "peraturan-dkpp-2-2017",
        "shortTitle": "Peraturan DKPP No. 2 Tahun 2017 (Kode Etik)",
        "officialTitle": "Peraturan Dewan Kehormatan Penyelenggara Pemilihan Umum Republik Indonesia Nomor 2 Tahun 2017 tentang Kode Etik dan Pedoman Perilaku Penyelenggara Pemilihan Umum",
        "layer": "peraturan_dkpp",
        "number": "2",
        "year": 2017,
        "effectiveDate": "2017-09-28",
        "status": "berlaku",
        "sourceUrl": "https://dkpp.go.id/wp-content/uploads/2018/11/peraturandkppnomor2tentangkodeetik.pdf",
        "verificationStatus": "draft",
        "notes": "Pedoman primer Kode Etik dan Pedoman Perilaku Penyelenggara Pemilu (mencabut Peraturan Bersama 13/11/1 Tahun 2012). Diundangkan 28 September 2017 (BNRI 2017 No. 1338).",
        "clauses": clauses,
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)

    print(f"BERHASIL: {len(clauses)} pasal diekstrak ke {OUT_PATH}")
    if len(clauses) != 26:
        raise AssertionError(f"Jumlah pasal harus 26, ditemukan {len(clauses)}")


if __name__ == "__main__":
    main()
