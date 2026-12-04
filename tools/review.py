#!/usr/bin/env python3
"""Independent review: a fresh headless Claude session answers questions without
seeing the solution and checks them against their sources.

Usage:
  python tools/review.py <exam>                    review the questions add_batch queued
  python tools/review.py <exam> --file <q.json>    review one question file
  python tools/review.py <exam> --ids a,b,c        review single questions
  options: --model <name> (default sonnet), --strict (guessable also blocks),
           --dry-run (print the first reviewer prompt)

The reviewer runs in an empty temporary folder with WebFetch as its only tool, so it
cannot look up the answer key. Options and statements are shuffled, because authors
tend to list the right one first. Hints and explanations are not shown.

Blocking findings (answer differs from the key, unsupported, ambiguous, duplicate,
wording) are listed first in .claude/author-logs/review-<exam>.md. "guessable" is a
judgement call the reviewer raises very often, so it is only listed as advice unless
--strict is given. Queued questions without a blocking finding leave the queue; one
that fails twice leaves it too and is listed in review-<exam>-manual.md for a human.
A source that could not be loaded keeps the question queued.
Exit code 0 = nothing blocking, 2 = blocking findings, 1 = the review itself failed.
Needs the `claude` CLI; otherwise only the Python standard library.
"""
import argparse
import json
import random
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import validate

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
LOGS = ROOT / ".claude" / "author-logs"
CHUNK = 8
MAX_FAILS = 2
LETTERS = "ABCDEFGH"
KINDS = ("unsupported", "ambiguous", "guessable", "duplicate", "wording", "fetch")

INSTRUCTIONS = """You are reviewing practice questions for a Microsoft certification exam.
You did not write them and you do not get the answer key. Be critical.

For every question under QUESTIONS:
1. Fetch its source pages with WebFetch (ask for the facts relevant to the question).
2. Answer it yourself from those pages.
   single: exactly one label. multi: as many labels as the question asks for.
   yesno: the labels of all statements that are TRUE (may be none or all).
3. Report problems, only real ones:
   unsupported - the sources do not state what is needed to decide an option or statement
                 (a false option also needs to be clearly wrong, not merely unmentioned
                 if it could well be true)
   ambiguous   - more than one answer is defensible, or the prompt lacks a needed requirement
   guessable   - a sharp reader who has never used these products would pick the right answer
                 with confidence, from wording or common sense alone. Weak distractors are
                 not enough if real product knowledge is still needed to choose.
   duplicate   - whoever knows the answer to one other question (name its id) gets this one
                 for free. Sharing a topic or product is not enough. A case study question
                 that applies a fact to the company's situation is not a duplicate.
   wording     - factual or language error in the prompt or options
   fetch       - a source page could not be loaded

Reply with nothing but this JSON:
{"results": [{"id": "...", "answer": ["A"], "problems": [{"kind": "...", "note": "one sentence"}]}]}
"""


def load_exam_questions(exam_id):
    exam_dir = CONTENT / exam_id
    exam = validate.load(exam_dir / "exam.json")
    if exam is None:
        sys.exit(f"unknown exam {exam_id}")
    questions, cases, files = {}, {}, {}
    for rel in exam.get("questionFiles", []):
        doc = validate.load(exam_dir / rel) or {}
        cases.update({c["id"]: c for c in doc.get("caseStudies", [])})
        for q in doc.get("questions", []):
            questions[q["id"]] = q
            files[q["id"]] = f"content/{exam_id}/{rel}"
    return questions, cases, files


def blind(q):
    """Return (text shown to the reviewer, set of correct labels)."""
    yesno = q["type"] == "yesno"
    items = list(q["statements"] if yesno else q["options"])
    random.Random(q["id"]).shuffle(items)
    lines = [f"id: {q['id']}", f"type: {q['type']}", f"prompt: {q['prompt']}"]
    key = set()
    for i, item in enumerate(items):
        label = str(i + 1) if yesno else LETTERS[i]
        lines.append(f"  {label}) {item['text']}")
        if item.get("answer" if yesno else "correct"):
            key.add(label)
    if q["type"] == "multi":
        lines.append(f"  (choose {len(key)})")
    lines.append("sources: " + " ".join(q["sources"]))
    return "\n".join(lines), key


def build_prompt(chunk, questions, cases):
    blocks, keys, shown_cases = [], {}, set()
    for qid in chunk:
        q = questions[qid]
        text, keys[qid] = blind(q)
        case = q.get("caseStudy")
        if case and case not in shown_cases:
            shown_cases.add(case)
            c = cases[case]
            body = "\n".join(f"{s['heading']}: {s['text']}" for s in c["sections"])
            blocks.append(f"CASE STUDY {case} ({c['title']})\n{body}")
        if case:
            text += f"\ncase study: {case}"
        blocks.append(text)
    skills = {questions[i]["skill"] for i in chunk}
    existing = []
    for qid, q in questions.items():
        if qid not in chunk and q["skill"] in skills:
            right = "; ".join(o["text"] for o in q.get("options", []) if o.get("correct"))
            existing.append(f"- {qid}: {q['prompt'][:110]}" + (f" -> {right[:70]}" if right else ""))
    prompt = INSTRUCTIONS + "\nQUESTIONS\n\n" + "\n\n".join(blocks)
    return prompt + "\n\nEXISTING (only for spotting duplicates)\n" + "\n".join(existing), keys


def ask_reviewer(prompt, model):
    exe = shutil.which("claude")
    if not exe:
        sys.exit("the claude CLI is not on PATH")
    cmd = [exe, "-p", "--model", model, "--restricted", "--tools", "WebFetch",
           "--allowedTools", "WebFetch", "--strict-mcp-config", "--disable-slash-commands",
           "--no-session-persistence", "--max-budget-usd", "2", "--output-format", "json"]
    with tempfile.TemporaryDirectory() as empty:
        run = subprocess.run(cmd, input=prompt, cwd=empty, capture_output=True,
                             encoding="utf-8", errors="replace", timeout=900)
    try:
        reply = json.loads(run.stdout)
        text = reply["result"]
        if reply.get("is_error"):
            raise ValueError(text)
        data = json.loads(text[text.index("{"):text.rindex("}") + 1])
        results = {r["id"]: r for r in data["results"]}
    except (ValueError, KeyError, TypeError) as e:
        raise RuntimeError(f"no usable reply: {e}\n{(run.stdout or run.stderr)[:600]}")
    return results, float(reply.get("total_cost_usd") or 0)


def judge(q, key, result):
    """Return the findings as "kind: note" strings."""
    if result is None:
        return ["fetch: no verdict returned"]
    found, fetch = [], False
    for p in result.get("problems") or []:
        kind = p.get("kind") if p.get("kind") in KINDS else "wording"
        fetch = fetch or kind == "fetch"
        found.append(f"{kind}: {p.get('note', '')}")
    answer = {str(a).strip().rstrip(")").upper() for a in result.get("answer") or []}
    if answer != key and not fetch:
        yesno = q["type"] == "yesno"
        items = list(q["statements"] if yesno else q["options"])
        random.Random(q["id"]).shuffle(items)
        label = {(str(i + 1) if yesno else LETTERS[i]): x["text"] for i, x in enumerate(items)}
        show = lambda s: " | ".join(label.get(a, a) for a in sorted(s)) or "(none)"
        what = "statements judged true" if yesno else "answer"
        found.insert(0, f"mismatch: reviewer {what}: {show(answer)} // key: {show(key)}")
    return found


def classify(found, strict):
    """"blocking", "unchecked" (source not loaded), "advice" or "ok"."""
    kinds = {f.split(" ")[0].rstrip(":") for f in found}
    soft = {"fetch"} if strict else {"fetch", "guessable"}
    if kinds - soft:
        return "blocking"
    if "fetch" in kinds:
        return "unchecked"
    return "advice" if kinds else "ok"


def read_json(path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("exam")
    ap.add_argument("--file")
    ap.add_argument("--ids")
    ap.add_argument("--model", default="sonnet")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    questions, cases, files = load_exam_questions(args.exam)
    queue_path = LOGS / f"review-pending-{args.exam}.json"
    queue = read_json(queue_path, {})
    if args.ids:
        ids = args.ids.split(",")
    elif args.file:
        name = Path(args.file).name
        ids = [i for i, f in files.items() if Path(f).name == name]
    else:
        ids = [i for i in queue if i in questions]
    unknown = [i for i in ids if i not in questions]
    if unknown:
        sys.exit("unknown id(s): " + ", ".join(unknown))
    if not ids:
        print("nothing to review")
        return 0

    chunks = [ids[i:i + CHUNK] for i in range(0, len(ids), CHUNK)]
    if args.dry_run:
        print(build_prompt(chunks[0], questions, cases)[0])
        return 0

    LOGS.mkdir(parents=True, exist_ok=True)
    report, advice, manual, cost, failed = [], [], [], 0.0, False
    for n, chunk in enumerate(chunks, 1):
        prompt, keys = build_prompt(chunk, questions, cases)
        print(f"reviewing {len(chunk)} question(s) [{n}/{len(chunks)}] ...", flush=True)
        try:
            results, c = ask_reviewer(prompt, args.model)
        except (RuntimeError, subprocess.TimeoutExpired) as e:
            print(f"ERROR   {e}")
            failed = True
            continue
        cost += c
        for qid in chunk:
            found = judge(questions[qid], keys[qid], results.get(qid))
            state = classify(found, args.strict)
            if state in ("ok", "advice"):
                queue.pop(qid, None)
            if state == "ok":
                continue
            block = f"## {qid}\nfile: {files[qid]}\n" + "".join(f"- {f}\n" for f in found)
            (report if state == "blocking" else advice).append(block)
            if state == "blocking" and qid in queue:
                queue[qid] += 1
                if queue[qid] >= MAX_FAILS:
                    del queue[qid]
                    manual.append(block)

    queue_path.write_text(json.dumps(queue, indent=1) + "\n", encoding="utf-8")
    path = LOGS / f"review-{args.exam}.md"
    text = f"# Review findings {args.exam}\n\n# Blocking\n\n" + "\n".join(report)
    text += "\n# Advice and unchecked (no action required)\n\n" + "\n".join(advice)
    path.write_text(text, encoding="utf-8")
    if manual:
        with open(LOGS / f"review-{args.exam}-manual.md", "a", encoding="utf-8") as fh:
            fh.write("\n".join(manual) + "\n")
    print(text)
    print(f"{len(ids)} reviewed, {len(report)} blocking, {len(advice)} advice/unchecked, "
          f"{len(manual)} left for a human, ${cost:.2f}. Report: {path.relative_to(ROOT)}")
    if failed:
        return 1
    return 2 if report else 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
