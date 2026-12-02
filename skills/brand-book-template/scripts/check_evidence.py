#!/usr/bin/env python3
"""Mechanical checks for an unofficial brand book output folder.

Usage: check_evidence.py <out-dir>

Checks evidence.jsonl (schema, unique ids, kind/confidence limits, inferred basis)
and brand-book.md (every cited id exists; unofficial notice present).
Exits 1 if any error is found. Judgment checks (is a source really first-party?)
are left to the reader.
"""
import json
import re
import sys
from pathlib import Path

SECTIONS = {"foundations", "principles", "logo", "color", "type", "layout", "imagery", "components",
            "signatures", "voice", "rules", "applications", "legal"}
KINDS = {"stated": {"high"}, "observed": {"high", "medium"}, "inferred": {"medium", "low"}}
METHODS = {"page-text", "computed-style", "search", "trademark-db", "asset-survey", "copy-analysis", "manual"}
REQUIRED = ("id", "section", "claim", "kind", "confidence", "source", "captured", "method")
ID_RE = re.compile(r"\bE-[A-Z]+-\d{4}\b")


def main(out: Path) -> int:
    errors, warnings = [], []
    ledger = out / "evidence.jsonl"
    book = out / "brand-book.md"
    if not ledger.exists():
        print(f"ERROR: {ledger} not found")
        return 1

    rows, ids = [], set()
    for n, line in enumerate(ledger.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            row = json.loads(line)
        except json.JSONDecodeError as e:
            errors.append(f"evidence.jsonl:{n}: invalid JSON ({e})")
            continue
        missing = [k for k in REQUIRED if not row.get(k)]
        if missing:
            errors.append(f"evidence.jsonl:{n}: missing {', '.join(missing)}")
            continue
        rid = row["id"]
        if not ID_RE.fullmatch(rid):
            errors.append(f"{rid}: id must look like E-ABC-0001")
        if rid in ids:
            errors.append(f"{rid}: duplicate id")
        ids.add(rid)
        if row["section"] not in SECTIONS:
            errors.append(f"{rid}: unknown section {row['section']!r}")
        if row["kind"] not in KINDS:
            errors.append(f"{rid}: unknown kind {row['kind']!r}")
        elif row["confidence"] not in KINDS[row["kind"]]:
            errors.append(f"{rid}: confidence {row['confidence']!r} not allowed for {row['kind']}")
        if row["method"] not in METHODS:
            warnings.append(f"{rid}: unusual method {row['method']!r}")
        if row["kind"] == "inferred" and not row.get("basis"):
            errors.append(f"{rid}: inferred claim has no basis")
        if row["section"] == "foundations" and row["kind"] == "inferred" and "personality" not in row["claim"].lower() and "audience" not in row["claim"].lower():
            warnings.append(f"{rid}: inferred foundations claim; only personality and audience may be inferred")
        if row["section"] in ("principles", "rules") and row["kind"] == "observed":
            errors.append(f"{rid}: {row['section']} claims are inferred (or stated), not observed")
        quote = row.get("quote")
        if quote and len(quote.split()) >= 25:
            errors.append(f"{rid}: quote is 25+ words")
        rows.append(row)

    for row in rows:
        for b in row.get("basis") or []:
            if b not in ids:
                errors.append(f"{row['id']}: basis {b} does not exist")

    if book.exists():
        text = book.read_text(encoding="utf-8")
        cited = set(ID_RE.findall(text))
        for extra in sorted((out / "components").glob("*.md")) if (out / "components").exists() else []:
            for c in set(ID_RE.findall(extra.read_text(encoding="utf-8"))):
                if c not in ids:
                    errors.append(f"{extra.name} cites {c}, which is not in evidence.jsonl")
                cited.add(c)
        for c in sorted(cited - ids):
            errors.append(f"brand-book.md cites {c}, which is not in evidence.jsonl")
        if "Unofficial" not in text.split("\n## ")[0]:
            errors.append("brand-book.md: unofficial notice missing from the top")
        if not text.rstrip().splitlines()[-1].lstrip("*_ ").startswith("Unofficial"):
            warnings.append("brand-book.md: last line should repeat the unofficial notice")
        uncited = len(ids - cited)
        if uncited:
            warnings.append(f"{uncited} evidence rows are never cited in brand-book.md")
    else:
        warnings.append("brand-book.md not written yet; ledger checked only")

    for w in warnings:
        print(f"WARN:  {w}")
    for e in errors:
        print(f"ERROR: {e}")
    print(f"{len(rows)} evidence rows, {len(errors)} errors, {len(warnings)} warnings")
    return 1 if errors else 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(Path(sys.argv[1])))
