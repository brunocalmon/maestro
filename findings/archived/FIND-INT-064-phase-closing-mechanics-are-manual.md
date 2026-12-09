# FIND-INT-064 — The task life cycle (open from a healthy `main`, close back to a healthy `main`) is manual and was run in the wrong order

| Field | Value |
| --- | --- |
| ID | FIND-INT-064 |
| Status | fixed 2026-12-09, accepted by the human at the Phase 7 gate (ADR 0025, `maestro task open|close`) |
| Target | `maestro` rules block, the `ticket-init` and `ticket-verify` skills, and a deterministic check run by the tool (`maestro` command and/or hook); decided in the ADR of the life cycle |
| Evidence | 2026-12-09, reported by the human. The Phase 7 opening prompt listed: confirm merge, pull `main`, remove the merged worktree, create the next branch. Cleanup ran before `verify` was proven green on the updated `main`, and the new branch was opened without proving `main` healthy. `main` was verified afterwards (exit 0, 179 files, 1585 tests) and the human had already done the step by hand. |
| Local mitigation | Working agreement in the phase prompt, run by the maestro. Nothing stops a skipped step. |
| Definitive fix | Whoever implements (the maestro) owns the whole cycle, and each step is stated aloud and checked. OPEN: be on `main`, `main` equals `origin/main`, `verify` green on `main`, only then branch and worktree, confirm them. CLOSE: PR merged, `main` updated without conflict, `verify` green on the updated `main`, only then remove worktree, local branch and stale registration, confirm a single healthy `main`. If the updated `main` has a defect: find out whether it came from this branch or elsewhere, open a documented issue, record the origin and decide the priority (fix now or later); the cleanup continues only after the problem is recognised and recorded. Never touch worktrees under `.claude/worktrees/`. Rigid process diagrams in the docs. Product principle 3: the check is deterministic, not re-read by the agent. Covers the closing side of FIND-INT-016 and FIND-INT-017. |
| New ticket? | No, Phase 7 of this ticket. |
| Before/after merge | Before: the human gave it priority. |
