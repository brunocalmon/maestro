## Role

antagonist

## Task

Judge the closing records of tickets CLAUDE-FIX-001 and CLAUDE-KIT-002, the changes of `git diff 7f3f9dc HEAD -M`, against the contract below.

## Acceptance criteria

Contract:

1. Every PR number and commit cited in the records matches git and GitHub.
2. No `INDEX.md`, `PROGRESS.yaml` or `NEXT-SESSION.md` contradicts git or another record of the same ticket.
3. The `LOGBOOK.md` of each ticket has the task close note, with the paths allowed and the reason.
4. Every relative link in the changed files resolves, and FIND-INT-093 and FIND-INT-094 cite the PR and commit that fixed them.
5. The `LOGBOOK.md` pages only gain lines.
6. Nothing outside `docs/` changes.
7. `maestro ticket check` has no `FAIL` on CLAUDE-FIX-001; on CLAUDE-KIT-002 only C6, which this verdict resolves.

| # | Criterion | Result |
|---|---|---|
| 1 | Facts against git and GitHub (contract 1) | `PASS` · `WARN` · `FAIL` |
| 2 | State records agree (contract 2) | `PASS` · `WARN` · `FAIL` |
| 3 | Task close notes (contract 3) | `PASS` · `WARN` · `FAIL` |
| 4 | Links and moved findings (contract 4) | `PASS` · `WARN` · `FAIL` |
| 5 | Logbooks only gain lines (contract 5) | `PASS` · `WARN` · `FAIL` |
| 6 | Scope: documents only (contract 6) | `PASS` · `WARN` · `FAIL` |
| 7 | Ticket checks (contract 7) | `PASS` · `WARN` · `FAIL` |
| 8 | No secret or e-mail address added | `PASS` · `WARN` · `FAIL` |
| 9 | No claim beyond what was checked | `PASS` · `WARN` · `FAIL` |

## Context

- `docs/tickets/CLAUDE-FIX-001/`, `docs/tickets/CLAUDE-KIT-002/`, `docs/adr/0032-*.md`, `0033-*.md`, `docs/findings/`.
- PR 15 merged as `3f82df4`, PR 16 as `7f3f9dc`.
- Reported by the human: both `maestro task close` runs used `--allow-ignored` for `node_modules`, `dist`, `.code-review-graph` and `.maestro/state` (only a graph hash there). The KIT-002 close was first refused on `skills-lock.json` and retried with it: generated hash lock of the skills copied by setup, regenerable, no secrets.
- A `ticket check` C11 `FAIL` that names only this briefing (017) is the pending record of this very delegation, not a failure of contract item 7.

## Constraints

- Read-only: write nothing to the repository. Never read `.env` or print a secret. Do not read `AUDIT.md` or other files under `delegations/`.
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
