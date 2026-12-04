#!/usr/bin/env python3
"""Finds patterns that let people guess answers without knowing the topic.

Usage: python tools/quality.py [exam | question file] [--summary]
Run on its own this is a review aid that never fails a build. tools/add_batch.py
uses the same checks (question_notes) as a gate for new questions.
Only the Python standard library is used.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LONGEST_FACTOR = 1.25

# Words that mark a statement as an exaggeration; test-wise readers rule these out.
ABSOLUTE_RE = re.compile(
    r"\b(only|solely|always|never|all|every|entirely|completely|automatically|cannot|"
    r"guarantee[sd]?|eliminates?|no need|no longer|any)\b", re.I)

# Words too common to tell options apart (compared as 6-letter stems).
STOPWORDS = """a an and are as at be been but by can could do does for from has have how if in into is it
its may more most must need needs no not of on one or other should so such than that the their them then there
these they this those to use used uses using was what when where which while who why will with without would your
you company team business microsoft question answer option options statement statements think consider look
der die das den dem des ein eine einer einen einem und oder ist sind nicht kein keine mit ohne für von zu zum
zur im in auf aus bei was wie wer wo wenn dann auch noch nur mehr als dir du dich dein deine welche welcher
welches überlege denk achte""".split()


def stems(s):
    return {w[:6] for w in re.findall(r"[a-zäöüß0-9]{3,}", s.lower()) if w not in STOPWORDS}


def hint_leaks(q):
    """Stems the hint shares with the correct option(s) but with neither the prompt
    nor any wrong option: matching them is enough to pick the answer."""
    opts = q.get("options") or []
    right = [o["text"] for o in opts if o.get("correct")]
    wrong = [o["text"] for o in opts if not o.get("correct")]
    if not right:
        return set()
    distinct = stems(" ".join(right)) - stems(" ".join(wrong)) - stems(q["prompt"])
    return distinct & stems(" ".join((q.get("hint") or {}).values()))


def absolute_tell(q):
    """Absolute words that appear only on the wrong side of a question."""
    if q.get("type") == "yesno":
        items = [(s["text"], s["answer"]) for s in q["statements"]]
    else:
        items = [(o["text"], bool(o.get("correct"))) for o in q.get("options", [])]
    if any(ABSOLUTE_RE.search(t) for t, ok in items if ok):
        return set()
    return {m.lower() for t, ok in items if not ok for m in ABSOLUTE_RE.findall(t)}


def too_long(q):
    if q.get("type") != "single":
        return None
    right = [len(o["text"]) for o in q["options"] if o.get("correct")]
    wrong = [len(o["text"]) for o in q["options"] if not o.get("correct")]
    if right and wrong and right[0] > max(wrong) * LONGEST_FACTOR:
        return right[0], max(wrong)
    return None


def question_notes(q):
    """All per-question give-aways as short readable notes."""
    notes = []
    n = too_long(q)
    if n:
        notes.append(f"correct option {n[0]} vs longest wrong {n[1]} chars")
    leak = hint_leaks(q)
    if leak:
        notes.append("hint repeats words that only the correct option has: " + ", ".join(sorted(leak)))
    tell = absolute_tell(q)
    if tell:
        notes.append("absolute words only in wrong answers: " + ", ".join(sorted(tell)))
    return notes


def load_questions(scope=None):
    if scope and scope.endswith(".json"):
        files = [Path(scope).resolve()]
    else:
        files = sorted((ROOT / "content").glob(f"{scope or '*'}/questions/*.json"))
    out = []
    for f in files:
        for q in json.loads(f.read_text(encoding="utf-8")).get("questions", []):
            out.append((f.relative_to(ROOT), q))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    questions = load_questions(args[0] if args else None)
    print(f"{len(questions)} questions checked\n")

    flagged = [(f, q, question_notes(q)) for f, q in questions]
    flagged = [x for x in flagged if x[2]]
    if "--summary" not in sys.argv:
        for f, q, notes in flagged:
            for n in notes:
                print(f"  {q['id']}: {n}")
    kinds = Counter(n.split(" ")[0] for _, _, notes in flagged for n in notes)
    print(f"{len(flagged)} question(s) with give-aways: length {kinds['correct']}, "
          f"hint {kinds['hint']}, absolute words {kinds['absolute']}\n")

    patterns = Counter()
    for _, q in questions:
        if q.get("type") == "yesno":
            answers = [s["answer"] for s in q["statements"]]
            patterns[f"{answers.count(True)} yes / {answers.count(False)} no"] += 1
    print("Yes/No series by number of yes and no (should be varied, all yes / all no included):")
    for p, n in patterns.most_common():
        print(f"  {p}: {n}")

    prompts = Counter(q["prompt"] for _, q in questions)
    dups = [p for p, n in prompts.items() if n > 1]
    print(f"\nDuplicate prompts: {len(dups)}")
    for p in dups:
        print(f"  {p}")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
