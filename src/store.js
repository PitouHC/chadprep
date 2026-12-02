// Everything chadprep remembers lives in the browser's localStorage of the person using it.
// Storage can be unavailable (private mode, blocked cookies); the app then works without remembering.
const PREFS_KEY = "chadprep.prefs.v1";
const PROGRESS_KEY = "chadprep.progress.v1";

function read(key, fallback) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    /* not available: keep working in memory */
  }
}

const browserLang = (globalThis.navigator?.language || "en").toLowerCase().startsWith("de") ? "de" : "en";

/** { theme: "dark" | "light", lang: "de" | "en" } */
export const prefs = { theme: "dark", lang: browserLang, ...read(PREFS_KEY, {}) };
export function savePrefs() {
  write(PREFS_KEY, prefs);
}

/** Progress per question id: { n: attempts, right: correct attempts, last: "ok" | "bad", at: ISO date } */
let progress = read(PROGRESS_KEY, {});

export function record(id, ok) {
  const p = (progress[id] ||= { n: 0, right: 0, last: null, at: null });
  p.n += 1;
  if (ok) p.right += 1;
  p.last = ok ? "ok" : "bad";
  p.at = new Date().toISOString().slice(0, 10);
  write(PROGRESS_KEY, progress);
}

export function status(id) {
  return progress[id]?.last ?? null;
}

export function resetProgress() {
  progress = {};
  write(PROGRESS_KEY, progress);
}
