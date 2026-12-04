# Contributing to chadprep

Thanks for helping. Most contributions are questions, so this guide is mostly about them.

## The one rule: no exam content

Every Microsoft exam starts with an agreement that forbids sharing its questions. That includes questions you remember from your own attempt, rewritten ones, and anything from braindump sites. **Pull requests that contain or paraphrase real exam questions will be closed.**

Write questions from the documentation instead: take a fact from official Microsoft documentation, build a realistic scenario around it, and link the page.

Sources must be official Microsoft documentation. Forums and community content are **not** allowed, because they carry administrators' assumptions and half-knowledge that lead to inconsistent or wrong questions. `tools/validate.py` enforces this:

- **Allowed hosts:** `learn.microsoft.com`, `microsoft.com`, `azure.microsoft.com`, `adoption.microsoft.com`, `support.microsoft.com`.
- **Blocked** (even on an allowed host): `learn.microsoft.com/answers` (Q&A), any `/t5/` community thread, `techcommunity.microsoft.com`, and anything outside the allowed Microsoft hosts (Stack Overflow, Reddit, braindump sites …).

## How a question looks

Questions live in `content/<exam>/questions/*.json`, and every file must be listed in `questionFiles` of the exam's `exam.json`. New exams use one file per skill (see [Adding an exam](#adding-an-exam)); older exams like MS-700 group by focus topic (e.g. `teams-phone.json`).

```json
{
  "id": "ms700.phone.cq-opt-out",
  "skill": "calling.phone",
  "focus": ["call-queues"],
  "type": "single",
  "prompt": "A representative has opted out of taking calls but shows presence 'Available'. What happens?",
  "options": [
    { "text": "No calls are routed to the representative", "correct": true },
    { "text": "Calls are routed because presence is Available" },
    { "text": "Calls are routed only if no other agent is available" }
  ],
  "hint": { "de": "Opt-out schlägt Presence.", "en": "Opt-out beats presence." },
  "explain": {
    "correct": { "de": "…", "en": "…" },
    "wrong": { "de": "…", "en": "…" }
  },
  "sources": ["https://learn.microsoft.com/en-us/microsoftteams/create-a-phone-system-call-queue"],
  "outline": "2026-10-27",
  "reviewed": "2026-12-02"
}
```

| Field | Rule |
| --- | --- |
| `id` | Lowercase, dot-separated: `<exam>.<topic>.<slug>`. **Never change an id after it was published**, progress is stored by id. |
| `skill` | One skill id from `exam.json`. It decides the official domain and the simulation weight. |
| `focus` | Zero or more focus area ids from `exam.json`. Use the most specific sub-area. |
| `type` | `single` (exactly one correct), `multi` (two or more correct; the app tells the user how many), `yesno` (2 to 5 statements, see below). |
| `prompt`, options, statements | English, like the real exam. |
| `options` | Mark right answers with `"correct": true`, leave it out on wrong ones. The app shuffles; set `"shuffle": false` if the order matters. |
| `statements` | For `yesno`: `{ "text": "...", "answer": true }`. The app shuffles them too, so explanations and hints must not refer to "the first/second/third statement". Vary the pattern, including all yes and all no: not every series should have exactly one "No". |
| `hint` | Optional. A nudge, not the answer: no words that only the correct option has. |
| `explain` | Required. `correct` is shown after a right answer, `wrong` after a wrong one. `wrong` must say what the right answer is and why the trap is a trap. German and English; one language is fine for a first PR, the app shows a note. |
| `sources` | At least one link to official Microsoft documentation that supports the answer (see the allowed/blocked hosts above). No forums. |
| `outline` | The `outline.version` of `exam.json` you wrote the question for. When Microsoft updates the outline, the validator lists every question that needs a review. |
| `reviewed` | Date you last checked the question against its sources. |

### What makes a good question

- A scenario an admin actually meets, not trivia for its own sake. Numbers and limits are fine when they matter in practice (queue sizes, agent limits).
- Wrong options are plausible: each one is a real alternative that breaks a stated constraint, not something invented or obviously silly.
- Wrong options and false statements don't rely on absolute words ("only", "always", "never", "all" …). Make them wrong in substance.
- Hints name a way of thinking. They don't repeat words that only the correct option has.
- Each fact is asked once per exam.
- The right answer is not always the longest one. Keep all options about the same length and level of detail, without padding wrong ones.
- `python tools/quality.py <exam>` lists questions with detectable give-aways (length, hint, absolute words). It only compares words, so a clean result doesn't prove a question is good.
- Explanations explain. "B is correct" teaches nothing; "B, because X; A would need Y" does.
- No real company names except the usual fictional ones (Contoso, Fabrikam, …).

## Case studies

Like in the real exam, a case study is a company scenario with several questions. Define it once in `caseStudies` at the top level of a question file and refer to it from each question with `"caseStudy": "<id>"`:

```json
"caseStudies": [{
  "id": "ms700.case.northwind-traders",
  "title": "Northwind Traders",
  "sections": [
    { "heading": "Overview", "text": "Paragraph text.\n\nNext paragraph." },
    { "heading": "Requirements", "text": "- First requirement\n- Second requirement" }
  ]
}]
```

Usual sections: Overview, Existing environment, Planned changes, Requirements, Problem statements. Lines starting with `- ` become a list. Tag the questions with the case's focus area too, so it can be practiced as a set. Use only fictional companies (Contoso, Fabrikam, Northwind Traders, Woodgrove Bank, Tailspin Toys, …).

## Adding an exam

The quick way needs Claude Code (`claude` in your PATH), PowerShell 7 and Python 3. In the repository folder, run:

```
pwsh tools/author-loop.ps1 az-104 -SetupOnly
```

If `content/az-104/exam.json` doesn't exist yet, a setup session reads the official study guide and writes `content/az-104/outline-draft.json` (domains, weights, skills, sub-bullet counts, focus areas). Then `python tools/new_exam.py az-104` turns the draft into `exam.json`, one empty question file per skill plus `case-studies.json`, `plan.json` (target 250, change it with `-Target 300`) and the catalog entry. It validates first and writes nothing if the draft has errors. The setup session also writes `content/az-104/question-style.md`, a short description of the exam's audience and question style that every batch reads. Check `exam.json` against the study guide and adjust the style file if needed, then run the same command without `-SetupOnly` to start writing questions. Without `-SetupOnly`, setup and question batches run in one go.

To set an exam up by hand instead:

1. Create `content/<exam-id>/exam.json` (see `schema/exam.schema.json`). Copy domains, weights and skill groups from the official study guide and set `outline.version` to its "skills measured as of" date.
2. Add the exam to `content/catalog.json`.
3. Add one question file per skill (`questions/<skill-with-dash>.json`, e.g. `microsoft-copilot.json`) and list them in `questionFiles`. An empty `"questions": []` is fine while the exam is being built.
4. For a retired exam set `"status": "retired"` and `"successor"` to the new exam's id.

### Writing questions weighted by the outline

So an exam matches its outline from the start (rather than over-investing in one topic), questions are planned, not written ad hoc:

1. `python tools/plan.py <exam> --init 250` writes a `content/<exam>/plan.json` skeleton for a target of 250 questions. Set each skill's `bullets` to the number of sub-bullets it has in the study guide; the target per skill is the domain's weight share split by those bullets. A skill can instead carry an explicit `"target"`, or a `"capped": <n>` ceiling when Microsoft documentation is too thin to fill it honestly — `plan.py` redistributes a capped skill's remainder.
2. `python tools/plan.py <exam>` shows target vs. actual per skill (actual is counted live from the files, so an interrupted run just continues), the type mix, the case-study count, and the next batch to write.
3. The `chadprep-author` skill writes one batch per run. To fill an exam automatically, run this in a terminal:
   ```
   pwsh tools/author-loop.ps1 <exam-id>
   ```
   For example: `pwsh tools/author-loop.ps1 ab-731 -MaxRuns 5`. Every batch runs in a fresh headless Claude Code session, so the context stays small; a single `/loop` session keeps growing and costs many times the tokens. The script stops when `python tools/plan.py <exam> --done` reports complete, after two runs without new questions, or after `-MaxRuns`, and logs token usage per run to `.claude/author-logs/`.
4. Helpers the skill uses so it never has to read whole files: `python tools/plan.py <exam> --coverage [skill]` (existing questions of a skill, focus gaps, sources used, a style example), `python tools/cache.py <exam> list|show|add` (the research cache of verified facts), and `python tools/add_batch.py <exam> <batch.json>` (adds a whole batch and writes nothing if there is a validation error, a detectable give-away, a duplicate prompt or a missing language).
5. Independent review: `python tools/review.py <exam>` starts a fresh Claude Code session that gets the new questions with shuffled options, without answer key, hints or explanations, checks them against their sources. Blocking findings are answers that differ from the key, unsupported or ambiguous items, duplicates and wording errors; "guessable" is only advice unless you pass `--strict`. The loop runs it after every batch, followed by one fix session if needed (`-NoReview` skips it). Existing content can be reviewed with `--file <name>.json` or `--ids a,b`. A question that fails twice is listed in `.claude/author-logs/review-<exam>-manual.md` for a human.

## Before you open a pull request

```bash
python tools/validate.py --stats
node --test tests/*.test.mjs
```

Then start a local server (`python -m http.server`) and answer your new questions once in the app. CI runs the same checks.

## Code

Game rules (XP, levels, achievements) live in `src/game.js`; new achievements are one entry in `ACHIEVEMENTS` with a `check` function and a test.

Plain ES modules, no framework, no build. Keep it that way unless there's a strong reason. A new question type is one entry in `src/types.js` plus its rules in `tools/validate.py`. Logic without DOM goes into `src/engine.js` and gets a test.
