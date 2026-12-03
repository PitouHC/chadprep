# Quality checklist (the MS-700 bar)

Before you add a question, every line below must be true. This is the bar the
existing MS-700 questions meet.

## The fact

- [ ] The answer is stated on an allowed Microsoft documentation page (not inferred,
      not from a forum). The `sources` URL is that page.
- [ ] The question tests understanding, not trivia or memorised strings.

## Prompt and options

- [ ] Prompt is in English, unambiguous, one question.
- [ ] Exactly one defensible correct answer for `single`; for `multi` the prompt
      says how many ("Which TWO…").
- [ ] Wrong options are plausible and roughly the same length as the correct one.
      The correct option is **not** conspicuously longer or more detailed — that is
      a give-away (`tools/quality.py` flags correct > 1.25× every wrong option).
- [ ] No "all of the above", no joke options, no overlapping options.

## Hint and explanation (both `de` and `en`)

- [ ] `hint` nudges toward the reasoning without revealing the answer.
- [ ] `explain.correct` says why the right answer is right, in one or two sentences.
- [ ] `explain.wrong` **names the correct answer** and explains the specific trap in
      the tempting wrong option(s).
- [ ] German is natural, direct, "du" form; English technical terms stay in English
      as the Microsoft docs write them (e.g. "resource account", "grounding").

## Bookkeeping

- [ ] `id` is new and permanent; `skill` and every `focus` exist in `exam.json`.
- [ ] `outline` = the exam's current `outline.version`; `reviewed` = today.
- [ ] `python tools/validate.py --stats` → `0 error(s)`.
- [ ] `python tools/quality.py` shows no new give-away pattern for your ids, and the
      yes/no ratio stays varied.
