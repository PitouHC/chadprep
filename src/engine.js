// Pure logic without DOM access: selection, simulation planning and scoring. Covered by tests/engine.test.mjs.

/** Small seedable random generator (mulberry32), so tests are reproducible. */
export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, random = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Practice selection.
 * filter: "all" | "open" (unseen or last wrong) | "wrong" (last wrong only); statusOf(id) -> "ok" | "bad" | null
 */
export function pickPractice(questions, { filter = "all", limit = 0, doShuffle = true, statusOf = () => null, random = Math.random } = {}) {
  let qs = questions;
  if (filter === "open") qs = qs.filter((q) => statusOf(q.id) !== "ok");
  if (filter === "wrong") qs = qs.filter((q) => statusOf(q.id) === "bad");
  if (doShuffle) qs = shuffle(qs, random);
  if (limit > 0) qs = qs.slice(0, limit);
  return qs;
}

const mid = (w) => (w[0] + w[1]) / 2;

/**
 * Plans an exam simulation: how many questions per domain, following the midpoint of each weight range.
 * Domains with too few questions get what they have; the rest is filled from the others by weight.
 */
export function planSimulation(domains, questions, size) {
  const total = Math.min(size, questions.length);
  const weightSum = domains.reduce((s, d) => s + mid(d.weight), 0) || 1;
  const rows = domains.map((d) => {
    const ideal = (total * mid(d.weight)) / weightSum;
    return { id: d.id, title: d.title, weight: d.weight, available: questions.filter((q) => q.domain === d.id).length, ideal, planned: Math.floor(ideal) };
  });
  // largest remainder rounding
  let rest = total - rows.reduce((s, r) => s + r.planned, 0);
  [...rows].sort((a, b) => (b.ideal - b.planned) - (a.ideal - a.planned)).slice(0, rest).forEach((r) => r.planned++);
  // cap at what exists, then hand the surplus to domains that still have questions, preferring heavy domains
  for (const r of rows) r.planned = Math.min(r.planned, r.available);
  rest = total - rows.reduce((s, r) => s + r.planned, 0);
  while (rest > 0) {
    const open = rows.filter((r) => r.planned < r.available);
    if (!open.length) break;
    open.sort((a, b) => mid(b.weight) / (b.planned + 1) - mid(a.weight) / (a.planned + 1));
    open[0].planned++;
    rest--;
  }
  const thin = rows.filter((r) => r.available < Math.round(r.ideal)).length;
  return { total, rows, thin, reduced: total < size };
}

export function buildSimulation(domains, questions, size, random = Math.random) {
  const plan = planSimulation(domains, questions, size);
  const picked = plan.rows.flatMap((r) => shuffle(questions.filter((q) => q.domain === r.id), random).slice(0, r.planned));
  return { plan, questions: shuffle(picked, random) };
}

/**
 * Merges two progress maps ({ id: { n, right, last, at } }). Per question the more recent entry wins
 * (by date "at"; on equal dates the one with more attempts). Returns { merged, added, updated }.
 */
export function mergeProgress(current, incoming) {
  const merged = { ...current };
  let added = 0, updated = 0;
  for (const [id, p] of Object.entries(incoming || {})) {
    if (!isEntry(p)) continue;
    const mine = merged[id];
    if (!mine) { merged[id] = p; added++; continue; }
    const newer = (p.at || "") > (mine.at || "") || ((p.at || "") === (mine.at || "") && p.n > mine.n);
    if (newer) { merged[id] = p; updated++; }
  }
  return { merged, added, updated };
}

function isEntry(p) {
  return p && typeof p === "object" && Number.isInteger(p.n) && p.n >= 0 && Number.isInteger(p.right)
    && p.right >= 0 && p.right <= p.n && (p.last === "ok" || p.last === "bad" || p.last === null);
}

/** Groups results [{ q, ok }] by key(q) and returns rows in the order of `order` (ids), skipping empty groups. */
export function summarize(results, key, order) {
  const map = new Map(order.map((id) => [id, { id, n: 0, ok: 0 }]));
  for (const r of results) {
    for (const id of [].concat(key(r.q))) {
      const row = map.get(id);
      if (!row) continue;
      row.n++;
      if (r.ok) row.ok++;
    }
  }
  return [...map.values()].filter((r) => r.n > 0);
}
