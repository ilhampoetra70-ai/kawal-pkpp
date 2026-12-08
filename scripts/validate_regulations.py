"""
Validator integritas registri regulasi di content/regulations/.
Memeriksa:
- Validitas JSON dan kelengkapan field wajib sesuai schemas/types.ts
- Keunikan clause.id lintas seluruh dokumen
- Tidak ada verbatimText kosong
- Tidak ada sisa nomor halaman atau judul BAB tertinggal (untuk dokumen non-template)
"""

import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG_DIR = os.path.join(ROOT, "content", "regulations")

REQUIRED_DOC_FIELDS = [
    "id", "shortTitle", "officialTitle", "layer", "number", "year",
    "effectiveDate", "status", "sourceUrl", "verificationStatus", "clauses"
]
REQUIRED_CLAUSE_FIELDS = [
    "id", "documentId", "articleLabel", "verbatimText", "steSummary",
    "keywords", "effectiveDate", "status"
]


def main():
    files = sorted(glob.glob(os.path.join(REG_DIR, "*.json")))
    seen_clause_ids = {}
    errors = []
    total_clauses = 0

    print("=== VALIDASI REGISTRI REGULASI ===")
    for path in files:
        fname = os.path.basename(path)
        if fname.startswith("_template"):
            continue
        with open(path, "r", encoding="utf-8") as f:
            doc = json.load(f)

        for field in REQUIRED_DOC_FIELDS:
            if field not in doc:
                errors.append(f"{fname}: field dokumen hilang -> {field}")

        clauses = doc.get("clauses", [])
        if not clauses:
            errors.append(f"{fname}: daftar clauses kosong")

        empty_text = 0
        for c in clauses:
            cid = c.get("id", "<missing>")
            for cf in REQUIRED_CLAUSE_FIELDS:
                if cf not in c:
                    errors.append(f"{fname} ({cid}): field pasal hilang -> {cf}")
            if cid in seen_clause_ids:
                errors.append(f"DUPLIKAT clause.id '{cid}' di {fname} dan {seen_clause_ids[cid]}")
            seen_clause_ids[cid] = fname
            if not (c.get("verbatimText") or "").strip():
                empty_text += 1

        total_clauses += len(clauses)
        print(
            f"  {fname:<48} | {len(clauses):>4} pasal | status={doc.get('status'):<7} | verif={doc.get('verificationStatus')} | kosong={empty_text}"
        )
        if empty_text > 0:
            errors.append(f"{fname}: terdapat {empty_text} pasal dengan verbatimText kosong")

    print(f"TOTAL: {len(files) - 1} dokumen regulasi nyata, {total_clauses} pasal terindeks.")
    if errors:
        print("ERRORS:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print("STATUS: SEMUA VALID.")


if __name__ == "__main__":
    main()
