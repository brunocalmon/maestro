---
ticket: CLAUDE-KIT-001
mode: full
status: ACCEPTED
updated: 2026-12-09
---

# ADR 0026 — Product principles stated by the human at the Phase 6 gate

## Status

ACCEPTED on 2026-12-09, by the human, at the Phase 7 gate (answer "A": accepted as written, the three principles confirmed as his own).
Records principles; it adds no mechanism.

## Context

At the Phase 6 gate and the start of Phase 7 the human stated principles that
until now lived only in the conversation, in Q&A answers and in a working
agreement of this ticket. Principles that are not written in the repository are
lost at the next clean session. This ADR writes them in one place, with their
sources, so that the next ADRs and the skills can cite them.

Three principles are new. Four are already recorded and are only referenced.

## Options evaluated

- **Leave them in the answers and findings** — pros: no new document / cons:
  each is in a different file, and a new session has to find them.
- **Write them into the rules block and skills only** — pros: the agent reads
  them / cons: the reason and the source are lost, and the rules block must stay
  short.
- **One ADR that states them and points at their sources** (chosen) — pros: one
  place, citable by number / cons: an ADR with no mechanism of its own, so a
  principle is only as strong as the ADRs and guards that apply it.

## Decision

The three principles below are recorded as product principles, next to the
four already recorded, and agreement 15 of `METHODOLOGY.md` is offered to the
human for promotion to a product rule, which this ADR does not decide.

## Consequences / trade-offs

New principles, as the human stated them (translated; the exact words are in the
conversation and are not quoted here because they were not recorded in the
repository):

- **(a) Ask before acting.** Before acting, the agent asks whether this is the
  best way, whether it is scalable, safe and replicable, and justifies the choice
  against the trade-offs.
- **(b) Cleaning is part of every task.** Cleaning rubbish and stale
  information is part of each task, not only the worktree cleanup of Q23 (cleanup
  after a merge). Leftover files, stale registrations, outdated text and
  superseded drafts are the task's to remove.
- **(c) Deterministic tools carry the token load.** A deterministic tool reduces
  the agent's token load; the agent must not re-read everything. First case:
  issue #9, a local search index over the ticket records, so that an agent gets
  the few records it needs instead of whole files. Second case: FIND-INT-064, the
  life cycle command ([ADR 0025](0025-task-life-cycle.md)), which replaces
  re-deriving the open and close steps.

Already recorded, referenced and not changed:

- **Q44.** "The recommendation is exactly what I have in mind, agent acts but
  human stays in control." (2026-12-08, `QUESTIONS.md`.)
- **Q56.** "... eu não quero que vc simplesmente pare e manualmente mova coisas,
  isso tudo é determinisco e garantido pela ferramenta estamos construindo e
  guards." (2026-12-09, `QUESTIONS.md`.) The structure of `docs/` is produced and
  guarded by the tool and the guards, never moved by hand.
- **FIND-INT-063.** "Nothing tells an agent, or checks, what may live outside
  the repository: briefings send logs and clones to `mktemp -d` and drafts and
  probes ended in `/tmp` and the session scratchpad; working agreement 15 covers
  it by hand only" (`FINDINGS.md`).
- **Working agreement 15** of `METHODOLOGY.md`: "Truth stays in the repository
  (working agreement, 2026-12-09, human): decisions, drafts of documents,
  evidence, probes that justify a verdict and findings are written in the
  repository (...), never only outside it."

Decided by the human (2026-12-09, "opção B"): working agreement 15 is promoted
from a working agreement of this ticket to a product rule. The rule for every
project that uses the kit: decisions, drafts of documents, evidence, probes that
justify a verdict and findings are written in the repository, never only outside
it; the temp space (ADR 0026) holds only what may be lost. FIND-INT-063 is the
deterministic check that goes with it and stays open for the next phase; until it
is built, the rule is stated and not yet enforced by a tool. Stating it in the
product's skills and briefing templates is part of that same work, because
`resources/` changes need a version bump and their own review.

Trade-offs:

- A principle recorded in an ADR does not stop an agent from ignoring it; only
  the commands and guards that apply it do.
- Principle (c) has two cases, one built (the life cycle command) and one only
  opened as an issue (#9, nothing decided).
- Principle (b) is stated without a command; the cleanup that is deterministic
  today is the one in `maestro task close`.

## Validation criteria

- The ADR cites Q44, Q56, FIND-INT-063 and agreement 15, and each quoted text
  matches `QUESTIONS.md`, `FINDINGS.md` and `METHODOLOGY.md`.
- The open option on agreement 15 stays open until the human answers it, and is
  then recorded in `QUESTIONS.md`.
- The rules block and the skills of Phase 7 (ADR 0025) state the defect and
  cleanup rules these principles require.

## Contracts and payloads

Not applicable: this ADR records principles and adds no request, response, event
or persisted state.
