"""
Ekstraktor kutipan verbatim buku Filsafat Pemilu (Prof. Dr. Teguh Prasetyo / DKPP RI, 2018)
dari sources/12-dkpp-2019-filsafat-pemilu.pdf ke content/regulations/dkpp-2019-filsafat-pemilu.json.
"""

import json
import os
import re
from pypdf import PdfReader

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF_PATH = os.path.join(ROOT, "sources", "12-dkpp-2019-filsafat-pemilu.pdf")
OUT_PATH = os.path.join(ROOT, "content", "regulations", "dkpp-2019-filsafat-pemilu.json")

LIGATURE_FIXES = [
    (r"\bfi\s+ls", "fils"),
    (r"\bFi\s+ls", "Fils"),
    (r"\bfi\s+lo", "filo"),
    (r"\bFi\s+lo", "Filo"),
    (r"\bBerfi\s+ls", "Berfils"),
    (r"\bberfi\s+ls", "berfils"),
    (r"\bkeﬁ\s+ls", "kefils"),
    (r"\bkefi\s+ls", "kefils"),
    (r"\befi\s+sien", "efisien"),
    (r"\bEfi\s+sien", "Efisien"),
    (r"\bdignifi\s+ed", "dignified"),
    (r"\bDignifi\s+ed", "Dignified"),
    (r"\bidentifi\s+kasi", "identifikasi"),
    (r"\bsignifi\s+kan", "signifikan"),
    (r"\bSignifi\s+kan", "Signifikan"),
    (r"\bjustifi\s+kasi", "justifikasi"),
    (r"\bfalsifi\s+kasi", "falsifikasi"),
    (r"\bpersonifi\s+kasi", "personifikasi"),
    (r"\binfl\s+uence", "influence"),
    (r"\bfi\s+rmed", "firmed"),
    (r"\bdefi\s+nisi", "definisi"),
    (r"\bgrafi\s+ndo", "grafindo"),
    (r"\bGrafi\s+ndo", "Grafindo"),
    (r"Daft\s+ar", "Daftar"),
    (r"daft\s+ar", "daftar"),
    (r"\bfi\s+ksasi", "fiksasi"),
    (r"\bfi\s+nal", "final"),
    (r"\bFi\s+nal", "Final"),
    (r"(\w+)\s*fi\s+s\b", r"\1fis"),
    ("ﬁ", "fi"),
    ("ﬂ", "fl"),
]


def clean_pdf_page(raw: str) -> str:
    lines = []
    for line in raw.splitlines():
        s = line.strip()
        # Buang baris header/running head InDesign berkode simbol privat / angka romawi
        if not s:
            lines.append("")
            continue
        if any(0xF000 <= ord(ch) <= 0xF0FF for ch in s):
            continue
        if re.match(r"^(?:BAB\s+[IVXLC]+|[0-9]+)$", s):
            continue
        lines.append(s)

    # Gabungkan baris dengan mempertahankan batas paragraf dan perbaikan hyphenation
    paragraphs = []
    buf = []
    for s in lines:
        if s == "":
            if buf:
                paragraphs.append(" ".join(buf))
                buf = []
            continue
        if buf and buf[-1].endswith("-") and not buf[-1].endswith("--"):
            # Hyphenation akhir baris: cek apakah kata majemuk seperti UU-Pemilu
            prev = buf[-1]
            if prev.endswith(("UU-", "DKPP-", "DPR-", "KPU-", "ke-")):
                buf[-1] = prev + s
            else:
                buf[-1] = prev[:-1] + s
        else:
            buf.append(s)
    if buf:
        paragraphs.append(" ".join(buf))

    text = "\n\n".join(paragraphs)
    for pat, rep in LIGATURE_FIXES:
        text = re.sub(pat, rep, text)
    # Penanganan umum ligatur fi/fl yang terpecah di tengah kata InDesign
    text = re.sub(r"([a-zA-Z]{2,})fi\s+([a-z]{2,})", r"\1fi\2", text)
    text = re.sub(r"([a-zA-Z]{2,})fl\s+([a-z]{2,})", r"\1fl\2", text)
    text = re.sub(r"\bfi\s+(ls[a-z]+)", r"fi\1", text, flags=re.IGNORECASE)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_range(reader: PdfReader, pdf_pages: list[int], start_anchor: str, end_anchor: str | None = None) -> str:
    chunks = [clean_pdf_page(reader.pages[p - 1].extract_text() or "") for p in pdf_pages]
    joined = "\n\n".join(c for c in chunks if c)
    # Rapikan penyambungan kalimat antarhalaman jika tidak berakhir tanda baca
    joined = re.sub(r"([a-z0-9,])\n\n([a-z])", r"\1 \2", joined)
    idx = joined.find(start_anchor)
    if idx == -1:
        raise ValueError(f"Anchor awal tidak ditemukan: {start_anchor!r}\nPreview:\n{joined[:600]}")
    sub = joined[idx:]
    if end_anchor:
        eidx = sub.find(end_anchor)
        if eidx == -1:
            raise ValueError(f"Anchor akhir tidak ditemukan: {end_anchor!r}\nPreview:\n{sub[:800]}")
        sub = sub[: eidx + len(end_anchor)]
    return re.sub(r"[ \t]{2,}", " ", sub).strip()


def main() -> None:
    reader = PdfReader(PDF_PATH)

    specs = [
        {
            "id": "dkpp-filsafat-2018:pengantar-jangkar",
            "articleLabel": "Kata Pengantar (hal. vii–viii)",
            "sectionTitle": "Filsafat Pemilu sebagai Jangkar di Dasar Lautan",
            "pdf_pages": [7, 8],
            "start": "Buku ini pun ditulis, dan pada kesempatan ini saya hantarkan",
            "end": "undang-undang harus mengikuti tuntutan jaman dan peradaban.",
            "steSummary": "Filsafat Pemilu merumuskan hakikat, etika, dan moralitas hukum yang tetap seperti jangkar meski undang-undang Pemilu berganti mengikuti zaman.",
            "keywords": ["filsafat pemilu", "jangkar", "kedaulatan rakyat", "volksgeist", "keadilan bermartabat"],
        },
        {
            "id": "dkpp-filsafat-2018:bab1-ciri-filsafat",
            "articleLabel": "Bab I (hal. 2–5)",
            "sectionTitle": "Ciri Berpikir Kefilsafatan & Hukum Pemilu",
            "pdf_pages": [14, 15, 16, 17],
            "start": "Pertama, berpikir secara kefilsafatan atau berfilsafat dicirikan dengan berpikir secara radikal.",
            "end": "etika yang ada di dalam hukum, jika hal itu berarti bahwa filsafat tersebut adalah filsafat hukum (jurisprudence).",
            "steSummary": "Berpikir kefilsafatan berciri radikal (radix/akar), universal, konseptual, koheren, sistematik, komprehensif, bebas sekat primordial, dan bertanggung jawab pada hukum.",
            "keywords": ["radikal", "radix", "sistematik", "aksiologi", "bebas", "tanggung jawab"],
        },
        {
            "id": "dkpp-filsafat-2018:bab1-kedaulatan-perwakilan",
            "articleLabel": "Bab I.B (hal. 8–10)",
            "sectionTitle": "Asas Kedaulatan Rakyat & Demokrasi Perwakilan",
            "pdf_pages": [20, 21, 22],
            "start": "Sistem Pemilu, dalam hal ini UU-Pemilu, umumnya dipahami dengan berangkat dari suatu pemahaman akan suatu unsur yang sangat penting",
            "end": "memiliki kewenangan untuk bertindak atas nama rakyat, yang sebagian di antaranya tidak memillih, karena tidak memenuhi persyartan menurut hukum yang berlaku",
            "steSummary": "Kedaulatan rakyat sebagai pemegang kuasa tertinggi tidak mungkin dijalankan secara langsung murni di negara sebesar NKRI, sehingga melahirkan demokrasi perwakilan.",
            "keywords": ["kedaulatan rakyat", "demokrasi perwakilan", "representative democracy", "plato", "nkri"],
        },
        {
            "id": "dkpp-filsafat-2018:bab2-keadilan-bermartabat",
            "articleLabel": "Bab II.A (hal. 14–18)",
            "sectionTitle": "Premis Filsafat Pemilu Bermartabat & Volksgeist Pancasila",
            "pdf_pages": [26, 27, 28, 29, 30],
            "start": "Filsafat Pemilihan Umum (Pemilu) atau apa yang disebut dalam buku ini sebagai Filsafat Pemilu",
            "end": "tidak dapat diubah, sekalipun dia ada di dalam peraturan perundang-undangan yang diderivasi dari Pancasila.",
            "steSummary": "Filsafat Pemilu Bermartabat berdiri di atas Pancasila sebagai Volksgeist dan sumber dari segala sumber hukum, yang berwujud konkret dalam UU Pemilu dan aturan pelaksananya.",
            "keywords": ["keadilan bermartabat", "volksgeist", "pancasila", "premis", "uu pemilu"],
        },
        {
            "id": "dkpp-filsafat-2018:bab2-rahmat-tujuan-nasional",
            "articleLabel": "Bab II.A (hal. 18–21)",
            "sectionTitle": "Rahmat Tuhan, Tujuan Nasional UUD 1945 & Pengaturan Hukum Pemilu",
            "pdf_pages": [30, 31, 32],
            "start": "Secara filosofis Pemilu diadakan karena dilatarbelakangi oleh sejumlah pertimbangan.",
            "end": "sebagai landasan hukum bagi pemilihan umum secara serentak.12",
            "steSummary": "Pemilu diadakan untuk menjaga cita-cita nasional Pembukaan UUD 1945 berlandaskan rahmat Tuhan Yang Maha Esa serta menjamin kedaulatan rakyat dan kepastian hukum.",
            "keywords": ["rahmat tuhan", "pembukaan uud 1945", "tujuan nasional", "konsiderans", "pemilu serentak"],
        },
        {
            "id": "dkpp-filsafat-2018:bab2-asas-tujuan-pemilu",
            "articleLabel": "Bab II.D (hal. 43 & 45)",
            "sectionTitle": "Asas LUBER JURDIL, In Claris Non Interpretatio & Tujuan Pasal 4",
            "pdf_pages": [55, 57],
            "start": "Diatur dalam Pasal 2 UU-Pemilu bahwa Pemilu dilaksanakan berdasarkan asas langsung, umum, bebas, rahasia, jujur, dan adil.",
            "end": "mewujudkan Pemilu yang efektif dan efisien.",
            "steSummary": "Asas LUBER JURDIL Pasal 2 berprinsip in claris non interpretatio dan menuntut kepatuhan mutlak; Pasal 4 menetapkan 5 tujuan pengaturan penyelenggaraan Pemilu.",
            "keywords": ["luber jurdil", "in claris non interpretatio", "pasal 2", "pasal 4", "tujuan pemilu"],
        },
        {
            "id": "dkpp-filsafat-2018:bab2-adil-disabilitas",
            "articleLabel": "Bab II.D (hal. 43–45)",
            "sectionTitle": "Prinsip Adil, Disabilitas & Memanusiakan Manusia",
            "pdf_pages": [55, 56, 57],
            "start": "Satu dari prinsip-prinsip penyelenggaraan Pemilu dalam Pasal 3 UU-Pemilu di atas",
            "end": "Terlihat di sana keinginan dalam jiwa bangsa untuk memanusiakan manusia (nguwongke uwong).",
            "steSummary": "Dalam perspektif Keadilan Bermartabat, prinsip adil Pasal 3 UU Pemilu terhubung sistemik dengan hak penyandang disabilitas Pasal 5 untuk memanusiakan manusia.",
            "keywords": ["adil", "disabilitas", "kesempatan sama", "nguwongke uwong", "pasal 5 uu pemilu"],
        },
        {
            "id": "dkpp-filsafat-2018:bab4-bawaslu-kesatuan",
            "articleLabel": "Bab IV & Bab V (hal. 99 & 141)",
            "sectionTitle": "KPU, Bawaslu, dan DKPP sebagai Satu Kesatuan Fungsi",
            "pdf_pages": [111, 153],
            "start": "Disamping Komisi Pemilihan Umum, UU Pemilu sebagai manifestasi dari jiwa bangsa",
            "end": "bahwa Pemilu bermartabat juga bergantung pada kelembagaan Penyelenggara Pemilu yang bermartabat2.",
            "steSummary": "KPU (pelayanan), Bawaslu (pengawasan), dan DKPP (pemurnian nilai etik) membentuk satu kesatuan fungsi penyelenggaraan Pemilu yang bermartabat.",
            "keywords": ["satu kesatuan fungsi", "bawaslu", "kpu", "dkpp", "pemurnian nilai"],
        },
        {
            "id": "dkpp-filsafat-2018:bab5-dkpp-integritas",
            "articleLabel": "Bab V.B (hal. 158–160)",
            "sectionTitle": "Keterikatan Kode Etik & Empat Nilai Prinsip Integritas",
            "pdf_pages": [170, 171, 172],
            "start": "Kode Etik bersifat mengikat. Rumusan sifat Kode Etik ini mengumumkan sifat harus dipatuhi",
            "end": "dapat dipertanggungjawabkan sesuai dengan ketentuan peraturan perundang-undangan.",
            "steSummary": "Kode Etik DKPP mengikat penyelenggara termasuk jajaran sekretariat KPU dan Bawaslu, dengan prinsip integritas berupa nilai jujur, mandiri, adil, dan akuntabel.",
            "keywords": ["kode etik", "sekretariat bawaslu", "integritas", "jujur", "mandiri", "adil", "akuntabel"],
        },
        {
            "id": "dkpp-filsafat-2018:bab5-dkpp-profesionalitas",
            "articleLabel": "Bab V.B (hal. 160–161)",
            "sectionTitle": "Delapan Nilai Profesionalitas & The Rule of Ethics According to Law",
            "pdf_pages": [172, 173],
            "start": "Mengenai prinsip profesionalitas sebagai pedoman Penyelenggara Pemilu",
            "end": "mendahulukan kepentingan umum dengan cara yang aspiratif, akomodatif, dan selektif.",
            "steSummary": "Prinsip profesionalitas memuat 8 nilai hukum serta menegaskan bahwa etika penyelenggara adalah the rule of ethics according to the law.",
            "keywords": ["profesionalitas", "berkepastian hukum", "aksesibilitas", "proporsional", "kepentingan umum", "rule of ethics"],
        },
        {
            "id": "dkpp-filsafat-2018:bab5-pedoman-materiil",
            "articleLabel": "Bab V.B.3 (hal. 162–164)",
            "sectionTitle": "Pedoman Perilaku sebagai Hukum Materiil & Larangan Pembiaran",
            "pdf_pages": [174, 175, 176],
            "start": "Selama ini, sudah menjadi pemahaman umum bahwa hukum materiil sebagaimama terjelma",
            "end": "tidak boleh melakukan pembiaran terhadap semua yang dikemukakan di atas terjadi dan mengganggu netralitasnya.",
            "steSummary": "Pedoman perilaku DKPP menjadi hukum materiil untuk berbuat (to do), tidak berbuat (not to do), dan melarang pembiaran terhadap gangguan netralitas.",
            "keywords": ["hukum materiil", "netralitas", "pembiaran", "mandiri", "kesan pemihakan"],
        },
        {
            "id": "dkpp-filsafat-2018:bab14-hakikat-pelanggaran",
            "articleLabel": "Bab XIV.A–B (hal. 418–420 & 425)",
            "sectionTitle": "Hakikat Pelanggaran Pemilu, Pelanggaran Kode Etik & Sengketa Proses",
            "pdf_pages": [430, 431, 432, 437],
            "start": "BAB I mengatur tentang hakikat dari pelanggaran Pemilu. Dalam Bagian Kesatu dikemukakan aspek penanganan temuan dan laporan pelanggaran Pemilu.",
            "end": "Putusan DKPP yang final dan mengikat seperti telah dikemukakan di atas dan sifat kekuasaan DKPP yang asli telah menghalangi DKPP untuk menjadi pihak dalam Sengketa Proses Pemilu tersebut.2",
            "steSummary": "Pelanggaran Pemilu berhulu pada temuan pengawasan aktif atau laporan; pelanggaran kode etik ditangani DKPP yang putusannya final dan mengikat, terpisah dari sengketa proses.",
            "keywords": ["temuan pelanggaran", "laporan pelanggaran", "kode etik", "sengketa proses", "pasal 454"],
        },
        {
            "id": "dkpp-filsafat-2018:bab15-demokrasi-substantif-epistemik",
            "articleLabel": "Bab XV.B (hal. 459–461)",
            "sectionTitle": "Demokrasi Substantif vs Formalistis & Keadilan Epistemik Memilih",
            "pdf_pages": [471, 472, 473],
            "start": "Mobilisasi pun dilakukan, Pemilu terjatuh ke dalam demokrasi yang formalistis bukan demokrasi yang substantif atau bermartabat; money politics",
            "end": "kedua pilihan menjadi asal-asalan. Demokrasi menjadi demokrasi asal-asalan",
            "steSummary": "Mobilisasi dan politik uang menjatuhkan Pemilu ke demokrasi formalistis; memilih tanpa dasar pengetahuan memadai (epistemic justification) melahirkan demokrasi asal-asalan.",
            "keywords": ["demokrasi substantif", "demokrasi formalistis", "money politics", "epistemic justification", "votes well"],
        },
        {
            "id": "dkpp-filsafat-2018:bab15-moralitas-omisi",
            "articleLabel": "Bab XV.A, C–D (hal. 452, 457, 466, 483–484)",
            "sectionTitle": "Etika Memilih, Omisi Kolektif & Must Vote and Vote Well",
            "pdf_pages": [469, 478, 495, 496],
            "start": "Dengan demikian, yang perlu dipertahankan adalah argumentasi bahwa dalam keadaan-keadaan tertentu",
            "end": "pemberian suara dalam Pemilu dimaksud harus merupakan pemberian suara yang baik (must vote and vote well).",
            "steSummary": "Mengkritisi tesis Jason Brennan, tidak memilih dalam kondisi tertentu berarti ikut dalam omisi kolektif yang merusak; pemilih harus memilih dan memilih secara baik.",
            "keywords": ["etika memilih", "jason brennan", "omisi kolektif", "must vote and vote well", "kedaulatan rakyat"],
        },
    ]

    clauses = []
    for sp in specs:
        verbatim = extract_range(reader, sp["pdf_pages"], sp["start"], sp["end"])
        clauses.append({
            "id": sp["id"],
            "documentId": "dkpp-filsafat-2018",
            "articleLabel": sp["articleLabel"],
            "sectionTitle": sp["sectionTitle"],
            "verbatimText": verbatim,
            "steSummary": sp["steSummary"],
            "keywords": sp["keywords"],
            "effectiveDate": "2018-11-01",
            "status": "berlaku",
        })

    doc = {
        "id": "dkpp-filsafat-2018",
        "shortTitle": "Filsafat Pemilu (Prof. Teguh Prasetyo / DKPP, 2018)",
        "officialTitle": "Filsafat Pemilu — Prof. Dr. Teguh Prasetyo, S.H., M.Si (Penerbit Nusa Media & DKPP RI, 2018)",
        "layer": "literatur_pemilu",
        "number": "ISBN 978-602-6913-67-8",
        "year": 2018,
        "effectiveDate": "2018-11-01",
        "status": "berlaku",
        "sourceUrl": "https://dkpp.go.id/wp-content/uploads/2019/01/Filsafat-Pemilu.pdf",
        "verificationStatus": "draft",
        "notes": "Literatur pengayaan filosofis dan etika kepemiluan dari DKPP RI. Bukan peraturan perundang-undangan; digunakan sebagai referensi wawasan di cabang pengayaan.",
        "clauses": clauses,
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)

    print(f"BERHASIL: {len(clauses)} kutipan diekstrak ke {OUT_PATH}")
    for c in clauses:
        print(f"  - {c['id']} ({len(c['verbatimText'])} chars)")


if __name__ == "__main__":
    main()
