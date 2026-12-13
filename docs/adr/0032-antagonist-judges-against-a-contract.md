---
ticket: CLAUDE-FIX-001
mode: full
status: ACCEPTED
updated: 2026-12-13
---

# ADR 0032 — the Antagonist fails a delivery only on its contract or on a critical finding

**Status:** ACCEPTED

Origin: the [discussion](../discussions/2026-12-13-antagonist-contract-and-skill-refresh.md).
Addresses [FIND-INT-094](../findings/internal/FIND-INT-094-antagonist-has-no-contract.md).

## Context

The Antagonist is told to find what is wrong and approves only with nine `PASS`.
Nothing says what a `WARN` may be raised for, so any remark costs a round.

## Options evaluated

| Option | Pros | Cons |
|---|---|---|
| Nine criteria, judged only against the contract | Change of text; `ticket check` and old records stay valid | The nine headings may still invite remarks; they now go to observations |
| One row per contract item | The table says exactly what was asked | Rewrites `C6`, needs a cut-off date for older records |
| Make the Antagonist optional | No rounds | Loses the independent review |

## Decision

A criterion is `FAIL` only for an unmet contract item or a reproduced critical
finding; a `WARN` is a suggestion that blocks nothing, and a delivery with no
`FAIL` is `APPROVED`.

- **Contract:** the binary acceptance criteria in the first briefing of the
  delivery: the executor's or, when no executor wrote the artifact, the
  Antagonist's, written before the audit. Every Antagonist briefing of the
  delivery carries them unchanged, in any round; the points to change sent to an
  executor add nothing to them. They change only on the human's word. An
  `APPROVED` round closes the contract: the next briefing of a delivery of the
  same name writes a new one.
- **Unmet:** a contract item with no evidence that it holds. Evidence is what the
  Antagonist reads or runs itself and, for a command it may not run, the output
  that the maestro obtained and wrote into the briefing.
- **Critical finding:** loss or overwrite of files or data of
  the project or of the person running the kit; a security or
  permission failure; a wrong `FAIL` or `OK` on records made as the kit says; a
  broken install or upgrade; a failing verification command of the project. It
  counts only when the delivery causes it or makes it worse. One that was there
  before is an observation marked `pre-existing`, which the maestro records in
  `FINDINGS.md`.
- **Reproduced:** shown by a command and its output or, when no command the
  Antagonist may run can show it, by a concrete scenario with the file and line
  that lead to it.
- The headings of the nine criteria are not contract items: a heading alone
  rejects nothing.
- `CHANGES_REQUIRED` needs at least one `FAIL`. The person decides whether to
  treat a `WARN`. The nine criteria, the three verdicts and the limit of 3 rounds
  stay. Changed on the human's word on 2026-12-13: nine `PASS` were required
  before, so a remark still cost a round.

## Consequences / trade-offs

- **Gained:** fewer rounds; the person knows beforehand what can reject a delivery.
- **Paid:** a weak contract lets a weak delivery pass. An observation is fixed
  only if the maestro takes it up. A gate such as RED before code rejects only
  when the contract names it.

## Validation criteria

- The delivered Antagonist definition, briefing template, `delegate` skill and
  workflow rules state the rule.
- A test reads those files for the rule.
- A project whose `antagonist/behavior.md` was never edited receives the new text
  on `setup` (`src/agents/delivered.ts` gains the replaced checksum).
- `ticket check` (`C6`, `C13`) accepts `APPROVED` with `WARN` and refuses it with
  `FAIL`; older records stay valid.

## Contracts and payloads

The Antagonist's return, in this order:

```text
| # | Criterion | Result | Evidence |
(nine rows)

VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN
```
