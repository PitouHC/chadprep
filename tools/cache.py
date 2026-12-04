#!/usr/bin/env python3
"""Reads and extends an exam's research cache (content/<exam>/research-cache.md)
without loading the whole file into an author's context.

Usage:
  python tools/cache.py <exam> list               cached URLs with fact counts
  python tools/cache.py <exam> show <text>...     entries whose URL or facts contain any <text>
  python tools/cache.py <exam> add <url> < facts  append an entry (one fact per stdin line)

The cache is append-only: facts verified on an official page, one claim per bullet,
so later batches reuse them instead of fetching the page again.
Only the Python standard library is used.
"""
import datetime
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def entries(path):
    out, cur = [], None
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("## URL: "):
            cur = [line[8:].strip(), []]
            out.append(cur)
        elif cur and line.startswith("- "):
            cur[1].append(line)
    return out


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 1
    exam, cmd, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
    path = ROOT / "content" / exam / "research-cache.md"
    if not path.exists():
        path.write_text(f"# Research cache: {exam.upper()}\n# Append only.\n", encoding="utf-8")
    if cmd == "list":
        for url, facts in entries(path):
            print(f"{len(facts):>3}  {url}")
    elif cmd == "show":
        words = [w.lower() for w in rest]
        for url, facts in entries(path):
            if any(w in (url + "\n".join(facts)).lower() for w in words):
                print(f"## {url}")
                print("\n".join(facts))
    elif cmd == "add" and rest:
        facts = [l.strip().lstrip("- ").strip() for l in sys.stdin.read().splitlines() if l.strip()]
        if not facts:
            print("no facts on stdin")
            return 1
        block = f"\n## URL: {rest[0]}\nDate: {datetime.date.today().isoformat()}\n" + "".join(f"- {f}\n" for f in facts)
        with open(path, "a", encoding="utf-8", newline="\n") as fh:
            fh.write(block)
        print(f"cached {len(facts)} fact(s) for {rest[0]}")
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
