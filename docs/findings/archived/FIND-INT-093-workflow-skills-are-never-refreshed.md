# FIND-INT-093 — `setup` never refreshes a workflow skill, even one nobody edited

| Field | Value |
| --- | --- |
| ID | FIND-INT-093 |
| Status | fixed by CLAUDE-FIX-001, PR 15 (`3f82df4`), ADR 0033 |
| Target | `src/setup/templates.ts` (`deliverTemplates`), maestro 2.1.118 |
| Evidence | 2026-12-13, main checkout after PR 13: `.claude/skills/delegate/SKILL.md` has SHA-256 `55d0200d…`, equal to the one in `.maestro/install.json` (never edited), while `resources/skills/delegate/SKILL.md` is `f376785f…`. `ticket-analyze`, `ticket-tdd` and `ticket-verify` differ the same way. `setup` reports nothing about them. |
| Effect | A fix in a workflow skill (here, the round limit of ADR 0030) never reaches an installed project, which keeps following the old rule. |
| Local mitigation | Compare with `resources/skills/` and copy by hand, or delete the file and run `setup`. |
| Definitive fix | Not designed. Candidate: refresh a file whose checksum still equals the recorded one, and report the ones kept. |
| New ticket? | To be decided by the human. |
