// Building blocks used by several views.
import { h } from "../ui.js";
import { t, loc, langName } from "../i18n.js";
import { TYPES } from "../types.js";

export function localized(v, cls) {
  const { text, fallback } = loc(v);
  return h("div", { class: cls },
    h("p", {}, text),
    fallback ? h("p", { class: "fallback" }, t("onlyIn", { lang: langName(fallback) })) : null);
}

export function sourceLinks(q) {
  if (!q.sources?.length) return null;
  return h("p", { class: "sources" }, h("span", {}, t("sources") + ": "),
    q.sources.map((u, i) => [i ? " · " : "", h("a", { href: u, target: "_blank", rel: "noopener" }, shortUrl(u))]));
}

function shortUrl(u) {
  try {
    const url = new URL(u);
    const last = url.pathname.split("/").filter(Boolean).pop() || url.hostname;
    return url.hostname.includes("learn.microsoft.com") ? `Learn: ${last}` : `${url.hostname}/${last}`;
  } catch {
    return u;
  }
}

/** Case study text: paragraphs separated by blank lines, lines starting with "- " become a list. */
export function casePanel(c, open = true) {
  const blocks = (txt) => txt.split(/\n\s*\n/).map((block) => {
    const lines = block.split("\n");
    return lines.every((l) => l.startsWith("- "))
      ? h("ul", {}, lines.map((l) => h("li", {}, l.slice(2))))
      : h("p", {}, block);
  });
  return h("details", { class: "case", open },
    h("summary", {}, h("span", { class: "case-label" }, t("caseStudy")), h("span", { class: "case-title" }, c.title)),
    h("div", { class: "case-body" }, c.sections.map((s) => h("section", {}, h("h3", {}, s.heading), blocks(s.text)))));
}

export function explainBox(q, ok, award = null) {
  return h("div", { class: `explain ${ok ? "ok" : "bad"}` },
    h("div", { class: "verdict-row" },
      h("strong", { class: "verdict" }, ok ? t("correct") : t("notQuite")),
      award ? h("span", { class: "xp-gain mono" }, `+${award.xp} XP`) : null,
      award?.info?.mastered ? h("span", { class: "badge badge-mauve" }, t("masteredNow")) : null),
    localized(ok ? q.explain.correct : q.explain.wrong),
    sourceLinks(q));
}

export function typeChip(q) {
  return h("span", { class: `chip${q.type === "multi" ? " chip-accent" : ""}` }, TYPES[q.type].chip(q));
}

export function skillTitle(exam, id) {
  for (const d of exam.domains) for (const s of d.skills) if (s.id === id) return s.title;
  return id;
}

export function focusTitle(exam, id) {
  return exam.focusAreas.find((f) => f.id === id)?.title ?? id;
}

export function domainTitle(exam, id) {
  return exam.domains.find((d) => d.id === id)?.title ?? id;
}

export function weightText(w) {
  return w[0] === w[1] ? `${w[0]} %` : `${w[0]}–${w[1]} %`;
}

export function statusBadge(exam) {
  const map = { active: ["statusActive", "badge-teal"], beta: ["statusBeta", "badge-blue"], retired: ["statusRetired", "badge-peach"] };
  const [key, cls] = map[exam.status] || map.active;
  return h("span", { class: `badge ${cls}` }, t(key));
}

export function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}
