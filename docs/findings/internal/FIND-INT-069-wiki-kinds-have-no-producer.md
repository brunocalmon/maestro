# FIND-INT-069 — Five wiki kinds have no producer and nothing requires them

| Field | Value |
| --- | --- |
| ID | FIND-INT-069 |
| Status | open, priority high; planned fix in phase 8c |
| Target | ADR 0028, `src/docs/init.ts`, `src/ticket/check.ts`, the skills `grilling`, `ticket-init`, `ticket-analyze`, `delegate` |
| Evidence | 2026-12-12, human suspicion checked by the maestro: `docs/prds/`, `docs/rfcs/`, `docs/brainstorms/`, `docs/discussions/` and `docs/issues/` hold only the 3-line `README.md`. `grep` finds no skill, hook or check that creates or requires them: `ticket-init` and `spec.md` treat a PRD or RFC as something that already arrives; `guard-docs-layout` and check S1 judge location only. This session's design discussion produced no file under `docs/`. Records of the same content exist inside the ticket (`QUESTIONS.md`, `FINDINGS.md`), not at the wiki level. |
| Local mitigation | The records of 2026-12-12 were written by hand (`docs/brainstorms/`, `docs/discussions/`, `docs/rfcs/`). |
| Definitive fix | RFC `docs/rfcs/config-agents-skills-docs-lifecycle.md`, "Wiki records and their producers": `maestro docs new`, `maestro docs status`, the `Records:` field in `LOGBOOK.md`, `ticket check` rules, `stop-logbook`, skill text, and an amendment of ADR 0028 before it is accepted. |
| New ticket? | No: phase 8c of CLAUDE-KIT-001. |
| Before/after merge | Before the Phase 8 gate. |
