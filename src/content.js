// Loads the catalog, the exam definitions and their question files from /content.
// Full validation happens in tools/validate.py (and in CI); here we only guard against what would break the app.

async function getJson(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  try {
    return await res.json();
  } catch (e) {
    throw new Error(`${url}: ${e.message}`);
  }
}

function prepareExam(exam, questionSets) {
  const cases = new Map();
  for (const set of questionSets) for (const c of set.caseStudies || []) cases.set(c.id, c);
  const skillDomain = new Map();
  for (const d of exam.domains) for (const s of d.skills) skillDomain.set(s.id, d.id);
  const focusIds = new Set((exam.focusAreas || []).map((f) => f.id));
  const questions = [];
  for (const set of questionSets) {
    for (const q of set.questions || []) {
      if (!skillDomain.has(q.skill)) {
        console.warn(`chadprep: question ${q.id} has unknown skill ${q.skill}, skipped`);
        continue;
      }
      questions.push({ ...q, domain: skillDomain.get(q.skill), focus: (q.focus || []).filter((f) => focusIds.has(f)), case: cases.get(q.caseStudy) || null });
    }
  }
  return { ...exam, focusAreas: exam.focusAreas || [], questions, skillDomain, cases };
}

/** Returns the list of exams, each with its questions attached. Exams that fail to load are reported in `errors`. */
export async function loadContent(base = "content/") {
  const catalog = await getJson(base + "catalog.json");
  const exams = [];
  const errors = [];
  for (const entry of catalog.exams || []) {
    try {
      const path = base + entry.path;
      const dir = path.slice(0, path.lastIndexOf("/") + 1);
      const exam = await getJson(path);
      const sets = await Promise.all((exam.questionFiles || []).map((f) => getJson(dir + f)));
      exams.push(prepareExam(exam, sets));
    } catch (e) {
      errors.push(e.message);
    }
  }
  return { exams, errors };
}

/** Focus areas as a tree: top-level areas with their children. A question tagged with a child also counts for its parent. */
export function focusTree(exam) {
  const tops = exam.focusAreas.filter((f) => !f.parent);
  return tops.map((f) => ({ ...f, children: exam.focusAreas.filter((c) => c.parent === f.id) }));
}

export function inFocus(exam, q, focusId) {
  if (q.focus.includes(focusId)) return true;
  return q.focus.some((f) => exam.focusAreas.find((a) => a.id === f)?.parent === focusId);
}
