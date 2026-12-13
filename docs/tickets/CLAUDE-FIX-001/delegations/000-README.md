# Delegations

> **Agent:** this folder belongs to the Maestro. It records each briefing and each result.

## File names

| File | Content |
|---|---|
| `NNN-<role>-brief.md` | The briefing handed to the agent |
| `NNN-<role>-result.md` | What the agent returned |

`NNN` is sequential per ticket; `<role>` is `executor` or `antagonist`.

## Briefing contract

The briefing is self-sufficient: the reader knows nothing beyond it and the files it points to. Required sections, in this order ([template](briefing.md)):

| # | Section | Content |
|---|---|---|
| 1 | `Role` | Who the agent is in this delegation (`executor` or `antagonist`) |
| 2 | `Task` | What to do, in a technical and structured way |
| 3 | `Acceptance criteria` | Binary acceptance criteria |
| 4 | `Context` | Pointers to files/ADRs + the essentials inline |
| 5 | `Constraints` | Scope, allowed and forbidden files, what not to do |
| 6 | `Verification` | Commands to prove the result |
| 7 | `Expected output` | Exact format of the return |

## Rules

- Delegate only after the orchestration plan is approved and recorded in [Audit](../AUDIT.md).
- Every delegation is a new session; never resume or reuse one.
- A briefing does not mention the other agent or its reasoning.
