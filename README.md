# chadprep

Practice for Microsoft 365 certification exams. Original questions, real explanations, a source on Microsoft Learn for every answer. **No braindumps.**

> We all know braindumps are evil. They break the exam agreement you accept before every Microsoft exam, they cost money, and they teach you to recognize answers instead of understanding Teams, Intune or Entra. chadprep is the other way: questions written from the documentation, each one explained, so you can pass the exam *and* survive the first customer call afterwards.

**Live:** [chadprep.hoormann.io](https://chadprep.hoormann.io)

## What you get

- **Practice by official domain.** Questions are mapped to the skills of the current Microsoft study guide, so you see exactly where you stand per domain and skill, and where the question pool is still thin.
- **Practice by focus area.** Cross-cutting topics like *Teams Phone*, with sub-areas such as call queues, auto attendants, dial plans or voice routing. Good for the topic that keeps tripping you up.
- **Exam simulation.** Timed, no hints, questions drawn by the weight of each domain, flags and an overview like in the real exam, results per domain at the end.
- **Explanations in German and English**, questions in English like the real exam. Dark mode by default, light mode on request.
- **Level up while you learn.** XP for every answer, ten levels from *Tenant Tourist* to *Tenant Overlord*, 18 achievements and mastery per area: a question counts as mastered once you get it right twice in a row.
- **Your save game stays in your browser.** No account, no tracking, no server. Save it to a JSON file to back it up or move it to another device, and load it again to continue where you left off.

## Exams

| Exam | Title | Status | Questions |
| --- | --- | --- | --- |
| MS-700 | Managing Microsoft Teams | active | 254, every skill of the outline, 3 case studies, legacy topics |

More exams (e.g. MD-102 and the successor of MS-102) can be added without touching the app, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Run it locally

The app is plain HTML, CSS and JavaScript modules. No build, no dependencies. Browsers don't load modules from `file://`, so start any static web server in the project folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

## Check content and logic

```bash
python tools/validate.py --stats   # validates all content, prints coverage per domain, skill and focus area
python tools/quality.py            # lists patterns that make answers guessable
node --test tests/*.test.mjs       # tests for selection, simulation planning and scoring
```

Both run automatically on every push and pull request.

## Project layout

```
index.html                 the app shell
assets/                    stylesheet, favicon
src/                       app code (ES modules, no framework)
  main.js                  routing and header controls
  content.js               loads catalog, exams and questions
  engine.js                pure logic: selection, simulation plan, scoring
  types.js                 question types (single, multi, yesno)
  i18n.js                  interface texts DE/EN
  store.js                 preferences and progress in localStorage
  views/                   home, exam, practice, simulation, result
content/
  catalog.json             list of exams
  <exam>/exam.json         outline: domains, weights, skills, focus areas
  <exam>/questions/*.json  question files
schema/                    JSON schemas for editor autocomplete
tools/validate.py          content validation (standard library only)
tools/quality.py           review aid for guessable patterns
tests/                     node:test tests
```

## Disclaimer

chadprep is a private, non-commercial project and is not affiliated with or endorsed by Microsoft. Microsoft, Microsoft 365, Teams and related names are trademarks of Microsoft Corporation. The questions are written from public documentation; they are not real exam questions and don't guarantee a pass. Always check details against Microsoft Learn, the products change faster than any question pool.

Some questions were drafted with AI assistance and reviewed against the linked sources. If something is wrong or outdated, please open an issue.

## License

- Code: [MIT](LICENSE)
- Questions and explanations in `content/`: [CC BY-SA 4.0](LICENSE-CONTENT.md)
- Colors: [Catppuccin](https://catppuccin.com) (MIT)

Made by Christoph Hoormann · [blog.hoormann.io](https://blog.hoormann.io)
