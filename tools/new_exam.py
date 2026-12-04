#!/usr/bin/env python3
"""Sets up a new exam from an outline draft, so authoring can start right away.

Usage:
  python tools/new_exam.py <exam> [--target N]

Reads content/<exam>/outline-draft.json: the fields of exam.json without
"questionFiles" (code, title, certification, status, outline, simulation, domains,
focusAreas), where every skill also carries "bullets", the number of sub-bullets it
has in the official study guide. From it this writes:

  content/<exam>/exam.json          the draft without "bullets", plus questionFiles
  content/<exam>/questions/*.json   one empty file per skill, plus case-studies.json
  content/<exam>/plan.json          target N (default 250), bullets per skill
  content/catalog.json              the new entry

The exam is validated before anything else is written; on errors nothing but the
draft remains, so fix it and run again. Running it again is safe as long as the exam
has no questions yet; an exam with questions is never touched. On success the draft
is deleted. Only the Python standard library is used.
"""
import json
import sys
from pathlib import Path

import validate

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
DEFAULT_TARGET = 250
CASE_FOCUS = {
    "id": "case-studies",
    "title": "Case studies",
    "description": {
        "de": "Fallstudien: ein Unternehmensszenario mit mehreren Fragen über mehrere Bereiche.",
        "en": "Case studies: one company scenario with several questions across domains.",
    },
}


def die(msg):
    print(msg)
    sys.exit(1)


def dump(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def has_questions(exam_dir):
    for f in (exam_dir / "questions").glob("*.json"):
        doc = validate.load(f) or {}
        if doc.get("questions") or doc.get("caseStudies"):
            return True
    return False


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        die("usage: python tools/new_exam.py <exam> [--target N]")
    exam_id = args[0].lower()
    target = DEFAULT_TARGET
    if "--target" in sys.argv:
        i = sys.argv.index("--target")
        target = int(sys.argv[i + 1]) if i + 1 < len(sys.argv) else DEFAULT_TARGET
    if not validate.SLUG_RE.match(exam_id):
        die(f'invalid exam id "{exam_id}" (lowercase, e.g. az-104)')

    exam_dir = CONTENT / exam_id
    draft_path = exam_dir / "outline-draft.json"
    if has_questions(exam_dir):
        die(f"{exam_id} already has questions; new_exam.py only sets up empty exams")
    draft = validate.load(draft_path)
    if draft is None:
        die(f"no readable {draft_path.relative_to(ROOT)}: " + "; ".join(validate.errors))

    # bullets go to plan.json, not exam.json
    bullets, problems = {}, []
    domains = draft.get("domains") or []
    for d in domains:
        for s in d.get("skills") or []:
            b = s.pop("bullets", None)
            if not isinstance(b, int) or b < 1:
                problems.append(f'skill "{s.get("id")}": "bullets" must be a positive integer')
            bullets[s.get("id")] = b if isinstance(b, int) and b > 0 else 1
    if not bullets:
        problems.append("no skills in domains")

    focus = list(draft.get("focusAreas") or [])
    if not any(f.get("id") == CASE_FOCUS["id"] for f in focus):
        focus.append(CASE_FOCUS)
    files = [f"questions/{sid.replace('.', '-')}.json" for sid in bullets] + ["questions/case-studies.json"]
    exam = {
        "$schema": "../../schema/exam.schema.json",
        "schema": 1,
        "id": exam_id,
        "code": draft.get("code") or exam_id.upper(),
        "title": draft.get("title"),
        "certification": draft.get("certification"),
        "status": draft.get("status", "active"),
        "successor": draft.get("successor"),
        "outline": draft.get("outline"),
        "simulation": draft.get("simulation"),
        "domains": domains,
        "focusAreas": focus,
        "questionFiles": files,
    }

    # validate the definition first, without question files (they don't exist yet)
    exam_path = exam_dir / "exam.json"
    dump(exam_path, {**exam, "questionFiles": []})
    validate.errors.clear()
    validate.warnings.clear()
    validate.check_exam({"id": exam_id, "path": f"{exam_id}/exam.json"}, {})
    problems += validate.errors
    if problems:
        exam_path.unlink()
        print(f"NOT CREATED: fix {draft_path.relative_to(ROOT)} and run again")
        for p in problems:
            print(f"  {p}")
        sys.exit(1)

    dump(exam_path, exam)
    for rel in files:
        p = exam_dir / rel
        if not p.exists():
            dump(p, {"schema": 1, "exam": exam_id, "questions": []})

    plan = {"exam": exam_id, "target": target, "split": "bullets",
            "typeMix": {"single": 0.65, "yesno": 0.20, "multi": 0.15},
            "caseStudies": {"target": 4},
            "skills": {sid: {"bullets": n} for sid, n in bullets.items()}}
    dump(exam_dir / "plan.json", plan)

    catalog_path = CONTENT / "catalog.json"
    catalog = validate.load(catalog_path)
    if catalog is None:
        die("content/catalog.json is not readable")
    if not any(e.get("id") == exam_id for e in catalog.get("exams", [])):
        catalog.setdefault("exams", []).append({"id": exam_id, "path": f"{exam_id}/exam.json"})
        dump(catalog_path, catalog)

    validate.errors.clear()
    validate.warnings.clear()
    validate.check_exam({"id": exam_id, "path": f"{exam_id}/exam.json"}, {})
    if validate.errors:
        die("created, but the validator reports:\n  " + "\n  ".join(validate.errors))
    draft_path.unlink()
    n_focus = len(focus)
    print(f"CREATED {exam['code']}: {len(domains)} domains, {len(bullets)} skills, "
          f"{n_focus} focus areas, target {target}")
    for w in validate.warnings:
        print(f"  warning: {w}")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
