// Results for practice rounds and simulations: score, table per area, review of every question.
import { h, mount, pct, go } from "../ui.js";
import { t } from "../i18n.js";
import { summarize, shuffle } from "../engine.js";
import { TYPES } from "../types.js";
import { localized, sourceLinks, casePanel } from "./shared.js";
import { simulationRun } from "./simulation.js";

export function resultView(app, exam, opts) {
  const { results, group, retry, simulation = false, message = null, xp = 0, simBonus = 0 } = opts;
  app.busy = true;
  app.rerender = () => resultView(app, exam, opts);
  const n = results.length;
  const ok = results.filter((r) => r.ok).length;
  const rows = summarize(results, group.key, group.order);
  const wrong = results.filter((r) => !r.ok).map((r) => r.q);

  mount(
    h("section", { class: "page-head" }, h("h1", {}, t("resultTitle"))),
    message ? h("p", { class: "notice notice-warn", role: "alert" }, message) : null,
    h("section", { class: "card" },
      h("div", { class: "score" }, h("span", { class: "mono" }, `${ok} / ${n}`), h("span", { class: "muted" }, t("resultPct", { pct: pct(ok, n) })),
        xp ? h("span", { class: "xp-gain mono" }, `+${xp} XP`) : null),
      simBonus ? h("p", { class: "notice" }, t("simPassBonus", { xp: simBonus })) : null,
      simulation ? h("p", { class: "muted" }, t("resultSimNote", { pass: exam.simulation.passingScore })) : null,
      h("div", { class: "table-wrap" }, h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, t("group")), h("th", {}, t("right")), h("th", {}, t("rate")))),
        h("tbody", {}, rows.map((r) => h("tr", {},
          h("td", {}, group.label(r.id)), h("td", {}, `${r.ok} / ${r.n}`),
          h("td", { class: pct(r.ok, r.n) >= 70 ? "text-green" : "text-red" }, `${pct(r.ok, r.n)} %`)))))),
      h("div", { class: "row" },
        wrong.length && retry ? h("button", { type: "button", class: "btn-primary", onclick: () => retry(shuffle(wrong)) }, t("retryWrong", { n: wrong.length })) : null,
        simulation ? h("button", { type: "button", class: "btn-primary", onclick: () => simulationRun(app, exam) }, t("newRound")) : null,
        h("button", { type: "button", onclick: () => go(`#/exam/${exam.id}`) }, t("toExam")))),
    h("section", { class: "card" },
      h("h2", {}, t("review")),
      h("div", { class: "review" }, results.map((r, i) => reviewItem(r, i)))));
}

function reviewItem(r, i) {
  const type = TYPES[r.q.type];
  const state = r.unanswered ? "unanswered" : r.ok ? "yourAnswerRight" : "yourAnswerWrong";
  return h("details", { class: `rev ${r.ok ? "ok" : "bad"}` },
    h("summary", {},
      h("span", { class: "rev-no mono" }, String(i + 1).padStart(2, "0")),
      h("span", { class: "rev-prompt" }, r.q.prompt),
      h("span", { class: `rev-state ${r.ok ? "text-green" : "text-red"}` }, t(state))),
    h("div", { class: "rev-body" },
      r.q.case ? casePanel(r.q.case, false) : null,
      type.render({ q: r.q, vm: r.vm, answer: r.answer, locked: true, reveal: true, onChange: () => {} }),
      h("div", { class: `explain ${r.ok ? "ok" : "bad"}` }, localized(r.ok ? r.q.explain.correct : r.q.explain.wrong), sourceLinks(r.q))));
}
