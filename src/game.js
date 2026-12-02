// Gamification rules: XP, levels, achievements, mastery. Pure functions, covered by tests/game.test.mjs.

export const XP = { right: 10, firstRight: 5, wrong: 2, mastered: 10, simRight: 15, simPass: 100 };
export const SIM_PASS_PCT = 70;

export const LEVELS = [
  { min: 0, title: "Tenant Tourist" },
  { min: 100, title: "Helpdesk Hero" },
  { min: 300, title: "Junior Admin" },
  { min: 600, title: "Policy Pusher" },
  { min: 1000, title: "License Juggler" },
  { min: 1500, title: "Voice Routing Wizard" },
  { min: 2100, title: "Governance Guardian" },
  { min: 2800, title: "Senior Admin" },
  { min: 3600, title: "chadmin" },
  { min: 4500, title: "Tenant Overlord" },
];

export function emptyGame() {
  return { xp: 0, achievements: {}, stats: { run: 0, bestRun: 0, sims: 0, simsPassed: 0, bestSim: 0, saves: 0 } };
}

/** Level for an XP total: { level (1-based), title, min, next (null at max), pct within level } */
export function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].min) i++;
  const min = LEVELS[i].min;
  const next = LEVELS[i + 1]?.min ?? null;
  return { level: i + 1, title: LEVELS[i].title, min, next, pct: next ? Math.round(((xp - min) / (next - min)) * 100) : 100 };
}

/** XP for one answer. info comes from store.record(): { firstCorrect, mastered } */
export function xpForAnswer(ok, mode, info = {}) {
  if (!ok) return XP.wrong;
  let xp = mode === "simulation" ? XP.simRight : XP.right;
  if (info.firstCorrect) xp += XP.firstRight;
  if (info.mastered) xp += XP.mastered;
  return xp;
}

/** { mastered, total } for a list of questions */
export function masteryOf(questions, isMastered) {
  return { mastered: questions.filter((q) => isMastered(q.id)).length, total: questions.length };
}

const complete = (qs, isMastered) => qs.length > 0 && qs.every((q) => isMastered(q.id));

/** Top-level focus areas with all questions in them or their children. */
function focusGroups(exam) {
  return exam.focusAreas.filter((f) => !f.parent).map((f) => {
    const ids = new Set([f.id, ...exam.focusAreas.filter((c) => c.parent === f.id).map((c) => c.id)]);
    return exam.questions.filter((q) => q.focus.some((x) => ids.has(x)));
  });
}

/**
 * Achievements. check(ctx) gets { game, progress, exams, isMastered, event, now } and returns true when earned.
 * Names stay English like the exam; descriptions are localized.
 */
export const ACHIEVEMENTS = [
  { id: "hello-world", name: "Hello World", desc: { de: "Die erste Frage beantwortet.", en: "Answered your first question." },
    check: (c) => Object.keys(c.progress).length >= 1 },
  { id: "ten-right", name: "Getting Warm", desc: { de: "10 richtige Antworten insgesamt.", en: "10 correct answers in total." },
    check: (c) => Object.values(c.progress).reduce((s, p) => s + (p.right || 0), 0) >= 10 },
  { id: "run-10", name: "On a Roll", desc: { de: "10 richtige Antworten am Stück.", en: "10 correct answers in a row." },
    check: (c) => c.game.stats.bestRun >= 10 },
  { id: "run-25", name: "Unstoppable", desc: { de: "25 richtige Antworten am Stück.", en: "25 correct answers in a row." },
    check: (c) => c.game.stats.bestRun >= 25 },
  { id: "lessons-learned", name: "Lessons Learned", desc: { de: "Eine zuvor falsch beantwortete Frage richtig beantwortet.", en: "Got a question right that you had wrong before." },
    check: (c) => c.event?.comeback === true },
  { id: "hundred-answered", name: "Century", desc: { de: "100 verschiedene Fragen beantwortet.", en: "Answered 100 different questions." },
    check: (c) => Object.keys(c.progress).length >= 100 },
  { id: "completionist", name: "Completionist", desc: { de: "Jede Frage einer Prüfung mindestens einmal beantwortet.", en: "Answered every question of an exam at least once." },
    check: (c) => c.exams.some((e) => e.questions.length > 0 && e.questions.every((q) => c.progress[q.id])) },
  { id: "first-mastery", name: "Getting the Hang of It", desc: { de: "Einen offiziellen Skill komplett gemeistert.", en: "Mastered every question of an official skill." },
    check: (c) => c.exams.some((e) => e.domains.some((d) => d.skills.some((s) => complete(e.questions.filter((q) => q.skill === s.id), c.isMastered)))) },
  { id: "area-master", name: "Area Master", desc: { de: "Einen Fokusbereich mit allen Unterpunkten gemeistert.", en: "Mastered a focus area with all its sub-areas." },
    check: (c) => c.exams.some((e) => focusGroups(e).some((qs) => complete(qs, c.isMastered))) },
  { id: "domain-master", name: "Domain Master", desc: { de: "Eine komplette Prüfungsdomäne gemeistert.", en: "Mastered a complete exam domain." },
    check: (c) => c.exams.some((e) => e.domains.some((d) => complete(e.questions.filter((q) => q.domain === d.id), c.isMastered))) },
  { id: "case-closed", name: "Case Closed", desc: { de: "Alle Fragen einer Fallstudie gemeistert.", en: "Mastered every question of a case study." },
    check: (c) => c.exams.some((e) => [...(e.cases?.keys() || [])].some((id) => complete(e.questions.filter((q) => q.caseStudy === id), c.isMastered))) },
  { id: "sim-first", name: "Dress Rehearsal", desc: { de: "Die erste Prüfungssimulation abgegeben.", en: "Submitted your first exam simulation." },
    check: (c) => c.game.stats.sims >= 1 },
  { id: "sim-pass", name: "Ready to Book", desc: { de: `Eine Simulation mit mindestens ${SIM_PASS_PCT} % abgeschlossen.`, en: `Finished a simulation with at least ${SIM_PASS_PCT} %.` },
    check: (c) => c.game.stats.simsPassed >= 1 },
  { id: "sim-ace", name: "Exam Crusher", desc: { de: "Eine Simulation mit mindestens 90 % abgeschlossen.", en: "Finished a simulation with at least 90 %." },
    check: (c) => c.game.stats.bestSim >= 90 },
  { id: "night-shift", name: "Night Shift", desc: { de: "Nach 22 Uhr noch Fragen beantwortet.", en: "Answered questions after 10 pm." },
    check: (c) => c.event?.answered === true && (c.now.getHours() >= 22 || c.now.getHours() < 4) },
  { id: "backup", name: "Backup Is Life", desc: { de: "Den Spielstand zum ersten Mal gespeichert.", en: "Saved your game for the first time." },
    check: (c) => c.game.stats.saves >= 1 },
  { id: "level-5", name: "Halfway There", desc: { de: "Level 5 erreicht.", en: "Reached level 5." },
    check: (c) => levelFor(c.game.xp).level >= 5 },
  { id: "level-10", name: "Tenant Overlord", desc: { de: "Das höchste Level erreicht.", en: "Reached the highest level." },
    check: (c) => levelFor(c.game.xp).level >= LEVELS.length },
];

/** Returns the achievements newly earned in this context (not yet in game.achievements). */
export function newAchievements(ctx) {
  return ACHIEVEMENTS.filter((a) => !ctx.game.achievements[a.id] && a.check(ctx));
}

/** Merges two game states from different devices: highest XP and stats, union of achievements (earliest date). */
export function mergeGame(a, b) {
  const base = emptyGame();
  a = { ...base, ...a, stats: { ...base.stats, ...a?.stats } };
  b = { ...base, ...b, stats: { ...base.stats, ...b?.stats } };
  const achievements = { ...a.achievements };
  for (const [id, date] of Object.entries(b.achievements || {})) {
    if (!achievements[id] || date < achievements[id]) achievements[id] = date;
  }
  const stats = {};
  for (const k of Object.keys(base.stats)) stats[k] = Math.max(Number(a.stats[k]) || 0, Number(b.stats[k]) || 0);
  return { xp: Math.max(Number(a.xp) || 0, Number(b.xp) || 0), achievements, stats };
}
