#!/usr/bin/env python3
"""Validates all chadprep content: catalog, exam definitions and question files.

Usage:  python tools/validate.py            (from the repository root)
        python tools/validate.py --stats    (also print coverage per domain, skill and focus area)

Exit code 0 = no errors (warnings are allowed), 1 = errors found.
Only the Python standard library is used, so it runs anywhere without installing anything.
"""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"

ID_RE = re.compile(r"^[a-z0-9]+(\.[a-z0-9][a-z0-9-]*)+$")
SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
LANGS = ("de", "en")
STATUSES = ("active", "beta", "retired")
TYPES = ("single", "multi", "yesno")

# Sources must be official Microsoft documentation. Forums and community
# content are excluded: they carry administrators' assumptions and half-knowledge,
# which lead to inconsistent or wrong questions. See CONTRIBUTING.md.
ALLOWED_SOURCE_HOSTS = (
    "learn.microsoft.com",
    "microsoft.com",
    "azure.microsoft.com",
    "adoption.microsoft.com",
    "support.microsoft.com",
)
# Forum / community hosts that sit under an allowed domain (so the suffix match
# below would otherwise let them through). These are blocked outright.
BLOCKED_SOURCE_HOSTS = ("techcommunity.microsoft.com", "answers.microsoft.com")
# Forum / community paths that live on otherwise allowed hosts.
BLOCKED_SOURCE_PATHS = ("/answers", "/t5/")


def source_problem(url):
    """Return a reason string if the source URL is not acceptable, else None."""
    if not isinstance(url, str) or not url.startswith("https://"):
        return f"source is not an https URL: {url}"
    parts = urlsplit(url)
    host = parts.hostname or ""
    if any(host == h or host.endswith("." + h) for h in BLOCKED_SOURCE_HOSTS):
        return f"source is a forum/community page (not allowed): {url}"
    if not any(host == h or host.endswith("." + h) for h in ALLOWED_SOURCE_HOSTS):
        return f"source is not official Microsoft documentation: {url}"
    path = parts.path.lower()
    if any(b in path for b in BLOCKED_SOURCE_PATHS):
        return f"source is a forum/community page (not allowed): {url}"
    return None

QUESTION_KEYS = {"id", "skill", "focus", "type", "prompt", "options", "statements", "shuffle",
                 "hint", "explain", "sources", "outline", "reviewed", "caseStudy"}

errors, warnings = [], []


def err(where, msg):
    errors.append(f"{where}: {msg}")


def warn(where, msg):
    warnings.append(f"{where}: {msg}")


def load(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        err(path.relative_to(ROOT), "file not found")
    except json.JSONDecodeError as e:
        err(path.relative_to(ROOT), f"invalid JSON (line {e.lineno}, column {e.colno}): {e.msg}")
    return None


def text(v):
    return isinstance(v, str) and v.strip() != ""


def check_localized(where, v, required=True):
    """A localized text is {"de": "...", "en": "..."}; at least one language must be present."""
    if v is None:
        if required:
            err(where, "missing")
        return set()
    if not isinstance(v, dict) or not v:
        err(where, 'must be an object like {"de": "...", "en": "..."}')
        return set()
    present = set()
    for k, s in v.items():
        if k not in LANGS:
            err(where, f'unknown language "{k}" (allowed: {", ".join(LANGS)})')
        elif not text(s):
            err(f"{where}.{k}", "must be a non-empty string")
        else:
            present.add(k)
    return present


def check_question(where, q, exam, seen_ids, stats):
    if not isinstance(q, dict):
        err(where, "must be an object")
        return
    for k in q:
        if k not in QUESTION_KEYS and k != "$comment":
            err(where, f'unknown field "{k}" (typo?)')
    qid = q.get("id")
    if not isinstance(qid, str) or not ID_RE.match(qid):
        err(where, 'id missing or invalid (lowercase, dot-separated, e.g. "ms700.phone.cq-opt-out")')
    else:
        where = f"{where} [{qid}]"
        if qid in seen_ids:
            err(where, f"duplicate id, also used in {seen_ids[qid]}")
        seen_ids[qid] = where

    if q.get("skill") not in exam["_skills"]:
        err(where, f'skill "{q.get("skill")}" is not defined in exam.json')
    focus = q.get("focus", [])
    if not isinstance(focus, list):
        err(where, "focus must be a list")
        focus = []
    for f in focus:
        if f not in exam["_focus"]:
            err(where, f'focus area "{f}" is not defined in exam.json')

    qtype = q.get("type")
    if qtype not in TYPES:
        err(where, f'type must be one of {", ".join(TYPES)}')
    if not text(q.get("prompt")):
        err(where, "prompt is missing")

    if qtype in ("single", "multi"):
        opts = q.get("options")
        if not isinstance(opts, list) or not 2 <= len(opts) <= 8:
            err(where, "options must be a list of 2 to 8 entries")
        else:
            texts = [o.get("text") if isinstance(o, dict) else None for o in opts]
            if not all(text(t) for t in texts):
                err(where, "every option needs a non-empty text")
            if len(set(texts)) != len(texts):
                err(where, "options must not repeat")
            for o in opts:
                if isinstance(o, dict) and set(o) - {"text", "correct"}:
                    err(where, f"unknown option field(s): {', '.join(sorted(set(o) - {'text', 'correct'}))}")
                if isinstance(o, dict) and "correct" in o and o["correct"] is not True:
                    err(where, 'write "correct": true on right answers and leave it out on wrong ones')
            n = sum(1 for o in opts if isinstance(o, dict) and o.get("correct") is True)
            if qtype == "single" and n != 1:
                err(where, f"single needs exactly 1 correct option, found {n}")
            if qtype == "multi" and not 2 <= n < len(opts):
                err(where, f"multi needs at least 2 correct options and at least 1 wrong one, found {n} of {len(opts)}")
        if "statements" in q:
            err(where, f"{qtype} questions use options, not statements")
    elif qtype == "yesno":
        st = q.get("statements")
        if not isinstance(st, list) or not 2 <= len(st) <= 5:
            err(where, "statements must be a list of 2 to 5 entries")
        else:
            for i, s in enumerate(st):
                if not isinstance(s, dict) or not text(s.get("text")) or not isinstance(s.get("answer"), bool):
                    err(f"{where}.statements[{i}]", 'needs "text" and "answer": true/false')
        if "options" in q:
            err(where, "yesno questions use statements, not options")

    if "caseStudy" in q and q["caseStudy"] not in exam["_cases"]:
        err(where, f'caseStudy "{q["caseStudy"]}" is not defined in any question file of this exam')

    if "shuffle" in q and not isinstance(q["shuffle"], bool):
        err(where, "shuffle must be true or false")

    langs = set(LANGS)
    if "hint" in q:
        langs &= check_localized(f"{where}.hint", q["hint"])
    ex = q.get("explain")
    if not isinstance(ex, dict):
        err(where, 'explain is missing ({"correct": {...}, "wrong": {...}})')
    else:
        langs &= check_localized(f"{where}.explain.correct", ex.get("correct"))
        langs &= check_localized(f"{where}.explain.wrong", ex.get("wrong"))
    for lang in set(LANGS) - langs:
        stats["missing_" + lang] += 1

    src = q.get("sources")
    if not isinstance(src, list) or not src:
        err(where, "sources must list at least one official Microsoft documentation URL")
    else:
        for u in src:
            problem = source_problem(u)
            if problem:
                err(where, problem)
    if not isinstance(q.get("reviewed"), str) or not DATE_RE.match(q["reviewed"]):
        err(where, "reviewed must be a date YYYY-MM-DD")
    if q.get("outline") != exam["outline"]["version"]:
        warn(where, f'written for outline {q.get("outline")}, exam outline is {exam["outline"]["version"]}: please review')
        stats["stale"] += 1


def check_exam(entry, seen_ids):
    eid = entry.get("id")
    path = CONTENT / entry.get("path", "")
    exam = load(path)
    if exam is None:
        return None
    where = str(path.relative_to(ROOT))
    if exam.get("schema") != 1:
        err(where, "schema must be 1")
    if exam.get("id") != eid:
        err(where, f'id "{exam.get("id")}" does not match the catalog entry "{eid}"')
    for k in ("code", "title", "certification"):
        if not text(exam.get(k)):
            err(where, f"{k} is missing")
    if exam.get("status") not in STATUSES:
        err(where, f'status must be one of {", ".join(STATUSES)}')
    if exam.get("status") == "retired" and not exam.get("successor"):
        warn(where, "retired exam without successor")
    outline = exam.get("outline") or {}
    if not DATE_RE.match(str(outline.get("version", ""))) or not str(outline.get("url", "")).startswith("https://"):
        err(where, "outline needs version (YYYY-MM-DD) and an https url")
        exam["outline"] = {"version": None}
    sim = exam.get("simulation") or {}
    for k in ("questions", "minutes", "passingScore"):
        if not isinstance(sim.get(k), int) or sim.get(k) <= 0:
            err(where, f"simulation.{k} must be a positive integer")

    skills, domains = {}, exam.get("domains") or []
    if not domains:
        err(where, "domains are missing")
    total_min = total_max = 0
    for d in domains:
        did = d.get("id", "")
        if not SLUG_RE.match(did):
            err(where, f'domain id "{did}" is invalid')
        w = d.get("weight")
        if not (isinstance(w, list) and len(w) == 2 and all(isinstance(x, int) for x in w) and 0 < w[0] <= w[1] <= 100):
            err(where, f'domain "{did}": weight must be [min, max] in percent')
        else:
            total_min += w[0]
            total_max += w[1]
        for s in d.get("skills") or []:
            sid = s.get("id", "")
            if not sid.startswith(did + ".") or not ID_RE.match(sid):
                err(where, f'skill id "{sid}" must start with "{did}."')
            if sid in skills:
                err(where, f'skill id "{sid}" is used twice')
            if not text(s.get("title")):
                err(where, f'skill "{sid}" has no title')
            skills[sid] = did
    if domains and not total_min <= 100 <= total_max:
        warn(where, f"domain weights ({total_min}-{total_max} %) do not include 100 %")

    focus = {}
    for f in exam.get("focusAreas") or []:
        fid = f.get("id", "")
        if not SLUG_RE.match(fid):
            err(where, f'focus id "{fid}" is invalid')
        if fid in focus:
            err(where, f'focus id "{fid}" is used twice')
        if not text(f.get("title")):
            err(where, f'focus "{fid}" has no title')
        if "description" in f:
            check_localized(f"{where} focus {fid}.description", f["description"])
        focus[fid] = f.get("parent")
    for fid, parent in focus.items():
        if parent is not None and (parent not in focus or focus[parent] is not None):
            err(where, f'focus "{fid}": parent "{parent}" must be an existing top-level focus area')

    exam["_skills"], exam["_focus"] = skills, focus
    stats = {"questions": 0, "missing_de": 0, "missing_en": 0, "stale": 0,
             "domain": {d.get("id"): 0 for d in domains}, "skill": {s: 0 for s in skills},
             "focus": {f: 0 for f in focus}, "type": {t: 0 for t in TYPES}}
    files = []
    for qf in exam.get("questionFiles") or []:
        qpath = path.parent / qf
        data = load(qpath)
        if data is not None:
            files.append((qpath, data))
    # case studies first, so questions in any file can refer to them
    exam["_cases"] = {}
    for qpath, data in files:
        qwhere = str(qpath.relative_to(ROOT))
        for i, c in enumerate(data.get("caseStudies") or []):
            cw = f"{qwhere} caseStudies[{i}]"
            cid = c.get("id") if isinstance(c, dict) else None
            if not isinstance(cid, str) or not ID_RE.match(cid):
                err(cw, "id missing or invalid")
                continue
            if cid in exam["_cases"]:
                err(cw, f'case study id "{cid}" is used twice')
            if not text(c.get("title")):
                err(cw, "title is missing")
            secs = c.get("sections")
            if not isinstance(secs, list) or not secs or not all(isinstance(s, dict) and text(s.get("heading")) and text(s.get("text")) for s in secs):
                err(cw, 'sections must be a non-empty list of {"heading": ..., "text": ...}')
            exam["_cases"][cid] = 0
    for qpath, data in files:
        qwhere = str(qpath.relative_to(ROOT))
        if data.get("schema") != 1:
            err(qwhere, "schema must be 1")
        if data.get("exam") != eid:
            err(qwhere, f'exam must be "{eid}"')
        qs = data.get("questions")
        if not isinstance(qs, list):
            err(qwhere, "questions must be a list (an empty list is allowed while an exam is being built)")
            continue
        for i, q in enumerate(qs):
            check_question(f"{qwhere} #{i + 1}", q, exam, seen_ids, stats)
            if isinstance(q, dict):
                stats["questions"] += 1
                if q.get("type") in stats["type"]:
                    stats["type"][q["type"]] += 1
                if q.get("caseStudy") in exam["_cases"]:
                    exam["_cases"][q["caseStudy"]] += 1
                if q.get("skill") in skills:
                    stats["skill"][q["skill"]] += 1
                    stats["domain"][skills[q["skill"]]] += 1
                for f in q.get("focus") or []:
                    if f in stats["focus"]:
                        stats["focus"][f] += 1
    for cid, n in exam["_cases"].items():
        if n == 0:
            warn(str(path.relative_to(ROOT)), f'case study "{cid}" has no questions')
    stats["cases"] = len(exam["_cases"])
    listed = {(path.parent / qf).resolve() for qf in exam.get("questionFiles") or []}
    for orphan in sorted((path.parent / "questions").glob("*.json")):
        if orphan.resolve() not in listed:
            warn(str(orphan.relative_to(ROOT)), "not listed in questionFiles, the app will ignore it")
    return exam, stats


def main():
    show = "--stats" in sys.argv
    catalog = load(CONTENT / "catalog.json")
    if catalog is None:
        return report()
    if catalog.get("schema") != 1 or not isinstance(catalog.get("exams"), list):
        err("content/catalog.json", 'needs "schema": 1 and an "exams" list')
        return report()
    seen_ids, ids = {}, set()
    for entry in catalog["exams"]:
        if entry.get("id") in ids:
            err("content/catalog.json", f'exam "{entry.get("id")}" is listed twice')
        ids.add(entry.get("id"))
        res = check_exam(entry, seen_ids)
        if not res:
            continue
        exam, st = res
        print(f'{exam.get("code")}: {st["questions"]} questions, {st["cases"]} case studies'
              f'{", " + str(st["missing_en"]) + " without English explanation" if st["missing_en"] else ""}'
              f'{", " + str(st["missing_de"]) + " without German explanation" if st["missing_de"] else ""}'
              f'{", " + str(st["stale"]) + " written for an older outline" if st["stale"] else ""}')
        if show:
            for d in exam["domains"]:
                print(f'  {d["id"]:<10} {st["domain"][d["id"]]:>4}  {d["title"]} ({d["weight"][0]}-{d["weight"][1]} %)')
                for s in d.get("skills", []):
                    print(f'    {s["id"]:<22} {st["skill"][s["id"]]:>4}  {s["title"]}')
            print("  types: " + ", ".join(f"{t} {st['type'][t]}" for t in TYPES))
            print("  focus areas:")
            for f, n in st["focus"].items():
                print(f"    {f:<22} {n:>4}")
    return report()


def report():
    for w in warnings:
        print("WARNING " + w)
    for e in errors:
        print("ERROR   " + e)
    print(f"{len(errors)} error(s), {len(warnings)} warning(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
