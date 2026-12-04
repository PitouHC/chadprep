---
name: chadprep-author
description: Author chadprep certification practice questions, one weighted batch per invocation. Use when asked to write questions for an exam (e.g. AB-731, MS-700), build an exam up toward its target, or run the authoring loop. For many batches run `pwsh tools/author-loop.ps1 <exam>` (fresh session per batch) instead of /loop.
---

# chadprep: one question batch

You write one batch of exam practice questions, weighted by the official outline and
verified against official Microsoft documentation. CLAUDE.md is already in context.
Do exactly one batch, then stop. Context is the cost: never read whole question
files, never print more than you need. Shell: only `python tools/...` commands, one
per call (no `python -c`, no chaining); search prompts across files with the Grep tool.

## 1. Plan and coverage (two commands)

```
python tools/plan.py <exam>              # NEXT BATCH: skill, count, file, types
python tools/plan.py <exam> --coverage   # that skill: existing ids/prompts, focus gaps, used sources, one style example
```
COMPLETE → report it and stop. Write new angles: favour focus areas with low counts
or "still at 0", never repeat an existing prompt's idea. If case studies are below
target, this batch is a case study instead (6–8 questions, see style guide).

## 2. Research (cache first)

```
python tools/cache.py <exam> list                 # cached URLs
python tools/cache.py <exam> show <keyword> ...   # only the entries you need
```
Facts in the cache were verified on that page: use them without fetching again.
Fetch only for facts you still need. Give WebFetch a narrow prompt: "List as short
bullets the facts this page states about <topic>: ..." so the result stays small.
Then append what you verified:
```
python tools/cache.py <exam> add <url> <<'EOF'
fact one
fact two
EOF
```
No fact on an allowed page → no question. Thin docs → `"capped"` in plan.json.

## 3. Write the whole batch in one file

Read once: `reference/quality-checklist.md`, `reference/schema.md`, and
`reference/question-style-<exam>.md` if it exists. Then one Write of
`content/<exam>/batch.json`:

```json
{ "questions": [ {...}, {...} ], "caseStudies": [ ... optional ... ] }
```
- Follow the style example from `--coverage`. Omit `outline` and `reviewed`; they
  are filled in. The target file follows from each question's `skill`; for a case
  study add `"file": "questions/case-studies.json"`.
- No give-aways (rules in the quality checklist): hint without words from the
  correct option, wrong answers without absolute words, correct option not longer,
  yes/no ratio varied. `explain.wrong` names the right answer and the trap; de in
  "du" form.
- No fact twice: `--coverage` shows each question's answer. For a central term also
  Grep the other files of the exam.

## 4. Add and check (one command)

```
python tools/add_batch.py <exam> content/<exam>/batch.json
```
It validates everything and checks for give-aways, and writes nothing if anything
fails: fix `batch.json` with Edit and run it again. Fix the cause (rethink the hint
or the distractor); don't just swap in synonyms or pad options to get past the check.
Do not run validate/quality/plan separately; add_batch already reports them.

## 5. Independent review

Called as `<exam> loop`: skip this step, author-loop.ps1 runs the review itself.
Otherwise run `python tools/review.py <exam>` (timeout 600000 ms). A fresh session
answers the new questions without the key. On findings, do "Fix mode" once, then run
the review once more.

## 6. Report

One line: skill, questions added, Ist/Soll from add_batch's output, review result. Stop.

## Fix mode (`<exam> fix`)

Skip steps 1–4. Read `.claude/author-logs/review-<exam>.md`. For each question under
"Blocking" (the advice section needs no action), Grep
the id in its file, Read only that question and check the point against its source.
The reviewer can be wrong: change nothing then and say why in your report.
- Fix the cause with Edit (hint and explanations must still match), set `reviewed`.
- `duplicate` or unfixable, and the id is in `review-pending-<exam>.json` (so not yet
  published): rewrite it to test a different fact, or remove it.
- Already published ids: never change which fact they test and never remove them;
  report them for Christoph instead.
Then run `python tools/validate.py` and `python tools/quality.py <file>` once and
report in one line per id. In `loop fix` runs, don't start the review yourself.

## Starting a brand-new exam

Only when the exam does not exist yet: derive `content/<id>/exam.json` from the
official study guide (domains, skills, weights verbatim; `outline.version` = the
"skills measured as of" date), add it to `content/catalog.json`, create empty
`questions/<skill>.json` files (`{"schema": 1, "exam": "<id>", "questions": []}`),
run `python tools/plan.py <id> --init <total>` and set each skill's `bullets`
(count of outline sub-bullets). Then run batches.

## Hard limits (never cross)

- Official Microsoft documentation only (`reference/sources.md`); no forums, no
  braindumps, never paraphrase real exam questions.
- Prompts/options in English; hint and explain in both `de` and `en`.
- Ids are permanent. The batch only lands with 0 validator errors.
