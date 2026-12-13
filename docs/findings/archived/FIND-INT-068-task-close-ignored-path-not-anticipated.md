# FIND-INT-068 — The maestro does not anticipate or recover from `task close` refusing an ignored path

| Field | Value |
| --- | --- |
| ID | FIND-INT-068 |
| Status | fixed, accepted by the human at the Phase 8 gate on 2026-12-12 |
| Target | `resources/agents/maestro/behavior.md`, the `ticket-verify` skill (step 6), the router rules block (`src/extensions/router.ts`) |
| Evidence | 2026-12-09, confirmed by the human. `maestro task close` refuses when an ignored-but-present path (typically `node_modules`) exists in the worktree and prints the command with `--allow-ignored <path>`. Nothing told the maestro to expect this, to recover from it, or to leave a record. The human: "o mínimo é ele saber usar a si mesmo e já prever esse tipo de coisa e prevenir, ou quando der o problema entender... e já se curar e registrar a exceção, o que não dá é ter o problema e simplesmente ignorar." |
| Local mitigation | None. |
| Definitive fix | Text only; the design of FIND-INT-064/091 (no built-in allow list) stays. Before `task close`, the maestro lists the ignored paths (`git status --ignored --short`) and names with `--allow-ignored` only disposable build artifacts (`node_modules`, `dist`, caches); a `.env` or anything that may hold truth or secrets is never named without asking the human. If `close` refuses anyway, it reads the printed command, checks every path is disposable and retries with it. In both cases it writes one `LOGBOOK.md` line (`task close refused ignored path <path>, retried with --allow-ignored <path>, reason: <why disposable>`, or the proactive form). It never works around the refusal by hand (no manual `rm`, no manual worktree removal) and never skips the record. Version 2.1.102. |
| Relation | Extends archived FIND-INT-064 without reopening it. |
| New ticket? | No: done in Phase 8 of CLAUDE-KIT-001. |
| Before/after merge | After: changing the shipped text now would change what was reviewed. |
