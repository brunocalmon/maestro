# FIND-INT-088 — Gaps of the `D1` step and of the ticket check in `doctor`

| Field | Value |
| --- | --- |
| ID | FIND-INT-088 |
| Status | open, priority low |
| Target | `src/ticket/check.ts` (`checkPlan`, `delegationRecord`), `src/doctor/maestro.ts` (`diagnoseTicket`) |
| Evidence | 2026-12-12, review 120 (F5, F6), checked in step 122 by reading the code and by running the built CLI on a throwaway project. `D1`: (1) a record in a subfolder of `delegations/` is not seen; (2) a `delegations/` folder that cannot be listed counts as no record, and `D1` does not say so; (3) a delegation that left no record, and a model passed in one call or written by hand into `.claude/agents/`, are not judged; (4) a model approved in any earlier plan section of the ticket stays approved, whatever the task, while a delegation record is judged by the last section only; (5) with an approved model above the default, the `OK` line still says "no agent is above its default model" (read in the code, not run). `doctor`, on a ticket branch: (6) with `.maestro/config.yaml` not valid YAML, or `workflow.enabled` not a boolean, the ticket check is not run; `doctor` warns about the config and says nothing of the ticket; (7) run from a subfolder of the repository it reports no ticket finding, while `ticket check` run there does. Items 1, 3 and 4 follow in part from ADR 0029. |
| Local mitigation | Run `maestro ticket check`, and `maestro doctor` from the root of the worktree; keep records directly in `delegations/`. |
| Definitive fix | Say in the `D1` output what was not read; correct the `OK` line; find the repository root in `doctor` and say when the ticket check was not run. The rest needs a decision on ADR 0029. |
| New ticket? | No: ticket 2. |
| Before/after merge | After. |
