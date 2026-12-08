# FIND-INT-046 — `guard-ticket-branch` refuses edits during a rebase

| Field | Value |
| --- | --- |
| ID | FIND-INT-046 |
| Status | open |
| Target | `src/guards/run.ts` (`branchDenial`) |
| Evidence | 2026-12-08, maestro review of the source: a rebase detaches HEAD, which is denied, so conflicts in a ticket worktree cannot be resolved with the file tools. |
| Local mitigation | None. |
| Definitive fix | Read the branch being rebased from the git directory, if the human agrees. |
| New ticket? | No. |
| Before/after merge | Waits for the human's decision. |
