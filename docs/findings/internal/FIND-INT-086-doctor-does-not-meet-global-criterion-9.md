# FIND-INT-086 — Global acceptance criterion 9 is not met: `doctor` does not run the ticket check

| Field | Value |
| --- | --- |
| ID | FIND-INT-086 |
| Status | open, priority high; implemented by steps 119, 123 and 124 (ADR 0029, 0030 and 0031), waiting for review |
| Target | `src/doctor/`, `src/ticket/`, `REQUIREMENTS.md` of CLAUDE-KIT-001 (global criterion 9) |
| Evidence | 2026-12-12: the criterion says `doctor` runs the check of the active ticket, validates `.claude/agents/` against `config.yaml` and fails without an approved plan or with a model above the default. A search of `src/doctor/` finds no use of the ticket check or of the plan; the step 117 executor reports that the check has no step for plan or verdicts. The agents validation was not checked here. |
| Local mitigation | The delegation guard requires a decided plan in `AUDIT.md` before a delegation. The guide states the limit. |
| Definitive fix | Either implement it or have the human accept a narrower criterion. |
| New ticket? | No: the human decides at Phase 9. |
| Before/after merge | Before: it is a global acceptance criterion. |
