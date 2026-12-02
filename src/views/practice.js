// Practice: one question at a time, hint on request, explanation right after checking.
import { h, mount, swap, swapKeepFocus, bar, go } from "../ui.js";
import { t, loc } from "../i18n.js";
import { answer } from "../gamify.js";
import { TYPES } from "../types.js";
import { explainBox, localized, typeChip, skillTitle, focusTitle, casePanel } from "./shared.js";
import { resultView } from "./result.js";

export function practiceRun(app, exam, questions, mode) {
  const run = { questions, i: 0, results: [], mode };
  show(app, exam, run);
}

function show(app, exam, run) {
  app.busy = true;
  app.rerender = null;
  const q = run.questions[run.i];
  const type = TYPES[q.type];
  const vm = type.prepare(q, Math.random);
  let given = type.empty();
  let checked = false;

  const body = h("div");
  const hintBox = h("div");
  const feedback = h("div", { "aria-live": "polite" });
  const checkBtn = h("button", { type: "button", class: "btn-primary", disabled: true, onclick: check }, t("check"));
  const hintBtn = h("button", { type: "button", onclick: () => { swap(hintBox, h("div", { class: "hint" }, h("strong", {}, t("hint")), localized(q.hint))); hintBtn.hidden = true; } }, t("hint"));
  hintBtn.hidden = !q.hint || !loc(q.hint).text;
  const last = run.i + 1 === run.questions.length;
  const nextBtn = h("button", { type: "button", class: "btn-primary", hidden: true, onclick: () => { run.i++; last ? finish(app, exam, run) : show(app, exam, run); } }, last ? t("finish") : t("next"));

  const draw = () => {
    swapKeepFocus(body, type.render({ q, vm, answer: given, locked: checked, reveal: checked, onChange: (a) => { given = a; draw(); checkBtn.disabled = !type.complete(q, vm, given); } }));
  };

  function check() {
    checked = true;
    const ok = type.grade(q, vm, given);
    run.results.push({ q, ok, vm, answer: given });
    const award = answer(app, q, ok, "practice");
    run.xp = (run.xp || 0) + award.xp;
    draw();
    checkBtn.hidden = true;
    hintBtn.hidden = true;
    swap(feedback, explainBox(q, ok, award));
    nextBtn.hidden = false;
    nextBtn.focus();
  }

  // the case text opens fully the first time, afterwards it starts collapsed
  if (q.case) queueMicrotask(() => (run.caseSeen ||= new Set()).add(q.case.id));
  const area = run.mode === "focus" ? q.focus.map((f) => focusTitle(exam, f)).join(", ") : skillTitle(exam, q.skill);
  mount(
    h("div", { class: "row spread" },
      h("button", { type: "button", class: "btn-link", onclick: () => (run.results.length ? finish(app, exam, run) : go(`#/exam/${exam.id}`)) },
        run.results.length ? t("endAndScore") : t("abort")),
      h("span", { class: "muted mono" }, t("qOf", { i: run.i + 1, n: run.questions.length }))),
    bar(run.i, run.questions.length),
    q.case ? casePanel(q.case, !run.caseSeen?.has(q.case.id)) : null,
    h("article", { class: "card question" },
      h("div", { class: "row" }, h("span", { class: "chip" }, area), typeChip(q)),
      h("p", { class: "prompt" }, q.prompt),
      body, hintBox, feedback,
      h("div", { class: "row" }, checkBtn, hintBtn, nextBtn)));
  draw();
}

function finish(app, exam, run) {
  const group = run.mode === "focus"
    ? { key: (q) => q.focus, order: exam.focusAreas.map((f) => f.id), label: (id) => focusTitle(exam, id) }
    : { key: (q) => q.skill, order: exam.domains.flatMap((d) => d.skills.map((s) => s.id)), label: (id) => skillTitle(exam, id) };
  resultView(app, exam, {
    results: run.results,
    xp: run.xp || 0,
    group,
    retry: (wrong) => practiceRun(app, exam, wrong, run.mode),
  });
}
