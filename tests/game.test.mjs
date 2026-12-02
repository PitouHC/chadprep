// Run with: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { levelFor, xpForAnswer, XP, newAchievements, mergeGame, emptyGame, masteryOf, LEVELS } from "../src/game.js";

test("levelFor maps XP to levels and progress", () => {
  assert.equal(levelFor(0).level, 1);
  assert.equal(levelFor(99).level, 1);
  assert.equal(levelFor(100).level, 2);
  assert.equal(levelFor(1e9).level, LEVELS.length);
  assert.equal(levelFor(1e9).next, null);
  assert.equal(levelFor(200).pct, 50);
});

test("xpForAnswer adds bonuses for first correct and mastery", () => {
  assert.equal(xpForAnswer(false, "practice"), XP.wrong);
  assert.equal(xpForAnswer(true, "practice"), XP.right);
  assert.equal(xpForAnswer(true, "practice", { firstCorrect: true }), XP.right + XP.firstRight);
  assert.equal(xpForAnswer(true, "simulation", { mastered: true }), XP.simRight + XP.mastered);
});

test("achievements unlock once and depend on mastery", () => {
  const exam = { domains: [{ id: "d", skills: [{ id: "d.s" }] }], focusAreas: [], cases: new Map(),
    questions: [{ id: "q1", skill: "d.s", domain: "d", focus: [] }, { id: "q2", skill: "d.s", domain: "d", focus: [] }] };
  const game = emptyGame();
  const ctx = (mastered, extra = {}) => ({ game, progress: { q1: { n: 2, right: 2 }, q2: { n: 2, right: 2 } }, exams: [exam],
    isMastered: (id) => mastered.includes(id), event: {}, now: new Date("2026-12-02T12:00:00"), ...extra });
  const first = newAchievements(ctx(["q1"])).map((a) => a.id);
  assert.ok(first.includes("hello-world"));
  assert.ok(!first.includes("domain-master"));
  const all = newAchievements(ctx(["q1", "q2"])).map((a) => a.id);
  assert.ok(all.includes("first-mastery") && all.includes("domain-master"));
  game.achievements["hello-world"] = "2026-12-01";
  assert.ok(!newAchievements(ctx([])).some((a) => a.id === "hello-world"));
  const night = newAchievements(ctx([], { event: { answered: true }, now: new Date("2026-12-02T23:00:00") })).map((a) => a.id);
  assert.ok(night.includes("night-shift"));
});

test("mergeGame keeps the best of both", () => {
  const a = { xp: 300, achievements: { x: "2026-12-03" }, stats: { bestRun: 5, sims: 1 } };
  const b = { xp: 200, achievements: { x: "2026-12-01", y: "2026-12-02" }, stats: { bestRun: 9 } };
  const m = mergeGame(a, b);
  assert.equal(m.xp, 300);
  assert.deepEqual(m.achievements, { x: "2026-12-01", y: "2026-12-02" });
  assert.equal(m.stats.bestRun, 9);
  assert.equal(m.stats.sims, 1);
  assert.equal(m.stats.saves, 0);
});

test("masteryOf counts mastered questions", () => {
  assert.deepEqual(masteryOf([{ id: "a" }, { id: "b" }], (id) => id === "a"), { mastered: 1, total: 2 });
});
