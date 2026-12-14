## Role

antagonist

## Task

Validate the end-to-end evidence of ticket CLAUDE-KIT-002, `docs/tickets/CLAUDE-KIT-002/EVIDENCE.md`, against the 9 criteria below. Rerun a sample of its cases yourself.

## Acceptance criteria

Contract: AC-01 to AC-10 of `docs/tickets/CLAUDE-KIT-002/OVERVIEW.md`, and the Decision and contracts of ADRs 0035, 0036 and 0037. This is a command line tool with no deployed environment and no logs: the three layers are output, exit code and file bytes.

| # | Criterion | Result |
|---|---|---|
| 1 | Response layer: outputs match the ADR contracts | `PASS` · `WARN` · `FAIL` |
| 2 | Exit code layer: codes match the ADR contracts | `PASS` · `WARN` · `FAIL` |
| 3 | Persistence layer: files compared before and after, writes only where the contract says | `PASS` · `WARN` · `FAIL` |
| 4 | The version and commit that were run are the ones delivered | `PASS` · `WARN` · `FAIL` |
| 5 | Every AC has evidence or a named check | `PASS` · `WARN` · `FAIL` |
| 6 | No regression: `npm run verify` passes | `PASS` · `WARN` · `FAIL` |
| 7 | The evidence reproduces: your sample gives what the page says | `PASS` · `WARN` · `FAIL` |
| 8 | What was not exercised is stated, and nothing claimed goes beyond what was run | `PASS` · `WARN` · `FAIL` |
| 9 | The page holds no secret or e-mail address and cites no temporary file as evidence | `PASS` · `WARN` · `FAIL` |

## Context

- `docs/tickets/CLAUDE-KIT-002/{EVIDENCE,OVERVIEW}.md`, `docs/adr/0035-*.md`, `0036-*.md`, `0037-*.md`.

Do not read `docs/tickets/CLAUDE-KIT-002/AUDIT.md`, `LOGBOOK.md` or any `delegations/` file other than this briefing.

## Constraints

- Read-only for the repository: probe in copies inside the temporary directory. Never run `maestro setup` or `config sync` on the repository itself. No global install. Never read `.env` or print a secret.
- Outward actions allowed: none.
- Temporary files: only in the directory printed by `maestro task tmp new --branch feat/CLAUDE-KIT-002` (its last line); never `mktemp -d`.
- Evidence for your verdicts goes in your answer, never only in `/tmp`.

## Verification

```bash
git log --oneline -3
npm run verify
node dist/cli.js context
```

## Expected output

The table of the 9 criteria, one verdict each with evidence, then `VERDICT: APPROVED | CHANGES_REQUIRED | ESCALATE_TO_HUMAN`. `FAIL` only for an unmet contract item or a reproduced critical finding; `WARN` is a suggestion that blocks nothing. `APPROVED` with no `FAIL`; `CHANGES_REQUIRED` only with a `FAIL`, listing the items.
