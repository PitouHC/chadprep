// Run with: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { rng, shuffle, pickPractice, planSimulation, buildSimulation, summarize, mergeProgress } from "../src/engine.js";

const domains = [
  { id: "a", title: "A", weight: [40, 45] },
  { id: "b", title: "B", weight: [20, 25] },
  { id: "c", title: "C", weight: [15, 20] },
  { id: "d", title: "D", weight: [15, 20] },
];
const pool = (counts) => Object.entries(counts).flatMap(([d, n]) => Array.from({ length: n }, (_, i) => ({ id: `${d}${i}`, domain: d })));

test("shuffle keeps all elements and is reproducible with a seed", () => {
  const list = [1, 2, 3, 4, 5, 6, 7, 8];
  const a = shuffle(list, rng(42));
  assert.deepEqual([...a].sort(), [...list].sort());
  assert.deepEqual(a, shuffle(list, rng(42)));
});

test("simulation follows the weight midpoints when every domain has enough questions", () => {
  const plan = planSimulation(domains, pool({ a: 100, b: 100, c: 100, d: 100 }), 50);
  assert.equal(plan.total, 50);
  assert.deepEqual(plan.rows.map((r) => r.planned), [21, 11, 9, 9]);
  assert.equal(plan.thin, 0);
});

test("simulation fills thin domains from the others and reports them", () => {
  const plan = planSimulation(domains, pool({ a: 5, b: 100, c: 100, d: 0 }), 50);
  const by = Object.fromEntries(plan.rows.map((r) => [r.id, r.planned]));
  assert.equal(by.a, 5);
  assert.equal(by.d, 0);
  assert.equal(by.a + by.b + by.c + by.d, 50);
  assert.equal(plan.thin, 2);
});

test("simulation shrinks to the pool size", () => {
  const plan = planSimulation(domains, pool({ c: 7 }), 50);
  assert.equal(plan.total, 7);
  assert.equal(plan.reduced, true);
  const sim = buildSimulation(domains, pool({ c: 7 }), 50, rng(1));
  assert.equal(sim.questions.length, 7);
});

test("practice filters by last result", () => {
  const qs = pool({ a: 4 });
  const statusOf = (id) => ({ a0: "ok", a1: "bad" })[id] ?? null;
  assert.deepEqual(pickPractice(qs, { filter: "open", doShuffle: false, statusOf }).map((q) => q.id), ["a1", "a2", "a3"]);
  assert.deepEqual(pickPractice(qs, { filter: "wrong", doShuffle: false, statusOf }).map((q) => q.id), ["a1"]);
  assert.equal(pickPractice(qs, { limit: 2 }).length, 2);
});

test("summarize groups by key and keeps the given order", () => {
  const rows = summarize([{ q: { k: ["x", "y"] }, ok: true }, { q: { k: ["y"] }, ok: false }], (q) => q.k, ["y", "x", "z"]);
  assert.deepEqual(rows, [{ id: "y", n: 2, ok: 1 }, { id: "x", n: 1, ok: 1 }]);
});

test("mergeProgress keeps the newer entry per question and ignores broken ones", () => {
  const mine = { a: { n: 2, right: 1, last: "bad", at: "2026-12-01" }, b: { n: 1, right: 1, last: "ok", at: "2026-12-05" } };
  const theirs = {
    a: { n: 3, right: 2, last: "ok", at: "2026-12-03" },
    b: { n: 4, right: 4, last: "ok", at: "2026-12-02" },
    c: { n: 1, right: 0, last: "bad", at: "2026-12-04" },
    d: { n: 1, right: 5, last: "ok", at: "2026-12-04" },
  };
  const { merged, added, updated } = mergeProgress(mine, theirs);
  assert.equal(merged.a.last, "ok");
  assert.equal(merged.b.at, "2026-12-05");
  assert.equal(merged.c.last, "bad");
  assert.equal(merged.d, undefined);
  assert.deepEqual([added, updated], [1, 1]);
});
