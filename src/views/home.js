import { h, mount, bar, confirmButton } from "../ui.js";
import { t } from "../i18n.js";
import { status, resetProgress } from "../store.js";
import { statusBadge, formatDate } from "./shared.js";

export function homeView(app, message) {
  const cards = app.exams.map((exam) => {
    const n = exam.questions.length;
    const ok = exam.questions.filter((q) => status(q.id) === "ok").length;
    const bad = exam.questions.filter((q) => status(q.id) === "bad").length;
    const successor = exam.successor && app.exams.find((e) => e.id === exam.successor);
    return h("a", { class: "exam-card", href: `#/exam/${exam.id}` },
      h("div", { class: "meta" }, h("span", { class: "code" }, exam.code), statusBadge(exam), h("span", {}, t("outline", { date: formatDate(exam.outline.version) }))),
      h("h2", {}, exam.title),
      h("p", { class: "muted" }, exam.certification),
      successor ? h("p", { class: "muted" }, t("successor", { code: successor.code })) : null,
      bar(ok, n),
      h("p", { class: "counts" },
        h("span", {}, t("questions", { n })),
        h("span", { class: "text-green" }, `${ok} ${t("lastCorrect")}`),
        h("span", { class: "text-red" }, `${bad} ${t("lastWrong")}`),
        h("span", {}, `${n - ok - bad} ${t("unseen")}`)));
  });

  mount(
    h("section", { class: "page-head" },
      h("h1", {}, t("homeTitle")),
      h("p", { class: "lead" }, t("homeLead"))),
    message ? h("p", { class: "notice", role: "status" }, message) : null,
    ...app.errors.map((e) => h("p", { class: "notice notice-bad", role: "alert" }, t("loadError", { msg: e }))),
    h("div", { class: "exam-grid" }, cards),
    h("div", { class: "row end" },
      confirmButton(t("resetProgress"), t("resetConfirm"), () => { resetProgress(); homeView(app, t("resetDone")); }, { class: "btn-quiet" })));
}
