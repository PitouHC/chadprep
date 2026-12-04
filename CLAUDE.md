# CLAUDE.md: rules for AI tools working in chadprep

This file is for Claude and other tools that write questions or code here. Humans read CONTRIBUTING.md, which has the same rules in more detail.

## What chadprep is

A static web app for Microsoft 365 certification practice. Owner: Christoph Hoormann (private project). Public repository, so everything here is visible.

## Hard rules for questions

- Never write or paraphrase real exam questions, and never use braindump sources. Questions come from official Microsoft documentation only (learn.microsoft.com and other official Microsoft domains). Forums and community sites are excluded (e.g. techcommunity.microsoft.com, learn.microsoft.com/answers); `tools/validate.py` enforces the allowed hosts.
- Every question gets at least one `sources` link that actually supports the answer. Check the fact on the page before writing the question. If you can't verify it, don't write the question.
- Prompts and options in English. Hints and explanations in German and English (`{"de": ..., "en": ...}`). German: natural, direct, "du" form, English technical terms as in the Microsoft docs.
- `explain.wrong` names the right answer and explains the trap.
- No give-aways: hints don't use words that only the correct option has, wrong answers don't rely on absolute words ("only", "always", "all" …), the correct option is not routinely the longest, yes/no series vary their pattern (including all yes and all no), and explanations and hints never refer to a statement by position. No fact is asked twice in an exam. `tools/add_batch.py` rejects batches with detectable give-aways; check existing files with `python tools/quality.py <exam>`.
- Ids are permanent. Never rename or reuse an id. New ids: `<exam>.<topic>.<slug>`.
- `outline` = the exam's current `outline.version`, `reviewed` = today.
- Run `python tools/validate.py --stats` after every change; it must report 0 errors.

## Adding or extending an exam

- New exam: `pwsh tools/author-loop.ps1 <id>` sets it up first if `content/<id>/exam.json` is missing (skill init mode → `outline-draft.json` → `tools/new_exam.py`, plus `content/<id>/question-style.md` for the exam's question style), then writes batches; `-SetupOnly` stops after the setup.
- Each exam has `content/<id>/exam.json` (derived from the official study guide, `outline.version` = the "skills measured as of" date), a `plan.json` (target questions per skill), and `questions/` with one file per skill.
- Questions are written weighted, not by topic preference: `python tools/plan.py <id>` names the next skill, batch size and type mix from the outline weights.
- The `chadprep-author` skill writes one batch per run (plan → research → write → `tools/add_batch.py`). Run many batches with `pwsh tools/author-loop.ps1 <id>` (fresh session per batch) until `python tools/plan.py <id> --done`; don't use `/loop`, its context grows with every batch.
- Thin sources: mark a skill `"capped"` in `plan.json` instead of inventing facts; `plan.py` redistributes the remainder to skills with more documented surface.

## Code

- Plain ES modules, no framework, no build step, no dependencies.
- Pure logic in `src/engine.js` with tests in `tests/`. Run `node --test tests/*.test.mjs`.
- Colors only through the tokens in `assets/chadprep.css` (Catppuccin Mocha/Latte, same as blog.hoormann.io). Dark is the default.
- All interface text goes through `t()` in `src/i18n.js`, in both languages.

## Maintaining this file

When something lasting changes (rule, workflow, tech, structure), Claude proposes an update to this file at the end of the task, with the exact text. It is only changed after Christoph confirms. One-off decisions don't belong here. CONTRIBUTING.md carries the same rules in more detail, so a rule change here means checking it there too. Keep the file under 200 lines and free of contradictions.
