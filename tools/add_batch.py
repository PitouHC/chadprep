#!/usr/bin/env python3
"""Adds a whole batch of questions (and optional case studies) in one step.

Usage:
  python tools/add_batch.py <exam> <batch.json>

<batch.json> holds {"questions": [...], "caseStudies": [...]} (caseStudies optional).
Each question goes to questions/<skill>.json, or to the file named in the batch's
"file" (e.g. "questions/case-studies.json"). "outline" and "reviewed" are filled in
when missing (exam outline version, today).

The batch is written, the full validator runs, and if it reports any error every
touched file is restored, so a broken batch never lands. On success it prints one
compact report: validator summary, give-away checks for the new ids only, and the
next batch from plan.py. The batch file is deleted after a successful merge.
Only the Python standard library is used.
"""
import datetime
import io
import json
import sys
from contextlib import redirect_stdout
from pathlib import Path

import validate

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
LONGEST_FACTOR = 1.25


def scalar(v):
    return not isinstance(v, (dict, list))


def fmt(v, ind=0, in_list=False):
    """Serialise like the hand-written question files: lists of scalars and flat
    objects inside lists on one line, everything else indented by two spaces."""
    pad, pad2 = " " * ind, " " * (ind + 2)
    if isinstance(v, dict):
        if not v:
            return "{}"
        if in_list and all(scalar(x) for x in v.values()):
            return "{ " + ", ".join(f"{json.dumps(k, ensure_ascii=False)}: {fmt(x)}" for k, x in v.items()) + " }"
        items = [f"{pad2}{json.dumps(k, ensure_ascii=False)}: {fmt(x, ind + 2)}" for k, x in v.items()]
        return "{\n" + ",\n".join(items) + "\n" + pad + "}"
    if isinstance(v, list):
        if not v:
            return "[]"
        if all(scalar(x) for x in v):
            one = "[" + ", ".join(fmt(x) for x in v) + "]"
            if len(one) <= 90:
                return one
        return "[\n" + ",\n".join(pad2 + fmt(x, ind + 2, True) for x in v) + "\n" + pad + "]"
    return json.dumps(v, ensure_ascii=False)


def append_items(raw, key, items):
    """Insert items at the end of the top-level array `key` without touching the
    rest of the file, so existing questions keep their exact formatting."""
    start = raw.find(f'\n  "{key}": [')
    if start < 0:
        raise ValueError(f'no top-level "{key}" array')
    open_at = raw.index("[", start)
    if raw[open_at + 1:].lstrip().startswith("]"):  # empty array
        close_at = raw.index("]", open_at)
        body = ",\n".join("    " + fmt(x, 4, True) for x in items)
        return raw[:open_at + 1] + "\n" + body + "\n  " + raw[close_at:]
    close_at = raw.index("\n  ]", open_at)
    body = "".join(",\n    " + fmt(x, 4, True) for x in items)
    return raw[:close_at] + body + raw[close_at:]


def main():
    if len(sys.argv) < 3:
        print("usage: python tools/add_batch.py <exam> <batch.json>")
        return 1
    exam_id, batch_path = sys.argv[1], Path(sys.argv[2])
    batch = validate.load(batch_path)
    if batch is None:
        print("ERROR   " + "; ".join(validate.errors))
        return 1
    exam_dir = CONTENT / exam_id
    exam = validate.load(exam_dir / "exam.json")
    if exam is None:
        print(f"ERROR   unknown exam {exam_id}")
        return 1
    version = exam["outline"]["version"]
    today = datetime.date.today().isoformat()

    new_q = batch.get("questions", [])
    new_c = batch.get("caseStudies", [])
    fixed = batch.get("file")
    targets = {}  # relative file -> {"questions": [...], "caseStudies": [...]}
    for q in new_q:
        q.setdefault("outline", version)
        q.setdefault("reviewed", today)
        rel = fixed or f"questions/{str(q.get('skill', '')).replace('.', '-')}.json"
        targets.setdefault(rel, {"questions": [], "caseStudies": []})["questions"].append(q)
    if new_c:
        rel = fixed or "questions/case-studies.json"
        targets.setdefault(rel, {"questions": [], "caseStudies": []})["caseStudies"].extend(new_c)

    listed = set(exam.get("questionFiles") or [])
    for rel in targets:
        if rel not in listed:
            print(f"ERROR   {rel} is not in questionFiles of {exam_id}/exam.json (check the skill id)")
            return 1

    # write, validate, roll back on error
    backup = {}
    for rel, add in targets.items():
        path = exam_dir / rel
        data = path.read_bytes()
        backup[path] = data
        raw = data.decode("utf-8")
        nl = "\r\n" if "\r\n" in raw else "\n"
        raw = raw.replace("\r\n", "\n")
        try:
            text = raw
            if add["caseStudies"]:
                text = append_items(text, "caseStudies", add["caseStudies"])
            if add["questions"]:
                text = append_items(text, "questions", add["questions"])
            json.loads(text)
        except ValueError as e:
            for p, r in backup.items():
                p.write_bytes(r)
            print(f"ERROR   {rel}: {e}")
            return 1
        path.write_bytes(text.replace("\n", nl).encode("utf-8"))

    buf = io.StringIO()
    with redirect_stdout(buf):
        validate.errors.clear()
        validate.warnings.clear()
        validate.main()
    if validate.errors:
        for path, data in backup.items():
            path.write_bytes(data)
        print("NOT ADDED, nothing changed. Fix these and run again:")
        for e in validate.errors:
            print("ERROR   " + e)
        return 1

    summary = [l for l in buf.getvalue().splitlines() if l.startswith(exam["code"]) or "error(s)" in l]
    print(f"ADDED {len(new_q)} question(s), {len(new_c)} case study/-ies to " + ", ".join(targets))
    for l in summary:
        print("  " + l)

    # give-away checks for the new ids only
    all_prompts = {}
    for f in (exam_dir / "questions").glob("*.json"):
        for q in json.load(open(f, encoding="utf-8")).get("questions", []):
            all_prompts[q["prompt"]] = all_prompts.get(q["prompt"], 0) + 1
    notes = []
    for q in new_q:
        if q["type"] == "single":
            right = [len(o["text"]) for o in q["options"] if o.get("correct")]
            wrong = [len(o["text"]) for o in q["options"] if not o.get("correct")]
            if right[0] > max(wrong) * LONGEST_FACTOR:
                notes.append(f"{q['id']}: correct option {right[0]} vs longest wrong {max(wrong)} chars (give-away)")
        if q["type"] == "yesno":
            a = [s["answer"] for s in q["statements"]]
            if all(a) or not any(a):
                notes.append(f"{q['id']}: all statements {'yes' if a[0] else 'no'} (vary the ratio)")
        if all_prompts.get(q["prompt"], 0) > 1:
            notes.append(f"{q['id']}: prompt duplicates an existing question")
    print("  quality: " + ("ok" if not notes else f"{len(notes)} to fix (edit the file in place)"))
    for n in notes:
        print("    " + n)

    batch_path.unlink(missing_ok=True)

    import plan
    buf = io.StringIO()
    with redirect_stdout(buf):
        sys.argv = ["plan.py", exam_id]
        plan.main()
    out = buf.getvalue().splitlines()
    head = out[0] if out else ""
    nxt = [l.strip() for l in out if "NEXT BATCH" in l or l.strip().startswith(("file:", "types:", "all skills"))]
    print("  " + head)
    for l in nxt:
        print("  " + l)
    return 0


if __name__ == "__main__":
    sys.exit(main())
