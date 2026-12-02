import { h, mount, bar, setTitle } from "../ui.js";
import { t } from "../i18n.js";
import { status, isMastered } from "../store.js";
import { statusBadge, formatDate } from "./shared.js";
import { progressCard } from "./progress.js";

export function homeView(app, message) {
  setTitle();
  const cards = app.exams.map((exam) => {
    const n = exam.questions.length;
    const mastered = exam.questions.filter((q) => isMastered(q.id)).length;
    const bad = exam.questions.filter((q) => status(q.id) === "bad").length;
    const seen = exam.questions.filter((q) => status(q.id)).length;
    const successor = exam.successor && app.exams.find((e) => e.id === exam.successor);
    return h("a", { class: "exam-card", href: `#/exam/${exam.id}` },
      h("div", { class: "meta" }, h("span", { class: "code" }, exam.code), statusBadge(exam), h("span", {}, t("outline", { date: formatDate(exam.outline.version) }))),
      h("h2", {}, exam.title),
      h("p", { class: "muted" }, exam.certification),
      successor ? h("p", { class: "muted" }, t("successor", { code: successor.code })) : null,
      bar(mastered, n),
      h("p", { class: "counts" },
        h("span", {}, t("questions", { n })),
        h("span", { class: "text-mauve" }, `${mastered} ${t("masteredLower")}`),
        h("span", { class: "text-red" }, `${bad} ${t("lastWrong")}`),
        h("span", {}, `${n - seen} ${t("unseen")}`)));
  });

  mount(
    h("section", { class: "page-head" },
      h("h1", {}, t("homeTitle")),
      h("p", { class: "lead" }, t("homeLead"))),
    message ? h("p", { class: "notice", role: "status" }, message) : null,
    ...app.errors.map((e) => h("p", { class: "notice notice-bad", role: "alert" }, t("loadError", { msg: e }))),
    h("div", { class: "exam-grid" }, cards),
    progressCard(app, (msg) => homeView(app, msg)));
}
