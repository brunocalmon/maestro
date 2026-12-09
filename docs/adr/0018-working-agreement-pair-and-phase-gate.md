---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-09
---

# ADR 0018 — Working agreement: maestro + executor pair, one PR per phase

## Status

ACCEPTED on 2026-12-09, by the human, at the Phase 6 gate.

## Context

A process decision recorded during Phase 1; it is not one of the spec decisions
D10–D17. It governs only how this repository builds the kit, not the workflow the
spec describes ([spec](../workflow/spec.md), §5.4). Source: the human's methodology update of
2026-12-07, recorded in `LOGBOOK.md` (2026-12-07) and in
[`METHODOLOGY.md`](../tickets/CLAUDE-KIT-001/METHODOLOGY.md), "Current working
agreement".

The three-agent flow (maestro, executor, antagonist) on every deliverable costs
more than the risk it removes for the current deliverables, which are removals
and documentation with the test suite as the check. The human reviews on GitHub
and decides at phase boundaries.

## Options evaluated

- **The three-agent flow on every deliverable.** Replaced: it costs more than the
  risk it removes for the current deliverables.
- **The maestro and executor pair, with the antagonist on demand** (chosen).
  Lower cost; some deliverables are not validated by the antagonist.

## Decision

This repository builds the kit with the maestro and executor pair and one PR per
phase, as follows:

1. The default pair is maestro and executor. The antagonist runs only when the
   maestro judges ambiguity or risk warrants it, or when the human asks, and each
   run is recorded in `AUDIT.md` with its reason.
2. One PR per phase, each in its own worktree. A phase PR is merged into `main`
   before the next phase's worktree and PR are created.
3. At the start of each phase, in a fresh `claude --agent maestro` session:
   `npm run verify` on merged `main`, and a check that the previous phase is
   complete. The result is recorded in `LOGBOOK.md`.
4. Human review happens on the GitHub PR. The human decides on problems carried
   over from phase verification.
5. The mechanics that follow from point 2 are executed and reported, not asked as
   a decision: removing the merged worktree, creating the next worktree and
   branch from the updated `main`, and opening the session with
   `claude --agent maestro` (never `--continue` across a phase boundary). A real
   discrepancy found while verifying the hand-off is raised as a question. Added
   2026-12-07 (`METHODOLOGY.md`, rule 13).

## Consequences / trade-offs

- Fewer delegations, so lower cost.
- Deliverables validated without the antagonist are marked in `FINDINGS.md`.
- Each phase starts from a verified `main`, so a regression is found at the
  boundary.
- A fresh session per phase means the registers (`LOGBOOK.md`, `AUDIT.md`,
  `delegations/`) are the record.
- Revisable: marked as subject to revision in `METHODOLOGY.md`; a change is
  logged the same day and this ADR is updated.

## Validation criteria

- Each antagonist run has its reason in `AUDIT.md`.
- Each phase has its own PR, merged before the next phase's worktree is created.
- `LOGBOOK.md` has the verification result at the start of each phase.

## Contracts and payloads

Not applicable: a process agreement for this repository. It defines no request,
response or event; its records are the Wiki registers named above.
