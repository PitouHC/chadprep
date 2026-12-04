#!/usr/bin/env python3
"""Plans and tracks question coverage for one exam, weighted by its outline.

The plan (the target, "Soll") lives in content/<exam>/plan.json and holds only the
goals: total number of questions, the target split per skill, the wanted type mix
and the number of case studies. The actual state ("Ist") is never stored; it is
counted fresh from the question files every run (the same counting validate.py does),
so the plan can never drift and an interrupted run simply continues where the files
already are.

Usage:
  python tools/plan.py <exam>            show Soll/Ist per skill and the next batch
  python tools/plan.py <exam> --init N   write a plan.json skeleton for a target of N
  python tools/plan.py <exam> --done     exit 0 only when the exam is complete
  python tools/plan.py <exam> --coverage [skill]   what a skill already covers (default: next skill)

Targets per skill: a domain gets its share of the total by the midpoint of its
outline weight (normalised, exactly like src/engine.js). Inside a domain the share
is split across skills by the number of outline sub-bullets (plan.json "bullets"),
a proxy for how much documented surface a skill has. A skill may instead carry an
explicit "target", or a "capped" ceiling when Microsoft documentation is too thin
to fill it honestly; capped skills count as done and their leftover is redistributed
to skills that still have room. Only the Python standard library is used.
"""
import json
import sys
from pathlib import Path

import validate

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
BATCH_DEFAULT = 10


def die(msg):
    print(msg)
    sys.exit(1)


def load_exam(exam_id):
    """Return (exam, stats) via validate.py so the Ist count matches validate --stats."""
    catalog = validate.load(CONTENT / "catalog.json") or {}
    entry = next((e for e in catalog.get("exams", []) if e.get("id") == exam_id), None)
    if not entry:
        die(f'exam "{exam_id}" is not listed in content/catalog.json')
    validate.errors.clear()
    validate.warnings.clear()
    res = validate.check_exam(entry, {})
    if not res:
        die(f"could not load exam {exam_id}: {'; '.join(validate.errors)}")
    return res


def compute_targets(exam, plan):
    """Return {skill_id: target} from domain weight midpoints x per-skill bullet split."""
    total = plan.get("target", 0)
    mids = {d["id"]: (d["weight"][0] + d["weight"][1]) / 2 for d in exam["domains"]}
    mid_sum = sum(mids.values()) or 1
    skills_cfg = plan.get("skills", {})
    targets = {}
    for d in exam["domains"]:
        dom_total = round(total * mids[d["id"]] / mid_sum)
        skills = d.get("skills", [])
        explicit = {s["id"]: skills_cfg.get(s["id"], {}).get("target")
                    for s in skills if skills_cfg.get(s["id"], {}).get("target") is not None}
        remaining = dom_total - sum(explicit.values())
        rest = [s["id"] for s in skills if s["id"] not in explicit]
        weights = {sid: skills_cfg.get(sid, {}).get("bullets", 1) for sid in rest}
        wsum = sum(weights.values()) or 1
        for i, sid in enumerate(rest):
            # largest-remainder-free simple rounding; last skill absorbs the rounding gap
            if i == len(rest) - 1:
                targets[sid] = max(0, remaining - sum(targets[r] for r in rest[:-1]))
            else:
                targets[sid] = round(remaining * weights[sid] / wsum)
        targets.update(explicit)
    return targets


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        die("usage: python tools/plan.py <exam> [--init N | --done]")
    exam_id = args[0]
    plan_path = CONTENT / exam_id / "plan.json"

    if "--init" in sys.argv:
        i = sys.argv.index("--init")
        target = int(sys.argv[i + 1]) if i + 1 < len(sys.argv) else 250
        exam, _ = load_exam(exam_id)
        skills = {}
        for d in exam["domains"]:
            for s in d.get("skills", []):
                skills[s["id"]] = {"bullets": 1}
        plan = {"exam": exam_id, "target": target, "split": "bullets",
                "typeMix": {"single": 0.65, "yesno": 0.20, "multi": 0.15},
                "caseStudies": {"target": 4}, "skills": skills}
        plan_path.write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
        print(f"wrote {plan_path.relative_to(ROOT)} (target {target}); set per-skill bullets, then run plan.py")
        return 0

    plan = validate.load(plan_path)
    if plan is None:
        die(f"no plan.json for {exam_id}; create one or run: python tools/plan.py {exam_id} --init 250")
    exam, stats = load_exam(exam_id)
    targets = compute_targets(exam, plan)
    cfg = plan.get("skills", {})

    if "--coverage" in sys.argv:
        return coverage(exam_id, exam, args[1] if len(args) > 1 else None)

    print(f"{exam['code']} plan  (target {plan['target']}, have {stats['questions']})\n")
    gaps = []
    for d in exam["domains"]:
        print(f'  {d["id"]:<10} {d["title"]} ({d["weight"][0]}-{d["weight"][1]} %)')
        for s in d.get("skills", []):
            sid = s["id"]
            have = stats["skill"].get(sid, 0)
            want = targets.get(sid, 0)
            capped = cfg.get(sid, {}).get("capped")
            if capped is not None:
                want = min(want, capped)
            rest = max(0, want - have)
            tag = "  capped" if capped is not None else ""
            print(f'    {sid:<22} Ist {have:>3} / Soll {want:>3}  (fehlt {rest:>3}){tag}')
            if rest > 0 and capped is None:
                gaps.append((rest / max(want, 1), rest, sid))

    # type mix
    mix = plan.get("typeMix", {})
    total_typed = sum(stats["type"].values()) or 1
    print("\n  type mix (Ist% / Soll%):")
    for t in ("single", "yesno", "multi"):
        have_pct = 100 * stats["type"].get(t, 0) / total_typed
        want_pct = 100 * mix.get(t, 0)
        print(f'    {t:<8} {stats["type"].get(t, 0):>3}  {have_pct:4.0f}% / {want_pct:4.0f}%')

    cs_target = plan.get("caseStudies", {}).get("target", 0)
    print(f'\n  case studies: {stats["cases"]} / {cs_target}')

    done = not gaps and stats["cases"] >= cs_target
    if "--done" in sys.argv:
        print("\n" + ("COMPLETE" if done else "not complete"))
        return 0 if done else 1

    if gaps:
        gaps.sort(reverse=True)
        _, rest, sid = gaps[0]
        n = min(BATCH_DEFAULT, rest)
        # recommend a type mix for this batch that pulls the overall mix toward target
        wants = []
        for t in ("single", "yesno", "multi"):
            target_count = mix.get(t, 0) * plan["target"]
            if stats["type"].get(t, 0) < target_count:
                wants.append(t)
        want_file = f"questions/{sid.replace('.', '-')}.json"
        qfile = next((qf for qf in exam.get("questionFiles", []) if qf == want_file), want_file)
        print(f"\n  NEXT BATCH: write {n} question(s) for {sid}")
        print(f"    file:  content/{exam_id}/{qfile}")
        print(f"    types: favour {', '.join(wants) if wants else 'any'} to move the mix toward target")
    else:
        print("\n  all skills at or above target"
              + ("" if stats["cases"] >= cs_target else f"; still need {cs_target - stats['cases']} case study/-ies"))
    return 0


def coverage(exam_id, exam, skill):
    """Compact view of what a skill already covers, so authors never need to read
    whole question files: one line per question, focus-area counts, the sources
    already used, and one existing question as a format/style example."""
    exam_dir = CONTENT / exam_id
    if skill is None:  # default: the skill plan.py would pick next
        buf = __import__("io").StringIO()
        with __import__("contextlib").redirect_stdout(buf):
            sys.argv = ["plan.py", exam_id]
            main()
        line = next((l for l in buf.getvalue().splitlines() if "NEXT BATCH" in l), "")
        skill = line.rsplit(" ", 1)[-1] if line else None
        if not skill:
            die("no open skill; pass one: plan.py <exam> --coverage <skill>")
    qs, cases = [], []
    for qf in exam.get("questionFiles", []):
        doc = validate.load(exam_dir / qf) or {}
        cases += [c["id"] for c in doc.get("caseStudies", [])]
        qs += [q for q in doc.get("questions", []) if q.get("skill") == skill]
    print(f"{skill}: {len(qs)} question(s)  (id | type | focus | prompt start)")
    focus, srcs = {}, {}
    for q in qs:
        for f in q.get("focus", []):
            focus[f] = focus.get(f, 0) + 1
        for u in q.get("sources", []):
            srcs[u] = srcs.get(u, 0) + 1
        cs = " [case]" if q.get("caseStudy") else ""
        right = "; ".join(o["text"] for o in q.get("options", []) if o.get("correct"))
        answer = f" -> {right[:60]}" if right else ""
        print(f'  {q["id"]} | {q["type"]} | {",".join(q.get("focus", []))} | {q["prompt"][:90]}{answer}{cs}')
    parents = {f["id"]: f.get("parent") for f in exam.get("focusAreas", [])}
    used_parents = {parents.get(f) for f in focus} - {None}
    case_slugs = {c.rsplit(".", 1)[-1] for c in cases}
    focus = {f: n for f, n in focus.items() if f not in case_slugs}
    siblings = [f for f, p in parents.items() if p in used_parents and f not in focus and f not in case_slugs]
    print("focus counts: " + ", ".join(f"{f} {n}" for f, n in sorted(focus.items(), key=lambda x: x[1])))
    if siblings:
        print("related focus areas still at 0: " + ", ".join(siblings))
    print("sources already used (count):")
    for u, n in sorted(srcs.items(), key=lambda x: -x[1]):
        print(f"  {n:>2} {u}")
    if cases:
        print("case study ids: " + ", ".join(cases))
    ex = next((q for q in reversed(qs) if q["type"] == "single" and not q.get("caseStudy")), qs[-1] if qs else None)
    if ex:
        print("style example:")
        print(json.dumps(ex, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
