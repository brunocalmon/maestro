# FIND-INT-095 — nothing enforces the Antagonist's contract or a fixed artifact at delegation

| Field | Value |
| --- | --- |
| ID | FIND-INT-095 |
| Status | open; no ticket yet |
| Target | `maestro guard delegation-plan` and `ticket-branch` (`src/guards/`), maestro 2.1.126 |
| Evidence | 2026-12-14, records of CLAUDE-FIX-001 and CLAUDE-KIT-002: delegation 016 of CLAUDE-KIT-002 was accepted with a contract written as one sentence of prose, with no plan row for it in `AUDIT.md` (older rows satisfied the guard), and a commit landed while the Antagonist was reading. Delegation 017 asked for a diff that contained files its own constraints forbade reading, and the Antagonist read one. `INDEX.md` had been set to `DONE` before the verdict; `ticket check` C6 reports that only when run. |
| Effect | ADR 0032 depends on the maestro remembering it: a weak or unseen contract and a moving artifact cost a round. |
| Local mitigation | Before delegating: the contract as a numbered list the person has seen, its plan row in `AUDIT.md`, a clean tree, and no commit until the result is written. |
| Definitive fix | In the guards: (1) refuse an Antagonist delegation whose brief has no list under `## Acceptance criteria` beyond the nine-row table; (2) require the `AUDIT.md` plan to name the brief's number; (3) refuse the delegation with a dirty tree; (4) refuse a commit while a brief has no result; and the briefing template must give the diff command with `AUDIT.md` and `delegations/` excluded. Each needs a test and an ADR. |
