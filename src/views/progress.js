// Save game card on the home page: save to a JSON file, load (merge) from one, start a new game.
import { h, confirmButton } from "../ui.js";
import { t } from "../i18n.js";
import { saveData, isSaveFile, progressStats, currentProgress, setProgress, currentGame, setGame, resetAll } from "../store.js";
import { mergeProgress } from "../engine.js";
import { mergeGame, levelFor } from "../game.js";
import { savedGame, recheck } from "../gamify.js";
import { formatDate } from "./shared.js";

export function progressCard(app, onChange) {
  const st = progressStats();
  const game = currentGame();
  const lv = levelFor(game.xp);
  const status = h("p", { class: "notice", role: "status", hidden: true });
  const show = (msg, bad = false) => {
    status.textContent = msg;
    status.className = `notice${bad ? " notice-bad" : ""}`;
    status.hidden = false;
  };

  const doSave = () => {
    try {
      savedGame(app);
      const blob = new Blob([JSON.stringify(saveData(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = h("a", { href: url, download: `chadprep-save-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      show(t("saveError"), true);
    }
  };

  const file = h("input", {
    type: "file", id: "load-file", accept: ".json,application/json", class: "visually-hidden",
    onchange: async (e) => {
      const f = e.target.files[0];
      e.target.value = "";
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!isSaveFile(data)) throw new Error(t("loadWrongFile"));
        const { merged, added, updated } = mergeProgress(currentProgress(), data.progress);
        setProgress(merged);
        const before = currentGame().xp;
        if (data.game) setGame(mergeGame(currentGame(), data.game));
        recheck(app);
        const changed = added || updated || currentGame().xp !== before;
        onChange(changed ? t("loadDone", { added, updated }) : t("loadNothing"));
      } catch (err) {
        show(t("loadError", { msg: err.message }), true);
      }
    },
  });

  return h("section", { class: "card", "aria-labelledby": "save-title" },
    h("h2", { id: "save-title" }, t("saveTitle")),
    h("p", { class: "muted" }, t("saveLead")),
    h("p", {}, st.answered
      ? t("saveStats", { level: lv.level, title: lv.title, xp: game.xp, n: st.answered, date: formatDate(st.last) })
      : t("saveEmpty")),
    status,
    h("div", { class: "row" },
      h("button", { type: "button", class: "btn-primary", onclick: doSave }, t("saveGame")),
      h("label", { for: "load-file", class: "btn", tabindex: "0", role: "button",
        onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); file.click(); } } }, t("loadGame")),
      file,
      confirmButton(t("newGame"), t("newGameConfirm"), () => { resetAll(); globalThis.dispatchEvent(new Event("chadprep:game")); onChange(t("newGameDone")); }, { class: "btn-quiet" })));
}
