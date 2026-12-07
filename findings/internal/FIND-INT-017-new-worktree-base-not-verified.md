# FIND-INT-017 — A new phase worktree is not checked against `origin/main`

| Field | Value |
| --- | --- |
| ID | FIND-INT-017 |
| Status | open: follow-up for Phase 4 |
| Target | worktree creation (Phase 4 rules; Phase 7 `ticket` commands) |
| Evidence | Raised by the human outside the maestro session; see `docs/CLAUDE-KIT-001/LOGBOOK.md`, 2026-12-07, "Two more Phase 4 requirements captured". |
| Local mitigation | None enforced. |
| Definitive fix | Before creating a phase worktree, verify that local `main` equals `origin/main` and fast-forward if not. |
| New ticket? | No. Handled inside CLAUDE-KIT-001. |
| Before/after merge | Not blocking for Phase 3. |
