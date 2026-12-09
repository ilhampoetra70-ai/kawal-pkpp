"""
Validator konten menyeluruh & pelacakan dampak regulasi (Impact Tracking).
Memvalidasi seluruh file non-template di:
- content/regulations/*.json
- content/domains/*.json
- content/checklists/*.json
"""

import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG_DIR = os.path.join(ROOT, "content", "regulations")
DOM_DIR = os.path.join(ROOT, "content", "domains")
CHK_DIR = os.path.join(ROOT, "content", "checklists")

REQUIRED_DOC_FIELDS = [
    "id", "shortTitle", "officialTitle", "layer", "number", "year",
    "effectiveDate", "status", "sourceUrl", "verificationStatus", "clauses",
]
REQUIRED_CLAUSE_FIELDS = [
    "id", "documentId", "articleLabel", "verbatimText", "steSummary",
    "keywords", "effectiveDate", "status",
]

TOKEN_RE = re.compile(r"\[\[(?:deadline|term|exception):([^\]]+)\]\]")


def check_emphasis_ratio(text: str, ctx: str, warnings: list[str]) -> None:
    plain_words = len(re.sub(r"\[\[(?:deadline|term|exception):([^\]]+)\]\]", r"\1", text).split())
    if plain_words == 0:
        return
    highlighted_words = sum(len(m.group(1).split()) for m in TOKEN_RE.finditer(text))
    ratio = highlighted_words / plain_words
    if ratio > 0.20:
        warnings.append(
            f"{ctx}: rasio penekanan {ratio:.0%} ({highlighted_words}/{plain_words} kata) melebihi 20%"
        )


def main() -> None:
    errors: list[str] = []
    warnings: list[str] = []
    impact_refs: list[str] = []

    clause_map: dict[str, dict] = {}
    doc_map: dict[str, dict] = {}

    # 1. Validasi seluruh regulasi
    reg_files = sorted(glob.glob(os.path.join(REG_DIR, "*.json")))
    for path in reg_files:
        fname = os.path.basename(path)
        if fname.startswith("_template"):
            continue
        with open(path, "r", encoding="utf-8") as f:
            doc = json.load(f)

        for field in REQUIRED_DOC_FIELDS:
            if field not in doc:
                errors.append(f"regulations/{fname}: field dokumen hilang -> {field}")

        doc_map[doc["id"]] = doc
        clauses = doc.get("clauses", [])
        if not clauses:
            errors.append(f"regulations/{fname}: daftar clauses kosong")

        for c in clauses:
            cid = c.get("id", "<missing>")
            for cf in REQUIRED_CLAUSE_FIELDS:
                if cf not in c:
                    errors.append(f"regulations/{fname} ({cid}): field pasal hilang -> {cf}")
            if cid in clause_map:
                errors.append(f"DUPLIKAT clause.id '{cid}' di {fname}")
            if not (c.get("verbatimText") or "").strip():
                errors.append(f"regulations/{fname} ({cid}): verbatimText kosong")
            clause_map[cid] = {"doc": doc, "clause": c}

    def check_clause_ref(cid: str, ctx: str) -> None:
        if cid not in clause_map:
            errors.append(f"{ctx}: referensi clauseId tidak ditemukan -> '{cid}'")
            return
        entry = clause_map[cid]
        doc_status = entry["doc"].get("status")
        clause_status = entry["clause"].get("status")
        if doc_status in ("diubah", "dicabut") or clause_status in ("diubah", "dicabut"):
            impact_refs.append(
                f"{ctx} -> {cid} (doc status={doc_status}, clause status={clause_status})"
            )

    # 2. Validasi seluruh Domain Pack
    dom_files = sorted(glob.glob(os.path.join(DOM_DIR, "*.json")))
    for path in dom_files:
        fname = os.path.basename(path)
        if fname.startswith("_template"):
            continue
        with open(path, "r", encoding="utf-8") as f:
            dom = json.load(f)

        did = dom.get("id", fname)
        for cid in dom.get("primaryClauseIds", []):
            check_clause_ref(cid, f"domains/{fname} ({did}).primaryClauseIds")

        all_question_ids: set[str] = set()
        all_case_ids: set[str] = set()

        for unit in dom.get("units", []):
            uid = unit.get("id", "<unit>")
            dd = unit.get("deepDive", {})
            for sec in dd.get("sections", []):
                sid = sec.get("id", "<sec>")
                for p_idx, p in enumerate(sec.get("paragraphs", []), 1):
                    check_emphasis_ratio(
                        p, f"domains/{fname} ({uid}/{sid}/p{p_idx})", warnings
                    )
                if sec.get("criticalPerspective"):
                    check_emphasis_ratio(
                        sec["criticalPerspective"],
                        f"domains/{fname} ({uid}/{sid}/criticalPerspective)",
                        warnings,
                    )
                for cid in sec.get("verbatimClauseIds", []):
                    check_clause_ref(cid, f"domains/{fname} ({uid}/{sid}).verbatimClauseIds")

                allowed_visual_kinds = {
                    "key_metrics": "items",
                    "hierarchy": "groups",
                    "timeline": "steps",
                    "decision_branch": "branches",
                    "comparison": "panels",
                    "bullet_list": "items",
                    "payoff_matrix": "cells",
                }

                def validate_visual_block(vb: dict, vb_ctx: str) -> None:
                    vkind = vb.get("kind")
                    if vkind not in allowed_visual_kinds:
                        errors.append(
                            f"{vb_ctx}: kind visual tidak dikenal -> '{vkind}'"
                        )
                        return
                    if not isinstance(vb.get("caption"), str) or not vb["caption"].strip():
                        errors.append(f"{vb_ctx}: caption visual wajib diisi")
                    req_field = allowed_visual_kinds[vkind]
                    arr = vb.get(req_field)
                    if not isinstance(arr, list) or len(arr) == 0:
                        errors.append(
                            f"{vb_ctx}: field '{req_field}' wajib berupa array tidak kosong"
                        )
                    if vkind == "decision_branch" and (
                        not isinstance(vb.get("trigger"), str) or not vb["trigger"].strip()
                    ):
                        errors.append(f"{vb_ctx}: decision_branch wajib punya trigger")
                    if vkind == "payoff_matrix":
                        for k in ("rowPlayer", "colPlayer"):
                            if not isinstance(vb.get(k), str) or not vb[k].strip():
                                errors.append(f"{vb_ctx}: payoff_matrix wajib punya {k}")
                        for k in ("rowStrategies", "colStrategies"):
                            s = vb.get(k)
                            if not isinstance(s, list) or len(s) != 2:
                                errors.append(f"{vb_ctx}: payoff_matrix {k} wajib berisi 2 strategi")
                        if not isinstance(arr, list) or len(arr) != 2 or any(
                            not isinstance(r, list) or len(r) != 2 for r in arr
                        ):
                            errors.append(f"{vb_ctx}: payoff_matrix cells wajib matriks 2x2")

                for vb_idx, vb in enumerate(sec.get("visualBlocks", []), 1):
                    validate_visual_block(vb, f"domains/{fname} ({uid}/{sid}/visual#{vb_idx})")

            for q in unit.get("quizQuestions", []):
                qid = q.get("id", "<q>")
                all_question_ids.add(qid)
                for cid in q.get("clauseIds", []):
                    check_clause_ref(cid, f"domains/{fname} ({qid}).clauseIds")

            for cs in unit.get("caseScenarios", []):
                csid = cs.get("id", "<case>")
                all_case_ids.add(csid)
                if cs.get("isFictionalized") is not True:
                    errors.append(
                        f"domains/{fname} ({csid}): isFictionalized wajib bernilai true"
                    )
                for cid in cs.get("clauseIds", []):
                    check_clause_ref(cid, f"domains/{fname} ({csid}).clauseIds")
                for nid, node in cs.get("nodes", {}).items():
                    if node.get("visualBlock"):
                        vb = node["visualBlock"]
                        if not isinstance(vb, dict) or vb.get("kind") not in (
                            "key_metrics",
                            "hierarchy",
                            "timeline",
                            "decision_branch",
                            "comparison",
                            "bullet_list",
                            "payoff_matrix",
                        ):
                            errors.append(
                                f"domains/{fname} ({csid}/{nid}): visualBlock tidak valid"
                            )
                    for ch in node.get("choices", []):
                        chid = ch.get("id", "<choice>")
                        for cid in ch.get("clauseIds", []):
                            check_clause_ref(
                                cid, f"domains/{fname} ({csid}/{nid}/{chid}).clauseIds"
                            )

            for fc in unit.get("flashcards", []):
                fcid = fc.get("id", "<fc>")
                for cid in fc.get("clauseIds", []):
                    check_clause_ref(cid, f"domains/{fname} ({fcid}).clauseIds")

        mmc = dom.get("moduleMasteryCheck", {})
        for qid in mmc.get("questionIds", []):
            if qid not in all_question_ids:
                errors.append(
                    f"domains/{fname} ({did}).moduleMasteryCheck: questionId '{qid}' tidak ditemukan di unit domain"
                )
        if mmc.get("caseScenarioId") and mmc["caseScenarioId"] not in all_case_ids:
            errors.append(
                f"domains/{fname} ({did}).moduleMasteryCheck: caseScenarioId '{mmc['caseScenarioId']}' tidak ditemukan"
            )

    # 3. Validasi Checklist Dokumen
    chk_files = sorted(glob.glob(os.path.join(CHK_DIR, "*.json")))
    for path in chk_files:
        fname = os.path.basename(path)
        if fname.startswith("_template"):
            continue
        with open(path, "r", encoding="utf-8") as f:
            chk = json.load(f)
        for sec in chk.get("sections", []):
            for item in sec.get("items", []):
                iid = item.get("id", "<item>")
                for cid in item.get("clauseIds", []):
                    check_clause_ref(cid, f"checklists/{fname} ({iid}).clauseIds")

    print("=== VALIDASI KONTEN & IMPACT TRACKING ===")
    print(f"  Regulasi : {len(doc_map)} dokumen, {len(clause_map)} pasal")
    print(f"  Domain   : {len([f for f in dom_files if not os.path.basename(f).startswith('_template')])} paket aktif")
    print(f"  Checklist: {len([f for f in chk_files if not os.path.basename(f).startswith('_template')])} dokumen aktif")

    if impact_refs:
        print(f"\n[INFO IMPACT TRACKING] {len(impact_refs)} referensi merujuk dokumen berstatus diubah/dicabut (pastikan sudah selaras amandemen):")
        for r in impact_refs[:12]:
            print("  *", r)
        if len(impact_refs) > 12:
            print(f"  ... dan {len(impact_refs) - 12} referensi lainnya")

    if warnings:
        print(f"\n[PERINGATAN GAYA] {len(warnings)} catatan:")
        for w in warnings:
            print("  !", w)

    if errors:
        print(f"\n[ERROR] {len(errors)} kegagalan:")
        for e in errors:
            print("  -", e)
        sys.exit(1)

    print("\nSTATUS: SEMUA KONTEN VALID (0 ERROR).")


if __name__ == "__main__":
    main()
