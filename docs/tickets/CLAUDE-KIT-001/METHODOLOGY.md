---
ticket: CLAUDE-KIT-001
mode: full
status: IMPLEMENTING
updated: 2026-12-07
---

# Methodology

## Roles

- **maestro** (main agent, `claude --agent maestro`): the only agent with memory and the only one that talks to the human. Delegates execution and validation; never delegates decisions. Writes registers (`delegations/`, `AUDIT.md`, `LOGBOOK.md`, `INDEX.md` status).
- **executor**: implements, with no memory, inside the scope declared in the briefing.
- **antagonist**: adversarial validation, read-only, no memory; returns a verdict to maestro, which writes it.

## Rules

1. Clean session per delegation: never resume or message an existing subagent.
2. Briefing with 7 sections, in order: `Role`, `Task`, `Acceptance criteria`, `Context`, `Constraints`, `Verification`, `Expected output`.
3. Independence: the executor's briefing does not cite the antagonist; the antagonist never reads `delegations/NNN-executor-*`.
4. Orchestration plan with an escalation table is presented to the human and approved before any delegation. Subagents use the cheapest model that can do the task. Defaults come only from `.maestro/config.yaml` (QUESTIONS.md, Q5). Today that file has `maestro.subagents: []`, so no executor or antagonist is registered and no default is set. Registration is a Phase 5 item. The target defaults proposed in Q5 are `inherit` for maestro, `sonnet` for executor and antagonist. Phase 0 is the one approved deviation: the executor ran as `haiku`, because read-only search is cheaper, and the approval is recorded in `AUDIT.md`.
5. Maximum 3 rounds per deliverable, then `ESCALATE_TO_HUMAN`.
6. Gate: the human says "go" before the next phase.

### Current working agreement (2026-12-07, subject to revision)

This block is the current working agreement. It is recorded in `LOGBOOK.md` (2026-12-07) and it may change; each change is logged the same day. It refines rules 1–6 above for the Claude-only model; where they differ, this block applies.

7. Default pair: maestro + executor. The executor implements, tests, commits and pushes to the phase PR. The maestro reviews before it commits.
8. Antagonist is not a default. The maestro may invoke it when ambiguity or risk warrants, or when the human asks. Each invocation is recorded in `AUDIT.md` with its reason. A deliverable where it was skipped gets a marker in `FINDINGS.md` (section "Antagonist skipped under the working agreement").
9. One PR per phase, each in its own worktree. A phase's PR is merged into `main` before the next phase's worktree and PR are created.
10. Start of each new phase (new worktree, fresh `claude --agent maestro` session, not `--continue`), before any new work: run `npm run verify` on the merged `main` and check that the previous phase's scope is complete. Record the result in `LOGBOOK.md`. A problem is fixed now if it blocks, or queued in `FINDINGS.md` with a priority and the note "carried over from phase verification"; the human decides.
11. Human review happens on the GitHub PR: a draft takes comments at any time; a ready PR is approved and merged by the human.
12. Every process change is logged in `LOGBOOK.md` on the same day it is made, with what changed and why.
13. The mechanics that follow from rule 9 are not re-confirmed each time: once a phase's PR is merged and its worktree is clean, the old worktree is removed, the next phase's worktree and branch are created from the updated `main`, and the session is opened with the standard `claude --agent maestro` command (never `--continue` across a phase boundary). These are executed directly and reported, not asked as a decision. The human's confirmation gate is on the *content* of the next phase (scope, plan, delegations), not on this mechanical step. An exception: if verifying the hand-off finds a real discrepancy (a stale claim, a wrong commit, a reopened decision), that is raised as a question, not executed silently.
14. Antagonist efficiency, effective now (working agreement, 2026-12-07, after Phase 0's 4 rounds and Phase 3's 2 rounds + a quota-forced waiver, neither reaching 9x`PASS`):
    a. Before sending round 1 to the antagonist, the maestro checks the deliverable against the 9 criteria itself (cheap, can be `haiku`). A gap this catches is fixed or decided before the antagonist is invoked at all, not spent as a round.
    b. Before invoking any antagonist round, the maestro notes in `AUDIT.md` a rough cost estimate (tokens or a round-count budget) so running out of quota mid-review is visible ahead of time, not discovered reactively (as happened in Phase 3, round 3).
    c. The practical success bar for a process/documentation deliverable is "no `FAIL`, and every `WARN` either fixed or explicitly accepted by the human with a reason in `AUDIT.md`" — not 9x`PASS`. This formalizes what Q17's override already does in practice; a round that only produces WARNs the human accepts does not need another round to chase a clean sheet.
15. Truth stays in the repository (working agreement, 2026-12-09, human): decisions, drafts of documents, evidence, probes that justify a verdict and findings are written in the repository (the ticket folder, `docs/findings/`, `tests/`, `docs/`), never only outside it. `/tmp` and the session scratchpad hold only what may be lost: logs, review clones, command output. A briefing tells the agent so; a probe that proves a behaviour becomes a test, one that shows a known limit is listed in the enforcement matrix. Promoted to a product rule by the human on 2026-12-09 (ADR 0026). Enforced as a WARN by `maestro ticket check` step O1 (FIND-INT-063, Phase 8): a record that cites `/tmp`, the scratchpad, `mktemp` or `~/` is reported, never a FAIL.
16. A phase that delivers hooks, skills or blocks ends with `maestro setup` run on this repository and the result committed, and the phase gate states which version the repository runs (FIND-INT-077, human, 2026-12-12). No tool check yet: it is left to ticket 2.

## Antagonist criteria (single list, spec §5.4)

1. Requirement completeness
2. ADR granularity and precision
3. Contract and schema rigor with real payloads
4. Concurrency, idempotency, data consistency
5. Edge cases and failure modes
6. Regression risk and overlaps
7. Methodological compliance
8. Strict testability without mocks
9. Traceability and acceptance criteria

Verdict per round: `PASS | WARN | FAIL` per criterion, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `APPROVED` only with 9×`PASS`.

## Delegation status

Phase 0 delegations so far: executor 001 (investigation, returned); antagonist 002 (round 1, `ESCALATE_TO_HUMAN`); antagonist 003 (round 2, `CHANGES_REQUIRED`); antagonist 004 (round 3, `ESCALATE_TO_HUMAN`); antagonist 005 (round 4, human-authorized beyond the limit, `ESCALATE_TO_HUMAN`). Round 3 and round 4 were each first blocked twice by the hook, recorded in `004-antagonist-blocked.md` and `005-antagonist-blocked.md`; each briefing ran later on the human's manual approval, so the brief and result of each share its number (see "Records and numbering"). No round 5 has been authorized. The orchestration plan was presented and approved on 2026-12-06 (see `AUDIT.md`).

## Front matter and ticket status

Every Wiki page starts with the block below, except the `delegations/` records (they have no front matter and are not edited after they are written) and the ADR index, which has no `status` (see `adr/000-index.md`):

```
---
ticket: CLAUDE-KIT-001
mode: full
status: DRAFT
updated: YYYY-MM-DD
---
```

- `mode`: `full` or `local`. This ticket is `full` (QUESTIONS.md, Q1).
- `status` (ticket, source of truth on `INDEX.md`): `DRAFT → ANALYSIS → APPROVED → IMPLEMENTING → VERIFYING → DONE`, and `BLOCKED` reachable from any state. The `status` line on every other page copies `INDEX.md`; maestro changes both in the same step, so a page never shows a different ticket status.
  - `DRAFT → ANALYSIS`: maestro moves it when the human says "go" at the gate of the phase whose analysis deliverables exist. For Phase 0 those deliverables are the Wiki (item 4 of OVERVIEW.md) and the gate is the Phase 0 "go" in OVERVIEW.md. Until that "go", the ticket stays `DRAFT`. The Phase 0 "go" was given on 2026-12-06, and the ticket moved to `ANALYSIS` (see LOGBOOK).
  - `ANALYSIS → APPROVED` is moved only by the human.
  - Maestro moves the other states, each at a phase gate, and records the move in `LOGBOOK.md`.
  - `BLOCKED` is left only by a human decision, recorded in `QUESTIONS.md` or `LOGBOOK.md`. The ticket returns to the state it held before `BLOCKED`.
- `updated`: the date of the last change to the page, `YYYY-MM-DD`. Maestro updates it on every change.
- ADR pages carry `mode` and `status: PROPOSED | ACCEPTED | SUPERSEDED | REJECTED` (ADR status, see `adr/000-index.md`), not the ticket status. The ADR status is written in four places (front matter, `## Status` section, ticket index table, `docs/adr/README.md` table). Maestro changes all of them in the same step and records it in `LOGBOOK.md`.

## Records and numbering

- `delegations/NNN-<role>-brief.md` and `NNN-<role>-result.md`. `NNN` is a single counter for all roles, three digits, starting at `001`, taken as the next free number when the brief is written.
- A blocked call keeps its number: its record is `NNN-<role>-blocked.md`. A different call never takes that number. The one exception is a re-run of the same briefing that is then allowed to run: its brief and result use the same `NNN`, and the blocked record stays. The exception is logged in `LOGBOOK.md`.
- Records under `delegations/` are not edited after they are written. The `LOGBOOK.md` is append-only: a correction is a new dated entry that names the entry it corrects. Front matter on `LOGBOOK.md` and `AUDIT.md` is the only header change allowed.
- "Append-only" is enforced by this process, not by a hook. The Wiki is committed, so it is checked at each gate against git history.

## Verdict format

A verdict line in `AUDIT.md` and in antagonist results must match exactly:

`^VERDICT: (APPROVED|CHANGES_REQUIRED|ESCALATE_TO_HUMAN)$`

## Edge cases

- **Blocked delegation** (the auto mode or a hook changes the call): one retry with the same input at most. If it blocks again, write `NNN-<role>-blocked.md`, log it, and ask the human. Maestro never does the delegated work itself, because that breaks independence.
- **Red baseline** (`npm run verify` fails): the phase gate is not passed until the human records a decision for the finding in `docs/findings/internal/`. A decision is a choice, not a deferral without owner.
- **Unanswered question**: the question stays `Open` in `QUESTIONS.md`. Maestro does not assume an answer.
- **Round limit**: after the third round without `APPROVED`, the verdict is `ESCALATE_TO_HUMAN`. A round is counted only when the antagonist returns a verdict; a blocked call is not a round. A round beyond the limit runs only on a human decision, recorded in `LOGBOOK.md` before the call. It is numbered and counted like any other round, and the human decides whether another one follows.
- **Model differs from the configured default**: the orchestration plan states the default, the chosen model and the reason, before approval.
