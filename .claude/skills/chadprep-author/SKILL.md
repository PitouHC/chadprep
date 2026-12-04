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
`content/<exam>/question-style.md` if it exists. Then one Write of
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

## Init mode (`<exam> init`): set up a brand-new exam

author-loop.ps1 calls this when `content/<exam>/exam.json` does not exist. Write no
questions in this mode. If the exam already exists, report that and stop.

1. One WebFetch of the official study guide,
   `https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/<exam>`,
   with a narrow prompt: "List: exam code, exam title, certification name, the
   'skills measured as of' date, each functional group with its percentage range,
   and under each group its skills with the number of sub-bullets and a short
   summary of each sub-bullet." No study guide page (404, retired exam, not a
   Microsoft exam) → write nothing, report it, stop.
2. One Write of `content/<exam>/outline-draft.json`:
   ```json
   { "code": "AZ-104", "title": "...", "certification": "Microsoft Certified: ...",
     "status": "active", "successor": null,
     "outline": { "version": "<skills measured as of, YYYY-MM-DD>", "url": "<study guide url>" },
     "simulation": { "questions": 50, "minutes": 100, "passingScore": 700 },
     "domains": [ { "id": "identity", "title": "<group title verbatim>", "weight": [20, 25],
       "skills": [ { "id": "identity.entra-users", "title": "<skill title verbatim>", "bullets": 7 } ] } ],
     "focusAreas": [
       { "id": "entra-users", "title": "Users and groups",
         "description": { "de": "...", "en": "..." } },
       { "id": "external-users", "parent": "entra-users", "title": "External users" } ] }
   ```
   - Titles and weights verbatim from the study guide; ids lowercase slugs, short
     (domain id one word, skill id `<domain>.<slug>`).
   - `bullets` = number of sub-bullets of that skill in the study guide.
   - Beta exams: `"status": "beta"`. `simulation`: the values above unless the
     study guide states others.
   - Focus areas: one top-level area per skill with a one-sentence description in
     de and en; under it 3–8 children (no description) that group the skill's
     sub-bullets into topics a learner would practice. Don't add case studies;
     the script does.
3. `python tools/new_exam.py <exam> --target <n>` with `<n>` from the prompt
   (`<exam> init <n>`; without a number leave `--target` out). It validates, then writes exam.json, empty question files, plan.json
   and the catalog entry. "NOT CREATED" → fix the draft with Edit and run it again.
4. One Write of `content/<exam>/question-style.md`, 20–35 lines of English, based
   on the study guide (audience profile and skills); every batch reads it, so keep
   it short. Sections:
   - `# <CODE> question style: <the exam's character in a few words>` and 2–3
     sentences: who the candidate is, what they are expected to do and not do.
   - `## Write questions like these`: 4–6 scenario patterns typical for this exam,
     each with a short example of what is being decided.
   - `## Do not write`: what is below, above or beside the exam's level.
   - `## Case studies`: what the fictional company's profile should contain.
   - `## Type mix`: what `yesno` and `multi` suit in this exam.
   Style only: no product facts, limits or prices (those need a source), no rules
   already in the quality checklist, nothing taken from real exam questions.
5. `python tools/validate.py --stats` (must be 0 errors), then report in one line:
   code, domains, skills, outline version. Stop; batches run in fresh sessions.

## Hard limits (never cross)

- Official Microsoft documentation only (`reference/sources.md`); no forums, no
  braindumps, never paraphrase real exam questions.
- Prompts/options in English; hint and explain in both `de` and `en`.
- Ids are permanent. The batch only lands with 0 validator errors.
