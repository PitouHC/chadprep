// Exam simulation: timed, no hints, free navigation with flags, scored at the end.
import { h, mount, swap, swapKeepFocus, confirmButton, go, setTitle } from "../ui.js";
import { t } from "../i18n.js";
import { answer, simulationDone, announce } from "../gamify.js";
import { buildSimulation } from "../engine.js";
import { TYPES } from "../types.js";
import { typeChip, domainTitle, casePanel } from "./shared.js";
import { resultView } from "./result.js";

let timer = null;

export function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

export function simulationRun(app, exam) {
  setTitle(() => `${exam.code} ${t("simTitle")}`);
  stopTimer();
  const { questions } = buildSimulation(exam.domains, exam.questions, exam.simulation.questions);
  const items = questions.map((q) => {
    const type = TYPES[q.type];
    return { q, type, vm: type.prepare(q, Math.random), answer: type.empty(), flagged: false };
  });
  const run = { items, i: 0, ends: Date.now() + exam.simulation.minutes * 60000, done: false };
  const clock = h("span", { class: "clock mono", "aria-label": t("timeLeft") });
  const tick = () => {
    const left = Math.max(0, run.ends - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    clock.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    clock.classList.toggle("low", left < 5 * 60000);
    if (left === 0) submit(app, exam, run, t("timeUp"));
  };
  tick();
  timer = setInterval(tick, 1000);
  show(app, exam, run, clock);
}

const answered = (it) => it.type.complete(it.q, it.vm, it.answer);

function show(app, exam, run, clock) {
  app.busy = true;
  app.rerender = null;
  const it = run.items[run.i];
  const body = h("div");
  const draw = () => swapKeepFocus(body, it.type.render({ q: it.q, vm: it.vm, answer: it.answer, locked: false, reveal: false, onChange: (a) => { it.answer = a; draw(); swap(nav, overview()); } }));
  const goTo = (i) => { run.i = i; show(app, exam, run, clock); };

  const overview = () => h("div", { class: "overview", role: "navigation", "aria-label": t("overview") },
    run.items.map((x, i) => h("button", {
      type: "button", class: `ov${i === run.i ? " cur" : ""}${answered(x) ? " done" : ""}${x.flagged ? " flag" : ""}`,
      "aria-current": i === run.i ? "step" : false, onclick: () => goTo(i),
    }, String(i + 1))));
  const nav = h("div", {}, overview());

  const flagBtn = h("button", { type: "button", "aria-pressed": String(it.flagged), class: it.flagged ? "flag-on" : "",
    onclick: () => { it.flagged = !it.flagged; flagBtn.textContent = it.flagged ? t("flagged") : t("flag"); flagBtn.classList.toggle("flag-on", it.flagged); flagBtn.setAttribute("aria-pressed", String(it.flagged)); swap(nav, overview()); } },
  it.flagged ? t("flagged") : t("flag"));

  const openCount = () => run.items.filter((x) => !answered(x)).length;
  const flagCount = () => run.items.filter((x) => x.flagged).length;

  mount(
    h("div", { class: "row spread" },
      confirmButton(t("leaveSim"), t("leaveConfirm"), () => { stopTimer(); go(`#/exam/${exam.id}`); }, { class: "btn-link" }),
      h("span", { class: "row" }, h("span", { class: "muted mono" }, t("qOf", { i: run.i + 1, n: run.items.length })), clock)),
    nav,
    it.q.case ? casePanel(it.q.case, true) : null,
    h("article", { class: "card question" },
      h("div", { class: "row" }, typeChip(it.q)),
      h("p", { class: "prompt" }, it.q.prompt),
      body,
      h("div", { class: "row spread" },
        h("span", { class: "row" },
          h("button", { type: "button", disabled: run.i === 0, onclick: () => goTo(run.i - 1) }, t("prev")),
          run.i + 1 < run.items.length ? h("button", { type: "button", class: "btn-primary", onclick: () => goTo(run.i + 1) }, t("next")) : null),
        h("span", { class: "row" }, flagBtn,
          confirmButton(t("submit"), () => t("submitConfirm", { open: openCount(), flagged: flagCount() }), () => submit(app, exam, run), { class: run.i + 1 === run.items.length ? "btn-primary" : "" })))));
  draw();
}

function submit(app, exam, run, message) {
  if (run.done) return;
  run.done = true;
  stopTimer();
  let xp = 0;
  const unlocked = [];
  let levelUp = null;
  const results = run.items.map((it) => {
    const done = answered(it);
    const ok = done && it.type.grade(it.q, it.vm, it.answer);
    const award = answer(app, it.q, ok, "simulation", { quiet: true });
    xp += award.xp;
    unlocked.push(...award.unlocked);
    levelUp = award.levelUp || levelUp;
    return { q: it.q, ok, vm: it.vm, answer: it.answer, unanswered: !done };
  });
  const pctRight = results.length ? Math.round((results.filter((r) => r.ok).length / results.length) * 100) : 0;
  const sim = simulationDone(app, pctRight);
  xp += sim.bonus;
  announce({ levelUp: sim.levelUp || levelUp, unlocked: [...unlocked, ...sim.unlocked] });
  resultView(app, exam, {
    results,
    simulation: true,
    xp,
    simBonus: sim.bonus,
    message,
    group: { key: (q) => q.domain, order: exam.domains.map((d) => d.id), label: (id) => domainTitle(exam, id) },
    retry: null,
  });
}
