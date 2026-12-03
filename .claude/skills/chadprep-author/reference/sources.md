# Sources: what counts, what doesn't

Every question needs at least one source that actually supports the answer. Check
the fact on the page before you write the question. `tools/validate.py` enforces
the host rules below (see `ALLOWED_SOURCE_HOSTS` / `BLOCKED_SOURCE_PATHS` there).

## Allowed (official Microsoft documentation)

- `learn.microsoft.com` — product docs, service descriptions, study resources
- `microsoft.com` / `www.microsoft.com` — e.g. licensing, Copilot product pages
- `azure.microsoft.com` — Azure product and pricing pages
- `adoption.microsoft.com` — Copilot adoption guidance
- `support.microsoft.com` — official support documentation

Prefer the most specific documentation page that states the fact. For AB-731 the
study guide links the richest starting points: the Microsoft 365 Copilot service
description, Copilot Studio docs, Azure AI Foundry docs, and the Microsoft
Responsible AI Standard.

## Banned (forums / community / assumptions)

Never source a question from forums or community content — they carry
administrators' assumptions and half-knowledge that produce inconsistent or wrong
questions. Specifically blocked:

- `techcommunity.microsoft.com` (entire host)
- `learn.microsoft.com/answers` (Microsoft Q&A)
- any `/t5/` community-thread path
- `stackoverflow.com`, `*.stackexchange.com`, `reddit.com`, `serverfault.com`, and
  anything outside the allowed Microsoft hosts

Also never: braindump sites, and never paraphrase a real exam question.

## Thin documentation

If a skill does not have enough verifiable documented facts to reach its Soll,
do **not** stretch or invent. Set `"capped": <n>` for that skill in the exam's
`plan.json`; `plan.py` treats the cap as "done" and redistributes the remaining
questions to skills with more documented surface.
