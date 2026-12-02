// Connects answers, simulations and saves with the game rules and shows what was earned.
import { record, currentGame, setGame, currentProgress, isMastered } from "./store.js";
import { xpForAnswer, levelFor, newAchievements, XP, SIM_PASS_PCT } from "./game.js";
import { toast } from "./ui.js";
import { t, loc } from "./i18n.js";

function apply(app, change, event = {}) {
  const game = structuredClone(currentGame());
  const before = levelFor(game.xp).level;
  change(game);
  const ctx = { game, progress: currentProgress(), exams: app.exams, isMastered, event, now: new Date() };
  const unlocked = newAchievements(ctx);
  const today = new Date().toISOString().slice(0, 10);
  for (const a of unlocked) game.achievements[a.id] = today;
  // a level reached through XP can itself unlock level achievements
  for (const a of newAchievements({ ...ctx, game })) { game.achievements[a.id] = today; unlocked.push(a); }
  setGame(game);
  globalThis.dispatchEvent?.(new Event("chadprep:game"));
  const after = levelFor(game.xp);
  return { levelUp: after.level > before ? after : null, unlocked };
}

/** Records an answer, awards XP, updates the run and checks achievements. Returns { xp, levelUp, unlocked, info }. */
export function answer(app, q, ok, mode, { quiet = false } = {}) {
  const info = record(q.id, ok);
  const xp = xpForAnswer(ok, mode, info);
  const res = apply(app, (g) => {
    g.xp += xp;
    g.stats.run = ok ? g.stats.run + 1 : 0;
    g.stats.bestRun = Math.max(g.stats.bestRun, g.stats.run);
  }, { ...info, answered: true });
  if (!quiet) announce(res);
  return { xp, info, ...res };
}

/** Called after a simulation was scored. */
export function simulationDone(app, pct) {
  const passed = pct >= SIM_PASS_PCT;
  const res = apply(app, (g) => {
    g.stats.sims += 1;
    if (passed) { g.stats.simsPassed += 1; g.xp += XP.simPass; }
    g.stats.bestSim = Math.max(g.stats.bestSim, pct);
  });
  return { bonus: passed ? XP.simPass : 0, ...res };
}

export function savedGame(app) {
  announce(apply(app, (g) => { g.stats.saves += 1; }));
}

/** Rechecks achievements after loading a save, without showing anything. */
export function recheck(app) {
  apply(app, () => {});
}

export function announce({ levelUp, unlocked }) {
  if (levelUp) toast(t("levelUp", { level: levelUp.level, title: levelUp.title }), "level");
  for (const a of unlocked) toast(`${t("achievementUnlocked")}: ${a.name}`, "achievement", loc(a.desc).text);
}
