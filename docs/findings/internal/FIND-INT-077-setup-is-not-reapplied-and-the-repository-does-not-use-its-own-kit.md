# FIND-INT-077 — `setup` is never reapplied after a new version, and this repository does not use the kit it ships

| Field | Value |
| --- | --- |
| ID | FIND-INT-077 |
| Status | open, priority high; the repository was repaired on 2026-12-12, the cause is not |
| Target | `src/setup/run.ts`, `src/doctor/`, the session start, the process of this repository |
| Evidence | 2026-12-12, found by the human when a chat session acted as the maestro and no guard stopped it. On disk: `.maestro/install.json` recorded 2.1.34 while the package was 2.1.109; `.claude/settings.json` held 8 of 17 hooks (none of the nine workflow hooks); `.maestro/config.yaml` had no `agents` or `workflow` block, so `workflow.enabled` was off; `maestro doctor` printed `FAIL instructions — expected block missing: workflow` and `divergent extension` lines, and nobody acted on it. The generated `.claude/agents/maestro.md` was the old short text and `setup` kept it (FIND-INT-035, 071). Nothing compares the installed version with the package version at session start, and a new delivery does not reach a project that already ran `setup`. |
| Local mitigation | `maestro setup --target claude-code` was run in the worktree of phase 8c and the workflow was enabled (`LOGBOOK.md`, 2026-12-12). The main checkout keeps the old install until phase 8c is merged. |
| Definitive fix | (1) A session-start check that reports an installed version older than the package (part of `maestro context`, FIND-INT-070) and a `doctor` FAIL, not a warning, when a delivered hook or block is missing. (2) `setup` refreshes what was never edited and shows a diff for what was (FIND-INT-035, 071). (3) A rule of this repository: a phase that delivers hooks, skills or blocks ends with `setup` run here and the result committed, checked by `ticket check`. (4) The dogfooding gate: a phase gate states whether the repository runs the version it delivers. |
| New ticket? | Yes, ticket 2 for (1) and (2); (3) and (4) are process, for the Phase 8 gate. |
| Before/after merge | The repair is before; the checks are after. |
