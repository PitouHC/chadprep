// Exam page: simulation card and practice card (by official domain or by focus area).
import { h, mount, swap, bar, setTitle } from "../ui.js";
import { t, loc } from "../i18n.js";
import { status, isMastered } from "../store.js";
import { planSimulation, pickPractice } from "../engine.js";
import { focusTree } from "../content.js";
import { statusBadge, weightText, formatDate } from "./shared.js";
import { practiceRun } from "./practice.js";
import { simulationRun } from "./simulation.js";

// Selection survives re-rendering and returning from a round, per exam.
const memory = new Map();

/** Leaves of the selection tree. Domain mode: skills. Focus mode: child areas, plus the parent itself if questions are tagged with it directly. */
export function groupsFor(exam, mode) {
  if (mode === "domain") {
    return exam.domains.map((d) => ({
      id: d.id, title: d.title, extra: weightText(d.weight),
      leaves: d.skills.map((s) => ({ id: s.id, title: s.title, match: (q) => q.skill === s.id })),
    }));
  }
  return focusTree(exam).map((f) => {
    const leaves = f.children.map((c) => ({ id: c.id, title: c.title, match: (q) => q.focus.includes(c.id) }));
    const direct = { id: f.id, title: f.children.length ? `${f.title} (${t("generalArea")})` : f.title, match: (q) => q.focus.includes(f.id) };
    if (!f.children.length || exam.questions.some(direct.match)) leaves.unshift(direct);
    return { id: f.id, title: f.title, extra: loc(f.description).text, leaves };
  });
}

function stateFor(exam) {
  if (!memory.has(exam.id)) memory.set(exam.id, { mode: "domain", selected: { domain: null, focus: null }, filter: "all", limit: "", shuffle: true });
  const st = memory.get(exam.id);
  for (const mode of ["domain", "focus"]) {
    if (!st.selected[mode]) {
      st.selected[mode] = new Set(groupsFor(exam, mode).flatMap((g) => g.leaves).filter((l) => exam.questions.some(l.match)).map((l) => l.id));
    }
  }
  return st;
}

export function examView(app, exam) {
  setTitle(() => exam.code);
  const st = stateFor(exam);
  mount(
    h("a", { class: "back", href: "#/" }, "← " + t("allExams")),
    h("section", { class: "page-head" },
      h("div", { class: "meta" }, h("span", { class: "code" }, exam.code), statusBadge(exam),
        h("a", { class: "meta-link", href: exam.outline.url, target: "_blank", rel: "noopener" }, t("outline", { date: formatDate(exam.outline.version) }))),
      h("h1", {}, exam.title),
      h("p", { class: "lead" }, exam.certification)),
    h("div", { class: "columns" }, practiceCard(app, exam, st), simulationCard(app, exam)));
}

function simulationCard(app, exam) {
  const sim = exam.simulation;
  const plan = planSimulation(exam.domains, exam.questions, sim.questions);
  return h("section", { class: "card", "aria-labelledby": "sim-title" },
    h("h2", { id: "sim-title" }, t("simTitle")),
    h("p", { class: "muted" }, t("simLead", { n: plan.total, min: sim.minutes })),
    h("div", { class: "table-wrap" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, t("simDomain")), h("th", {}, t("simWeight")), h("th", {}, t("simPool")), h("th", {}, t("simPlanned")))),
      h("tbody", {}, plan.rows.map((r) => h("tr", { class: r.available < Math.round(r.ideal) ? "thin" : "" },
        h("td", {}, r.title), h("td", {}, weightText(r.weight)), h("td", {}, r.available), h("td", {}, r.planned)))))),
    plan.reduced ? h("p", { class: "notice" }, t("simReduced", { n: plan.total })) : null,
    plan.thin ? h("p", { class: "notice notice-warn" }, t("simThin", { n: plan.thin })) : null,
    h("div", { class: "row" }, h("button", { class: "btn-primary", type: "button", disabled: !plan.total, onclick: () => simulationRun(app, exam) }, t("simStart"))));
}

function practiceCard(app, exam, st) {
  const treeBox = h("div", { class: "tree" });
  const out = h("p", { class: "notice notice-bad", role: "alert", hidden: true });
  const count = h("span", { class: "muted" });

  const selectedQuestions = () => {
    const leaves = groupsFor(exam, st.mode).flatMap((g) => g.leaves).filter((l) => st.selected[st.mode].has(l.id));
    return exam.questions.filter((q) => leaves.some((l) => l.match(q)));
  };
  const refresh = () => {
    swap(treeBox, ...tree(exam, st, refresh));
    const n = pickPractice(selectedQuestions(), { filter: st.filter, doShuffle: false, statusOf: status }).length;
    count.textContent = t("questions", { n: st.limit ? Math.min(n, +st.limit) : n });
  };

  const modeBtn = (mode, label) => h("button", {
    type: "button", class: `seg${st.mode === mode ? " on" : ""}`, "aria-pressed": String(st.mode === mode),
    onclick: (e) => {
      st.mode = mode;
      e.currentTarget.parentElement.querySelectorAll(".seg").forEach((b) => { b.classList.toggle("on", b === e.currentTarget); b.setAttribute("aria-pressed", String(b === e.currentTarget)); });
      refresh();
    },
  }, label);

  const filter = h("select", { id: "filter", onchange: (e) => { st.filter = e.target.value; refresh(); } },
    [["all", t("selAll")], ["open", t("selOpen")], ["wrong", t("selWrong")]].map(([v, l]) => h("option", { value: v, selected: st.filter === v }, l)));
  const limit = h("input", { id: "limit", type: "number", min: "1", inputmode: "numeric", placeholder: t("limitAll"), value: st.limit, oninput: (e) => { st.limit = e.target.value; refresh(); } });
  const shuf = h("input", { id: "shuffle", type: "checkbox", checked: st.shuffle, onchange: (e) => { st.shuffle = e.target.checked; } });

  const start = () => {
    const qs = pickPractice(selectedQuestions(), { filter: st.filter, limit: +st.limit || 0, doShuffle: st.shuffle, statusOf: status });
    if (!qs.length) { out.textContent = t("nothingSelected"); out.hidden = false; return; }
    practiceRun(app, exam, qs, st.mode);
  };

  const card = h("section", { class: "card", "aria-labelledby": "practice-title" },
    h("h2", { id: "practice-title" }, t("practiceTitle")),
    h("p", { class: "muted" }, t("practiceLead")),
    h("p", { class: "muted small" }, t("masteryExplain")),
    h("div", { class: "segmented", role: "group" }, modeBtn("domain", t("byDomain")), modeBtn("focus", t("byFocus"))),
    treeBox,
    h("div", { class: "form-grid" },
      h("label", { for: "filter" }, t("selection")), filter,
      h("label", { for: "limit" }, t("limit")), limit),
    h("label", { class: "check" }, shuf, t("shuffle")),
    out,
    h("div", { class: "row" }, h("button", { class: "btn-primary", type: "button", onclick: start }, t("practiceStart")), count));
  refresh();
  return card;
}

function tree(exam, st, refresh) {
  const sel = st.selected[st.mode];
  const groups = groupsFor(exam, st.mode);
  const quick = h("div", { class: "row small" },
    h("button", { type: "button", class: "btn-link", onclick: () => { groups.flatMap((g) => g.leaves).filter((l) => exam.questions.some(l.match)).forEach((l) => sel.add(l.id)); refresh(); } }, t("selectAll")),
    h("button", { type: "button", class: "btn-link", onclick: () => { sel.clear(); refresh(); } }, t("selectNone")));

  return [quick, ...groups.map((g) => {
    const live = g.leaves.filter((l) => exam.questions.some(l.match));
    const on = live.filter((l) => sel.has(l.id)).length;
    const groupQs = exam.questions.filter((q) => g.leaves.some((l) => l.match(q)));
    const gBox = h("input", {
      type: "checkbox", id: `g-${g.id}`, disabled: !live.length, checked: live.length > 0 && on === live.length,
      onchange: () => { const all = on === live.length; live.forEach((l) => (all ? sel.delete(l.id) : sel.add(l.id))); refresh(); },
    });
    gBox.indeterminate = on > 0 && on < live.length;
    return h("div", { class: `tree-group${live.length ? "" : " empty"}` },
      h("label", { class: "tree-head", for: `g-${g.id}` }, gBox,
        h("span", { class: "tree-title" }, g.title),
        h("span", { class: "tree-extra" }, st.mode === "domain" ? g.extra : ""),
        progressCount(groupQs)),
      st.mode === "focus" && g.extra ? h("p", { class: "tree-desc" }, g.extra) : null,
      h("ul", {}, g.leaves.map((l) => {
        const qs = exam.questions.filter(l.match);
        return h("li", { class: qs.length ? "" : "empty" },
          h("label", { class: "tree-leaf" },
            h("input", { type: "checkbox", disabled: !qs.length, checked: sel.has(l.id), onchange: (e) => { e.target.checked ? sel.add(l.id) : sel.delete(l.id); refresh(); } }),
            h("span", { class: "tree-title" }, l.title),
            qs.length ? progressCount(qs) : h("span", { class: "tree-count muted" }, t("noQuestionsYet"))));
      })));
  })];
}

/** Mastery per group: a question is mastered after two correct answers in a row. */
function progressCount(qs) {
  if (!qs.length) return h("span", { class: "tree-count muted" }, "0");
  const m = qs.filter((q) => isMastered(q.id)).length;
  const done = m === qs.length;
  return h("span", { class: `tree-count${done ? " done" : ""}`, title: t("masteredOf", { m, n: qs.length }) },
    done ? h("span", { class: "badge badge-mauve" }, t("masteredBadge")) : bar(m, qs.length),
    h("span", { class: "mono" }, `${m}/${qs.length}`));
}
