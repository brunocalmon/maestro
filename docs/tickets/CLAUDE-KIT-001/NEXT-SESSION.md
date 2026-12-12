---
ticket: CLAUDE-KIT-001
mode: full
updated: 2026-12-12
---

# Next session — CLAUDE-KIT-001, phase 8c

The maestro writes the prompt for the next session between the two markers
below, as plain text, and replaces the whole block each time. `maestro ticket
status` copies it verbatim.

<!-- maestro:next-session:begin -->
CLAUDE-KIT-001, phase 8c (records flow). Worktree `/home/bcalmon/Projects/maestro-wt-phase8c`, branch `feat/claude-kit-phase8c`, from `main` at `fffdcca` (2.1.109, `npm run verify` green on `main`). Start with `cd /home/bcalmon/Projects/maestro-wt-phase8c && claude --agent maestro`, then `npm install && npm run build`, `node dist/cli.js ticket status`, `node dist/cli.js ticket check`.
Read first: `docs/rfcs/config-agents-skills-docs-lifecycle.md`, `docs/discussions/2026-12-12-design-rounds-config-agents-skills-docs.md`, `QUESTIONS.md` Q68 to Q73, findings FIND-INT-069 to 076 and 035.
Scope of 8c (the rest of the RFC is ticket 2): (1) amend ADR 0028 with who produces each wiki kind, when, and how it is checked, before it is accepted; (2) `maestro docs new <kind> <slug>` and `maestro docs status`; (3) the `Records:` field in each `LOGBOOK.md` entry, a `ticket check` rule for it, the ADR-origin and PRD-link WARNs, and `stop-logbook` blocking once when the field is missing; (4) skill text in `grilling`, `ticket-init`, `ticket-analyze`, `delegate`; (5) the alias in `.maestro/state/user.yaml` and in document metadata; (6) `maestro setup` outside Claude Code exits 1 with a clear message, and a compatibility matrix in `docs/workflow/` (a `generic` target stays reserved, not built); (7) refresh of the old maestro text in this repository (FIND-INT-035, 071).
Process: present the orchestration plan and wait for approval before any delegation; tests first; one version bump after the last `src/` or `resources/` edit; `npm run verify` green; antagonist on the result; then the open findings and the Phase 8 gate (accept ADR 0028 and FIND-INT-062, 063, 068). Then Phase 9, then the manual consolidation of this ticket (disposition table, state documents, antagonist), then close. PROGRESS.yaml keeps phase 8 in-progress. Ticket 1 stays open. No Co-Authored-By trailer and no mention of an AI in commits or PRs.
<!-- maestro:next-session:end -->
