# FIND-INT-051 — `ticket-init` can create a worktree without the maestro kit

| Field | Value |
| --- | --- |
| ID | FIND-INT-051 |
| Status | closed 2026-12-09, already fixed by step 3 of `ticket-init` (2.1.57, Q48) |
| Target | `resources/skills/ticket-init/SKILL.md`, worktree creation |
| Evidence | 2026-12-08, reported from a test of a real clone outside this session (the Interview project); not reproduced by the maestro. A worktree carries no uncommitted files, so a kit not yet committed on the default branch is missing there and its hooks and skills never run. |
| Local mitigation | None. |
| Definitive fix | Check that the kit is committed on the default branch before creating the worktree (plan step 6). |
| New ticket? | No. |
| Before/after merge | Before the Phase 6 merge (Q40). |
