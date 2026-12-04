#!/usr/bin/env python3
"""Adds a whole batch of questions (and optional case studies) in one step.

Usage:
  python tools/add_batch.py <exam> <batch.json>

<batch.json> holds {"questions": [...], "caseStudies": [...]} (caseStudies optional).
Each question goes to questions/<skill>.json, or to the file named in the batch's
"file" (e.g. "questions/case-studies.json"). "outline" and "reviewed" are filled in
when missing (exam outline version, today).

The batch is written and the full validator runs. If it reports any error, or a new
question has a give-away (tools/quality.py), a duplicate prompt or lacks a German or
English text, every touched file is restored, so such a batch never lands. On success
it prints the validator summary and the next batch from plan.py, queues the new ids
for tools/review.py and deletes the batch file.
Only the Python standard library is used.
"""
import datetime
import io
import json
import sys
from contextlib import redirect_stdout
from pathlib import Path

import quality
import validate

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"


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


def gate(exam_dir, new_q):
    """Quality rules new questions must pass, beyond what validate.py enforces."""
    prompts = {}
    for f in (exam_dir / "questions").glob("*.json"):
        for q in json.loads(f.read_text(encoding="utf-8")).get("questions", []):
            prompts[q["prompt"]] = prompts.get(q["prompt"], 0) + 1
    problems = []
    for q in new_q:
        notes = quality.question_notes(q)
        explain = q.get("explain", {})
        texts = [q.get("hint"), explain.get("correct"), explain.get("wrong")]
        if any(not t or {"de", "en"} - set(t) for t in texts):
            notes.append("hint and explain need both de and en")
        if prompts.get(q["prompt"], 0) > 1:
            notes.append("prompt duplicates an existing question")
        problems += [f"{q['id']}: {n}" for n in notes]
    return problems


def queue_for_review(exam_id, ids):
    """Remember new questions for tools/review.py (id -> failed reviews so far)."""
    path = ROOT / ".claude" / "author-logs" / f"review-pending-{exam_id}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    queue = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    queue.update({i: 0 for i in ids})
    path.write_text(json.dumps(queue, indent=1) + "\n", encoding="utf-8")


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
    problems = list(validate.errors)
    if not problems:
        problems = gate(exam_dir, new_q)
    if problems:
        for path, data in backup.items():
            path.write_bytes(data)
        print("NOT ADDED, nothing changed. Fix these in the batch file and run again:")
        for e in problems:
            print("ERROR   " + e)
        return 1

    summary = [l for l in buf.getvalue().splitlines() if l.startswith(exam["code"]) or "error(s)" in l]
    print(f"ADDED {len(new_q)} question(s), {len(new_c)} case study/-ies to " + ", ".join(targets))
    for l in summary:
        print("  " + l)

    queue_for_review(exam_id, [q["id"] for q in new_q])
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
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
