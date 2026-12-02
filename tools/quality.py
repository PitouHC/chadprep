#!/usr/bin/env python3
"""Lists patterns that let people guess answers without knowing the topic.

Usage: python tools/quality.py
This is a review aid, not a gate: it never fails a build.
"""
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LONGEST_FACTOR = 1.25

questions = []
for f in sorted((ROOT / "content").glob("*/questions/*.json")):
    for q in json.load(open(f, encoding="utf-8")).get("questions", []):
        questions.append((f.relative_to(ROOT), q))

print(f"{len(questions)} questions checked\n")

print(f"Single choice where the correct option is more than {LONGEST_FACTOR}x longer than every wrong one:")
hits = 0
for f, q in questions:
    if q.get("type") != "single":
        continue
    right = [len(o["text"]) for o in q["options"] if o.get("correct")]
    wrong = [len(o["text"]) for o in q["options"] if not o.get("correct")]
    if right and wrong and right[0] > max(wrong) * LONGEST_FACTOR:
        hits += 1
        print(f"  {q['id']}  ({right[0]} vs {max(wrong)} characters)  {f}")
print(f"  {hits} found\n")

patterns = Counter()
for f, q in questions:
    if q.get("type") == "yesno":
        answers = [s["answer"] for s in q["statements"]]
        patterns[f"{answers.count(True)} yes / {answers.count(False)} no"] += 1
print("Yes/No series by number of yes and no (should be varied):")
for p, n in patterns.most_common():
    print(f"  {p}: {n}")

prompts = Counter(q["prompt"] for _, q in questions)
dups = [p for p, n in prompts.items() if n > 1]
print(f"\nDuplicate prompts: {len(dups)}")
for p in dups:
    print(f"  {p}")
