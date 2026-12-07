# FIND-INT-007 — No branch naming convention is documented in the repository

| Field | Value |
| --- | --- |
| ID | FIND-INT-007 |
| Status | fixed (2026-12-07): the convention is documented in `docs/workflow/spec.md`, §5.1 (`feat/<ticket-id>`, one branch and PR per ticket; `QUESTIONS.md`, Q11). The config setting (Phase 5) and the guard (Phase 6) are kit work, not part of this finding |
| Target | `.github/workflows/ci.yml`, `docs/`, `AGENTS.md`, local branches |
| Evidence | `.github/` contains only `workflows/ci.yml`; no document defines a branch prefix. Existing branches: `main`, `claude/interesting-chaum-d1c30d`, `claude/repository-analysis-625bb6`, `feat/claude-only-workflow-kit` (this one). Recent commits use conventional commit prefixes (`feat:`, `fix:`, `docs:`), not branch prefixes. |
| Local mitigation | None. Branch `feat/claude-only-workflow-kit` is kept, as Phase 0 asks (no rename). |
| Definitive fix | Decide and document the branch convention, for example as `ticket.branch_prefix` in the `workflow` config block (Phase 5). The human decided to keep the branch and document the convention; on 2026-12-07 the human chose the prefix `feat/` (`feat/<ticket-id>`), changeable in `config.yaml`. |
| New ticket? | No. Decided in CLAUDE-KIT-001 by the human. |
| Before/after merge | Before the Phase 5 config and the Phase 6 guard. The current branch `feat/claude-only-workflow-kit` is kept and not renamed, so this decision does not block the draft PR after the Phase 0 gate. |
