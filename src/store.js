// Everything chadprep remembers lives in the browser's localStorage of the person using it.
// Storage can be unavailable (private mode, blocked cookies); the app then works without remembering.
import { emptyGame } from "./game.js";

const PREFS_KEY = "chadprep.prefs.v1";
const PROGRESS_KEY = "chadprep.progress.v1";
const GAME_KEY = "chadprep.game.v1";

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

/**
 * Progress per question id:
 * { n: attempts, right: correct attempts, last: "ok" | "bad", at: ISO date, streak: correct answers in a row }
 */
let progress = read(PROGRESS_KEY, {});

/** Records an answer and returns what changed, for XP and achievements. */
export function record(id, ok) {
  const before = progress[id] ? { ...progress[id] } : null;
  const p = (progress[id] ||= { n: 0, right: 0, last: null, at: null, streak: 0 });
  p.n += 1;
  if (ok) p.right += 1;
  p.last = ok ? "ok" : "bad";
  p.at = new Date().toISOString().slice(0, 10);
  p.streak = ok ? (p.streak || 0) + 1 : 0;
  write(PROGRESS_KEY, progress);
  return {
    firstCorrect: ok && (!before || before.right === 0),
    comeback: ok && before?.last === "bad",
    mastered: ok && p.streak === 2,
  };
}

export function status(id) {
  return progress[id]?.last ?? null;
}

/** A question counts as mastered once it was answered correctly twice in a row. */
export function isMastered(id) {
  return (progress[id]?.streak || 0) >= 2;
}

export function currentProgress() {
  return progress;
}

/** Replaces the stored progress (used after merging a loaded save). */
export function setProgress(next) {
  progress = next;
  write(PROGRESS_KEY, progress);
}

export function progressStats() {
  const entries = Object.values(progress);
  return { answered: entries.length, last: entries.reduce((m, p) => (p.at && p.at > m ? p.at : m), "") };
}

/** Game state: { xp, achievements: { id: date }, stats: { run, bestRun, sims, simsPassed, bestSim, saves } } */
let game = { ...emptyGame(), ...read(GAME_KEY, {}) };
game.stats = { ...emptyGame().stats, ...game.stats };

export function currentGame() {
  return game;
}

export function setGame(next) {
  game = next;
  write(GAME_KEY, game);
}

export function resetAll() {
  progress = {};
  game = emptyGame();
  write(PROGRESS_KEY, progress);
  write(GAME_KEY, game);
}

export const SAVE_FORMAT = "chadprep-save";
const LEGACY_FORMAT = "chadprep-progress";

/** Snapshot for download: progress, game state and preferences, with a format marker for loading. */
export function saveData() {
  return { format: SAVE_FORMAT, version: 2, savedAt: new Date().toISOString(), prefs: { ...prefs }, progress, game };
}

/** Accepts the current save format and the earlier progress export. */
export function isSaveFile(data) {
  return (data?.format === SAVE_FORMAT || data?.format === LEGACY_FORMAT) && typeof data.progress === "object" && data.progress !== null;
}
