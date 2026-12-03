# Question & case-study field reference

Authoritative schema: `schema/questions.schema.json`. Validator: `tools/validate.py`.
Copy a recent MS-700 question as a starting template. All questions in a file share
`{"schema": 1, "exam": "<id>", "questions": [ ... ]}`.

## Common fields (every question)

| field | notes |
|-------|-------|
| `id` | `<examtoken>.<topic>.<slug>`, lowercase, dot + hyphen. Permanent, never reuse. |
| `skill` | a skill id from the exam's `exam.json` (e.g. `microsoft.copilot`). |
| `focus` | list of focus-area ids from `exam.json` (optional but encouraged). |
| `type` | `single`, `multi` or `yesno`. |
| `prompt` | English. One clear question. |
| `hint` | `{"de": "...", "en": "..."}`, a nudge, not the answer. |
| `explain` | `{"correct": {de,en}, "wrong": {de,en}}`. See quality checklist. |
| `sources` | list of ≥1 allowed https URLs that support the answer. |
| `outline` | the exam's current `outline.version`. |
| `reviewed` | today, `YYYY-MM-DD`. |
| `caseStudy` | optional; id of a case study defined in any question file of the exam. |

## Type: single / multi

```json
"options": [
  { "text": "Right answer", "correct": true },
  { "text": "Wrong answer" }
]
```
- 2–8 options, no duplicate texts. Write `"correct": true` only on right answers,
  omit it on wrong ones.
- `single`: exactly one correct. `multi`: at least two correct and at least one
  wrong; state the count in the prompt ("Which TWO…").

## Type: yesno

```json
"statements": [
  { "text": "A statement to judge.", "answer": true },
  { "text": "Another statement.", "answer": false }
]
```
- 2–5 statements, each with a boolean `answer`. Vary the yes/no ratio across
  questions (`tools/quality.py` reports the distribution).

## Case study

In `caseStudies` of a question file:
```json
{ "id": "<examtoken>.case.<slug>", "title": "Contoso",
  "sections": [ { "heading": "Overview", "text": "..." }, ... ] }
```
Then write several questions with `"caseStudy": "<that id>"`, ideally spanning more
than one domain. Each such question still needs its own sources.
