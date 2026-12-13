---
author: bruno-calmon
participants: [bruno-calmon]
date: 2026-12-13
ticket: CLAUDE-KIT-002
status: open
origin: src/docs/migrate.ts, older than CLAUDE-KIT-002 (the branch does not change it)
---

# Docs migrate corrupts non utf8 files

## Evidence

In a temporary repository with the old docs layout and a Latin-1 `.maestro/config.yaml` naming `docs/ABC-1/PLAN.md`, `maestro docs migrate` exited 0, printed `rewrote 1 path in .maestro/config.yaml`, and replaced the bytes `0xE7 0xE3` with U+FFFD (delegation 009 of CLAUDE-KIT-002). The same read covers every `.md` and `.yaml` file it rewrites.

## State

Open. Suggested fix: skip or refuse a file whose bytes are not valid UTF-8, with a test on bytes.
