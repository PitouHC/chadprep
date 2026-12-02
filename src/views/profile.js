// Profile: level, XP, statistics and all achievements.
import { h, mount, bar, setTitle } from "../ui.js";
import { t, loc } from "../i18n.js";
import { currentGame, currentProgress, isMastered } from "../store.js";
import { levelFor, ACHIEVEMENTS, LEVELS, XP, SIM_PASS_PCT, masteryOf } from "../game.js";
import { formatDate } from "./shared.js";

export function profileView(app) {
  setTitle(() => t("profileTitle"));
  const game = currentGame();
  const lv = levelFor(game.xp);
  const progress = currentProgress();
  const all = app.exams.flatMap((e) => e.questions);
  const m = masteryOf(all, isMastered);
  const earned = ACHIEVEMENTS.filter((a) => game.achievements[a.id]).length;

  const stat = (label, value) => h("div", { class: "stat" }, h("span", { class: "stat-value mono" }, value), h("span", { class: "stat-label" }, label));

  mount(
    h("a", { class: "back", href: "#/" }, "← " + t("allExams")),
    h("section", { class: "page-head" }, h("h1", {}, t("profileTitle"))),
    h("section", { class: "card level-card" },
      h("div", { class: "level-head" },
        h("span", { class: "level-num mono" }, `Lv ${lv.level}`),
        h("div", {}, h("h2", {}, lv.title), h("p", { class: "muted mono" }, `${game.xp} XP`))),
      bar(game.xp - lv.min, (lv.next ?? game.xp) - lv.min || 1, t("xpToNext")),
      h("p", { class: "muted" }, lv.next ? t("xpToNextText", { xp: lv.next - game.xp, title: LEVELS[lv.level].title }) : t("maxLevel")),
      h("div", { class: "stats" },
        stat(t("statsAnswered"), Object.keys(progress).length),
        stat(t("statsMastered"), `${m.mastered}/${m.total}`),
        stat(t("statsBestRun"), game.stats.bestRun),
        stat(t("statsSims"), `${game.stats.simsPassed}/${game.stats.sims}`))),
    h("section", { class: "card" },
      h("h2", {}, t("achievementsTitle", { n: earned, total: ACHIEVEMENTS.length })),
      h("div", { class: "achievements" }, ACHIEVEMENTS.map((a) => {
        const date = game.achievements[a.id];
        return h("div", { class: `ach${date ? " on" : ""}` },
          h("span", { class: "ach-name" }, a.name),
          h("span", { class: "ach-desc" }, loc(a.desc).text),
          h("span", { class: "ach-date mono" }, date ? formatDate(date) : t("locked")));
      }))),
    h("section", { class: "card" },
      h("h2", {}, t("rulesTitle")),
      h("ul", { class: "rules" },
        h("li", {}, t("ruleRight", { xp: XP.right, first: XP.firstRight })),
        h("li", {}, t("ruleWrong", { xp: XP.wrong })),
        h("li", {}, t("ruleMastered", { xp: XP.mastered })),
        h("li", {}, t("ruleSim", { xp: XP.simRight, bonus: XP.simPass, pct: SIM_PASS_PCT })))));
}
