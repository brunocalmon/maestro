## Role

antagonist

## Task

Validate the closing records of tickets CLAUDE-FIX-001 and CLAUDE-KIT-002: the changes of `git diff 7f3f9dc HEAD -M`, documents only. Judge whether what they state is true and whether each ticket can be `DONE`.

## Acceptance criteria

Contract: the records are true against git and GitHub; CLAUDE-KIT-002 meets the exit criterion of the verification cycle (conformance recorded, verdict `APPROVED`, PR merged); only documents change.

| # | Criterion | Result |
|---|---|---|
| 1 | Merge facts (PR numbers, commits) match git and GitHub | `PASS` · `WARN` · `FAIL` |
| 2 | Both `DONE` states are supported by the ticket records | `PASS` · `WARN` · `FAIL` |
| 3 | No blocking finding of either ticket is left open | `PASS` · `WARN` · `FAIL` |
| 4 | The task close notes name the allowed paths and reasons given in Context | `PASS` · `WARN` · `FAIL` |
| 5 | Moved findings: every relative link resolves and the status is right | `PASS` · `WARN` · `FAIL` |
| 6 | `LOGBOOK.md` pages only gain lines | `PASS` · `WARN` · `FAIL` |
| 7 | INDEX, PROGRESS, NEXT-SESSION and LOGBOOK agree | `PASS` · `WARN` · `FAIL` |
| 8 | Nothing outside `docs/` changes | `PASS` · `WARN` · `FAIL` |
| 9 | No secret or e-mail address; no claim beyond what was checked | `PASS` · `WARN` · `FAIL` |

## Context

- `docs/tickets/CLAUDE-FIX-001/`, `docs/tickets/CLAUDE-KIT-002/`, `docs/adr/0032-*.md`, `0033-*.md`, `docs/findings/`.
- PR 15 merged as `3f82df4`, PR 16 as `7f3f9dc`.
- Reported by the human: both `maestro task close` runs used `--allow-ignored` for `node_modules`, `dist`, `.code-review-graph` and `.maestro/state` (only a graph hash there). The KIT-002 close was first refused on `skills-lock.json`, retried with it: generated hash lock of the skills copied by setup, regenerable, no secrets.

## Constraints

- Read-only: write nothing to the repository. Never read `.env` or print a secret.
- Outward actions allowed: none (reading with `gh` is fine).
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-FIX-001` (its last line); never `mktemp -d`.
- Evidence for your verdicts goes in your answer, never only in `/tmp`.

## Verification

```bash
git diff 7f3f9dc HEAD -M
maestro ticket check --ticket CLAUDE-FIX-001
maestro ticket check --ticket CLAUDE-KIT-002
gh pr view 15 --json state,mergeCommit
gh pr view 16 --json state,mergeCommit,statusCheckRollup
```

## Expected output

The table of the 9 criteria, one verdict each with evidence, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing. `APPROVED` with no `FAIL`; `CHANGES_REQUIRED` only with a `FAIL`, listing the items.
