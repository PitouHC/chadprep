// Entry point: header controls, routing (#/ and #/exam/<id>) and content loading.
import { h, refreshTitle } from "./ui.js";
import { t, lang, setLang, LANGS } from "./i18n.js";
import { prefs, savePrefs, currentGame } from "./store.js";
import { levelFor } from "./game.js";
import { loadContent } from "./content.js";
import { homeView } from "./views/home.js";
import { examView } from "./views/exam.js";
import { stopTimer } from "./views/simulation.js";
import { profileView } from "./views/profile.js";

const BLOG = "https://blog.hoormann.io";
const REPO = "https://github.com/PitouHC/chadprep";
// busy = a round or its results are on screen; switching language must not throw them away
const app = { exams: [], errors: [], busy: false };
const root = document.documentElement;

function applyTheme() {
  root.setAttribute("data-theme", prefs.theme === "light" ? "light" : "dark");
  const btn = document.getElementById("theme-toggle");
  btn.setAttribute("aria-label", prefs.theme === "light" ? t("themeToDark") : t("themeToLight"));
  btn.title = btn.getAttribute("aria-label");
}

function renderPill() {
  const g = currentGame();
  const lv = levelFor(g.xp);
  const pill = document.getElementById("level-pill");
  pill.replaceChildren(h("span", { class: "pill-lv mono" }, `Lv ${lv.level}`), h("span", { class: "pill-xp mono" }, `${g.xp} XP`),
    h("span", { class: "pill-bar" }, h("span", { style: `width:${lv.pct}%` })));
  pill.title = `${lv.title} · ${t("profileTitle")}`;
  pill.setAttribute("aria-label", `${t("profileTitle")}: Level ${lv.level}, ${lv.title}, ${g.xp} XP`);
}

function renderChrome() {
  renderPill();
  document.getElementById("tagline").textContent = t("tagline");
  const langBox = document.getElementById("lang");
  langBox.setAttribute("aria-label", t("langLabel"));
  langBox.replaceChildren(...LANGS.map((l) => h("button", {
    type: "button", class: `seg${lang() === l ? " on" : ""}`, "aria-pressed": String(lang() === l), lang: l,
    onclick: () => { if (lang() !== l) { setLang(l); renderChrome(); if (!app.busy) route(); else app.rerender?.(); } },
  }, l.toUpperCase())));
  const blog = document.getElementById("blog-link");
  blog.setAttribute("aria-label", t("blogLabel"));
  blog.title = t("blogLabel");
  document.getElementById("footer").replaceChildren(
    h("p", {}, t("footerNote")),
    h("p", {}, t("footerLicense"), " ", h("a", { href: REPO, target: "_blank", rel: "noopener" }, t("source"))),
    h("p", {}, t("footerBlog"), " ", h("a", { href: BLOG, target: "_blank", rel: "noopener" }, "chadmin (blog.hoormann.io)")));
  applyTheme();
  refreshTitle();
}

function route() {
  stopTimer();
  app.busy = false;
  if (location.hash === "#/profile") return profileView(app);
  const m = location.hash.match(/^#\/exam\/([\w-]+)/);
  const exam = m && app.exams.find((e) => e.id === m[1]);
  if (exam) examView(app, exam);
  else homeView(app);
}

async function start() {
  document.documentElement.lang = lang();
  document.getElementById("theme-toggle").addEventListener("click", () => {
    prefs.theme = prefs.theme === "light" ? "dark" : "light";
    savePrefs();
    applyTheme();
  });
  renderChrome();
  try {
    Object.assign(app, await loadContent());
  } catch (e) {
    app.errors = [e.message];
    if (location.protocol === "file:") app.errors.push(t("fileHint"));
  }
  window.addEventListener("hashchange", route);
  window.addEventListener("chadprep:game", renderPill);
  route();
}

start();
